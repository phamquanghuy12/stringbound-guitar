import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Flame, FunnelX, MagnifyingGlass, MusicNotes, Playlist, Sparkle, Star } from '@phosphor-icons/react';
import { LESSONS, MODULES, MODULE_MAP, getModuleBadgeLabel } from '../data/curriculum';
import {
  type FeaturedArtistTheme,
  JUSTIN_FEATURED_ARTISTS,
  JUSTIN_MOOD_PLAYLISTS,
  JUSTIN_MOST_POPULAR_SONG_IDS,
  getJustinFeaturedArtistTheme,
  isValidJustinCollection,
} from '../data/justinCuratedCollections';
import { JUSTIN_RE_SONG_INDEX } from '../data/justinReSongIndex';
import { loadJustinReSongs } from '../data/justinSongsLoader';
import { STRUMMING_PATTERN_MAP, getStrummingPatternById } from '../data/strummingPatterns';
import { TIME_SIGNATURES, TIME_SIGNATURE_MAP } from '../data/timeSignatures';
import type { Song, TimeSignature } from '../domain/types';
import {
  summarizeBestScoresBySong,
  summarizeSongPlayCounts,
} from '../domain/analytics';
import {
  extractJustinArtists,
  extractJustinGenres,
  extractJustinModuleTags,
  extractJustinStrummingPatternIds,
  extractJustinTimeSignatures,
  filterJustinSongs,
} from '../domain/justinSongFilters';
import { useAppStore } from '../state/useAppStore';
import { EmptyState } from '../components/ui/EmptyState';
import { SongPlayCountBadge } from '../components/ui/SongPlayCountBadge';

const VALID_GRADES = new Set(['1', '2', '3']);
const PAGE_SIZE = 60;

function getFeaturedArtistPillStyle(
  artist: FeaturedArtistTheme,
  active: boolean,
  isDark: boolean,
) {
  if (active) {
    return {
      backgroundColor: artist.activeBgHex,
      borderColor: artist.activeBgHex,
      color: '#FFFFFF',
    };
  }
  return {
    backgroundColor: isDark ? artist.bgDarkHex : artist.bgLightHex,
    borderColor: isDark ? artist.borderDarkHex : artist.borderLightHex,
    color: isDark ? artist.textDarkHex : artist.textLightHex,
  };
}

