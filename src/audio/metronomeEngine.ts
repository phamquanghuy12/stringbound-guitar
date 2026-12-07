import { getChordById } from '../data/chords';
import { getStrummingPatternById } from '../data/strummingPatterns';
import type { StrummingPattern } from '../domain/types';
import { ensureAudioReady, getAudioContext } from './audioContext';
import { guitarVoice } from './guitarVoice';
import { getStepDurationSeconds, LookaheadScheduler } from './lookaheadScheduler';
import { playMetronomeClick } from './rhythmVoice';

export interface MetronomeStepEvent {
  stepIndex: number;
  beatIndex: number;
  isAccent: boolean;
}

export class MetronomeEngine {
  private scheduler: LookaheadScheduler;
  private bpm = 80;
  private pattern: StrummingPattern = getStrummingPatternById('down-quarter');
  private chordId: string | null = null;
  private accentBeatOne = true;
  private playStrumAudio = true;
  private stepIndex = 0;
  private nextTime = 0;
  private isPlayingState = false;
  private playGeneration = 0;
  private stepTimers = new Set<ReturnType<typeof setTimeout>>();
  private onStep?: (event: MetronomeStepEvent) => void;

  constructor(onStep?: (event: MetronomeStepEvent) => void) {
    this.onStep = onStep;
    this.scheduler = new LookaheadScheduler({
      getAudioTime: () => getAudioContext().currentTime,
      onScheduleTick: (horizon) => this.scheduleUntil(horizon),
      tickIntervalMs: 25,
      lookaheadSeconds: 0.1,
    });
  }

  configure(options: {
    bpm?: number;
    patternId?: string;
    chordId?: string | null;
    accentBeatOne?: boolean;
    playStrumAudio?: boolean;
  }): void {
    if (options.bpm !== undefined) this.bpm = Math.max(40, Math.min(220, Math.round(options.bpm)));
    if (options.patternId !== undefined) {
      const nextPattern = getStrummingPatternById(options.patternId);
      if (nextPattern.id !== this.pattern.id) {
        this.stepIndex = 0;
      }
      this.pattern = nextPattern;
      if (this.stepIndex >= this.pattern.steps.length) this.stepIndex = 0;
    }
    if (options.chordId !== undefined) this.chordId = options.chordId;
    if (options.accentBeatOne !== undefined) this.accentBeatOne = options.accentBeatOne;
    if (options.playStrumAudio !== undefined) this.playStrumAudio = options.playStrumAudio;
  }

  private clearPendingTimers(): void {
    for (const id of this.stepTimers) {
      clearTimeout(id);
    }
    this.stepTimers.clear();
  }

  async start(): Promise<void> {
    const gen = ++this.playGeneration;
    this.clearPendingTimers();
    const ctx = await ensureAudioReady();
    if (gen !== this.playGeneration) return;
    this.stepIndex = 0;
    this.nextTime = ctx.currentTime + 0.04;
    this.isPlayingState = true;
    this.scheduler.start();
  }

  stop(): void {
    this.playGeneration += 1;
    this.scheduler.stop();
    this.isPlayingState = false;
    this.clearPendingTimers();
  }

  get running(): boolean {
    return this.isPlayingState;
  }

  private scheduleUntil(horizon: number): void {
    const ctx = getAudioContext();
    if (this.nextTime < ctx.currentTime - 0.25) {
      this.nextTime = ctx.currentTime + 0.04;
    }
    let scheduled = 0;
    while (this.isPlayingState && this.nextTime < horizon && scheduled < 32) {
      scheduled += 1;
      const when = this.nextTime;
      const currentStep = this.stepIndex;
      const isBeat = currentStep % this.pattern.subdivision === 0;
      const beatIndex = Math.floor(currentStep / this.pattern.subdivision);
      const isSecondaryMeterAccent =
        (this.pattern.beatsPerBar === 5 || this.pattern.beatsPerBar === 6) && beatIndex === 3;
      const isAccent = this.accentBeatOne && isBeat && (beatIndex === 0 || isSecondaryMeterAccent);

      if (isBeat) {
        playMetronomeClick(when, isAccent, 0.55);
      }

      if (this.playStrumAudio) {
        const action = this.pattern.steps[currentStep];
        const chord = this.chordId ? getChordById(this.chordId) ?? null : null;
        if (action === 'D' || action === 'U') {
          if (chord) {
            guitarVoice.strumChord(chord.frets, when, {
              direction: action === 'D' ? 'down' : 'up',
              velocity: isAccent ? 0.85 : 0.65,
            });
          } else {
            guitarVoice.playMutedChuck(when, action === 'D' ? 0.65 : 0.4);
          }
        } else if (action === 'X') {
          guitarVoice.playMutedChuck(when, 0.55);
        } else if (action === 'P' && chord) {
          const sIdx = this.pattern.arpeggioStrings?.[currentStep] ?? 2;
          const fret = chord.frets[sIdx];
          if (fret !== 'x') guitarVoice.pluckString(sIdx, fret, when, { velocity: 0.75 });
        }
      }

      const delayMs = Math.max(0, (when - ctx.currentTime) * 1000);
      const timerId = setTimeout(() => {
        this.stepTimers.delete(timerId);
        if (this.isPlayingState) {
          this.onStep?.({ stepIndex: currentStep, beatIndex, isAccent });
        }
      }, delayMs);
      this.stepTimers.add(timerId);

      const stepDur = getStepDurationSeconds(
        {
          bpm: this.bpm,
          tempoMultiplier: 1,
          beatsPerBar: this.pattern.beatsPerBar,
          subdivision: this.pattern.subdivision,
          shuffleRatio: this.pattern.shuffleRatio,
        },
        currentStep,
      );
      this.nextTime += stepDur;
      this.stepIndex = (currentStep + 1) % this.pattern.steps.length;
    }
  }
}
