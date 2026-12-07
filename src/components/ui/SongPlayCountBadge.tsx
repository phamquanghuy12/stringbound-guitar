import { CheckCircle } from '@phosphor-icons/react';
import type { SongPlayCountSummary } from '../../domain/analytics';

interface SongPlayCountBadgeProps {
  playCount?: SongPlayCountSummary | null;
  includeTodayTitle?: boolean;
}

export function SongPlayCountBadge({ playCount, includeTodayTitle = true }: SongPlayCountBadgeProps) {
  if (!playCount || playCount.total === 0) return null;

  const title = includeTodayTitle
    ? `Đã hoàn thành ${playCount.total} lần${playCount.today > 0 ? ` (hôm nay ${playCount.today})` : ''}`
    : undefined;

  return (
    <span
      title={title}
      className="font-mono-num inline-flex items-center gap-1 rounded bg-[var(--status-intune-soft)] px-1.5 py-0.5 text-[11px] font-bold text-[var(--status-intune)]"
    >
      <CheckCircle size={12} weight="fill" aria-hidden="true" />
      <span>{playCount.total} lần</span>
    </span>
  );
}
