import {
  centsBetween,
  frequencyToPitchInfo,
  getStringFretMidi,
  midiToFrequency,
  midiToNoteLabel,
} from '../../domain/musicTheory';
import type { RiffDefinition, RiffNote } from '../../domain/types';

export type NoteGrade = 'pending' | 'perfect' | 'good' | 'wrong' | 'miss';
export type TimingFeedback = 'on-time' | 'early' | 'late' | 'off-pitch' | 'wrong-note' | 'missed';

export interface ScheduledRiffNoteInput {
  loopIteration: number;
  stepIndex: number;
  stringIndex: number;
  fret: number;
  expectedAudioTime: number;
  stepDurationSec: number;
  capo?: number;
}

export interface RealtimePitchFrame {
  audioTime: number;
  frequency: number | null;
  confidence: number;
  rms: number;
}

export interface ScoredNoteEvent {
  key: string;
  loopIteration: number;
  stepIndex: number;
  stringIndex: number;
  fret: number;
  targetMidi: number;
  targetFrequency: number;
  targetNoteLabel: string;
  expectedAudioTime: number;
  windowStartAudioTime: number;
  windowEndAudioTime: number;
  perfectWindowSec: number;
  grade: NoteGrade;
  timing: TimingFeedback | null;
  timingDeltaMs: number | null;
  centsOffset: number | null;
  detectedNoteLabel: string | null;
}

export interface PassSummary {
  passNumber: number;
  loopIteration: number;
  accuracyPct: number;
  hitCount: number;
  perfectCount: number;
  goodCount: number;
  wrongCount: number;
  missCount: number;
  totalNotes: number;
}

export interface WeakNoteStat {
  stepIndex: number;
  stringIndex: number;
  fret: number;
  noteLabel: string;
  misses: number;
  attempts: number;
}

export interface NoteScoringSummary {
  score: number;
  accuracyPct: number;
  currentStreak: number;
  bestStreak: number;
  perfectCount: number;
  goodCount: number;
  wrongCount: number;
  missCount: number;
  totalFinalized: number;
  avgTimingDeltaMs: number | null;
  weakNotes: WeakNoteStat[];
  completedPasses: PassSummary[];
  bestPassAccuracyPct: number;
}

export interface RealtimeNoteScorerOptions {
  latencyOffsetMs?: number;
  toleranceCents?: number;
  perfectCents?: number;
  minConfidence?: number;
}

interface InternalNoteRecord extends ScoredNoteEvent {
  candidateWrongLabel: string | null;
  wrongFrameStreak: number;
  matchFrameStreak: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function isValidFrequency(freq: number | null): freq is number {
  return freq !== null && Number.isFinite(freq) && freq > 0;
}

/**
 * Shared repeated-note pluck onset tracker used by both RealtimeNoteScorer and WaitModeNoteChecker.
 * Distinguishes a genuine re-pluck (dip+rebound or sharp RMS spike) from lingering string decay.
 */
class PluckOnsetTracker {
  private lastMatchedMidi: number | null = null;
  private prevRms = 0;
  private minRmsSinceLastHit = Infinity;
  private peakRmsSinceLastHit = 0;
  private rePluckArmed = true;

  reset(): void {
    this.lastMatchedMidi = null;
    this.prevRms = 0;
    this.minRmsSinceLastHit = Infinity;
    this.peakRmsSinceLastHit = 0;
    this.rePluckArmed = true;
  }

  getLastMatchedMidi(): number | null {
    return this.lastMatchedMidi;
  }

  isArmed(): boolean {
    return this.rePluckArmed;
  }

  arm(): void {
    this.rePluckArmed = true;
  }

  recordHit(targetMidi: number, rms: number): void {
    const safeRms = Number.isFinite(rms) && rms >= 0 ? rms : 0;
    this.lastMatchedMidi = targetMidi;
    this.minRmsSinceLastHit = safeRms;
    this.peakRmsSinceLastHit = safeRms;
    this.rePluckArmed = false;
  }

