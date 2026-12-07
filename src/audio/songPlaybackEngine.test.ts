import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Song } from '../domain/types';

let mockAudioTime = 0;
let pendingReadyResolve: (() => void) | null = null;
let deferEnsureAudioReady = false;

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

const setMasterGainMock = vi.fn();
const strumChordMock = vi.fn();

vi.mock('./guitarVoice', () => ({
  guitarVoice: {
    pluckString: vi.fn(),
    prewarmChords: vi.fn(),
    strumChord: (...args: unknown[]) => strumChordMock(...args),
    playMutedChuck: vi.fn(),
    setMasterGain: (...args: unknown[]) => setMasterGainMock(...args),
  },
}));

vi.mock('./rhythmVoice', () => ({
  playKick: vi.fn(),
  playSnareBrush: vi.fn(),
  playHiHat: vi.fn(),
  playBassPulse: vi.fn(),
  playMetronomeClick: vi.fn(),
}));

import { SongPlaybackEngine, type ScheduledChordSlotEvent } from './songPlaybackEngine';

const TEST_SONG: Song = {
  id: 'test-split-song',
  titleVi: 'Bài thử nghiệm split bar',
  subtitleVi: 'Test',
  grade: 1,
  style: 'Folk / Acoustic',
  bpm: 120, // 2.0s per 4/4 bar
  timeSignature: '4/4',
  key: 'G',
  defaultCapo: 0,
  strummingPatternId: 'down-quarter',
  requiredChordIds: ['G', 'D', 'Em', 'C'],
  tipVi: '',
  sections: [
    {
      label: 'Test',
      measures: [
        { chordId: 'G' },
        { chordId: 'D', secondChordId: 'Em' },
      ],
    },
  ],
};

