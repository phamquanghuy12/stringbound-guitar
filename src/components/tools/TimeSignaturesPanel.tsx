import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { MusicNotes, Pause, Play, Playlist } from '@phosphor-icons/react';
import { JUSTIN_RE_SONG_INDEX } from '../../data/justinReSongIndex';
import { STRUMMING_PATTERNS, getStrummingPatternById } from '../../data/strummingPatterns';
import { TIME_SIGNATURES } from '../../data/timeSignatures';
import { useMetronomeEngine } from '../../hooks/useMetronomeEngine';
import type { TimeSignature } from '../../domain/types';
import { StrummingStepStrip } from '../guitar/StrummingStepStrip';

export function TimeSignaturesPanel() {
  const [activeMeter, setActiveMeter] = useState<TimeSignature>('4/4');
  const activePatternId =
    TIME_SIGNATURES.find((t) => t.id === activeMeter)?.defaultStrummingPatternId ?? 'strum-4-1';
  const [bpm, setBpm] = useState(84);

  const { isPlaying, activeStep, start, stop } = useMetronomeEngine({
    bpm,
    patternId: activePatternId,
    chordId: 'G',
    accentBeatOne: true,
    playStrumAudio: true,
  });

  const patternCounts = useMemo(() => {
    const map = new Map<TimeSignature, number>();
    for (const p of STRUMMING_PATTERNS) {
      map.set(p.timeSignature, (map.get(p.timeSignature) ?? 0) + 1);
    }
    return map;
  }, []);

  const songCounts = useMemo(() => {
    const map = new Map<TimeSignature, number>();
    for (const s of JUSTIN_RE_SONG_INDEX) {
      map.set(s.timeSignature, (map.get(s.timeSignature) ?? 0) + 1);
    }
    return map;
  }, []);

  const handlePreviewMeter = (meterId: TimeSignature) => {
    if (activeMeter === meterId && isPlaying) {
      stop();
      return;
    }
    const nextPatternId =
      TIME_SIGNATURES.find((t) => t.id === meterId)?.defaultStrummingPatternId ?? 'strum-4-1';
    setActiveMeter(meterId);
    if (!isPlaying) {
      void start(nextPatternId);
    }
  };

  return (
    <div className="space-y-5">
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
        <div>
          <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
            8 Loại Số Chỉ Nhịp (Time Signatures)
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Tìm hiểu cách đếm phách, trọng âm và mẫu quạt chuẩn cho từng loại nhịp từ 4/4, 3/4, 6/8 đến 12/8, 2/4 và nhịp lẻ 5/4.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1.5">
          <label htmlFor="ts-preview-bpm" className="text-xs font-bold text-[var(--text-secondary)]">
            BPM thử:
          </label>
          <input
            id="ts-preview-bpm"
            type="range"
            min={50}
            max={150}
            step={2}
            value={bpm}
            onChange={(e) => setBpm(Number(e.target.value))}
            className="w-24 cursor-pointer"
          />
          <span className="font-mono-num w-8 text-right text-xs font-bold text-[var(--text-primary)]">{bpm}</span>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        {TIME_SIGNATURES.map((ts) => {
          const isThisPlaying = isPlaying && activeMeter === ts.id;
          const pattern = getStrummingPatternById(ts.defaultStrummingPatternId);
          const pCount = patternCounts.get(ts.id) ?? 0;
          const sCount = songCounts.get(ts.id) ?? 0;

          return (
            <article
              key={ts.id}
              className={`flex flex-col justify-between gap-3 rounded-xl border bg-[var(--bg-surface)] p-4 ${
                isThisPlaying
                  ? 'border-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)]'
                  : 'border-[var(--border-subtle)]'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="font-mono-num flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--accent-soft)] text-lg font-black text-[var(--accent-primary)]">
                      {ts.id}
                    </div>
                    <div>
                      <h3 className="text-base font-extrabold text-[var(--text-primary)]">{ts.nameVi}</h3>
                      <p className="text-xs text-[var(--text-secondary)]">{ts.feelVi}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handlePreviewMeter(ts.id)}
                    className={`inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs font-bold ${
                      isThisPlaying
                        ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                        : 'border border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]'
                    }`}
                  >
                    {isThisPlaying ? (
                      <>
                        <Pause size={15} weight="fill" aria-hidden="true" />
                        <span>Dừng</span>
                      </>
                    ) : (
                      <>
                        <Play size={15} weight="fill" aria-hidden="true" />
                        <span>Nghe nhịp</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="rounded-lg bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--text-primary)]">
                  <span className="font-bold text-[var(--text-secondary)]">Cách đếm: </span>
                  <span className="font-mono-num font-semibold">{ts.countingVi}</span>
                </div>

                <StrummingStepStrip
                  pattern={pattern}
                  activeStep={isThisPlaying ? activeStep : -1}
                  highlightAccents
                  compact
                />

                <p className="text-xs text-[var(--text-secondary)]">
                  <strong className="text-[var(--text-primary)]">Ví dụ tiêu biểu:</strong> {ts.examplesVi.join(', ')}
                </p>
              </div>

              <div className="flex flex-wrap gap-2 border-t border-[var(--border-subtle)] pt-2.5 text-xs">
                <Link
                  to={`/tools?tab=strumming&ts=${encodeURIComponent(ts.id)}`}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 font-bold text-[var(--text-primary)] no-underline hover:border-[var(--accent-primary)]"
                >
                  <MusicNotes size={14} aria-hidden="true" />
                  <span>{pCount} mẫu quạt chả</span>
                </Link>
                <Link
                  to={`/song?ts=${encodeURIComponent(ts.id)}`}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 font-bold text-[var(--accent-primary)] no-underline hover:border-[var(--accent-primary)]"
                >
                  <Playlist size={14} aria-hidden="true" />
                  <span>{sCount > 0 ? `${sCount} bài trong tab Song` : 'Lọc trong tab Song'}</span>
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
