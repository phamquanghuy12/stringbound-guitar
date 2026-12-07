import { getStringFretMidi, midiToFrequency, STANDARD_OPEN_MIDI } from '../domain/musicTheory';
import type { FretValue } from '../domain/types';
import { ensureAudioReady, getAudioContext } from './audioContext';

export interface StrumOptions {
  direction?: 'down' | 'up';
  capo?: number;
  velocity?: number; // 0..1
  staggerMs?: number;
  openMidi?: readonly number[];
  palmMute?: boolean;
}

export interface GuitarVoice {
  pluckString(
    stringIndex: number,
    fret: number,
    time?: number,
    options?: { capo?: number; velocity?: number; openMidi?: readonly number[]; palmMute?: boolean },
  ): void;
  strumChord(frets: readonly FretValue[], time?: number, options?: StrumOptions): void;
  playMutedChuck(time?: number, velocity?: number): void;
  prewarmChords(
    fretsList: readonly (readonly FretValue[])[],
    capo?: number,
    options?: { palmMute?: boolean },
  ): void;
  setMasterGain(gain: number): void;
}

/**
 * Extended Karplus-Strong acoustic plucked-string synthesizer with shared dreadnought
 * body resonance EQ & compressor. Implements `GuitarVoice` so sampled audio packs
 * can be dropped in later without touching any caller.
 */
const MAX_BUFFER_CACHE_SIZE = 160;

export class KarplusStrongGuitarVoice implements GuitarVoice {
  private bufferCache = new Map<string, AudioBuffer>();
  private chuckBufferCache = new Map<number, AudioBuffer>();
  private masterGain: GainNode | null = null;
  private bodyInput: AudioNode | null = null;
  private currentGain = 0.85;

  private ensureGraph(ctx: AudioContext): AudioNode {
    if (this.bodyInput && this.masterGain && this.masterGain.context === ctx) {
      return this.bodyInput;
    }

    // Acoustic body resonance shaping
    const lowBody = ctx.createBiquadFilter();
    lowBody.type = 'peaking';
    lowBody.frequency.value = 115;
    lowBody.Q.value = 1.6;
    lowBody.gain.value = 3.2;

    const midWood = ctx.createBiquadFilter();
    midWood.type = 'peaking';
    midWood.frequency.value = 240;
    midWood.Q.value = 1.2;
    midWood.gain.value = 2.0;

    const highWarmth = ctx.createBiquadFilter();
    highWarmth.type = 'lowpass';
    highWarmth.frequency.value = 4600;
    highWarmth.Q.value = 0.6;

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.knee.value = 12;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.004;
    compressor.release.value = 0.14;

    const master = ctx.createGain();
    master.gain.value = this.currentGain;

    lowBody.connect(midWood);
    midWood.connect(highWarmth);
    highWarmth.connect(compressor);
    compressor.connect(master);
    master.connect(ctx.destination);

    this.bodyInput = lowBody;
    this.masterGain = master;
    return lowBody;
  }

  private getPluckBuffer(ctx: AudioContext, midi: number, palmMute: boolean): AudioBuffer {
    const key = `${ctx.sampleRate}:${midi}:${palmMute ? 'pm' : 'open'}`;
    const existing = this.bufferCache.get(key);
    if (existing) return existing;

    const sampleRate = ctx.sampleRate;
    const freq = midiToFrequency(midi);
    const durationSec = palmMute ? 0.32 : Math.min(2.6, Math.max(1.3, 180 / freq));
    const totalSamples = Math.floor(sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, totalSamples, sampleRate);
    const out = buffer.getChannelData(0);

    const period = Math.max(2, Math.round(sampleRate / freq));
    const ring = new Float32Array(period);

    // Seed with softly low-passed noise (warm acoustic pick pluck) + pick-position comb notch
    let prevNoise = 0;
    const pickPos = Math.max(1, Math.floor(period * 0.18));
    for (let i = 0; i < period; i++) {
      const white = Math.random() * 2 - 1;
      prevNoise = 0.55 * white + 0.45 * prevNoise;
      ring[i] = prevNoise;
    }
    // Apply pick-position comb filter for natural acoustic timbre
    for (let i = period - 1; i >= pickPos; i--) {
      ring[i] -= 0.42 * ring[i - pickPos];
    }

    // Damping tuned by register so bass rings warmly without mud and treble stays sweet
    const decay = palmMute ? 0.942 : Math.min(0.9968, 0.9925 + (1 - Math.min(1, freq / 500)) * 0.0038);
    const blend = palmMute ? 0.65 : 0.48;

    let ptr = 0;
    for (let i = 0; i < totalSamples; i++) {
      const curr = ring[ptr];
      const next = ring[(ptr + 1) % period];
      out[i] = curr;
      ring[ptr] = decay * (blend * curr + (1 - blend) * next);
      ptr = (ptr + 1) % period;
    }

    // Subtle 2ms attack & tail fade-out to avoid clicks
    const attackSamples = Math.min(Math.floor(sampleRate * 0.002), totalSamples);
    for (let i = 0; i < attackSamples; i++) {
      out[i] *= i / attackSamples;
    }
    const releaseSamples = Math.min(Math.floor(sampleRate * 0.04), totalSamples);
    for (let i = 0; i < releaseSamples; i++) {
      const idx = totalSamples - 1 - i;
      out[idx] *= i / releaseSamples;
    }

    // Bound cache size
    if (this.bufferCache.size >= MAX_BUFFER_CACHE_SIZE) {
      const firstKey = this.bufferCache.keys().next().value;
      if (firstKey) this.bufferCache.delete(firstKey);
    }
    this.bufferCache.set(key, buffer);
    return buffer;
  }

