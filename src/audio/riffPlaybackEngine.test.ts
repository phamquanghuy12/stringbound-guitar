import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getRiffById } from '../data/riffs';

let mockAudioTime = 0;
let deferEnsureAudioReady = false;
let pendingReadyResolve: (() => void) | null = null;

const pluckMock = vi.fn();
const prewarmMock = vi.fn();

vi.mock('./audioContext', () => ({
  getAudioContext: () => ({ currentTime: mockAudioTime, sampleRate: 44100, state: 'running' }),
  ensureAudioReady: () => {
    if (deferEnsureAudioReady) {
      return new Promise((resolve) => {
        pendingReadyResolve = () => resolve({ currentTime: mockAudioTime, sampleRate: 44100, state: 'running' });
      });
    }
    return Promise.resolve({ currentTime: mockAudioTime, sampleRate: 44100, state: 'running' });
  },
}));

vi.mock('./guitarVoice', () => ({
  guitarVoice: {
    pluckString: (...args: unknown[]) => pluckMock(...args),
    prewarmChords: (...args: unknown[]) => prewarmMock(...args),
    strumChord: vi.fn(),
    playMutedChuck: vi.fn(),
    setMasterGain: vi.fn(),
  },
}));

vi.mock('./rhythmVoice', () => ({
  playKick: vi.fn(),
  playSnareBrush: vi.fn(),
  playHiHat: vi.fn(),
  playMetronomeClick: vi.fn(),
}));

import { RiffPlaybackEngine } from './riffPlaybackEngine';

