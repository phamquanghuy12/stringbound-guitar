import { useId, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle,
  Copy,
  PencilSimple,
  Play,
  Plus,
  Trash,
} from '@phosphor-icons/react';
import { getChordById } from '../data/chords';
import { getRiffById, RIFFS } from '../data/riffs';
import { SONGS } from '../data/songs';
import { STRUMMING_PATTERNS } from '../data/strummingPatterns';
import { formatDurationCompact } from '../domain/analytics';
import type { PracticeRoutine, RoutineItem, RoutineItemKind } from '../domain/types';
import { useAppStore } from '../state/useAppStore';
import { getActiveRoutineItem, useRoutineSessionStore } from '../state/useRoutineSessionStore';
import { RiffTabPlayer } from '../components/guitar/RiffTabPlayer';
import { ChordPerfectPanel } from '../components/practice/ChordPerfectPanel';
import { OmcTrainerPanel } from '../components/practice/OmcTrainerPanel';
import { PracticeLogTab } from '../components/practice/PracticeLogTab';
import { MetronomePanel } from '../components/tools/MetronomePanel';

function createUniqueRoutineId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function clampMinutes(mins: number): number {
  if (!Number.isFinite(mins)) return 1;
  return Math.max(1, Math.min(30, Math.round(mins)));
}

type PracticeTab = 'routines' | 'omc' | 'chord-perfect' | 'log';
const VALID_PRACTICE_TABS: readonly PracticeTab[] = ['routines', 'omc', 'chord-perfect', 'log'];

const KIND_LABELS: Record<RoutineItemKind, string> = {
  'chord-perfect': 'Chord Perfect',
  omc: 'One-Minute Changes',
  strumming: 'Quạt nhịp / Metronome',
  song: 'Bài hát Play-Along',
  riff: 'Easy Riff (TAB)',
  free: 'Tập tự do',
};

