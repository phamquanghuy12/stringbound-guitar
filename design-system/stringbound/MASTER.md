# Stringbound — Master Design System

> **Brand Identity:** Warm Acoustic Studio (Guitar Learning & Daily Practice PWA)  
> **Modes:** Warm Light (Default) + Dark Stage Mode (Music-Stand High Contrast)  
> **Icons:** `@phosphor-icons/react` (consistent `regular` weight for navigation/controls, `fill` for active states; `aria-hidden="true"` when paired with visible labels)  
> **Fonts (Offline Bundled):** `@fontsource-variable/plus-jakarta-sans` (UI & Vietnamese prose) + `@fontsource-variable/jetbrains-mono` (`tabular-nums` for BPM, timers, tuner Hz/cents, beat numbers)

---

## 1. Semantic Color Tokens (Verified >= 4.5:1 Text Contrast)

| CSS Token | Warm Light (Default) | Dark Stage Mode | Role & Contrast Notes |
|---|---|---|---|
| `--bg-canvas` | `#FAF6F0` | `#12100E` | Primary app canvas (Warm Parchment / Fretboard Charcoal) |
| `--bg-surface` | `#FFFFFF` | `#1C1916` | Elevated cards, tool panels, chord sheets |
| `--bg-subtle` | `#F3ECE2` | `#25211D` | Secondary bands, inactive tab tracks, fretboard backing |
| `--border-subtle` | `#E4D8C8` | `#332D27` | Hairline dividers & structural boundaries (visible in both modes) |
| `--border-strong` | `#C7B69F` | `#4D443B` | Active inputs, chord grid frames |
| `--text-primary` | `#1F1915` | `#F7F2EA` | Primary headings & readable body (>14:1) |
| `--text-secondary` | `#574A40` | `#B8ADA0` | Supporting copy & metadata (~7.5:1) |
| `--accent-primary` | `#A84A00` | `#F59E0B` | Primary CTA fill, Playhead, active beat indicator |
| `--accent-primary-hover` | `#8F3E00` | `#D97706` | Pressed/hover primary CTA |
| `--accent-on-primary` | `#FFFFFF` | `#12100E` | Text on primary accent buttons (>5.8:1 Light, >9:1 Dark) |
| `--accent-secondary` | `#1E3A5F` | `#60A5FA` | Grade badges, Anchor Finger rings, secondary actions |
| `--status-intune` | `#15803D` | `#22C55E` | In-tune lock (`±5¢`), verified string, completed lesson |
| `--status-warn` | `#B45309` | `#FBBF24` | Nearly in tune / needs 1 more chord |
| `--status-danger` | `#B91C1C` | `#F87171` | Out of tune far / destructive confirmation / error |

## 2. Guitar-Specific Signature Visual Language
- **Not a generic dashboard**: Open directly to the player's current guitar task (Next Lesson + Today's Practice Routine + Playable Songs), zero marketing hero or empty greeting banner.
- **Tactile Instrument Motifs**: Rosewood/spruce fretboard diagrams with proportional string gauges (low E thickest → high E thinnest), ivory nut markers, brass-amber anchor-finger rings, and crisp beat-grid Chord Highway readable at 60–80cm music-stand distance.
- **No AI-Slop Tells**: Zero purple/neon gradients, zero decorative pulsing dots, zero `icon-tile` rounded tinted boxes on every row, zero `tracked-caps-label` eyebrows above every heading, zero `hover-scale` cards, zero `transition-all`.

## 3. Accessibility & Music-Stand Ergonomics
- Minimum touch target `44×44px` on all buttons, chord chips, transport controls, and mobile bottom tabs.
- Visible `2px` `:focus-visible` outline with `2px` offset in `--accent-primary` on every interactive element.
- `scroll-padding-top` dynamically accounts for fixed header + floating Routine Timer Bar so focused controls are never obscured.
- Full `@media (prefers-reduced-motion: reduce)` fallback disabling non-essential motion while preserving live audio/tuner feedback.
- Viewport preserves user pinch-zoom (never `user-scalable=no` or `maximum-scale=1`).
- Native HTML controls everywhere: `<button>`, `<a href>` / React Router `<Link>`, `<dialog>`, `<label>`, semantic headings `h1→h3`, URL-synced tabs and filters (`?tab=`, `?grade=`, `?filter=`).
