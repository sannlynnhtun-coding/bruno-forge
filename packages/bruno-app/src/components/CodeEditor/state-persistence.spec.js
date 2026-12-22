import { applyEditorState } from './state-persistence';

describe('persisted editor scroll after mount', () => {
  const originalFrame = global.requestAnimationFrame;
  const originalCancel = global.cancelAnimationFrame;
  let layoutFrame;

  beforeEach(() => {
    global.requestAnimationFrame = jest.fn((callback) => {
      layoutFrame = callback;
      return 42;
    });
    global.cancelAnimationFrame = jest.fn();
  });

  afterEach(() => {
    global.requestAnimationFrame = originalFrame;
    global.cancelAnimationFrame = originalCancel;
  });

  it('restores the saved offset after initial layout stopped short of the bottom', () => {
    let maximum = 5545;
    let top = 0;
    const editor = {
      getDoc: () => ({}),
      refresh: () => { maximum = 5569; },
      scrollTo: (x, y) => { top = Math.min(maximum, y); }
    };
    applyEditorState(editor, { scrollY: 5569 }, 'message');
    expect(top).toBe(5545);
    layoutFrame();
    expect(top).toBe(5569);
  });

  it('lets tab switches and unmount cancel a pending restore', () => {
    const editor = { getDoc: () => ({}), scrollTo: jest.fn() };
    const cancel = applyEditorState(editor, { scrollY: 300 }, 'message');
    cancel();
    expect(cancelAnimationFrame).toHaveBeenCalledWith(42);
  });
});
