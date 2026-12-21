const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { EventEmitter } = require('node:events');
const { parseOptions, build, runCommand } = require('./build-electron');

test('native platform and architecture defaults preserve Windows', () => {
  assert.deepEqual(parseOptions([], 'win32', 'x64'), { target: 'win', arch: 'x64', release: false });
  assert.equal(parseOptions([], 'darwin', 'arm64').target, 'mac');
  assert.equal(parseOptions([], 'linux', 'x64').target, 'linux');
  assert.throws(() => parseOptions([], 'freebsd', 'x64'), /Unsupported host/);
});

test('validate targets, architecture, host and duplicate arguments before staging', () => {
  for (const args of [['--arch=ia32'], ['--target=oops'], ['--unknown'], ['--arch=x64', '--arch=arm64']]) {
    assert.throws(() => parseOptions(args, 'linux', 'x64'));
  }
  assert.throws(() => parseOptions(['--target=mac'], 'win32', 'x64'), /native/);
  assert.equal(parseOptions(['--target=deb', '--arch=x64'], 'linux', 'x64').target, 'deb');
  assert.equal(parseOptions(['--target=pkg', '--release'], 'darwin', 'arm64').release, true);
});

async function fixture(t) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'bruno build space-မင်္ဂလာ-'));
  t.after(() => fs.rm(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }));
  const dist = path.join(root, 'packages/bruno-app/dist');
  await fs.mkdir(path.join(dist, 'static/css'), { recursive: true });
  await fs.writeFile(path.join(dist, 'index.html'), '<script src="/static/main.js"></script>');
  await fs.writeFile(path.join(dist, 'static/css/main.css'), 'url(/static/font/font.woff2)');
  await fs.writeFile(path.join(dist, 'static/css/main.css.map'), '{}');
  return root;
}

test('missing renderer input preserves previous output', async (t) => {
  const root = await fixture(t);
  const out = path.join(root, 'packages/bruno-electron/out');
  await fs.mkdir(out, { recursive: true });
  await fs.writeFile(path.join(out, 'previous.txt'), 'valid');
  await fs.rm(path.join(root, 'packages/bruno-app/dist/index.html'));
  await assert.rejects(build([], root, async () => {}), /renderer/);
  assert.equal(await fs.readFile(path.join(out, 'previous.txt'), 'utf8'), 'valid');
});

test('stages recursive assets, strips maps and passes explicit native arch to builder', async (t) => {
  const root = await fixture(t);
  let invocation;
  await build([], root, async (...args) => { invocation = args; });
  const web = path.join(root, 'packages/bruno-electron/web');
  assert.match(await fs.readFile(path.join(web, 'index.html'), 'utf8'), /src=".\/static/);
  assert.match(await fs.readFile(path.join(web, 'static/css/main.css'), 'utf8'), /\.\.\/\.\.\/static\/font/);
  await assert.rejects(fs.access(path.join(web, 'static/css/main.css.map')));
  assert.equal(invocation[0], process.execPath);
  assert.ok(invocation[1].includes('--' + process.arch));
  assert.ok(invocation[1].includes('--publish'));
  assert.equal(invocation[2].env.BRUNO_RELEASE_BUILD, 'false');
  await assert.rejects(build([], root, async () => { throw new Error('packager rejected'); }), /packager rejected/);
});

test('spawn errors, signals and nonzero exits reject', async () => {
  for (const event of ['error', 'exit', 'signal']) {
    const fakeSpawn = () => {
      const child = new EventEmitter();
      queueMicrotask(() => event === 'error'
        ? child.emit('error', new Error('spawn failed'))
        : child.emit('close', event === 'exit' ? 9 : null, event === 'signal' ? 'SIGTERM' : null));
      return child;
    };
    await assert.rejects(runCommand('node', [], {}, fakeSpawn));
  }
});

test('real child process receives native build arguments through spaces and Unicode paths', async (t) => {
  const root = await fixture(t);
  const cli = path.join(root, 'node_modules/electron-builder/cli.js');
  await fs.mkdir(path.dirname(cli), { recursive: true });
  await fs.writeFile(cli, `
    const fs = require('node:fs');
    fs.mkdirSync('out');
    fs.writeFileSync('out/invocation.json', JSON.stringify({ args: process.argv.slice(2), mode: process.env.BRUNO_RELEASE_BUILD }));
  `);
  await build([], root);
  const result = JSON.parse(await fs.readFile(path.join(root, 'packages/bruno-electron/out/invocation.json'), 'utf8'));
  assert.ok(result.args.includes('--' + process.arch));
  assert.ok(result.args.includes('--' + ({ win32: 'win', darwin: 'mac', linux: 'linux' }[process.platform])));
  assert.equal(result.mode, 'false');
  await fs.writeFile(cli, 'process.exit(17);');
  await assert.rejects(build([], root), /17/);
});