  prewarmChords(
    fretsList: readonly (readonly FretValue[])[],
    capo = 0,
    options?: { palmMute?: boolean },
  ): void {
    const ctx = getAudioContext();
    const palmMute = options?.palmMute ?? false;
    const seen = new Set<number>();
    for (const frets of fretsList) {
      for (let s = 0; s < 6; s++) {
        const f = frets[s];
        if (typeof f !== 'number') continue;
        const midi = getStringFretMidi(s, f, capo, STANDARD_OPEN_MIDI);
        if (!seen.has(midi)) {
          seen.add(midi);
          this.getPluckBuffer(ctx, midi, palmMute);
        }
      }
    }
  }

  setMasterGain(gain: number): void {
    this.currentGain = Math.max(0, Math.min(1, gain));
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.currentGain, this.masterGain.context.currentTime, 0.015);
    }
  }

  pluckString(
    stringIndex: number,
    fret: number,
    time?: number,
    options?: { capo?: number; velocity?: number; openMidi?: readonly number[]; palmMute?: boolean },
  ): void {
    const ctx = getAudioContext();
    if (ctx.state !== 'running') {
      void ensureAudioReady().catch(() => {});
    }
    const dest = this.ensureGraph(ctx);
    const when = time ?? ctx.currentTime;
    const capo = options?.capo ?? 0;
    const rawVel = options?.velocity ?? 0.78;
    const velocity = Number.isFinite(rawVel) ? Math.max(0.01, Math.min(1, rawVel)) : 0.78;
    const openMidi = options?.openMidi ?? STANDARD_OPEN_MIDI;
    const palmMute = options?.palmMute ?? false;

    const midi = getStringFretMidi(stringIndex, fret, capo, openMidi);
    const buffer = this.getPluckBuffer(ctx, midi, palmMute);

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const noteGain = ctx.createGain();
    // Slight level balancing so high strings don't pierce over warm bass strings
    const stringBalance = 0.24 + (5 - stringIndex) * 0.018;
    noteGain.gain.setValueAtTime(velocity * stringBalance, when);

    src.connect(noteGain);
    noteGain.connect(dest);
    src.onended = () => {
      src.disconnect();
      noteGain.disconnect();
    };
    src.start(when);
  }

  strumChord(frets: readonly FretValue[], time?: number, options?: StrumOptions): void {
    const ctx = getAudioContext();
    if (ctx.state !== 'running') {
      void ensureAudioReady().catch(() => {});
    }
    const when = time ?? ctx.currentTime;
    const direction = options?.direction ?? 'down';
    const rawVel = options?.velocity ?? 0.8;
    const velocity = Number.isFinite(rawVel) ? Math.max(0.01, Math.min(1, rawVel)) : 0.8;
    const staggerSec = (options?.staggerMs ?? (direction === 'down' ? 22 : 16)) / 1000;

    const playable: { stringIndex: number; fret: number }[] = [];
    for (let s = 0; s < 6; s++) {
      const f = frets[s];
      if (typeof f === 'number') {
        playable.push({ stringIndex: s, fret: f });
      }
    }
    if (direction === 'up') {
      playable.reverse();
    }

    playable.forEach((entry, i) => {
      // Natural acoustic strumming: up-strums emphasize top 4 strings slightly softer
      const upAttenuation = direction === 'up' && i >= 4 ? 0.45 : 1;
      this.pluckString(entry.stringIndex, entry.fret, when + i * staggerSec, {
        capo: options?.capo,
        velocity: velocity * upAttenuation,
        openMidi: options?.openMidi,
        palmMute: options?.palmMute,
      });
    });
  }

  private getChuckBuffer(ctx: AudioContext): AudioBuffer {
    const existing = this.chuckBufferCache.get(ctx.sampleRate);
    if (existing) return existing;
    const length = Math.floor(ctx.sampleRate * 0.055);
    const buf = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < length; i++) {
      const env = Math.pow(1 - i / length, 2.4);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    this.chuckBufferCache.set(ctx.sampleRate, buf);
    return buf;
  }

  playMutedChuck(time?: number, velocity = 0.55): void {
    const ctx = getAudioContext();
    if (ctx.state !== 'running') {
      void ensureAudioReady().catch(() => {});
    }
    const dest = this.ensureGraph(ctx);
    const when = time ?? ctx.currentTime;
    const safeVel = Number.isFinite(velocity) ? Math.max(0.01, Math.min(1, velocity)) : 0.55;

    const src = ctx.createBufferSource();
    src.buffer = this.getChuckBuffer(ctx);

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.value = 1150;
    bandpass.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(safeVel * 0.45, when);

    src.connect(bandpass);
    bandpass.connect(gain);
    gain.connect(dest);
    src.onended = () => {
      src.disconnect();
      bandpass.disconnect();
      gain.disconnect();
    };
    src.start(when);
  }
}

export const guitarVoice: GuitarVoice = new KarplusStrongGuitarVoice();
