import { toLocalDateISO } from './analytics';

export interface PlaybackFlushChunk {
  dateISO: string;
  deltaSeconds: number;
  includedInRoutine: boolean;
}

export interface PlaybackSessionTimerOptions {
  minCommitSeconds?: number;
  autoFlushIntervalSeconds?: number;
  maxUnobservedJumpSeconds?: number;
  dateISOFromMs?: (ms: number) => string;
}

function getNextLocalMidnightMs(dateISO: string): number {
  const [y, m, d] = dateISO.split('-').map(Number);
  return new Date(y, m - 1, d + 1, 0, 0, 0, 0).getTime();
}

/**
 * Pure, deterministic playback session accumulator for Song & Easy Riff players.
 * Tracks exact active playback ms (excluding pauses), suppresses sub-3s accidental taps,
 * auto-flushes periodically, splits cleanly across local midnight (00:00), and isolates
 * Routine-clock overlap transitions.
 */
export class PlaybackSessionTimer {
  private readonly minCommitMs: number;
  private readonly autoFlushIntervalMs: number;
  private readonly maxUnobservedJumpMs: number;
  private readonly dateISOFromMs: (ms: number) => string;

  private isPlaying = false;
  private isRoutineClockTicking = false;
  private lastActiveMs: number | null = null;
  private pendingDateISO: string | null = null;
  private pendingMs = 0;
  private sessionCommittedSeconds = 0;
  private hasCommittedOnce = false;

  constructor(options?: PlaybackSessionTimerOptions) {
    this.minCommitMs = Math.max(1, options?.minCommitSeconds ?? 3) * 1000;
    this.autoFlushIntervalMs = Math.max(1, options?.autoFlushIntervalSeconds ?? 15) * 1000;
    this.maxUnobservedJumpMs = Math.max(30, options?.maxUnobservedJumpSeconds ?? 120) * 1000;
    this.dateISOFromMs = options?.dateISOFromMs ?? ((ms) => toLocalDateISO(new Date(ms)));
  }

  private drainPending(out: PlaybackFlushChunk[], requireAutoInterval: boolean, bypassMinThreshold = false): void {
    const thresholdMs = requireAutoInterval
      ? Math.max(this.minCommitMs, this.autoFlushIntervalMs)
      : bypassMinThreshold || this.hasCommittedOnce
        ? 1000
        : this.minCommitMs;

    if (this.pendingMs < thresholdMs || !this.pendingDateISO) return;
    const wholeSeconds = Math.floor(this.pendingMs / 1000);
    if (wholeSeconds <= 0) return;

    this.pendingMs -= wholeSeconds * 1000;
    this.sessionCommittedSeconds += wholeSeconds;
    this.hasCommittedOnce = true;
    out.push({
      dateISO: this.pendingDateISO,
      deltaSeconds: wholeSeconds,
      includedInRoutine: this.isRoutineClockTicking,
    });
  }

  private findDateBoundaryMs(curDate: string, fromMs: number, toMs: number): number | null {
    const localMidnight = getNextLocalMidnightMs(curDate);
    if (
      localMidnight > fromMs &&
      localMidnight <= toMs &&
      this.dateISOFromMs(localMidnight - 1) === curDate &&
      this.dateISOFromMs(localMidnight) !== curDate
    ) {
      return localMidnight;
    }
    if (this.dateISOFromMs(fromMs) !== curDate || this.dateISOFromMs(toMs) === curDate) {
      return null;
    }
    // Binary-search exact boundary millisecond when custom dateISOFromMs uses a non-host timezone
    let lo = fromMs;
    let hi = toMs;
    while (hi - lo > 1) {
      const mid = Math.floor((lo + hi) / 2);
      if (this.dateISOFromMs(mid) === curDate) {
        lo = mid;
      } else {
        hi = mid;
      }
    }
    return hi;
  }

