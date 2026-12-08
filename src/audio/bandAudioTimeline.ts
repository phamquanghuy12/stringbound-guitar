import type { BandSongClockEntry } from '../data/bandClocksLoader';
import type { FlattenedMeasure, StrummingPattern } from '../domain/types';
import { getBarDurationForSync } from '../domain/youtubeTrack';
import { computeNormalizedStepOffsets, type LoopBounds } from './lookaheadScheduler';
import type { SongPlaybackSnapshot } from './songPlaybackEngine';
import type { VisualTimelineSource } from './youtubeTimeline';

export interface BandMediaState {
  currentTimeSec: number;
  isPlaying: boolean;
}

export interface BandAudioTimelineOptions {
  songId: string;
  bpm: number;
  measures: FlattenedMeasure[];
  pattern: StrummingPattern;
  getPatternById?: (id: string) => StrummingPattern;
  clockEntry?: BandSongClockEntry | null;
  margin: number;
  speed: number;
  userOffsetSec?: number;
  getMediaState: () => BandMediaState;
}

const DEFAULT_SYNTHETIC_LEAD_BARS = 2;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function findSegmentIndex(boundaries: readonly number[], value: number): number {
  let lo = 0;
  let hi = boundaries.length - 2;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (value < boundaries[mid]) {
      hi = mid - 1;
    } else if (value >= boundaries[mid + 1]) {
      lo = mid + 1;
    } else {
      return mid;
    }
  }
  return clamp(lo, 0, Math.max(0, boundaries.length - 2));
}

/**
 * 60fps VisualTimelineSource driven directly by the real-band `<audio>` element clock
 * and per-song lead-in + live bar timestamps (`band-clocks.json` + stream `margin` / `speed`).
 */
export class BandAudioTimeline implements VisualTimelineSource {
  private bpm: number;
  private measures: FlattenedMeasure[];
  private pattern: StrummingPattern;
  private getPatternById?: (id: string) => StrummingPattern;
  private clockEntry: BandSongClockEntry | null;
  private margin: number;
  private speed: number;
  private userOffsetSec: number;
  private getMediaState: () => BandMediaState;

  // Computed audio-time boundaries (seconds inside the selected speed_N .m4a stream)
  private leadTimes: number[] = [];
  private barStarts: number[] = [];
  private stepOffsetsCache = new Map<string, number[]>();

  // Smooth PLL state interpolating quantized HTMLAudioElement.currentTime updates
  private lastRawMediaSec: number | null = null;
  private anchorPerfSec: number | null = null;
  private anchorMediaSec = 0;
  private lastOutputMediaSec = 0;

  constructor(options: BandAudioTimelineOptions) {
    this.bpm = Number.isFinite(options.bpm) ? clamp(options.bpm, 30, 260) : 100;
    this.measures = options.measures;
    this.pattern = options.pattern;
    this.getPatternById = options.getPatternById;
    this.clockEntry = options.clockEntry ?? null;
    this.margin = Number.isFinite(options.margin) ? Math.max(0, options.margin) : 0;
    this.speed = Number.isFinite(options.speed) ? clamp(options.speed, 0.25, 2) : 1;
    this.userOffsetSec = Number.isFinite(options.userOffsetSec)
      ? clamp(options.userOffsetSec!, -5, 5)
      : 0;
    this.getMediaState = options.getMediaState;
    this.stepOffsetsCache.set(options.pattern.id, computeNormalizedStepOffsets(options.pattern));
    this.rebuildTimeline();
  }

  private resolvePatternForMeasure(measureIndex: number): StrummingPattern {
    const m = this.measures[measureIndex];
    const pid = m?.strummingPatternId;
    if (!pid || pid === this.pattern.id) return this.pattern;
    return this.getPatternById ? this.getPatternById(pid) : this.pattern;
  }

  private getStepOffsets(pattern: StrummingPattern): number[] {
    let cached = this.stepOffsetsCache.get(pattern.id);
    if (!cached) {
      cached = computeNormalizedStepOffsets(pattern);
      this.stepOffsetsCache.set(pattern.id, cached);
    }
    return cached;
  }

