import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MagnifyingGlass, Metronome, MusicNotes, Pause, Play } from '@phosphor-icons/react';
import { CHORDS } from '../../data/chords';
import { STRUMMING_PATTERNS } from '../../data/strummingPatterns';
import { TIME_SIGNATURES } from '../../data/timeSignatures';
import { useMetronomeEngine } from '../../hooks/useMetronomeEngine';
import type { TimeSignature } from '../../domain/types';
import { StrummingStepStrip } from '../guitar/StrummingStepStrip';

export function StrummingPatternsPanel() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTs = searchParams.get('ts');
  const validMeters = useMemo(() => new Set<string>(TIME_SIGNATURES.map((t) => t.id)), []);
  const meterFilter: 'all' | TimeSignature =
    initialTs && validMeters.has(initialTs) ? (initialTs as TimeSignature) : 'all';

  const [query, setQuery] = useState('');
  const [bpm, setBpm] = useState(84);
  const [demoChordId, setDemoChordId] = useState<string>('G');
  const [activePatternId, setActivePatternId] = useState<string>('strum-8-1');
  const [isUserPlaying, setIsUserPlaying] = useState(false);

  const { isPlaying, activeStep, start, stop } = useMetronomeEngine({
    bpm,
    patternId: activePatternId,
    chordId: demoChordId || null,
    accentBeatOne: true,
    playStrumAudio: true,
  });

  const handleTogglePatternPreview = (pid: string) => {
    if (activePatternId === pid && isPlaying) {
      stop();
      setIsUserPlaying(false);
      return;
    }
    setActivePatternId(pid);
    setIsUserPlaying(true);
    if (!isPlaying) {
      void start(pid);
    }
  };

  const setMeterFilter = (nextTs: 'all' | TimeSignature) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', 'strumming');
    if (nextTs === 'all') next.delete('ts');
    else next.set('ts', nextTs);
    setSearchParams(next, { replace: true });
  };

  const meterCounts = useMemo(() => {
    const map = new Map<TimeSignature, number>();
    for (const p of STRUMMING_PATTERNS) {
      map.set(p.timeSignature, (map.get(p.timeSignature) ?? 0) + 1);
    }
    return map;
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return STRUMMING_PATTERNS.filter((p) => {
      if (meterFilter !== 'all' && p.timeSignature !== meterFilter) return false;
      if (q && !`${p.id} ${p.nameVi} ${p.descriptionVi} ${p.timeSignature}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [meterFilter, query]);

  return (
    <div className="space-y-5">
      {/* Shared Audition Controls */}
      <section className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
              Kho {STRUMMING_PATTERNS.length} Điệu Quạt Chả (Strumming Patterns)
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Bao gồm 12 mẫu cốt lõi, toàn bộ 44 điệu quạt từ giáo trình JustinGuitar và 5 mẫu chuẩn theo nhịp lẻ/phức.
            </p>
          </div>
          {isPlaying && (
            <button
              type="button"
              onClick={() => {
                stop();
                setIsUserPlaying(false);
              }}
              className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 text-xs font-bold text-[var(--accent-on-primary)]"
            >
              <Pause size={15} weight="fill" aria-hidden="true" />
              <span>Dừng phát ({activePatternId})</span>
            </button>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="relative">
            <label htmlFor="strum-search" className="sr-only">
              Tìm điệu quạt chả
            </label>
            <MagnifyingGlass
              size={16}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]"
            />
            <input
              id="strum-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm tên mẫu (vd: Old Faithful, 16ths, Reggae...)"
              className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] pl-9 pr-3 text-sm"
            />
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3">
            <label htmlFor="strum-preview-bpm" className="text-xs font-bold text-[var(--text-secondary)]">
              BPM:
            </label>
            <input
              id="strum-preview-bpm"
              type="range"
              min={50}
              max={160}
              step={2}
              value={bpm}
              onChange={(e) => setBpm(Number(e.target.value))}
              className="w-full cursor-pointer"
            />
            <span className="font-mono-num w-9 text-right text-xs font-bold text-[var(--text-primary)]">{bpm}</span>
          </div>

          <div>
            <label htmlFor="strum-preview-chord" className="sr-only">
              Chọn hợp âm nghe thử
            </label>
            <select
              id="strum-preview-chord"
              value={demoChordId}
              onChange={(e) => setDemoChordId(e.target.value)}
              className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm font-semibold"
            >
              <option value="">Chỉ quạt câm (Mute)</option>
              {CHORDS.slice(0, 38).map((c) => (
                <option key={c.id} value={c.id}>
                  Hợp âm thử: {c.symbol}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Lọc theo số chỉ nhịp">
          <button
            type="button"
            aria-pressed={meterFilter === 'all'}
            onClick={() => setMeterFilter('all')}
            className={`min-h-9 cursor-pointer rounded-lg border px-3 text-xs font-bold ${
              meterFilter === 'all'
                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
            }`}
          >
            Tất cả ({STRUMMING_PATTERNS.length})
          </button>
          {TIME_SIGNATURES.map((ts) => {
            const count = meterCounts.get(ts.id) ?? 0;
            if (count === 0) return null;
            const active = meterFilter === ts.id;
            return (
              <button
                key={ts.id}
                type="button"
                aria-pressed={active}
                onClick={() => setMeterFilter(ts.id)}
                className={`font-mono-num min-h-9 cursor-pointer rounded-lg border px-3 text-xs font-bold ${
                  active
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                {ts.id} ({count})
              </button>
            );
          })}
        </div>
      </section>

      {/* Pattern Cards */}
      <div className="grid gap-4 lg:grid-cols-2">
        {filtered.map((p) => {
          const isThisPlaying = isPlaying && isUserPlaying && activePatternId === p.id;
          return (
            <article
              key={p.id}
              className={`flex flex-col justify-between gap-3 rounded-xl border bg-[var(--bg-surface)] p-4 ${
                isThisPlaying
                  ? 'border-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)]'
                  : 'border-[var(--border-subtle)]'
              }`}
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-[var(--text-primary)]">{p.nameVi}</h3>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-[var(--text-secondary)]">
                      <span className="font-mono-num rounded bg-[var(--accent-soft)] px-2 py-0.5 text-[var(--accent-primary)]">
                        {p.timeSignature}
                      </span>
                      <span className="rounded bg-[var(--bg-subtle)] px-2 py-0.5">
                        {p.beatsPerBar} phách · {p.steps.length} bước
                      </span>
                      {p.shuffleRatio && (
                        <span className="rounded bg-[var(--bg-subtle)] px-2 py-0.5">Swing / Shuffle</span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleTogglePatternPreview(p.id)}
                    className={`inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-colors ${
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
                        <span>Nghe thử</span>
                      </>
                    )}
                  </button>
                </div>

                <StrummingStepStrip
                  pattern={p}
                  activeStep={isThisPlaying ? activeStep : -1}
                  highlightAccents
                  compact
                />

                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{p.descriptionVi}</p>
              </div>

              <div className="flex flex-wrap gap-2 border-t border-[var(--border-subtle)] pt-2.5 text-xs">
                <Link
                  to={`/tools?tab=metronome&pattern=${encodeURIComponent(p.id)}`}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 font-bold text-[var(--text-primary)] no-underline hover:border-[var(--accent-primary)]"
                >
                  <Metronome size={14} aria-hidden="true" />
                  <span>Mở trong Metronome</span>
                </Link>
                <Link
                  to={`/song?strum=${encodeURIComponent(p.id)}`}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 font-bold text-[var(--accent-primary)] no-underline hover:border-[var(--accent-primary)]"
                >
                  <MusicNotes size={14} aria-hidden="true" />
                  <span>Tìm bài dùng mẫu này</span>
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
