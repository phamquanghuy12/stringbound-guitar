import { Link } from 'react-router-dom';
import { ArrowsLeftRight, WarningCircle } from '@phosphor-icons/react';

export interface WeakTransitionItem {
  key: string;
  fromChordId: string;
  toChordId: string;
  chordA: string;
  chordB: string;
  accuracyPct: number;
  hits: number;
  attempts: number;
  failPct: number;
  latePct: number;
  omcBest60?: number | null;
}

export interface WeakChordItem {
  chordId: string;
  accuracyPct: number;
  hits: number;
  attempts: number;
  perfect: number;
  good: number;
  failCount: number;
  recentRunCount?: number;
}

interface WeakTransitionsCardProps {
  items: readonly WeakTransitionItem[];
  title: string;
  emptyText?: string;
  showOmcBest?: boolean;
  variant?: 'card' | 'inline';
}

export function WeakTransitionsCard({
  items,
  title,
  emptyText,
  showOmcBest = false,
  variant = 'card',
}: WeakTransitionsCardProps) {
  const isCard = variant === 'card';
  return (
    <div
      className={
        isCard
          ? 'space-y-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4'
          : 'space-y-2'
      }
    >
      <h3 className={`flex items-center gap-1.5 font-extrabold text-[var(--text-primary)] ${isCard ? 'text-sm' : 'text-xs'}`}>
        {isCard && <ArrowsLeftRight size={16} className="text-[var(--accent-primary)]" aria-hidden="true" />}
        <span>{title}</span>
      </h3>
      {items.length === 0 ? (
        emptyText ? <p className="text-xs text-[var(--status-intune)]">{emptyText}</p> : null
      ) : (
        <ul className={isCard ? 'space-y-2' : 'space-y-1.5'}>
          {items.map((rec) => (
            <li
              key={rec.key}
              className={`flex flex-wrap items-center justify-between gap-2 rounded-lg text-xs ${
                isCard
                  ? 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5'
                  : 'bg-[var(--bg-subtle)] px-3 py-2'
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className={`font-mono-num font-extrabold text-[var(--text-primary)] ${isCard ? 'text-sm' : 'text-xs'}`}>
                    {rec.fromChordId} → {rec.toChordId}
                  </span>
                  <span
                    className={`font-mono-num rounded px-1.5 py-0.5 text-xs font-bold ${
                      rec.accuracyPct < 70
                        ? 'bg-[var(--status-danger-soft)] text-[var(--status-danger)]'
                        : 'bg-[var(--status-warn-soft)] text-[var(--status-warn)]'
                    }`}
                  >
                    {rec.accuracyPct}% ({rec.hits}/{rec.attempts})
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                  Sai/lỡ {rec.failPct}% · Vào trễ {rec.latePct}%
                  {showOmcBest &&
                    (rec.omcBest60 !== undefined && rec.omcBest60 !== null
                      ? ` · Kỷ lục OMC: ${rec.omcBest60}/60`
                      : ' · Chưa có lượt OMC 60s')}
                </div>
              </div>
              <Link
                to={`/practice?tab=omc&a=${encodeURIComponent(rec.chordA)}&b=${encodeURIComponent(rec.chordB)}`}
                className={
                  isCard
                    ? 'inline-flex min-h-11 items-center rounded-md bg-[var(--accent-primary)] px-3.5 text-xs font-bold text-[var(--accent-on-primary)] no-underline hover:bg-[var(--accent-primary-hover)]'
                    : 'inline-flex min-h-11 items-center rounded-md border border-[var(--accent-primary)] bg-[var(--bg-surface)] px-3 text-xs font-bold text-[var(--accent-primary)] no-underline hover:bg-[var(--accent-soft)]'
                }
              >
                Luyện OMC
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

interface WeakChordsCardProps {
  items: readonly WeakChordItem[];
  title: string;
  emptyText?: string;
  variant?: 'card' | 'inline';
}

export function WeakChordsCard({
  items,
  title,
  emptyText,
  variant = 'card',
}: WeakChordsCardProps) {
  const isCard = variant === 'card';
  return (
    <div
      className={
        isCard
          ? 'space-y-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4'
          : 'space-y-2'
      }
    >
      <h3 className={`flex items-center gap-1.5 font-extrabold text-[var(--text-primary)] ${isCard ? 'text-sm' : 'text-xs'}`}>
        {isCard && <WarningCircle size={16} className="text-[var(--status-warn)]" aria-hidden="true" />}
        <span>{title}</span>
      </h3>
      {items.length === 0 ? (
        emptyText ? <p className="text-xs text-[var(--status-intune)]">{emptyText}</p> : null
      ) : (
        <ul className={isCard ? 'space-y-2' : 'space-y-1.5'}>
          {items.map((wc) => (
            <li
              key={wc.chordId}
              className={`flex flex-wrap items-center justify-between gap-2 rounded-lg text-xs ${
                isCard
                  ? 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5'
                  : 'bg-[var(--bg-subtle)] px-3 py-2'
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className={`font-mono-num font-extrabold text-[var(--text-primary)] ${isCard ? 'text-sm' : 'text-xs'}`}>
                    {wc.chordId}
                  </span>
                  <span
                    className={`font-mono-num rounded px-1.5 py-0.5 text-xs font-bold ${
                      wc.accuracyPct < 70
                        ? 'bg-[var(--status-danger-soft)] text-[var(--status-danger)]'
                        : 'bg-[var(--status-warn-soft)] text-[var(--status-warn)]'
                    }`}
                  >
                    {wc.accuracyPct}% ({wc.hits}/{wc.attempts})
                  </span>
                </div>
                <div className="font-mono-num mt-0.5 text-[11px] text-[var(--text-secondary)]">
                  {wc.perfect} chuẩn · {wc.good} {isCard ? 'vào trễ' : 'trễ'} · {wc.failCount}{' '}
                  {isCard ? 'sai/lỡ' : 'lỡ'}
                  {wc.recentRunCount !== undefined ? ` (${wc.recentRunCount} lượt)` : ''}
                </div>
              </div>
              <Link
                to={`/practice?tab=chord-perfect&chord=${encodeURIComponent(wc.chordId)}`}
                className={`inline-flex min-h-11 items-center rounded-md border border-[var(--border-strong)] px-3.5 text-xs font-bold text-[var(--text-primary)] no-underline hover:border-[var(--accent-primary)] ${
                  isCard ? 'bg-[var(--bg-subtle)]' : 'bg-[var(--bg-surface)] px-3'
                }`}
              >
                Chord Perfect
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
