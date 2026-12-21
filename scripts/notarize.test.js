const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const hook = require('../packages/bruno-electron/notarize');

test('development and non-mac builds do not contact Apple', async () => {
  let called = false;
  await hook({ electronPlatformName: 'darwin' }, async () => { called = true; }, {});
  await hook({ electronPlatformName: 'win32' }, async () => { called = true; }, { BRUNO_RELEASE_BUILD: 'true' });
  assert.equal(called, false);
});

test('release requires maintainer credentials and never uses an upstream team', () => {
  assert.throws(() => hook.getCredentials({}), /APPLE_TEAM_ID/);
  const credentials = hook.getCredentials({ APPLE_ID: 'maintainer', APPLE_ID_PASSWORD: 'secret', APPLE_TEAM_ID: 'OWNTEAM', CSC_NAME: 'Own identity' });
  assert.equal(credentials.teamId, 'OWNTEAM');
  assert.equal(credentials.appleIdPassword, 'secret');
  assert.throws(() => hook.getCredentials({ APPLE_ID: 'owner', APPLE_ID_PASSWORD: 'secret', APPLE_TEAM_ID: 'OWN', CSC_NAME: '-' }), /Developer ID/);
});

test('missing app and rejected notarization fail release; accepted app succeeds', async (t) => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'bruno notarize-'));
  t.after(() => fs.rm(root, { recursive: true, force: true, maxRetries: 5 }));
  const params = { electronPlatformName: 'darwin', appOutDir: root, packager: { appInfo: { productFilename: 'Bruno' } } };
  const env = { BRUNO_RELEASE_BUILD: 'true', APPLE_ID: 'maintainer', APPLE_ID_PASSWORD: 'secret', APPLE_TEAM_ID: 'OWNTEAM', CSC_LINK: 'certificate' };
  await assert.rejects(hook(params, async () => {}, env), /Cannot find/);
  await fs.mkdir(path.join(root, 'Bruno.app'));
  await assert.rejects(hook(params, async () => { throw new Error('rejected'); }, env), /notarization failed/);
  let received;
  await hook(params, async (options) => { received = options; }, env);
  assert.equal(received.teamId, 'OWNTEAM');
  assert.equal(received.appPath, path.join(root, 'Bruno.app'));
});

test('builder keeps Windows targets and app identity while separating macOS dev/release signing', () => {
  const vm = require('node:vm');
  const source = require('node:fs').readFileSync(path.join(__dirname, '../packages/bruno-electron/electron-builder-config.js'), 'utf8');
  const load = (env) => {
    const module = { exports: {} };
    vm.runInNewContext(source, { module, process: { env }, require: () => ({ config() {} }) });
    return module.exports;
  };
  const dev = load({});
  const release = load({ BRUNO_RELEASE_BUILD: 'true', CSC_NAME: 'Own Developer ID' });
  assert.equal(dev.appId, 'com.usebruno.app');
  assert.equal(dev.mac.identity, '-');
  assert.equal(dev.mac.hardenedRuntime, false);
  assert.equal(release.mac.hardenedRuntime, true);
  assert.equal(release.mac.identity, 'Own Developer ID');
  assert.equal(release.forceCodeSigning, true);
  assert.equal(release.mac.requirements, undefined);
  assert.equal(dev.win.target[0].target, 'nsis');
  assert.deepEqual(Array.from(dev.win.target[0].arch), ['x64', 'arm64']);
  assert.ok(dev.deb.depends.includes('libasound2t64 | libasound2'));
});
