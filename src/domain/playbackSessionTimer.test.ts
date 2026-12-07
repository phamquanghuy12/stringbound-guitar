import { describe, expect, it } from 'vitest';
import { PlaybackSessionTimer } from './playbackSessionTimer';

describe('PlaybackSessionTimer', () => {
  it('ignores accidental < 3s play-pause tap, preserves remainder, and commits once cumulative reaches >= 3s', () => {
    const timer = new PlaybackSessionTimer({
      minCommitSeconds: 3,
      autoFlushIntervalSeconds: 15,
      dateISOFromMs: () => '2026-12-06',
    });

    // Accidental 1.8s tap
    expect(timer.syncState({ isPlaying: true, isRoutineClockTicking: false, nowMs: 0 })).toEqual([]);
    expect(timer.syncState({ isPlaying: false, isRoutineClockTicking: false, nowMs: 1800 })).toEqual([]);

    // Resume after 3.2s pause for 1.6s => cumulative 3.4s => commits 3s, keeps 400ms remainder
    expect(timer.syncState({ isPlaying: true, isRoutineClockTicking: false, nowMs: 5000 })).toEqual([]);
    expect(timer.syncState({ isPlaying: false, isRoutineClockTicking: false, nowMs: 6600 })).toEqual([
      { dateISO: '2026-12-06', deltaSeconds: 3, includedInRoutine: false },
    ]);

    // Subsequent 700ms burst + 400ms remainder = 1.1s => commits 1s cleanly (threshold already met)
    expect(timer.syncState({ isPlaying: true, isRoutineClockTicking: false, nowMs: 10000 })).toEqual([]);
    expect(timer.syncState({ isPlaying: false, isRoutineClockTicking: false, nowMs: 10700 })).toEqual([
      { dateISO: '2026-12-06', deltaSeconds: 1, includedInRoutine: false },
    ]);

    expect(timer.getLiveDisplay(11000)).toEqual({
      sessionElapsedSeconds: 4,
      unflushedSeconds: 0,
    });
  });

  it('auto-flushes every 15 seconds during continuous playback without double-counting', () => {
    const timer = new PlaybackSessionTimer({
      minCommitSeconds: 3,
      autoFlushIntervalSeconds: 15,
      dateISOFromMs: () => '2026-12-06',
    });

    timer.syncState({ isPlaying: true, isRoutineClockTicking: false, nowMs: 0 });
    expect(timer.tick(10000)).toEqual([]);
    expect(timer.getLiveDisplay(10000)).toEqual({
      sessionElapsedSeconds: 10,
      unflushedSeconds: 10,
    });

    expect(timer.tick(15000)).toEqual([
      { dateISO: '2026-12-06', deltaSeconds: 15, includedInRoutine: false },
    ]);
    expect(timer.tick(20000)).toEqual([]);
    expect(timer.getLiveDisplay(20000)).toEqual({
      sessionElapsedSeconds: 20,
      unflushedSeconds: 5,
    });

    expect(timer.syncState({ isPlaying: false, isRoutineClockTicking: false, nowMs: 23000 })).toEqual([
      { dateISO: '2026-12-06', deltaSeconds: 8, includedInRoutine: false },
    ]);
    expect(timer.getLiveDisplay(25000)).toEqual({
      sessionElapsedSeconds: 23,
      unflushedSeconds: 0,
    });
  });

  it('splits elapsed seconds accurately across local midnight (00:00) rollover', () => {
    const startMs = new Date(2026, 11, 6, 23, 59, 50, 0).getTime(); // 2026-12-06 23:59:50
    const endMs = new Date(2026, 11, 7, 0, 0, 10, 0).getTime(); // 2026-12-07 00:00:10

    const timer = new PlaybackSessionTimer({
      minCommitSeconds: 3,
      autoFlushIntervalSeconds: 60,
    });

    timer.syncState({ isPlaying: true, isRoutineClockTicking: false, nowMs: startMs });
    const chunks = timer.forceFlush(endMs);
    expect(chunks).toEqual([
      { dateISO: '2026-12-06', deltaSeconds: 10, includedInRoutine: false },
      { dateISO: '2026-12-07', deltaSeconds: 10, includedInRoutine: false },
    ]);
  });

  it('flushes prior segment immediately when isRoutineClockTicking toggles mid-playback', () => {
    const timer = new PlaybackSessionTimer({
      minCommitSeconds: 3,
      autoFlushIntervalSeconds: 15,
      dateISOFromMs: () => '2026-12-06',
    });

    timer.syncState({ isPlaying: true, isRoutineClockTicking: true, nowMs: 0 });
    // Routine timer pauses / chimes itemFinished at 8s while song keeps playing
    const transitionChunks = timer.syncState({
      isPlaying: true,
      isRoutineClockTicking: false,
      nowMs: 8000,
    });
    expect(transitionChunks).toEqual([
      { dateISO: '2026-12-06', deltaSeconds: 8, includedInRoutine: true },
    ]);

    // Song pauses 6s later -> standalone segment
    const pauseChunks = timer.syncState({
      isPlaying: false,
      isRoutineClockTicking: false,
      nowMs: 14000,
    });
    expect(pauseChunks).toEqual([
      { dateISO: '2026-12-06', deltaSeconds: 6, includedInRoutine: false },
    ]);
  });

  it('excludes paused gaps from sessionElapsedSeconds and handles clock rollback safely', () => {
    const timer = new PlaybackSessionTimer({
      minCommitSeconds: 3,
      autoFlushIntervalSeconds: 15,
      dateISOFromMs: () => '2026-12-06',
    });

    timer.syncState({ isPlaying: true, isRoutineClockTicking: false, nowMs: 10_000 });
    timer.syncState({ isPlaying: false, isRoutineClockTicking: false, nowMs: 15_000 }); // 5s played
    // 60s pause gap -> does not add to elapsed
    timer.syncState({ isPlaying: true, isRoutineClockTicking: false, nowMs: 75_000 });
    // Clock rolls backward safely
    expect(timer.tick(70_000)).toEqual([]);
    const finalChunks = timer.syncState({ isPlaying: false, isRoutineClockTicking: false, nowMs: 79_000 }); // 4s played
    expect(finalChunks).toEqual([
      { dateISO: '2026-12-06', deltaSeconds: 4, includedInRoutine: false },
    ]);
    expect(timer.getLiveDisplay(80_000).sessionElapsedSeconds).toBe(9);
  });

  it('attributes pre-midnight playback to the previous day when flushed at exact 00:00:00.000', () => {
    const startMs = new Date(2026, 11, 6, 23, 59, 50, 0).getTime(); // 2026-12-06 23:59:50
    const exactMidnightMs = new Date(2026, 11, 7, 0, 0, 0, 0).getTime(); // 2026-12-07 00:00:00.000

    const timer = new PlaybackSessionTimer({
      minCommitSeconds: 3,
      autoFlushIntervalSeconds: 60,
    });

    timer.syncState({ isPlaying: true, isRoutineClockTicking: false, nowMs: startMs });
    expect(timer.forceFlush(exactMidnightMs)).toEqual([
      { dateISO: '2026-12-06', deltaSeconds: 10, includedInRoutine: false },
    ]);
  });

  it('flushes pending seconds without stopping active playback on flushCheckpoint', () => {
    const timer = new PlaybackSessionTimer({
      minCommitSeconds: 3,
      autoFlushIntervalSeconds: 15,
      dateISOFromMs: () => '2026-12-06',
    });

    timer.syncState({ isPlaying: true, isRoutineClockTicking: false, nowMs: 0 });
    expect(timer.flushCheckpoint(6000)).toEqual([
      { dateISO: '2026-12-06', deltaSeconds: 6, includedInRoutine: false },
    ]);

    // Playback continues seamlessly after checkpoint (e.g. visibilitychange/bfcache)
    expect(timer.syncState({ isPlaying: false, isRoutineClockTicking: false, nowMs: 10000 })).toEqual([
      { dateISO: '2026-12-06', deltaSeconds: 4, includedInRoutine: false },
    ]);
    expect(timer.getLiveDisplay(11000).sessionElapsedSeconds).toBe(10);
  });

  it('does not credit multi-hour OS sleep / suspension gaps as active practice time', () => {
    const startMs = new Date(2026, 11, 6, 10, 0, 0, 0).getTime();
    const afterSleepMs = startMs + 8 * 60 * 60 * 1000; // 8 hours later after lid close
    const timer = new PlaybackSessionTimer({
      minCommitSeconds: 3,
      autoFlushIntervalSeconds: 15,
    });

    timer.syncState({ isPlaying: true, isRoutineClockTicking: false, nowMs: startMs });
    // 5s of genuine playback
    expect(timer.flushCheckpoint(startMs + 5000)).toEqual([
      { dateISO: '2026-12-06', deltaSeconds: 5, includedInRoutine: false },
    ]);
    // Laptop sleeps 8 hours while isPlaying stays true -> first tick must NOT credit 28,800s!
    expect(timer.tick(afterSleepMs)).toEqual([]);
    // Resuming active playback for 4s after wake credits only those 4s
    expect(timer.syncState({ isPlaying: false, isRoutineClockTicking: false, nowMs: afterSleepMs + 4000 })).toEqual([
      { dateISO: '2026-12-06', deltaSeconds: 4, includedInRoutine: false },
    ]);
    expect(timer.getLiveDisplay(afterSleepMs + 5000).sessionElapsedSeconds).toBe(9);
  });

  it('reanchors cleanly across bfcache pageshow without crediting frozen time', () => {
    const timer = new PlaybackSessionTimer({
      minCommitSeconds: 3,
      autoFlushIntervalSeconds: 15,
      dateISOFromMs: () => '2026-12-06',
    });

    timer.syncState({ isPlaying: true, isRoutineClockTicking: false, nowMs: 1000 });
    expect(timer.flushCheckpoint(5000)).toEqual([
      { dateISO: '2026-12-06', deltaSeconds: 4, includedInRoutine: false },
    ]);
    // Page frozen in bfcache for 90s, then restored via pageshow
    timer.reanchorAfterSuspension(95_000);
    expect(timer.syncState({ isPlaying: false, isRoutineClockTicking: false, nowMs: 99_000 })).toEqual([
      { dateISO: '2026-12-06', deltaSeconds: 4, includedInRoutine: false },
    ]);
  });

  it('does not leak sub-3s pending ms across isRoutineClockTicking transitions', () => {
    const timer = new PlaybackSessionTimer({
      minCommitSeconds: 3,
      autoFlushIntervalSeconds: 15,
      dateISOFromMs: () => '2026-12-06',
    });

    // Play 2.5s (<3s) inside routine
    timer.syncState({ isPlaying: true, isRoutineClockTicking: true, nowMs: 0 });
    expect(timer.syncState({ isPlaying: true, isRoutineClockTicking: false, nowMs: 2500 })).toEqual([]);

    // Play 1.0s standalone -> must NOT combine 2.5s routine with 1.0s standalone into a 3s standalone chunk!
    expect(timer.syncState({ isPlaying: false, isRoutineClockTicking: false, nowMs: 3500 })).toEqual([]);
  });

  it('splits accurately across midnight using custom dateISOFromMs timezone regardless of host timezone', () => {
    // Use UTC formatter directly so midnight is UTC 00:00:00 (07:00 in UTC+7 host)
    const utcDate = (ms: number) => new Date(ms).toISOString().slice(0, 10);
    const startMs = Date.UTC(2026, 11, 6, 23, 59, 52); // 2026-12-06 23:59:52 UTC
    const endMs = Date.UTC(2026, 11, 7, 0, 0, 8); // 2026-12-07 00:00:08 UTC

    const timer = new PlaybackSessionTimer({
      minCommitSeconds: 3,
      autoFlushIntervalSeconds: 60,
      dateISOFromMs: utcDate,
    });

    timer.syncState({ isPlaying: true, isRoutineClockTicking: false, nowMs: startMs });
    expect(timer.forceFlush(endMs)).toEqual([
      { dateISO: '2026-12-06', deltaSeconds: 8, includedInRoutine: false },
      { dateISO: '2026-12-07', deltaSeconds: 8, includedInRoutine: false },
    ]);
  });
});
