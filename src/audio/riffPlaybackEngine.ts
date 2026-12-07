import type { RiffDefinition, RiffNote } from '../domain/types';
import { ensureAudioReady, getAudioContext } from './audioContext';
import { guitarVoice } from './guitarVoice';
import {
  getBarDurationSeconds,
  getStepDurationSeconds,
  LookaheadScheduler,
  type StepTimingSpec,
} from './lookaheadScheduler';
import { playHiHat, playKick, playMetronomeClick, playSnareBrush } from './rhythmVoice';
import {
  type BarAnchor,
  computeContinuousBarPosition,
  SmoothAudioClock,
} from './timelineClock';

export interface ScheduledRiffNoteEvent {
  loopIteration: number;
  barIndex: number;
  stepIndex: number;
  note: RiffNote;
  expectedAudioTime: number;
  stepDurationSec: number;
}

export interface RiffPlaybackSnapshot {
  isPlaying: boolean;
  isCountIn: boolean;
  countInBeat: number;
  /** 0 .. totalSteps - 1 continuous step index inside riff */
  activeStepIndex: number;
  /** Continuous bar float: -1..0 during count-in, 0..totalBars during riff */
  barFloat: number;
  activeNotes: RiffNote[];
  loopIteration: number;
}

interface TrackedBarAnchor extends BarAnchor {
  loopIteration: number;
}

export class RiffPlaybackEngine {
  private readonly riff: RiffDefinition;
  private readonly stepsPerBar: number;
  private readonly totalSteps: number;
  private readonly notesByStep: Map<number, RiffNote[]>;
  private readonly scheduler: LookaheadScheduler;

  private tempoMultiplier = 1;
  private loopEnabled = true;
  private playGuitar = true;
  private playDrums = true;
  private playClick = false;

  private barIndex = -1;
  private stepInBar = 0;
  private loopIteration = 0;
  private nextNoteTime = 0;
  private isPlayingState = false;
  private endTimerId: ReturnType<typeof setTimeout> | null = null;
  private playGeneration = 0;
  private disposed = false;

  private barAnchors: TrackedBarAnchor[] = [];
  private smoothClock = new SmoothAudioClock();
  private onStateChange?: (playing: boolean) => void;
  private onNoteScheduled?: (event: ScheduledRiffNoteEvent) => void;

  constructor(
    riff: RiffDefinition,
    options?: {
      onStateChange?: (playing: boolean) => void;
      onNoteScheduled?: (event: ScheduledRiffNoteEvent) => void;
    },
  ) {
    this.riff = riff;
    this.stepsPerBar = riff.beatsPerBar * riff.subdivision;
    this.totalSteps = this.stepsPerBar * riff.totalBars;
    this.onStateChange = options?.onStateChange;
    this.onNoteScheduled = options?.onNoteScheduled;

    this.notesByStep = new Map();
    for (const n of riff.notes) {
      const bucket = this.notesByStep.get(n.stepIndex) ?? [];
      bucket.push(n);
      this.notesByStep.set(n.stepIndex, bucket);
    }

    this.scheduler = new LookaheadScheduler({
      getAudioTime: () => getAudioContext().currentTime,
      onScheduleTick: (horizon) => this.scheduleUntil(horizon),
      tickIntervalMs: 25,
      lookaheadSeconds: 0.12,
    });
  }

  private getTimingSpec(): StepTimingSpec {
    return {
      bpm: this.riff.bpm,
      tempoMultiplier: this.tempoMultiplier,
      beatsPerBar: this.riff.beatsPerBar,
      subdivision: this.riff.subdivision,
      shuffleRatio: this.riff.shuffleRatio,
    };
  }

  configure(opts: {
    tempoMultiplier?: number;
    loopEnabled?: boolean;
    playGuitar?: boolean;
    playDrums?: boolean;
    playClick?: boolean;
  }): void {
    if (opts.tempoMultiplier !== undefined && Number.isFinite(opts.tempoMultiplier)) {
      this.tempoMultiplier = Math.max(0.5, Math.min(1.25, opts.tempoMultiplier));
    }
    if (opts.loopEnabled !== undefined) this.loopEnabled = opts.loopEnabled;
    if (opts.playGuitar !== undefined) this.playGuitar = opts.playGuitar;
    if (opts.playDrums !== undefined) this.playDrums = opts.playDrums;
    if (opts.playClick !== undefined) this.playClick = opts.playClick;
  }

