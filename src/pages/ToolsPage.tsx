import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle, MagnifyingGlass, SpeakerHigh } from '@phosphor-icons/react';
import { guitarVoice } from '../audio/guitarVoice';
import { CHORDS, CHORD_MAP } from '../data/chords';
import { SCALES } from '../domain/musicTheory';
import type { ChordCategory } from '../domain/types';
import { useAppStore } from '../state/useAppStore';
import { ChordDiagram } from '../components/guitar/ChordDiagram';
import { Fretboard } from '../components/guitar/Fretboard';
import { MetronomePanel } from '../components/tools/MetronomePanel';
import { TunerPanel } from '../components/tools/TunerPanel';

type ToolsTab = 'tuner' | 'metronome' | 'chords';
const VALID_TOOLS_TABS: readonly ToolsTab[] = ['tuner', 'metronome', 'chords'];

const CATEGORY_LABELS: Record<ChordCategory, string> = {
  'open-major': 'Mở Trưởng',
  'open-minor': 'Mở Thứ',
  dominant7: 'Hợp âm 7',
  maj7: 'Maj7 / Min7',
  power: 'Power Chord',
  barre: 'Hợp âm Chặn (Barre)',
  'sus-add9': 'Sus & Add9',
  slash: 'Đảo bass (Slash)',
};

