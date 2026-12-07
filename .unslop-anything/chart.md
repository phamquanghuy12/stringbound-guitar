# Stringbound — Unslop Chart

- **Product:** Stringbound — Offline-first Web/PWA guitar learning & daily practice companion modeled on JustinGuitar (Learning Path Grade 1–3, Play-Along Chord Highway, Practice Assistant, Guitar Toolkit).
- **Platform:** Web App + Responsive PWA (Desktop 1280/1920, Tablet Music-Stand 768, Mobile 375).
- **Stack:** React 19, TypeScript, Vite, Tailwind CSS v4, React Router v7, Zustand, Dexie IndexedDB, `@phosphor-icons/react`, Web Audio API + HTML5 Canvas.
- **Top Tasks:**
  1. Start today's structured guitar practice routine or One-Minute Changes drill immediately with zero login.
  2. Play along to a filtered song on the 60fps Chord Highway readable from 60–80cm (music stand) with tempo/loop/capo controls.
  3. Follow Grade 1–3 interactive lessons with playable chord diagrams & strumming demos, plus quick Tuner/Metronome access.
- **Brand Decisions (Keep):**
  - Palette: Warm Acoustic Studio — Warm Parchment `#FAF6F0` / Deep Espresso `#1F1915` / Spruce Amber `#A84A00` (Light) and Fretboard Charcoal `#12100E` / Ivory `#F7F2EA` / Luminous Amber `#F59E0B` (Dark Stage Mode).
  - Typefaces: `Plus Jakarta Sans` (Vietnamese UI) + `JetBrains Mono` (`tabular-nums` for timers, BPM, Hz/cents).
  - Icon system: `@phosphor-icons/react`.
  - Language: Vietnamese primary UI with standard international English guitar terminology (`Strumming`, `Barre`, `Capo`, `BPM`, `Anchor Finger`, `One-Minute Changes`).
- **Accepted Exceptions:** None yet.
- **Off Limits:** Do not add authentication, backend calls, paid tiers, or fake user/community statistics.
