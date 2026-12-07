import { type RefObject, useEffect, useMemo, useRef } from 'react';
import type { BarGradeSnapshot } from '../../audio/dsp/realtimeChordScorer';
import {
  computeNormalizedStepOffsets,
  type LoopBounds,
} from '../../audio/lookaheadScheduler';
import type { VisualTimelineSource } from '../../audio/youtubeTimeline';
import { getStrummingPatternById } from '../../data/strummingPatterns';
import { transposeChordSymbol } from '../../domain/musicTheory';
import type { FlattenedMeasure, StrummingPattern } from '../../domain/types';

function findFirstBarIndexAtUnit(cumUnits: number[], minUnit: number): number {
  let lo = 0;
  let hi = Math.max(0, cumUnits.length - 2);
  let ans = 0;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (cumUnits[mid + 1] >= minUnit) {
      ans = mid;
      hi = mid - 1;
    } else {
      lo = mid + 1;
    }
  }
  return ans;
}

const DASH_BEAT: number[] = [3, 4];
const DASH_EMPTY: number[] = [];

interface ChordHighwayCanvasProps {
  engine: VisualTimelineSource;
  measures: FlattenedMeasure[];
  pattern: StrummingPattern;
  capo: number;
  loop: LoopBounds | null;
  theme: 'light' | 'dark';
  isPlaying?: boolean;
  activeBarIndex?: number;
  syncKey?: string;
  barGradesRef?: RefObject<Map<number, BarGradeSnapshot>>;
  onActiveBarChange?: (barIndex: number, isCountIn: boolean, countInBeat: number) => void;
}

/**
 * Locked 60fps HTML5 Canvas Play-Along Chord Highway.
 * Polls `engine.getVisualSnapshot()` directly on requestAnimationFrame while playing,
 * and paints static frames on demand when paused/resized so idle CPU stays near 0%.
 */