  private advanceActiveUntil(nowMs: number, out: PlaybackFlushChunk[]): void {
    if (!this.isPlaying || this.lastActiveMs === null) return;
    if (!Number.isFinite(nowMs) || nowMs <= this.lastActiveMs) return;

    // Protect against OS sleep, lid-close, phone lock, or bfcache suspension gaps
    if (nowMs - this.lastActiveMs > this.maxUnobservedJumpMs) {
      const nextDate = this.dateISOFromMs(nowMs);
      if (this.pendingDateISO && this.pendingDateISO !== nextDate) {
        this.drainPending(out, false);
        this.pendingMs = 0;
      }
      this.pendingDateISO = nextDate;
      this.lastActiveMs = nowMs;
      return;
    }

    let guard = 0;
    while (this.lastActiveMs < nowMs && guard < 366) {
      guard += 1;
      const curDate = this.pendingDateISO ?? this.dateISOFromMs(this.lastActiveMs);
      this.pendingDateISO = curDate;
      const endDate = this.dateISOFromMs(nowMs);

      if (endDate === curDate) {
        this.pendingMs += nowMs - this.lastActiveMs;
        this.lastActiveMs = nowMs;
        break;
      }

      const boundaryMs = this.findDateBoundaryMs(curDate, this.lastActiveMs, nowMs);
      if (boundaryMs !== null && boundaryMs > this.lastActiveMs && boundaryMs <= nowMs) {
        const totalSpanMs = this.pendingMs + (nowMs - this.lastActiveMs);
        this.pendingMs += boundaryMs - this.lastActiveMs;
        this.lastActiveMs = boundaryMs;
        const meetsCumulativeMin = totalSpanMs >= this.minCommitMs;
        this.drainPending(out, false, meetsCumulativeMin);
        if (!meetsCumulativeMin && !this.hasCommittedOnce) {
          this.pendingMs = 0;
        }
        this.pendingDateISO = this.dateISOFromMs(boundaryMs);
      } else {
        this.drainPending(out, false);
        this.pendingMs = 0;
        this.pendingDateISO = endDate;
        this.pendingMs += nowMs - this.lastActiveMs;
        this.lastActiveMs = nowMs;
        break;
      }
    }
    if (this.lastActiveMs < nowMs) {
      this.lastActiveMs = nowMs;
    }
  }

  syncState(params: { isPlaying: boolean; isRoutineClockTicking: boolean; nowMs: number }): PlaybackFlushChunk[] {
    const out: PlaybackFlushChunk[] = [];
    const { isPlaying, isRoutineClockTicking, nowMs } = params;
    const routineChanged = isRoutineClockTicking !== this.isRoutineClockTicking;

    if (this.isPlaying) {
      this.advanceActiveUntil(nowMs, out);
      if (!isPlaying || routineChanged) {
        this.drainPending(out, false);
        if (routineChanged) {
          this.pendingMs = 0;
        }
      }
      this.isPlaying = isPlaying;
      this.isRoutineClockTicking = isRoutineClockTicking;
      this.lastActiveMs = isPlaying ? nowMs : null;
      if (isPlaying) {
        this.pendingDateISO = this.dateISOFromMs(nowMs);
      }
      return out;
    }

    // Was paused
    const currentDate = this.dateISOFromMs(nowMs);
    if ((this.pendingDateISO && this.pendingDateISO !== currentDate) || routineChanged) {
      this.drainPending(out, false);
      this.pendingMs = 0;
      this.pendingDateISO = currentDate;
    }

    this.isRoutineClockTicking = isRoutineClockTicking;
    if (isPlaying) {
      this.isPlaying = true;
      this.lastActiveMs = nowMs;
      this.pendingDateISO = currentDate;
    }

    return out;
  }

  tick(nowMs: number): PlaybackFlushChunk[] {
    const out: PlaybackFlushChunk[] = [];
    if (!this.isPlaying) return out;
    this.advanceActiveUntil(nowMs, out);
    this.drainPending(out, true);
    return out;
  }

  /**
   * Flushes any eligible accumulated seconds without stopping active playback
   * (safe for `visibilitychange: hidden` and bfcache `pagehide` checkpoints).
   */
  flushCheckpoint(nowMs: number): PlaybackFlushChunk[] {
    const out: PlaybackFlushChunk[] = [];
    if (this.isPlaying) {
      this.advanceActiveUntil(nowMs, out);
    }
    this.drainPending(out, false);
    return out;
  }

  forceFlush(nowMs: number): PlaybackFlushChunk[] {
    const out: PlaybackFlushChunk[] = [];
    if (this.isPlaying) {
      this.advanceActiveUntil(nowMs, out);
    }
    this.drainPending(out, false);
    this.isPlaying = false;
    this.lastActiveMs = null;
    return out;
  }

  /**
   * Re-anchors the active clock after bfcache restoration (`pageshow`) or suspension
   * without crediting the frozen gap as practice time.
   */
  reanchorAfterSuspension(nowMs: number): void {
    if (!Number.isFinite(nowMs)) return;
    const nextDate = this.dateISOFromMs(nowMs);
    if (this.pendingDateISO && this.pendingDateISO !== nextDate) {
      this.pendingMs = 0;
    }
    this.pendingDateISO = nextDate;
    if (this.isPlaying) {
      this.lastActiveMs = nowMs;
    }
  }

  getLiveDisplay(nowMs: number): { sessionElapsedSeconds: number; unflushedSeconds: number } {
    const rawDelta =
      this.isPlaying && this.lastActiveMs !== null && Number.isFinite(nowMs)
        ? Math.max(0, nowMs - this.lastActiveMs)
        : 0;
    const liveMs = rawDelta <= this.maxUnobservedJumpMs ? rawDelta : 0;
    const unflushedSeconds = Math.floor((this.pendingMs + liveMs) / 1000);
    return {
      sessionElapsedSeconds: this.sessionCommittedSeconds + unflushedSeconds,
      unflushedSeconds,
    };
  }
}
