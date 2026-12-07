import { Link } from 'react-router-dom';
import {
  ArrowClockwise,
  ArrowsLeftRight,
  CheckCircle,
  Star,
  Trophy,
} from '@phosphor-icons/react';
import type { ChordScoringSummary } from '../../audio/dsp/realtimeChordScorer';

interface SavedScoreInfo {
  recordId: string;
  isNewRecord: boolean;
  autoSaved: boolean;
  fingerprint: string;
}

interface SongScoreSummaryCardProps {
  chordSummary: ChordScoringSummary;
  tempoPercent: number;
  effectiveBpm: number;
  currentStars: number;
  isCurrentRunSaved: boolean;
  isSavingScore: boolean;
  savedScoreInfo: SavedScoreInfo | null;
  onClose: () => void;
  onRestart: () => void;
  onSaveMasteryStars: (stars: 1 | 2 | 3) => void;
  onSaveRun: () => void;
}

export function SongScoreSummaryCard({
  chordSummary,
  tempoPercent,
  effectiveBpm,
  currentStars,
  isCurrentRunSaved,
  isSavingScore,
  savedScoreInfo,
  onClose,
  onRestart,
  onSaveMasteryStars,
  onSaveRun,
}: SongScoreSummaryCardProps) {
  return (
    <section
      aria-label="Bảng tổng kết chấm hợp âm Play-Along"
      className="space-y-3 rounded-xl border border-[var(--accent-primary)]/40 bg-[var(--bg-surface)] p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-extrabold text-[var(--text-primary)]">
          <Trophy size={18} weight="fill" className="text-[var(--accent-primary)]" aria-hidden="true" />
          <span>Tổng kết chấm nhạc Play-Along ({tempoPercent}% · {effectiveBpm} BPM)</span>
        </h2>
        <button
          type="button"
          onClick={onClose}
          className="min-h-8 cursor-pointer rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 text-xs font-semibold text-[var(--text-secondary)]"
        >
          Đóng
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-lg bg-[var(--bg-subtle)] p-2.5">
          <div className="text-[11px] font-semibold text-[var(--text-secondary)]">Độ chính xác</div>
          <div className="font-mono-num text-xl font-extrabold text-[var(--status-intune)]">
            {chordSummary.accuracyPct}%
          </div>
        </div>
        <div className="rounded-lg bg-[var(--bg-subtle)] p-2.5">
          <div className="text-[11px] font-semibold text-[var(--text-secondary)]">Điểm số</div>
          <div className="font-mono-num text-xl font-extrabold text-[var(--text-primary)]">
            {chordSummary.score}
          </div>
        </div>
        <div className="rounded-lg bg-[var(--bg-subtle)] p-2.5">
          <div className="text-[11px] font-semibold text-[var(--text-secondary)]">Chuỗi chuẩn nhất</div>
          <div className="font-mono-num text-xl font-extrabold text-[var(--accent-primary)]">
            {chordSummary.bestStreak}
          </div>
        </div>
        <div className="rounded-lg bg-[var(--bg-subtle)] p-2.5">
          <div className="text-[11px] font-semibold text-[var(--text-secondary)]">Chi tiết ô nhịp</div>
          <div className="font-mono-num text-xs font-bold text-[var(--text-primary)]">
            <span className="text-[var(--status-intune)]">{chordSummary.perfectCount} chuẩn</span> ·{' '}
            <span className="text-[var(--status-warn)]">{chordSummary.goodCount} đạt</span> ·{' '}
            <span className="text-[var(--status-danger)]">
              {chordSummary.wrongCount + chordSummary.missCount} lỡ
            </span>
          </div>
        </div>
      </div>

      {chordSummary.weakChords.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-bold text-[var(--text-primary)]">Hợp âm cần luyện thêm (bấm để tập sạch dây):</span>
          {chordSummary.weakChords.map((wc) => (
            <Link
              key={wc.chordId}
              to={`/practice?tab=chord-perfect&chord=${encodeURIComponent(wc.chordId)}`}
              title={`Mở Chord Perfect để tập sạch từng dây cho hợp âm ${wc.chordId}`}
              className="font-mono-num inline-flex min-h-11 items-center rounded-md border border-[var(--status-warn)]/50 bg-[var(--status-warn-soft)] px-3 py-1 font-bold text-[var(--status-warn)] no-underline hover:border-[var(--accent-primary)]"
            >
              {wc.chordId}: {wc.accuracyPct}% ({wc.hits}/{wc.attempts})
            </Link>
          ))}
        </div>
      )}

      {chordSummary.weakTransitions.length > 0 && (
        <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3 text-xs">
          <div className="flex items-center gap-1.5 font-bold text-[var(--text-primary)]">
            <ArrowsLeftRight size={15} className="text-[var(--accent-primary)]" aria-hidden="true" />
            <span>Bước chuyển hợp âm cần luyện (lượt này):</span>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {chordSummary.weakTransitions.map((wt) => (
              <div
                key={`${wt.fromChordId}->${wt.toChordId}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2"
              >
                <div>
                  <span className="font-mono-num font-extrabold text-[var(--text-primary)]">
                    {wt.fromChordId} → {wt.toChordId}
                  </span>
                  <span className="font-mono-num ml-2 font-bold text-[var(--status-warn)]">
                    {wt.accuracyPct}%
                  </span>
                  <div className="text-[11px] text-[var(--text-secondary)]">
                    {wt.failCount > 0 ? `trượt ${wt.failCount}/${wt.attempts}` : `đúng ${wt.hits}/${wt.attempts}`}
                    {wt.lateCount > 0 ? ` · vào trễ ${wt.lateCount}` : ''}
                  </div>
                </div>
                <Link
                  to={`/practice?tab=omc&a=${encodeURIComponent(wt.fromChordId)}&b=${encodeURIComponent(wt.toChordId)}`}
                  className="inline-flex min-h-11 items-center rounded-md border border-[var(--accent-primary)] bg-[var(--bg-surface)] px-3 text-xs font-bold text-[var(--accent-primary)] no-underline hover:bg-[var(--accent-soft)]"
                >
                  Luyện OMC {wt.fromChordId} ↔ {wt.toChordId}
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <button
          type="button"
          onClick={onRestart}
          className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 text-xs font-bold text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)]"
        >
          <ArrowClockwise size={15} aria-hidden="true" />
          <span>Chơi lại lượt mới</span>
        </button>
        {chordSummary.suggestedStars !== null && chordSummary.suggestedStars > currentStars && (
          <button
            type="button"
            onClick={() => onSaveMasteryStars(chordSummary.suggestedStars!)}
            className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--accent-primary)] bg-[var(--accent-soft)] px-3.5 text-xs font-bold text-[var(--accent-primary)]"
          >
            <Star size={15} weight="fill" aria-hidden="true" />
            <span>Cập nhật lên {chordSummary.suggestedStars} sao</span>
          </button>
        )}
        {!isCurrentRunSaved ? (
          <button
            type="button"
            disabled={isSavingScore}
            onClick={onSaveRun}
            className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3.5 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent-primary)] disabled:opacity-50"
          >
            <CheckCircle size={15} aria-hidden="true" />
            <span>Lưu lượt chấm Micro này</span>
          </button>
        ) : savedScoreInfo && (
          <span
            role="status"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-[var(--status-intune-soft)] px-3 text-xs font-bold text-[var(--status-intune)]"
          >
            <CheckCircle size={15} weight="fill" aria-hidden="true" />
            <span>
              {savedScoreInfo.autoSaved
                ? 'Đã tự động lưu vào lịch sử & phân tích điểm yếu'
                : 'Đã lưu vào lịch sử & phân tích điểm yếu'}
            </span>
            {savedScoreInfo.isNewRecord && (
              <span className="ml-1 rounded bg-[var(--accent-primary)] px-1.5 py-0.5 text-[10px] font-extrabold text-[var(--accent-on-primary)]">
                Kỷ lục mới!
              </span>
            )}
          </span>
        )}
      </div>
    </section>
  );
}
