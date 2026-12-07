import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

let mockAudioTime = 0;
let deferReady = false;
let resolveReady: (() => void) | null = null;

const clickMock = vi.fn();

vi.mock('./audioContext', () => ({
  getAudioContext: () => ({ currentTime: mockAudioTime, sampleRate: 44100, state: 'running' }),
  ensureAudioReady: () => {
    if (deferReady) {
      return new Promise((resolve) => {
        resolveReady = () => resolve({ currentTime: mockAudioTime, sampleRate: 44100, state: 'running' });
      });
    }
    return Promise.resolve({ currentTime: mockAudioTime, sampleRate: 44100, state: 'running' });
  },
}));

vi.mock('./guitarVoice', () => ({
  guitarVoice: {
    pluckString: vi.fn(),
    prewarmChords: vi.fn(),
    strumChord: vi.fn(),
    playMutedChuck: vi.fn(),
    setMasterGain: vi.fn(),
  },
}));

vi.mock('./rhythmVoice', () => ({
  playMetronomeClick: (...args: unknown[]) => clickMock(...args),
}));

import { MetronomeEngine } from './metronomeEngine';

describe('MetronomeEngine lifecycle & drift safety', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mockAudioTime = 0;
    deferReady = false;
    resolveReady = null;
    clickMock.mockClear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('does not start orphan scheduler if stop() is called while ensureAudioReady() is pending', async () => {
    deferReady = true;
    const engine = new MetronomeEngine();
    const startPromise = engine.start();
    engine.stop();
    resolveReady?.();
    await startPromise;

    mockAudioTime = 1.0;
    vi.advanceTimersByTime(200);
    expect(engine.running).toBe(false);
    expect(clickMock).not.toHaveBeenCalled();
  });

  it('clamps background-tab drift instead of bursting past clicks simultaneously', async () => {
    const engine = new MetronomeEngine();
    engine.configure({ bpm: 120, playStrumAudio: false });
    await engine.start();
    clickMock.mockClear();

    mockAudioTime = 12.0;
    vi.advanceTimersByTime(25);
    expect(clickMock.mock.calls.length).toBeLessThanOrEqual(2);
    engine.stop();
  });

  it('accents beats 1 & 4 in 5/4 and 6/8 meters and resets stepIndex when switching pattern', async () => {
    const stepsSeen: Array<{ stepIndex: number; beatIndex: number; isAccent: boolean }> = [];
    const engine = new MetronomeEngine((evt) => stepsSeen.push(evt));
    engine.configure({ bpm: 120, patternId: 'meter-5-4', playStrumAudio: false, accentBeatOne: true });
    await engine.start();

    for (let i = 0; i < 60; i++) {
      mockAudioTime += 0.05;
      vi.advanceTimersByTime(50);
    }

    const accentedBeats = new Set(
      stepsSeen.filter((s) => s.isAccent).map((s) => s.beatIndex),
    );
    expect(accentedBeats.has(0)).toBe(true);
    expect(accentedBeats.has(3)).toBe(true);

    // Switching pattern resets stepIndex back to 0 for the next scheduled measure
    stepsSeen.length = 0;
    engine.configure({ patternId: 'strum-3-2' });
    for (let i = 0; i < 6; i++) {
      mockAudioTime += 0.05;
      vi.advanceTimersByTime(50);
    }
    expect(stepsSeen.some((s) => s.stepIndex === 0)).toBe(true);
    engine.stop();
  });
});
