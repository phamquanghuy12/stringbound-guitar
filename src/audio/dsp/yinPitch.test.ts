import { describe, expect, it } from 'vitest';
import { centsBetween } from '../../domain/musicTheory';
import {
  computeInputMeterLevel,
  detectPitchYIN,
  MedianPitchSmoother,
  sensitivityToMinRms,
} from './yinPitch';

function generateGuitarLikeSignal(freqHz: number, sampleRate: number, length = 4096): Float32Array {
  const buf = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    const t = i / sampleRate;
    // Fundamental + realistic guitar 2nd & 3rd harmonics
    buf[i] =
      0.55 * Math.sin(2 * Math.PI * freqHz * t) +
      0.28 * Math.sin(2 * Math.PI * freqHz * 2 * t) +
      0.12 * Math.sin(2 * Math.PI * freqHz * 3 * t);
  }
  return buf;
}

describe('yinPitch', () => {
  const sampleRate = 44100;

  it.each([
    ['E2 (String 6)', 82.41],
    ['A2 (String 5)', 110.0],
    ['D3 (String 4)', 146.83],
    ['G3 (String 3)', 196.0],
    ['B3 (String 2)', 246.94],
    ['E4 (String 1)', 329.63],
  ])('detects %s within ±3 cents on harmonic waveform', (_label, targetHz) => {
    const signal = generateGuitarLikeSignal(targetHz, sampleRate);
    const result = detectPitchYIN(signal, sampleRate);
    expect(result).not.toBeNull();
    const errCents = Math.abs(centsBetween(result!.frequency, targetHz));
    expect(errCents).toBeLessThan(3);
    expect(result!.confidence).toBeGreaterThan(0.85);
  });

  it('rejects silence / room floor below RMS noise gate', () => {
    const quiet = new Float32Array(4096).fill(0.001);
    expect(detectPitchYIN(quiet, sampleRate)).toBeNull();
  });

  it('smooths isolated outlier frames with MedianPitchSmoother', () => {
    const smoother = new MedianPitchSmoother(3);
    expect(smoother.push(110.0)).toBe(110.0);
    expect(smoother.push(220.0)).toBe(220.0); // only 2 values
    expect(smoother.push(110.2)).toBe(110.2); // median of [110, 110.2, 220] = 110.2
    expect(smoother.push(null)).toBeNull();
  });

  it('maps RMS values to bounded 0..1 logarithmic input meter levels', () => {
    expect(computeInputMeterLevel(0)).toBe(0);
    expect(computeInputMeterLevel(0.001)).toBeLessThan(0.15);
    const moderate = computeInputMeterLevel(0.05);
    const loud = computeInputMeterLevel(0.25);
    expect(moderate).toBeGreaterThan(0.35);
    expect(loud).toBeGreaterThan(moderate);
    expect(computeInputMeterLevel(2.0)).toBe(1);
  });

  it('returns ordered RMS noise-gate thresholds for high/medium/low mic sensitivity', () => {
    const high = sensitivityToMinRms('high');
    const med = sensitivityToMinRms('medium');
    const low = sensitivityToMinRms('low');
    expect(high).toBeLessThan(med);
    expect(med).toBeLessThan(low);
    expect(high).toBeGreaterThan(0);
  });

  it('handles NaN samples, invalid sampleRate/frequency bounds, and NaN smoother pushes safely', () => {
    const nanBuf = new Float32Array(4096);
    nanBuf[10] = Number.NaN;
    expect(detectPitchYIN(nanBuf, sampleRate)).toBeNull();

    const valid = generateGuitarLikeSignal(110.0, sampleRate);
    expect(detectPitchYIN(valid, 0)).toBeNull();
    expect(detectPitchYIN(valid, Number.NaN)).toBeNull();
    expect(detectPitchYIN(valid, sampleRate, { minFrequency: 0 })).toBeNull();

    const smoother = new MedianPitchSmoother(3);
    expect(smoother.push(110)).toBe(110);
    expect(smoother.push(Number.NaN)).toBeNull();
  });
});