  update(hasValidPitch: boolean, rms: number): void {
    const safeRms = Number.isFinite(rms) && rms >= 0 ? rms : 0;
    if (!hasValidPitch) {
      this.rePluckArmed = true;
      this.minRmsSinceLastHit = Math.min(this.minRmsSinceLastHit, safeRms);
      this.prevRms = safeRms;
      return;
    }

    if (this.lastMatchedMidi !== null) {
      this.minRmsSinceLastHit = Math.min(this.minRmsSinceLastHit, safeRms);
      this.peakRmsSinceLastHit = Math.max(this.peakRmsSinceLastHit, safeRms);
      const dippedAndRebounded =
        this.minRmsSinceLastHit <= this.peakRmsSinceLastHit * 0.72 &&
        safeRms >= this.minRmsSinceLastHit * 1.25;
      const sharpAttack = this.prevRms > 0.002 && safeRms >= this.prevRms * 1.35;
      if (dippedAndRebounded || sharpAttack) {
        this.rePluckArmed = true;
      }
    }
    this.prevRms = safeRms;
  }
}

/**
 * Pure-TS realtime monophonic note scoring state machine synchronized to AudioContext time.
 * Handles latency compensation, repeated-note pluck onset detection, lingering previous-note
 * sustain immunity, loop pass summaries, and per-note weak spot analytics.
 */
export class RealtimeNoteScorer {
  private readonly riff: RiffDefinition;
  private readonly notesPerPass: number;
  private latencyOffsetMs: number;
  private readonly toleranceCents: number;
  private readonly perfectCents: number;
  private readonly minConfidence: number;

  private events: InternalNoteRecord[] = [];
  private firstPendingIndex = 0;
  private seenKeys = new Set<string>();
  private completedPassIterations = new Set<number>();
  private completedPasses: PassSummary[] = [];

  private score = 0;
  private currentStreak = 0;
  private bestStreak = 0;
  private perfectCount = 0;
  private goodCount = 0;
  private wrongCount = 0;
  private missCount = 0;
  private timingDeltasMs: number[] = [];

  private readonly onset = new PluckOnsetTracker();

  constructor(riff: RiffDefinition, options?: RealtimeNoteScorerOptions) {
    this.riff = riff;
    this.notesPerPass = riff.notes.length;
    const rawLatency = options?.latencyOffsetMs ?? 40;
    this.latencyOffsetMs = Number.isFinite(rawLatency) ? clamp(Math.round(rawLatency), -150, 300) : 40;
    this.toleranceCents = options?.toleranceCents ?? 45;
    this.perfectCents = options?.perfectCents ?? 35;
    this.minConfidence = options?.minConfidence ?? 0.72;
  }

  setLatencyOffsetMs(ms: number): void {
    if (!Number.isFinite(ms)) return;
    this.latencyOffsetMs = clamp(Math.round(ms), -150, 300);
  }

  getLatencyOffsetMs(): number {
    return this.latencyOffsetMs;
  }

  reset(): void {
    this.events = [];
    this.firstPendingIndex = 0;
    this.seenKeys.clear();
    this.completedPassIterations.clear();
    this.completedPasses = [];
    this.score = 0;
    this.currentStreak = 0;
    this.bestStreak = 0;
    this.perfectCount = 0;
    this.goodCount = 0;
    this.wrongCount = 0;
    this.missCount = 0;
    this.timingDeltasMs = [];
    this.onset.reset();
  }

  registerScheduledNote(input: ScheduledRiffNoteInput): void {
    const key = `${input.loopIteration}:${input.stepIndex}:${input.stringIndex}`;
    if (this.seenKeys.has(key)) return;
    this.seenKeys.add(key);

    const targetMidi = getStringFretMidi(input.stringIndex, input.fret, input.capo ?? 0);
    const targetFrequency = midiToFrequency(targetMidi);
    const targetNoteLabel = midiToNoteLabel(targetMidi);

    const stepDur = Math.max(0.08, input.stepDurationSec);
    const perfectWindowSec = clamp(stepDur * 0.36, 0.08, 0.135);
    const earlyWindowSec = clamp(stepDur * 0.48, 0.11, 0.19);
    const lateWindowSec = clamp(stepDur * 0.68, 0.15, 0.27);

    let windowStart = input.expectedAudioTime - earlyWindowSec;
    const windowEnd = input.expectedAudioTime + lateWindowSec;

    // Prevent neighboring note windows from overlapping and stealing hits
    const prev = this.events[this.events.length - 1];
    if (prev && prev.expectedAudioTime < input.expectedAudioTime) {
      const midpoint = (prev.expectedAudioTime + input.expectedAudioTime) * 0.5;
      windowStart = Math.max(windowStart, midpoint);
      prev.windowEndAudioTime = Math.min(prev.windowEndAudioTime, input.expectedAudioTime + 0.04);
    }

    this.events.push({
      key,
      loopIteration: input.loopIteration,
      stepIndex: input.stepIndex,
      stringIndex: input.stringIndex,
      fret: input.fret,
      targetMidi,
      targetFrequency,
      targetNoteLabel,
      expectedAudioTime: input.expectedAudioTime,
      windowStartAudioTime: windowStart,
      windowEndAudioTime: windowEnd,
      perfectWindowSec,
      grade: 'pending',
      timing: null,
      timingDeltaMs: null,
      centsOffset: null,
      detectedNoteLabel: null,
      candidateWrongLabel: null,
      wrongFrameStreak: 0,
      matchFrameStreak: 0,
    });
  }

