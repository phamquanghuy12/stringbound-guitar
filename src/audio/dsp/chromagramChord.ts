import type { ChordDefinition } from '../../domain/types';

/**
 * Pure-TS FFT Chromagram (12-bin Pitch Class Profile) polyphonic chord matcher.
 * Designed for Beta Chord Check & One-Minute Changes with manual fallback.
 */

export interface ChordTemplate {
  chordId: string;
  vector: Float32Array; // length 12, L2-normalized
}

export interface ChordMatchResult {
  chordId: string;
  confidence: number; // cosine similarity 0..1
  margin: number; // gap over runner-up candidate
  chroma: Float32Array;
}

/** Converts dB frequency data from AnalyserNode.getFloatFrequencyData into linear magnitudes */
export function dbSpectrumToLinear(dbSpectrum: Float32Array, out?: Float32Array): Float32Array {
  const linear = out && out.length >= dbSpectrum.length ? out : new Float32Array(dbSpectrum.length);
  for (let i = 0; i < dbSpectrum.length; i++) {
    const db = dbSpectrum[i];
    if (!Number.isFinite(db) || db <= -110) {
      linear[i] = 0;
    } else {
      linear[i] = Math.pow(10, db / 20);
    }
  }
  return linear;
}

interface CachedChromaProjection {
  startBin: number;
  endBin: number;
  binPc: Uint8Array;
  binWeight: Float32Array;
}

const projectionCache = new Map<string, CachedChromaProjection>();

function getChromaProjection(
  sampleRate: number,
  fftSize: number,
  minHz: number,
  maxHz: number,
  maxBinLimit: number,
): CachedChromaProjection | null {
  if (
    !Number.isFinite(sampleRate) ||
    !Number.isFinite(fftSize) ||
    sampleRate <= 0 ||
    fftSize <= 0 ||
    !Number.isFinite(minHz) ||
    !Number.isFinite(maxHz) ||
    minHz <= 0 ||
    maxHz <= minHz
  ) {
    return null;
  }

  const binHz = sampleRate / fftSize;
  const startBin = Math.max(1, Math.floor(minHz / binHz));
  const endBin = Math.min(maxBinLimit, Math.ceil(maxHz / binHz));
  if (endBin < startBin) return null;

  const key = `${sampleRate}:${fftSize}:${startBin}:${endBin}`;
  const cached = projectionCache.get(key);
  if (cached) return cached;

  const count = endBin - startBin + 1;
  const binPc = new Uint8Array(count);
  const binWeight = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const bin = startBin + i;
    const freq = bin * binHz;
    const exactMidi = 69 + 12 * Math.log2(freq / 440);
    const nearestMidi = Math.round(exactMidi);
    const distSemitones = Math.abs(exactMidi - nearestMidi);
    // Gaussian bin weight focuses energy on in-tune semitones and rejects in-between noise
    binWeight[i] = Math.exp(-0.5 * Math.pow(distSemitones / 0.25, 2));
    binPc[i] = ((nearestMidi % 12) + 12) % 12;
  }

  if (projectionCache.size >= 16) {
    const firstKey = projectionCache.keys().next().value;
    if (firstKey) projectionCache.delete(firstKey);
  }
  const entry = { startBin, endBin, binPc, binWeight };
  projectionCache.set(key, entry);
  return entry;
}

function finalizeChromaVector(chroma: Float32Array, totalEnergy: number, minEnergy: number): Float32Array | null {
  if (!Number.isFinite(totalEnergy) || totalEnergy < minEnergy * minEnergy) return null;

  let norm = 0;
  for (let i = 0; i < 12; i++) norm += chroma[i] * chroma[i];
  norm = Math.sqrt(norm);
  if (!Number.isFinite(norm) || norm <= 1e-12) return null;

  for (let i = 0; i < 12; i++) chroma[i] /= norm;
  return chroma;
}

/**
 * Projects linear FFT magnitude spectrum (guitar harmonic band 75 Hz - 1600 Hz)
 * onto 12 pitch classes (0=C .. 11=B), returning an L2-normalized vector or null if too quiet.
 */
export function computeChromagram(
  linearMagnitudes: Float32Array,
  sampleRate: number,
  fftSize: number,
  options?: { minHz?: number; maxHz?: number; minEnergy?: number },
): Float32Array | null {
  if (linearMagnitudes.length < 2) return null;
  const minHz = options?.minHz ?? 75;
  const maxHz = options?.maxHz ?? 1600;
  const minEnergy = options?.minEnergy ?? 0.005;

  const proj = getChromaProjection(sampleRate, fftSize, minHz, maxHz, linearMagnitudes.length - 1);
  if (!proj) return null;

  const chroma = new Float32Array(12);
  let totalEnergy = 0;

  for (let bin = proj.startBin, idx = 0; bin <= proj.endBin; bin++, idx++) {
    const mag = linearMagnitudes[bin];
    if (!Number.isFinite(mag) || mag <= 0) continue;
    const energy = mag * mag * proj.binWeight[idx];
    chroma[proj.binPc[idx]] += energy;
    totalEnergy += energy;
  }

  return finalizeChromaVector(chroma, totalEnergy, minEnergy);
}

/**
 * Zero-allocation direct dB-spectrum chord matcher: only converts FFT bins inside
 * the guitar harmonic band (75–1600 Hz), skipping ~93% of unused upper bins.
 */