  private clearEndTimer(): void {
    if (this.endTimerId !== null) {
      clearTimeout(this.endTimerId);
      this.endTimerId = null;
    }
  }

  private prewarmNotes(): void {
    const openFrets: ('x' | number)[][] = [];
    const pmFrets: ('x' | number)[][] = [];
    for (const n of this.riff.notes) {
      const row: ('x' | number)[] = ['x', 'x', 'x', 'x', 'x', 'x'];
      row[n.stringIndex] = n.fret;
      if (n.technique === 'pm') {
        pmFrets.push(row);
      } else {
        openFrets.push(row);
      }
    }
    if (openFrets.length > 0) guitarVoice.prewarmChords(openFrets, 0, { palmMute: false });
    if (pmFrets.length > 0) guitarVoice.prewarmChords(pmFrets, 0, { palmMute: true });
  }

  async play(withCountIn = true): Promise<void> {
    if (this.disposed) return;
    const gen = ++this.playGeneration;
    this.clearEndTimer();
    const ctx = await ensureAudioReady();
    if (this.disposed || gen !== this.playGeneration) return;
    this.prewarmNotes();

    this.barIndex = withCountIn ? -1 : 0;
    this.stepInBar = 0;
    this.loopIteration = 0;
    this.barAnchors = [];
    this.smoothClock.reset();
    this.nextNoteTime = ctx.currentTime + 0.06;
    this.isPlayingState = true;
    this.scheduler.start();
    this.onStateChange?.(true);
  }

  getCurrentAudioTime(): number {
    return getAudioContext().currentTime;
  }

  stop(): void {
    this.playGeneration += 1;
    this.clearEndTimer();
    this.scheduler.stop();
    this.isPlayingState = false;
    this.barAnchors = [];
    this.smoothClock.reset();
    this.onStateChange?.(false);
  }

  dispose(): void {
    this.disposed = true;
    this.stop();
  }

  getVisualSnapshot(perfMs?: number): RiffPlaybackSnapshot {
    if (!this.isPlayingState || this.barAnchors.length === 0) {
      return {
        isPlaying: false,
        isCountIn: false,
        countInBeat: 1,
        activeStepIndex: -1,
        barFloat: 0,
        activeNotes: [],
        loopIteration: 0,
      };
    }

    const perfSec = (perfMs ?? performance.now()) / 1000;
    const smoothNow = this.smoothClock.now(getAudioContext().currentTime, perfSec);
    const pos = computeContinuousBarPosition(this.barAnchors, smoothNow);
    let activeLoopIteration = 0;
    for (let i = this.barAnchors.length - 1; i >= 0; i--) {
      if (this.barAnchors[i].startAudioTime <= smoothNow) {
        activeLoopIteration = this.barAnchors[i].loopIteration;
        break;
      }
    }
    const isCountIn = pos.barIndex < 0;
    const countInBeat = isCountIn
      ? Math.min(this.riff.beatsPerBar, Math.floor(pos.barProgress * this.riff.beatsPerBar) + 1)
      : 1;

    if (isCountIn) {
      return {
        isPlaying: true,
        isCountIn: true,
        countInBeat,
        activeStepIndex: -1,
        barFloat: pos.barFloat,
        activeNotes: [],
        loopIteration: activeLoopIteration,
      };
    }

    const activeStepIndex = Math.max(
      0,
      Math.min(this.totalSteps - 1, pos.barIndex * this.stepsPerBar + pos.stepIndex),
    );
    const activeNotes = this.notesByStep.get(activeStepIndex) ?? [];

    return {
      isPlaying: true,
      isCountIn: false,
      countInBeat: 1,
      activeStepIndex,
      barFloat: pos.barFloat,
      activeNotes,
      loopIteration: activeLoopIteration,
    };
  }