export function JustinSongsPage() {
  const knownChordIds = useAppStore((s) => s.profile.knownChordIds);
  const songMastery = useAppStore((s) => s.profile.songMastery);
  const theme = useAppStore((s) => s.profile.theme);
  const songScoreRecords = useAppStore((s) => s.songScoreRecords);
  const songPlayEvents = useAppStore((s) => s.songPlayEvents);
  const [searchParams, setSearchParams] = useSearchParams();
  const [justinSongs, setJustinSongs] = useState<Song[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [retryToken, setRetryToken] = useState(0);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setLoadError(false);
    void loadJustinReSongs()
      .then((songs) => {
        if (active) {
          setJustinSongs(songs);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setLoadError(true);
          setIsLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [retryToken]);

  const filterKey = searchParams.toString();
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [filterKey]);

  const bestScoresBySong = useMemo(
    () => summarizeBestScoresBySong(songScoreRecords),
    [songScoreRecords],
  );
  const playCountsByItem = useMemo(
    () => summarizeSongPlayCounts(songPlayEvents),
    [songPlayEvents],
  );
  const justinModuleTags = useMemo(
    () => extractJustinModuleTags(justinSongs),
    [justinSongs],
  );
  const validJustinModuleTags = useMemo(
    () => new Set(justinModuleTags),
    [justinModuleTags],
  );
  const justinArtists = useMemo(() => extractJustinArtists(justinSongs), [justinSongs]);
  const validJustinArtists = useMemo(() => new Set(justinArtists), [justinArtists]);
  const justinGenres = useMemo(() => extractJustinGenres(justinSongs), [justinSongs]);
  const validJustinGenres = useMemo(() => new Set(justinGenres), [justinGenres]);
  const justinMeters = useMemo(() => extractJustinTimeSignatures(justinSongs), [justinSongs]);
  const justinStrumIds = useMemo(() => extractJustinStrummingPatternIds(justinSongs), [justinSongs]);
  const justinSongIdSet = useMemo(() => new Set(justinSongs.map((s) => s.id)), [justinSongs]);
  const artistSongCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const song of justinSongs) {
      if (!song.artist) continue;
      counts.set(song.artist, (counts.get(song.artist) ?? 0) + 1);
    }
    return counts;
  }, [justinSongs]);
  const popularSongCount = useMemo(
    () =>
      justinSongs.length === 0
        ? JUSTIN_MOST_POPULAR_SONG_IDS.length
        : JUSTIN_MOST_POPULAR_SONG_IDS.filter((id) => justinSongIdSet.has(id)).length,
    [justinSongs.length, justinSongIdSet],
  );

  const rawReadiness = searchParams.get('readiness') ?? 'all';
  const readinessFilter: 'all' | 'ready' | 'missing-one' =
    rawReadiness === 'ready' || rawReadiness === 'missing-one' ? rawReadiness : 'all';
  const rawGrade = searchParams.get('grade');
  const gradeFilter = (rawGrade && VALID_GRADES.has(rawGrade) ? rawGrade : 'all') as
    | 'all'
    | '1'
    | '2'
    | '3';
  const rawModule = searchParams.get('module');
  const moduleFilter =
    rawModule && Object.prototype.hasOwnProperty.call(MODULE_MAP, rawModule) ? rawModule : 'all';
  const rawSourceModule = searchParams.get('jgModule');
  const sourceModuleFilter =
    rawSourceModule && validJustinModuleTags.has(rawSourceModule) ? rawSourceModule : 'all';
  const rawCollection = searchParams.get('collection');
  const collectionFilter =
    rawCollection && isValidJustinCollection(rawCollection) ? rawCollection : 'all';
  const rawArtist = searchParams.get('artist');
  const artistFilter = rawArtist && validJustinArtists.has(rawArtist) ? rawArtist : 'all';
  const rawGenre = searchParams.get('genre');
  const genreFilter = rawGenre && validJustinGenres.has(rawGenre) ? rawGenre : 'all';
  const rawTs = searchParams.get('ts');
  const timeSignatureFilter: 'all' | TimeSignature =
    rawTs && Object.prototype.hasOwnProperty.call(TIME_SIGNATURE_MAP, rawTs)
      ? (rawTs as TimeSignature)
      : 'all';
  const rawStrum = searchParams.get('strum');
  const strumFilter =
    rawStrum && Object.prototype.hasOwnProperty.call(STRUMMING_PATTERN_MAP, rawStrum)
      ? rawStrum
      : 'all';
  const query = searchParams.get('q') ?? '';
  const catalogTotal = justinSongs.length > 0 ? justinSongs.length : JUSTIN_RE_SONG_INDEX.length;

  const setFilterParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all') next.delete(key);
    else next.set(key, value);

    if (key === 'grade' && value !== 'all') {
      const activeMod = next.get('module');
      if (activeMod) {
        const modObj = Object.prototype.hasOwnProperty.call(MODULE_MAP, activeMod)
          ? MODULE_MAP[activeMod]
          : undefined;
        if (!modObj || modObj.grade !== Number(value)) {
          next.delete('module');
        }
      }
    }

    setSearchParams(next, { replace: true });
  };

  const { filtered, readyCount, missingOneCount } = useMemo(
    () =>
      filterJustinSongs(justinSongs, knownChordIds, {
        readiness: readinessFilter,
        grade: gradeFilter,
        moduleId: moduleFilter,
        sourceModuleTag: sourceModuleFilter,
        collection: collectionFilter,
        artist: artistFilter,
        genre: genreFilter,
        timeSignature: timeSignatureFilter,
        strummingPatternId: strumFilter,
        style: 'all',
        query,
      }),
    [
      justinSongs,
      knownChordIds,
      readinessFilter,
      gradeFilter,
      moduleFilter,
      sourceModuleFilter,
      collectionFilter,
      artistFilter,
      genreFilter,
      timeSignatureFilter,
      strumFilter,
      query,
    ],
  );

  const hasActiveFilters =
    readinessFilter !== 'all' ||
    gradeFilter !== 'all' ||
    moduleFilter !== 'all' ||
    sourceModuleFilter !== 'all' ||
    collectionFilter !== 'all' ||
    artistFilter !== 'all' ||
    genreFilter !== 'all' ||
    timeSignatureFilter !== 'all' ||
    strumFilter !== 'all' ||
    query.trim().length > 0;

  const visibleItems = useMemo(() => filtered.slice(0, visibleCount), [filtered, visibleCount]);

  const findLessonForChord = (chordId: string) =>
    LESSONS.find((l) => l.newChordIds.includes(chordId)) ?? null;

  return (
    <div className="space-y-6">
      <header className="space-y-2 border-b border-[var(--border-subtle)] pb-5">
        <div className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-bold text-[var(--accent-primary)]">
          <Playlist size={15} weight="fill" aria-hidden="true" />
          <span>Dữ liệu JustinGuitar RE · Lọc theo Grade &amp; Module</span>
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
          Song — Kho {catalogTotal} bài hợp âm
        </h1>
        <p className="max-w-3xl text-sm text-[var(--text-secondary)]">
          Nhập độc lập {catalogTotal} bài từ <code className="font-mono-num">justin_guitar_re</code>{' '}
          (Grade 1–3, lọc sạch hợp âm tương thích với {knownChordIds.length} hợp âm bạn đã học). Bấm mở bất kỳ bài nào để tập ngay trên Chord Highway, Grid cả bài và chấm Micro realtime.
        </p>
      </header>

      {/* Curated Collections (Most Popular + Moods & Themes) & Color-Coded Featured Artists */}
      <section
        aria-label="Tuyển chọn phổ biến, chủ đề và nghệ sĩ tiêu biểu"
        className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
      >
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-[var(--text-secondary)]">
            <Flame size={15} weight="fill" className="text-[var(--accent-primary)]" aria-hidden="true" />
            <span>Nổi bật &amp; Chủ đề:</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={collectionFilter === 'popular'}
              onClick={() =>
                setFilterParam('collection', collectionFilter === 'popular' ? 'all' : 'popular')
              }
              className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-xs font-extrabold transition-colors ${
                collectionFilter === 'popular'
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                  : 'border-[var(--accent-primary)]/40 bg-[var(--accent-soft)] text-[var(--accent-primary)] hover:border-[var(--accent-primary)]'
              }`}
            >
              <Flame size={14} weight="fill" aria-hidden="true" />
              <span>Phổ biến nhất ({popularSongCount})</span>
            </button>

            {JUSTIN_MOOD_PLAYLISTS.map((mood) => {
              const cid = `mood:${mood.id}`;
              const active = collectionFilter === cid;
              const availableCount =
                justinSongs.length === 0
                  ? mood.songIds.length
                  : mood.songIds.filter((id) => justinSongIdSet.has(id)).length;
              if (justinSongs.length > 0 && availableCount === 0) return null;
              return (
                <button
                  key={mood.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilterParam('collection', active ? 'all' : cid)}
                  className={`inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-full border px-2.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-[var(--accent-secondary)] bg-[var(--accent-secondary)] text-white'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span>{mood.titleVi}</span>
                  <span className="font-mono-num opacity-75">({availableCount})</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
          <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-[var(--text-secondary)]">
            <Sparkle size={15} weight="fill" className="text-[var(--accent-primary)]" aria-hidden="true" />
            <span>Nghệ sĩ tiêu biểu (màu riêng · bấm để lọc):</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {JUSTIN_FEATURED_ARTISTS.map((artist) => {
              const active = artistFilter === artist.name;
              const isDark = theme === 'dark';
              const count = artistSongCounts.get(artist.name);
              return (
                <button
                  key={artist.name}
                  type="button"
                  aria-pressed={active}
                  style={getFeaturedArtistPillStyle(artist, active, isDark)}
                  onClick={() => setFilterParam('artist', active ? 'all' : artist.name)}
                  className="inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-full border px-3 text-xs font-bold transition-transform hover:scale-[1.02]"
                >
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: active ? '#FFFFFF' : artist.dotHex }}
                    aria-hidden="true"
                  />
                  <span>{artist.name}</span>
                  {count !== undefined && (
                    <span className="font-mono-num opacity-80">({count})</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* URL-Synced Filter Bar */}
      <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Lọc theo độ sẵn sàng hợp âm">
            {[
              { id: 'all', label: `Tất cả (${justinSongs.length})` },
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

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => setSearchParams({}, { replace: true })}
              className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs font-bold text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)]"
            >
              <FunnelX size={15} aria-hidden="true" />
              <span>Xóa bộ lọc ({filtered.length}/{justinSongs.length})</span>
            </button>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div className="relative">
            <label htmlFor="justin-songs-search" className="sr-only">
              Tìm bài hát theo tên, nghệ sĩ, thể loại hoặc hợp âm
            </label>
            <MagnifyingGlass
              size={18}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]"
            />
            <input
              id="justin-songs-search"
              type="search"
              value={query}
              onChange={(e) => setFilterParam('q', e.target.value)}
              placeholder="Tên bài, nghệ sĩ, thể loại, hợp âm..."
              className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] py-2 pl-10 pr-3 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div>
            <label htmlFor="justin-songs-artist" className="sr-only">
              Lọc theo Tác giả / Nghệ sĩ
            </label>
            <select
              id="justin-songs-artist"
              value={artistFilter}
              onChange={(e) => setFilterParam('artist', e.target.value)}
              className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm font-semibold text-[var(--text-primary)]"
            >
              <option value="all">Mọi nghệ sĩ ({justinArtists.length})</option>
              {justinArtists.map((artist) => (
                <option key={artist} value={artist}>
                  {artist}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="justin-songs-genre" className="sr-only">
              Lọc theo Thể loại (Genre)
            </label>
            <select
              id="justin-songs-genre"
              value={genreFilter}
              onChange={(e) => setFilterParam('genre', e.target.value)}
              className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm font-semibold text-[var(--text-primary)]"
            >
              <option value="all">Mọi thể loại / Genre ({justinGenres.length})</option>
              {justinGenres.map((genre) => (
                <option key={genre} value={genre}>
                  {genre}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="justin-songs-grade" className="sr-only">
              Lọc theo Grade
            </label>
            <select
              id="justin-songs-grade"
              value={gradeFilter}
              onChange={(e) => setFilterParam('grade', e.target.value)}
              className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm font-semibold text-[var(--text-primary)]"
            >
              <option value="all">Mọi Grade (1–3)</option>
              <option value="1">Grade 1 — Hợp âm mở</option>
              <option value="2">Grade 2 — Hợp âm 7, Power &amp; F</option>
              <option value="3">Grade 3 — Barre &amp; Sus/Add9</option>
            </select>
          </div>

          <div>
            <label htmlFor="justin-songs-module" className="sr-only">
              Lọc theo Module giáo trình
            </label>
            <select
              id="justin-songs-module"
              value={moduleFilter}
              onChange={(e) => setFilterParam('module', e.target.value)}
              className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm font-semibold text-[var(--text-primary)]"
            >
              <option value="all">Mọi Module ({MODULES.length})</option>
              {MODULES.filter((m) => gradeFilter === 'all' || m.grade === Number(gradeFilter)).map((m) => (
                <option key={m.id} value={m.id}>
                  G{m.grade} · {m.titleVi}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="justin-songs-tag" className="sr-only">
              Lọc theo tag Module JustinGuitar gốc
            </label>
            <select
              id="justin-songs-tag"
              value={sourceModuleFilter}
              onChange={(e) => setFilterParam('jgModule', e.target.value)}
              className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm font-semibold text-[var(--text-primary)]"
            >
              <option value="all">Tag JG Module (Tất cả)</option>
              {justinModuleTags.map((tag) => (
                <option key={tag} value={tag}>
                  Justin {tag}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="justin-songs-ts" className="sr-only">
              Lọc theo Số chỉ nhịp (Time Signature)
            </label>
            <select
              id="justin-songs-ts"
              value={timeSignatureFilter}
              onChange={(e) => setFilterParam('ts', e.target.value)}
              className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm font-semibold text-[var(--text-primary)]"
            >
              <option value="all">Mọi số chỉ nhịp ({TIME_SIGNATURES.length})</option>
              {TIME_SIGNATURES.map((ts) => (
                <option key={ts.id} value={ts.id}>
                  Nhịp {ts.id}{justinMeters.includes(ts.id) ? '' : ' (trong bài chuyển nhịp)'}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="justin-songs-strum" className="sr-only">
              Lọc theo Điệu quạt chả (Strumming Pattern)
            </label>
            <select
              id="justin-songs-strum"
              value={strumFilter}
              onChange={(e) => setFilterParam('strum', e.target.value)}
              className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm font-semibold text-[var(--text-primary)]"
            >
              <option value="all">Mọi điệu quạt ({justinStrumIds.length})</option>
              {(strumFilter !== 'all' && !justinStrumIds.includes(strumFilter)
                ? [strumFilter, ...justinStrumIds]
                : justinStrumIds
              ).map((sid) => (
                <option key={sid} value={sid}>
                  {getStrummingPatternById(sid).nameVi}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Đang tải kho bài hát">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-52 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
            />
          ))}
        </div>
      ) : loadError ? (
        <EmptyState
          title="Không tải được dữ liệu bài hát"
          description="Kiểm tra kết nối hoặc bấm thử tải lại kho bài hát vừa nhập."
          action={
            <button
              type="button"
              onClick={() => setRetryToken((v) => v + 1)}
              className="min-h-11 cursor-pointer rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-bold text-[var(--accent-on-primary)]"
            >
              Thử tải lại
            </button>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="Không có bài hát nào khớp bộ lọc"
          description={`Hãy xóa bộ lọc hoặc tìm từ khóa khác để xem đủ ${justinSongs.length} bài trong tab Song.`}
          action={
            <button
              type="button"
              onClick={() => setSearchParams({}, { replace: true })}
              className="min-h-11 cursor-pointer rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-bold text-[var(--accent-on-primary)]"
            >
              Xem toàn bộ {justinSongs.length} bài
            </button>
          }
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleItems.map(({ song, missingChords, status }, itemIndex) => {
            const stars = songMastery[song.id] ?? 0;
            const missingLesson =
              missingChords.length === 1 ? findLessonForChord(missingChords[0]) : null;
            const mod = song.moduleId ? MODULE_MAP[song.moduleId] : undefined;
            const featuredTheme = getJustinFeaturedArtistTheme(song.artist);
            const artistSelected = Boolean(song.artist && artistFilter === song.artist);
            const isDark = theme === 'dark';

            return (
              <article
                key={song.id}
                className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 transition-colors hover:border-[var(--accent-primary)]"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                    <span className="inline-flex flex-wrap items-center gap-1.5 font-semibold">
                      {collectionFilter === 'popular' && (
                        <span className="font-mono-num inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-extrabold text-[var(--accent-primary)]">
                          #{itemIndex + 1} Phổ biến
                        </span>
                      )}
                      <span>
                        Grade {song.grade}
                        {mod ? ` · ${getModuleBadgeLabel(mod)}` : ''}
                        {song.sourceModuleTag ? ` · JG ${song.sourceModuleTag}` : ''}
                      </span>
                    </span>
                    <span className="font-mono-num">
                      {song.bpm} BPM · {song.timeSignature}
                    </span>
                  </div>

                  <h2 className="mt-1.5 text-lg font-extrabold text-[var(--text-primary)]">
                    <Link
                      to={`/song/${song.id}`}
                      className="text-inherit no-underline hover:text-[var(--accent-primary)]"
                    >
                      {song.titleVi}
                    </Link>
                  </h2>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    {song.artist ? (
                      <button
                        type="button"
                        onClick={() =>
                          setFilterParam('artist', artistSelected ? 'all' : song.artist!)
                        }
                        style={
                          featuredTheme
                            ? getFeaturedArtistPillStyle(featuredTheme, artistSelected, isDark)
                            : undefined
                        }
                        className={
                          featuredTheme
                            ? 'inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold transition-colors'
                            : `cursor-pointer rounded-full px-2 py-0.5 text-xs font-semibold transition-colors ${
                                artistSelected
                                  ? 'bg-[var(--accent-secondary)] text-white'
                                  : 'bg-[var(--accent-secondary-soft)] text-[var(--accent-secondary)] hover:opacity-85'
                              }`
                        }
                      >
                        {featuredTheme && (
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{
                              backgroundColor: artistSelected ? '#FFFFFF' : featuredTheme.dotHex,
                            }}
                            aria-hidden="true"
                          />
                        )}
                        <span>{song.artist}</span>
                      </button>
                    ) : (
                      <span className="text-xs font-semibold text-[var(--accent-secondary)]">
                        JustinGuitar
                      </span>
                    )}
                  </div>
                  {song.genres && song.genres.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {song.genres.map((genre) => (
                        <button
                          key={genre}
                          type="button"
                          onClick={() => setFilterParam('genre', genreFilter === genre ? 'all' : genre)}
                          className={`cursor-pointer rounded-full px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                            genreFilter === genre
                              ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                              : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {genre}
                        </button>
                      ))}
                    </div>
                  )}
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {song.subtitleVi}
                  </p>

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
                        <Star
                          key={n}
                          size={15}
                          weight={n <= stars ? 'fill' : 'regular'}
                          aria-hidden="true"
                        />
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
                    to={`/song/${song.id}`}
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

          {visibleCount < filtered.length && (
            <div className="flex flex-col items-center gap-2 pt-2">
              <p className="font-mono-num text-xs font-semibold text-[var(--text-secondary)]">
                Đang hiển thị {visibleItems.length} / {filtered.length} bài khớp bộ lọc
              </p>
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                className="min-h-11 cursor-pointer rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 text-sm font-bold text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
              >
                Hiển thị thêm {Math.min(PAGE_SIZE, filtered.length - visibleCount)} bài
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
