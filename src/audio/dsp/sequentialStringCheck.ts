import { centsBetween, getChordPlayableStrings } from '../../domain/musicTheory';
import type { ChordDefinition } from '../../domain/types';

export type StringCheckStatus = 'pending' | 'active' | 'passed';

export interface CheckedStringItem {
  stringIndex: number; // 0 (low E) .. 5 (high E)
  stringNumber: number; // 6 .. 1
  fret: number;
  targetFrequency: number;
  noteLabel: string;
  status: StringCheckStatus;
  lastCents: number | null;
}

export interface SequentialCheckSnapshot {
  chordId: string;
  items: CheckedStringItem[];
  activeIndex: number; // index into items, or items.length when all passed
  completed: boolean;
  lastDetectedCents: number | null;
}

/**
 * Pure-TS state machine for Chord Perfect Beta Mic mode:
 * Walks playable strings sequentially from String 6 -> String 1 (skipping muted 'x' strings),
 * validating each string against YIN detected pitch within tolerance (default ±35 cents)
 * with octave-error guard and multi-frame stability hold.
 */
export class SequentialStringChecker {
  private readonly chordId: string;
  private readonly items: CheckedStringItem[];
  private activeIndex = 0;
  private stableFrames = 0;
  private lastDetectedCents: number | null = null;
  private readonly toleranceCents: number;
  private readonly requiredStableFrames: number;

  constructor(
    chord: ChordDefinition,
    options?: { capo?: number; toleranceCents?: number; requiredStableFrames?: number },
  ) {
    this.chordId = chord.id;
    this.toleranceCents = options?.toleranceCents ?? 35;
    this.requiredStableFrames = Math.max(1, Math.round(options?.requiredStableFrames ?? 3));

    const playable = getChordPlayableStrings(chord.frets, options?.capo ?? 0);
    this.items = playable.map((p, idx) => ({
      stringIndex: p.stringIndex,
      stringNumber: p.stringNumber,
      fret: p.fret,
      targetFrequency: p.frequency,
      noteLabel: p.noteLabel,
      status: idx === 0 ? 'active' : 'pending',
      lastCents: null,
    }));
  }

  /**
   * Feeds one YIN pitch reading (Hz or null for silence).
   * Returns `{ advanced, completed, snapshot }`.
   */
  feedPitch(detectedHz: number | null): {
    advanced: boolean;
    completed: boolean;
    snapshot: SequentialCheckSnapshot;
  } {
    if (this.activeIndex >= this.items.length) {
      return { advanced: false, completed: true, snapshot: this.getSnapshot() };
    }

    if (detectedHz === null || !Number.isFinite(detectedHz) || detectedHz <= 0) {
      this.stableFrames = 0;
      this.lastDetectedCents = null;
      return { advanced: false, completed: false, snapshot: this.getSnapshot() };
    }

    const current = this.items[this.activeIndex];
    const cents = centsBetween(detectedHz, current.targetFrequency);
    this.lastDetectedCents = Math.round(cents);
    current.lastCents = this.lastDetectedCents;

    // Strict fundamental match (octave error like +1200 cents or -1200 cents is rejected!)
    if (Math.abs(cents) <= this.toleranceCents) {
      this.stableFrames += 1;
      if (this.stableFrames >= this.requiredStableFrames) {
        current.status = 'passed';
        this.activeIndex += 1;
        this.stableFrames = 0;
        if (this.activeIndex < this.items.length) {
          this.items[this.activeIndex].status = 'active';
        }
        return {
          advanced: true,
          completed: this.activeIndex >= this.items.length,
          snapshot: this.getSnapshot(),
        };
      }
    } else {
      this.stableFrames = 0;
    }

    return { advanced: false, completed: false, snapshot: this.getSnapshot() };
  }

  skipCurrentString(): SequentialCheckSnapshot {
    if (this.activeIndex < this.items.length) {
      this.items[this.activeIndex].status = 'passed';
      this.activeIndex += 1;
      this.stableFrames = 0;
      if (this.activeIndex < this.items.length) {
        this.items[this.activeIndex].status = 'active';
      }
    }
    return this.getSnapshot();
  }

  reset(): SequentialCheckSnapshot {
    this.activeIndex = 0;
    this.stableFrames = 0;
    this.lastDetectedCents = null;
    this.items.forEach((item, idx) => {
      item.status = idx === 0 ? 'active' : 'pending';
      item.lastCents = null;
    });
    return this.getSnapshot();
  }

  getSnapshot(): SequentialCheckSnapshot {
    return {
      chordId: this.chordId,
      items: this.items.map((i) => ({ ...i })),
      activeIndex: this.activeIndex,
      completed: this.activeIndex >= this.items.length,
      lastDetectedCents: this.lastDetectedCents,
    };
  }
}
