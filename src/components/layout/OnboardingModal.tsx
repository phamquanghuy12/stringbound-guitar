import { useEffect, useRef, useState } from 'react';
import { Check, X } from '@phosphor-icons/react';
import { CORE_CHORDS } from '../../data/chords';
import { MODULES } from '../../data/curriculum';
import { getRecommendedModuleForKnownChords } from '../../domain/analytics';
import { useAppStore } from '../../state/useAppStore';

const ONBOARDING_CHORD_POOL = CORE_CHORDS.filter((c) => c.grade <= 2).map((c) => c.id);

export function OnboardingModal() {
  const hydrated = useAppStore((s) => s.hydrated);
  const onboardingCompleted = useAppStore((s) => s.profile.onboardingCompleted);
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);

  const [mode, setMode] = useState<'choose' | 'pick-chords'>('choose');
  const [selected, setSelected] = useState<string[]>(['A', 'D']);
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  const shouldOpen = hydrated && !onboardingCompleted;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (shouldOpen && !dialog.open) {
      dialog.showModal();
    } else if (!shouldOpen && dialog.open) {
      dialog.close();
    }
  }, [shouldOpen]);

  const toggleChord = (cid: string) => {
    setSelected((prev) => (prev.includes(cid) ? prev.filter((c) => c !== cid) : [...prev, cid]));
  };

  const handleSkipOrNewbie = async () => {
    await completeOnboarding(['A', 'D'], 'routine-g1-m1');
  };

  const handleConfirmSelected = async () => {
    const recMod = getRecommendedModuleForKnownChords(MODULES, selected);
    await completeOnboarding(selected, recMod?.defaultRoutineId ?? 'routine-g1-m1');
  };

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
        void handleSkipOrNewbie();
      }}
      aria-labelledby="onboarding-title"
      className="m-auto max-h-[90dvh] w-[min(94vw,36rem)] overflow-y-auto rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-0 text-[var(--text-primary)] shadow-xl"
    >
      {shouldOpen && (
        <div className="p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id="onboarding-title" className="text-xl font-extrabold tracking-tight">
                Bắt đầu hành trình cùng Stringbound
              </h2>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                Chọn điểm xuất phát để lọc sẵn bài hát chơi được ngay và lịch tập phù hợp. Không cần đăng nhập.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleSkipOrNewbie()}
              aria-label="Bỏ qua bước thiết lập nhanh"
              className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          {mode === 'choose' ? (
            <div className="mt-5 space-y-3">
              <button
                type="button"
                onClick={() => void handleSkipOrNewbie()}
                className="flex w-full cursor-pointer flex-col rounded-xl border-2 border-[var(--accent-primary)] bg-[var(--accent-soft)]/60 p-4 text-left transition-colors hover:bg-[var(--accent-soft)]"
              >
                <span className="text-base font-bold text-[var(--text-primary)]">
                  Mình mới bắt đầu từ số 0 (Grade 1 — Module 1)
                </span>
                <span className="mt-1 text-sm text-[var(--text-secondary)]">
                  Học tư thế cầm đàn, lên dây chuẩn và 2 hợp âm đầu tiên A &amp; D để chơi ngay bài hát đầu tay.
                </span>
              </button>

              <button
                type="button"
                onClick={() => setMode('pick-chords')}
                className="flex w-full cursor-pointer flex-col rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 text-left transition-colors hover:border-[var(--accent-primary)]"
              >
                <span className="text-base font-bold text-[var(--text-primary)]">
                  Mình đã biết bấm một số hợp âm
                </span>
                <span className="mt-1 text-sm text-[var(--text-secondary)]">
                  Tích nhanh những hợp âm bạn đã quen để mở khóa ngay kho bài Play-Along tương ứng.
                </span>
              </button>

              <div className="pt-2 text-right">
                <button
                  type="button"
                  onClick={() => void handleSkipOrNewbie()}
                  className="min-h-10 cursor-pointer px-3 text-sm font-semibold text-[var(--text-secondary)] underline hover:text-[var(--text-primary)]"
                >
                  Bỏ qua, vào tập ngay
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                Chọn các hợp âm bạn đã bấm tương đối mượt ({selected.length} đã chọn):
              </p>
              <div className="flex flex-wrap gap-2">
                {ONBOARDING_CHORD_POOL.map((cid) => {
                  const active = selected.includes(cid);
                  return (
                    <button
                      key={cid}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleChord(cid)}
                      className={`inline-flex min-h-10 min-w-14 cursor-pointer items-center justify-center gap-1 rounded-lg border px-3 text-sm font-bold transition-colors ${
                        active
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      {active && <Check size={14} weight="bold" aria-hidden="true" />}
                      <span>{cid}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap justify-between gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setMode('choose')}
                  className="min-h-11 cursor-pointer rounded-lg border border-[var(--border-strong)] px-4 text-sm font-semibold text-[var(--text-primary)]"
                >
                  Quay lại
                </button>
                <button
                  type="button"
                  onClick={() => void handleConfirmSelected()}
                  className="min-h-11 cursor-pointer rounded-lg bg-[var(--accent-primary)] px-5 text-sm font-bold text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)]"
                >
                  Áp dụng &amp; mở khóa bài hát
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}
