import { useEffect, useRef } from 'react';
import { X } from '@phosphor-icons/react';
import { MetronomePanel } from '../tools/MetronomePanel';
import { TunerPanel } from '../tools/TunerPanel';

interface QuickToolDrawerProps {
  tool: 'tuner' | 'metronome' | null;
  onClose: () => void;
}

/**
 * Native <dialog> quick overlay so a guitarist can tune or check tempo from ANY lesson
 * or song screen without losing their place.
 */
export function QuickToolDrawer({ tool, onClose }: QuickToolDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (tool && !dialog.open) {
      dialog.showModal();
    } else if (!tool && dialog.open) {
      dialog.close();
    }
  }, [tool]);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      aria-labelledby="quick-tool-title"
      className="m-auto max-h-[90dvh] w-[min(94vw,40rem)] overflow-y-auto rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-0 text-[var(--text-primary)] shadow-xl"
    >
      {tool && (
        <div className="p-5">
          <div className="mb-4 flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
            <h2 id="quick-tool-title" className="text-lg font-bold">
              {tool === 'tuner' ? 'Máy lên dây nhanh (Tuner)' : 'Metronome & Nhịp quạt nhanh'}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng hộp công cụ nhanh"
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          {tool === 'tuner' ? <TunerPanel compact /> : <MetronomePanel compact />}
        </div>
      )}
    </dialog>
  );
}
