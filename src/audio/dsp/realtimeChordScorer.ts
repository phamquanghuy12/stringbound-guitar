import type { ChordPerformanceStat, ChordTransitionStat } from '../../domain/types';
import type { ChordMatchResult } from './chromagramChord';

export type ChordGrade = 'pending' | 'perfect' | 'good' | 'wrong' | 'miss';
export type ChordTimingFeedback = 'on-time' | 'late' | 'wrong-chord' | 'missed';
export type ChordSlotPart = 'full' | 'first' | 'second';

export interface ScheduledChordSlotInput {
  loopIteration: number;
  barIndex: number;
  part: ChordSlotPart;
  chordId: string;
  startAudioTime: number;
  endAudioTime: number;
}

export interface RealtimeChordFrame {
  audioTime: number;
  match: ChordMatchResult | null;
  rms: number;
}

export interface ScoredChordSlot {
  key: string;
  loopIteration: number;
  barIndex: number;
  part: ChordSlotPart;
  chordId: string;
  startAudioTime: number;
  endAudioTime: number;
  windowStartAudioTime: number;
  windowEndAudioTime: number;
  grade: ChordGrade;
  timing: ChordTimingFeedback | null;
  timingDeltaMs: number | null;
  confidence: number | null;
  detectedChordId: string | null;
}

export interface BarGradeSnapshot {
  barIndex: number;
  loopIteration: number;
  overallGrade: ChordGrade;
  firstSlot: ScoredChordSlot | null;
  secondSlot: ScoredChordSlot | null;
}

export interface WeakChordStat {
  chordId: string;
  hits: number;
  attempts: number;
  accuracyPct: number;
}

export interface WeakTransitionStat {
  fromChordId: string;
  toChordId: string;
  hits: number;
  lateCount: number;
  failCount: number;
  attempts: number;
  accuracyPct: number;
  failPct: number;
  latePct: number;
}

export interface ChordScoringSummary {
  score: number;
  accuracyPct: number;
  currentStreak: number;
  bestStreak: number;
  perfectCount: number;
  goodCount: number;
  wrongCount: number;
  missCount: number;
  totalFinalized: number;
  weakChords: WeakChordStat[];
  weakTransitions: WeakTransitionStat[];
  chordStats: ChordPerformanceStat[];
  transitionStats: ChordTransitionStat[];
  suggestedStars: 1 | 2 | 3 | null;
}

export interface RealtimeChordScorerOptions {
  latencyOffsetMs?: number;
  requiredFrames?: number;
  wrongChordFrames?: number;
}

interface InternalChordSlot extends ScoredChordSlot {
  prevSlotChordId: string | null;
  matchStreak: number;
  wrongStreak: number;
  lastWrongId: string | null;
  candidateWrongId: string | null;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function combineSplitGrades(first: ChordGrade | null, second: ChordGrade | null): ChordGrade {
  if (!second) return first ?? 'pending';
  if (!first) return second;
  if (first === 'pending' && second === 'pending') return 'pending';
  if (second === 'pending') return first;
  if (first === 'pending') return second;
  const fHit = first === 'perfect' || first === 'good';
  const sHit = second === 'perfect' || second === 'good';
  if (first === 'perfect' && second === 'perfect') return 'perfect';
  if (fHit && sHit) return 'good';
  if (fHit || sHit) return 'good';
  return first === 'wrong' || second === 'wrong' ? 'wrong' : 'miss';
}

/**
 * Pure-TS realtime polyphonic chord scoring state machine for Play-Along Songs.
 * Handles full bars, split-bar (`secondChordId`) measures, A-B loop iterations,
 * lingering previous-bar transition sustain, latency compensation, and star ratings.
 */
export class RealtimeChordScorer {
  private latencyOffsetMs: number;
  private readonly requiredFrames: number;
  private readonly wrongChordFrames: number;

  private slots: InternalChordSlot[] = [];
  private firstPendingIndex = 0;
  private seenKeys = new Set<string>();
  private discontinuityPending = false;

  private score = 0;
  private currentStreak = 0;
  private bestStreak = 0;
  private perfectCount = 0;
  private goodCount = 0;
  private wrongCount = 0;
  private missCount = 0;

  constructor(options?: RealtimeChordScorerOptions) {
    const rawLatency = options?.latencyOffsetMs ?? 40;
    this.latencyOffsetMs = Number.isFinite(rawLatency) ? clamp(Math.round(rawLatency), -150, 300) : 40;
    this.requiredFrames = Math.max(1, options?.requiredFrames ?? 2);
    this.wrongChordFrames = Math.max(2, options?.wrongChordFrames ?? 3);
  }