describe('SongPlaybackEngine chord slot scheduling', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mockAudioTime = 0;
    deferEnsureAudioReady = false;
    pendingReadyResolve = null;
    setMasterGainMock.mockClear();
    strumChordMock.mockClear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('emits full-bar and split-bar chord slots with exact audio times and loopIteration', async () => {
    const slots: ScheduledChordSlotEvent[] = [];
    const engine = new SongPlaybackEngine(TEST_SONG, {
      mixer: { guitar: 0, drums: 0.7, click: 0.3 },
      onChordSlotScheduled: (evt) => slots.push(evt),
    });
    engine.setLoop({ startBar: 0, endBar: 1 });

    await engine.play(false);
    // 2 bars at 120 BPM = 4.0s per loop. Advance 5.2s to cover loop 0 + start of loop 1
    for (let ms = 0; ms <= 5200; ms += 25) {
      mockAudioTime = ms / 1000;
      vi.advanceTimersByTime(25);
    }

    const loop0 = slots.filter((s) => s.loopIteration === 0);
    const loop1 = slots.filter((s) => s.loopIteration === 1);

    expect(loop0).toHaveLength(3);
    expect(loop0[0]).toMatchObject({ barIndex: 0, part: 'full', chordId: 'G' });
    expect(loop0[0].endAudioTime - loop0[0].startAudioTime).toBeCloseTo(2.0, 2);

    expect(loop0[1]).toMatchObject({ barIndex: 1, part: 'first', chordId: 'D' });
    expect(loop0[1].endAudioTime - loop0[1].startAudioTime).toBeCloseTo(1.0, 2);

    expect(loop0[2]).toMatchObject({ barIndex: 1, part: 'second', chordId: 'Em' });
    expect(loop0[2].endAudioTime - loop0[2].startAudioTime).toBeCloseTo(1.0, 2);

    expect(loop1.length).toBeGreaterThanOrEqual(1);
    expect(loop1[0]).toMatchObject({ barIndex: 0, part: 'full', chordId: 'G' });

    engine.dispose();
  });

  it('increments loopIteration on seekToBar while playing so replayed bars get fresh chord slots', async () => {
    const slots: ScheduledChordSlotEvent[] = [];
    const engine = new SongPlaybackEngine(TEST_SONG, {
      onChordSlotScheduled: (evt) => slots.push(evt),
    });

    await engine.play(false);
    mockAudioTime = 0.5;
    vi.advanceTimersByTime(100);
    const iterBeforeSeek = slots[0]?.loopIteration ?? -1;

    engine.seekToBar(0);
    mockAudioTime = 0.7;
    vi.advanceTimersByTime(100);
    const replayed = slots.filter((s) => s.barIndex === 0 && s.loopIteration > iterBeforeSeek);
    expect(replayed.length).toBeGreaterThanOrEqual(1);

    engine.dispose();
  });

  it('never mutates global guitarVoice.setMasterGain when song guitar mixer is muted or changed', async () => {
    const engine = new SongPlaybackEngine(TEST_SONG, {
      mixer: { guitar: 0, drums: 0.7, click: 0.3 },
    });
    engine.setMixer({ guitar: 0, drums: 0.7, click: 0.3 });
    await engine.play(false);
    engine.setMixer({ guitar: 0.5, drums: 0.7, click: 0.3 });
    engine.dispose();

    expect(setMasterGainMock).not.toHaveBeenCalled();
  });

  it('advances visual barFloat smoothly across loop #2 on a 1-bar A-B loop without freezing', async () => {
    const engine = new SongPlaybackEngine(TEST_SONG);
    engine.setLoop({ startBar: 0, endBar: 0 });
    await engine.play(false);

    // 1 bar @ 120 BPM = 2.0s; advance to end of loop #0 (~1.95s)
    let perfMs = 0;
    for (let ms = 0; ms <= 1950; ms += 25) {
      mockAudioTime = ms / 1000;
      perfMs = ms;
      vi.advanceTimersByTime(25);
      engine.getVisualSnapshot(perfMs);
    }
    const endOfLoop0 = engine.getVisualSnapshot(perfMs);
    expect(endOfLoop0.loopIteration).toBe(0);
    expect(endOfLoop0.barFloat).toBeGreaterThan(0.85);

    // Advance into start of loop #1 (~2.3s => ~0.12 into bar 0 of loop #1)
    for (let ms = 1975; ms <= 2300; ms += 25) {
      mockAudioTime = ms / 1000;
      perfMs = ms;
      vi.advanceTimersByTime(25);
    }
    const startOfLoop1 = engine.getVisualSnapshot(perfMs);
    expect(startOfLoop1.loopIteration).toBe(1);
    expect(startOfLoop1.barFloat).toBeLessThan(0.4);

    engine.dispose();
  });

  it('aborts play() cleanly if dispose() runs while ensureAudioReady() is pending', async () => {
    deferEnsureAudioReady = true;
    const states: boolean[] = [];
    const engine = new SongPlaybackEngine(TEST_SONG, {
      onStateChange: ({ isPlaying }) => states.push(isPlaying),
    });

    const playPromise = engine.play(false);
    engine.dispose();
    pendingReadyResolve?.();
    await playPromise;

    mockAudioTime = 0.5;
    vi.advanceTimersByTime(200);
    expect(states).toEqual([]);
    expect(strumChordMock).not.toHaveBeenCalled();
  });

  it('clamps background-tab audio clock drift instead of bursting past-due notes simultaneously', async () => {
    const engine = new SongPlaybackEngine(TEST_SONG);
    engine.setLoop({ startBar: 0, endBar: 1 });
    await engine.play(false);
    strumChordMock.mockClear();

    // Simulate browser throttling timer for 10 seconds while audioTime kept advancing
    mockAudioTime = 10.0;
    vi.advanceTimersByTime(25);

    // Must resync rather than scheduling 20+ past-due quarter-note strums in one tick
    expect(strumChordMock.mock.calls.length).toBeLessThanOrEqual(2);
    engine.dispose();
  });

  it('resumes at seeked mid-loop bar after count-in, clamps effectiveBpm, and handles empty measures safely', async () => {
    const emptyEngine = new SongPlaybackEngine({ ...TEST_SONG, sections: [] });
    await emptyEngine.play(false);
    expect(emptyEngine.getVisualSnapshot().currentBarIndex).toBe(0);
    expect(emptyEngine.getVisualSnapshot().isPlaying).toBe(false);
    emptyEngine.dispose();

    const slotted: ScheduledChordSlotEvent[] = [];
    const multiBarSong: Song = {
      ...TEST_SONG,
      bpm: 220, // 220 * 1.25 = 275 -> clamped to 260
      sections: [
        {
          label: 'Test',
          measures: [
            ...TEST_SONG.sections[0].measures,
            { chordId: 'C' },
            { chordId: 'G' },
          ],
        },
      ],
    };
    const engine = new SongPlaybackEngine(multiBarSong, {
      onChordSlotScheduled: (evt) => slotted.push(evt),
    });
    engine.setTempoMultiplier(1.25); // 275 raw BPM -> clamped to 260
    expect(engine.getVisualSnapshot().effectiveBpm).toBe(260);

    engine.setLoop({ startBar: 0, endBar: 2 });
    engine.seekToBar(2);
    await engine.play(true);

    // Advance past 1 bar @ 260 BPM (~0.92s) count-in + beat 1 of target bar
    for (let ms = 0; ms <= 1200; ms += 25) {
      mockAudioTime = ms / 1000;
      vi.advanceTimersByTime(25);
    }

    expect(slotted.length).toBeGreaterThan(0);
    expect(slotted[0].barIndex).toBe(2);
    engine.dispose();
  });
});