  private finalizeFailure(rec: InternalNoteRecord): void {
    if (rec.candidateWrongLabel) {
      rec.grade = 'wrong';
      rec.timing = 'wrong-note';
      rec.detectedNoteLabel = rec.candidateWrongLabel;
      this.wrongCount += 1;
    } else {
      rec.grade = 'miss';
      rec.timing = 'missed';
      this.missCount += 1;
    }
    this.currentStreak = 0;
  }

  private finalizeHit(
    rec: InternalNoteRecord,
    compensatedTime: number,
    cents: number,
    frequency: number,
    rms: number,
  ): void {
    const deltaSec = compensatedTime - rec.expectedAudioTime;
    const deltaMs = Math.round(deltaSec * 1000);
    const absDeltaSec = Math.abs(deltaSec);
    const absCents = Math.abs(cents);
    const timingOk = absDeltaSec <= rec.perfectWindowSec;
    const pitchPerfect = absCents <= this.perfectCents;
    const isPerfect = timingOk && pitchPerfect;

    rec.grade = isPerfect ? 'perfect' : 'good';
    rec.timing = timingOk
      ? pitchPerfect
        ? 'on-time'
        : 'off-pitch'
      : deltaSec < 0
        ? 'early'
        : 'late';
    rec.timingDeltaMs = deltaMs;
    rec.centsOffset = Math.round(cents);
    rec.detectedNoteLabel = frequencyToPitchInfo(frequency).label;

    if (isPerfect) {
      this.perfectCount += 1;
      this.score += 100;
    } else {
      this.goodCount += 1;
      this.score += 70;
    }

    this.timingDeltasMs.push(deltaMs);
    this.currentStreak += 1;
    if (this.currentStreak > this.bestStreak) {
      this.bestStreak = this.currentStreak;
    }

    // Arm repeated-note guard for subsequent identical pitch
    this.onset.recordHit(rec.targetMidi, rms);
  }

  private checkCompletedPasses(): PassSummary | null {
    if (this.notesPerPass <= 0) return null;
    let newlyCompleted: PassSummary | null = null;

    // Group events by loopIteration
    const byIter = new Map<number, InternalNoteRecord[]>();
    for (const ev of this.events) {
      if (this.completedPassIterations.has(ev.loopIteration)) continue;
      const list = byIter.get(ev.loopIteration) ?? [];
      list.push(ev);
      byIter.set(ev.loopIteration, list);
    }

    for (const [iter, list] of byIter.entries()) {
      if (list.length < this.notesPerPass) continue;
      if (list.some((e) => e.grade === 'pending')) continue;

      this.completedPassIterations.add(iter);
      const perfectCount = list.filter((e) => e.grade === 'perfect').length;
      const goodCount = list.filter((e) => e.grade === 'good').length;
      const wrongCount = list.filter((e) => e.grade === 'wrong').length;
      const missCount = list.filter((e) => e.grade === 'miss').length;
      const hitCount = perfectCount + goodCount;
      const accuracyPct = Math.round((hitCount / list.length) * 100);

      const summary: PassSummary = {
        passNumber: this.completedPasses.length + 1,
        loopIteration: iter,
        accuracyPct,
        hitCount,
        perfectCount,
        goodCount,
        wrongCount,
        missCount,
        totalNotes: list.length,
      };
      this.completedPasses.push(summary);
      newlyCompleted = summary;
    }

    return newlyCompleted;
  }

