import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle, Microphone, MicrophoneSlash } from '@phosphor-icons/react';
import {
  buildChordTemplate,
  matchChordFromDbSpectrum,
  StableChordDetector,
} from '../../audio/dsp/chromagramChord';
import { getChordById } from '../../data/chords';
import { useMicStream } from '../../hooks/useMicStream';

interface MicChordCheckCardProps {
  chordIds: string[];
}

export function MicChordCheckCard({ chordIds }: MicChordCheckCardProps) {
  const [selectedId, setSelectedId] = useState(chordIds[0] ?? 'A');
  const [matchedSet, setMatchedSet] = useState<string[]>([]);
  const [liveHeard, setLiveHeard] = useState<{ chordId: string; confidence: number } | null>(null);
  const mic = useMicStream(8192);
  const stableRef = useRef(new StableChordDetector(4));

  const templates = useMemo(() => {
    const poolIds = Array.from(new Set([...chordIds, 'A', 'D', 'E', 'G', 'C', 'Am', 'Em']));
    return poolIds
      .map((id) => getChordById(id))
      .filter((c): c is NonNullable<typeof c> => Boolean(c))
      .map((c) => buildChordTemplate(c));
  }, [chordIds]);

  useEffect(() => {
    if (!mic.isActive) {
      setLiveHeard(null);
      stableRef.current.reset();
      return;
    }

    let rafId = 0;
    let lastDspAt = 0;
    const loop = (now: number) => {
      if (now - lastDspAt >= 50) {
        lastDspAt = now;
        const session = mic.sessionRef.current;
        if (!session) return;
        session.analyser.getFloatFrequencyData(session.frequencyBuffer);
        const match = matchChordFromDbSpectrum(
          session.frequencyBuffer,
          session.sampleRate,
          session.analyser.fftSize,
          templates,
          {
            minConfidence: 0.72,
            minMargin: 0.03,
          },
        );
        const confirmed = stableRef.current.update(match);
        if (confirmed) {
          setLiveHeard({ chordId: confirmed.chordId, confidence: confirmed.confidence });
          if (confirmed.chordId === selectedId) {
            setMatchedSet((prev) => (prev.includes(selectedId) ? prev : [...prev, selectedId]));
          }
        }
      }
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [mic.isActive, mic.sessionRef, selectedId, templates]);

  if (chordIds.length === 0) return null;

  return (
    <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-[var(--text-primary)]">
            Kiểm tra hợp âm qua Micro (Beta — tùy chọn)
          </h3>
          <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
            Bật Micro, chọn hợp âm cần thử và rải chậm trọn vẹn trên đàn thật. Nếu phòng ồn, bạn vẫn hoàn thành bài học thủ công bình thường.
          </p>
        </div>

        <button
          type="button"
          onClick={() => (mic.isActive ? mic.stop() : void mic.start())}
          className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors ${
            mic.isActive
              ? 'border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
              : 'bg-[var(--accent-secondary)] text-white hover:opacity-90'
          }`}
        >
          {mic.isActive ? (
            <>
              <MicrophoneSlash size={18} aria-hidden="true" />
              <span>Tắt Micro</span>
            </>
          ) : (
            <>
              <Microphone size={18} aria-hidden="true" />
              <span>Bật kiểm tra Micro</span>
            </>
          )}
        </button>
      </div>

      {mic.errorVi && (
        <div
          role="alert"
          className="mt-3 rounded-lg border border-[var(--status-danger)] bg-[var(--status-danger-soft)] p-3 text-sm text-[var(--text-primary)]"
        >
          {mic.errorVi}
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {chordIds.map((cid) => {
          const isSelected = cid === selectedId;
          const isMatched = matchedSet.includes(cid);
          return (
            <button
              key={cid}
              type="button"
              aria-pressed={isSelected}
              onClick={() => setSelectedId(cid)}
              className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3.5 text-sm font-bold transition-colors ${
                isMatched
                  ? 'border-[var(--status-intune)] bg-[var(--status-intune-soft)] text-[var(--status-intune)]'
                  : isSelected
                    ? 'border-[var(--accent-primary)] bg-[var(--bg-surface)] text-[var(--accent-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
              }`}
            >
              <span>{cid}</span>
              {isMatched && <CheckCircle size={16} weight="fill" aria-hidden="true" />}
            </button>
          );
        })}

        {mic.isActive && (
          <div className="ml-auto text-sm text-[var(--text-secondary)]">
            {liveHeard ? (
              <span>
                Đang nghe thấy:{' '}
                <strong
                  className={
                    liveHeard.chordId === selectedId
                      ? 'text-[var(--status-intune)]'
                      : 'text-[var(--text-primary)]'
                  }
                >
                  {liveHeard.chordId}
                </strong>{' '}
                <span className="font-mono-num text-xs">({Math.round(liveHeard.confidence * 100)}%)</span>
              </span>
            ) : (
              <span>Hãy rải hợp âm {selectedId} rõ và vang...</span>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
