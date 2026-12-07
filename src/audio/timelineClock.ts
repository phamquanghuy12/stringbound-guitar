/**
 * Smooth, drift-locked audio-to-VSync timeline utilities for 60Hz/120Hz Canvas rendering.
 *
 * Solves two root causes of Play-Along Highway jitter:
 * 1. Step-boundary backward/forward jumps on non-uniform subdivisions (e.g. Blues Shuffle 0.66 swing).
 * 2. Coarse AudioContext.currentTime hardware buffer quanta (11–23ms on macOS CoreAudio/Bluetooth)
 *    aliasing against 60Hz (16.67ms) or 120Hz ProMotion (8.33ms) requestAnimationFrame frames.
 */

export interface BarAnchor {
  /** -1 for count-in bar, 0..totalBars-1 for song measure */
  barIndex: number;
  /** Authoritative AudioContext.currentTime when this bar begins */
  startAudioTime: number;
  /** Authoritative AudioContext.currentTime when this bar ends */
  endAudioTime: number;
  /** Exact AudioContext.currentTime of each scheduled step inside this bar */
  stepStartTimes: number[];
}

export interface ContinuousBarPosition {
  barIndex: number;
  barProgress: number; // 0..1 continuous inside bar
  barFloat: number; // barIndex + barProgress
  stepIndex: number;
}

/**
 * Low-pass phase-locked clock bridging sub-millisecond `performance.now()` VSync timestamps
 * to the authoritative (but quantized) `AudioContext.currentTime`.
 */
export class SmoothAudioClock {
  private smoothedOffset: number | null = null;
  private lastRawAudioTime: number | null = null;
  private lastOutputTime = -Infinity;

  reset(): void {
    this.smoothedOffset = null;
    this.lastRawAudioTime = null;
    this.lastOutputTime = -Infinity;
  }

  now(rawAudioTime: number, perfSeconds: number): number {
    if (!Number.isFinite(rawAudioTime) || !Number.isFinite(perfSeconds)) {
      return Number.isFinite(this.lastOutputTime) ? this.lastOutputTime : 0;
    }

    if (this.smoothedOffset === null || this.lastRawAudioTime === null) {
      this.smoothedOffset = rawAudioTime - perfSeconds;
      this.lastRawAudioTime = rawAudioTime;
      this.lastOutputTime = rawAudioTime;
      return rawAudioTime;
    }

    // Update phase lock ONLY when AudioContext.currentTime actually advances to a new quantum
    if (rawAudioTime !== this.lastRawAudioTime) {
      const measuredOffset = rawAudioTime - perfSeconds;
      const err = measuredOffset - this.smoothedOffset;
      if (Math.abs(err) > 0.08) {
        // Large discontinuity (tab resume / AudioContext suspend->resume): snap immediately
        this.smoothedOffset = measuredOffset;
        this.lastOutputTime = rawAudioTime;
      } else {
        // Gentle PLL convergence eliminates quantum jitter while preventing any long-term drift
        this.smoothedOffset += err * 0.08;
      }
      this.lastRawAudioTime = rawAudioTime;
    }

    const candidate = perfSeconds + this.smoothedOffset;
    // Cap forward extrapolation past last observed audio quantum so audio stalls/suspensions freeze smoothly
    const maxAllowed = rawAudioTime + 0.06;
    const bounded = Math.min(candidate, maxAllowed);
    const monotonic = Math.max(this.lastOutputTime, bounded);
    this.lastOutputTime = monotonic;
    return monotonic;
  }
}

/**
 * Computes strictly monotonic, constant-velocity continuous bar position from bar-level anchors.
 */
export function computeContinuousBarPosition(
  anchors: readonly BarAnchor[],
  smoothAudioTime: number,
): ContinuousBarPosition {
  if (anchors.length === 0) {
    return { barIndex: 0, barProgress: 0, barFloat: 0, stepIndex: 0 };
  }

  // Pick the latest bar whose startAudioTime <= smoothAudioTime (or first anchor before start)
  let active = anchors[0];
  for (let i = anchors.length - 1; i >= 0; i--) {
    if (anchors[i].startAudioTime <= smoothAudioTime) {
      active = anchors[i];
      break;
    }
  }

  const dur = Math.max(0.05, active.endAudioTime - active.startAudioTime);
  const rawProgress = (smoothAudioTime - active.startAudioTime) / dur;
  const barProgress = Math.max(0, Math.min(1, rawProgress));
  const barFloat = active.barIndex + barProgress;

  // Find active subdivision step purely for arrow highlight (does NOT affect barFloat velocity!)
  let stepIndex = 0;
  for (let s = active.stepStartTimes.length - 1; s >= 0; s--) {
    if (active.stepStartTimes[s] <= smoothAudioTime) {
      stepIndex = s;
      break;
    }
  }

  return {
    barIndex: active.barIndex,
    barProgress,
    barFloat,
    stepIndex,
  };
}
