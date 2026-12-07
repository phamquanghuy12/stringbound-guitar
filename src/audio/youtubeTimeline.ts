import type { FlattenedMeasure, StrummingPattern } from '../domain/types';
import {
  getBarDurationForSync,
  getBarStartTimeSeconds,
  getLoopTimeBounds,
} from '../domain/youtubeTrack';
import {
  computeCumulativeMeasureTimeline,
  computeNormalizedStepOffsets,
  type CumulativeMeasureTimeline,
  type LoopBounds,
} from './lookaheadScheduler';
import type { SongPlaybackSnapshot } from './songPlaybackEngine';

/**
 * Minimal read-only contract polled by ChordHighwayCanvas at 60Hz/120Hz via requestAnimationFrame.
 * Implemented by both `SongPlaybackEngine` (Web Audio Synth) and `YouTubeSyncTimeline` (YouTube IFrame).
 */
export interface VisualTimelineSource {
  getVisualSnapshot(perfMs?: number): SongPlaybackSnapshot;
}

export interface YouTubeMediaState {
  currentTimeSec: number;
  isPlaying: boolean;
  playbackRate: number;
}

export interface YouTubeSyncTimelineOptions {
  totalBars: number;
  pattern: StrummingPattern;
  measures?: FlattenedMeasure[];
  getPatternById?: (id: string) => StrummingPattern;
  offsetSeconds: number;
  syncBpm: number;
  wrapProgression: boolean;
  getMediaState: () => YouTubeMediaState;
}

/**
 * Drift-free smooth 60fps timeline adapter translating quantized YouTube `getCurrentTime()` readings
 * (~250ms hardware quanta) into continuous `SongPlaybackSnapshot` frames for `ChordHighwayCanvas`.
 */
export class YouTubeSyncTimeline implements VisualTimelineSource {
  private totalBars: number;
  private pattern: StrummingPattern;
  private measures?: FlattenedMeasure[];
  private getPatternById?: (id: string) => StrummingPattern;
  private cumulativeTimeline: CumulativeMeasureTimeline | null = null;
  private stepOffsetsCache = new Map<string, number[]>();
  private offsetSeconds: number;
  private syncBpm: number;
  private wrapProgression: boolean;
  private getMediaState: () => YouTubeMediaState;

  // Precomputed normalized step boundaries (0..1) inside each bar (respects shuffle swing)
  private stepNormalizedOffsets: number[];

  // Rate-aware PLL smoothing state so 250ms YT quanta never stutter on 60Hz/120Hz Canvas
  private lastRawMediaSec: number | null = null;
  private anchorPerfSec: number | null = null;
  private anchorMediaSec = 0;
  private lastPlaybackRate = 1;
  private lastOutputMediaSec = 0;
  private lastLoopWrapAtMs = -Infinity;

  constructor(options: YouTubeSyncTimelineOptions) {
    this.totalBars = Math.max(1, options.totalBars);
    this.pattern = options.pattern;
    this.measures = options.measures;
    this.getPatternById = options.getPatternById;
    this.offsetSeconds =
      Number.isFinite(options.offsetSeconds) ? Math.max(0, Math.min(600, options.offsetSeconds)) : 0;
    this.syncBpm =
      Number.isFinite(options.syncBpm) ? Math.max(40, Math.min(240, options.syncBpm)) : 100;
    this.wrapProgression = options.wrapProgression;
    this.getMediaState = options.getMediaState;
    this.stepNormalizedOffsets = computeNormalizedStepOffsets(options.pattern);
    this.stepOffsetsCache.set(options.pattern.id, this.stepNormalizedOffsets);
    this.rebuildCumulativeTimeline();
  }

  private resolvePatternById(patternId: string): StrummingPattern {
    if (!patternId || patternId === this.pattern.id) return this.pattern;
    return this.getPatternById ? this.getPatternById(patternId) : this.pattern;
  }

  private rebuildCumulativeTimeline(): void {
    if (!this.measures || this.measures.length === 0) {
      this.cumulativeTimeline = null;
      return;
    }
    this.cumulativeTimeline = computeCumulativeMeasureTimeline(
      this.measures,
      this.syncBpm,
      1,
      (pid) => this.resolvePatternById(pid),
    );
  }

