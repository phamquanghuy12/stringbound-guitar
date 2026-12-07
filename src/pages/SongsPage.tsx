import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Guitar, MagnifyingGlass, MusicNotes, Star } from '@phosphor-icons/react';
import { LESSONS, MODULES, MODULE_MAP, getModuleBadgeLabel } from '../data/curriculum';
import { RIFFS } from '../data/riffs';
import { SONGS } from '../data/songs';
import {
  evaluateSongReadiness,
  summarizeBestScoresBySong,
  summarizeSongPlayCounts,
} from '../domain/analytics';
import type { GradeId, SongStyle } from '../domain/types';
import { useAppStore } from '../state/useAppStore';
import { EmptyState } from '../components/ui/EmptyState';
import { SongPlayCountBadge } from '../components/ui/SongPlayCountBadge';

const STYLES: SongStyle[] = [
  'Folk / Acoustic',
  'Pop Ballad',
  'Rock / Power',
  'Blues',
  'Fingerstyle',
];

const VALID_GRADES = new Set(['1', '2', '3']);

export function SongsPage() {
  const knownChordIds = useAppStore((s) => s.profile.knownChordIds);
  const songMastery = useAppStore((s) => s.profile.songMastery);
  const songScoreRecords = useAppStore((s) => s.songScoreRecords);
  const songPlayEvents = useAppStore((s) => s.songPlayEvents);
  const [searchParams, setSearchParams] = useSearchParams();
  const bestScoresBySong = useMemo(
    () => summarizeBestScoresBySong(songScoreRecords),
    [songScoreRecords],
  );
  const playCountsByItem = useMemo(
    () => summarizeSongPlayCounts(songPlayEvents),
    [songPlayEvents],
  );

  const viewMode = searchParams.get('mode') === 'riffs' ? 'riffs' : 'songs';
  const rawReadiness = searchParams.get('readiness') ?? 'all';
  const readinessFilter: 'all' | 'ready' | 'missing-one' =
    rawReadiness === 'ready' || rawReadiness === 'missing-one' ? rawReadiness : 'all';
  const rawGrade = searchParams.get('grade');
  const gradeFilter = rawGrade && VALID_GRADES.has(rawGrade) ? rawGrade : 'all';
  const rawModule = searchParams.get('module');
  const moduleFilter = rawModule && MODULE_MAP[rawModule] ? rawModule : 'all';
  const rawStyle = searchParams.get('style');
  const styleFilter = rawStyle && (STYLES as readonly string[]).includes(rawStyle) ? rawStyle : 'all';
  const query = searchParams.get('q') ?? '';

  const setFilterParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all') next.delete(key);
    else next.set(key, value);

    // Clear incompatible module filter when changing Grade
    if (key === 'grade' && value !== 'all') {
      const activeMod = next.get('module');
      if (activeMod) {
        const modObj = MODULE_MAP[activeMod];
        if (!modObj || modObj.grade !== Number(value)) {
          next.delete('module');
        }
      }
    }

    setSearchParams(next, { replace: true });
  };

  const setViewMode = (mode: 'songs' | 'riffs') => {
    const next = new URLSearchParams(searchParams);
    if (mode === 'songs') {
      next.delete('mode');
    } else {
      next.set('mode', 'riffs');
      next.delete('readiness');
      next.delete('style');
    }
    setSearchParams(next, { replace: true });
  };

  const evaluated = useMemo(
    () => SONGS.map((song) => evaluateSongReadiness(song, knownChordIds)),
    [knownChordIds],
  );

  const readyCount = evaluated.filter((e) => e.status === 'ready').length;
  const missingOneCount = evaluated.filter((e) => e.status === 'missing-one').length;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return evaluated.filter((item) => {
      if (readinessFilter === 'ready' && item.status !== 'ready') return false;
      if (readinessFilter === 'missing-one' && item.status !== 'missing-one') return false;
      if (gradeFilter !== 'all' && item.song.grade !== (Number(gradeFilter) as GradeId)) return false;
      if (moduleFilter !== 'all' && item.song.moduleId !== moduleFilter) return false;
      if (styleFilter !== 'all' && item.song.style !== styleFilter) return false;
      if (q) {
        const hay = `${item.song.titleVi} ${item.song.subtitleVi} ${item.song.requiredChordIds.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [evaluated, readinessFilter, gradeFilter, moduleFilter, styleFilter, query]);

  const filteredRiffs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return RIFFS.filter((riff) => {
      if (gradeFilter !== 'all' && riff.grade !== (Number(gradeFilter) as GradeId)) return false;
      if (moduleFilter !== 'all' && riff.moduleId !== moduleFilter) return false;
      if (q) {
        const hay = `${riff.titleVi} ${riff.artistRef} ${riff.subtitleVi} ${riff.difficulty}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [gradeFilter, moduleFilter, query]);

  const grade1SongCount = useMemo(() => SONGS.filter((s) => s.grade === 1).length, []);
  const findLessonForChord = (chordId: string) =>
    LESSONS.find((l) => l.newChordIds.includes(chordId)) ?? null;

  return (
    <div className="space-y-6">
      <header className="space-y-4 border-b border-[var(--border-subtle)] pb-5">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            Kho bài hát &amp; Easy Riffs
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[var(--text-secondary)]">
            {viewMode === 'songs'
              ? `${SONGS.length} bài Play-Along hợp âm tích hợp nhạc đệm, Chord Highway 60fps, lời đồng bộ và chấm hợp âm Micro realtime — riêng Grade 1 phủ trọn ${grade1SongCount} bài (Module 0 → Module 7 & thinhnger last course). Tự động lọc theo ${knownChordIds.length} hợp âm bạn đã học.`
              : `${RIFFS.length} câu Easy Riffs kinh điển (Seven Nation Army, Peter Gunn, Smoke on the Water, Come As You Are...) có 6 dòng TAB tương tác kèm bật Micro chấm nốt realtime giúp rèn nhịp và độc lập ngón tay ngay từ Grade 1.`}
          </p>
        </div>

        {/* Top-level segmented mode toggle: Chord Songs vs Easy Riffs TAB */}
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Chế độ xem kho bài tập">
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'songs'}
            onClick={() => setViewMode('songs')}
            className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-4 text-sm font-bold transition-colors ${
              viewMode === 'songs'
                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
            }`}
          >
            <MusicNotes size={17} weight={viewMode === 'songs' ? 'fill' : 'regular'} aria-hidden="true" />
            <span>Bài hát hợp âm ({SONGS.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'riffs'}
            onClick={() => setViewMode('riffs')}
            className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-4 text-sm font-bold transition-colors ${
              viewMode === 'riffs'
                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
            }`}
          >
            <Guitar size={17} weight={viewMode === 'riffs' ? 'fill' : 'regular'} aria-hidden="true" />
            <span>Easy Riffs — TAB ({RIFFS.length})</span>
          </button>
        </div>
      </header>

      {/* Smart Filter Bar (URL-synced) */}
      <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
        {viewMode === 'songs' && (
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Lọc theo độ sẵn sàng hợp âm">
            {[
              { id: 'all', label: `Tất cả (${SONGS.length})` },
              { id: 'ready', label: `Chơi được ngay (${readyCount})` },
              { id: 'missing-one', label: `Thiếu 1 hợp âm (${missingOneCount})` },
            ].map((tab) => {
              const active = readinessFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilterParam('readiness', tab.id)}
                  className={`min-h-10 cursor-pointer rounded-lg border px-3.5 text-sm font-bold transition-colors ${
                    active
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        )}

        <div className={`grid gap-3 sm:grid-cols-2 ${viewMode === 'songs' ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
          <div className="relative">
            <label htmlFor="songs-search-input" className="sr-only">
              {viewMode === 'songs' ? 'Tìm bài hát theo tên hoặc hợp âm' : 'Tìm Easy Riff theo tên hoặc nghệ sĩ'}
            </label>
            <MagnifyingGlass
              size={18}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]"
            />
            <input
              id="songs-search-input"
              type="search"
              value={query}
              onChange={(e) => setFilterParam('q', e.target.value)}
              placeholder={
                viewMode === 'songs'
                  ? 'Tìm tên bài hoặc hợp âm (vd: G, Bm)...'
                  : 'Tìm riff (vd: Seven Nation Army, Smoke...)'
              }
              className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] py-2 pl-10 pr-3 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div>
            <label htmlFor="songs-grade-select" className="sr-only">
              Lọc theo cấp độ Grade
            </label>
            <select
              id="songs-grade-select"
              value={gradeFilter}
              onChange={(e) => setFilterParam('grade', e.target.value)}
              className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm font-semibold text-[var(--text-primary)]"
            >
              <option value="all">Mọi cấp độ (Grade 1–3)</option>
              <option value="1">Grade 1 — Cơ bản (Module 0–7 &amp; thinhnger last course)</option>
              <option value="2">Grade 2 — Blues &amp; F Barre</option>
              <option value="3">Grade 3 — Barre &amp; Sus/Add9</option>
            </select>
          </div>

          <div>
            <label htmlFor="songs-module-select" className="sr-only">
              Lọc theo Module
            </label>
            <select
              id="songs-module-select"
              value={moduleFilter}
              onChange={(e) => setFilterParam('module', e.target.value)}
              className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm font-semibold text-[var(--text-primary)]"
            >
              <option value="all">Mọi Module ({MODULES.length} module)</option>
              {MODULES.filter((m) => gradeFilter === 'all' || m.grade === Number(gradeFilter)).map((m) => (
                <option key={m.id} value={m.id}>
                  G{m.grade} · {m.titleVi}
                </option>
              ))}
            </select>
          </div>

          {viewMode === 'songs' && (
            <div>
              <label htmlFor="songs-style-select" className="sr-only">
                Lọc theo phong cách nhạc
              </label>
              <select
                id="songs-style-select"
                value={styleFilter}
                onChange={(e) => setFilterParam('style', e.target.value)}
                className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm font-semibold text-[var(--text-primary)]"
              >
                <option value="all">Mọi phong cách</option>
                {STYLES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Mode 1: Play-Along Chord Songs Grid */}
      {viewMode === 'songs' &&
        (filtered.length === 0 ? (
          <EmptyState
            title="Không có bài hát nào khớp bộ lọc"
            description={`Hãy xóa bộ lọc hoặc mở rộng danh sách hợp âm đã biết để xem toàn bộ ${SONGS.length} bài Play-Along.`}
            action={
              <button
                type="button"
                onClick={() => setSearchParams({}, { replace: true })}
                className="min-h-11 cursor-pointer rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-bold text-[var(--accent-on-primary)]"
              >
                Xem toàn bộ {SONGS.length} bài
              </button>
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map(({ song, missingChords, status }) => {
              const stars = songMastery[song.id] ?? 0;
              const missingLesson = missingChords.length === 1 ? findLessonForChord(missingChords[0]) : null;
              const mod = song.moduleId ? MODULE_MAP[song.moduleId] : undefined;
              return (
                <article
                  key={song.id}
                  className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 transition-colors hover:border-[var(--accent-primary)]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                      <span className="font-semibold">
                        Grade {song.grade}
                        {mod ? ` · ${getModuleBadgeLabel(mod)}` : ''} · {song.style}
                      </span>
                      <span className="font-mono-num">
                        {song.bpm} BPM · {song.timeSignature}
                      </span>
                    </div>

                    <h2 className="mt-1.5 text-lg font-extrabold text-[var(--text-primary)]">
                      <Link
                        to={`/songs/${song.id}`}
                        className="text-inherit no-underline hover:text-[var(--accent-primary)]"
                      >
                        {song.titleVi}
                      </Link>
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">{song.subtitleVi}</p>

                    {/* Required Chords Badges */}
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {song.requiredChordIds.map((cid) => {
                        const known = knownChordIds.includes(cid);
                        return (
                          <span
                            key={cid}
                            className={`font-mono-num rounded px-2 py-0.5 text-xs font-bold ${
                              known
                                ? 'bg-[var(--status-intune-soft)] text-[var(--status-intune)]'
                                : 'border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                            }`}
                          >
                            {cid}
                          </span>
                        );
                      })}
                    </div>

                    {status === 'missing-one' && missingChords[0] && (
                      <div className="mt-3 text-xs text-[var(--status-warn)]">
                        Cần thêm hợp âm <strong>{missingChords[0]}</strong>
                        {missingLesson && (
                          <>
                            {' · '}
                            <Link to={`/learn/${missingLesson.id}`} className="font-bold underline">
                              Học ngay
                            </Link>
                          </>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="inline-flex items-center gap-0.5 text-[var(--accent-primary)]"
                        aria-label={`Tự đánh giá ${stars} trên 3 sao`}
                      >
                        {[1, 2, 3].map((n) => (
                          <Star key={n} size={15} weight={n <= stars ? 'fill' : 'regular'} aria-hidden="true" />
                        ))}
                      </span>
                      <SongPlayCountBadge playCount={playCountsByItem.get(song.id)} />
                      {(() => {
                        const micBest = bestScoresBySong.get(song.id);
                        if (!micBest) return null;
                        return (
                          <span
                            title={`Thành tích Micro cao nhất: ${micBest.bestAccuracyPct}% @ ${micBest.bestTempoPercent}% tốc độ (${micBest.totalRuns} lượt)`}
                            className={`font-mono-num rounded px-1.5 py-0.5 text-[11px] font-bold ${
                              micBest.bestAccuracyPct >= 90
                                ? 'bg-[var(--status-intune-soft)] text-[var(--status-intune)]'
                                : micBest.bestAccuracyPct >= 70
                                  ? 'bg-[var(--status-warn-soft)] text-[var(--status-warn)]'
                                  : 'bg-[var(--status-danger-soft)] text-[var(--status-danger)]'
                            }`}
                          >
                            Micro {micBest.bestAccuracyPct}%
                          </span>
                        );
                      })()}
                    </div>

                    <Link
                      to={`/songs/${song.id}`}
                      className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 text-xs font-bold text-[var(--accent-on-primary)] no-underline transition-colors hover:bg-[var(--accent-primary-hover)]"
                    >
                      <MusicNotes size={15} weight="fill" aria-hidden="true" />
                      <span>Mở Play-Along</span>
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        ))}

      {/* Mode 2: Easy Riffs Interactive 6-String TAB Grid */}
      {viewMode === 'riffs' &&
        (filteredRiffs.length === 0 ? (
          <EmptyState
            title="Không tìm thấy câu Riff nào khớp bộ lọc"
            description={`Hãy xóa bộ lọc để xem trọn bộ ${RIFFS.length} câu Easy Riffs kinh điển.`}
            action={
              <button
                type="button"
                onClick={() => setSearchParams({ mode: 'riffs' }, { replace: true })}
                className="min-h-11 cursor-pointer rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-bold text-[var(--accent-on-primary)]"
              >
                Xem tất cả {RIFFS.length} Easy Riffs
              </button>
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredRiffs.map((riff) => {
              const mod = MODULE_MAP[riff.moduleId];
              return (
                <article
                  key={riff.id}
                  className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 transition-colors hover:border-[var(--accent-primary)]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                      <span className="font-semibold">
                        Grade {riff.grade}
                        {mod ? ` · ${getModuleBadgeLabel(mod)}` : ''}
                      </span>
                      <span className="font-mono-num">
                        {riff.bpm} BPM · {riff.totalBars} ô
                      </span>
                    </div>

                    <h2 className="mt-1.5 text-lg font-extrabold text-[var(--text-primary)]">
                      <Link
                        to={`/riffs/${riff.id}`}
                        className="text-inherit no-underline hover:text-[var(--accent-primary)]"
                      >
                        {riff.titleVi}
                      </Link>
                    </h2>
                    <p className="mt-0.5 text-xs font-semibold text-[var(--accent-secondary)]">{riff.artistRef}</p>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">{riff.subtitleVi}</p>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      <span className="rounded bg-[var(--accent-soft)] px-2 py-0.5 text-xs font-bold text-[var(--accent-primary)]">
                        {riff.difficulty}
                      </span>
                      <span className="font-mono-num rounded bg-[var(--bg-subtle)] px-2 py-0.5 text-xs font-semibold text-[var(--text-secondary)]">
                        {riff.notes.length} nốt TAB
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
                    <div className="flex flex-wrap items-center gap-2">
                      {(() => {
                        const playCount = playCountsByItem.get(riff.id);
                        if (playCount && playCount.total > 0) {
                          return <SongPlayCountBadge playCount={playCount} />;
                        }
                        return <span className="text-xs text-[var(--text-secondary)]">6 dòng TAB tương tác</span>;
                      })()}
                    </div>
                    <Link
                      to={`/riffs/${riff.id}`}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 text-xs font-bold text-[var(--accent-on-primary)] no-underline transition-colors hover:bg-[var(--accent-primary-hover)]"
                    >
                      <Guitar size={15} weight="fill" aria-hidden="true" />
                      <span>Tập TAB Riff</span>
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        ))}
    </div>
  );
}
