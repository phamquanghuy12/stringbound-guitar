import { describe, expect, it } from 'vitest';
import { CHORDS, CHORD_ALIAS_MAP, CHORD_MAP, CORE_CHORDS, getChordById } from './chords';
import { CHORD_COLLECTIONS } from './chordCollections';

describe('expanded MusicXML chord catalog & chord collections', () => {
  it('keeps all 38 CORE_CHORDS intact at the start and adds extended chords up to 125+', () => {
    expect(CORE_CHORDS).toHaveLength(38);
    expect(CHORDS.length).toBeGreaterThanOrEqual(125);
    expect(CHORDS.slice(0, 38).map((c) => c.id)).toEqual(CORE_CHORDS.map((c) => c.id));
  });

  it('parses XML <degree> chords without overwriting base triads, thumb finger 5, A7sus4, and barre/slash chords', () => {
    for (const id of ['Fadd9', 'Gadd9', 'Dadd9', 'Cadd2/B', 'A7sus4', 'Bb', 'Eb', 'Ab', 'Db', 'F#', 'Cm', 'C', 'F', 'G', 'D']) {
      expect(CHORD_MAP[id], `missing ${id}`).toBeDefined();
    }
    expect(CHORD_MAP['F'].id).toBe('F');
    expect(CHORD_MAP['Fadd9'].symbol).toBe('Fadd9');
    expect(CHORD_MAP['Cadd2/B'].symbol).toBe('Cadd2/B');
    expect(CHORD_MAP['D/F#'].fingers[0]).toBe(5);
  });

  it('resolves aliases safely including Emin7 -> Em7, X/Bass-varN -> X/Bass, and blocks prototype keys', () => {
    expect(CHORD_ALIAS_MAP['Emin7']).toBe('Em7');
    expect(getChordById('Emin7')?.id).toBe('Em7');
    const dfSharpVar1 = getChordById('D/F#-var1');
    expect(dfSharpVar1?.id).toBe('D/F#');
    expect(dfSharpVar1?.alternateVoicings?.some((v) => v.id === 'D-var1/F#' || v.id === 'D/F#-var1')).toBe(true);
    expect(getChordById('D-var1/F#')?.id).toBe('D/F#');
    expect(getChordById('toString')).toBeUndefined();
    expect(getChordById('__proto__')).toBeUndefined();
    const a7s4 = getChordById('A7sus4');
    expect(a7s4?.alternateVoicings?.some((v) => v.id === 'A7sus4-var1')).toBe(false);
    expect(a7s4?.alternateVoicings?.some((v) => v.id === 'A7sus4-var2')).toBe(true);
  });

  it('imports all 22+ JustinGuitar chord collections with resolvable chordIds', () => {
    expect(CHORD_COLLECTIONS.length).toBeGreaterThanOrEqual(22);
    for (const collection of CHORD_COLLECTIONS) {
      expect(collection.chordIds.length).toBeGreaterThan(0);
      for (const cid of collection.chordIds) {
        expect(getChordById(cid), `unresolved chord ${cid} in collection ${collection.id}`).toBeDefined();
      }
    }
  });
});