  private advancePendingCursor(): void {
    while (
      this.firstPendingIndex < this.events.length &&
      this.events[this.firstPendingIndex].grade !== 'pending'
    ) {
      this.firstPendingIndex += 1;
    }
  }

  feedAudioFrame(frame: RealtimePitchFrame): {
    changed: boolean;
    latestEvent: ScoredNoteEvent | null;
    completedPass: PassSummary | null;
  } {
    if (!Number.isFinite(frame.audioTime)) {
      return { changed: false, latestEvent: null, completedPass: null };
    }
    const compensatedTime = frame.audioTime - this.latencyOffsetMs / 1000;
    const validPitch = isValidFrequency(frame.frequency) && frame.confidence >= this.minConfidence;
    this.onset.update(validPitch, frame.rms);

    let changed = false;
    let latestEvent: ScoredNoteEvent | null = null;

    // 1. Finalize any pending notes whose grading window has elapsed (O(1) amortized from cursor)
    for (let i = this.firstPendingIndex; i < this.events.length; i++) {
      const rec = this.events[i];
      if (rec.grade !== 'pending') continue;
      if (compensatedTime > rec.windowEndAudioTime) {
        this.finalizeFailure(rec);
        changed = true;
        latestEvent = { ...rec };
      } else if (rec.windowStartAudioTime > compensatedTime) {
        break;
      }
    }
    this.advancePendingCursor();

    // 2. Gather open pending windows; if an earlier missed note overlaps the next note's beat
    // and the player plays the next note's pitch, finalize the missed note and credit the next note.
    let activeTarget: InternalNoteRecord | null = null;
    let nextCandidate: InternalNoteRecord | null = null;
    for (let i = this.firstPendingIndex; i < this.events.length; i++) {
      const rec = this.events[i];
      if (rec.grade !== 'pending') continue;
      if (compensatedTime >= rec.windowStartAudioTime && compensatedTime <= rec.windowEndAudioTime) {
        if (!activeTarget) {
          activeTarget = rec;
        } else {
          nextCandidate = rec;
          break;
        }
      } else if (rec.windowStartAudioTime > compensatedTime) {
        break;
      }
    }

    if (activeTarget && validPitch && frame.frequency !== null) {
      let cents = centsBetween(frame.frequency, activeTarget.targetFrequency);
      let pitchMatches = Math.abs(cents) <= this.toleranceCents;

      if (!pitchMatches && nextCandidate && compensatedTime >= nextCandidate.expectedAudioTime - 0.04) {
        const nextCents = centsBetween(frame.frequency, nextCandidate.targetFrequency);
        if (Math.abs(nextCents) <= this.toleranceCents) {
          this.finalizeFailure(activeTarget);
          this.advancePendingCursor();
          changed = true;
          latestEvent = { ...activeTarget };
          activeTarget = nextCandidate;
          cents = nextCents;
          pitchMatches = true;
        }
      }

      if (pitchMatches) {
        const lastMidi = this.onset.getLastMatchedMidi();
        const isRepeatedSamePitch = lastMidi !== null && activeTarget.targetMidi === lastMidi;
        if (!isRepeatedSamePitch || this.onset.isArmed()) {
          activeTarget.matchFrameStreak += 1;
          // Instant response on strong confidence (>= 0.85) or 2 consecutive frames
          if (frame.confidence >= 0.85 || activeTarget.matchFrameStreak >= 2) {
            this.finalizeHit(activeTarget, compensatedTime, cents, frame.frequency, frame.rms);
            this.advancePendingCursor();
            changed = true;
            latestEvent = { ...activeTarget };
          }
        }
      } else {
        activeTarget.matchFrameStreak = 0;
        // Ignore lingering sustain of the immediately preceding hit note
        const lastMidi = this.onset.getLastMatchedMidi();
        const isLingeringPrev =
          lastMidi !== null &&
          Math.abs(centsBetween(frame.frequency, midiToFrequency(lastMidi))) <= 55 &&
          !this.onset.isArmed();

        if (!isLingeringPrev && frame.confidence >= 0.78) {
          activeTarget.wrongFrameStreak += 1;
          if (activeTarget.wrongFrameStreak >= 2 || (frame.confidence >= 0.9 && this.onset.isArmed())) {
            activeTarget.candidateWrongLabel = frequencyToPitchInfo(frame.frequency).label;
          }
        }
      }
    }

    const completedPass = changed ? this.checkCompletedPasses() : null;
    return { changed, latestEvent, completedPass };
  }

