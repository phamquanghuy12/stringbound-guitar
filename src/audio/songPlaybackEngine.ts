import { getChordById } from '../data/chords';
import { getStrummingPatternById } from '../data/strummingPatterns';
import { flattenSongMeasures } from '../domain/analytics';
import { midiToFrequency, STANDARD_OPEN_MIDI } from '../domain/musicTheory';
import type { AudioMixerSettings, FlattenedMeasure, Song, StrummingPattern } from '../domain/types';
import { ensureAudioReady, getAudioContext } from './audioContext';
import { guitarVoice } from './guitarVoice';
import {
  advanceSongCursor,
  getBarDurationSeconds,
  getEffectiveBpm,
  getStepDurationSeconds,
  LookaheadScheduler,
  type LoopBounds,
  type SongCursor,
  type StepTimingSpec,
} from './lookaheadScheduler';
import { playBassPulse, playHiHat, playKick, playMetronomeClick, playSnareBrush } from './rhythmVoice';
import {
  type BarAnchor,
  computeContinuousBarPosition,
  SmoothAudioClock,
} from './timelineClock';

export interface ScheduledChordSlotEvent {
  loopIteration: number;
  barIndex: number;
  part: 'full' | 'first' | 'second';
  chordId: string;
  startAudioTime: number;
  endAudioTime: number;
}

export interface SongPlaybackSnapshot {
  isPlaying: boolean;
  isCountIn: boolean;
  /** Continuous bar position for 60fps Canvas: -1..0 during count-in, 0..totalBars during song */
  barFloat: number;
  currentBarIndex: number;
  currentStepIndex: number;
  countInBeat: number; // 1..beatsPerBar during count-in
  totalBars: number;
  progressRatio: number; // 0..1
  effectiveBpm: number;
  loopIteration: number;
}

interface TrackedSongBarAnchor extends BarAnchor {
  loopIteration: number;
}

export class SongPlaybackEngine {
  private song: Song;
  private measures: FlattenedMeasure[];
  private pattern: StrummingPattern;
  private scheduler: LookaheadScheduler;

  private tempoMultiplier = 1;
  private capo = 0;
  private loop: LoopBounds | null = null;
  private mixer: AudioMixerSettings = { guitar: 0.85, drums: 0.7, click: 0.35 };

  private cursor: SongCursor = { barIndex: -1, stepIndex: 0 };
  private loopIteration = -1;
  private nextNoteTime = 0;
  private isPlayingState = false;
  private pausedAtBar = 0;
  private countInTargetBar = 0;
  private maxBarReached = 0;

  // Bar-level anchors + PLL SmoothAudioClock for jitter-free 60Hz/120Hz Canvas scrolling
  private barAnchors: TrackedSongBarAnchor[] = [];
  private smoothClock = new SmoothAudioClock();
  private endTimerId: ReturnType<typeof setTimeout> | null = null;
  private lastVisualBarIndex = -99;
  private lastVisualBarFloat = -99;
  private lastVisualLoopIteration = -99;
  private playGeneration = 0;
  private disposed = false;

  private onStateChange?: (state: { isPlaying: boolean; finished: boolean; currentBar: number; maxRatio: number }) => void;
  private onChordSlotScheduled?: (event: ScheduledChordSlotEvent) => void;

  constructor(
    song: Song,
    options?: {
      mixer?: AudioMixerSettings;
      capo?: number;
      onStateChange?: (state: { isPlaying: boolean; finished: boolean; currentBar: number; maxRatio: number }) => void;
      onChordSlotScheduled?: (event: ScheduledChordSlotEvent) => void;
    },
  ) {
    this.song = song;
    this.measures = flattenSongMeasures(song);
    this.pattern = getStrummingPatternById(song.strummingPatternId);
    if (options?.mixer) this.mixer = { ...options.mixer };
    this.capo = options?.capo ?? song.defaultCapo;
    this.onStateChange = options?.onStateChange;
    this.onChordSlotScheduled = options?.onChordSlotScheduled;

    this.scheduler = new LookaheadScheduler({
      getAudioTime: () => getAudioContext().currentTime,
      onScheduleTick: (horizon) => this.scheduleUntil(horizon),
      tickIntervalMs: 25,
      lookaheadSeconds: 0.12,
    });
  }

  private getMeasurePattern(barIndex: number): StrummingPattern {
    if (barIndex < 0) return this.pattern;
    const measure = this.measures[barIndex];
    if (!measure?.strummingPatternId || measure.strummingPatternId === this.pattern.id) {
      return this.pattern;
    }
    return getStrummingPatternById(measure.strummingPatternId);
  }

