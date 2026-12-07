# Full `justin_guitar_re` Expansion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Import all 44 strumming patterns, 8 time signatures, ~141 MusicXML chords + 22 chord collections, and all ~1,304 compatible songs from `/Users/vking34/Downloads/justin_guitar_re` into Stringbound with 3 new `/tools` tabs and lazy-loaded `/song` playback.

**Architecture:** Expand core domain types (`FingerNumber` `0..5`, `TimeSignature` 8 meters) and split `CHORDS` (`CORE_CHORDS` 38 + `EXTENDED_CHORDS` from MusicXML + `CHORD_ALIAS_MAP`) and `STRUMMING_PATTERNS` (`CORE_STRUMMING_PATTERNS` 12 + 44 JustinGuitar + 5 meter defaults). Upgrade `SongPlaybackEngine`, `ChordHighwayCanvas`, `MetronomeEngine`, and `YouTubeSyncTimeline` for per-measure meters/widths, expose 3 dedicated tabs in `ToolsPage` (`/tools?tab=strumming|time-signatures|collections`), and move the ~1,304 imported songs to lazy-loaded `public/data/justin-re-songs.json` paired with a compact static index `src/data/justinReSongIndex.ts`.

**Tech Stack:** TypeScript 5.7, React 19, React Router 7, Tailwind CSS 4, Vite 6 + VitePWA, Vitest 3, Node.js ESM importer scripts.

**Spec:** `docs/superpowers/specs/2026-12-07-full-justin-re-expansion-design.md`

## Global Constraints

- Ignore `/Users/vking34/Downloads/data`; read ONLY `/Users/vking34/Downloads/justin_guitar_re`.
- Keep `CORE_CHORDS` (38) unchanged at indices `0..37` of `CHORDS`, keep `SONGS` (44) untouched in `src/data/songs.ts`, and keep `CORE_STRUMMING_PATTERNS` (12) IDs unchanged.
- Do NOT import copyrighted lyrics (`type: lyric`) or Musopia `.m4a` audio URLs.
- Keep mobile bottom nav in `AppShell.tsx` at 6 items (`grid-cols-6`); place `Strumming Patterns`, `Time Signatures`, and `Chord Collections` as 3 dedicated tabs inside `/tools` (`ToolsPage.tsx`) + optional desktop sidebar quick-links.
- Deliver ~1,304 songs via lazy-loaded `public/data/justin-re-songs.json` (precached by VitePWA) + lightweight static `src/data/justinReSongIndex.ts`; never bundle full 1,304-song `sections` into the initial entry chunk.
- Raise `backupSchema.ts` `customSongLyrics` and `loopRange.endBar` max lengths from `500` to `1000`.

## Review Focus

- **MusicXML `<degree>` & thumb fingering (`5 -> 'T'`):** `StandardGuitarInstrumentDefinitionExtended.xml` encodes `add9`/`add2` in `<degree>` without `kind@text` and uses `<fingering>5</fingering>` on `D/F#`; must not overwrite base `F/C/G/D/A/E/B` chords or render `'5'` on diagrams. Covered in Task 1 (`chordExpansion.test.ts`).
- **Multi-meter timing (`12/8` dotted-quarter, `4/4 <-> 2/4` Highway/YouTube sync):** `12/8` must run `beatsPerBar: 4, subdivision: 3`, and `ChordHighwayCanvas` / `YouTubeSyncTimeline` must accumulate per-measure durations so `2/4` bars inside `4/4` songs scroll at constant velocity without audio drift. Covered in Task 2 (`multiMeterPlayback.test.ts`).
- **Silent `strum: "none"` & invalid catalog codes:** Songs with `"none"`, `""`, `"4--1"`, `"6-5"`, `"Part 2"`, or `12/8` `"4-1"` must resolve to playable meter-matching patterns with `pattern.timeSignature === song.timeSignature`. Covered in Task 3 (`justinReSongs.test.ts`).
- **Long songs (`533` bars) & backup/restore:** `jg-re-4919` (*Faleena*) has 533 bars; `backupSchema.ts` must accept `customSongLyrics` and `loopRange.endBar` up to `1000`. Covered in Task 3 (`backupSchema.test.ts`).
- **Direct `/song/:songId` load & `/practice` offline/async lookup:** Refreshing `/song/jg-re-...` directly must wait cleanly for `loadJustinReSongs()`, while `/practice` analytics/logs resolve titles synchronously from `justinReSongIndex.ts`. Covered in Task 5 (`justinSongFilters.test.ts`, `songLookup.test.ts`).