export function ChordHighwayCanvas({
  engine,
  measures,
  pattern,
  capo,
  loop,
  theme,
  isPlaying,
  activeBarIndex,
  syncKey,
  barGradesRef,
  onActiveBarChange,
}: ChordHighwayCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sizeRef = useRef<{ width: number; height: number; dpr: number }>({
    width: 640,
    height: 224,
    dpr: 1,
  });
  const lastReportedRef = useRef<{ bar: number; countIn: boolean; beat: number }>({
    bar: -1,
    countIn: false,
    beat: 1,
  });
  const drawFrameRef = useRef<((rafTimestampMs?: number) => void) | null>(null);
  const onActiveBarChangeRef = useRef(onActiveBarChange);
  onActiveBarChangeRef.current = onActiveBarChange;

  useEffect(() => {
    lastReportedRef.current = { bar: -1, countIn: false, beat: 1 };
  }, [engine, measures]);

  // Precompute per-measure patterns, proportional widths, and normalized step offsets (respects mixed meters & shuffle swing!)
  const { measureGeometry, stepOffsetsByPattern } = useMemo(() => {
    const baseBeats = Math.max(1, pattern.beatsPerBar);
    const offsetsMap = new Map<string, number[]>();
    offsetsMap.set(pattern.id, computeNormalizedStepOffsets(pattern));

    const barPatterns: StrummingPattern[] = new Array(measures.length);
    const widthUnits = new Array<number>(measures.length);
    const cumUnits = new Array<number>(measures.length + 1);
    cumUnits[0] = 0;

    for (let i = 0; i < measures.length; i++) {
      const m = measures[i];
      const barPattern =
        m.strummingPatternId && m.strummingPatternId !== pattern.id
          ? getStrummingPatternById(m.strummingPatternId)
          : pattern;
      barPatterns[i] = barPattern;
      if (!offsetsMap.has(barPattern.id)) {
        offsetsMap.set(barPattern.id, computeNormalizedStepOffsets(barPattern));
      }
      const wu = Math.max(0.25, barPattern.beatsPerBar / baseBeats);
      widthUnits[i] = wu;
      cumUnits[i + 1] = cumUnits[i] + wu;
    }

    return {
      measureGeometry: { barPatterns, widthUnits, cumUnits },
      stepOffsetsByPattern: offsetsMap,
    };
  }, [measures, pattern]);

  // Precompute transposed chord strings when capo > 0 so 60fps draw allocates nothing
  const transposedChordMap = useMemo(() => {
    const map = new Map<string, string>();
    if (capo <= 0) return map;
    for (const m of measures) {
      if (!map.has(m.chordId)) {
        map.set(m.chordId, `(${transposeChordSymbol(m.chordId, capo)})`);
      }
      if (m.secondChordId && !map.has(m.secondChordId)) {
        map.set(m.secondChordId, `(${transposeChordSymbol(m.secondChordId, capo)})`);
      }
    }
    return map;
  }, [measures, capo]);

  // Measure Canvas on resize + DPR changes (avoids per-frame DOM reflow & stays crisp across displays)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const updateSize = (w: number, h: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssW = Math.max(300, Math.round(w));
      const cssH = Math.max(180, Math.round(h));
      sizeRef.current = { width: cssW, height: cssH, dpr };
      const targetW = Math.floor(cssW * dpr);
      const targetH = Math.floor(cssH * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      drawFrameRef.current?.();
    };

    const rect = canvas.getBoundingClientRect();
    updateSize(rect.width, rect.height);

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      updateSize(entry.contentRect.width, entry.contentRect.height);
    });
    observer.observe(canvas);

    let mq: MediaQueryList | null = null;
    const bindDprListener = () => {
      mq = window.matchMedia?.(`(resolution: ${window.devicePixelRatio || 1}dppx)`) ?? null;
      mq?.addEventListener?.('change', handleDprChange, { once: true });
    };
    const handleDprChange = () => {
      const r = canvas.getBoundingClientRect();
      updateSize(r.width, r.height);
      bindDprListener();
    };
    bindDprListener();

    return () => {
      observer.disconnect();
      mq?.removeEventListener?.('change', handleDprChange);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;

    const palette =
      theme === 'dark'
        ? {
            bg: '#171411',
            barBg: '#221E1A',
            barActiveBg: '#3A2912',
            barLoopTint: 'rgba(124, 179, 244, 0.12)',
            border: '#383029',
            borderActive: '#F59E0B',
            playhead: '#F59E0B',
            chordText: '#F7F2EA',
            chordActiveText: '#FBBF24',
            secondaryText: '#B8ADA0',
            sectionBg: '#2E2822',
            arrowText: '#E7DDD0',
            arrowActive: '#F59E0B',
            gradePerfectBg: 'rgba(74, 222, 128, 0.14)',
            gradePerfectStroke: '#4ADE80',
            gradeGoodBg: 'rgba(251, 191, 36, 0.14)',
            gradeGoodStroke: '#FBBF24',
            gradeMissBg: 'rgba(248, 113, 113, 0.14)',
            gradeMissStroke: '#F87171',
          }
        : {
            bg: '#F4EDE3',
            barBg: '#FFFFFF',
            barActiveBg: '#FCEAD6',
            barLoopTint: 'rgba(30, 58, 95, 0.08)',
            border: '#DDD0BF',
            borderActive: '#A84A00',
            playhead: '#A84A00',
            chordText: '#1F1915',
            chordActiveText: '#8C3D00',
            secondaryText: '#574A40',
            sectionBg: '#EAE0D2',
            arrowText: '#493D34',
            arrowActive: '#A84A00',
            gradePerfectBg: 'rgba(21, 128, 61, 0.10)',
            gradePerfectStroke: '#15803D',
            gradeGoodBg: 'rgba(161, 98, 7, 0.10)',
            gradeGoodStroke: '#A16207',
            gradeMissBg: 'rgba(185, 28, 28, 0.10)',
            gradeMissStroke: '#B91C1C',
          };

    const draw = (rafTimestampMs: number) => {
      const { width: w, height: h, dpr } = sizeRef.current;
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Clear background
      ctx.fillStyle = palette.bg;
      ctx.fillRect(0, 0, w, h);

      const snap = engine.getVisualSnapshot(rafTimestampMs);

      // Notify React only when bar/countIn actually changes (<= 1-2 times per second)
      const prev = lastReportedRef.current;
      if (
        prev.bar !== snap.currentBarIndex ||
        prev.countIn !== snap.isCountIn ||
        (snap.isCountIn && prev.beat !== snap.countInBeat)
      ) {
        lastReportedRef.current = {
          bar: snap.currentBarIndex,
          countIn: snap.isCountIn,
          beat: snap.countInBeat,
        };
        onActiveBarChangeRef.current?.(snap.currentBarIndex, snap.isCountIn, snap.countInBeat);
      }

      const playheadX = Math.max(88, Math.min(w * 0.24, 210));
      const baseBarWidth = Math.max(195, Math.min(280, w * 0.32));
      const topY = 30;
      const boxH = h - 46;

      // Convert snap.barFloat into proportional width units so constant velocity holds across 4/4 <-> 2/4
      const { barPatterns, widthUnits, cumUnits } = measureGeometry;
      let playheadUnits = 0;
      if (measures.length > 0) {
        if (snap.barFloat < 0) {
          playheadUnits = snap.barFloat * (widthUnits[0] ?? 1);
        } else if (snap.barFloat >= measures.length) {
          playheadUnits = cumUnits[measures.length];
        } else {
          const idx = Math.floor(snap.barFloat);
          const frac = snap.barFloat - idx;
          playheadUnits = cumUnits[idx] + frac * widthUnits[idx];
        }
      }

      const minVisibleUnit = playheadUnits - playheadX / baseBarWidth - 0.5;
      const maxVisibleUnit = playheadUnits + (w - playheadX) / baseBarWidth + 1.0;
      const firstVisible =
        measures.length > 0 ? findFirstBarIndexAtUnit(cumUnits, minVisibleUnit) : 0;

      for (let i = firstVisible; i < measures.length; i++) {
        if (cumUnits[i] > maxVisibleUnit) break;
        const m = measures[i];
        const barPattern = barPatterns[i] ?? pattern;
        const barWidth = (widthUnits[i] ?? 1) * baseBarWidth;
        const stepPositions = stepOffsetsByPattern.get(barPattern.id) ?? [];
        const x = playheadX + (cumUnits[i] - playheadUnits) * baseBarWidth;
        const isCurrent = !snap.isCountIn && i === snap.currentBarIndex;
        const inLoop = loop !== null && i >= loop.startBar && i <= loop.endBar;

        // Section label tag above bar start
        if (m.isSectionStart) {
          ctx.fillStyle = palette.sectionBg;
          ctx.beginPath();
          ctx.roundRect(x, 6, 86, 20, 4);
          ctx.fill();
          ctx.fillStyle = palette.secondaryText;
          ctx.font = '600 11px "Plus Jakarta Sans Variable", system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(m.sectionLabel, x + 8, 16);
        }

        // Measure card
        const barGrade = barGradesRef?.current.get(i) ?? null;
        const overallGrade = barGrade?.overallGrade ?? 'pending';

        ctx.beginPath();
        ctx.roundRect(x + 3, topY, barWidth - 6, boxH, 10);
        ctx.fillStyle = isCurrent ? palette.barActiveBg : palette.barBg;
        ctx.fill();

        if (inLoop) {
          ctx.fillStyle = palette.barLoopTint;
          ctx.fill();
        }

        if (overallGrade !== 'pending') {
          ctx.fillStyle =
            overallGrade === 'perfect'
              ? palette.gradePerfectBg
              : overallGrade === 'good'
                ? palette.gradeGoodBg
                : palette.gradeMissBg;
          ctx.fill();
        }

        const gradedBorder =
          overallGrade === 'perfect'
            ? palette.gradePerfectStroke
            : overallGrade === 'good'
              ? palette.gradeGoodStroke
              : overallGrade === 'wrong' || overallGrade === 'miss'
                ? palette.gradeMissStroke
                : null;

        ctx.strokeStyle = isCurrent ? palette.borderActive : gradedBorder ?? palette.border;
        ctx.lineWidth = isCurrent ? 2.5 : gradedBorder ? 2 : 1.2;
        ctx.stroke();

        // Bar number top-right + live realtime grade pill
        ctx.fillStyle = palette.secondaryText;
        ctx.font = '600 11px "JetBrains Mono Variable", monospace';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'top';
        ctx.fillText(`#${i + 1}`, x + barWidth - 12, topY + 8);

        if (overallGrade !== 'pending' && gradedBorder) {
          const badgeText =
            overallGrade === 'perfect'
              ? '✓ Chuẩn'
              : overallGrade === 'good'
                ? '~ Đạt'
                : overallGrade === 'wrong'
                  ? '✗ Sai'
                  : '✗ Lỡ';
          ctx.fillStyle = gradedBorder;
          ctx.font = '700 11px "Plus Jakarta Sans Variable", system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(badgeText, x + 14, topY + 8);
        }

        // Per-half status mark on split bars (when secondChordId is present)
        if (m.secondChordId && barGrade?.secondSlot && barGrade.secondSlot.grade !== 'pending') {
          const sg = barGrade.secondSlot.grade;
          ctx.fillStyle =
            sg === 'perfect'
              ? palette.gradePerfectStroke
              : sg === 'good'
                ? palette.gradeGoodStroke
                : palette.gradeMissStroke;
          ctx.font = '700 11px "Plus Jakarta Sans Variable", system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(sg === 'perfect' ? '✓' : sg === 'good' ? '~' : '✗', x + barWidth * 0.5 + 10, topY + 8);
        }

        // Beat vertical ticks
        const beats = barPattern.beatsPerBar;
        for (let b = 1; b < beats; b++) {
          const bx = x + (b / beats) * barWidth;
          ctx.strokeStyle = palette.border;
          ctx.lineWidth = 1;
          ctx.setLineDash(DASH_BEAT);
          ctx.beginPath();
          ctx.moveTo(bx, topY + 10);
          ctx.lineTo(bx, topY + boxH - 10);
          ctx.stroke();
          ctx.setLineDash(DASH_EMPTY);
        }

        // Large high-contrast chord symbol(s) readable from 60-80cm
        const drawChordName = (cid: string, cx: number) => {
          ctx.fillStyle = isCurrent ? palette.chordActiveText : palette.chordText;
          ctx.font = '800 34px "Plus Jakarta Sans Variable", system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(cid, cx, topY + boxH * 0.4);
          const transposed = transposedChordMap.get(cid);
          if (transposed) {
            ctx.fillStyle = palette.secondaryText;
            ctx.font = '600 12px "JetBrains Mono Variable", monospace';
            ctx.fillText(transposed, cx, topY + boxH * 0.4 + 26);
          }
        };

        drawChordName(m.chordId, x + 16);
        if (m.secondChordId) {
          drawChordName(m.secondChordId, x + barWidth * 0.5 + 10);
        }

        // Strumming arrows placed at exact musical time offset inside bar (matches swing/shuffle!)
        const stepCount = barPattern.steps.length;
        const arrowY = topY + boxH - 20;
        const innerPadX = 14;
        const usableW = barWidth - innerPadX * 2;
        for (let s = 0; s < stepCount; s++) {
          const act = barPattern.steps[s];
          if (act === '-') continue;
          const normPos = stepPositions[s] ?? s / stepCount;
          const sx = x + innerPadX + normPos * usableW;
          const isActiveStep = isCurrent && snap.isPlaying && snap.currentStepIndex === s;
          ctx.fillStyle = isActiveStep ? palette.arrowActive : palette.arrowText;
          ctx.font = isActiveStep
            ? '800 15px "JetBrains Mono Variable", monospace'
            : '600 13px "JetBrains Mono Variable", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const glyph = act === 'D' ? '↓' : act === 'U' ? '↑' : act === 'X' ? '×' : '•';
          ctx.fillText(glyph, sx, arrowY);
        }
      }

      // Fixed vertical Playhead line + triangle pointer
      ctx.strokeStyle = palette.playhead;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(playheadX, 18);
      ctx.lineTo(playheadX, h - 8);
      ctx.stroke();

      ctx.fillStyle = palette.playhead;
      ctx.beginPath();
      ctx.moveTo(playheadX - 8, 12);
      ctx.lineTo(playheadX + 8, 12);
      ctx.lineTo(playheadX, 24);
      ctx.closePath();
      ctx.fill();

      // Count-in overlay pill
      if (snap.isCountIn && snap.isPlaying) {
        const badgeW = 160;
        const badgeH = 74;
        ctx.fillStyle = palette.barActiveBg;
        ctx.strokeStyle = palette.playhead;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(w / 2 - badgeW / 2, h / 2 - badgeH / 2, badgeW, badgeH, 14);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = palette.secondaryText;
        ctx.font = '600 12px "Plus Jakarta Sans Variable", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText('Đếm nhịp vào', w / 2, h / 2 - 26);

        ctx.fillStyle = palette.chordActiveText;
        ctx.font = '800 32px "JetBrains Mono Variable", monospace';
        ctx.textBaseline = 'bottom';
        ctx.fillText(`${snap.countInBeat}`, w / 2, h / 2 + 28);
      }

      ctx.restore();
      return snap.isPlaying;
    };

    let disposed = false;
    const renderFrame = (rafTimestampMs?: number) => {
      if (disposed) return;
      const shouldKeepLooping = draw(rafTimestampMs ?? performance.now());
      if (shouldKeepLooping || isPlaying) {
        rafId = requestAnimationFrame(renderFrame);
      } else {
        rafId = 0;
      }
    };

    drawFrameRef.current = renderFrame;
    // Draw immediately on mount/state updates; only keep RAF looping while playing
    const keepRunning = draw(performance.now());
    if (keepRunning || isPlaying) {
      rafId = requestAnimationFrame(renderFrame);
    }

    return () => {
      disposed = true;
      drawFrameRef.current = null;
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [
    engine,
    measures,
    pattern,
    measureGeometry,
    stepOffsetsByPattern,
    transposedChordMap,
    loop,
    theme,
    isPlaying,
    activeBarIndex,
    syncKey,
    barGradesRef,
  ]);

  return (
    <canvas
      ref={canvasRef}
      aria-label="Thanh Chord Highway chạy hợp âm theo nhịp"
      className="block h-56 w-full rounded-xl border border-[var(--border-subtle)] sm:h-64"
    />
  );
}