describe('RiffPlaybackEngine', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mockAudioTime = 0;
    deferEnsureAudioReady = false;
    pendingReadyResolve = null;
    pluckMock.mockClear();
    prewarmMock.mockClear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('schedules all 7 iconic Seven Nation Army notes (7-7-10-7-5-3-2 on A string) accurately', async () => {
    const riff = getRiffById('riff-seven-nation-army')!;
    expect(riff).toBeDefined();

    const states: boolean[] = [];
    const engine = new RiffPlaybackEngine(riff, {
      onStateChange: (playing) => states.push(playing),
    });
    engine.configure({ tempoMultiplier: 1, loopEnabled: false, playGuitar: true, playDrums: false });

    await engine.play(false); // No count-in: starts directly at bar 0
    expect(prewarmMock).toHaveBeenCalledTimes(1);
    expect(states).toEqual([true]);

    // Seven Nation Army = 2 bars at 120 BPM => 4.0 seconds total
    for (let ms = 0; ms <= 4500; ms += 25) {
      mockAudioTime = ms / 1000;
      vi.advanceTimersByTime(25);
    }

    const playedFrets = pluckMock.mock.calls.map((call) => [call[0], call[1]]);
    expect(playedFrets).toEqual([
      [1, 7],
      [1, 7],
      [1, 10],
      [1, 7],
      [1, 5],
      [1, 3],
      [1, 2],
    ]);

    // End timer fires once cleanly after final bar completes
    expect(states).toEqual([true, false]);
    engine.dispose();
  });

  it('cancels pending end timer cleanly when stopped and restarted', async () => {
    const riff = getRiffById('riff-peter-gunn')!;
    const states: boolean[] = [];
    const engine = new RiffPlaybackEngine(riff, {
      onStateChange: (playing) => states.push(playing),
    });
    engine.configure({ tempoMultiplier: 1, loopEnabled: false });

    await engine.play(false);
    // Advance close to end so endTimerId is queued
    for (let ms = 0; ms <= 2200; ms += 25) {
      mockAudioTime = ms / 1000;
      vi.advanceTimersByTime(25);
    }
    // Stop and restart immediately
    engine.stop();
    const stateLenAfterStop = states.length;
    await engine.play(false);
    expect(states[stateLenAfterStop]).toBe(true);
    // Advance slightly — old end timer must NOT stop the restarted run
    mockAudioTime += 0.2;
    vi.advanceTimersByTime(200);
    expect(states[states.length - 1]).toBe(true);
    engine.dispose();
  });

  it('emits onNoteScheduled events with exact audio timestamps and loopIteration even when playGuitar is muted', async () => {
    const riff = getRiffById('riff-peter-gunn')!; // 1 bar @ 108 BPM (~2.222s/bar), 8 notes
    const scheduled: { loopIteration: number; stepIndex: number; fret: number; expectedAudioTime: number }[] = [];
    const engine = new RiffPlaybackEngine(riff, {
      onNoteScheduled: (evt) => {
        scheduled.push({
          loopIteration: evt.loopIteration,
          stepIndex: evt.stepIndex,
          fret: evt.note.fret,
          expectedAudioTime: evt.expectedAudioTime,
        });
      },
    });
    engine.configure({ tempoMultiplier: 1, loopEnabled: true, playGuitar: false, playDrums: true });

    await engine.play(false);
    // Advance across 1.5 bars so loopIteration 0 completes and loopIteration 1 starts
    for (let ms = 0; ms <= 3000; ms += 25) {
      mockAudioTime = ms / 1000;
      vi.advanceTimersByTime(25);
    }

    // Guitar synth was muted, so zero synthetic guitar plucks!
    expect(pluckMock).toHaveBeenCalledTimes(0);
    // Yet all 8 notes of pass 0 + notes of pass 1 were emitted for realtime mic scoring!
    const pass0 = scheduled.filter((e) => e.loopIteration === 0);
    const pass1 = scheduled.filter((e) => e.loopIteration === 1);
    expect(pass0).toHaveLength(8);
    expect(pass0.map((e) => e.fret)).toEqual([0, 0, 2, 0, 3, 0, 5, 4]);
    expect(pass1.length).toBeGreaterThan(0);
    expect(pass1[0].stepIndex).toBe(0);
    expect(pass1[0].expectedAudioTime).toBeGreaterThan(pass0[7].expectedAudioTime);
    engine.dispose();
  });

  it('aborts play() if dispose() is called while ensureAudioReady() is pending and clamps drift bursts', async () => {
    deferEnsureAudioReady = true;
    const riff = getRiffById('riff-peter-gunn')!;
    const states: boolean[] = [];
    const engine = new RiffPlaybackEngine(riff, {
      onStateChange: (p) => states.push(p),
    });

    const playPromise = engine.play(false);
    engine.dispose();
    pendingReadyResolve?.();
    await playPromise;

    expect(states).toEqual([false]);
    expect(pluckMock).not.toHaveBeenCalled();

    // Now test drift burst clamp on a live engine
    deferEnsureAudioReady = false;
    const engine2 = new RiffPlaybackEngine(riff);
    engine2.configure({ loopEnabled: true, playGuitar: true });
    await engine2.play(false);
    pluckMock.mockClear();

    mockAudioTime = 10.0;
    vi.advanceTimersByTime(25);
    expect(pluckMock.mock.calls.length).toBeLessThanOrEqual(2);
    engine2.dispose();
  });

  it('updates bar anchor endAudioTime on mid-bar tempo changes so barFloat stays smooth', async () => {
    const riff = getRiffById('riff-peter-gunn')!; // 120 BPM, 4/4, sub 2 => 2.0s/bar
    const engine = new RiffPlaybackEngine(riff);
    engine.configure({ tempoMultiplier: 1, loopEnabled: false, playGuitar: true });
    await engine.play(false);

    // Advance half a bar (1.0s), then halve tempo (bar takes much longer to finish)
    for (let ms = 0; ms <= 1000; ms += 25) {
      mockAudioTime = ms / 1000;
      vi.advanceTimersByTime(25);
      engine.getVisualSnapshot(ms);
    }
    engine.configure({ tempoMultiplier: 0.5 });

    // Run until bar finishes at slowed tempo (next 2.0s => total 3.0s)
    for (let ms = 1025; ms <= 2500; ms += 25) {
      mockAudioTime = ms / 1000;
      vi.advanceTimersByTime(25);
    }
    const snapAt2_5s = engine.getVisualSnapshot(2500);
    expect(snapAt2_5s.barFloat).toBeLessThan(0.95);
    engine.dispose();
  });
});