---

### Task 1: Extended Types, Thumb Fingering, ~141 MusicXML Chords & 22 Chord Collections

**Files:**
- Modify: `src/domain/types.ts:13-62`
- Modify: `src/components/guitar/ChordDiagram.tsx:225-265`
- Create: `scripts/import-justin-assets.mjs`
- Create: `src/data/justinExtendedChords.ts`
- Create: `src/data/chordCollections.ts`
- Modify: `src/data/chords.ts:1-20,550-561`
- Modify: `src/components/practice/PracticeLogTab.tsx:4,216-225`
- Modify: `src/components/layout/OnboardingModal.tsx:3,8`
- Modify: `src/data/contentIntegrity.test.ts:2,24`
- Test: `src/data/chordExpansion.test.ts`

**Interfaces:**
- Produces:
  - `FingerNumber = 0 | 1 | 2 | 3 | 4 | 5`, `TimeSignature = '4/4' | '3/4' | '6/8' | '2/4' | '12/8' | '5/4' | '6/4' | '3/8'`, `ChordVoicing`, `ChordDefinition.alternateVoicings`, `ChordCollection`, `SongCatalogIndexEntry` (`src/domain/types.ts`)
  - `CORE_CHORDS` (38), `CHORDS` (`CORE_CHORDS` + `EXTENDED_CHORDS`), `CHORD_MAP`, `CHORD_ALIAS_MAP`, `getChordById(id)` (`src/data/chords.ts`)
  - `CHORD_COLLECTIONS: ChordCollection[]` (`src/data/chordCollections.ts`)

- [ ] **Step 1: Extend `src/domain/types.ts` with `FingerNumber = 0|1|2|3|4|5`, expanded `TimeSignature`, `ChordVoicing`, `ChordCollection`, and `SongCatalogIndexEntry`**

Add `5` to `FingerNumber`, expand `TimeSignature`, add `ChordVoicing` + optional `alternateVoicings?: ChordVoicing[]` on `ChordDefinition`, and define `ChordCollection` and `SongCatalogIndexEntry`.

- [ ] **Step 2: Write the failing test `src/data/chordExpansion.test.ts`**

Assert:
- `CORE_CHORDS` has length `38` and `CHORDS.length >= 135`.
- `CHORD_MAP` resolves `<degree>` chords (`Fadd9`, `Gadd9`, `Dadd9`, `Cadd2/B`), thumb chord `D/F#` (`fingers[0] === 5`), canonical `A7sus4`, and new barre/slash chords (`Bb`, `Eb`, `Ab`, `Db`, `F#`, `Cm`).
- `getChordById` resolves aliases (`'Emin7'` -> `Em7`, `'D/F#-var1'` / `'D-var1/F#'` -> `D/F#` with `alternateVoicings` populated) and returns `undefined` for `'toString'`.
- `CHORD_COLLECTIONS` has length `>= 22`, non-empty `chordIds`, and every `chordId` resolves via `getChordById(id)`.

- [ ] **Step 3: Run test to verify it fails**

Run: `npx vitest run src/data/chordExpansion.test.ts`
Expected: FAIL because `CORE_CHORDS`, `getChordById` aliases, and `CHORD_COLLECTIONS` do not exist yet.

- [ ] **Step 4: Implement `scripts/import-justin-assets.mjs` (MusicXML chord parser + `LearningPathExerciseDefinition.json` collections) and run it**

Parse `StandardGuitarInstrumentDefinitionExtended.xml` (including `<degree>` `add9`/`add2`, `<barre>`, `<fingering>0..5`, `baseFret` calculation for high-neck shapes like `Eb`) and `LearningPathExerciseDefinition.json` (22 collections, normalizing `X/Bass-varN` <-> `X-varN/Bass` and stripping sentinel `'1'`). Generate `src/data/justinExtendedChords.ts` and `src/data/chordCollections.ts`.

