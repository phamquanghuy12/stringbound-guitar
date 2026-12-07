import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowCounterClockwise, ListBullets, TextAlignLeft, X } from '@phosphor-icons/react';
import {
  formatLyricsForBulkEditor,
  groupLyricsBySection,
  MAX_LYRIC_LINE_LENGTH,
  parseBulkLyricsText,
  sanitizeCustomLyricsArray,
  type ResolvedLyricLine,
} from '../../domain/lyrics';

interface LyricsEditorDialogProps {
  open: boolean;
  songTitle: string;
  resolvedLines: ResolvedLyricLine[];
  hasCustomLyrics: boolean;
  onSave: (lines: string[] | null) => void;
  onClose: () => void;
}

export function LyricsEditorDialog({
  open,
  songTitle,
  resolvedLines,
  hasCustomLyrics,
  onSave,
  onClose,
}: LyricsEditorDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const wasOpenRef = useRef(false);
  const [tab, setTab] = useState<'bars' | 'bulk'>('bars');
  const [draftLines, setDraftLines] = useState<string[]>(() => resolvedLines.map((l) => l.text));
  const [bulkText, setBulkText] = useState<string>(() => formatLyricsForBulkEditor(resolvedLines));

  // Reset editor draft strictly on closed -> open transition so parent updates never wipe active typing
  useEffect(() => {
    if (open && !wasOpenRef.current) {
      setTab('bars');
      setDraftLines(resolvedLines.map((l) => l.text));
      setBulkText(formatLyricsForBulkEditor(resolvedLines));
    }
    wasOpenRef.current = open;
  }, [open, resolvedLines]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const sections = useMemo(() => groupLyricsBySection(resolvedLines), [resolvedLines]);

  const handleSwitchTab = (nextTab: 'bars' | 'bulk') => {
    if (nextTab === tab) return;
    if (nextTab === 'bulk') {
      const merged: ResolvedLyricLine[] = resolvedLines.map((l, idx) => ({
        ...l,
        text: draftLines[idx] ?? '',
      }));
      setBulkText(formatLyricsForBulkEditor(merged));
    } else {
      setDraftLines(parseBulkLyricsText(bulkText, resolvedLines.length));
    }
    setTab(nextTab);
  };

  const handleSave = () => {
    const finalRaw =
      tab === 'bulk' ? parseBulkLyricsText(bulkText, resolvedLines.length) : draftLines;
    const cleaned = sanitizeCustomLyricsArray(finalRaw, resolvedLines.length);
    onSave(cleaned);
    onClose();
  };

  const handleResetDefault = () => {
    onSave(null);
    onClose();
  };

  const bulkNonEmptyCount = useMemo(() => {
    if (tab !== 'bulk') return 0;
    return parseBulkLyricsText(bulkText, resolvedLines.length).filter((l) => l.trim().length > 0).length;
  }, [tab, bulkText, resolvedLines.length]);

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      aria-labelledby="lyrics-editor-title"
      className="m-auto max-h-[90dvh] w-[min(94vw,42rem)] overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-0 text-[var(--text-primary)] shadow-xl"
    >
      {open && (
        <div className="flex max-h-[90dvh] flex-col">
          {/* Header */}
          <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-4">
            <div className="min-w-0">
              <h2 id="lyrics-editor-title" className="truncate text-lg font-extrabold tracking-tight">
                Chỉnh sửa lời bài hát
              </h2>
              <p className="mt-0.5 truncate text-xs text-[var(--text-secondary)]">
                {songTitle} · {resolvedLines.length} ô nhịp (lưu cục bộ trên thiết bị của bạn)
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng cửa sổ sửa lời"
              className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          {/* Mode Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-2.5">
            <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-0.5" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'bars'}
                onClick={() => handleSwitchTab('bars')}
                className={`inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-md px-3 text-xs font-bold transition-colors ${
                  tab === 'bars'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                <ListBullets size={15} aria-hidden="true" />
                <span>Từng ô nhịp</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'bulk'}
                onClick={() => handleSwitchTab('bulk')}
                className={`inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-md px-3 text-xs font-bold transition-colors ${
                  tab === 'bulk'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                <TextAlignLeft size={15} aria-hidden="true" />
                <span>Dán nhanh cả bài</span>
              </button>
            </div>

            {tab === 'bulk' && (
              <span className="font-mono-num text-xs font-semibold text-[var(--text-secondary)]">
                Có lời: {bulkNonEmptyCount}/{resolvedLines.length} ô
              </span>
            )}
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto px-5 py-4">
            {tab === 'bars' ? (
              <div className="space-y-5">
                <p className="text-xs text-[var(--text-secondary)]">
                  Nhập câu hát ứng với mỗi ô nhịp. Với ô nhịp chia đôi (vd: <code className="font-mono-num">D / C</code>), bạn có thể dùng dấu <code className="font-mono-num">|</code> để đánh dấu điểm đổi hợp âm giữa câu.
                </p>
                {sections.map((sec, sIdx) => (
                  <div key={`${sec.label}-${sIdx}`} className="space-y-2">
                    <h3 className="text-xs font-extrabold text-[var(--accent-primary)]">{sec.label}</h3>
                    <div className="space-y-2">
                      {sec.lines.map((line) => (
                        <label
                          key={line.barIndex}
                          className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-2.5"
                        >
                          <div className="flex shrink-0 items-center gap-1.5 sm:w-28">
                            <span className="font-mono-num w-8 text-xs text-[var(--text-secondary)]">
                              #{line.barIndex + 1}
                            </span>
                            <span className="font-mono-num rounded bg-[var(--bg-subtle)] px-2 py-1 text-xs font-extrabold text-[var(--text-primary)]">
                              {line.chordId}
                              {line.secondChordId ? `/${line.secondChordId}` : ''}
                            </span>
                          </div>
                          <input
                            type="text"
                            maxLength={MAX_LYRIC_LINE_LENGTH}
                            value={draftLines[line.barIndex] ?? ''}
                            placeholder="Để trống cho ô nhạc dạo..."
                            onChange={(e) => {
                              const val = e.target.value;
                              setDraftLines((prev) => {
                                const next = [...prev];
                                next[line.barIndex] = val;
                                return next;
                              });
                            }}
                            className="min-h-11 flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)]"
                          />
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-2.5">
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  Mỗi dòng tương ứng với 1 ô nhịp. Các tiêu đề đặt trong ngoặc vuông như{' '}
                  <code className="font-mono-num">[Verse]</code>, <code className="font-mono-num">[Chorus]</code>{' '}
                  sẽ tự động bỏ qua. Gõ dấu <code className="font-mono-num">-</code> cho ô nhịp nhạc dạo không hát.
                </p>
                <label htmlFor="bulk-lyrics-textarea" className="sr-only">
                  Nội dung lời bài hát theo từng dòng
                </label>
                <textarea
                  id="bulk-lyrics-textarea"
                  rows={14}
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  placeholder={'[Intro]\n-\n-\n\n[Verse]\nCâu hát ô nhịp 1\nCâu hát ô nhịp 2'}
                  className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3 text-sm leading-relaxed text-[var(--text-primary)]"
                />
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-3.5">
            {hasCustomLyrics ? (
              <button
                type="button"
                onClick={handleResetDefault}
                className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3.5 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
              >
                <ArrowCounterClockwise size={15} aria-hidden="true" />
                <span>Khôi phục lời mặc định</span>
              </button>
            ) : (
              <span className="text-xs text-[var(--text-secondary)]">
                Lời riêng sẽ được sao lưu cùng tệp JSON trong Cài đặt.
              </span>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-11 cursor-pointer rounded-lg border border-[var(--border-strong)] px-4 text-xs font-bold text-[var(--text-primary)]"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="min-h-11 cursor-pointer rounded-lg bg-[var(--accent-primary)] px-5 text-xs font-bold text-[var(--accent-on-primary)] transition-colors hover:bg-[var(--accent-primary-hover)]"
              >
                Lưu lời bài hát
              </button>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