  /**
   * Called when playback stops/ends: expires notes that already reached the playhead,
   * while dropping unreached future lookahead notes so stopping mid-riff isn't penalized.
   */
  flushOnStop(currentAudioTime: number): PassSummary | null {
    const compensatedTime = currentAudioTime - this.latencyOffsetMs / 1000;
    const kept: InternalNoteRecord[] = [];
    for (const rec of this.events) {
      if (rec.grade !== 'pending') {
        kept.push(rec);
        continue;
      }
      if (compensatedTime >= rec.expectedAudioTime) {
        this.finalizeFailure(rec);
        kept.push(rec);
      } else {
        this.seenKeys.delete(rec.key);
      }
    }
    this.events = kept;
    this.firstPendingIndex = kept.length;
    return this.checkCompletedPasses();
  }

  /** Returns live TAB cell grades keyed by `${stringIndex}:${stepIndex}` for the given (or latest) loop iteration */
  getDisplayGradesForPass(loopIteration?: number): Map<string, ScoredNoteEvent> {
    const map = new Map<string, ScoredNoteEvent>();
    if (this.events.length === 0) return map;

    const targetIter =
      loopIteration !== undefined
        ? loopIteration
        : this.events[this.events.length - 1].loopIteration;

    for (const ev of this.events) {
      if (ev.loopIteration === targetIter) {
        map.set(`${ev.stringIndex}:${ev.stepIndex}`, { ...ev });
      }
    }
    return map;
  }

  getSummary(): NoteScoringSummary {
    const totalFinalized = this.perfectCount + this.goodCount + this.wrongCount + this.missCount;
    const hitCount = this.perfectCount + this.goodCount;
    const accuracyPct = totalFinalized > 0 ? Math.round((hitCount / totalFinalized) * 100) : 0;
    const avgTimingDeltaMs =
      this.timingDeltasMs.length > 0
        ? Math.round(
            this.timingDeltasMs.reduce((acc, v) => acc + v, 0) / this.timingDeltasMs.length,
          )
        : null;

    // Aggregate weak notes across all finalized events
    const statsByCell = new Map<string, WeakNoteStat>();
    for (const ev of this.events) {
      if (ev.grade === 'pending') continue;
      const cellKey = `${ev.stringIndex}:${ev.stepIndex}`;
      const existing = statsByCell.get(cellKey) ?? {
        stepIndex: ev.stepIndex,
        stringIndex: ev.stringIndex,
        fret: ev.fret,
        noteLabel: ev.targetNoteLabel,
        misses: 0,
        attempts: 0,
      };
      existing.attempts += 1;
      if (ev.grade === 'miss' || ev.grade === 'wrong') {
        existing.misses += 1;
      }
      statsByCell.set(cellKey, existing);
    }

    const weakNotes = Array.from(statsByCell.values())
      .filter((s) => s.misses > 0)
      .sort((a, b) => b.misses - a.misses || a.stepIndex - b.stepIndex)
      .slice(0, 4);

    const bestPassAccuracyPct = this.completedPasses.reduce(
      (max, p) => (p.accuracyPct > max ? p.accuracyPct : max),
      0,
    );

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
      avgTimingDeltaMs,
      weakNotes,
      completedPasses: [...this.completedPasses],
      bestPassAccuracyPct,
    };
  }

  getRiffId(): string {
    return this.riff.id;
  }
}

export interface WaitModeSnapshot {
  currentIndex: number;
  totalNotes: number;
  currentNote: RiffNote | null;
  targetNoteLabel: string | null;
  passedCellKeys: string[];
  completedLoops: number;
  lastDetectedNote: string | null;
  lastCents: number | null;
}

/**
 * Step-by-step Wait Mode note checker for beginners learning a Riff TAB:
 * waits on each note until the guitarist plucks the exact pitch cleanly, then advances.
 */
export class WaitModeNoteChecker {
  private readonly orderedNotes: RiffNote[];
  private readonly requiredStableFrames: number;
  private readonly toleranceCents: number;
  private readonly minConfidence: number;

