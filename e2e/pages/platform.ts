import { Page, expect } from '../playwright';

export async function assertPackagedTerminal(page: Page) {
  const output = await page.evaluate(async (windows) => {
    const ipc = (window as any).ipcRenderer;
    const session = await ipc.invoke('terminal:create');
    if (!session) throw new Error('Packaged native PTY could not start');
    try {
      return await new Promise<string>((resolve, reject) => {
        let buffer = '';
        const timer = setTimeout(onTimeout, 15000);
        const unsubscribe = ipc.on('terminal:data:' + session, (data: string) => {
          buffer += data;
          if (buffer.includes('BRUNO_NATIVE_42')) {
            clearTimeout(timer);
            unsubscribe();
            resolve(buffer);
          }
        });
        function onTimeout() {
          unsubscribe();
          reject(new Error('Terminal did not print the expected marker'));
        }
        ipc.send('terminal:resize', session, { cols: 100, rows: 30 });
        ipc.send('terminal:input', session, windows
          ? 'Write-Output ("BRUNO_NATIVE_" + (6*7))\r'
          : 'echo BRUNO_NATIVE_$((6*7))\r');
      });
    } finally {
      ipc.send('terminal:kill', session);
    }
  }, process.platform === 'win32');
  expect(output).toContain('BRUNO_NATIVE_42');
  await expect.poll(() => page.evaluate(() => (window as any).ipcRenderer.invoke('terminal:list-sessions'))).toEqual([]);
}
