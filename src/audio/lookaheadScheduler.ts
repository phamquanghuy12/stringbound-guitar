/**
 * Pure timing math + Chris Wilson Web Audio Lookahead Scheduler.
 * Separating step math lets Vitest verify tempo scaling, shuffle swing,
 * count-in bars, and A-B loop boundaries with zero drift.
 */

export interface StepTimingSpec {
  bpm: number;
  tempoMultiplier: number; // 0.5..1.25
  beatsPerBar: number;
  subdivision: number; // steps per beat (2, 3, or 4)
  shuffleRatio?: number; // e.g. 0.66 for swung 8th notes
}

function safePositiveNumber(value: number, fallback: number): number {
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

export function getEffectiveBpm(bpm: number, tempoMultiplier: number): number {
  const safeBpm = safePositiveNumber(bpm, 100);
  const safeMult = safePositiveNumber(tempoMultiplier, 1);
  return Math.max(30, Math.min(260, safeBpm * safeMult));
}

export function getBarDurationSeconds(spec: StepTimingSpec): number {
  const effectiveBpm = getEffectiveBpm(spec.bpm, spec.tempoMultiplier);
  const beatsPerBar = safePositiveNumber(spec.beatsPerBar, 4);
  return (60 / effectiveBpm) * beatsPerBar;
}

/**
 * Duration of a single subdivision step inside a bar (supports shuffle swing on subdivision === 2).
 */
export function getStepDurationSeconds(spec: StepTimingSpec, stepIndexInBar: number): number {
  const effectiveBpm = getEffectiveBpm(spec.bpm, spec.tempoMultiplier);
  const beatDur = 60 / effectiveBpm;
  const subdivision = Math.max(1, Math.round(safePositiveNumber(spec.subdivision, 2)));
  if (
    subdivision === 2 &&
    spec.shuffleRatio !== undefined &&
    Number.isFinite(spec.shuffleRatio) &&
    spec.shuffleRatio !== 0.5
  ) {
    const ratio = Math.max(0.25, Math.min(0.75, spec.shuffleRatio));
    const isEven = stepIndexInBar % 2 === 0;
    return isEven ? beatDur * ratio : beatDur * (1 - ratio);
  }
  return beatDur / subdivision;
}

/** Cumulative offset in seconds from bar start to `stepIndexInBar`. */
export function getStepOffsetInBarSeconds(spec: StepTimingSpec, stepIndexInBar: number): number {
  let offset = 0;
  for (let i = 0; i < stepIndexInBar; i++) {
    offset += getStepDurationSeconds(spec, i);
  }
  return offset;
}

/**
 * Precomputes normalized step start positions (0..1) within one bar, respecting shuffle swing.
 */
export function computeNormalizedStepOffsets(
  pattern: Pick<StepTimingSpec, 'beatsPerBar' | 'subdivision' | 'shuffleRatio'> & {
    stepCount?: number;
    steps?: readonly unknown[];
  },
): number[] {
  const beatsPerBar = safePositiveNumber(pattern.beatsPerBar, 4);
  const subdivision = Math.max(1, Math.round(safePositiveNumber(pattern.subdivision, 2)));
  const count = Math.max(
    1,
    pattern.stepCount ?? pattern.steps?.length ?? Math.round(beatsPerBar * subdivision),
  );
  const spec: StepTimingSpec = {
    bpm: 100,
    tempoMultiplier: 1,
    beatsPerBar,
    subdivision,
    shuffleRatio: pattern.shuffleRatio,
  };
  const barDur = getBarDurationSeconds(spec);
  return Array.from({ length: count }, (_, idx) => getStepOffsetInBarSeconds(spec, idx) / barDur);
}

/**
 * Precomputes cumulative bar durations (in seconds) and relative width units across mixed-meter measures.
 */
export interface CumulativeBarTiming {
  barIndex: number;
  startSec: number;
  endSec: number;
  durationSec: number;
  beatsPerBar: number;
  widthUnits: number;
  patternId: string;
}

export interface CumulativeMeasureTimeline {
  bars: CumulativeBarTiming[];
  totalDurationSec: number;
  baseBeatsPerBar: number;
}

export function computeCumulativeMeasureTimeline(
  measures: ReadonlyArray<{ strummingPatternId: string }>,
  bpm: number,
  tempoMultiplier: number,
  resolvePattern: (patternId: string) => { id: string; beatsPerBar: number; subdivision: number; shuffleRatio?: number },
): CumulativeMeasureTimeline {
  const firstPattern = measures[0] ? resolvePattern(measures[0].strummingPatternId) : null;
  const baseBeatsPerBar = safePositiveNumber(firstPattern?.beatsPerBar ?? 4, 4);
  const bars: CumulativeBarTiming[] = [];
  let cursorSec = 0;

  for (let i = 0; i < measures.length; i++) {
    const p = resolvePattern(measures[i].strummingPatternId);
    const beatsPerBar = safePositiveNumber(p.beatsPerBar, baseBeatsPerBar);
    const durationSec = getBarDurationSeconds({
      bpm,
      tempoMultiplier,
      beatsPerBar,
      subdivision: p.subdivision,
      shuffleRatio: p.shuffleRatio,
    });
    const endSec = cursorSec + durationSec;
    bars.push({
      barIndex: i,
      startSec: cursorSec,
      endSec,
      durationSec,
      beatsPerBar,
      widthUnits: beatsPerBar / baseBeatsPerBar,
      patternId: p.id,
    });
    cursorSec = endSec;
  }

  return {
    bars,
    totalDurationSec: cursorSec,
    baseBeatsPerBar,
  };
}

export interface SongCursor {
  /** -1 = count-in bar, 0..totalBars-1 = song bar */
  barIndex: number;
  stepIndex: number;
}

export interface LoopBounds {
  startBar: number;
  endBar: number; // inclusive
}

/**
 * Advances a (barIndex, stepIndex) cursor cleanly across count-in, normal playback,
 * A-B bar loops, and end-of-song completion.
 */
export function advanceSongCursor(
  cursor: SongCursor,
  stepsPerBar: number,
  totalBars: number,
  loop: LoopBounds | null,
): { next: SongCursor; finished: boolean; looped: boolean } {
  const nextStep = cursor.stepIndex + 1;
  if (nextStep < stepsPerBar) {
    return { next: { barIndex: cursor.barIndex, stepIndex: nextStep }, finished: false, looped: false };
  }

  // Moving to next bar
  if (cursor.barIndex < 0) {
    const firstBar = loop ? loop.startBar : 0;
    return { next: { barIndex: firstBar, stepIndex: 0 }, finished: false, looped: false };
  }

  const candidateBar = cursor.barIndex + 1;
  if (loop && candidateBar > loop.endBar) {
    return { next: { barIndex: loop.startBar, stepIndex: 0 }, finished: false, looped: true };
  }

  if (candidateBar >= totalBars) {
    return { next: { barIndex: totalBars - 1, stepIndex: stepsPerBar - 1 }, finished: true, looped: false };
  }

  return { next: { barIndex: candidateBar, stepIndex: 0 }, finished: false, looped: false };
}

export class LookaheadScheduler {
  private timerId: ReturnType<typeof setInterval> | null = null;
  private isRunning = false;
  private readonly tickIntervalMs: number;
  private readonly lookaheadSeconds: number;
  private readonly onScheduleTick: (horizonAudioTime: number) => void;
  private readonly getAudioTime: () => number;

  constructor(options: {
    getAudioTime: () => number;
    onScheduleTick: (horizonAudioTime: number) => void;
    tickIntervalMs?: number;
    lookaheadSeconds?: number;
  }) {
    this.getAudioTime = options.getAudioTime;
    this.onScheduleTick = options.onScheduleTick;
    this.tickIntervalMs = options.tickIntervalMs ?? 25;
    this.lookaheadSeconds = options.lookaheadSeconds ?? 0.1;
  }

  start(): void {
    if (this.isRunning) return;
    this.isRunning = true;
    // Schedule immediately so beat 1 starts without 25ms lag
    this.tick();
    // Guard against synchronous stop() called inside the initial tick
    if (this.isRunning) {
      this.timerId = setInterval(() => this.tick(), this.tickIntervalMs);
    }
  }

  stop(): void {
    this.isRunning = false;
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  get running(): boolean {
    return this.isRunning;
  }

  private tick(): void {
    if (!this.isRunning) return;
    const horizon = this.getAudioTime() + this.lookaheadSeconds;
    this.onScheduleTick(horizon);
  }
}
