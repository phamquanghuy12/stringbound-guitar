import { SpeakerHigh } from '@phosphor-icons/react';
import { guitarVoice } from '../../audio/guitarVoice';
import { STRING_DISPLAY_NUMBERS } from '../../domain/musicTheory';
import type { ChordDefinition } from '../../domain/types';

interface ChordDiagramProps {
  chord: ChordDefinition;
  size?: 'sm' | 'md' | 'lg';
  leftHanded?: boolean;
  capo?: number;
  interactive?: boolean;
  anchorStringIndices?: number[];
  highlightedStringIndex?: number | null;
  passedStringIndices?: number[];
  showTitle?: boolean;
  showStrumButton?: boolean;
}

const SIZE_MAP = {
  sm: { width: 124, height: 146, dotR: 7, fontSize: 10 },
  md: { width: 172, height: 202, dotR: 9.5, fontSize: 12 },
  lg: { width: 224, height: 254, dotR: 12, fontSize: 14 },
} as const;

export function ChordDiagram({
  chord,
  size = 'md',
  leftHanded = false,
  capo = 0,
  interactive = true,
  anchorStringIndices = [],
  highlightedStringIndex = null,
  passedStringIndices = [],
  showTitle = true,
  showStrumButton = false,
}: ChordDiagramProps) {
  const dims = SIZE_MAP[size];
  const padLeft = 26;
  const padRight = 18;
  const padTop = 30;
  const padBottom = 22;
  const baseFret = chord.baseFret;
  const maxRelFret = Math.max(
    4,
    ...chord.frets
      .filter((f): f is number => typeof f === 'number' && f > 0)
      .map((f) => f - baseFret + 1),
  );
  const fretCount = Math.max(4, Math.min(6, maxRelFret));

  const gridW = dims.width - padLeft - padRight;
  const baseGridH = dims.height - padTop - padBottom;
  const fretGap = baseGridH / 4;
  const gridH = fretGap * fretCount;
  const svgHeight = padTop + gridH + padBottom;
  const stringGap = gridW / 5;

  const stringX = (sIdx: number) => {
    const visualIdx = leftHanded ? 5 - sIdx : sIdx;
    return padLeft + visualIdx * stringGap;
  };

  const isNut = baseFret === 1;

  const handlePluck = (sIdx: number) => {
    if (!interactive) return;
    const fret = chord.frets[sIdx];
    if (fret === 'x') {
      guitarVoice.playMutedChuck(undefined, 0.4);
      return;
    }
    guitarVoice.pluckString(sIdx, fret, undefined, { capo, velocity: 0.85 });
  };

  const handleStrum = () => {
    guitarVoice.strumChord(chord.frets, undefined, { direction: 'down', capo, velocity: 0.85 });
  };

  return (
    <div className="inline-flex flex-col items-center">
      {showTitle && (
        <div className="mb-1 flex items-center gap-2">
          <span
            className={`font-bold tracking-tight text-[var(--text-primary)] ${
              size === 'lg' ? 'text-2xl' : size === 'md' ? 'text-lg' : 'text-sm'
            }`}
          >
            {chord.symbol}
          </span>
          {showStrumButton && (
            <button
              type="button"
              onClick={handleStrum}
              aria-label={`Nghe rải hợp âm ${chord.symbol}`}
              className="inline-flex min-h-9 min-w-9 cursor-pointer items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
            >
              <SpeakerHigh size={16} weight="regular" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      <svg
        width={dims.width}
        height={svgHeight}
        viewBox={`0 0 ${dims.width} ${svgHeight}`}
        role="img"
        aria-label={`Sơ đồ thế bấm hợp âm ${chord.symbol} (${chord.nameVi})`}
        className="select-none overflow-visible"
      >
        {/* Warm fretboard surface behind grid */}
        <rect
          x={padLeft - 3}
          y={padTop}
          width={gridW + 6}
          height={gridH}
          rx={4}
          fill="var(--bg-subtle)"
        />

        {/* Nut or base fret indicator */}
        {isNut ? (
          <rect x={padLeft - 3} y={padTop - 3} width={gridW + 6} height={5} rx={1.5} fill="var(--text-primary)" />
        ) : (
          <text
            x={leftHanded ? dims.width - 4 : 6}
            y={padTop + fretGap * 0.65}
            fill="var(--text-secondary)"
            fontSize={dims.fontSize}
            fontWeight={700}
            textAnchor={leftHanded ? 'end' : 'start'}
            className="font-mono-num"
          >
            {baseFret}fr
          </text>
        )}

        {/* Horizontal frets */}
        {Array.from({ length: fretCount + 1 }).map((_, idx) => (
          <line
            key={`fret-${idx}`}
            x1={padLeft}
            y1={padTop + idx * fretGap}
            x2={padLeft + gridW}
            y2={padTop + idx * fretGap}
            stroke="var(--border-strong)"
            strokeWidth={idx === 0 && !isNut ? 1.5 : 1.25}
          />
        ))}

        {/* Vertical guitar strings with proportional gauges (Low E thickest -> High E thinnest) */}
        {[0, 1, 2, 3, 4, 5].map((sIdx) => {
          const x = stringX(sIdx);
          const isHighlighted = highlightedStringIndex === sIdx;
          const isPassed = passedStringIndices.includes(sIdx);
          const strokeWidth = 2.4 - sIdx * 0.25;
          const strokeColor = isPassed
            ? 'var(--status-intune)'
            : isHighlighted
              ? 'var(--accent-primary)'
              : 'var(--text-secondary)';
          return (
            <line
              key={`str-${sIdx}`}
              x1={x}
              y1={padTop}
              x2={x}
              y2={padTop + gridH}
              stroke={strokeColor}
              strokeWidth={isHighlighted ? strokeWidth + 1.2 : strokeWidth}
            />
          );
        })}

        {/* Barre bars */}
        {chord.barres?.map((barre, bIdx) => {
          const relFret = barre.fret - baseFret + 1;
          if (relFret < 1 || relFret > fretCount) return null;
          const y = padTop + (relFret - 0.5) * fretGap;
          const x1 = stringX(barre.fromStringIndex);
          const x2 = stringX(barre.toStringIndex);
          const minX = Math.min(x1, x2);
          const width = Math.abs(x2 - x1);
          return (
            <rect
              key={`barre-${bIdx}`}
              x={minX - dims.dotR * 0.85}
              y={y - dims.dotR * 0.8}
              width={width + dims.dotR * 1.7}
              height={dims.dotR * 1.6}
              rx={dims.dotR * 0.8}
              fill="var(--text-primary)"
            />
          );
        })}

        {/* Open (O), muted (X), finger dots, and interactive string hit strips */}
        {[0, 1, 2, 3, 4, 5].map((sIdx) => {
          const x = stringX(sIdx);
          const fret = chord.frets[sIdx];
          const finger = chord.fingers[sIdx];
          const isAnchor = anchorStringIndices.includes(sIdx);
          const isPassed = passedStringIndices.includes(sIdx);
          const isHighlighted = highlightedStringIndex === sIdx;

          return (
            <g key={`note-${sIdx}`}>
              {/* Top indicator: X or O */}
              {fret === 'x' && (
                <text
                  x={x}
                  y={padTop - 10}
                  textAnchor="middle"
                  fill="var(--text-secondary)"
                  fontSize={dims.fontSize + 1}
                  fontWeight={700}
                >
                  ×
                </text>
              )}
              {fret === 0 && (
                <circle
                  cx={x}
                  cy={padTop - 13}
                  r={dims.dotR * 0.55}
                  fill="none"
                  stroke={isPassed ? 'var(--status-intune)' : isHighlighted ? 'var(--accent-primary)' : 'var(--text-primary)'}
                  strokeWidth={2}
                />
              )}

              {/* Fretted finger dot */}
              {typeof fret === 'number' && fret > 0 && (() => {
                const relFret = fret - baseFret + 1;
                if (relFret < 1 || relFret > fretCount) return null;
                const cy = padTop + (relFret - 0.5) * fretGap;
                const dotFill = isPassed
                  ? 'var(--status-intune)'
                  : isAnchor
                    ? 'var(--accent-secondary)'
                    : 'var(--accent-primary)';
                return (
                  <g>
                    {isAnchor && (
                      <circle
                        cx={x}
                        cy={cy}
                        r={dims.dotR + 3}
                        fill="none"
                        stroke="var(--accent-secondary)"
                        strokeWidth={2}
                      />
                    )}
                    <circle cx={x} cy={cy} r={dims.dotR} fill={dotFill} />
                    {finger > 0 && (
                      <text
                        x={x}
                        y={cy + dims.fontSize * 0.35}
                        textAnchor="middle"
                        fill="var(--accent-on-primary)"
                        fontSize={dims.fontSize}
                        fontWeight={700}
                      >
                        {finger === 5 ? 'T' : finger}
                      </text>
                    )}
                  </g>
                );
              })()}

              {/* String number below grid */}
              <text
                x={x}
                y={svgHeight - 4}
                textAnchor="middle"
                fill="var(--text-secondary)"
                fontSize={Math.max(9, dims.fontSize - 2)}
                className="font-mono-num"
              >
                {STRING_DISPLAY_NUMBERS[sIdx]}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Accessible string-pluck buttons for interactive diagrams (never clickable SVG/div) */}
      {interactive && size !== 'sm' && (
        <div className="mt-1 flex items-center gap-1" role="group" aria-label={`Bấm nghe từng dây của hợp âm ${chord.symbol}`}>
          {(leftHanded ? [5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5]).map((sIdx) => {
            const fret = chord.frets[sIdx];
            const strNum = STRING_DISPLAY_NUMBERS[sIdx];
            return (
              <button
                key={sIdx}
                type="button"
                onClick={() => handlePluck(sIdx)}
                title={fret === 'x' ? `Dây ${strNum} bịt` : `Nghe dây ${strNum} (ngăn ${fret})`}
                aria-label={fret === 'x' ? `Nghe tiếng bịt dây ${strNum}` : `Nghe dây ${strNum} ngăn ${fret}`}
                className={`font-mono-num min-h-8 min-w-7 cursor-pointer rounded border text-xs font-semibold transition-colors ${
                  fret === 'x'
                    ? 'border-[var(--border-subtle)] bg-transparent text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]'
                }`}
              >
                {fret === 'x' ? '×' : strNum}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
