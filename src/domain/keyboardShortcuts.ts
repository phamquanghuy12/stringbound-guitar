export interface ShortcutEventLike {
  metaKey: boolean;
  ctrlKey: boolean;
  altKey: boolean;
  target: EventTarget | { tagName?: string; isContentEditable?: boolean } | null;
}

const EDITABLE_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

/**
 * Returns true when a global single-key shortcut must NOT fire:
 * - OS/browser modifier chords (Cmd/Ctrl/Alt + key, e.g. Cmd+R, Ctrl+C, Cmd+L)
 * - Focus inside editable controls (`<input>`, `<textarea>`, `<select>`, `contentEditable`)
 * - Any open native modal `<dialog open>` (e.g. QuickToolDrawer, OnboardingModal)
 */
export function shouldIgnoreGlobalShortcut(
  event: ShortcutEventLike,
  hasOpenDialog?: boolean,
): boolean {
  if (event.metaKey || event.ctrlKey || event.altKey) {
    return true;
  }

  const target = event.target as { tagName?: string; isContentEditable?: boolean } | null;
  if (target) {
    if (target.isContentEditable) return true;
    const tag = target.tagName?.toUpperCase();
    if (tag && EDITABLE_TAGS.has(tag)) return true;
  }

  const dialogOpen =
    hasOpenDialog ?? (typeof document !== 'undefined' && Boolean(document.querySelector('dialog[open]')));
  return dialogOpen;
}