export function matchChordFromDbSpectrum(
  dbSpectrum: Float32Array,
  sampleRate: number,
  fftSize: number,
  candidates: readonly ChordTemplate[],
  options?: { minConfidence?: number; minMargin?: number; minEnergy?: number; minHz?: number; maxHz?: number },
): ChordMatchResult | null {
  if (candidates.length === 0 || dbSpectrum.length < 2) return null;
  const minHz = options?.minHz ?? 75;
  const maxHz = options?.maxHz ?? 1600;
  const minEnergy = options?.minEnergy ?? 0.005;

  const proj = getChromaProjection(sampleRate, fftSize, minHz, maxHz, dbSpectrum.length - 1);
  if (!proj) return null;

  const chroma = new Float32Array(12);
  let totalEnergy = 0;

  for (let bin = proj.startBin, idx = 0; bin <= proj.endBin; bin++, idx++) {
    const db = dbSpectrum[bin];
    if (!Number.isFinite(db) || db <= -110) continue;
    const mag = Math.pow(10, db / 20);
    const energy = mag * mag * proj.binWeight[idx];
    chroma[proj.binPc[idx]] += energy;
    totalEnergy += energy;
  }

  const normalized = finalizeChromaVector(chroma, totalEnergy, minEnergy);
  if (!normalized) return null;
  return scoreChromaAgainstCandidates(normalized, candidates, options);
}

/**
 * Builds an L2-normalized harmonic-weighted pitch-class template for a chord,
 * transposed up by `capo` semitones so Capo play-along matches the played chord shape.
 */
export function buildChordTemplate(chord: ChordDefinition, capo = 0): ChordTemplate {
  const vec = new Float32Array(12);
  const shift = ((Math.round(capo) % 12) + 12) % 12;
  const shiftedRoot = ((chord.rootPitchClass + shift) % 12 + 12) % 12;
  for (const pc of chord.pitchClasses) {
    const normalizedPc = ((pc + shift) % 12 + 12) % 12;
    const isRoot = normalizedPc === shiftedRoot;
    const isFifth = normalizedPc === (shiftedRoot + 7) % 12;
    vec[normalizedPc] += isRoot ? 1.0 : isFifth ? 0.85 : 0.8;
    // Slight 3rd harmonic (+7 semitones) bleed typical on acoustic steel/nylon strings
    vec[(normalizedPc + 7) % 12] += 0.14;
  }

  let norm = 0;
  for (let i = 0; i < 12; i++) norm += vec[i] * vec[i];
  norm = Math.sqrt(norm) || 1;
  for (let i = 0; i < 12; i++) vec[i] /= norm;

  return { chordId: chord.id, vector: vec };
}

export function cosineSimilarity12(a: Float32Array, b: Float32Array): number {
  let dot = 0;
  for (let i = 0; i < 12; i++) {
    dot += a[i] * b[i];
  }
  return dot;
}

function scoreChromaAgainstCandidates(
  chroma: Float32Array,
  candidates: readonly ChordTemplate[],
  options?: { minConfidence?: number; minMargin?: number },
): ChordMatchResult | null {
  const minConfidence = options?.minConfidence ?? 0.74;
  const minMargin = options?.minMargin ?? 0.04;

  let bestId = '';
  let bestScore = -1;
  let secondScore = -1;

  for (const cand of candidates) {
    const score = cosineSimilarity12(chroma, cand.vector);
    if (score > bestScore) {
      secondScore = bestScore;
      bestScore = score;
      bestId = cand.chordId;
    } else if (score > secondScore) {
      secondScore = score;
    }
  }

  const margin = candidates.length > 1 ? bestScore - secondScore : bestScore;
  if (bestScore < minConfidence || (candidates.length > 1 && margin < minMargin)) {
    return null;
  }

  return {
    chordId: bestId,
    confidence: bestScore,
    margin,
    chroma,
  };
}

export function matchChordChromagram(
  linearMagnitudes: Float32Array,
  sampleRate: number,
  fftSize: number,
  candidates: readonly ChordTemplate[],
  options?: { minConfidence?: number; minMargin?: number; minEnergy?: number },
): ChordMatchResult | null {
  if (candidates.length === 0) return null;
  const chroma = computeChromagram(linearMagnitudes, sampleRate, fftSize, {
    minEnergy: options?.minEnergy,
  });
  if (!chroma) return null;
  return scoreChromaAgainstCandidates(chroma, candidates, options);
}

/**
 * Requires N consecutive frames of the same chord before emitting a confirmed detection.
 */
export class StableChordDetector {
  private lastChordId: string | null = null;
  private streak = 0;
  private readonly requiredFrames: number;

  constructor(requiredFrames = 4) {
    this.requiredFrames = Math.max(1, requiredFrames);
  }

  update(match: ChordMatchResult | null): ChordMatchResult | null {
    if (!match) {
      this.lastChordId = null;
      this.streak = 0;
      return null;
    }
    if (match.chordId === this.lastChordId) {
      this.streak += 1;
    } else {
      this.lastChordId = match.chordId;
      this.streak = 1;
    }
    return this.streak >= this.requiredFrames ? match : null;
  }

  reset(): void {
    this.lastChordId = null;
    this.streak = 0;
  }
}
