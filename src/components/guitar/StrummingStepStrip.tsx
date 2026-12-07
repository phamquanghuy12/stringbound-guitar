import { ArrowDown, ArrowUp, X } from '@phosphor-icons/react';
import type { StrummingPattern } from '../../domain/types';

interface StrummingStepStripProps {
  pattern: StrummingPattern;
  activeStep: number;
  highlightAccents?: boolean;
  compact?: boolean;
}

export function StrummingStepStrip({
  pattern,
  activeStep,
  highlightAccents = true,
  compact = false,
}: StrummingStepStripProps) {
  const iconSize = compact ? 16 : 18;
  const xSize = compact ? 15 : 17;
  const isWide = pattern.steps.length >= 12;
  const minColWidth = compact ? (isWide ? 24 : 32) : isWide ? 28 : 36;

  return (
    <div className="overflow-x-auto">
      <div
        className="grid gap-1.5"
        style={{ gridTemplateColumns: `repeat(${pattern.steps.length}, minmax(${minColWidth}px, 1fr))` }}
      >
        {pattern.steps.map((action, idx) => {
          const isCurrent = activeStep === idx;
          const isAccent = highlightAccents && pattern.accentSteps.includes(idx);
          return (
            <div
              key={`step-${idx}`}
              className={`flex flex-col items-center justify-between rounded-lg border text-center transition-colors ${
                compact ? 'py-2' : 'py-2.5'
              } ${
                isCurrent
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)]'
              }`}
            >
              <span
                className={`font-mono-num text-xs ${
                  isAccent
                    ? 'font-bold text-[var(--accent-primary)]'
                    : compact
                      ? 'font-semibold text-[var(--text-secondary)]'
                      : 'text-[var(--text-secondary)]'
                }`}
              >
                {pattern.stepLabels[idx] || '·'}
              </span>
              <div className={`${compact ? 'mt-1 h-6' : 'mt-1.5 h-7'} flex items-center justify-center`}>
                {action === 'D' && <ArrowDown size={iconSize} weight="bold" aria-label="Quạt xuống" />}
                {action === 'U' && <ArrowUp size={iconSize} weight="bold" aria-label="Quạt lên" />}
                {action === 'X' && <X size={xSize} weight="bold" aria-label="Chặn dây" />}
                {action === 'P' && (
                  <span className={`font-mono-num font-bold ${compact ? 'text-[11px]' : 'text-xs'}`}>
                    D{6 - (pattern.arpeggioStrings?.[idx] ?? 2)}
                  </span>
                )}
                {action === '-' && (
                  <span className="text-xs text-[var(--text-secondary)]" aria-label="Nghỉ">
                    ·
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
