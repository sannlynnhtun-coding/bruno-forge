jest.mock('electron', () => ({
  ipcMain: { handle: jest.fn(), on: jest.fn() }
}));
jest.mock('@lydell/node-pty', () => ({ spawn: jest.fn() }));
jest.mock('electron-is-dev', () => false);

const { ipcMain } = require('electron');
const pty = require('@lydell/node-pty');
const TerminalManager = require('../../src/ipc/terminal');

describe('terminal shutdown', () => {
  let manager;
  let exit;
  let terminal;
  let sender;

  beforeEach(() => {
    jest.clearAllMocks();
    terminal = { pid: process.pid, onData: jest.fn(), onExit: jest.fn((callback) => { exit = callback; }), kill: jest.fn() };
    pty.spawn.mockReturnValue(terminal);
    sender = { send: jest.fn(), isDestroyed: () => false };
    manager = new TerminalManager();
    const create = ipcMain.handle.mock.calls.find(([channel]) => channel === 'terminal:create')[1];
    create({ sender });
  });

  it('waits for native terminal exit before completing app shutdown', async () => {
    let completed = false;
    const shutdown = manager.killAll().then(() => { completed = true; });
    await Promise.resolve();
    expect(terminal.kill).toHaveBeenCalledTimes(1);
    expect(completed).toBe(false);
    exit({ exitCode: 0 });
    await shutdown;
    expect(completed).toBe(true);
    expect(manager.pendingExits.size).toBe(0);
  });

  it('also waits for terminal tabs already removed from the UI', async () => {
    manager.cleanup(sender);
    expect(manager.terminals.size).toBe(0);
    let completed = false;
    const shutdown = manager.killAll().then(() => { completed = true; });
    await Promise.resolve();
    expect(completed).toBe(false);
    exit({ exitCode: 0 });
    await shutdown;
    expect(completed).toBe(true);
  });

  it('bounds cleanup when a native exit notification never arrives', async () => {
    jest.useFakeTimers();
    const warning = jest.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const shutdown = manager.killAll();
      await jest.advanceTimersByTimeAsync(10000);
      await shutdown;
      expect(warning).toHaveBeenCalledWith('Timed out waiting for terminal processes to exit');
      expect(jest.getTimerCount()).toBe(0);
    } finally {
      warning.mockRestore();
      jest.useRealTimers();
    }
  });
});