  setLatencyOffsetMs(ms: number): void {
    if (!Number.isFinite(ms)) return;
    this.latencyOffsetMs = clamp(Math.round(ms), -150, 300);
  }

  getLatencyOffsetMs(): number {
    return this.latencyOffsetMs;
  }

  reset(): void {
    this.slots = [];
    this.firstPendingIndex = 0;
    this.seenKeys.clear();
    this.discontinuityPending = false;
    this.score = 0;
    this.currentStreak = 0;
    this.bestStreak = 0;
    this.perfectCount = 0;
    this.goodCount = 0;
    this.wrongCount = 0;
    this.missCount = 0;
  }

  registerScheduledSlot(input: ScheduledChordSlotInput): void {
    const key = `${input.loopIteration}:${input.barIndex}:${input.part}`;
    if (this.seenKeys.has(key)) return;
    this.seenKeys.add(key);

    const prev = this.slots[this.slots.length - 1] ?? null;
    const isContiguous =
      !this.discontinuityPending &&
      prev !== null &&
      Math.abs(input.startAudioTime - prev.endAudioTime) <= 0.35;
    this.discontinuityPending = false;

    const slotDur = Math.max(0.25, input.endAudioTime - input.startAudioTime);
    const earlyAllowance = Math.min(0.16, slotDur * 0.15);
    const lateAllowance = Math.min(0.14, slotDur * 0.12);

    const windowStart = isContiguous && prev
      ? Math.max(input.startAudioTime - earlyAllowance, prev.startAudioTime + 0.1)
      : input.startAudioTime - earlyAllowance;
    const windowEnd = input.endAudioTime + lateAllowance;

    this.slots.push({
      key,
      loopIteration: input.loopIteration,
      barIndex: input.barIndex,
      part: input.part,
      chordId: input.chordId,
      startAudioTime: input.startAudioTime,
      endAudioTime: input.endAudioTime,
      windowStartAudioTime: windowStart,
      windowEndAudioTime: windowEnd,
      grade: 'pending',
      timing: null,
      timingDeltaMs: null,
      confidence: null,
      detectedChordId: null,
      prevSlotChordId: isContiguous && prev ? prev.chordId : null,
      matchStreak: 0,
      wrongStreak: 0,
      lastWrongId: null,
      candidateWrongId: null,
    });
  }

  private finalizeFailure(slot: InternalChordSlot): void {
    if (slot.candidateWrongId) {
      slot.grade = 'wrong';
      slot.timing = 'wrong-chord';
      slot.detectedChordId = slot.candidateWrongId;
      this.wrongCount += 1;
    } else {
      slot.grade = 'miss';
      slot.timing = 'missed';
      this.missCount += 1;
    }
    this.currentStreak = 0;
  }

  private finalizeHit(slot: InternalChordSlot, compensatedTime: number, match: ChordMatchResult): void {
    const slotDur = Math.max(0.25, slot.endAudioTime - slot.startAudioTime);
    const deltaSec = compensatedTime - slot.startAudioTime;
    const perfectThresholdSec = Math.max(0.55, slotDur * 0.48);
    const isPerfect = deltaSec <= perfectThresholdSec;

    slot.grade = isPerfect ? 'perfect' : 'good';
    slot.timing = isPerfect ? 'on-time' : 'late';
    slot.timingDeltaMs = Math.round(deltaSec * 1000);
    slot.confidence = match.confidence;
    slot.detectedChordId = match.chordId;

    if (isPerfect) {
      this.perfectCount += 1;
      this.score += 100;
    } else {
      this.goodCount += 1;
      this.score += 70;
    }

    this.currentStreak += 1;
    if (this.currentStreak > this.bestStreak) {
      this.bestStreak = this.currentStreak;
    }
  }

  private advancePendingCursor(): void {
    while (
      this.firstPendingIndex < this.slots.length &&
      this.slots[this.firstPendingIndex].grade !== 'pending'
    ) {
      this.firstPendingIndex += 1;
    }
  }