  updateConfig(patch: {
    offsetSeconds?: number;
    syncBpm?: number;
    wrapProgression?: boolean;
  }): void {
    let bpmChanged = false;
    if (patch.offsetSeconds !== undefined && Number.isFinite(patch.offsetSeconds)) {
      this.offsetSeconds = Math.max(0, Math.min(600, patch.offsetSeconds));
    }
    if (patch.syncBpm !== undefined && Number.isFinite(patch.syncBpm)) {
      const nextBpm = Math.max(40, Math.min(240, patch.syncBpm));
      bpmChanged = nextBpm !== this.syncBpm;
      this.syncBpm = nextBpm;
    }
    if (patch.wrapProgression !== undefined) {
      this.wrapProgression = patch.wrapProgression;
    }
    if (bpmChanged) {
      this.rebuildCumulativeTimeline();
    }
  }

  resetClock(mediaSec?: number): void {
    this.lastRawMediaSec = null;
    this.anchorPerfSec = null;
    this.anchorMediaSec = mediaSec ?? 0;
    this.lastOutputMediaSec = mediaSec ?? 0;
  }

  getBarDurationSeconds(): number {
    return getBarDurationForSync(this.syncBpm, this.pattern.beatsPerBar);
  }

  getBarStartTimeSeconds(barIndex: number): number {
    if (this.cumulativeTimeline && this.cumulativeTimeline.bars.length > 0) {
      const clamped = Math.max(0, Math.min(this.cumulativeTimeline.bars.length - 1, barIndex));
      return Math.max(0, this.offsetSeconds + this.cumulativeTimeline.bars[clamped].startSec);
    }
    return getBarStartTimeSeconds(this.offsetSeconds, this.getBarDurationSeconds(), barIndex);
  }

  /**
   * Returns the loop start timestamp (in seconds) when `mediaTimeSec` reaches or passes
   * the active A-B loop end boundary, or `null` if no seek wrap is needed.
   */
  getLoopWrapTargetSeconds(mediaTimeSec: number, loop: LoopBounds | null): number | null {
    if (!loop) return null;
    if (this.cumulativeTimeline && this.cumulativeTimeline.bars.length > 0) {
      const bars = this.cumulativeTimeline.bars;
      const startIdx = Math.max(0, Math.min(bars.length - 1, Math.min(loop.startBar, loop.endBar)));
      const endIdx = Math.max(startIdx, Math.min(bars.length - 1, Math.max(loop.startBar, loop.endBar)));
      const startSeconds = this.offsetSeconds + bars[startIdx].startSec;
      const endSeconds = this.offsetSeconds + bars[endIdx].endSec;
      if (mediaTimeSec >= endSeconds - 0.04) {
        return startSeconds;
      }
      return null;
    }
    const barDur = this.getBarDurationSeconds();
    const { startSeconds, endSeconds } = getLoopTimeBounds(this.offsetSeconds, barDur, loop);
    if (mediaTimeSec >= endSeconds - 0.04) {
      return startSeconds;
    }
    return null;
  }

  /**
   * Cooldown-debounced loop wrap trigger safe for 100ms polling against async YouTube `seekTo`.
   * Suppresses repeated `seekTo` calls while YouTube's postMessage seek settles and avoids
   * infinite seeks if `startSeconds` exceeds the video's duration.
   */
  consumeLoopWrapTarget(
    mediaTimeSec: number,
    durationSec: number,
    loop: LoopBounds | null,
    nowMs: number,
    cooldownMs = 450,
  ): number | null {
    const target = this.getLoopWrapTargetSeconds(mediaTimeSec, loop);
    if (target === null) return null;
    if (Number.isFinite(durationSec) && durationSec > 0 && target >= durationSec - 0.05) {
      return null;
    }
    if (nowMs - this.lastLoopWrapAtMs < cooldownMs) {
      return null;
    }
    this.lastLoopWrapAtMs = nowMs;
    return target;
  }

