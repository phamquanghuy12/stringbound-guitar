import { getJustinReSongById } from './justinReSongs';
import { getSongById } from './songs';
import type { Song } from '../domain/types';

export function getAnySongById(id: string): Song | undefined {
  return getSongById(id) ?? getJustinReSongById(id);
}