  feedChordFrame(frame: RealtimeChordFrame): {
    changed: boolean;
    latestSlot: ScoredChordSlot | null;
  } {
    if (!Number.isFinite(frame.audioTime)) {
      return { changed: false, latestSlot: null };
    }
    const compensatedTime = frame.audioTime - this.latencyOffsetMs / 1000;
    let changed = false;
    let latestSlot: ScoredChordSlot | null = null;

    // 1. Finalize expired pending slots (O(1) amortized from cursor)
    for (let i = this.firstPendingIndex; i < this.slots.length; i++) {
      const slot = this.slots[i];
      if (slot.grade !== 'pending') continue;
      if (compensatedTime > slot.windowEndAudioTime) {
        this.finalizeFailure(slot);
        changed = true;
        latestSlot = { ...slot };
      } else if (slot.windowStartAudioTime > compensatedTime) {
        break;
      }
    }
    this.advancePendingCursor();

    // 2. Find open pending slot(s); if earlier missed slot overlaps next slot and player plays next slot's chord on beat, hand off cleanly
    let activeSlot: InternalChordSlot | null = null;
    let nextSlot: InternalChordSlot | null = null;
    for (let i = this.firstPendingIndex; i < this.slots.length; i++) {
      const s = this.slots[i];
      if (s.grade !== 'pending') continue;
      if (compensatedTime >= s.windowStartAudioTime && compensatedTime <= s.windowEndAudioTime) {
        if (!activeSlot) {
          activeSlot = s;
        } else {
          nextSlot = s;
          break;
        }
      } else if (s.windowStartAudioTime > compensatedTime) {
        break;
      }
    }

    if (activeSlot) {
      const { match } = frame;
      if (
        match &&
        nextSlot &&
        match.chordId !== activeSlot.chordId &&
        match.chordId === nextSlot.chordId &&
        compensatedTime >= nextSlot.startAudioTime - 0.05
      ) {
        this.finalizeFailure(activeSlot);
        this.advancePendingCursor();
        changed = true;
        latestSlot = { ...activeSlot };
        activeSlot = nextSlot;
      }

      if (match && match.chordId === activeSlot.chordId) {
        activeSlot.matchStreak += 1;
        activeSlot.wrongStreak = 0;
        if (activeSlot.matchStreak >= this.requiredFrames) {
          this.finalizeHit(activeSlot, compensatedTime, match);
          this.advancePendingCursor();
          changed = true;
          latestSlot = { ...activeSlot };
        }
      } else {
        activeSlot.matchStreak = 0;
        if (match) {
          const slotDur = Math.max(0.25, activeSlot.endAudioTime - activeSlot.startAudioTime);
          const timeIntoSlot = compensatedTime - activeSlot.startAudioTime;
          const isLingeringPrev =
            activeSlot.prevSlotChordId !== null &&
            match.chordId === activeSlot.prevSlotChordId &&
            timeIntoSlot < Math.min(0.65, slotDur * 0.45);

          if (!isLingeringPrev) {
            if (match.chordId === activeSlot.lastWrongId) {
              activeSlot.wrongStreak += 1;
            } else {
              activeSlot.lastWrongId = match.chordId;
              activeSlot.wrongStreak = 1;
            }
            if (activeSlot.wrongStreak >= this.wrongChordFrames) {
              activeSlot.candidateWrongId = match.chordId;
            }
          }
        } else {
          activeSlot.wrongStreak = 0;
          activeSlot.lastWrongId = null;
        }
      }
    }

    return { changed, latestSlot };
  }

  markDiscontinuity(): void {
    const kept: InternalChordSlot[] = [];
    for (const slot of this.slots) {
      if (slot.grade !== 'pending') {
        kept.push(slot);
      } else {
        this.seenKeys.delete(slot.key);
      }
    }
    this.slots = kept;
    this.firstPendingIndex = kept.length;
    this.discontinuityPending = true;
  }

  flushOnStop(currentAudioTime: number): void {
    const compensatedTime = currentAudioTime - this.latencyOffsetMs / 1000;
    const kept: InternalChordSlot[] = [];
    for (const slot of this.slots) {
      if (slot.grade !== 'pending') {
        kept.push(slot);
        continue;
      }
      if (compensatedTime >= slot.startAudioTime + 0.15) {
        this.finalizeFailure(slot);
        kept.push(slot);
      } else {
        this.seenKeys.delete(slot.key);
      }
    }
    this.slots = kept;
    this.firstPendingIndex = kept.length;
    this.discontinuityPending = true;
  }