- [ ] **Step 5: Update `src/data/chords.ts`, `ChordDiagram.tsx` (`finger === 5 ? 'T' : finger`), `PracticeLogTab.tsx` (`CORE_CHORDS`), `OnboardingModal.tsx` (`CORE_CHORDS`), and `contentIntegrity.test.ts`**

Update `chords.ts` to export `CORE_CHORDS`, `CHORDS`, `CHORD_ALIAS_MAP`, and alias-aware `getChordById`; update `ChordDiagram.tsx` to render `'T'` for thumb `5`; update `PracticeLogTab.tsx` & `OnboardingModal.tsx` to use `CORE_CHORDS`; update `contentIntegrity.test.ts` to assert `CORE_CHORDS` length `38` and `CHORDS.length >= 135`.

- [ ] **Step 6: Run tests and typecheck**

Run: `npm run typecheck && npx vitest run src/data/chordExpansion.test.ts src/data/contentIntegrity.test.ts`
Expected: PASS.

- [ ] **Step 7: Commit Task 1**

```bash
git add src/domain/types.ts src/components/guitar/ChordDiagram.tsx scripts/import-justin-assets.mjs src/data/justinExtendedChords.ts src/data/chordCollections.ts src/data/chords.ts src/components/practice/PracticeLogTab.tsx src/components/layout/OnboardingModal.tsx src/data/contentIntegrity.test.ts src/data/chordExpansion.test.ts
git commit -m "feat: expand chord catalog from MusicXML (141 chords) and import 22 chord collections"
```

---

### Task 2: 44 Strumming Patterns, 8 Time Signatures & Multi-Meter Playback/Canvas/Sync Engines

**Files:**
- Create: `src/data/justinStrummingPatterns.ts` (generated by `scripts/import-justin-assets.mjs`)
- Create: `src/data/timeSignatures.ts`
- Modify: `scripts/import-justin-assets.mjs`
- Modify: `src/data/strummingPatterns.ts:1-158`
- Modify: `src/audio/songPlaybackEngine.ts:90-260,261-490`
- Modify: `src/audio/metronomeEngine.ts:85-147`
- Modify: `src/components/guitar/ChordHighwayCanvas.tsx:14-120,200-456`
- Modify: `src/audio/youtubeTimeline.ts:26-257`
- Modify: `src/data/contentIntegrity.test.ts:20-35`
- Test: `src/audio/multiMeterPlayback.test.ts`

**Interfaces:**
- Consumes: `TimeSignature`, `StrummingPattern`, `FlattenedMeasure` from `src/domain/types.ts`; `getStrummingPatternById` from `src/data/strummingPatterns.ts`.
- Produces:
  - `CORE_STRUMMING_PATTERNS` (12), `JUSTIN_STRUMMING_PATTERNS` (44 + meter defaults), `STRUMMING_PATTERNS`, `STRUMMING_PATTERN_MAP`, `getStrummingPatternById` (`src/data/strummingPatterns.ts`)
  - `TIME_SIGNATURES: TimeSignatureInfo[]`, `TIME_SIGNATURE_MAP`, `getTimeSignatureInfo(ts)` (`src/data/timeSignatures.ts`)
  - Per-measure `strummingPatternId` scheduling & variable-width Canvas/YouTube timeline helpers (`SongPlaybackEngine`, `ChordHighwayCanvas`, `YouTubeSyncTimeline`)

- [ ] **Step 1: Write the failing test `src/audio/multiMeterPlayback.test.ts`**