  private resolveSmoothMediaSec(media: YouTubeMediaState, perfSec: number): number {
    const rate = Number.isFinite(media.playbackRate) && media.playbackRate > 0 ? media.playbackRate : 1;
    const rawCurrentTime = Number.isFinite(media.currentTimeSec) ? media.currentTimeSec : this.lastOutputMediaSec;

    if (!media.isPlaying) {
      this.lastRawMediaSec = rawCurrentTime;
      this.anchorPerfSec = perfSec;
      this.anchorMediaSec = rawCurrentTime;
      this.lastPlaybackRate = rate;
      this.lastOutputMediaSec = rawCurrentTime;
      return rawCurrentTime;
    }

    if (this.lastRawMediaSec === null || this.anchorPerfSec === null) {
      this.lastRawMediaSec = rawCurrentTime;
      this.anchorPerfSec = perfSec;
      this.anchorMediaSec = rawCurrentTime;
      this.lastPlaybackRate = rate;
      this.lastOutputMediaSec = rawCurrentTime;
      return rawCurrentTime;
    }

    // Re-anchor smoothly when playbackRate changes
    if (Math.abs(rate - this.lastPlaybackRate) > 0.001) {
      const elapsed = Math.max(0, perfSec - this.anchorPerfSec);
      this.anchorMediaSec = this.anchorMediaSec + elapsed * this.lastPlaybackRate;
      this.anchorPerfSec = perfSec;
      this.lastPlaybackRate = rate;
    }

    // Reconcile when YouTube emits a fresh currentTime quantum
    if (Math.abs(rawCurrentTime - this.lastRawMediaSec) > 0.0005) {
      const predicted = this.anchorMediaSec + Math.max(0, perfSec - this.anchorPerfSec) * rate;
      const err = rawCurrentTime - predicted;
      if (Math.abs(err) > 0.35) {
        // Explicit user seek, loop wrap, or buffer jump -> snap immediately
        this.anchorMediaSec = rawCurrentTime;
        this.anchorPerfSec = perfSec;
        this.lastOutputMediaSec = rawCurrentTime;
      } else {
        // Gentle phase-lock prevents sudden jumps while staying locked to YouTube audio
        this.anchorMediaSec = predicted + err * 0.25;
        this.anchorPerfSec = perfSec;
      }
      this.lastRawMediaSec = rawCurrentTime;
    }

    const extrapolated = this.anchorMediaSec + Math.max(0, perfSec - this.anchorPerfSec) * rate;
    // Cap forward extrapolation past last YouTube quantum so buffering stalls stop scrolling smoothly
    const bounded = Math.min(extrapolated, rawCurrentTime + 0.35 * rate);
    // Clamp minor jitter backward unless an explicit snap already happened
    const smooth = Math.max(this.lastOutputMediaSec, bounded);
    this.lastOutputMediaSec = smooth;
    return smooth;
  }

