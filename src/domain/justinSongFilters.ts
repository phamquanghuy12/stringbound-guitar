import { resolveJustinCollectionSongIds } from '../data/justinCuratedCollections';
import { getStrummingPatternById } from '../data/strummingPatterns';
import { evaluateSongReadiness, type SongReadiness } from './analytics';
import type { GradeId, Song, SongStyle, TimeSignature } from './types';

export interface JustinSongFilterState {
  readiness: 'all' | 'ready' | 'missing-one';
  grade: 'all' | '1' | '2' | '3';
  moduleId: string;
  sourceModuleTag: string;
  collection?: string;
  artist?: string;
  genre?: string;
  timeSignature?: 'all' | TimeSignature;
  strummingPatternId?: string;
  style: 'all' | SongStyle;
  query: string;
}

export interface JustinSongFilterResult {
  evaluated: SongReadiness[];
  filtered: SongReadiness[];
  readyCount: number;
  missingOneCount: number;
}

function parseModuleTagNumber(tag: string): number {
  const match = /(\d+)/.exec(tag);
  return match ? Number(match[1]) : Number.MAX_SAFE_INTEGER;
}

export function extractJustinModuleTags(songs: readonly Song[]): string[] {
  const unique = new Set<string>();
  for (const song of songs) {
    if (song.sourceModuleTag) unique.add(song.sourceModuleTag);
  }
  return Array.from(unique).sort(
    (a, b) => parseModuleTagNumber(a) - parseModuleTagNumber(b) || a.localeCompare(b),
  );
}

export function extractJustinArtists(songs: readonly Song[]): string[] {
  const unique = new Set<string>();
  for (const song of songs) {
    const artist = song.artist?.trim();
    if (artist) unique.add(artist);
  }
  return Array.from(unique).sort((a, b) => a.localeCompare(b));
}

export function extractJustinGenres(songs: readonly Song[]): string[] {
  const unique = new Set<string>();
  for (const song of songs) {
    for (const g of song.genres ?? []) {
      const trimmed = g.trim();
      if (trimmed) unique.add(trimmed);
    }
  }
  return Array.from(unique).sort((a, b) => a.localeCompare(b));
}

const METER_ORDER: readonly TimeSignature[] = ['4/4', '3/4', '6/8', '12/8', '2/4', '5/4', '6/4', '3/8'];

export function extractJustinTimeSignatures(songs: readonly Song[]): TimeSignature[] {
  const present = new Set<TimeSignature>();
  for (const song of songs) {
    present.add(song.timeSignature);
  }
  return METER_ORDER.filter((m) => present.has(m));
}

export function extractJustinStrummingPatternIds(songs: readonly Song[]): string[] {
  const unique = new Set<string>();
  for (const song of songs) {
    if (song.strummingPatternId) unique.add(song.strummingPatternId);
  }
  return Array.from(unique).sort((a, b) => a.localeCompare(b));
}

export function filterJustinSongs(
  songs: readonly Song[],
  knownChordIds: readonly string[],
  filters: JustinSongFilterState,
): JustinSongFilterResult {
  const evaluated = songs.map((song) => evaluateSongReadiness(song, knownChordIds));
  const readyCount = evaluated.filter((e) => e.status === 'ready').length;
  const missingOneCount = evaluated.filter((e) => e.status === 'missing-one').length;
  const q = filters.query.trim().toLowerCase();

  const artistFilter = filters.artist ?? 'all';
  const genreFilter = filters.genre ?? 'all';
  const tsFilter = filters.timeSignature ?? 'all';
  const strumFilter = filters.strummingPatternId ?? 'all';
  const collectionSongIds = resolveJustinCollectionSongIds(filters.collection);
  const collectionOrder = collectionSongIds
    ? new Map(collectionSongIds.map((id, idx) => [id, idx]))
    : null;

  const filtered = evaluated.filter((item) => {
    if (collectionOrder && !collectionOrder.has(item.song.id)) return false;
    if (filters.readiness === 'ready' && item.status !== 'ready') return false;
    if (filters.readiness === 'missing-one' && item.status !== 'missing-one') return false;
    if (filters.grade !== 'all' && item.song.grade !== (Number(filters.grade) as GradeId)) return false;
    if (filters.moduleId !== 'all' && item.song.moduleId !== filters.moduleId) return false;
    if (filters.sourceModuleTag !== 'all' && item.song.sourceModuleTag !== filters.sourceModuleTag) {
      return false;
    }
    if (artistFilter !== 'all' && item.song.artist !== artistFilter) return false;
    if (genreFilter !== 'all' && !(item.song.genres ?? []).includes(genreFilter)) return false;
    if (tsFilter !== 'all') {
      const matchesMeter =
        item.song.timeSignature === tsFilter ||
        item.song.sections.some((sec) =>
          sec.measures.some(
            (m) =>
              m.strummingPatternId !== undefined &&
              getStrummingPatternById(m.strummingPatternId).timeSignature === tsFilter,
          ),
        );
      if (!matchesMeter) return false;
    }
    if (strumFilter !== 'all') {
      const matchesStrum =
        item.song.strummingPatternId === strumFilter ||
        item.song.sections.some((sec) =>
          sec.measures.some((m) => m.strummingPatternId === strumFilter),
        );
      if (!matchesStrum) return false;
    }
    if (filters.style !== 'all' && item.song.style !== filters.style) return false;
    if (q) {
      const hay = [
        item.song.titleVi,
        item.song.artist ?? '',
        ...(item.song.genres ?? []),
        item.song.subtitleVi,
        item.song.sourceModuleTag ?? '',
        item.song.timeSignature,
        item.song.strummingPatternId,
        item.song.requiredChordIds.join(' '),
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (collectionOrder) {
    filtered.sort(
      (a, b) =>
        (collectionOrder.get(a.song.id) ?? Number.MAX_SAFE_INTEGER) -
        (collectionOrder.get(b.song.id) ?? Number.MAX_SAFE_INTEGER),
    );
  }

  return { evaluated, filtered, readyCount, missingOneCount };
}