Assert:
- `STRUMMING_PATTERNS.length >= 56` (`CORE_STRUMMING_PATTERNS` length `12`, all 44 JustinGuitar IDs present, `strum-12-0` has `beatsPerBar: 4, subdivision: 3, timeSignature: '12/8'`, `strum-9-1` has `beatsPerBar: 3, subdivision: 3, timeSignature: '3/4'`, `strum-18-0` has `beatsPerBar: 6, subdivision: 3, timeSignature: '6/8'`, `strum-16-4` normalized to `beatsPerBar: 4, subdivision: 4`).
- `TIME_SIGNATURES` covers all 8 `TimeSignature` values (`4/4, 3/4, 6/8, 2/4, 12/8, 5/4, 6/4, 3/8`).
- `computeCumulativeMeasureTimeline(measures, bpm, tempoMult)` returns exact cumulative start/end seconds and proportional widths where a `2/4` measure takes half the duration/width of a `4/4` measure, and `YouTubeSyncTimeline` resolves bar indices accurately across a mixed `4/4 + 2/4` song.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/audio/multiMeterPlayback.test.ts`
Expected: FAIL with missing `timeSignatures` / `STRUMMING_PATTERNS` entries / timeline helpers.

- [ ] **Step 3: Extend `scripts/import-justin-assets.mjs` to generate `src/data/justinStrummingPatterns.ts`, create `src/data/timeSignatures.ts`, and update `src/data/strummingPatterns.ts`**

Map all 44 `GuitarStrummingPatternDefinitions.json` patterns cleanly (`12-*` -> `12/8, beatsPerBar: 4, subdivision: 3`; `9-1` -> `3/4, beatsPerBar: 3, subdivision: 3`; `18-*` -> `6/8, beatsPerBar: 6, subdivision: 3`; `16-4/5/6` -> `4/4, beatsPerBar: 4, subdivision: 4`), add meter default patterns (`meter-2-4`, `meter-12-8`, `meter-5-4`, `meter-6-4`, `meter-3-8`), and export `CORE_STRUMMING_PATTERNS` + `STRUMMING_PATTERNS`.

- [ ] **Step 4: Upgrade `SongPlaybackEngine`, `MetronomeEngine`, `ChordHighwayCanvas`, and `YouTubeSyncTimeline` for multi-meter & 2/4–12/8–5/4 accents**

- Add `computeCumulativeMeasureTimeline` helper in `src/audio/lookaheadScheduler.ts` (shared by `SongPlaybackEngine`, `ChordHighwayCanvas`, and `YouTubeSyncTimeline`).
- Update `SongPlaybackEngine` to resolve each measure's `StrummingPattern` (`measure.strummingPatternId`), generalize drum accents for `beatsPerBar` `2, 3, 4, 5, 6`, and record variable-duration `BarAnchor`s.
- Update `MetronomeEngine` to accent beat 1 (and beat 4 for `5/4`, `6/8`, `6/4`).
- Update `ChordHighwayCanvas` to render proportional measure widths, per-measure beat ticks/strum arrows, and cumulative time scrolling.
- Update `YouTubeSyncTimeline` to support optional `measures` for cumulative multi-meter bar lookup (falling back cleanly to uniform bar duration when `measures` omitted).

- [ ] **Step 5: Run tests & typecheck**

Run: `npm run typecheck && npx vitest run src/audio/multiMeterPlayback.test.ts src/audio/songPlaybackEngine.test.ts src/audio/youtubeTimeline.test.ts src/audio/lookaheadScheduler.test.ts src/data/contentIntegrity.test.ts`
Expected: PASS.

- [ ] **Step 6: Commit Task 2**

```bash
git add scripts/import-justin-assets.mjs src/data/justinStrummingPatterns.ts src/data/strummingPatterns.ts src/data/timeSignatures.ts src/audio/lookaheadScheduler.ts src/audio/songPlaybackEngine.ts src/audio/metronomeEngine.ts src/components/guitar/ChordHighwayCanvas.tsx src/audio/youtubeTimeline.ts src/pages/SongPlayerPage.tsx src/data/contentIntegrity.test.ts src/audio/multiMeterPlayback.test.ts
git commit -m "feat: import 44 strumming patterns, expand 8 time signatures, and support multi-meter playback"
```

---

### Task 3: Maximum-Scope Full Song Import (`public/data/justin-re-songs.json` + Static Index) & Backup Limit `1000`

**Files:**
- Modify: `src/domain/backupSchema.ts:160,459`
- Modify: `src/domain/backupSchema.test.ts:470-490`
- Modify: `scripts/import-justin-re-songs.mjs`
- Create: `public/data/justin-re-songs.json`
- Create: `src/data/justinReSongIndex.ts`
- Create: `src/data/justinSongsLoader.ts`
- Delete: `src/data/justinReSongs.ts` (replaced by lazy JSON + static index)
- Modify: `src/data/songs.ts`
- Modify: `src/data/songLookup.ts`
- Modify: `vite.config.ts:81`
- Modify: `src/data/justinReSongs.test.ts`

**Interfaces:**
- Consumes: `CHORD_MAP`, `getChordById` from `src/data/chords.ts`; `STRUMMING_PATTERN_MAP` from `src/data/strummingPatterns.ts`; `MODULE_MAP` from `src/data/curriculum.ts`; `SongCatalogIndexEntry` from `src/domain/types.ts`.
- Produces:
  - `public/data/justin-re-songs.json` (~1,304 full `Song` objects)
  - `JUSTIN_RE_SONG_INDEX: SongCatalogIndexEntry[]`, `JUSTIN_RE_SONG_INDEX_MAP`, `getJustinReSongMeta(id)`, `isJustinReSongId(id)` (`src/data/justinReSongIndex.ts`)
  - `loadJustinReSongs(): Promise<Song[]>`, `getLoadedJustinReSongById(id: string): Song | undefined`, `resolveAnySongAsync(id: string): Promise<Song | undefined>` (`src/data/justinSongsLoader.ts` / `src/data/songLookup.ts`)

- [ ] **Step 1: Add failing tests in `src/domain/backupSchema.test.ts` (for 533-bar & 1000-bar `customSongLyrics` and `loopRange.endBar`) and update `src/data/justinReSongs.test.ts` to test `loadJustinReSongs()` & `justinReSongIndex`**

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/domain/backupSchema.test.ts src/data/justinReSongs.test.ts`
Expected: FAIL because `backupSchema` max is `200`/`500` and `justinSongsLoader.ts` / `justinReSongIndex.ts` do not exist yet.