  private scheduleUntil(horizon: number): void {
    const now = getAudioContext().currentTime;
    if (this.nextNoteTime < now - 0.25) {
      this.nextNoteTime = now + 0.04;
      this.barAnchors = [];
      this.smoothClock.reset();
    }
    let scheduled = 0;
    while (this.isPlayingState && this.nextNoteTime < horizon && scheduled < 32) {
      scheduled += 1;
      const spec = this.getTimingSpec();
      const barDur = getBarDurationSeconds(spec);
      const stepDur = getStepDurationSeconds(spec, this.stepInBar);
      const when = this.nextNoteTime;

      if (this.stepInBar === 0 || this.barAnchors.length === 0) {
        const prev = this.barAnchors[this.barAnchors.length - 1];
        if (prev) prev.endAudioTime = when;
        this.barAnchors.push({
          barIndex: this.barIndex,
          loopIteration: this.loopIteration,
          startAudioTime: when,
          endAudioTime: when + barDur,
          stepStartTimes: [when],
        });
        if (this.barAnchors.length > 12) this.barAnchors.shift();
      } else {
        const curr = this.barAnchors[this.barAnchors.length - 1];
        if (curr) {
          curr.stepStartTimes[this.stepInBar] = when;
          // Keep endAudioTime consistent with mid-bar tempo changes
          let remainingDur = stepDur;
          for (let s = this.stepInBar + 1; s < this.stepsPerBar; s++) {
            remainingDur += getStepDurationSeconds(spec, s);
          }
          curr.endAudioTime = when + remainingDur;
        }
      }

      this.scheduleSingleStep(this.barIndex, this.stepInBar, when, stepDur);

      this.nextNoteTime += stepDur;
      this.stepInBar += 1;

      if (this.stepInBar >= this.stepsPerBar) {
        this.stepInBar = 0;
        if (this.barIndex < 0) {
          this.barIndex = 0;
        } else if (this.barIndex + 1 < this.riff.totalBars) {
          this.barIndex += 1;
        } else if (this.loopEnabled) {
          this.barIndex = 0;
          this.loopIteration += 1;
        } else {
          this.scheduler.stop();
          const endDelayMs = Math.max(60, (this.nextNoteTime - getAudioContext().currentTime) * 1000);
          this.clearEndTimer();
          this.endTimerId = setTimeout(() => {
            this.endTimerId = null;
            if (!this.isPlayingState) return;
            this.isPlayingState = false;
            this.onStateChange?.(false);
          }, endDelayMs);
          break;
        }
      }
    }
  }

  private scheduleSingleStep(barIdx: number, stepInBar: number, when: number, stepDur: number): void {
    const isBeat = stepInBar % this.riff.subdivision === 0;
    const beatInBar = Math.floor(stepInBar / this.riff.subdivision);

    if (barIdx < 0) {
      if (isBeat) {
        playMetronomeClick(when, beatInBar === 0, 0.6);
      }
      return;
    }

    if (isBeat && this.playClick) {
      playMetronomeClick(when, beatInBar === 0, 0.45);
    }

    if (this.playDrums) {
      if (isBeat) {
        if (beatInBar === 0 || beatInBar === 2) playKick(when, 0.55);
        else playSnareBrush(when, 0.5);
      } else if (stepInBar % 2 === 1) {
        playHiHat(when, 0.35);
      }
    }

    const globalStep = barIdx * this.stepsPerBar + stepInBar;
    const notes = this.notesByStep.get(globalStep);
    if (notes) {
      for (const n of notes) {
        this.onNoteScheduled?.({
          loopIteration: this.loopIteration,
          barIndex: barIdx,
          stepIndex: globalStep,
          note: n,
          expectedAudioTime: when,
          stepDurationSec: stepDur,
        });
        if (this.playGuitar) {
          guitarVoice.pluckString(n.stringIndex, n.fret, when, {
            velocity: beatInBar === 0 && isBeat ? 0.92 : 0.82,
            palmMute: n.technique === 'pm',
          });
        }
      }
    }
  }
}
