import { setupCodeMirrorResizeRefresh } from './resize';

describe('CodeMirror resize scroll restoration', () => {
  const originalObserver = global.ResizeObserver;
  const originalFrame = global.requestAnimationFrame;
  let resize;

  beforeEach(() => {
    global.ResizeObserver = class {
      constructor(callback) { resize = callback; }
      observe() {}
      disconnect() {}
    };
    global.requestAnimationFrame = (callback) => {
      callback(); return 1;
    };
  });

  afterEach(() => {
    global.ResizeObserver = originalObserver;
    global.requestAnimationFrame = originalFrame;
  });

  it.each([0, 300, 600])('preserves the scroll anchor when content grows from scrollTop %i', (top) => {
    let info = { top, height: 1000, clientHeight: 400 };
    const editor = {
      getScrollInfo: () => info,
      refresh: () => { info = { ...info, height: 1024 }; },
      scrollTo: jest.fn()
    };
    const cleanup = setupCodeMirrorResizeRefresh(editor, document.createElement('div'));
    resize();
    if (top === 600) {
      expect(editor.scrollTo).toHaveBeenCalledWith(null, 1024);
    } else {
      expect(editor.scrollTo).not.toHaveBeenCalled();
    }
    cleanup();
  });
});