  private getTimingSpec(barIndex = this.cursor.barIndex): StepTimingSpec {
    const activePattern = this.getMeasurePattern(barIndex);
    return {
      bpm: this.song.bpm,
      tempoMultiplier: this.tempoMultiplier,
      beatsPerBar: activePattern.beatsPerBar,
      subdivision: activePattern.subdivision,
      shuffleRatio: activePattern.shuffleRatio,
    };
  }

  setTempoMultiplier(mult: number): void {
    if (!Number.isFinite(mult)) return;
    this.tempoMultiplier = Math.max(0.5, Math.min(1.25, mult));
  }

  setCapo(capo: number): void {
    if (!Number.isFinite(capo)) return;
    this.capo = Math.max(0, Math.min(7, Math.round(capo)));
  }

  private prewarmAudioBuffers(): void {
    const fretsList = this.song.requiredChordIds
      .map((id) => getChordById(id)?.frets)
      .filter((f): f is NonNullable<typeof f> => Boolean(f));
    guitarVoice.prewarmChords(fretsList, this.capo);
  }

  setLoop(loop: LoopBounds | null): void {
    if (!loop) {
      this.loop = null;
      return;
    }
    const startBar = Math.max(0, Math.min(this.measures.length - 1, Math.min(loop.startBar, loop.endBar)));
    const endBar = Math.max(startBar, Math.min(this.measures.length - 1, Math.max(loop.startBar, loop.endBar)));
    this.loop = { startBar, endBar };
  }

  setMixer(mixer: AudioMixerSettings): void {
    this.mixer = { ...mixer };
  }

  getMeasures(): FlattenedMeasure[] {
    return this.measures;
  }

  getPattern(): StrummingPattern {
    return this.pattern;
  }

  private clearEndTimer(): void {
    if (this.endTimerId !== null) {
      clearTimeout(this.endTimerId);
      this.endTimerId = null;
    }
  }

  private resetVisualGuard(): void {
    this.lastVisualBarIndex = -99;
    this.lastVisualBarFloat = -99;
    this.lastVisualLoopIteration = -99;
  }

  async play(withCountIn = true): Promise<void> {
    if (this.disposed || this.measures.length === 0) return;
    const gen = ++this.playGeneration;
    this.clearEndTimer();
    const ctx = await ensureAudioReady();
    if (this.disposed || gen !== this.playGeneration) return;
    this.prewarmAudioBuffers();

    const startBar = this.loop
      ? Math.max(this.loop.startBar, Math.min(this.loop.endBar, this.pausedAtBar))
      : Math.max(0, Math.min(this.measures.length - 1, this.pausedAtBar));

    this.countInTargetBar = startBar;
    this.pausedAtBar = startBar;
    this.cursor = withCountIn ? { barIndex: -1, stepIndex: 0 } : { barIndex: startBar, stepIndex: 0 };

    this.barAnchors = [];
    this.loopIteration += 1;
    this.smoothClock.reset();
    this.resetVisualGuard();
    this.nextNoteTime = ctx.currentTime + 0.06;
    this.isPlayingState = true;
    this.scheduler.start();
    this.emitState(false);
  }

  getCurrentAudioTime(): number {
    return getAudioContext().currentTime;
  }

  pause(): void {
    this.playGeneration += 1;
    if (!this.isPlayingState) return;
    this.clearEndTimer();
    const snap = this.getVisualSnapshot();
    if (!snap.isCountIn) {
      this.pausedAtBar = Math.max(0, Math.min(this.measures.length - 1, Math.floor(snap.barFloat)));
    }
    this.scheduler.stop();
    this.smoothClock.reset();
    this.resetVisualGuard();
    this.isPlayingState = false;
    this.emitState(false);
  }

  stop(resetToStart = true): void {
    this.playGeneration += 1;
    this.clearEndTimer();
    this.scheduler.stop();
    this.isPlayingState = false;
    this.barAnchors = [];
    this.smoothClock.reset();
    this.resetVisualGuard();
    if (resetToStart) {
      this.pausedAtBar = this.loop ? this.loop.startBar : 0;
      this.loopIteration = -1;
    }
    this.emitState(false);
  }

  seekToBar(barIndex: number): void {
    this.playGeneration += 1;
    this.clearEndTimer();
    const clamped = this.measures.length > 0 ? Math.max(0, Math.min(this.measures.length - 1, barIndex)) : 0;
    this.pausedAtBar = clamped;
    this.resetVisualGuard();
    if (this.isPlayingState) {
      this.scheduler.stop();
      this.barAnchors = [];
      this.loopIteration += 1;
      this.smoothClock.reset();
      this.cursor = { barIndex: clamped, stepIndex: 0 };
      this.nextNoteTime = getAudioContext().currentTime + 0.04;
      this.scheduler.start();
    } else {
      this.barAnchors = [];
    }
    this.emitState(false);
  }

