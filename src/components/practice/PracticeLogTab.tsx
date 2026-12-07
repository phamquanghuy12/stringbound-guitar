import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Microphone, MusicNotes, Trash } from '@phosphor-icons/react';
import { CORE_CHORDS } from '../../data/chords';
import { getAnySongMetaById } from '../../data/songLookup';
import { getSongRoutePath } from '../../data/songs';
import {
  analyzeChordDiagnostics,
  buildOmcDrillRecommendations,
  calculateStreakStats,
  formatDurationCompact,
  getTotalPracticeSeconds,
  summarizeBestScoresBySong,
} from '../../domain/analytics';
import { useAppStore } from '../../state/useAppStore';
import { EmptyState } from '../ui/EmptyState';
import { WeakChordsCard, WeakTransitionsCard } from './ChordDiagnosticsCards';
import { PracticeAnalyticsPanel } from './PracticeAnalyticsPanel';

export function PracticeLogTab() {
  const dailyGoalMinutes = useAppStore((s) => s.profile.dailyGoalMinutes);
  const knownChordIds = useAppStore((s) => s.profile.knownChordIds);
  const omcRecords = useAppStore((s) => s.omcRecords);
  const practiceLogs = useAppStore((s) => s.practiceLogs);
  const songScoreRecords = useAppStore((s) => s.songScoreRecords);
  const songPlayEvents = useAppStore((s) => s.songPlayEvents);
  const toggleKnownChord = useAppStore((s) => s.toggleKnownChord);
  const updatePracticeLogNote = useAppStore((s) => s.updatePracticeLogNote);
  const deletePracticeLog = useAppStore((s) => s.deletePracticeLog);

  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [confirmDeleteLogId, setConfirmDeleteLogId] = useState<string | null>(null);
  const [deletingLogId, setDeletingLogId] = useState<string | null>(null);

  const streak = useMemo(() => calculateStreakStats(practiceLogs), [practiceLogs]);
  const totalSeconds = useMemo(() => getTotalPracticeSeconds(practiceLogs, 'all'), [practiceLogs]);
  const chordDiagnostics = useMemo(
    () => analyzeChordDiagnostics(songScoreRecords),
    [songScoreRecords],
  );
  const omcDrills = useMemo(
    () => buildOmcDrillRecommendations(chordDiagnostics.weakTransitions, omcRecords, 5),
    [chordDiagnostics.weakTransitions, omcRecords],
  );
  const songBestEntries = useMemo(() => {
    const map = summarizeBestScoresBySong(songScoreRecords);
    return Array.from(map.entries())
      .map(([songId, stats]) => ({
        songId,
        song: getAnySongMetaById(songId),
        stats,
      }))
      .filter((entry): entry is { songId: string; song: NonNullable<typeof entry.song>; stats: typeof entry.stats } =>
        Boolean(entry.song),
      )
      .sort((a, b) => b.stats.totalRuns - a.stats.totalRuns || b.stats.bestAccuracyPct - a.stats.bestAccuracyPct);
  }, [songScoreRecords]);

  const transitionItems = useMemo(
    () =>
      omcDrills.map((rec) => ({
        key: rec.pairKey,
        fromChordId: rec.fromChordId,
        toChordId: rec.toChordId,
        chordA: rec.chordA,
        chordB: rec.chordB,
        accuracyPct: rec.accuracyPct,
        hits: rec.hits,
        attempts: rec.attempts,
        failPct: rec.failPct,
        latePct: rec.latePct,
        omcBest60: rec.currentOmcBest60,
      })),
    [omcDrills],
  );

  const handleConfirmDeleteLog = async (logId: string) => {
    if (deletingLogId) return;
    setDeletingLogId(logId);
    try {
      await deletePracticeLog(logId);
      setConfirmDeleteLogId((curr) => (curr === logId ? null : curr));
      setEditingNoteId((curr) => (curr === logId ? null : curr));
    } finally {
      setDeletingLogId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PracticeAnalyticsPanel
        practiceLogs={practiceLogs}
        songPlayEvents={songPlayEvents}
        dailyGoalMinutes={dailyGoalMinutes}
      />

      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-extrabold text-[var(--text-primary)]">Chuỗi thói quen (Streak) &amp; Tích lũy</h2>
          <span className="font-mono-num text-xs text-[var(--text-secondary)]">
            Tổng tích lũy: <strong className="text-[var(--text-primary)]">{formatDurationCompact(totalSeconds)}</strong>
            {' · '}
            Tổng lượt tích bài: <strong className="text-[var(--status-intune)]">{songPlayEvents.length}</strong>
          </span>
        </div>
        <div className="my-4 grid grid-cols-2 gap-4 border-y border-[var(--border-subtle)] py-4 sm:grid-cols-3">
          <div>
            <div className="font-mono-num text-3xl font-extrabold text-[var(--accent-primary)]">
              {streak.currentStreak}
            </div>
            <div className="text-xs font-semibold text-[var(--text-secondary)]">Ngày liên tiếp hiện tại</div>
          </div>
          <div>
            <div className="font-mono-num text-3xl font-extrabold text-[var(--text-primary)]">
              {streak.longestStreak}
            </div>
            <div className="text-xs font-semibold text-[var(--text-secondary)]">Kỷ lục chuỗi dài nhất</div>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <div className="font-mono-num text-3xl font-extrabold text-[var(--status-intune)]">
              {formatDurationCompact(streak.todaySeconds)}
            </div>
            <div className="text-xs font-semibold text-[var(--text-secondary)]">
              Đã tập hôm nay (mục tiêu {dailyGoalMinutes}p)
            </div>
          </div>
        </div>
        <p className="text-xs text-[var(--text-secondary)]">
          Chỉ cần tập tối thiểu 1 phút mỗi ngày là bạn đã giữ vững chuỗi Streak!
        </p>
      </section>

      {/* Mic Diagnostics: Weak Chords & Weak Transitions */}
      <section className="space-y-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-[var(--text-primary)]">
            <Microphone size={18} weight="fill" className="text-[var(--accent-primary)]" aria-hidden="true" />
            <span>Phân tích Micro: Hợp âm &amp; Bước chuyển yếu</span>
          </h2>
          {songScoreRecords.length > 0 && (
            <span className="font-mono-num text-xs text-[var(--text-secondary)]">
              Tổng hợp từ tối đa 10 lượt chấm gần nhất mỗi mục ({songScoreRecords.length} lượt đã lưu)
            </span>
          )}
        </div>

        {songScoreRecords.length === 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)]/60 p-4">
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              Chưa có lượt chấm nhạc Micro nào được lưu. Khi chơi bài Play-Along và bật nút{' '}
              <strong className="text-[var(--text-primary)]">Chấm nhạc Micro (M)</strong>, ứng dụng sẽ tự động lưu từng hợp âm, bước chuyển hay trượt và đề xuất bài tập OMC phù hợp tại đây.
            </p>
            <Link
              to="/songs?readiness=ready"
              className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 text-xs font-bold text-[var(--accent-on-primary)] no-underline hover:bg-[var(--accent-primary-hover)]"
            >
              <MusicNotes size={15} weight="fill" aria-hidden="true" />
              <span>Chọn bài bật Micro</span>
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            <WeakTransitionsCard
              items={transitionItems}
              title={`Bước chuyển hay trượt (${transitionItems.length})`}
              emptyText="Các bước chuyển hợp âm trong các lượt chấm gần đây đều đạt ngưỡng tốt (≥ 85% và vào kịp nhịp)."
              showOmcBest
            />
            <WeakChordsCard
              items={chordDiagnostics.weakChords.slice(0, 5)}
              title={`Hợp âm cần củng cố (${chordDiagnostics.weakChords.length})`}
              emptyText="Tất cả hợp âm có đủ mẫu chấm đều đạt phong độ ổn định (≥ 85%)."
            />
          </div>
        )}

        {songBestEntries.length > 0 && (
          <div className="border-t border-[var(--border-subtle)] pt-3">
            <h3 className="mb-2 text-xs font-extrabold text-[var(--text-secondary)]">
              Tiến độ chấm Micro theo bài hát ({songBestEntries.length} bài)
            </h3>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {songBestEntries.map(({ song, stats }) => (
                <Link
                  key={song.id}
                  to={getSongRoutePath(song.id)}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/70 px-3 py-2 text-xs no-underline transition-colors hover:border-[var(--accent-primary)]"
                >
                  <div className="min-w-0">
                    <div className="truncate font-bold text-[var(--text-primary)]">{song.titleVi}</div>
                    <div className="font-mono-num text-[11px] text-[var(--text-secondary)]">
                      {stats.totalRuns} lượt · gần nhất {stats.latestAccuracyPct}%
                    </div>
                  </div>
                  <span
                    className={`font-mono-num shrink-0 rounded px-2 py-0.5 font-extrabold ${
                      stats.bestAccuracyPct >= 90
                        ? 'bg-[var(--status-intune-soft)] text-[var(--status-intune)]'
                        : 'bg-[var(--status-warn-soft)] text-[var(--status-warn)]'
                    }`}
                  >
                    {stats.bestAccuracyPct}%
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 38-Chord Known Mastery Matrix */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-extrabold text-[var(--text-primary)]">
            Bản đồ 38 hợp âm ({knownChordIds.length}/38 đã biết)
          </h2>
          <span className="text-xs text-[var(--text-secondary)]">
            Bấm vào hợp âm bất kỳ để bật/tắt trạng thái đã biết (tự cập nhật bài Play-Along; kèm % từ Micro nếu đã chấm)
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {CORE_CHORDS.map((c) => {
            const known = knownChordIds.includes(c.id);
            const micStat = chordDiagnostics.allChordStats.get(c.id);
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={known}
                onClick={() => void toggleKnownChord(c.id)}
                title={
                  micStat
                    ? `${c.symbol}: ${micStat.accuracyPct}% chính xác (${micStat.hits}/${micStat.attempts} qua Micro)`
                    : `${c.symbol} — ${c.nameVi}`
                }
                className={`font-mono-num inline-flex min-h-9 min-w-12 cursor-pointer items-center justify-center gap-1 rounded-md border px-2.5 text-xs font-bold transition-colors ${
                  known
                    ? micStat?.isWeak
                      ? 'border-[var(--status-warn)] bg-[var(--status-intune-soft)] text-[var(--text-primary)]'
                      : 'border-[var(--status-intune)] bg-[var(--status-intune-soft)] text-[var(--status-intune)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span>{c.symbol}</span>
                {micStat && (
                  <span
                    className={`text-[10px] font-extrabold ${
                      micStat.isWeak
                        ? 'text-[var(--status-warn)]'
                        : 'text-[var(--status-intune)]'
                    }`}
                  >
                    {micStat.accuracyPct}%
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Practice History Table with Editable Personal Notes & Two-Step Delete */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <h2 className="mb-3 text-base font-extrabold text-[var(--text-primary)]">
          Nhật ký các buổi tập ({practiceLogs.length})
        </h2>

        {practiceLogs.length === 0 ? (
          <EmptyState
            title="Chưa có buổi tập nào được ghi lại"
            description="Hãy chạy một lịch tập, hoàn thành 1 lượt One-Minute Changes, hoặc chơi hết một bài Play-Along để lịch sử xuất hiện tại đây."
          />
        ) : (
          <ul className="divide-y divide-[var(--border-subtle)]">
            {practiceLogs.slice(0, 30).map((log) => (
              <li key={log.id} className="py-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-[var(--text-primary)]">{log.title}</span>
                      {log.includedInRoutine && (
                        <span className="rounded bg-[var(--accent-secondary-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--accent-secondary)]">
                          Trong lịch tập
                        </span>
                      )}
                    </div>
                    <div className="font-mono-num mt-0.5 text-xs text-[var(--text-secondary)]">
                      {log.dateISO} · {formatDurationCompact(log.durationSeconds)}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmDeleteLogId(null);
                        setEditingNoteId(log.id);
                        setNoteDraft(log.notes ?? '');
                      }}
                      className="min-h-8 cursor-pointer rounded border border-[var(--border-subtle)] px-2.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      {log.notes ? 'Sửa ghi chú' : 'Thêm ghi chú'}
                    </button>

                    {confirmDeleteLogId === log.id ? (
                      <>
                        <button
                          type="button"
                          disabled={deletingLogId === log.id}
                          onClick={() => void handleConfirmDeleteLog(log.id)}
                          className="min-h-8 cursor-pointer rounded bg-[var(--status-danger)] px-2.5 text-xs font-bold text-white disabled:opacity-50"
                        >
                          Xác nhận xóa
                        </button>
                        <button
                          type="button"
                          disabled={deletingLogId === log.id}
                          onClick={() => setConfirmDeleteLogId(null)}
                          className="min-h-8 cursor-pointer rounded border border-[var(--border-subtle)] px-2.5 text-xs font-semibold text-[var(--text-secondary)]"
                        >
                          Hủy
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingNoteId(null);
                          setConfirmDeleteLogId(log.id);
                        }}
                        aria-label={`Xóa bản ghi ${log.title}`}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded border border-[var(--border-subtle)] text-[var(--status-danger)]"
                      >
                        <Trash size={14} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>

                {editingNoteId === log.id ? (
                  <div className="mt-2 flex flex-wrap gap-2">
                    <label htmlFor={`note-input-${log.id}`} className="sr-only">
                      Ghi chú cho buổi tập
                    </label>
                    <input
                      id={`note-input-${log.id}`}
                      aria-label="Ghi chú cho buổi tập"
                      type="text"
                      value={noteDraft}
                      onChange={(e) => setNoteDraft(e.target.value)}
                      placeholder="Ví dụ: Ngón áp út hợp âm C hơi chạm dây 1..."
                      className="min-h-10 flex-1 rounded-md border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-sm"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        await updatePracticeLogNote(log.id, noteDraft.trim());
                        setEditingNoteId(null);
                      }}
                      className="min-h-10 cursor-pointer rounded-md bg-[var(--accent-primary)] px-3.5 text-xs font-bold text-[var(--accent-on-primary)]"
                    >
                      Lưu
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingNoteId(null)}
                      className="min-h-10 cursor-pointer rounded-md border border-[var(--border-strong)] px-3 text-xs font-semibold"
                    >
                      Hủy
                    </button>
                  </div>
                ) : (
                  log.notes && (
                    <p className="mt-1.5 rounded-md bg-[var(--bg-subtle)] px-3 py-1.5 text-xs text-[var(--text-primary)]">
                      Ghi chú: {log.notes}
                    </p>
                  )
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
