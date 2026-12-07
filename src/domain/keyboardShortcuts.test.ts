import { describe, expect, it } from 'vitest';
import { shouldIgnoreGlobalShortcut } from './keyboardShortcuts';

describe('shouldIgnoreGlobalShortcut', () => {
  it('ignores OS/browser modifier shortcuts (Cmd/Ctrl/Alt)', () => {
    expect(shouldIgnoreGlobalShortcut({ metaKey: true, ctrlKey: false, altKey: false, target: null }, false)).toBe(true);
    expect(shouldIgnoreGlobalShortcut({ metaKey: false, ctrlKey: true, altKey: false, target: null }, false)).toBe(true);
    expect(shouldIgnoreGlobalShortcut({ metaKey: false, ctrlKey: false, altKey: true, target: null }, false)).toBe(true);
  });

  it('ignores events originating inside editable form controls or contentEditable elements', () => {
    for (const tagName of ['INPUT', 'TEXTAREA', 'SELECT']) {
      expect(
        shouldIgnoreGlobalShortcut(
          { metaKey: false, ctrlKey: false, altKey: false, target: { tagName, isContentEditable: false } },
          false,
        ),
      ).toBe(true);
    }
    expect(
      shouldIgnoreGlobalShortcut(
        { metaKey: false, ctrlKey: false, altKey: false, target: { tagName: 'DIV', isContentEditable: true } },
        false,
      ),
    ).toBe(true);
  });

  it('ignores shortcuts whenever a native modal <dialog open> is active', () => {
    expect(
      shouldIgnoreGlobalShortcut(
        { metaKey: false, ctrlKey: false, altKey: false, target: { tagName: 'BODY', isContentEditable: false } },
        true,
      ),
    ).toBe(true);
  });

  it('allows plain unmodified shortcuts on non-editable targets when no dialog is open', () => {
    expect(
      shouldIgnoreGlobalShortcut(
        { metaKey: false, ctrlKey: false, altKey: false, target: { tagName: 'BODY', isContentEditable: false } },
        false,
      ),
    ).toBe(false);
  });
});