- [ ] **Step 3: Update `src/domain/backupSchema.ts` limits to `1000` and rewrite `scripts/import-justin-re-songs.mjs` for maximum-scope import**

In `scripts/import-justin-re-songs.mjs`:
- Load all chords (`CORE_CHORDS` + `EXTENDED_CHORDS` + `CHORD_ALIAS_MAP`) and all strumming patterns (`STRUMMING_PATTERN_MAP`) from `src/data/`.
- Process all 1,437 catalog songs: exclude `Essential Ukulele` (3), `Hidden` (37), `< 4` chord bars, and songs with chords outside `getChordById`; deduplicate exact internal `(normalizedTitle, artist)` duplicates (keeping richest arrangement), while keeping full-length songs whose titles overlap the 44 built-in `SONGS`.
- Normalize `1/4 -> 2/4` and `12/4 | 4/2 -> 4/4`; pick dominant meter as `song.timeSignature` and set per-measure `strummingPatternId` when another meter appears mid-song; compress `3+` chord bars to `{ chordId: chords[0].name, secondChordId: chords[Math.floor(chords.length / 2)].name }` when distinct; map `strum` (`none`, `""`, invalid, `12/8` `"4-1"`) to playable meter-matching pattern IDs; clamp BPM to `40..240`; infer `key` & `defaultCapo`; preserve `artist`, `genres`, `sourceModuleTag`.
- Write `public/data/justin-re-songs.json` and `src/data/justinReSongIndex.ts`, and remove `src/data/justinReSongs.ts`.

- [ ] **Step 4: Implement `src/data/justinSongsLoader.ts`, update `src/data/songLookup.ts`, update `vite.config.ts` (`globPatterns` to include `json`), and run importer**

Run `node scripts/import-justin-re-songs.mjs` and verify >1,250 songs written cleanly.

- [ ] **Step 5: Run tests and typecheck**

Run: `npm run typecheck && npx vitest run src/domain/backupSchema.test.ts src/data/justinReSongs.test.ts src/data/contentIntegrity.test.ts`
Expected: PASS.