  getVisualSnapshot(perfMs?: number): SongPlaybackSnapshot {
    const media = this.getMediaState();
    const rate = Number.isFinite(media.playbackRate) && media.playbackRate > 0 ? media.playbackRate : 1;
    const rawPerfMs = perfMs ?? (typeof performance !== 'undefined' ? performance.now() : 0);
    const perfSec = (Number.isFinite(rawPerfMs) ? rawPerfMs : 0) / 1000;
    const smoothSec = this.resolveSmoothMediaSec(media, perfSec);
    const effectiveBpm = Math.round(this.syncBpm * rate);

    if (this.cumulativeTimeline && this.cumulativeTimeline.bars.length > 0) {
      const bars = this.cumulativeTimeline.bars;
      const elapsedSec = smoothSec - this.offsetSeconds;
      if (elapsedSec < 0) {
        const firstBarDur = Math.max(0.1, bars[0].durationSec);
        const rawCountIn = elapsedSec / firstBarDur;
        const clampedCountInFloat = Math.max(-1, rawCountIn);
        const countInProgress = clampedCountInFloat + 1;
        const firstBeats = Math.max(1, bars[0].beatsPerBar);
        const countInBeat = Math.max(1, Math.min(firstBeats, Math.floor(countInProgress * firstBeats) + 1));
        return {
          isPlaying: media.isPlaying,
          isCountIn: media.isPlaying && rawCountIn >= -1.05,
          barFloat: media.isPlaying ? clampedCountInFloat : 0,
          currentBarIndex: 0,
          currentStepIndex: 0,
          countInBeat,
          totalBars: this.totalBars,
          progressRatio: 0,
          effectiveBpm,
          loopIteration: 0,
        };
      }

      const totalDur = Math.max(0.1, this.cumulativeTimeline.totalDurationSec);
      let loopIteration = 0;
      let songTimeSec = elapsedSec;
      if (this.wrapProgression && songTimeSec >= totalDur) {
        loopIteration = Math.floor(songTimeSec / totalDur);
        songTimeSec = songTimeSec % totalDur;
      }

      let currentBarIndex = bars.length - 1;
      let barProgress = 0.999;
      let barFloat = bars.length;
      if (songTimeSec < totalDur) {
        let lo = 0;
        let hi = bars.length - 1;
        while (lo <= hi) {
          const mid = (lo + hi) >> 1;
          if (songTimeSec < bars[mid].startSec) {
            hi = mid - 1;
          } else if (songTimeSec >= bars[mid].endSec) {
            lo = mid + 1;
          } else {
            currentBarIndex = mid;
            break;
          }
        }
        const activeBar = bars[currentBarIndex];
        barProgress = Math.max(0, Math.min(0.999, (songTimeSec - activeBar.startSec) / Math.max(0.05, activeBar.durationSec)));
        barFloat = currentBarIndex + barProgress;
      }

      const activePattern = this.resolvePatternById(bars[currentBarIndex].patternId);
      let offsets = this.stepOffsetsCache.get(activePattern.id);
      if (!offsets) {
        offsets = computeNormalizedStepOffsets(activePattern);
        this.stepOffsetsCache.set(activePattern.id, offsets);
      }

      let currentStepIndex = 0;
      for (let s = offsets.length - 1; s >= 0; s--) {
        if (barProgress >= offsets[s]) {
          currentStepIndex = s;
          break;
        }
      }

      return {
        isPlaying: media.isPlaying,
        isCountIn: false,
        barFloat,
        currentBarIndex,
        currentStepIndex,
        countInBeat: 1,
        totalBars: this.totalBars,
        progressRatio: this.totalBars > 0 ? Math.max(0, Math.min(1, barFloat / this.totalBars)) : 0,
        effectiveBpm,
        loopIteration,
      };
    }

    const barDur = Math.max(0.1, this.getBarDurationSeconds());
    const rawBarFloat = (smoothSec - this.offsetSeconds) / barDur;

    // Lead-in before offsetSeconds -> visual count-in on final bar before Bar #1
    if (rawBarFloat < 0) {
      const clampedCountInFloat = Math.max(-1, rawBarFloat);
      const countInProgress = clampedCountInFloat + 1; // 0..1 inside the count-in bar
      const countInBeat = Math.max(
        1,
        Math.min(this.pattern.beatsPerBar, Math.floor(countInProgress * this.pattern.beatsPerBar) + 1),
      );
      return {
        isPlaying: media.isPlaying,
        isCountIn: media.isPlaying && rawBarFloat >= -1.05,
        barFloat: media.isPlaying ? clampedCountInFloat : 0,
        currentBarIndex: 0,
        currentStepIndex: 0,
        countInBeat,
        totalBars: this.totalBars,
        progressRatio: 0,
        effectiveBpm,
        loopIteration: 0,
      };
    }

    let barFloat = rawBarFloat;
    let loopIteration = 0;

    if (this.wrapProgression && barFloat >= this.totalBars) {
      loopIteration = Math.floor(barFloat / this.totalBars);
      barFloat = barFloat % this.totalBars;
    } else if (!this.wrapProgression && barFloat >= this.totalBars) {
      barFloat = this.totalBars;
    }

    const currentBarIndex = Math.max(0, Math.min(this.totalBars - 1, Math.floor(barFloat)));
    const barProgress = barFloat >= this.totalBars ? 0.999 : barFloat - Math.floor(barFloat);

    let currentStepIndex = 0;
    for (let s = this.stepNormalizedOffsets.length - 1; s >= 0; s--) {
      if (barProgress >= this.stepNormalizedOffsets[s]) {
        currentStepIndex = s;
        break;
      }
    }

    return {
      isPlaying: media.isPlaying,
      isCountIn: false,
      barFloat,
      currentBarIndex,
      currentStepIndex,
      countInBeat: 1,
      totalBars: this.totalBars,
      progressRatio: this.totalBars > 0 ? Math.max(0, Math.min(1, barFloat / this.totalBars)) : 0,
      effectiveBpm,
      loopIteration,
    };
  }
}