export function PracticePage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const activeTab: PracticeTab = VALID_PRACTICE_TABS.includes(rawTab as PracticeTab)
    ? (rawTab as PracticeTab)
    : 'routines';

  const activeRoutineId = useAppStore((s) => s.profile.activeRoutineId);
  const routines = useAppStore((s) => s.routines);
  const setActiveRoutine = useAppStore((s) => s.setActiveRoutine);
  const saveRoutine = useAppStore((s) => s.saveRoutine);
  const deleteRoutine = useAppStore((s) => s.deleteRoutine);

  const urlChordA = searchParams.get('a');
  const urlChordB = searchParams.get('b');
  const resolvedOmcA = urlChordA ? getChordById(urlChordA)?.id : undefined;
  const effectiveDefaultA = resolvedOmcA ?? 'A';
  const resolvedOmcB = urlChordB ? getChordById(urlChordB)?.id : undefined;
  const validOmcA = resolvedOmcA;
  const validOmcB = resolvedOmcB && resolvedOmcB !== effectiveDefaultA ? resolvedOmcB : undefined;
  const urlPerfectChord = searchParams.get('chord');
  const validPerfectChord = urlPerfectChord ? getChordById(urlPerfectChord)?.id : undefined;

  const activeSession = useRoutineSessionStore((s) => s.activeRoutine);
  const currentItem = useRoutineSessionStore(getActiveRoutineItem);
  const lastSummary = useRoutineSessionStore((s) => s.lastSummary);
  const startSession = useRoutineSessionStore((s) => s.startSession);
  const clearSummary = useRoutineSessionStore((s) => s.clearSummary);
  const resetSession = useRoutineSessionStore((s) => s.resetSession);

  const routineNameInputId = useId();
  const [editingRoutine, setEditingRoutine] = useState<PracticeRoutine | null>(null);
  const [durationDrafts, setDurationDrafts] = useState<Record<string, string>>({});
  const [confirmDeleteRoutineId, setConfirmDeleteRoutineId] = useState<string | null>(null);
  const [isSavingRoutine, setIsSavingRoutine] = useState(false);

  const setTab = (tab: PracticeTab) => {
    setSearchParams({ tab }, { replace: true });
  };

  const seedDraftsFromRoutine = (routine: PracticeRoutine) => {
    const map: Record<string, string> = {};
    for (const item of routine.items) {
      map[item.id] = String(clampMinutes(item.durationSeconds / 60));
    }
    setDurationDrafts(map);
  };

  const handleLaunchRoutine = (routine: PracticeRoutine) => {
    void setActiveRoutine(routine.id);
    startSession(routine);
    const first = routine.items[0];
    if (first?.kind === 'song' && first.config.songId) {
      navigate(`/songs/${first.config.songId}`);
    }
  };

  const handleCreateCustomRoutine = () => {
    const fresh: PracticeRoutine = {
      id: createUniqueRoutineId('routine-custom'),
      name: 'Lịch tập cá nhân mới',
      isDefault: false,
      updatedAt: Date.now(),
      items: [
        {
          id: createUniqueRoutineId('item'),
          title: 'One-Minute Changes: G ↔ C',
          kind: 'omc',
          durationSeconds: 60,
          config: { chordIds: ['G', 'C'] },
        },
        {
          id: createUniqueRoutineId('item'),
          title: 'Tập bài: Nắng sớm đảo xanh',
          kind: 'song',
          durationSeconds: 300,
          config: { songId: 'g1-island-sunshine' },
        },
      ],
    };
    seedDraftsFromRoutine(fresh);
    setEditingRoutine(fresh);
  };

  const handleCloneRoutine = (r: PracticeRoutine) => {
    const cloned: PracticeRoutine = {
      ...structuredClone(r),
      id: createUniqueRoutineId('routine-custom'),
      name: `${r.name} (Bản sao)`,
      isDefault: false,
      moduleId: undefined,
      updatedAt: Date.now(),
    };
    seedDraftsFromRoutine(cloned);
    setEditingRoutine(cloned);
  };

  const handleSaveEditor = async () => {
    if (!editingRoutine || editingRoutine.items.length === 0 || isSavingRoutine) return;
    const cleanName = editingRoutine.name.trim();
    if (!cleanName) return;
    const cleanItems = editingRoutine.items.map((it, idx) => {
      const mins = clampMinutes(it.durationSeconds / 60);
      return {
        ...it,
        title: it.title.trim() || `Mục tập ${idx + 1}`,
        durationSeconds: mins * 60,
      };
    });
    setIsSavingRoutine(true);
    try {
      const sanitized: PracticeRoutine = {
        ...editingRoutine,
        name: cleanName,
        updatedAt: Date.now(),
        items: cleanItems,
      };
      await saveRoutine(sanitized);
      await setActiveRoutine(sanitized.id);
      setEditingRoutine(null);
      setDurationDrafts({});
    } finally {
      setIsSavingRoutine(false);
    }
  };

  const handleConfirmDeleteRoutine = async (routineId: string) => {
    if (activeSession?.id === routineId) {
      resetSession();
    }
    if (editingRoutine?.id === routineId) {
      setEditingRoutine(null);
      setDurationDrafts({});
    }
    await deleteRoutine(routineId);
    setConfirmDeleteRoutineId((curr) => (curr === routineId ? null : curr));
  };

  const updateEditorItem = (idx: number, patch: Partial<RoutineItem>) => {
    if (!editingRoutine) return;
    const next = [...editingRoutine.items];
    next[idx] = { ...next[idx], ...patch };
    setEditingRoutine({ ...editingRoutine, items: next });
  };

  const moveEditorItem = (idx: number, dir: -1 | 1) => {
    if (!editingRoutine) return;
    const target = idx + dir;
    if (target < 0 || target >= editingRoutine.items.length) return;
    const next = [...editingRoutine.items];
    const [removed] = next.splice(idx, 1);
    next.splice(target, 0, removed);
    setEditingRoutine({ ...editingRoutine, items: next });
  };

  return (
    <div className="space-y-6">
      <header className="border-b border-[var(--border-subtle)] pb-4">
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
          Trợ lý luyện tập (Practice Assistant)
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Chạy lịch tập chia giờ chuẩn JustinGuitar, đo tốc độ One-Minute Changes, luyện Chord Perfect từng dây và xem nhật ký tiến bộ.
        </p>

        {/* URL-Synced Tab Bar */}
        <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="Phân mục luyện tập">
          {(
            [
              { id: 'routines', label: 'Lịch tập & Timer' },
              { id: 'omc', label: 'One-Minute Changes' },
              { id: 'chord-perfect', label: 'Chord Perfect' },
              { id: 'log', label: 'Nhật ký & Thống kê' },
            ] as const
          ).map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.id)}
                className={`min-h-11 cursor-pointer rounded-lg border px-4 text-sm font-bold transition-colors ${
                  active
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* ==================== TAB 1: ROUTINES & ACTIVE RUNNER ==================== */}
      {activeTab === 'routines' && (
        <div className="space-y-6">
          {/* Completed Session Summary Banner */}
          {lastSummary && (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--status-intune)] bg-[var(--status-intune-soft)] p-4"
            >
              <div className="flex items-start gap-2.5">
                <CheckCircle size={22} weight="fill" className="mt-0.5 shrink-0 text-[var(--status-intune)]" aria-hidden="true" />
                <div>
                  <div className="text-sm font-bold text-[var(--text-primary)]">
                    Hoàn thành buổi tập: {lastSummary.routineName}
                  </div>
                  <div className="text-xs text-[var(--text-secondary)]">
                    Thời lượng: {formatDurationCompact(lastSummary.totalElapsedSeconds)} ({lastSummary.completedItems}/{lastSummary.totalItems} mục).{' '}
                    {lastSummary.savedToLog
                      ? 'Đã tự động lưu vào Nhật ký luyện tập.'
                      : 'Buổi tập dưới 30 giây nên không tính vào nhật ký.'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={clearSummary}
                className="min-h-9 cursor-pointer rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-bold text-[var(--text-primary)]"
              >
                Đóng
              </button>
            </div>
          )}

          {/* Active Routine Inline Drill Workspace (for chord-perfect, omc, strumming, free) */}
          {activeSession && currentItem && (
            <section
              aria-label="Khu vực thực hành mục hiện tại trong lịch tập"
              className="space-y-4 rounded-2xl border-2 border-[var(--accent-primary)] bg-[var(--bg-canvas)] p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
                <div>
                  <span className="text-xs font-bold text-[var(--accent-primary)]">Đang chạy lịch tập</span>
                  <h2 className="text-lg font-extrabold text-[var(--text-primary)]">{currentItem.title}</h2>
                </div>
                <span className="text-xs text-[var(--text-secondary)]">
                  Điều khiển tạm dừng / +1 phút / chuyển mục ở thanh nổi phía trên
                </span>
              </div>

              {currentItem.kind === 'omc' && (
                <OmcTrainerPanel
                  key={currentItem.id}
                  initialChordA={currentItem.config.chordIds?.[0] ?? 'A'}
                  initialChordB={currentItem.config.chordIds?.[1] ?? 'D'}
                  skipPracticeLog
                />
              )}

              {currentItem.kind === 'chord-perfect' && (
                <ChordPerfectPanel
                  key={currentItem.id}
                  initialChordIds={currentItem.config.chordIds ?? ['A', 'D']}
                />
              )}

              {currentItem.kind === 'strumming' && (
                <MetronomePanel
                  key={currentItem.id}
                  initialBpm={currentItem.config.bpm ?? 80}
                  initialPatternId={currentItem.config.strummingPatternId ?? 'old-faithful'}
                  initialChordId={currentItem.config.chordIds?.[0] ?? 'G'}
                />
              )}

              {currentItem.kind === 'riff' && (() => {
                const riffObj = (currentItem.config.riffId ? getRiffById(currentItem.config.riffId) : undefined) ?? RIFFS[0];
                return (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                      <span>
                        <strong>{riffObj.titleVi}</strong> — {riffObj.artistRef} ({riffObj.difficulty})
                      </span>
                      <button
                        type="button"
                        onClick={() => navigate(`/riffs/${riffObj.id}`)}
                        className="cursor-pointer font-bold text-[var(--accent-primary)] hover:underline"
                      >
                        Mở TAB toàn màn hình →
                      </button>
                    </div>
                    <RiffTabPlayer key={currentItem.id} riff={riffObj} compact />
                  </div>
                );
              })()}

              {currentItem.kind === 'song' && currentItem.config.songId && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[var(--bg-surface)] p-4">
                  <p className="text-sm text-[var(--text-primary)]">
                    Mục này là bài <strong>Play-Along toàn màn hình</strong> để bạn nhìn rõ hợp âm trên giá nhạc kèm thanh Timer nổi ở mép trên.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate(`/songs/${currentItem.config.songId}`)}
                    className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-bold text-[var(--accent-on-primary)]"
                  >
                    <Play size={16} weight="fill" aria-hidden="true" />
                    <span>Mở Play-Along toàn màn hình</span>
                  </button>
                </div>
              )}

              {currentItem.kind === 'free' && (
                <div className="rounded-xl bg-[var(--bg-surface)] p-5 text-sm text-[var(--text-secondary)]">
                  Mục luyện tập tự do — hãy tập trung vào kỹ thuật đề ra trong tiêu đề đến khi chuông hết giờ vang lên. Bạn có thể mở nhanh Tuner hoặc Metronome ở thanh trên cùng bất kỳ lúc nào.
                </div>
              )}
            </section>
          )}

          {/* Custom Routine Inline Editor */}
          {editingRoutine && (
            <section
              aria-label="Trình chỉnh sửa lịch tập cá nhân"
              className="space-y-4 rounded-2xl border border-[var(--accent-secondary)] bg-[var(--bg-surface)] p-5"
            >
              <h2 className="text-lg font-extrabold text-[var(--text-primary)]">Chỉnh sửa lịch tập cá nhân</h2>

              <div className="flex flex-col gap-1">
                <label htmlFor={routineNameInputId} className="text-xs font-bold text-[var(--text-secondary)]">
                  Tên lịch tập
                </label>
                <input
                  id={routineNameInputId}
                  type="text"
                  value={editingRoutine.name}
                  onChange={(e) => setEditingRoutine({ ...editingRoutine, name: e.target.value })}
                  className="min-h-11 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-sm font-bold text-[var(--text-primary)]"
                />
              </div>

              <div className="space-y-3">
                {editingRoutine.items.map((item, idx) => (
                  <div
                    key={item.id}
                    className="grid gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 sm:grid-cols-[1.5fr_1fr_92px_auto]"
                  >
                    <div>
                      <label htmlFor={`item-title-${idx}`} className="sr-only">
                        Tên mục tập {idx + 1}
                      </label>
                      <input
                        id={`item-title-${idx}`}
                        type="text"
                        value={item.title}
                        onChange={(e) => updateEditorItem(idx, { title: e.target.value })}
                        className="min-h-10 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 text-sm font-semibold"
                      />
                    </div>

                    <div>
                      <label htmlFor={`item-kind-${idx}`} className="sr-only">
                        Loại bài tập {idx + 1}
                      </label>
                      <select
                        id={`item-kind-${idx}`}
                        value={item.kind}
                        onChange={(e) => {
                          const nextKind = e.target.value as RoutineItemKind;
                          updateEditorItem(idx, {
                            kind: nextKind,
                            config:
                              nextKind === 'song'
                                ? { songId: SONGS[0].id }
                                : nextKind === 'riff'
                                  ? { riffId: RIFFS[0].id }
                                  : nextKind === 'strumming'
                                    ? { bpm: 80, strummingPatternId: STRUMMING_PATTERNS[0].id }
                                    : { chordIds: ['A', 'D'] },
                          });
                        }}
                        className="min-h-10 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 text-xs font-semibold"
                      >
                        {(Object.keys(KIND_LABELS) as RoutineItemKind[]).map((k) => (
                          <option key={k} value={k}>
                            {KIND_LABELS[k]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor={`item-min-${idx}`} className="sr-only">
                        Số phút cho mục {idx + 1}
                      </label>
                      <input
                        id={`item-min-${idx}`}
                        type="number"
                        min={1}
                        max={30}
                        value={durationDrafts[item.id] ?? String(clampMinutes(item.durationSeconds / 60))}
                        onChange={(e) => {
                          const raw = e.target.value;
                          setDurationDrafts((prev) => ({ ...prev, [item.id]: raw }));
                          if (raw === '') return;
                          const parsed = Number.parseFloat(raw);
                          if (Number.isFinite(parsed)) {
                            updateEditorItem(idx, { durationSeconds: clampMinutes(parsed) * 60 });
                          }
                        }}
                        onBlur={() => {
                          const clamped = clampMinutes(item.durationSeconds / 60);
                          updateEditorItem(idx, { durationSeconds: clamped * 60 });
                          setDurationDrafts((prev) => ({ ...prev, [item.id]: String(clamped) }));
                        }}
                        className="font-mono-num min-h-10 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 text-center text-sm font-bold"
                      />
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveEditorItem(idx, -1)}
                        disabled={idx === 0}
                        aria-label="Đưa mục này lên trên"
                        className="inline-flex h-10 w-9 cursor-pointer items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] disabled:opacity-40"
                      >
                        <ArrowUp size={15} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveEditorItem(idx, 1)}
                        disabled={idx === editingRoutine.items.length - 1}
                        aria-label="Đưa mục này xuống dưới"
                        className="inline-flex h-10 w-9 cursor-pointer items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] disabled:opacity-40"
                      >
                        <ArrowDown size={15} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setEditingRoutine({
                            ...editingRoutine,
                            items: editingRoutine.items.filter((_, i) => i !== idx),
                          })
                        }
                        aria-label="Xóa mục tập này"
                        className="inline-flex h-10 w-9 cursor-pointer items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--status-danger)]"
                      >
                        <Trash size={15} aria-hidden="true" />
                      </button>
                    </div>

                    {/* Linked Song selector when kind === 'song' */}
                    {item.kind === 'song' && (
                      <div className="sm:col-span-4">
                        <label htmlFor={`item-song-${idx}`} className="mr-2 text-xs font-semibold text-[var(--text-secondary)]">
                          Bài hát Play-Along:
                        </label>
                        <select
                          id={`item-song-${idx}`}
                          value={item.config.songId ?? SONGS[0].id}
                          onChange={(e) =>
                            updateEditorItem(idx, { config: { ...item.config, songId: e.target.value } })
                          }
                          className="min-h-9 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 text-xs font-semibold"
                        >
                          {SONGS.map((s) => (
                            <option key={s.id} value={s.id}>
                              Grade {s.grade} — {s.titleVi} ({s.requiredChordIds.join(', ')})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {/* Linked Easy Riff selector when kind === 'riff' */}
                    {item.kind === 'riff' && (
                      <div className="sm:col-span-4">
                        <label htmlFor={`item-riff-${idx}`} className="mr-2 text-xs font-semibold text-[var(--text-secondary)]">
                          Câu Easy Riff (TAB):
                        </label>
                        <select
                          id={`item-riff-${idx}`}
                          value={item.config.riffId ?? RIFFS[0].id}
                          onChange={(e) =>
                            updateEditorItem(idx, { config: { ...item.config, riffId: e.target.value } })
                          }
                          className="min-h-9 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 text-xs font-semibold"
                        >
                          {RIFFS.map((r) => (
                            <option key={r.id} value={r.id}>
                              Grade {r.grade} — {r.titleVi} ({r.bpm} BPM)
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const newItem: RoutineItem = {
                      id: createUniqueRoutineId('item'),
                      title: 'Mục tập mới',
                      kind: 'free',
                      durationSeconds: 180,
                      config: {},
                    };
                    setDurationDrafts((prev) => ({ ...prev, [newItem.id]: '3' }));
                    setEditingRoutine({
                      ...editingRoutine,
                      items: [...editingRoutine.items, newItem],
                    });
                  }}
                  className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-strong)] px-3 text-xs font-bold text-[var(--text-primary)]"
                >
                  <Plus size={15} aria-hidden="true" />
                  <span>Thêm mục tập</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isSavingRoutine}
                    onClick={() => {
                      setEditingRoutine(null);
                      setDurationDrafts({});
                    }}
                    className="min-h-10 cursor-pointer rounded-lg border border-[var(--border-strong)] px-4 text-sm font-semibold text-[var(--text-secondary)]"
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    disabled={editingRoutine.items.length === 0 || !editingRoutine.name.trim() || isSavingRoutine}
                    onClick={() => void handleSaveEditor()}
                    className="min-h-10 cursor-pointer rounded-lg bg-[var(--accent-primary)] px-5 text-sm font-bold text-[var(--accent-on-primary)] disabled:opacity-50"
                  >
                    Lưu lịch tập
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* Routines Library */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
              Danh sách lịch tập ({routines.length})
            </h2>
            <button
              type="button"
              onClick={handleCreateCustomRoutine}
              className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--accent-secondary)] px-4 text-xs font-bold text-white"
            >
              <Plus size={15} weight="bold" aria-hidden="true" />
              <span>Tạo lịch tập cá nhân</span>
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {routines.map((routine) => {
              const totalSec = routine.items.reduce((a, i) => a + i.durationSeconds, 0);
              const isSelected = activeRoutineId === routine.id;
              return (
                <article
                  key={routine.id}
                  className={`flex flex-col justify-between rounded-xl border p-4 ${
                    isSelected
                      ? 'border-[var(--accent-primary)] bg-[var(--bg-surface)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-extrabold text-[var(--text-primary)]">{routine.name}</h3>
                        <p className="font-mono-num mt-0.5 text-xs text-[var(--text-secondary)]">
                          {routine.items.length} mục · Tổng {formatDurationCompact(totalSec)}
                          {isSelected ? ' · Đang đặt làm lịch hôm nay' : ''}
                        </p>
                      </div>

                      <div className="flex items-center gap-1">
                        {!routine.isDefault ? (
                          confirmDeleteRoutineId === routine.id ? (
                            <>
                              <button
                                type="button"
                                onClick={() => void handleConfirmDeleteRoutine(routine.id)}
                                className="min-h-9 cursor-pointer rounded-md bg-[var(--status-danger)] px-2.5 text-xs font-bold text-white"
                              >
                                Xóa
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteRoutineId(null)}
                                className="min-h-9 cursor-pointer rounded-md border border-[var(--border-subtle)] px-2.5 text-xs font-semibold text-[var(--text-secondary)]"
                              >
                                Hủy
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  const cloned = structuredClone(routine);
                                  seedDraftsFromRoutine(cloned);
                                  setConfirmDeleteRoutineId(null);
                                  setEditingRoutine(cloned);
                                }}
                                aria-label={`Sửa lịch tập ${routine.name}`}
                                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                              >
                                <PencilSimple size={15} aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteRoutineId(routine.id)}
                                aria-label={`Xóa lịch tập ${routine.name}`}
                                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-[var(--border-subtle)] text-[var(--status-danger)]"
                              >
                                <Trash size={15} aria-hidden="true" />
                              </button>
                            </>
                          )
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleCloneRoutine(routine)}
                            aria-label={`Nhân bản và tùy chỉnh ${routine.name}`}
                            title="Nhân bản để tùy chỉnh"
                            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                          >
                            <Copy size={15} aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>

                    <ul className="mt-3 space-y-1 text-xs text-[var(--text-secondary)]">
                      {routine.items.map((it) => (
                        <li key={it.id} className="flex justify-between gap-2">
                          <span className="truncate">{it.title}</span>
                          <span className="font-mono-num shrink-0">{formatDurationCompact(it.durationSeconds)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2 border-t border-[var(--border-subtle)] pt-3">
                    <button
                      type="button"
                      onClick={() => handleLaunchRoutine(routine)}
                      className="inline-flex min-h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 text-xs font-bold text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)]"
                    >
                      <Play size={14} weight="fill" aria-hidden="true" />
                      <span>Chạy lịch tập này</span>
                    </button>
                    {!isSelected && (
                      <button
                        type="button"
                        onClick={() => void setActiveRoutine(routine.id)}
                        className="min-h-10 cursor-pointer rounded-lg border border-[var(--border-strong)] px-3 text-xs font-semibold text-[var(--text-primary)]"
                      >
                        Đặt mặc định
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== TAB 2: ONE-MINUTE CHANGES ==================== */}
      {activeTab === 'omc' && (
        <OmcTrainerPanel
          initialChordA={validOmcA}
          initialChordB={validOmcB ?? (validOmcA === 'D' ? 'A' : undefined)}
          skipPracticeLog={Boolean(activeSession)}
        />
      )}

      {/* ==================== TAB 3: CHORD PERFECT ==================== */}
      {activeTab === 'chord-perfect' && (
        <ChordPerfectPanel
          initialChordIds={validPerfectChord ? [validPerfectChord] : undefined}
        />
      )}

      {/* ==================== TAB 4: PRACTICE LOG & STATS ==================== */}
      {activeTab === 'log' && <PracticeLogTab />}
    </div>
  );
}