  dispose(): void {
    this.disposed = true;
    this.playGeneration += 1;
    this.clearEndTimer();
    this.scheduler.stop();
    this.isPlayingState = false;
    this.barAnchors = [];
    this.smoothClock.reset();
    this.resetVisualGuard();
  }

  private emitState(finished: boolean): void {
    const maxRatio = this.measures.length > 0 ? Math.min(1, (this.maxBarReached + 1) / this.measures.length) : 0;
    this.onStateChange?.({
      isPlaying: this.isPlayingState,
      finished,
      currentBar: Math.max(0, this.pausedAtBar),
      maxRatio,
    });
  }

  private scheduleUntil(horizon: number): void {
    const now = getAudioContext().currentTime;
    // Clamp background-tab timer throttle drift so we never burst dozens of past-due notes at once
    if (this.nextNoteTime < now - 0.25) {
      this.nextNoteTime = now + 0.04;
      this.barAnchors = [];
      this.smoothClock.reset();
      this.resetVisualGuard();
    }
    let scheduled = 0;
    while (this.isPlayingState && this.nextNoteTime < horizon && scheduled < 32) {
      scheduled += 1;
      const measurePattern = this.getMeasurePattern(this.cursor.barIndex);
      const stepsPerBar = measurePattern.steps.length;
      const spec = this.getTimingSpec(this.cursor.barIndex);
      const barDur = getBarDurationSeconds(spec);
      const stepDur = getStepDurationSeconds(spec, this.cursor.stepIndex);
      const when = this.nextNoteTime;

      if (this.cursor.stepIndex === 0 || this.barAnchors.length === 0) {
        // Close previous bar's exact end time cleanly so transitions are C0 continuous
        const prevAnchor = this.barAnchors[this.barAnchors.length - 1];
        if (prevAnchor) {
          prevAnchor.endAudioTime = when;
        }
        this.barAnchors.push({
          barIndex: this.cursor.barIndex,
          loopIteration: this.loopIteration,
          startAudioTime: when,
          endAudioTime: when + barDur,
          stepStartTimes: [when],
        });
        if (this.barAnchors.length > 16) {
          this.barAnchors.shift();
        }
      } else {
        const currentAnchor = this.barAnchors[this.barAnchors.length - 1];
        if (currentAnchor) {
          currentAnchor.stepStartTimes[this.cursor.stepIndex] = when;
          // If tempo changed mid-bar, keep endAudioTime consistent with remaining steps
          let remainingDur = stepDur;
          for (let s = this.cursor.stepIndex + 1; s < stepsPerBar; s++) {
            remainingDur += getStepDurationSeconds(spec, s);
          }
          currentAnchor.endAudioTime = when + remainingDur;
        }
      }

      // Emit chord slot timing for realtime mic chord scoring (independent of guitar synth volume)
      if (this.cursor.barIndex >= 0 && this.onChordSlotScheduled) {
        const measure = this.measures[this.cursor.barIndex];
        if (measure) {
          const halfSteps = Math.floor(stepsPerBar / 2);
          if (this.cursor.stepIndex === 0) {
            if (measure.secondChordId) {
              let firstDur = 0;
              for (let s = 0; s < halfSteps; s++) firstDur += getStepDurationSeconds(spec, s);
              this.onChordSlotScheduled({
                loopIteration: this.loopIteration,
                barIndex: this.cursor.barIndex,
                part: 'first',
                chordId: measure.chordId,
                startAudioTime: when,
                endAudioTime: when + firstDur,
              });
            } else {
              this.onChordSlotScheduled({
                loopIteration: this.loopIteration,
                barIndex: this.cursor.barIndex,
                part: 'full',
                chordId: measure.chordId,
                startAudioTime: when,
                endAudioTime: when + barDur,
              });
            }
          } else if (measure.secondChordId && this.cursor.stepIndex === halfSteps) {
            let secondDur = 0;
            for (let s = halfSteps; s < stepsPerBar; s++) secondDur += getStepDurationSeconds(spec, s);
            this.onChordSlotScheduled({
              loopIteration: this.loopIteration,
              barIndex: this.cursor.barIndex,
              part: 'second',
              chordId: measure.secondChordId,
              startAudioTime: when,
              endAudioTime: when + secondDur,
            });
          }
        }
      }

      this.scheduleSingleStep(this.cursor, when, stepDur);

      if (this.cursor.barIndex >= 0 && this.cursor.barIndex > this.maxBarReached) {
        this.maxBarReached = this.cursor.barIndex;
      }

      // Handle count-in jumping to resumed/loop target bar
      if (this.cursor.barIndex === -1 && this.cursor.stepIndex === stepsPerBar - 1) {
        const targetStart = this.loop
          ? Math.max(this.loop.startBar, Math.min(this.loop.endBar, this.countInTargetBar))
          : this.countInTargetBar;
        this.cursor = { barIndex: targetStart, stepIndex: 0 };
        this.nextNoteTime += stepDur;
        continue;
      }

      const { next, finished, looped } = advanceSongCursor(this.cursor, stepsPerBar, this.measures.length, this.loop);
      if (looped) {
        this.loopIteration += 1;
      }
      this.nextNoteTime += stepDur;
      if (finished) {
        this.scheduler.stop();
        this.clearEndTimer();
        const endDelayMs = Math.max(60, (this.nextNoteTime - getAudioContext().currentTime) * 1000);
        this.endTimerId = setTimeout(() => {
          this.endTimerId = null;
          if (!this.isPlayingState) return;
          this.isPlayingState = false;
          this.pausedAtBar = 0;
          this.resetVisualGuard();
          this.emitState(true);
        }, endDelayMs);
        break;
      }
      this.cursor = next;
    }
  }

