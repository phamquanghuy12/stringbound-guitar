import type { MicSensitivity } from '../../domain/types';

export type { MicSensitivity };

/**
 * Pure-TypeScript YIN monophonic pitch detector tuned for guitar fundamentals (65 Hz - 1100 Hz).
 * Zero DOM dependencies so it can be thoroughly unit-tested on synthetic guitar waveforms.
 */

export interface YinOptions {
  minFrequency?: number; // default 65 Hz (just below C2/D2 Drop-D)
  maxFrequency?: number; // default 1100 Hz (above high E fret 20)
  threshold?: number; // default 0.15
  minRms?: number; // default 0.012 noise gate
}

export interface PitchDetectionResult {
  frequency: number;
  confidence: number; // 0..1 (1 - cmnd)
  rms: number;
}

export function sensitivityToMinRms(sensitivity: MicSensitivity): number {
  switch (sensitivity) {
    case 'high':
      return 0.006;
    case 'low':
      return 0.024;
    case 'medium':
    default:
      return 0.012;
  }
}

/**
 * Maps linear RMS (0..1+) onto a visually responsive 0..1 logarithmic input meter (-54dB .. -6dB).
 */
export function computeInputMeterLevel(rms: number): number {
  if (!Number.isFinite(rms) || rms <= 0.0005) return 0;
  const db = 20 * Math.log10(rms);
  const normalized = (db + 54) / 48;
  return Math.max(0, Math.min(1, normalized));
}

export function computeRms(samples: Float32Array): number {
  if (samples.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < samples.length; i++) {
    const v = samples[i];
    if (!Number.isFinite(v)) return 0;
    sum += v * v;
  }
  return Math.sqrt(sum / samples.length);
}

let scratchCmnd = new Float32Array(2049);

function getScratchCmnd(size: number): Float32Array {
  if (scratchCmnd.length < size) {
    scratchCmnd = new Float32Array(size);
  }
  return scratchCmnd;
}

export function detectPitchYIN(
  samples: Float32Array,
  sampleRate: number,
  options?: YinOptions,
): PitchDetectionResult | null {
  const minFrequency = options?.minFrequency ?? 65;
  const maxFrequency = options?.maxFrequency ?? 1100;
  const threshold = options?.threshold ?? 0.15;
  const minRms = options?.minRms ?? 0.012;

  if (
    !Number.isFinite(sampleRate) ||
    sampleRate <= 0 ||
    !Number.isFinite(minFrequency) ||
    !Number.isFinite(maxFrequency) ||
    minFrequency <= 0 ||
    maxFrequency <= minFrequency ||
    !Number.isFinite(threshold) ||
    !Number.isFinite(minRms) ||
    samples.length < 4
  ) {
    return null;
  }

  // Use at most 4096 samples for low-latency processing while preserving low-E2 resolution (535 samples/period at 44.1kHz)
  const frameLen = Math.min(samples.length, 4096);
  const start = samples.length - frameLen;
  const slice = start > 0 ? samples.subarray(start) : samples;

  const rms = computeRms(slice);
  if (!Number.isFinite(rms) || rms < minRms) return null;

  const halfLen = Math.floor(frameLen / 2);
  const minTau = Math.max(2, Math.floor(sampleRate / maxFrequency));
  const maxTau = Math.min(halfLen - 1, Math.ceil(sampleRate / minFrequency));
  if (maxTau <= minTau) return null;

  // Step 1 & 2: Difference function + Cumulative Mean Normalized Difference (CMND)
  const cmnd = getScratchCmnd(maxTau + 1);
  cmnd[0] = 1;

  let runningSum = 0;
  for (let tau = 1; tau <= maxTau; tau++) {
    let sum = 0;
    for (let i = 0; i < halfLen; i++) {
      const delta = slice[i] - slice[i + tau];
      sum += delta * delta;
    }
    runningSum += sum;
    cmnd[tau] = runningSum > 0 ? (sum * tau) / runningSum : 1;
  }

  // Step 3: Absolute threshold — pick first local dip below threshold
  let bestTau = -1;
  for (let tau = minTau; tau <= maxTau; tau++) {
    if (cmnd[tau] < threshold) {
      while (tau + 1 <= maxTau && cmnd[tau + 1] < cmnd[tau]) {
        tau++;
      }
      bestTau = tau;
      break;
    }
  }

  // Fallback: global minimum if still reasonably periodic (< 0.28)
  if (bestTau === -1) {
    let minVal = Infinity;
    for (let tau = minTau; tau <= maxTau; tau++) {
      if (cmnd[tau] < minVal) {
        minVal = cmnd[tau];
        bestTau = tau;
      }
    }
    if (minVal > 0.28 || bestTau === -1) return null;
  }

  // Step 4: Parabolic interpolation around bestTau for sub-sample cent precision
  let refinedTau = bestTau;
  if (bestTau > minTau && bestTau < maxTau) {
    const s0 = cmnd[bestTau - 1];
    const s1 = cmnd[bestTau];
    const s2 = cmnd[bestTau + 1];
    const denom = 2 * (s0 - 2 * s1 + s2);
    if (denom > 1e-12) {
      const shift = Math.max(-0.5, Math.min(0.5, (s0 - s2) / denom));
      refinedTau = bestTau + shift;
    }
  }

  if (!Number.isFinite(refinedTau) || refinedTau <= 0) return null;
  const frequency = sampleRate / refinedTau;
  if (!Number.isFinite(frequency) || frequency < minFrequency || frequency > maxFrequency) return null;

  return {
    frequency,
    confidence: Math.max(0, Math.min(1, 1 - cmnd[bestTau])),
    rms,
  };
}

/** 3-frame median filter eliminating isolated pitch glitches on acoustic attack transients */
export class MedianPitchSmoother {
  private readonly history: number[] = [];
  private readonly windowSize: number;

  constructor(windowSize = 3) {
    this.windowSize = Number.isFinite(windowSize) ? Math.max(1, Math.floor(windowSize)) : 3;
  }

  push(hz: number | null): number | null {
    if (hz === null || !Number.isFinite(hz) || hz <= 0) {
      this.history.length = 0;
      return null;
    }
    this.history.push(hz);
    if (this.history.length > this.windowSize) {
      this.history.shift();
    }
    const sorted = [...this.history].sort((a, b) => a - b);
    return sorted[Math.floor(sorted.length / 2)];
  }

  reset(): void {
    this.history.length = 0;
  }
}
