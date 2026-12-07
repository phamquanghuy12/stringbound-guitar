import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle, MagnifyingGlass, MusicNotes } from '@phosphor-icons/react';
import { CHORD_COLLECTIONS } from '../../data/chordCollections';
import { getChordById } from '../../data/chords';
import type { ChordCollection } from '../../domain/types';
import { useAppStore } from '../../state/useAppStore';
import { ChordDiagram } from '../guitar/ChordDiagram';

const TYPE_LABELS: Record<ChordCollection['exerciseType'], string> = {
  ChordPerfect: 'Chord Perfect (Bấm sạch từng dây)',
  OneMinuteChanges: 'One Minute Changes (Chuyển nhanh 1 phút)',
  PerfectFastChanges: 'Perfect Fast Changes (Nhanh & chuẩn)',
  ChordStudy: 'Chord Study (Khám phá thế bấm)',
};

export function ChordCollectionsPanel() {
  const knownChordIds = useAppStore((s) => s.profile.knownChordIds);
  const leftHanded = useAppStore((s) => s.profile.leftHanded);
  const toggleKnownChord = useAppStore((s) => s.toggleKnownChord);

  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | ChordCollection['exerciseType']>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CHORD_COLLECTIONS.filter((col) => {
      if (typeFilter !== 'all' && col.exerciseType !== typeFilter) return false;
      if (q) {
        const hay = `${col.titleVi} ${col.titleEn} ${col.descriptionVi} ${col.chordIds.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [query, typeFilter]);

  return (
    <div className="space-y-5">
      <section className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
        <div>
          <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
            {CHORD_COLLECTIONS.length} Bộ Luyện Hợp Âm (Chord Collections)
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Tổng hợp toàn bộ bài luyện Chord Perfect, One Minute Changes, Slash Chords và Chord Cheats từ giáo trình JustinGuitar.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="relative">
            <label htmlFor="collections-search" className="sr-only">
              Tìm bộ hợp âm
            </label>
            <MagnifyingGlass
              size={16}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]"
            />
            <input
              id="collections-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm tên bộ hoặc hợp âm (vd: Slash, Sus, Fmaj7, D/F#...)"
              className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] pl-9 pr-3 text-sm"
            />
          </div>

          <div>
            <label htmlFor="collections-type-filter" className="sr-only">
              Lọc theo dạng bài luyện
            </label>
            <select
              id="collections-type-filter"
              value={typeFilter}
              onChange={(e) =>
                setTypeFilter(e.target.value as 'all' | ChordCollection['exerciseType'])
              }
              className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm font-semibold"
            >
              <option value="all">Tất cả dạng luyện ({CHORD_COLLECTIONS.length} bộ)</option>
              {(Object.keys(TYPE_LABELS) as ChordCollection['exerciseType'][]).map((k) => (
                <option key={k} value={k}>
                  {TYPE_LABELS[k]}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <div className="space-y-4">
        {filtered.map((col) => {
          const resolvedItems = col.chordIds
            .map((rawId) => ({ rawId, chord: getChordById(rawId) }))
            .filter((item): item is { rawId: string; chord: NonNullable<typeof item.chord> } => Boolean(item.chord));

          const uniqueCanonical = Array.from(new Set(resolvedItems.map((x) => x.chord.id)));
          const knownCount = uniqueCanonical.filter((cid) => knownChordIds.includes(cid)).length;

          return (
            <article
              key={col.id}
              className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-bold text-[var(--accent-primary)]">
                      {col.gradeLabel}
                    </span>
                    <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)]">
                      {col.exerciseType}
                    </span>
                    <span className="font-mono-num text-[11px] font-bold text-[var(--text-secondary)]">
                      Đã biết {knownCount}/{uniqueCanonical.length}
                    </span>
                  </div>
                  <h3 className="mt-1 text-base font-extrabold text-[var(--text-primary)]">{col.titleVi}</h3>
                  <p className="text-xs text-[var(--text-secondary)]">{col.descriptionVi}</p>
                </div>

                {uniqueCanonical.length >= 2 && (
                  <Link
                    to="/practice?tab=omc"
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs font-bold text-[var(--accent-primary)] no-underline hover:border-[var(--accent-primary)]"
                  >
                    <span>Luyện OMC</span>
                  </Link>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
                {resolvedItems.map(({ rawId, chord }) => {
                  const isKnown = knownChordIds.includes(chord.id);
                  const flippedVariant = rawId.replace(/^([^-]+)\/(.+)-(var\d+)$/, '$1-$3/$2');
                  const matchedVoicing =
                    rawId !== chord.id
                      ? chord.alternateVoicings?.find(
                          (v) => v.id === rawId || v.id === flippedVariant,
                        )
                      : undefined;
                  const displayedChord = matchedVoicing
                    ? {
                        ...chord,
                        frets: matchedVoicing.frets,
                        fingers: matchedVoicing.fingers,
                        baseFret: matchedVoicing.baseFret,
                        barres: matchedVoicing.barres,
                      }
                    : chord;
                  const toolsHref = matchedVoicing
                    ? `/tools?tab=chords&chord=${encodeURIComponent(chord.id)}&voicing=${encodeURIComponent(matchedVoicing.id)}`
                    : `/tools?tab=chords&chord=${encodeURIComponent(chord.id)}`;
                  return (
                    <div
                      key={`${col.id}-${rawId}`}
                      className="flex flex-col items-center justify-between gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/50 p-2"
                    >
                      <Link
                        to={toolsHref}
                        className="flex flex-col items-center no-underline"
                        title={`Xem chi tiết ${rawId} trên cần đàn`}
                      >
                        <span className="font-mono-num text-xs font-extrabold text-[var(--text-primary)]">
                          {rawId}
                        </span>
                        <ChordDiagram
                          chord={displayedChord}
                          size="sm"
                          leftHanded={leftHanded}
                          showTitle={false}
                        />
                      </Link>

                      <div className="flex w-full items-center justify-between gap-1">
                        <button
                          type="button"
                          onClick={() => void toggleKnownChord(chord.id)}
                          aria-pressed={isKnown}
                          title={isKnown ? 'Bỏ đánh dấu đã biết' : 'Đánh dấu đã biết hợp âm này'}
                          className={`inline-flex min-h-10 flex-1 cursor-pointer items-center justify-center gap-1 rounded px-1.5 text-[11px] font-bold ${
                            isKnown
                              ? 'bg-[var(--status-intune-soft)] text-[var(--status-intune)]'
                              : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)]'
                          }`}
                        >
                          <CheckCircle size={13} weight={isKnown ? 'fill' : 'regular'} aria-hidden="true" />
                          <span>{isKnown ? 'Đã biết' : 'Đánh dấu'}</span>
                        </button>
                        <Link
                          to={`/song?q=${encodeURIComponent(chord.id)}`}
                          aria-label={`Tìm bài hát có hợp âm ${chord.symbol}`}
                          title={`Tìm bài có hợp âm ${chord.symbol}`}
                          className="inline-flex min-h-10 min-w-10 items-center justify-center rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 text-xs font-bold text-[var(--accent-primary)] no-underline hover:border-[var(--accent-primary)]"
                        >
                          <MusicNotes size={14} aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
