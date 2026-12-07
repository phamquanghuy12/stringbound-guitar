import { getJustinReSongMeta, isJustinReSongId } from './justinReSongIndex';
import { getLoadedJustinReSongById, loadJustinReSongs } from './justinSongsLoader';
import { getSongById } from './songs';
import { getStrummingCourseSongById } from './strummingCourse';
import type { Song, SongCatalogIndexEntry } from '../domain/types';

export function getAnySongById(id: string): Song | undefined {
  return getSongById(id) ?? getStrummingCourseSongById(id) ?? getLoadedJustinReSongById(id);
}

export function getAnySongMetaById(id: string): Song | SongCatalogIndexEntry | undefined {
  return getSongById(id) ?? getStrummingCourseSongById(id) ?? getJustinReSongMeta(id);
}

export async function resolveAnySongAsync(id: string): Promise<Song | undefined> {
  const sync = getAnySongById(id);
  if (sync) return sync;
  if (!isJustinReSongId(id)) return undefined;
  await loadJustinReSongs();
  return getLoadedJustinReSongById(id);
}
