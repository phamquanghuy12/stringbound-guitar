import { useEffect, useRef, useState } from 'react';
import { getSongSecondsForDate, toLocalDateISO } from '../domain/analytics';
import {
  type PlaybackFlushChunk,
  PlaybackSessionTimer,
} from '../domain/playbackSessionTimer';
import type { SongPlayItemKind } from '../domain/types';
import { useAppStore } from '../state/useAppStore';
import { useRoutineSessionStore } from '../state/useRoutineSessionStore';

interface UseActivePlaybackTimerParams {
  itemId: string;
  itemKind: SongPlayItemKind;
  title: string;
  isPlaying: boolean;
}

export interface ActivePlaybackTimerReadout {
  sessionElapsedSeconds: number;
  todayTotalSeconds: number;
}

function dispatchChunks(
  chunks: PlaybackFlushChunk[],
  meta: { itemId: string; itemKind: SongPlayItemKind; title: string },
): void {
  if (chunks.length === 0) return;
  const accumulate = useAppStore.getState().accumulateSongPracticeTime;
  for (const chunk of chunks) {
    void accumulate({
      dateISO: chunk.dateISO,
      itemId: meta.itemId,
      itemKind: meta.itemKind,
      title: meta.title,
      deltaSeconds: chunk.deltaSeconds,
      includedInRoutine: chunk.includedInRoutine,
    });
  }
}

/**
 * Automatically tracks real active playback time for a Song or Easy Riff
 * whenever `isPlaying === true`, flushing periodically (15s), on pause/stop,
 * on routine-clock transitions, across local midnight, on visibilitychange/pagehide
 * checkpoints (without freezing playback across bfcache), and on unmount.
 */
export function useActivePlaybackTimer({
  itemId,
  itemKind,
  title,
  isPlaying,
}: UseActivePlaybackTimerParams): ActivePlaybackTimerReadout {
  const isRoutineClockTicking = useRoutineSessionStore((s) =>
    Boolean(s.activeRoutine && s.isRunning && !s.itemFinished),
  );

  const timerRef = useRef<PlaybackSessionTimer | null>(null);
  if (!timerRef.current) {
    timerRef.current = new PlaybackSessionTimer();
  }
  const titleRef = useRef(title);
  titleRef.current = title;

  const [live, setLive] = useState({ sessionElapsedSeconds: 0, unflushedSeconds: 0 });
  const [todayISO, setTodayISO] = useState(() => toLocalDateISO());

  // Granular selector returning primitive number so unrelated log updates never re-render page
  const persistedTodaySeconds = useAppStore((s) => getSongSecondsForDate(s.practiceLogs, itemId, todayISO));

  // Keep todayISO up-to-date even when paused across local midnight
  useEffect(() => {
    const now = new Date();
    const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();
    const delayMs = Math.max(250, Math.min(24 * 60 * 60 * 1000 + 500, nextMidnight - now.getTime() + 50));
    const timeoutId = setTimeout(() => {
      setTodayISO(toLocalDateISO());
    }, delayMs);
    return () => clearTimeout(timeoutId);
  }, [todayISO]);

  // Reset timer cleanly when switching to a different song/riff (and flush previous item under its own ID)
  useEffect(() => {
    let active = true;
    const scopedItemId = itemId;
    const scopedItemKind = itemKind;
    const scopedTitle = titleRef.current;
    const timer = new PlaybackSessionTimer();
    timerRef.current = timer;
    setLive({ sessionElapsedSeconds: 0, unflushedSeconds: 0 });
    setTodayISO(toLocalDateISO());

    const flushCheckpointNow = () => {
      const now = Date.now();
      const chunks = timer.flushCheckpoint(now);
      dispatchChunks(chunks, {
        itemId: scopedItemId,
        itemKind: scopedItemKind,
        title: scopedTitle,
      });
      if (active) {
        setLive(timer.getLiveDisplay(now));
        const nextDate = toLocalDateISO(new Date(now));
        setTodayISO((prev) => (prev === nextDate ? prev : nextDate));
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushCheckpointNow();
      } else if (active) {
        const nextDate = toLocalDateISO();
        setTodayISO((prev) => (prev === nextDate ? prev : nextDate));
      }
    };

    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        const now = Date.now();
        timer.reanchorAfterSuspension(now);
        if (active) {
          setLive(timer.getLiveDisplay(now));
          const nextDate = toLocalDateISO(new Date(now));
          setTodayISO((prev) => (prev === nextDate ? prev : nextDate));
        }
      }
    };

    window.addEventListener('pagehide', flushCheckpointNow);
    window.addEventListener('pageshow', handlePageShow);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      active = false;
      window.removeEventListener('pagehide', flushCheckpointNow);
      window.removeEventListener('pageshow', handlePageShow);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      const chunks = timer.forceFlush(Date.now());
      dispatchChunks(chunks, {
        itemId: scopedItemId,
        itemKind: scopedItemKind,
        title: scopedTitle,
      });
    };
  }, [itemId, itemKind]);

  // Sync play/pause & routine-clock transitions
  useEffect(() => {
    const timer = timerRef.current;
    if (!timer) return;
    const now = Date.now();
    const chunks = timer.syncState({
      isPlaying,
      isRoutineClockTicking,
      nowMs: now,
    });
    dispatchChunks(chunks, { itemId, itemKind, title: titleRef.current });
    setLive(timer.getLiveDisplay(now));
    setTodayISO(toLocalDateISO(new Date(now)));
  }, [isPlaying, isRoutineClockTicking, itemId, itemKind]);

  // Periodic live UI update (250ms) & 15s / midnight auto-flush while playing
  useEffect(() => {
    if (!isPlaying) return;
    const scopedItemId = itemId;
    const scopedItemKind = itemKind;
    const id = setInterval(() => {
      const timer = timerRef.current;
      if (!timer) return;
      const now = Date.now();
      const chunks = timer.tick(now);
      dispatchChunks(chunks, { itemId: scopedItemId, itemKind: scopedItemKind, title: titleRef.current });
      const nextLive = timer.getLiveDisplay(now);
      setLive((prev) =>
        prev.sessionElapsedSeconds === nextLive.sessionElapsedSeconds &&
        prev.unflushedSeconds === nextLive.unflushedSeconds
          ? prev
          : nextLive,
      );
      const nextDate = toLocalDateISO(new Date(now));
      setTodayISO((prev) => (prev === nextDate ? prev : nextDate));
    }, 250);
    return () => clearInterval(id);
  }, [isPlaying, itemId, itemKind]);

  return {
    sessionElapsedSeconds: live.sessionElapsedSeconds,
    todayTotalSeconds: persistedTodaySeconds + live.unflushedSeconds,
  };
}
