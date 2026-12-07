import { useState } from 'react';
import { guitarVoice } from '../../audio/guitarVoice';
import {
  getStringFretMidi,
  INTERVAL_LABELS,
  NOTE_NAMES_SHARP,
  STRING_DISPLAY_NUMBERS,
} from '../../domain/musicTheory';
import type { ChordDefinition, ScaleDefinition } from '../../domain/types';

interface FretboardProps {
  chord?: ChordDefinition | null;
  scale?: ScaleDefinition | null;
  leftHanded?: boolean;
  fretsToShow?: number;
}

const INLAY_FRETS = new Set([3, 5, 7, 9, 12]);

export function Fretboard({
  chord = null,
  scale = null,
  leftHanded = false,
  fretsToShow = 12,
}: FretboardProps) {
  const [labelMode, setLabelMode] = useState<'note' | 'interval'>('note');
  const [lastPlayed, setLastPlayed] = useState<string | null>(null);

  const rootPc = scale?.rootPitchClass ?? chord?.rootPitchClass ?? 0;
  const fretNumbers = Array.from({ length: fretsToShow + 1 }, (_, i) => i);
  const displayFrets = leftHanded ? [...fretNumbers].reverse() : fretNumbers;
  // Visually top row = String 1 (High E, index 5) down to bottom row = String 6 (Low E, index 0), standard tab view
  const displayStrings = [5, 4, 3, 2, 1, 0];

  const handlePlayNote = (stringIndex: number, fret: number) => {
    guitarVoice.pluckString(stringIndex, fret, undefined, { velocity: 0.85 });
    const midi = getStringFretMidi(stringIndex, fret);
    const note = NOTE_NAMES_SHARP[midi % 12];
    const octave = Math.floor(midi / 12) - 1;
    setLastPlayed(`Dây ${STRING_DISPLAY_NUMBERS[stringIndex]} · Ngăn ${fret} (${note}${octave})`);
  };

  return (
    <div className="w-full">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm text-[var(--text-secondary)]">
          {lastPlayed ? (
            <span>
              Đang nghe: <strong className="font-mono-num text-[var(--text-primary)]">{lastPlayed}</strong>
            </span>
          ) : (
            <span>Chạm vào bất kỳ ngăn đàn nào để nghe cao độ thực tế.</span>
          )}
        </div>
        <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-0.5">
          <button
            type="button"
            aria-pressed={labelMode === 'note'}
            onClick={() => setLabelMode('note')}
            className={`min-h-9 cursor-pointer rounded-md px-3 text-xs font-semibold transition-colors ${
              labelMode === 'note'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Tên nốt
          </button>
          <button
            type="button"
            aria-pressed={labelMode === 'interval'}
            onClick={() => setLabelMode('interval')}
            className={`min-h-9 cursor-pointer rounded-md px-3 text-xs font-semibold transition-colors ${
              labelMode === 'interval'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Bậc quãng
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[var(--border-strong)] bg-[var(--bg-fretboard)] p-3">
        <div className="min-w-[680px]">
          {/* Fret number header */}
          <div className="mb-1.5 grid grid-cols-13 text-center">
            {displayFrets.map((fret) => (
              <div
                key={`hdr-${fret}`}
                className="font-mono-num text-xs font-semibold text-[#D8C7B3]"
              >
                {fret === 0 ? 'Buông' : fret}
              </div>
            ))}
          </div>

          {/* 6 guitar strings */}
          <div className="space-y-0">
            {displayStrings.map((sIdx) => {
              const thicknessPx = 1 + (5 - sIdx) * 0.38;
              return (
                <div key={`row-${sIdx}`} className="relative grid grid-cols-13 items-center">
                  {/* Continuous metallic guitar string line */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute right-0 left-0 top-1/2 -translate-y-1/2 bg-[#CBB9A3]/75"
                    style={{ height: `${thicknessPx}px` }}
                  />

                  {displayFrets.map((fret) => {
                    const midi = getStringFretMidi(sIdx, fret);
                    const pc = midi % 12;
                    const noteName = NOTE_NAMES_SHARP[pc];
                    const interval = INTERVAL_LABELS[(pc - rootPc + 12) % 12];

                    const isChordNote = chord ? chord.frets[sIdx] === fret : false;
                    const isInScale = scale ? scale.pitchClasses.includes(pc) : false;
                    const isInScalePos =
                      scale &&
                      isInScale &&
                      fret >= scale.positionFretStart &&
                      fret <= scale.positionFretEnd;
                    const isRoot = pc === rootPc && (isChordNote || isInScale);
                    const isHighlighted = isChordNote || isInScale;

                    return (
                      <div
                        key={`cell-${sIdx}-${fret}`}
                        className={`relative flex h-10 items-center justify-center ${
                          fret === 0
                            ? leftHanded
                              ? 'border-l-4 border-[#FAF6F0]/90'
                              : 'border-r-4 border-[#FAF6F0]/90'
                            : 'border-r border-[#6B5B4E]/70'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handlePlayNote(sIdx, fret)}
                          aria-label={`Dây ${STRING_DISPLAY_NUMBERS[sIdx]} ngăn ${fret}, nốt ${noteName}`}
                          className={`relative z-10 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-xs font-bold transition-colors ${
                            isRoot
                              ? 'bg-[#F59E0B] text-[#12100E]'
                              : isChordNote || isInScalePos
                                ? 'bg-[#FAF6F0] text-[#1F1915]'
                                : isInScale
                                  ? 'border border-[#D8C7B3]/70 bg-[#3B2E26] text-[#F7F2EA]'
                                  : 'bg-transparent text-transparent hover:bg-[#FAF6F0]/18 hover:text-[#FAF6F0]'
                          }`}
                        >
                          {isHighlighted ? (labelMode === 'note' ? noteName : interval) : noteName}
                        </button>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>

          {/* Fretboard pearl inlay dots */}
          <div className="mt-1.5 grid grid-cols-13 text-center" aria-hidden="true">
            {displayFrets.map((fret) => (
              <div key={`inlay-${fret}`} className="flex h-3 items-center justify-center gap-1">
                {INLAY_FRETS.has(fret) && (
                  <svg width={fret === 12 ? 16 : 8} height={8} viewBox={fret === 12 ? '0 0 16 8' : '0 0 8 8'} aria-hidden="true">
                    <circle cx={4} cy={4} r={3} fill="var(--bg-fretboard-inlay)" />
                    {fret === 12 && <circle cx={12} cy={4} r={3} fill="var(--bg-fretboard-inlay)" />}
                  </svg>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