  private rebuildTimeline(): void {
    const safeSpeed = this.speed;
    const totalBars = Math.max(1, this.measures.length);
    const mapRaw = (rawSec: number): number =>
      (rawSec + this.margin) / safeSpeed + this.userOffsetSec;

    if (this.clockEntry && this.clockEntry.t.length > 0) {
      const startIdx = Math.max(0, Math.min(this.clockEntry.s, this.clockEntry.t.length - 1));
      const rawT = this.clockEntry.t;

      // Pre-song lead-in bar boundaries: leadTimes[0..startIdx], ending at Bar #1 start
      const leads: number[] = [];
      for (let i = 0; i <= startIdx; i += 1) {
        const mapped = mapRaw(rawT[i] ?? 0);
        const prev = leads.length > 0 ? leads[leads.length - 1] : -Infinity;
        leads.push(Math.max(0, prev, mapped));
      }
      this.leadTimes = leads;

      // Song bar boundaries: barStarts[0..totalBars]
      const bars: number[] = [];
      for (let i = 0; i <= totalBars; i += 1) {
        const idx = startIdx + i;
        if (idx < rawT.length) {
          const mapped = mapRaw(rawT[idx]);
          const prev = bars.length > 0 ? bars[bars.length - 1] : 0;
          bars.push(Math.max(prev + (i > 0 ? 0.05 : 0), mapped));
        } else {
          const prev = bars[bars.length - 1] ?? leads[leads.length - 1] ?? 0;
          const refMeasure = Math.min(Math.max(0, i - 1), totalBars - 1);
          const barPat = this.resolvePatternForMeasure(refMeasure);
          const dur = getBarDurationForSync(this.bpm, barPat.beatsPerBar) / safeSpeed;
          bars.push(prev + dur);
        }
      }
      this.barStarts = bars;
      return;
    }

    // Fallback synthetic 2-bar lead-in when band-clocks.json is still loading or missing
    const firstPat = this.resolvePatternForMeasure(0);
    const firstDur = getBarDurationForSync(this.bpm, firstPat.beatsPerBar) / safeSpeed;
    const headSec = Math.max(0, this.margin / safeSpeed + this.userOffsetSec);
    const leads: number[] = [];
    for (let i = 0; i <= DEFAULT_SYNTHETIC_LEAD_BARS; i += 1) {
      leads.push(headSec + i * firstDur);
    }
    this.leadTimes = leads;

    const bars: number[] = [leads[leads.length - 1]];
    for (let i = 0; i < totalBars; i += 1) {
      const barPat = this.resolvePatternForMeasure(i);
      const dur = getBarDurationForSync(this.bpm, barPat.beatsPerBar) / safeSpeed;
      bars.push(bars[bars.length - 1] + dur);
    }
    this.barStarts = bars;
  }

  updateConfig(
    patch: Partial<
      Pick<
        BandAudioTimelineOptions,
        'clockEntry' | 'margin' | 'speed' | 'userOffsetSec' | 'bpm' | 'measures' | 'pattern'
      >
    >,
  ): void {
    let changed = false;
    if (patch.clockEntry !== undefined && patch.clockEntry !== this.clockEntry) {
      this.clockEntry = patch.clockEntry ?? null;
      changed = true;
    }
    if (patch.margin !== undefined && patch.margin !== this.margin) {
      this.margin = Number.isFinite(patch.margin) ? Math.max(0, patch.margin) : 0;
      changed = true;
    }
    if (patch.speed !== undefined && patch.speed !== this.speed) {
      this.speed = Number.isFinite(patch.speed) ? clamp(patch.speed, 0.25, 2) : 1;
      changed = true;
    }
    if (patch.userOffsetSec !== undefined && patch.userOffsetSec !== this.userOffsetSec) {
      this.userOffsetSec = Number.isFinite(patch.userOffsetSec)
        ? clamp(patch.userOffsetSec, -5, 5)
        : 0;
      changed = true;
    }
    if (patch.bpm !== undefined && patch.bpm !== this.bpm) {
      this.bpm = Number.isFinite(patch.bpm) ? clamp(patch.bpm, 30, 260) : 100;
      changed = true;
    }
    if (patch.measures !== undefined && patch.measures !== this.measures) {
      this.measures = patch.measures;
      changed = true;
    }
    if (patch.pattern !== undefined && patch.pattern !== this.pattern) {
      this.pattern = patch.pattern;
      changed = true;
    }
    if (changed) {
      this.rebuildTimeline();
    }
  }