export function ToolsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const activeTab: ToolsTab = VALID_TOOLS_TABS.includes(rawTab as ToolsTab)
    ? (rawTab as ToolsTab)
    : 'tuner';

  const knownChordIds = useAppStore((s) => s.profile.knownChordIds);
  const leftHanded = useAppStore((s) => s.profile.leftHanded);
  const toggleKnownChord = useAppStore((s) => s.toggleKnownChord);

  const [categoryFilter, setCategoryFilter] = useState<'all' | ChordCategory>('all');
  const [chordQuery, setChordQuery] = useState('');
  const [selectedChordId, setSelectedChordId] = useState('A');
  const [fretboardMode, setFretboardMode] = useState<'chord' | 'scale'>('chord');
  const [selectedScaleId, setSelectedScaleId] = useState(SCALES[0].id);

  const setTab = (tab: ToolsTab) => {
    setSearchParams({ tab }, { replace: true });
  };

  const filteredChords = useMemo(() => {
    const q = chordQuery.trim().toLowerCase();
    return CHORDS.filter((c) => {
      if (categoryFilter !== 'all' && c.category !== categoryFilter) return false;
      if (q && !`${c.symbol} ${c.nameVi}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [categoryFilter, chordQuery]);

  const activeChord = CHORD_MAP[selectedChordId] ?? CHORDS[0];
  const activeScale = SCALES.find((s) => s.id === selectedScaleId) ?? SCALES[0];
  const isKnown = knownChordIds.includes(activeChord.id);

  return (
    <div className="space-y-6">
      <header className="border-b border-[var(--border-subtle)] pb-4">
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
          Bộ công cụ Guitar
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Chromatic Tuner qua micro, Metronome kèm mẫu quạt chả, và Kho 38 hợp âm kết nối trực tiếp cần đàn 12 ngăn tương tác.
        </p>

        <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="Chọn công cụ guitar">
          {(
            [
              { id: 'tuner', label: 'Máy lên dây (Tuner)' },
              { id: 'metronome', label: 'Metronome & Nhịp quạt' },
              { id: 'chords', label: 'Kho hợp âm & Cần đàn' },
            ] as const
          ).map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.id)}
                className={`min-h-11 cursor-pointer rounded-lg border px-4 text-sm font-bold transition-colors ${
                  active
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </header>

      {activeTab === 'tuner' && <TunerPanel />}

      {activeTab === 'metronome' && <MetronomePanel />}

      {activeTab === 'chords' && (
        <div className="space-y-6">
          {/* Inspector Stage: Selected Chord Diagram + Tips + Full 12-Fret Fretboard */}
          <section className="grid gap-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:grid-cols-[auto_1fr]">
            <div className="flex flex-col items-center">
              <ChordDiagram
                chord={activeChord}
                size="lg"
                leftHanded={leftHanded}
                showStrumButton
              />
            </div>

            <div className="flex min-w-0 flex-col justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-xl font-extrabold text-[var(--text-primary)]">
                      {activeChord.symbol} — {activeChord.nameVi}
                    </h2>
                    <p className="mt-0.5 text-xs font-semibold text-[var(--text-secondary)]">
                      Grade {activeChord.grade} · {CATEGORY_LABELS[activeChord.category]}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        guitarVoice.strumChord(activeChord.frets, undefined, { direction: 'down', velocity: 0.88 })
                      }
                      className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 text-xs font-bold text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)]"
                    >
                      <SpeakerHigh size={16} aria-hidden="true" />
                      <span>Rải hợp âm</span>
                    </button>

                    <button
                      type="button"
                      aria-pressed={isKnown}
                      onClick={() => void toggleKnownChord(activeChord.id)}
                      className={`inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border px-3.5 text-xs font-bold transition-colors ${
                        isKnown
                          ? 'border-[var(--status-intune)] bg-[var(--status-intune-soft)] text-[var(--status-intune)]'
                          : 'border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                      }`}
                    >
                      <CheckCircle size={16} weight={isKnown ? 'fill' : 'regular'} aria-hidden="true" />
                      <span>{isKnown ? 'Đã biết hợp âm này' : 'Đánh dấu đã biết'}</span>
                    </button>
                  </div>
                </div>

                <p className="mt-3 rounded-lg bg-[var(--bg-subtle)] p-3.5 text-sm leading-relaxed text-[var(--text-primary)]">
                  {activeChord.tipsVi}
                </p>
              </div>

              {/* Fretboard Mode Switcher (Chord voicing vs Scale explorer) */}
              <div className="space-y-3 border-t border-[var(--border-subtle)] pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-0.5">
                    <button
                      type="button"
                      aria-pressed={fretboardMode === 'chord'}
                      onClick={() => setFretboardMode('chord')}
                      className={`min-h-9 cursor-pointer rounded-md px-3 text-xs font-bold ${
                        fretboardMode === 'chord'
                          ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                          : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      Cần đàn: Hợp âm {activeChord.symbol}
                    </button>
                    <button
                      type="button"
                      aria-pressed={fretboardMode === 'scale'}
                      onClick={() => setFretboardMode('scale')}
                      className={`min-h-9 cursor-pointer rounded-md px-3 text-xs font-bold ${
                        fretboardMode === 'scale'
                          ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                          : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      Cần đàn: Âm giai (Scales)
                    </button>
                  </div>

                  {fretboardMode === 'scale' && (
                    <div className="flex items-center gap-2">
                      <label htmlFor="scale-explorer-select" className="sr-only">
                        Chọn âm giai hiển thị trên cần đàn
                      </label>
                      <select
                        id="scale-explorer-select"
                        value={selectedScaleId}
                        onChange={(e) => setSelectedScaleId(e.target.value)}
                        className="min-h-9 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 text-xs font-bold"
                      >
                        {SCALES.map((sc) => (
                          <option key={sc.id} value={sc.id}>
                            {sc.nameVi}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                <Fretboard
                  chord={fretboardMode === 'chord' ? activeChord : null}
                  scale={fretboardMode === 'scale' ? activeScale : null}
                  leftHanded={leftHanded}
                />
              </div>
            </div>
          </section>

          {/* Filterable 38-Chord Grid */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative min-w-56 flex-1">
                <label htmlFor="chord-lib-search" className="sr-only">
                  Tìm kiếm hợp âm
                </label>
                <MagnifyingGlass
                  size={17}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]"
                />
                <input
                  id="chord-lib-search"
                  type="search"
                  value={chordQuery}
                  onChange={(e) => setChordQuery(e.target.value)}
                  placeholder="Tìm hợp âm (vd: Am, F, Cadd9, Bm)..."
                  className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] pl-9 pr-3 text-sm"
                />
              </div>

              <div>
                <label htmlFor="chord-cat-filter" className="sr-only">
                  Lọc loại hợp âm
                </label>
                <select
                  id="chord-cat-filter"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value as 'all' | ChordCategory)}
                  className="min-h-11 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm font-semibold"
                >
                  <option value="all">Tất cả 38 hợp âm</option>
                  {(Object.keys(CATEGORY_LABELS) as ChordCategory[]).map((cat) => (
                    <option key={cat} value={cat}>
                      {CATEGORY_LABELS[cat]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-8">
              {filteredChords.map((c) => {
                const selected = c.id === activeChord.id;
                const known = knownChordIds.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      setSelectedChordId(c.id);
                      setFretboardMode('chord');
                    }}
                    className={`flex min-h-14 cursor-pointer flex-col items-center justify-center rounded-xl border px-2 py-2 transition-colors ${
                      selected
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <span className="font-mono-num text-base font-extrabold">{c.symbol}</span>
                    <span
                      className={`text-[10px] font-semibold ${
                        known ? 'text-[var(--status-intune)]' : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {known ? 'Đã biết' : `Grade ${c.grade}`}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
