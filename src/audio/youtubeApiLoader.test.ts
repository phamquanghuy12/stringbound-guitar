import { afterEach, describe, expect, it, vi } from 'vitest';

interface FakeScript {
  src: string;
  async: boolean;
  onerror: (() => void) | null;
  removed: boolean;
  remove: () => void;
}

describe('loadYouTubeIframeAPI retry & cleanup', () => {
  const originalWindow = globalThis.window;
  const originalDocument = globalThis.document;
  const originalNavigator = globalThis.navigator;

  afterEach(() => {
    vi.resetModules();
    vi.restoreAllMocks();
    Object.defineProperty(globalThis, 'window', { value: originalWindow, configurable: true });
    Object.defineProperty(globalThis, 'document', { value: originalDocument, configurable: true });
    Object.defineProperty(globalThis, 'navigator', { value: originalNavigator, configurable: true });
  });

  it('removes failed script tag on error so subsequent retries inject a fresh script and resolve', async () => {
    const scripts: FakeScript[] = [];
    const fakeWindow: Record<string, unknown> = {
      setTimeout: globalThis.setTimeout.bind(globalThis),
    };
    const fakeDocument = {
      head: {
        appendChild: (el: FakeScript) => {
          scripts.push(el);
        },
      },
      createElement: () => {
        const s: FakeScript = {
          src: '',
          async: false,
          onerror: null,
          removed: false,
          remove: () => {
            s.removed = true;
            const idx = scripts.indexOf(s);
            if (idx >= 0) scripts.splice(idx, 1);
          },
        };
        return s;
      },
      querySelector: () => scripts.find((s) => s.src.startsWith('https://www.youtube.com/iframe_api')) ?? null,
    };

    Object.defineProperty(globalThis, 'window', { value: fakeWindow, configurable: true });
    Object.defineProperty(globalThis, 'document', { value: fakeDocument, configurable: true });
    Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true });

    const { loadYouTubeIframeAPI } = await import('./youtubeApiLoader');

    // Attempt 1 fails with script.onerror
    const p1 = loadYouTubeIframeAPI(100);
    expect(scripts).toHaveLength(1);
    const firstScript = scripts[0];
    firstScript.onerror?.();
    await expect(p1).rejects.toThrow();

    // Failed script tag MUST have been removed so retry actually loads YouTube again
    expect(firstScript.removed).toBe(true);
    expect(scripts).toHaveLength(0);

    // Attempt 2 injects a fresh script and succeeds when onYouTubeIframeAPIReady fires
    const p2 = loadYouTubeIframeAPI(100);
    expect(scripts).toHaveLength(1);
    const fakeYT = { Player: class {} };
    fakeWindow.YT = fakeYT;
    (fakeWindow.onYouTubeIframeAPIReady as (() => void) | undefined)?.();

    await expect(p2).resolves.toBe(fakeYT);
  });
});
