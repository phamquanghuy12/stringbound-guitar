import { getAudioContext } from './audioContext';

let cachedNoiseBuffer: AudioBuffer | null = null;

function clampVolume(volume: number): number {
  if (!Number.isFinite(volume)) return 0;
  return Math.max(0, Math.min(1, volume));
}

function attachAudioCleanup(src: AudioScheduledSourceNode, ...nodes: AudioNode[]): void {
  src.onended = () => {
    src.disconnect();
    for (const node of nodes) {
      node.disconnect();
    }
  };
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (cachedNoiseBuffer && cachedNoiseBuffer.sampleRate === ctx.sampleRate) {
    return cachedNoiseBuffer;
  }
  const len = Math.floor(ctx.sampleRate * 0.25);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  cachedNoiseBuffer = buf;
  return buf;
}

export function playMetronomeClick(time: number, accent: boolean, volume = 0.6): void {
  const safeVol = clampVolume(volume);
  if (!Number.isFinite(time) || safeVol <= 0.001) return;
  const ctx = getAudioContext();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(accent ? 1320 : 880, time);
  osc.frequency.exponentialRampToValueAtTime(accent ? 760 : 520, time + 0.035);

  const peak = safeVol * (accent ? 0.45 : 0.28);
  gain.gain.setValueAtTime(0.001, time);
  gain.gain.linearRampToValueAtTime(peak, time + 0.002);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.045);

  osc.connect(gain);
  gain.connect(ctx.destination);
  attachAudioCleanup(osc, gain);
  osc.start(time);
  osc.stop(time + 0.05);
}

export function playKick(time: number, volume = 0.7): void {
  const safeVol = clampVolume(volume);
  if (!Number.isFinite(time) || safeVol <= 0.001) return;
  const ctx = getAudioContext();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(125, time);
  osc.frequency.exponentialRampToValueAtTime(44, time + 0.11);

  gain.gain.setValueAtTime(0.001, time);
  gain.gain.linearRampToValueAtTime(safeVol * 0.55, time + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.18);

  osc.connect(gain);
  gain.connect(ctx.destination);
  attachAudioCleanup(osc, gain);
  osc.start(time);
  osc.stop(time + 0.19);
}

export function playSnareBrush(time: number, volume = 0.55): void {
  const safeVol = clampVolume(volume);
  if (!Number.isFinite(time) || safeVol <= 0.001) return;
  const ctx = getAudioContext();

  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 1850;
  filter.Q.value = 0.9;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, time);
  gain.gain.linearRampToValueAtTime(safeVol * 0.26, time + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.11);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  attachAudioCleanup(noise, filter, gain);
  noise.start(time);
  noise.stop(time + 0.12);
}

export function playHiHat(time: number, volume = 0.35): void {
  const safeVol = clampVolume(volume);
  if (!Number.isFinite(time) || safeVol <= 0.001) return;
  const ctx = getAudioContext();

  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);

  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 6200;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, time);
  gain.gain.linearRampToValueAtTime(safeVol * 0.14, time + 0.002);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.045);

  noise.connect(hp);
  hp.connect(gain);
  gain.connect(ctx.destination);
  attachAudioCleanup(noise, hp, gain);
  noise.start(time);
  noise.stop(time + 0.05);
}

export function playBassPulse(frequency: number, time: number, durationSec: number, volume = 0.5): void {
  const safeVol = clampVolume(volume);
  if (!Number.isFinite(time) || !Number.isFinite(frequency) || safeVol <= 0.001 || frequency <= 0) return;
  const ctx = getAudioContext();
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(frequency, time);

  filter.type = 'lowpass';
  filter.frequency.value = 380;

  const safeDur = Number.isFinite(durationSec) ? durationSec : 0.4;
  const dur = Math.max(0.12, Math.min(safeDur, 1.2));
  gain.gain.setValueAtTime(0.001, time);
  gain.gain.linearRampToValueAtTime(safeVol * 0.28, time + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  attachAudioCleanup(osc, filter, gain);
  osc.start(time);
  osc.stop(time + dur + 0.02);
}

/** Gentle two-note warm bell chime used when a Routine Runner step finishes */
export function playRoutineChime(): void {
  const ctx = getAudioContext();
  const now = ctx.currentTime;
  const freqs = [523.25, 659.25]; // C5 -> E5
  freqs.forEach((f, idx) => {
    const t = now + idx * 0.16;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f, t);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.18, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
    osc.connect(gain);
    gain.connect(ctx.destination);
    attachAudioCleanup(osc, gain);
    osc.start(t);
    osc.stop(t + 0.68);
  });
}