  notifyExternalSeek(targetSec?: number): void {
    const raw = targetSec ?? this.getMediaState().currentTimeSec;
    const safe = Number.isFinite(raw) ? Math.max(0, raw) : 0;
    this.lastRawMediaSec = safe;
    this.anchorMediaSec = safe;
    this.anchorPerfSec = null;
    this.lastOutputMediaSec = safe;
  }

  resetSmoothing(): void {
    this.lastRawMediaSec = null;
    this.anchorPerfSec = null;
    this.anchorMediaSec = 0;
    this.lastOutputMediaSec = 0;
  }

  getLeadInDurationSeconds(): number {
    return this.barStarts[0] ?? 0;
  }

  getBarStartTimeSeconds(barIndex: number): number {
    if (this.barStarts.length === 0) return 0;
    const idx = clamp(Math.floor(barIndex), 0, this.barStarts.length - 1);
    return this.barStarts[idx];
  }

  getLoopBoundsSeconds(loop: LoopBounds): { startSec: number; endSec: number } {
    const lo = clamp(Math.min(loop.startBar, loop.endBar), 0, Math.max(0, this.measures.length - 1));
    const hi = clamp(Math.max(loop.startBar, loop.endBar), lo, Math.max(0, this.measures.length - 1));
    const startSec = this.getBarStartTimeSeconds(lo);
    const endSec = this.getBarStartTimeSeconds(Math.min(this.barStarts.length - 1, hi + 1));
    return { startSec, endSec: Math.max(startSec + 0.1, endSec) };
  }

  private resolveSmoothMediaSec(media: BandMediaState, perfSec: number): number {
    const raw = Number.isFinite(media.currentTimeSec) ? Math.max(0, media.currentTimeSec) : 0;
    if (!media.isPlaying) {
      this.lastRawMediaSec = raw;
      this.anchorMediaSec = raw;
      this.anchorPerfSec = perfSec;
      this.lastOutputMediaSec = raw;
      return raw;
    }

    if (
      this.lastRawMediaSec === null ||
      this.anchorPerfSec === null ||
      raw + 0.15 < this.lastRawMediaSec
    ) {
      this.lastRawMediaSec = raw;
      this.anchorMediaSec = raw;
      this.anchorPerfSec = perfSec;
      this.lastOutputMediaSec = raw;
      return raw;
    }

    if (Math.abs(raw - this.lastRawMediaSec) > 0.0005) {
      const predicted = this.anchorMediaSec + Math.max(0, perfSec - this.anchorPerfSec);
      const err = raw - predicted;
      if (Math.abs(err) > 0.25) {
        this.anchorMediaSec = raw;
        this.anchorPerfSec = perfSec;
        this.lastOutputMediaSec = raw;
      } else {
        this.anchorMediaSec = predicted + err * 0.3;
        this.anchorPerfSec = perfSec;
      }
      this.lastRawMediaSec = raw;
    }

    const extrapolated = this.anchorMediaSec + Math.max(0, perfSec - this.anchorPerfSec);
    // Prevent runaway scrolling if <audio> stalls while buffering
    const bounded = Math.min(extrapolated, raw + 0.25);
    const smooth = Math.max(this.lastOutputMediaSec, bounded);
    this.lastOutputMediaSec = smooth;
    return smooth;
  }