  private scheduleSingleStep(cursor: SongCursor, when: number, stepDur: number): void {
    const measurePattern = this.getMeasurePattern(cursor.barIndex);
    const isBeatBoundary = cursor.stepIndex % measurePattern.subdivision === 0;
    const beatInBar = Math.floor(cursor.stepIndex / measurePattern.subdivision);

    // Count-in bar: crisp metronome clicks on each beat
    if (cursor.barIndex < 0) {
      if (isBeatBoundary) {
        playMetronomeClick(when, beatInBar === 0, Math.max(0.55, this.mixer.click));
      }
      return;
    }

    const measure = this.measures[cursor.barIndex];
    if (!measure) return;

    // Optional metronome click
    if (isBeatBoundary && this.mixer.click > 0.01) {
      playMetronomeClick(when, beatInBar === 0, this.mixer.click);
    }

    // Active chord (supports split-bar secondChordId in second half of bar)
    const halfSteps = Math.floor(measurePattern.steps.length / 2);
    const activeChordId =
      measure.secondChordId && cursor.stepIndex >= halfSteps ? measure.secondChordId : measure.chordId;
    const chord = getChordById(activeChordId);

    // Guitar synth playback (scaled per-note by this.mixer.guitar instead of mutating global guitarVoice gain)
    const action = measurePattern.steps[cursor.stepIndex] ?? '-';
    const isAccent = measurePattern.accentSteps.includes(cursor.stepIndex);
    if (chord && this.mixer.guitar > 0.01) {
      const guitarScale = Math.max(0, Math.min(1, this.mixer.guitar));
      const velocity = (isAccent ? 0.88 : 0.64) * guitarScale;
      if (action === 'D') {
        guitarVoice.strumChord(chord.frets, when, {
          direction: 'down',
          capo: this.capo,
          velocity,
        });
      } else if (action === 'U') {
        guitarVoice.strumChord(chord.frets, when, {
          direction: 'up',
          capo: this.capo,
          velocity: velocity * 0.82,
        });
      } else if (action === 'X') {
        if (measurePattern.id === 'palm-muted-rock') {
          guitarVoice.strumChord(chord.frets, when, {
            direction: 'down',
            capo: this.capo,
            velocity: 0.72 * guitarScale,
            palmMute: true,
            staggerMs: 10,
          });
        } else {
          guitarVoice.playMutedChuck(when, velocity * 0.85);
        }
      } else if (action === 'P') {
        const arpIdx = measurePattern.arpeggioStrings?.[cursor.stepIndex];
        let targetString = arpIdx ?? 2;
        // On beat 1 of arpeggio, pick lowest playable bass string of the chord
        if (cursor.stepIndex === 0 || (measure.secondChordId && cursor.stepIndex === halfSteps)) {
          const lowestPlayable = chord.frets.findIndex((f) => f !== 'x');
          if (lowestPlayable >= 0) targetString = lowestPlayable;
        }
        const fretVal = chord.frets[targetString];
        if (fretVal !== 'x') {
          guitarVoice.pluckString(targetString, fretVal, when, { capo: this.capo, velocity });
        }
      }
    }

    // Drums & Bass backing (supports 2/4, 3/4, 3/8, 4/4, 5/4, 6/4, 6/8, 12/8)
    if (this.mixer.drums > 0.01) {
      const beats = measurePattern.beatsPerBar;
      if (isBeatBoundary) {
        if (beatInBar === 0) {
          playKick(when, this.mixer.drums);
          // Warm root bass pulse on bar downbeat
          if (chord) {
            const lowestIdx = chord.frets.findIndex((f) => f !== 'x');
            if (lowestIdx >= 0) {
              const f = chord.frets[lowestIdx] as number;
              const bassMidi = STANDARD_OPEN_MIDI[lowestIdx] + f + this.capo - 12;
              playBassPulse(midiToFrequency(Math.max(28, bassMidi)), when, stepDur * 3.5, this.mixer.drums);
            }
          }
        } else if (
          (beats === 4 && (beatInBar === 1 || beatInBar === 3)) ||
          (beats === 6 && beatInBar === 3) ||
          (beats === 2 && beatInBar === 1) ||
          (beats === 5 && (beatInBar === 2 || beatInBar === 4))
        ) {
          playSnareBrush(when, this.mixer.drums);
        } else if ((beats === 4 && beatInBar === 2) || (beats === 5 && beatInBar === 3)) {
          playKick(when, this.mixer.drums * 0.72);
        } else {
          playHiHat(when, this.mixer.drums * 0.75);
        }
      } else if (cursor.stepIndex % 2 === 1 && measurePattern.subdivision <= 2) {
        playHiHat(when, this.mixer.drums * 0.45);
      }
    }
  }

