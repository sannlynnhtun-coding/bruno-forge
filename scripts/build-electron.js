const fs = require('node:fs/promises');
const path = require('node:path');
const { spawn } = require('node:child_process');

const platforms = { mac: 'darwin', pkg: 'darwin', win: 'win32', linux: 'linux', deb: 'linux', rpm: 'linux', snap: 'linux' };

function parseOptions(args, platform = process.platform, arch = process.arch) {
  const hostTarget = { darwin: 'mac', win32: 'win', linux: 'linux' }[platform];
  if (!hostTarget) throw new Error('Unsupported host: ' + platform);
  const options = { target: hostTarget, arch, release: false };
  const seen = new Set();
  for (const arg of args) {
    const match = /^(--target|--arch)=(.+)$/.exec(arg);
    const key = arg === '--release' ? 'release' : match?.[1].slice(2);
    if (!key || seen.has(key)) throw new Error('Invalid or duplicate build argument: ' + arg);
    seen.add(key);
    options[key] = key === 'release' ? true : match[2];
  }
  if (!Object.hasOwn(platforms, options.target)) throw new Error('Unsupported target: ' + options.target);
  if (!['x64', 'arm64'].includes(options.arch)) throw new Error('Unsupported architecture: ' + options.arch);
  if (platforms[options.target] !== platform) throw new Error('Use a native host for target: ' + options.target);
  return options;
}

function runCommand(command, args, options, spawnProcess = spawn) {
  return new Promise((resolve, reject) => {
    const child = spawnProcess(command, args, { ...options, stdio: 'inherit', shell: false });
    child.once('error', reject);
    child.once('close', (code, signal) => {
      if (code === 0) resolve();
      else reject(new Error('Packaging failed (' + (signal || code) + ')'));
    });
  });
}

async function rewriteAssets(directory) {
  for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      await rewriteAssets(file);
    } else if (entry.name.endsWith('.map')) {
      await fs.rm(file);
    } else if (/\.(html|css)$/.test(entry.name)) {
      const content = await fs.readFile(file, 'utf8');
      const updated = entry.name.endsWith('.html')
        ? content.replace(/\/static\//g, './static/')
        : content.replace(/\/static\/font/g, '../../static/font');
      await fs.writeFile(file, updated);
    }
  }
}

async function build(args = process.argv.slice(2), root = path.resolve(__dirname, '..'), run = runCommand) {
  const options = parseOptions(args);
  const dist = path.join(root, 'packages/bruno-app/dist');
  const electron = path.join(root, 'packages/bruno-electron');
  // Validate before clearing previous output.
  try {
    await fs.access(path.join(dist, 'index.html'));
    await fs.access(path.join(dist, 'static/css'));
  } catch (error) {
    throw new Error('Missing renderer build; run npm run build:web first', { cause: error });
  }
  if (options.release && platforms[options.target] === 'darwin') {
    require('../packages/bruno-electron/notarize').getCredentials();
  }
  if (options.release && options.target === 'win' && !process.env.WIN_CSC_LINK && !process.env.CSC_LINK) {
    throw new Error('Windows release requires WIN_CSC_LINK or CSC_LINK');
  }

  const web = path.join(electron, 'web');
  for (const name of ['out', 'web']) {
    await fs.rm(path.join(electron, name), { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
  await fs.cp(dist, web, { recursive: true });
  await rewriteAssets(web);

  const targetArgs = {
    mac: ['--mac', 'dmg', 'zip'],
    pkg: ['--mac', 'pkg'],
    win: ['--win', 'nsis'],
    linux: ['--linux', 'AppImage'],
    deb: ['--linux', 'deb'],
    rpm: ['--linux', 'rpm'],
    snap: ['--linux', 'snap']
  }[options.target];
  console.log('Packaging ' + options.target + '/' + options.arch + ' (' + (options.release ? 'release' : 'development') + ')');
  // Invoke Node directly so Windows never needs to quote npm.cmd or paths through a shell.
  await run(process.execPath, [
    path.join(root, 'node_modules/electron-builder/cli.js'),
    ...targetArgs,
    '--' + options.arch,
    '--config', 'electron-builder-config.js',
    '--publish', 'never'
  ], { cwd: electron, env: { ...process.env, BRUNO_RELEASE_BUILD: String(options.release) } });
}

if (require.main === module) {
  build().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

module.exports = { parseOptions, build, runCommand };