  getVisualSnapshot(perfMs?: number): SongPlaybackSnapshot {
    const media = this.getMediaState();
    const totalBars = Math.max(1, this.measures.length);
    const rawPerfMs = perfMs ?? (typeof performance !== 'undefined' ? performance.now() : 0);
    const perfSec = (Number.isFinite(rawPerfMs) ? rawPerfMs : 0) / 1000;
    const smoothSec = this.resolveSmoothMediaSec(media, perfSec);
    const effectiveBpm = Math.round(this.bpm * this.speed);

    const songStartSec = this.barStarts[0] ?? 0;

    // Stopped cleanly at the start -> frame Bar #1 on playhead until Play begins
    if (!media.isPlaying && smoothSec <= 0.005) {
      return {
        isPlaying: false,
        isCountIn: false,
        barFloat: 0,
        currentBarIndex: 0,
        currentStepIndex: 0,
        countInBeat: 1,
        totalBars,
        progressRatio: 0,
        effectiveBpm,
        loopIteration: 0,
      };
    }

    // Lead-in phase (before Bar #1 audio onset; 0.5ms epsilon absorbs float rounding)
    if (smoothSec + 0.0005 < songStartSec) {
      const leadBarsCount = Math.max(0, this.leadTimes.length - 1);
      const firstBeats = Math.max(1, this.resolvePatternForMeasure(0).beatsPerBar);
      let barFloat = -Math.max(1, leadBarsCount);
      let beatProgress = 0;

      if (leadBarsCount >= 1) {
        if (smoothSec <= this.leadTimes[0]) {
          barFloat = -leadBarsCount;
          beatProgress = 0;
        } else {
          const seg = findSegmentIndex(this.leadTimes, smoothSec);
          const segStart = this.leadTimes[seg];
          const segEnd = this.leadTimes[seg + 1];
          const frac = clamp((smoothSec - segStart) / Math.max(0.05, segEnd - segStart), 0, 0.9999);
          barFloat = -(leadBarsCount - seg) + frac;
          beatProgress = frac;
        }
      } else {
        const firstDur = Math.max(0.1, (this.barStarts[1] ?? songStartSec + 1.5) - songStartSec);
        barFloat = clamp((smoothSec - songStartSec) / firstDur, -1, -0.0001);
        beatProgress = clamp(barFloat + 1, 0, 0.9999);
      }

      const countInBeat = clamp(Math.floor(beatProgress * firstBeats) + 1, 1, firstBeats);
      return {
        isPlaying: media.isPlaying,
        isCountIn: true,
        barFloat,
        currentBarIndex: 0,
        currentStepIndex: 0,
        countInBeat,
        totalBars,
        progressRatio: 0,
        effectiveBpm,
        loopIteration: 0,
      };
    }

    // Active song measures phase
    const endOfSongSec = this.barStarts[this.barStarts.length - 1] ?? songStartSec;
    if (smoothSec >= endOfSongSec) {
      return {
        isPlaying: media.isPlaying,
        isCountIn: false,
        barFloat: totalBars,
        currentBarIndex: totalBars - 1,
        currentStepIndex: 0,
        countInBeat: 1,
        totalBars,
        progressRatio: 1,
        effectiveBpm,
        loopIteration: 0,
      };
    }

    const currentBarIndex = clamp(findSegmentIndex(this.barStarts, smoothSec), 0, totalBars - 1);
    const barStart = this.barStarts[currentBarIndex];
    const barEnd = this.barStarts[currentBarIndex + 1] ?? barStart + 1.5;
    const barProgress = clamp((smoothSec - barStart) / Math.max(0.05, barEnd - barStart), 0, 0.999);
    const barFloat = currentBarIndex + barProgress;

    const activePattern = this.resolvePatternForMeasure(currentBarIndex);
    const offsets = this.getStepOffsets(activePattern);
    let currentStepIndex = 0;
    for (let s = offsets.length - 1; s >= 0; s -= 1) {
      if (barProgress >= offsets[s] - 0.0001) {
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
      totalBars,
      progressRatio: clamp(barFloat / totalBars, 0, 1),
      effectiveBpm,
      loopIteration: 0,
    };
  }
}