- [ ] **Step 6: Commit Task 3**

```bash
git add -A src/domain/backupSchema.ts src/domain/backupSchema.test.ts scripts/import-justin-re-songs.mjs public/data/justin-re-songs.json src/data/justinReSongIndex.ts src/data/justinSongsLoader.ts src/data/justinReSongs.ts src/data/songLookup.ts vite.config.ts src/data/justinReSongs.test.ts
git commit -m "feat: import full 1300+ song catalog to lazy JSON with static index and 1000-bar backup support"
```

---

### Task 4: 3 Dedicated Tabs in `ToolsPage` (`/tools`) & Extended Chord Mastery UI

**Files:**
- Create: `src/components/tools/StrummingPatternsPanel.tsx`
- Create: `src/components/tools/TimeSignaturesPanel.tsx`
- Create: `src/components/tools/ChordCollectionsPanel.tsx`
- Modify: `src/components/tools/MetronomePanel.tsx:1-60,140-175`
- Modify: `src/pages/ToolsPage.tsx:14-301`
- Modify: `src/components/layout/AppShell.tsx:80-135` (optional desktop sidebar quick-links under `Công cụ`)

**Interfaces:**
- Consumes: `STRUMMING_PATTERNS`, `getStrummingPatternById` (`src/data/strummingPatterns.ts`); `TIME_SIGNATURES` (`src/data/timeSignatures.ts`); `CHORDS`, `getChordById` (`src/data/chords.ts`); `CHORD_COLLECTIONS` (`src/data/chordCollections.ts`); `MetronomeEngine`, `StrummingStepStrip`, `ChordDiagram`, `useAppStore` (`knownChordIds`, `toggleKnownChord`).
- Produces:
  - 3 dedicated interactive tabs in `ToolsPage.tsx`: `/tools?tab=strumming`, `/tools?tab=time-signatures`, `/tools?tab=collections`, plus URL-synced `?pattern=<id>` / `?chord=<id>` handoff into `Metronome` & `Kho hợp âm`.

- [ ] **Step 1: Update `MetronomePanel.tsx` to sync `initialPatternId`/`initialChordId` URL overrides and support all `CHORDS` in chord dropdown**

- [ ] **Step 2: Create `StrummingPatternsPanel.tsx`, `TimeSignaturesPanel.tsx`, and `ChordCollectionsPanel.tsx`**

- `StrummingPatternsPanel`: filter by `TimeSignature` + search, render `StrummingStepStrip`, show `D/U/X` pattern steps, preview audio via `MetronomeEngine`, jump to `/tools?tab=metronome&pattern=<id>` or `/song?strum=<id>`.
- `TimeSignaturesPanel`: cards for all 8 `TimeSignature`s with beat-grouping explanation, live click preview via `MetronomeEngine`, compatible patterns, and link to `/song?ts=<meter>`.
- `ChordCollectionsPanel`: render all 22+ `CHORD_COLLECTIONS` with search/category filter, clickable `ChordDiagram`s (using `getChordById`), 1-click **"Đánh dấu đã biết"** toggle updating `knownChordIds`, jump to `/tools?tab=chords&chord=<id>`, `/practice?tab=omc`, or `/song?q=<id>`.

- [ ] **Step 3: Wire the 3 tabs & `?pattern`/`?chord` + known-status filter into `ToolsPage.tsx` (and desktop sidebar shortcuts in `AppShell.tsx`)**

- [ ] **Step 4: Run typecheck & tests**

Run: `npm run typecheck && npm test`
Expected: PASS.

- [ ] **Step 5: Commit Task 4**

```bash
git add src/components/tools/StrummingPatternsPanel.tsx src/components/tools/TimeSignaturesPanel.tsx src/components/tools/ChordCollectionsPanel.tsx src/components/tools/MetronomePanel.tsx src/pages/ToolsPage.tsx src/components/layout/AppShell.tsx
git commit -m "feat: add Strumming Patterns, Time Signatures, and Chord Collections tabs to ToolsPage"
```

---

### Task 5: Update `/song` (`JustinSongsPage`), `SongPlayerPage`, & Practice Logs for Async 1,300+ Catalog

