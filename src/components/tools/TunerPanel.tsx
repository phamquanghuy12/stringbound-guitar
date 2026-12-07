import { useEffect, useId, useRef, useState } from 'react';
import { Microphone, MicrophoneSlash, SpeakerHigh } from '@phosphor-icons/react';
import { detectPitchYIN, MedianPitchSmoother } from '../../audio/dsp/yinPitch';
import { guitarVoice } from '../../audio/guitarVoice';
import {
  centsBetween,
  frequencyToPitchInfo,
  midiToFrequency,
  STRING_DISPLAY_NUMBERS,
  TUNING_PRESETS,
} from '../../domain/musicTheory';
import type { TuningPresetId } from '../../domain/types';
import { useMicStream } from '../../hooks/useMicStream';
import { useWakeLock } from '../../hooks/useWakeLock';

interface TunerReading {
  frequency: number;
  noteLabel: string;
  cents: number;
  targetStringIndex: number | null;
  targetHz: number;
  inTune: boolean;
}

export function TunerPanel({ compact = false }: { compact?: boolean }) {
  const [presetId, setPresetId] = useState<TuningPresetId>('standard');
  const [lockedStringIndex, setLockedStringIndex] = useState<number | null>(null);
  const [reading, setReading] = useState<TunerReading | null>(null);
  const mic = useMicStream(4096);
  const smootherRef = useRef<MedianPitchSmoother | null>(null);
  if (!smootherRef.current) {
    smootherRef.current = new MedianPitchSmoother(3);
  }
  const presetSelectId = useId();
  const preset = TUNING_PRESETS[presetId];

  useWakeLock(mic.isActive);

  useEffect(() => {
    if (!mic.isActive) {
      setReading(null);
      smootherRef.current?.reset();
      return;
    }

    let rafId = 0;
    let lastDspAt = 0;
    let lastPitchAt = 0;
    let hadReading = false;

    const tick = (now: number) => {
      if (now - lastDspAt >= 45) {
        lastDspAt = now;
        const session = mic.sessionRef.current;
        if (!session) return;
        session.analyser.getFloatTimeDomainData(session.timeDomainBuffer);
        const raw = detectPitchYIN(session.timeDomainBuffer, session.sampleRate);
        const smoothHz = smootherRef.current?.push(raw ? raw.frequency : null) ?? null;

        if (smoothHz) {
          lastPitchAt = now;
          hadReading = true;
          if (presetId === 'chromatic' && lockedStringIndex === null) {
            const info = frequencyToPitchInfo(smoothHz);
            setReading({
              frequency: smoothHz,
              noteLabel: info.label,
              cents: Math.max(-50, Math.min(50, info.cents)),
              targetStringIndex: null,
              targetHz: info.targetFrequency,
              inTune: Math.abs(info.cents) <= 5,
            });
          } else {
            // Match nearest string in preset (or user-locked string)
            let bestIdx = lockedStringIndex ?? 0;
            if (lockedStringIndex === null) {
              let bestAbs = Infinity;
              preset.midiNotes.forEach((midi, idx) => {
                const c = Math.abs(centsBetween(smoothHz, midiToFrequency(midi)));
                if (c < bestAbs) {
                  bestAbs = c;
                  bestIdx = idx;
                }
              });
            }
            const targetHz = midiToFrequency(preset.midiNotes[bestIdx]);
            const cents = Math.round(centsBetween(smoothHz, targetHz));
            setReading({
              frequency: smoothHz,
              noteLabel: preset.noteLabels[bestIdx],
              cents: Math.max(-50, Math.min(50, cents)),
              targetStringIndex: bestIdx,
              targetHz,
              inTune: Math.abs(cents) <= 5,
            });
          }
        } else if (hadReading && now - lastPitchAt > 1500) {
          hadReading = false;
          setReading(null);
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [mic.isActive, mic.sessionRef, presetId, preset, lockedStringIndex]);

  const handlePlayReference = (sIdx: number) => {
    guitarVoice.pluckString(sIdx, 0, undefined, {
      openMidi: preset.midiNotes,
      velocity: 0.9,
    });
  };

  // Convert cents (-50..+50) into needle angle (-55deg .. +55deg)
  const clampedCents = reading ? Math.max(-50, Math.min(50, reading.cents)) : 0;
  const needleAngle = (clampedCents / 50) * 52;
  const statusColor = reading
    ? reading.inTune
      ? 'var(--status-intune)'
      : Math.abs(reading.cents) <= 15
        ? 'var(--status-warn)'
        : 'var(--status-danger)'
    : 'var(--border-strong)';

  const guidanceText = !mic.isActive
    ? 'Bấm "Bật Micro" để đo dây đàn, hoặc chạm vào từng dây bên dưới để nghe cao độ chuẩn bằng tai.'
    : !reading
      ? 'Đang lắng nghe… hãy gảy từng dây buông rõ ràng.'
      : reading.inTune
        ? 'Chuẩn dây! (trong ngưỡng ±5 cents)'
        : reading.cents < 0
          ? 'Hơi trầm (Flat) — vặn căng dây lên một chút'
          : 'Hơi cao (Sharp) — nới lỏng dây xuống một chút';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor={presetSelectId} className="text-sm font-semibold text-[var(--text-secondary)]">
            Kiểu lên dây
          </label>
          <select
            id={presetSelectId}
            value={presetId}
            onChange={(e) => {
              setPresetId(e.target.value as TuningPresetId);
              setLockedStringIndex(null);
            }}
            className="min-h-11 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm font-semibold text-[var(--text-primary)]"
          >
            {(Object.keys(TUNING_PRESETS) as TuningPresetId[]).map((id) => (
              <option key={id} value={id}>
                {TUNING_PRESETS[id].nameVi}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => (mic.isActive ? mic.stop() : void mic.start())}
          className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors ${
            mic.isActive
              ? 'border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
              : 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)]'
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
              <span>Bật Micro lên dây</span>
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

      {/* Analog Arc Gauge + Large Readout */}
      <div className="flex flex-col items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-6">
        <svg
          viewBox="0 0 260 132"
          className={compact ? 'h-32 w-60' : 'h-40 w-72'}
          role="img"
          aria-label="Đồng hồ đo độ lệch cao độ dây đàn"
        >
          {/* Outer arc */}
          <path
            d="M 28 116 A 102 102 0 0 1 232 116"
            fill="none"
            stroke="var(--border-subtle)"
            strokeWidth={10}
            strokeLinecap="round"
          />
          {/* Green in-tune center sweet spot */}
          <path
            d="M 119 14.6 A 102 102 0 0 1 141 14.6"
            fill="none"
            stroke="var(--status-intune)"
            strokeWidth={11}
            strokeLinecap="round"
          />
          {/* Flat / Sharp labels */}
          <text x="26" y="128" fill="var(--text-secondary)" fontSize={11} fontWeight={700}>
            -50¢
          </text>
          <text x="130" y="34" textAnchor="middle" fill="var(--status-intune)" fontSize={11} fontWeight={700}>
            0¢
          </text>
          <text x="234" y="128" textAnchor="end" fill="var(--text-secondary)" fontSize={11} fontWeight={700}>
            +50¢
          </text>

          {/* Needle */}
          <g transform={`translate(130, 116) rotate(${needleAngle})`}>
            <line
              x1={0}
              y1={0}
              x2={0}
              y2={-88}
              stroke={statusColor}
              strokeWidth={4}
              strokeLinecap="round"
            />
            <circle cx={0} cy={0} r={7} fill={statusColor} />
          </g>
        </svg>

        <div className="mt-1 flex items-baseline gap-3">
          <span
            className="font-mono-num text-5xl font-extrabold tracking-tight"
            style={{ color: reading ? statusColor : 'var(--text-primary)' }}
          >
            {reading ? reading.noteLabel : '–'}
          </span>
          <span className="font-mono-num text-lg font-semibold text-[var(--text-secondary)]">
            {reading ? `${reading.cents > 0 ? '+' : ''}${reading.cents}¢` : '0¢'}
          </span>
        </div>

        <p className="font-mono-num mt-1 text-xs text-[var(--text-secondary)]">
          {reading
            ? `${reading.frequency.toFixed(1)} Hz (chuẩn ${reading.targetHz.toFixed(1)} Hz)`
            : 'Chuẩn A4 = 440 Hz'}
        </p>

        <p
          aria-live="polite"
          className="mt-2 text-center text-sm font-medium text-[var(--text-primary)]"
        >
          {guidanceText}
        </p>
      </div>

      {/* 6 Reference String Buttons (Click to hear reference tone + optional lock target string) */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="text-sm font-semibold text-[var(--text-primary)]">
            6 dây đàn ({preset.shortLabel}) — bấm nghe mẫu
          </span>
          {lockedStringIndex !== null && (
            <button
              type="button"
              onClick={() => setLockedStringIndex(null)}
              className="min-h-8 cursor-pointer text-xs font-semibold text-[var(--accent-primary)] underline"
            >
              Trở về tự nhận diện dây
            </button>
          )}
        </div>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {preset.noteLabels.map((label, sIdx) => {
            const isActiveTarget = reading?.targetStringIndex === sIdx;
            const isLocked = lockedStringIndex === sIdx;
            const strNum = STRING_DISPLAY_NUMBERS[sIdx];
            return (
              <div key={`tuner-str-${sIdx}`} className="flex flex-col gap-1">
                <button
                  type="button"
                  onClick={() => handlePlayReference(sIdx)}
                  className={`flex min-h-14 cursor-pointer flex-col items-center justify-center rounded-lg border px-2 py-2 transition-colors ${
                    isActiveTarget && reading?.inTune
                      ? 'border-[var(--status-intune)] bg-[var(--status-intune-soft)] text-[var(--status-intune)]'
                      : isActiveTarget || isLocked
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <span className="text-[11px] text-[var(--text-secondary)]">Dây {strNum}</span>
                  <span className="font-mono-num flex items-center gap-1 text-base font-bold">
                    {label}
                    <SpeakerHigh size={13} aria-hidden="true" />
                  </span>
                </button>
                {presetId !== 'chromatic' && (
                  <button
                    type="button"
                    aria-pressed={isLocked}
                    onClick={() => setLockedStringIndex(isLocked ? null : sIdx)}
                    className={`min-h-8 cursor-pointer rounded text-[11px] font-semibold transition-colors ${
                      isLocked
                        ? 'bg-[var(--accent-secondary)] text-white'
                        : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {isLocked ? 'Đang khóa' : 'Khóa dây'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