  /**
   * 60Hz/120Hz zero-jitter continuous snapshot polled by ChordHighwayCanvas via requestAnimationFrame.
   */
  getVisualSnapshot(perfMs?: number): SongPlaybackSnapshot {
    const totalBars = this.measures.length;
    const effectiveBpm = Math.round(getEffectiveBpm(this.song.bpm, this.tempoMultiplier));

    if (!this.isPlayingState || this.barAnchors.length === 0) {
      const barFloat = totalBars > 0 ? this.pausedAtBar : 0;
      return {
        isPlaying: false,
        isCountIn: false,
        barFloat,
        currentBarIndex: totalBars > 0 ? Math.max(0, Math.min(totalBars - 1, Math.floor(barFloat))) : 0,
        currentStepIndex: 0,
        countInBeat: 1,
        totalBars,
        progressRatio: totalBars > 0 ? barFloat / totalBars : 0,
        effectiveBpm,
        loopIteration: Math.max(0, this.loopIteration),
      };
    }

    const perfSec = (perfMs ?? performance.now()) / 1000;
    const smoothNow = this.smoothClock.now(getAudioContext().currentTime, perfSec);
    const pos = computeContinuousBarPosition(this.barAnchors, smoothNow);
    let activeLoopIteration = this.barAnchors[0]?.loopIteration ?? 0;
    for (let i = this.barAnchors.length - 1; i >= 0; i--) {
      if (this.barAnchors[i].startAudioTime <= smoothNow) {
        activeLoopIteration = this.barAnchors[i].loopIteration;
        break;
      }
    }

    const isCountIn = pos.barIndex < 0;
    const countInBeat = isCountIn
      ? Math.min(this.pattern.beatsPerBar, Math.floor(pos.barProgress * this.pattern.beatsPerBar) + 1)
      : 1;

    const clampedBar = isCountIn ? 0 : Math.max(0, Math.min(totalBars - 1, pos.barIndex));

    // Guard against minor backward playhead dip if tempo is slowed down mid-bar (same loop iteration only)
    let visualBarFloat = pos.barFloat;
    if (
      pos.barIndex === this.lastVisualBarIndex &&
      activeLoopIteration === this.lastVisualLoopIteration &&
      visualBarFloat < this.lastVisualBarFloat
    ) {
      visualBarFloat = this.lastVisualBarFloat;
    }
    this.lastVisualBarIndex = pos.barIndex;
    this.lastVisualBarFloat = visualBarFloat;
    this.lastVisualLoopIteration = activeLoopIteration;

    return {
      isPlaying: true,
      isCountIn,
      barFloat: visualBarFloat,
      currentBarIndex: clampedBar,
      currentStepIndex: pos.stepIndex,
      countInBeat,
      totalBars,
      progressRatio: isCountIn || totalBars === 0 ? 0 : Math.max(0, Math.min(1, visualBarFloat / totalBars)),
      effectiveBpm,
      loopIteration: activeLoopIteration,
    };
  }
}
