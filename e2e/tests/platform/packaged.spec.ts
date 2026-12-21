import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import * as http from 'node:http';
import { once } from 'node:events';
import { version as expectedVersion } from '../../../packages/bruno-electron/package.json';
import { execFileSync } from 'node:child_process';
import { test, expect, waitForReadyPage } from '../../playwright';
import {
  createCollection, createRequest, openCollection, buildCommonLocators,
  createEnvironment, addEnvironmentVariable, saveEnvironment, closeEnvironmentPanel,
  selectEnvironment, sendRequest
} from '../../pages';
import { buildResponseLocators } from '../../pages/response/pane';
import { assertPackagedTerminal } from '../../pages/platform';

function readWindowsProtocol() {
  if (process.platform !== 'win32') return null;
  try {
    return execFileSync('reg.exe', ['query', 'HKCU\\Software\\Classes\\bruno', '/s'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore']
    });
  } catch (error) {
    if ((error as { status?: number }).status === 1) return '';
    throw error;
  }
}

test('native package persists requests/environments and loads SQLite/PTY', async ({ launchElectronApp, createTmpDir }) => {
  const protocolBefore = readWindowsProtocol();
  const server = http.createServer((_request, response) => {
    response.writeHead(200, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify({ nativeSmoke: true }));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address() as import('node:net').AddressInfo;
  const userDataPath = await createTmpDir('packaged-profile');
  const collectionRoot = path.join(await createTmpDir('native-collection'), 'space မင်္ဂလာ');
  await fs.mkdir(collectionRoot, { recursive: true });

  const quit = async (app: Awaited<ReturnType<typeof launchElectronApp>>) => {
    const child = app.process();
    await app.close();
    expect(child.exitCode).toBe(0);
  };

  try {
    const app = await launchElectronApp({ userDataPath });
    const runtime = await app.evaluate(({ app }) => ({ packaged: app.isPackaged, version: app.getVersion(), profile: app.getPath('userData'), arch: process.arch, sandboxDisabled: app.commandLine.hasSwitch('no-sandbox') }));
    expect(runtime.packaged).toBe(true);
    expect(runtime.version).toBe(expectedVersion);
    expect(runtime.sandboxDisabled).toBe(false);
    expect(path.resolve(runtime.profile)).toBe(path.resolve(userDataPath));
    expect(runtime.arch).toBe(process.arch);

    const page = await waitForReadyPage(app);
    await createCollection(page, 'Native Smoke', collectionRoot);
    await createEnvironment(page, 'Local');
    await addEnvironmentVariable(page, { name: 'baseUrl', value: 'http://127.0.0.1:' + address.port });
    await saveEnvironment(page);
    await closeEnvironmentPanel(page);
    await createRequest(page, 'ping', 'Native Smoke', { method: 'GET', url: '{{baseUrl}}/ping' });
    await sendRequest(page, 200);
    await expect(buildResponseLocators(page).body()).toContainText('nativeSmoke');
    await assertPackagedTerminal(page);
    expect((await fs.stat(path.join(userDataPath, 'bruno.db'))).size).toBeGreaterThan(0);

    if (process.platform === 'darwin') {
      await app.evaluate(({ BrowserWindow }) => { BrowserWindow.getAllWindows()[0].close(); });
      await expect.poll(() => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].isVisible())).toBe(false);
      await app.evaluate(({ app }) => { app.emit('activate'); });
      await expect.poll(() => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].isVisible())).toBe(true);
    }
    const sessions = await page.evaluate(() => (window as any).ipcRenderer.invoke('terminal:list-sessions'));
    expect(sessions).toEqual([]);
    const terminalPid = await page.evaluate(async () => {
      const ipc = (window as any).ipcRenderer;
      const session = await ipc.invoke('terminal:create');
      const sessions = await ipc.invoke('terminal:list-sessions');
      return sessions.find((entry: { sessionId: string }) => entry.sessionId === session)?.pid;
    });
    expect(terminalPid).toBeGreaterThan(0);
    await quit(app);
    await expect.poll(() => {
      try {
        process.kill(terminalPid, 0);
        return true;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ESRCH') return false;
        throw error;
      }
    }).toBe(false);

    const reopened = await launchElectronApp({ userDataPath });
    const reopenedPage = await waitForReadyPage(reopened);
    await openCollection(reopenedPage, 'Native Smoke');
    await buildCommonLocators(reopenedPage).sidebar.request('ping').click();
    await selectEnvironment(reopenedPage, 'Local');
    await sendRequest(reopenedPage, 200);
    await quit(reopened);
    expect(readWindowsProtocol()).toBe(protocolBefore);
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});
