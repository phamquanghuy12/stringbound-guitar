import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from '@phosphor-icons/react';
import { MODULE_MAP, getModuleShortLabel } from '../data/curriculum';
import { getRiffById, RIFFS } from '../data/riffs';
import { RiffTabPlayer } from '../components/guitar/RiffTabPlayer';
import { EmptyState } from '../components/ui/EmptyState';

export function RiffPlayerPage() {
  const { riffId } = useParams<{ riffId: string }>();
  const riff = riffId ? getRiffById(riffId) : undefined;

  if (!riff) {
    return (
      <EmptyState
        title="Không tìm thấy câu Riff này"
        description="Câu Easy Riff bạn chọn không nằm trong danh sách hiện có."
        action={
          <Link
            to="/songs?mode=riffs"
            className="inline-flex min-h-11 items-center rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-bold text-[var(--accent-on-primary)] no-underline"
          >
            Quay về danh sách Easy Riffs
          </Link>
        }
      />
    );
  }

  const mod = MODULE_MAP[riff.moduleId];
  const idx = RIFFS.findIndex((r) => r.id === riff.id);
  const prevRiff = idx > 0 ? RIFFS[idx - 1] : null;
  const nextRiff = idx >= 0 && idx < RIFFS.length - 1 ? RIFFS[idx + 1] : null;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="space-y-2 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            to="/songs?mode=riffs"
            className="inline-flex min-h-9 items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] no-underline hover:text-[var(--accent-primary)]"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            <span>
              Kho Easy Riffs · Grade {riff.grade}
              {mod ? ` · ${getModuleShortLabel(mod)}` : ''}
            </span>
          </Link>
          <span className="font-mono-num rounded-md bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-bold text-[var(--text-primary)]">
            {riff.difficulty} · {riff.bpm} BPM ({riff.timeSignature})
          </span>
        </div>

        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
          {riff.titleVi}
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          {riff.artistRef} — {riff.subtitleVi}
        </p>
      </header>

      <RiffTabPlayer
        key={riff.id}
        riff={riff}
        enableKeyboardShortcuts
      />

      <p className="text-xs text-[var(--text-secondary)]">
        Phím tắt: <kbd className="font-mono-num rounded bg-[var(--bg-subtle)] px-1.5 py-0.5">Space</kbd> Phát/Dừng ·{' '}
        <kbd className="font-mono-num rounded bg-[var(--bg-subtle)] px-1.5 py-0.5">R</kbd> Phát lại từ đầu ·{' '}
        <kbd className="font-mono-num rounded bg-[var(--bg-subtle)] px-1.5 py-0.5">L</kbd> Bật/Tắt lặp vòng ·{' '}
        <kbd className="font-mono-num rounded bg-[var(--bg-subtle)] px-1.5 py-0.5">M</kbd> Bật/Tắt Micro chấm nốt.
      </p>

      <nav aria-label="Chuyển câu Riff trước hoặc tiếp theo" className="flex flex-wrap items-center justify-between gap-3 pt-2">
        {prevRiff ? (
          <Link
            to={`/riffs/${prevRiff.id}`}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 text-sm font-semibold text-[var(--text-primary)] no-underline hover:border-[var(--accent-primary)]"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            <span>{prevRiff.titleVi}</span>
          </Link>
        ) : (
          <span />
        )}

        {nextRiff && (
          <Link
            to={`/riffs/${nextRiff.id}`}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 text-sm font-semibold text-[var(--text-primary)] no-underline hover:border-[var(--accent-primary)]"
          >
            <span>{nextRiff.titleVi}</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        )}
      </nav>
    </div>
  );
}