  private currentIndex = 0;
  private stableFrames = 0;
  private completedLoops = 0;
  private passedKeys: string[] = [];
  private lastDetectedNote: string | null = null;
  private lastCents: number | null = null;
  private readonly onset = new PluckOnsetTracker();

  constructor(
    riff: RiffDefinition,
    options?: { requiredStableFrames?: number; toleranceCents?: number; minConfidence?: number },
  ) {
    this.orderedNotes = [...riff.notes].sort(
      (a, b) => a.stepIndex - b.stepIndex || a.stringIndex - b.stringIndex,
    );
    this.requiredStableFrames = Math.max(1, options?.requiredStableFrames ?? 2);
    this.toleranceCents = options?.toleranceCents ?? 40;
    this.minConfidence = options?.minConfidence ?? 0.75;
  }

  reset(): WaitModeSnapshot {
    this.currentIndex = 0;
    this.stableFrames = 0;
    this.completedLoops = 0;
    this.passedKeys = [];
    this.lastDetectedNote = null;
    this.lastCents = null;
    this.onset.reset();
    return this.getSnapshot();
  }

  skipCurrentNote(): WaitModeSnapshot {
    if (this.orderedNotes.length === 0) return this.getSnapshot();
    const curr = this.orderedNotes[this.currentIndex];
    this.passedKeys.push(`${curr.stringIndex}:${curr.stepIndex}`);
    this.advanceIndex();
    this.stableFrames = 0;
    this.onset.arm();
    return this.getSnapshot();
  }

  private advanceIndex(): void {
    this.currentIndex += 1;
    if (this.currentIndex >= this.orderedNotes.length) {
      this.currentIndex = 0;
      this.completedLoops += 1;
      this.passedKeys = [];
    }
  }

  feedAudioFrame(frame: { frequency: number | null; confidence: number; rms: number }): {
    advanced: boolean;
    loopCompleted: boolean;
    snapshot: WaitModeSnapshot;
  } {
    if (this.orderedNotes.length === 0) {
      return { advanced: false, loopCompleted: false, snapshot: this.getSnapshot() };
    }

    const { frequency, confidence, rms } = frame;
    const validPitch = isValidFrequency(frequency) && confidence >= this.minConfidence;
    this.onset.update(validPitch, rms);

    if (!validPitch || frequency === null) {
      this.stableFrames = 0;
      return { advanced: false, loopCompleted: false, snapshot: this.getSnapshot() };
    }

    const current = this.orderedNotes[this.currentIndex];
    const targetMidi = getStringFretMidi(current.stringIndex, current.fret);
    const targetHz = midiToFrequency(targetMidi);
    const cents = centsBetween(frequency, targetHz);

    this.lastDetectedNote = frequencyToPitchInfo(frequency).label;
    this.lastCents = Math.round(cents);

    const pitchMatches = Math.abs(cents) <= this.toleranceCents;
    const lastMidi = this.onset.getLastMatchedMidi();
    const isRepeatedSamePitch = lastMidi !== null && targetMidi === lastMidi;

    if (pitchMatches && (!isRepeatedSamePitch || this.onset.isArmed())) {
      this.stableFrames += 1;
      if (this.stableFrames >= this.requiredStableFrames) {
        const prevLoops = this.completedLoops;
        this.passedKeys.push(`${current.stringIndex}:${current.stepIndex}`);
        this.advanceIndex();
        this.stableFrames = 0;
        this.onset.recordHit(targetMidi, rms);
        return {
          advanced: true,
          loopCompleted: this.completedLoops > prevLoops,
          snapshot: this.getSnapshot(),
        };
      }
    } else {
      this.stableFrames = 0;
    }

    return { advanced: false, loopCompleted: false, snapshot: this.getSnapshot() };
  }

  getSnapshot(): WaitModeSnapshot {
    const currentNote = this.orderedNotes[this.currentIndex] ?? null;
    const targetNoteLabel = currentNote
      ? midiToNoteLabel(getStringFretMidi(currentNote.stringIndex, currentNote.fret))
      : null;

    return {
      currentIndex: this.currentIndex,
      totalNotes: this.orderedNotes.length,
      currentNote,
      targetNoteLabel,
      passedCellKeys: [...this.passedKeys],
      completedLoops: this.completedLoops,
      lastDetectedNote: this.lastDetectedNote,
      lastCents: this.lastCents,
    };
  }
}