**Files:**
- Modify: `src/domain/justinSongFilters.ts`
- Modify: `src/domain/justinSongFilters.test.ts`
- Modify: `src/pages/JustinSongsPage.tsx`
- Modify: `src/pages/SongPlayerPage.tsx`
- Modify: `src/components/practice/PracticeAnalyticsPanel.tsx`
- Modify: `src/components/practice/PracticeLogTab.tsx`
- Modify: `src/components/guitar/ChordHighwayCanvas.tsx` (verify `SongPlayerPage` passes `measures` to `YouTubeVocalDock`/`YouTubeSyncTimeline` if needed)

**Interfaces:**
- Consumes: `loadJustinReSongs` (`src/data/justinSongsLoader.ts`), `getJustinReSongMeta` (`src/data/justinReSongIndex.ts`), `resolveAnySongAsync` (`src/data/songLookup.ts`), `getChordById` (`src/data/chords.ts`), `STRUMMING_PATTERN_MAP` (`src/data/strummingPatterns.ts`).

- [ ] **Step 1: Add failing filter tests in `src/domain/justinSongFilters.test.ts` for `timeSignature`, `strummingPatternId`, `query` matching `genres`/`sourceModuleTag`, and `JUSTIN_RE_SONG_INDEX` metadata lookup**

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/domain/justinSongFilters.test.ts`
Expected: FAIL because `timeSignature` and `strummingPatternId` filter options are missing.

- [ ] **Step 3: Update `src/domain/justinSongFilters.ts` with `timeSignature`, `strummingPatternId`, `extractJustinTimeSignatures`, `extractJustinStrummingPatternIds` and verify tests pass**

- [ ] **Step 4: Update `JustinSongsPage.tsx`, `SongPlayerPage.tsx`, `PracticeAnalyticsPanel.tsx`, and `PracticeLogTab.tsx`**

- `JustinSongsPage.tsx`: load songs via `loadJustinReSongs()` (with loading skeleton & retry), add `?ts=` and `?strum=` filters, guard `Object.prototype.hasOwnProperty.call(MODULE_MAP, rawModule)`, use `getChordById` for chord badges, and paginate 60 songs per step (`Hiển thị thêm`).
- `SongPlayerPage.tsx`: resolve built-in songs synchronously and `jg-re-*` songs via `resolveAnySongAsync` (showing clean loading card on direct `/song/:id` refresh), resolve chords via `getChordById`, and pass `measures` to `YouTubeVocalDock`/`YouTubeSyncTimeline` if multi-meter.
- `PracticeAnalyticsPanel.tsx` & `PracticeLogTab.tsx`: resolve titles synchronously via `getSongById(id) ?? getJustinReSongMeta(id)` so practice logs/analytics resolve all 1,300+ songs immediately without async lag.

- [ ] **Step 5: Run typecheck & tests**

Run: `npm run typecheck && npm test`
Expected: PASS.

- [ ] **Step 6: Commit Task 5**

```bash
git add src/domain/justinSongFilters.ts src/domain/justinSongFilters.test.ts src/pages/JustinSongsPage.tsx src/pages/SongPlayerPage.tsx src/components/practice/PracticeAnalyticsPanel.tsx src/components/practice/PracticeLogTab.tsx
git commit -m "feat: wire async 1300+ song catalog with time-signature/strumming filters and pagination"
```

---

### Task 6: Full Build, Offline PWA Check & Final Review

**Files:**
- Modify (only if verification surfaces issues)

- [ ] **Step 1: Run `npm run typecheck && npm test && npm run build`**

Verify 0 TS errors, all unit tests passing, Vite build producing small entry chunk + `dist/data/justin-re-songs.json` included in `dist/sw.js` precache manifest.

- [ ] **Step 2: Verify live UI in browser (or dev server) across `/tools?tab=strumming`, `/tools?tab=time-signatures`, `/tools?tab=collections`, `/song`, and `/song/:songId` (including a `2/4` or `12/8` or multi-meter song)**

- [ ] **Step 3: Run whole-branch code review & finalize**