  /**
   * Returns latest-pass grade info per barIndex for 60fps ChordHighwayCanvas & Song Grid.
   */
  getBarGradeMap(): Map<number, BarGradeSnapshot> {
    const map = new Map<number, BarGradeSnapshot>();

    for (const slot of this.slots) {
      const existing = map.get(slot.barIndex);
      if (!existing || slot.loopIteration > existing.loopIteration) {
        const isSecond = slot.part === 'second';
        const snap: BarGradeSnapshot = {
          barIndex: slot.barIndex,
          loopIteration: slot.loopIteration,
          overallGrade: slot.grade,
          firstSlot: isSecond ? null : { ...slot },
          secondSlot: isSecond ? { ...slot } : null,
        };
        map.set(slot.barIndex, snap);
      } else if (slot.loopIteration === existing.loopIteration) {
        if (slot.part === 'second') {
          existing.secondSlot = { ...slot };
        } else {
          existing.firstSlot = { ...slot };
        }
        existing.overallGrade = combineSplitGrades(
          existing.firstSlot?.grade ?? null,
          existing.secondSlot?.grade ?? null,
        );
      }
    }

    return map;
  }

  getSummary(): ChordScoringSummary {
    const totalFinalized = this.perfectCount + this.goodCount + this.wrongCount + this.missCount;
    const hits = this.perfectCount + this.goodCount;
    const accuracyPct = totalFinalized > 0 ? Math.round((hits / totalFinalized) * 100) : 0;

    const byChord = new Map<string, ChordPerformanceStat>();
    const byTransition = new Map<string, ChordTransitionStat>();

    for (const slot of this.slots) {
      if (slot.grade === 'pending') continue;
      const chordEntry = byChord.get(slot.chordId) ?? {
        chordId: slot.chordId,
        perfect: 0,
        good: 0,
        wrong: 0,
        miss: 0,
      };
      chordEntry[slot.grade] += 1;
      byChord.set(slot.chordId, chordEntry);

      if (slot.prevSlotChordId && slot.prevSlotChordId !== slot.chordId) {
        const tKey = `${slot.prevSlotChordId}->${slot.chordId}`;
        const tEntry = byTransition.get(tKey) ?? {
          fromChordId: slot.prevSlotChordId,
          toChordId: slot.chordId,
          perfect: 0,
          good: 0,
          wrong: 0,
          miss: 0,
        };
        tEntry[slot.grade] += 1;
        byTransition.set(tKey, tEntry);
      }
    }

    const chordStats = Array.from(byChord.values());
    const transitionStats = Array.from(byTransition.values());

    const weakChords: WeakChordStat[] = chordStats
      .map((stat) => {
        const cHits = stat.perfect + stat.good;
        const attempts = cHits + stat.wrong + stat.miss;
        return {
          chordId: stat.chordId,
          hits: cHits,
          attempts,
          accuracyPct: Math.round((cHits / Math.max(1, attempts)) * 100),
        };
      })
      .filter((c) => c.accuracyPct < 90)
      .sort((a, b) => a.accuracyPct - b.accuracyPct || b.attempts - a.attempts)
      .slice(0, 4);

    const weakTransitions: WeakTransitionStat[] = transitionStats
      .map((stat) => {
        const tHits = stat.perfect + stat.good;
        const failCount = stat.wrong + stat.miss;
        const attempts = tHits + failCount;
        const tAccuracyPct = Math.round((tHits / Math.max(1, attempts)) * 100);
        const failPct = Math.round((failCount / Math.max(1, attempts)) * 100);
        const latePct = Math.round((stat.good / Math.max(1, attempts)) * 100);
        return {
          fromChordId: stat.fromChordId,
          toChordId: stat.toChordId,
          hits: tHits,
          lateCount: stat.good,
          failCount,
          attempts,
          accuracyPct: tAccuracyPct,
          failPct,
          latePct,
        };
      })
      .filter((t) => t.accuracyPct < 90 || (t.attempts >= 2 && t.latePct >= 50))
      .sort((a, b) => {
        const aSeverity = 100 - a.accuracyPct + a.latePct * 0.35;
        const bSeverity = 100 - b.accuracyPct + b.latePct * 0.35;
        return bSeverity - aSeverity || b.attempts - a.attempts;
      })
      .slice(0, 4);

    let suggestedStars: 1 | 2 | 3 | null = null;
    if (totalFinalized >= 4) {
      if (accuracyPct >= 90) suggestedStars = 3;
      else if (accuracyPct >= 75) suggestedStars = 2;
      else if (accuracyPct >= 50) suggestedStars = 1;
    }

    return {
      score: this.score,
      accuracyPct,
      currentStreak: this.currentStreak,
      bestStreak: this.bestStreak,
      perfectCount: this.perfectCount,
      goodCount: this.goodCount,
      wrongCount: this.wrongCount,
      missCount: this.missCount,
      totalFinalized,
      weakChords,
      weakTransitions,
      chordStats,
      transitionStats,
      suggestedStars,
    };
  }
}
