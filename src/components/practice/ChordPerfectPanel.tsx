import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowClockwise,
  CheckCircle,
  FastForward,
  Microphone,
  MicrophoneSlash,
  SpeakerHigh,
} from '@phosphor-icons/react';
import { ensureAudioReady } from '../../audio/audioContext';
import {
  SequentialStringChecker,
  type SequentialCheckSnapshot,
} from '../../audio/dsp/sequentialStringCheck';
import { detectPitchYIN } from '../../audio/dsp/yinPitch';
import { guitarVoice } from '../../audio/guitarVoice';
import { CHORDS, getChordById } from '../../data/chords';
import { useMicStream } from '../../hooks/useMicStream';
import { useAppStore } from '../../state/useAppStore';
import { ChordDiagram } from '../guitar/ChordDiagram';

interface ChordPerfectPanelProps {
  initialChordIds?: string[];
}

export function ChordPerfectPanel({ initialChordIds = ['A', 'D'] }: ChordPerfectPanelProps) {
  const leftHanded = useAppStore((s) => s.profile.leftHanded);
  const [selectedId, setSelectedId] = useState(initialChordIds[0] ?? 'A');
  const [completedRounds, setCompletedRounds] = useState(0);
  const mic = useMicStream(4096);

  const firstInitialChord = initialChordIds[0];
  useEffect(() => {
    const resolved = firstInitialChord ? getChordById(firstInitialChord) : undefined;
    if (resolved) {
      setSelectedId(resolved.id);
    }
  }, [firstInitialChord]);

  const chord = getChordById(selectedId) ?? CHORDS[0];
  const checkerRef = useRef<SequentialStringChecker>(new SequentialStringChecker(chord));
  const [snapshot, setSnapshot] = useState<SequentialCheckSnapshot>(() => checkerRef.current.getSnapshot());

  // Reset sequential checker when chord changes
  useEffect(() => {
    const nextChecker = new SequentialStringChecker(chord, {
      toleranceCents: 35,
      requiredStableFrames: 3,
    });
    checkerRef.current = nextChecker;
    setSnapshot(nextChecker.getSnapshot());
  }, [chord]);

  // Run YIN pitch verification sequentially 6 -> 1 when Mic Beta is enabled (throttled ~22Hz)
  useEffect(() => {
    if (!mic.isActive) return;
    let rafId = 0;
    let lastDspAt = 0;
    let prevCents: number | null = checkerRef.current.getSnapshot().lastDetectedCents;

    const tick = (now: number) => {
      if (now - lastDspAt >= 45) {
        lastDspAt = now;
        const session = mic.sessionRef.current;
        if (!session) return;
        session.analyser.getFloatTimeDomainData(session.timeDomainBuffer);
        const pitch = detectPitchYIN(session.timeDomainBuffer, session.sampleRate);
        const res = checkerRef.current.feedPitch(pitch ? pitch.frequency : null);
        if (res.advanced || res.completed || res.snapshot.lastDetectedCents !== prevCents) {
          prevCents = res.snapshot.lastDetectedCents;
          setSnapshot(res.snapshot);
        }
        if (res.advanced && res.completed) {
          setCompletedRounds((r) => r + 1);
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [mic.isActive, mic.sessionRef]);

  const activeStringItem = snapshot.items[snapshot.activeIndex] ?? null;
  const passedIndices = useMemo(
    () => snapshot.items.filter((i) => i.status === 'passed').map((i) => i.stringIndex),
    [snapshot.items],
  );

  const handlePlaySequentialDemo = async () => {
    const ctx = await ensureAudioReady();
    const baseTime = ctx.currentTime + 0.03;
    snapshot.items.forEach((item, idx) => {
      guitarVoice.pluckString(item.stringIndex, item.fret, baseTime + idx * 0.32, { velocity: 0.85 });
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
        <div className="flex flex-wrap items-center gap-3">
          <label htmlFor="chord-perfect-select" className="text-sm font-semibold text-[var(--text-secondary)]">
            Hợp âm luyện sạch tiếng
          </label>
          <select
            id="chord-perfect-select"
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="min-h-11 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm font-bold text-[var(--text-primary)]"
          >
            {CHORDS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.symbol} — {c.nameVi}
              </option>
            ))}
          </select>
          {initialChordIds.length > 1 && (
            <div className="flex flex-wrap gap-1.5">
              {initialChordIds.map((cid) => (
                <button
                  key={cid}
                  type="button"
                  onClick={() => setSelectedId(cid)}
                  className={`min-h-9 cursor-pointer rounded-md border px-2.5 text-xs font-bold transition-colors ${
                    selectedId === cid
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                  }`}
                >
                  {cid}
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => (mic.isActive ? mic.stop() : void mic.start())}
          className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors ${
            mic.isActive
              ? 'border border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--text-primary)]'
              : 'bg-[var(--accent-secondary)] text-white hover:opacity-90'
          }`}
        >
          {mic.isActive ? (
            <>
              <MicrophoneSlash size={18} aria-hidden="true" />
              <span>Tắt Micro 6→1</span>
            </>
          ) : (
            <>
              <Microphone size={18} aria-hidden="true" />
              <span>Kiểm tra từng dây 6→1 (Micro Beta)</span>
            </>
          )}
        </button>
      </div>

      {mic.errorVi && (
        <div
          role="alert"
          className="rounded-lg border border-[var(--status-danger)] bg-[var(--status-danger-soft)] p-3 text-sm text-[var(--text-primary)]"
        >
          {mic.errorVi}
        </div>
      )}

      <div className="grid gap-5 md:grid-cols-[auto_1fr]">
        <div className="flex flex-col items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <ChordDiagram
            chord={chord}
            size="lg"
            leftHanded={leftHanded}
            highlightedStringIndex={mic.isActive && activeStringItem ? activeStringItem.stringIndex : null}
            passedStringIndices={passedIndices}
            showStrumButton
          />
          <button
            type="button"
            onClick={() => void handlePlaySequentialDemo()}
            className="mt-3 inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
          >
            <SpeakerHigh size={16} aria-hidden="true" />
            <span>Nghe mẫu từng dây 6→1</span>
          </button>
        </div>

        <div className="flex flex-col justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div>
            <h3 className="text-lg font-bold text-[var(--text-primary)]">
              Quy trình Chord Perfect ({chord.symbol})
            </h3>
            <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm text-[var(--text-secondary)]">
              <li>Đặt các ngón tay sát thanh ngăn sắt và dựng đứng đốt cuối.</li>
              <li>
                Gảy chậm lần lượt từng dây cần đánh ({snapshot.items.map((i) => `dây ${i.stringNumber}`).join(' → ')}), kiểm tra không có dây nào bị tịt hay rè.
              </li>
              <li>Thả hẳn bàn tay rời khỏi cần đàn, vẩy nhẹ cổ tay rồi đặt lại từ đầu.</li>
            </ol>
            <p className="mt-3 rounded-lg bg-[var(--bg-subtle)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]">
              <strong>Mẹo cho {chord.symbol}:</strong> {chord.tipsVi}
            </p>
          </div>

          {/* 6 -> 1 String Verification Strip */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-bold text-[var(--text-primary)]">
                Tiến trình từng dây ({passedIndices.length}/{snapshot.items.length})
                {completedRounds > 0 && (
                  <span className="ml-2 font-mono-num text-xs text-[var(--status-intune)]">
                    · Đã sạch {completedRounds} lượt
                  </span>
                )}
              </span>

              <div className="flex items-center gap-2">
                {!snapshot.completed && (
                  <button
                    type="button"
                    onClick={() => setSnapshot(checkerRef.current.skipCurrentString())}
                    className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    <FastForward size={14} aria-hidden="true" />
                    <span>Bỏ qua dây này</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSnapshot(checkerRef.current.reset())}
                  className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-md border border-[var(--border-strong)] px-2.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
                >
                  <ArrowClockwise size={14} aria-hidden="true" />
                  <span>Đặt lại lượt mới</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {snapshot.items.map((item) => {
                const isPassed = item.status === 'passed';
                const isActive = item.status === 'active';
                return (
                  <button
                    key={item.stringIndex}
                    type="button"
                    onClick={() => guitarVoice.pluckString(item.stringIndex, item.fret, undefined, { velocity: 0.85 })}
                    className={`flex min-h-14 cursor-pointer flex-col items-center justify-center rounded-lg border px-2 py-2 text-center transition-colors ${
                      isPassed
                        ? 'border-[var(--status-intune)] bg-[var(--status-intune-soft)] text-[var(--status-intune)]'
                        : isActive
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <span className="text-[11px]">Dây {item.stringNumber}</span>
                    <span className="font-mono-num flex items-center gap-1 text-sm font-bold">
                      {item.noteLabel}
                      {isPassed && <CheckCircle size={14} weight="fill" aria-hidden="true" />}
                    </span>
                  </button>
                );
              })}
            </div>

            {snapshot.completed ? (
              <div
                role="status"
                className="flex items-center justify-between gap-2 rounded-lg border border-[var(--status-intune)] bg-[var(--status-intune-soft)] px-3.5 py-2.5 text-sm font-semibold text-[var(--status-intune)]"
              >
                <span>Hoàn hảo! Tất cả dây của hợp âm {chord.symbol} đều vang sạch. Hãy nhấc tay ra và lặp lại!</span>
                <button
                  type="button"
                  onClick={() => setSnapshot(checkerRef.current.reset())}
                  className="min-h-9 shrink-0 cursor-pointer rounded-md bg-[var(--status-intune)] px-3 text-xs font-bold text-white"
                >
                  Tập lượt tiếp
                </button>
              </div>
            ) : (
              mic.isActive &&
              activeStringItem && (
                <p aria-live="polite" className="text-xs text-[var(--text-secondary)]">
                  Micro đang chờ bạn gảy rõ <strong>Dây {activeStringItem.stringNumber}</strong> ({activeStringItem.noteLabel} · ngăn {activeStringItem.fret})
                  {snapshot.lastDetectedCents !== null
                    ? ` — độ lệch gần nhất: ${snapshot.lastDetectedCents > 0 ? '+' : ''}${snapshot.lastDetectedCents}¢`
                    : ''}
                </p>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
