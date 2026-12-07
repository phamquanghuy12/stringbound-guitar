import { afterEach, describe, expect, it, vi } from 'vitest';

const ensureAudioReadyMock = vi.fn();

vi.mock('./audioContext', () => ({
  ensureAudioReady: (...args: unknown[]) => ensureAudioReadyMock(...args),
}));

import { startMicSession } from './micManager';

describe('micManager MediaStream cleanup on post-getUserMedia errors', () => {
  const originalNavigator = globalThis.navigator;

  afterEach(() => {
    vi.restoreAllMocks();
    ensureAudioReadyMock.mockReset();
    Object.defineProperty(globalThis, 'navigator', {
      value: originalNavigator,
      configurable: true,
    });
  });

  it('stops all acquired MediaStream tracks when ensureAudioReady or Analyser setup throws', async () => {
    const stopTrack = vi.fn();
    const fakeStream = { getTracks: () => [{ stop: stopTrack }] } as unknown as MediaStream;

    Object.defineProperty(globalThis, 'navigator', {
      value: {
        mediaDevices: {
          getUserMedia: vi.fn().mockResolvedValue(fakeStream),
        },
      },
      configurable: true,
    });

    ensureAudioReadyMock.mockRejectedValueOnce(new Error('AudioContext failed'));

    const res = await startMicSession(8192);
    expect(res.ok).toBe(false);
    expect(stopTrack).toHaveBeenCalledTimes(1);
  });
});
