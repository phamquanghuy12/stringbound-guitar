import { describe, expect, it } from 'vitest';
import {
  extractNumericJustinSongId,
  getBandBackingTrack,
  getBandBackingTracksForSongId,
} from './bandBackingTracks';

describe('bandBackingTracks', () => {
  it('extracts numeric Justin song id from jg-re ids and plain numeric ids', () => {
    expect(extractNumericJustinSongId('jg-re-20015')).toBe(20015);
    expect(extractNumericJustinSongId('24')).toBe(24);
    expect(extractNumericJustinSongId('jg-re-107')).toBe(107);
    expect(extractNumericJustinSongId('g1-m1-dance-night-away')).toBeNull();
    expect(extractNumericJustinSongId('not-a-song')).toBeNull();
  });

  it('resolves band backing tracks per kind for known Justin song ids', () => {
    const backing = getBandBackingTrack(24, 'backing');
    expect(backing).not.toBeNull();
    expect(backing?.streamType).toBe('BandNoVocals');
    expect(backing?.variants.length).toBeGreaterThan(0);
    expect(backing?.variants[0].url).toContain('/Audio/24/band/no_voc/speed_');

    const vocal = getBandBackingTrack(24, 'vocal');
    expect(vocal).not.toBeNull();
    expect(vocal?.streamType).toBe('BandFull');
    expect(vocal?.variants[0].url).toContain('/Audio/24/band/voc/speed_');
  });

  it('returns undefined for kinds without a backing track', () => {
    expect(getBandBackingTrack(999999, 'backing')).toBeNull();
    expect(getBandBackingTrack(999999, 'vocal')).toBeNull();
  });

  it('looks up tracks by local song id string', () => {
    expect(getBandBackingTracksForSongId('jg-re-20015')?.backing?.songId).toBe(20015);
    expect(getBandBackingTracksForSongId('jg-re-20015')?.vocal?.songId).toBe(20015);
    expect(getBandBackingTracksForSongId('does-not-exist')).toBeNull();
  });
});
