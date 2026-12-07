# `Song` Tab & 100-Song `justin_guitar_re` Import Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Initialize an isolated Git repo and `feat/song-tab-justin-re-100` branch in `guitar/`, import 100 Grade/Module-filtered songs from `/Users/vking34/Downloads/justin_guitar_re` into a dedicated dataset, and expose them in a new top-level `Song` tab (`/song`, `/song/:songId`) connected to the existing Play-Along engine.

**Architecture:** Keep the 44 built-in `SONGS` (`src/data/songs.ts`) and `contentIntegrity.test.ts` untouched while generating `src/data/justinReSongs.ts` (`JUSTIN_RE_SONGS`, 100 songs) via a reproducible Node script `scripts/import-justin-re-songs.mjs`. Add a new top-level `Song` route (`/song` → `JustinSongsPage`, `/song/:songId` → `SongPlayerPage`) with shared lookup/routing helpers (`getAnySongById`, `getSongRoutePath`) and pure filter logic (`src/domain/justinSongFilters.ts`) so filtering, Play-Along playback, Mic scoring, and practice logs all work uniformly.

**Tech Stack:** TypeScript 5.7, React 19, React Router 7, Tailwind CSS 4, Vite 6, Vitest 3, Node.js ESM (`scripts/import-justin-re-songs.mjs`).

**Spec:** `docs/superpowers/specs/2026-12-07-song-tab-justin-re-design.md`

## Global Constraints

- Ignore `/Users/vking34/Downloads/data`; read ONLY `/Users/vking34/Downloads/justin_guitar_re/songdata/songcatalog.json` and `songdata/chords/*.json`.
- Import **exactly 100** unique, non-Ukulele, non-Hidden songs not overlapping the 44 built-in songs in `src/data/songs.ts` or `src/data/songYouTubeTracks.ts`.
- Every imported song must have `>= 8` non-empty bars, 1 consistent meter in `{'4/4', '3/4', '6/8'}`, `<= 2` chords per bar, `45 <= bpm <= 210`, all chords present in `CHORD_MAP` (38 chords), and valid `strummingPatternId` / `moduleId`.
- Do NOT import copyrighted lyrics (`type: lyric` in `structures/*.json`) or Musopia `.m4a` streaming URLs; imported songs omit `SONG_LYRICS` entries and use Synth playback.
- Keep `SONGS` (`44` songs) in `src/data/songs.ts` and existing assertions in `src/data/contentIntegrity.test.ts` intact.
- Initialize `.git` inside `/Users/vking34/Documents/vibecode2/guitar` only; never modify `/Users/vking34/.git`.

## Review Focus

- **Prototype-property & ID collision:** `getAnySongById('toString')` must return `undefined`, and no `jg-re-*` ID may collide with `SONG_MAP`. Covered in Task 2 (`justinReSongs.test.ts`).
- **Mid-song empty bars or malformed measures:** Empty `chords: []` bars after leading count-in trim must inherit the previous chord (or be skipped before the first chord) so `chordId` is always a valid `CHORD_MAP` key. Covered in Task 2 (`justinReSongs.test.ts`).
- **Module-to-Grade alignment:** `justin_guitar_re` tag `Module 8` contains Grade 3 chords (`Em7`, `Dsus4`); Stringbound `grade` (`1 | 2 | 3`) and `moduleId` (`g1-m0..g3-m9`) must reflect actual `CHORD_MAP` chord grades while keeping `sourceModuleTag` searchable/filterable. Covered in Task 2 & Task 3 (`justinReSongs.test.ts`, `justinSongFilters.test.ts`).
- **Sidebar auto-collapse & mobile 6-tab bar:** Navigating to `/song/:songId` must collapse the desktop sidebar (`isSongPlayerRoute` in `AppShell.tsx`) and `NAV_ITEMS` mobile bottom nav must use `grid-cols-6` without overlapping labels. Covered in Task 3 & Task 4.
- **Practice history / analytics round-trip for `jg-re-*` songs:** `PracticeAnalyticsPanel` and `PracticeLogTab` must resolve titles via `getAnySongById` and link via `getSongRoutePath` (`/song/:songId`) rather than dropping or misrouting `jg-re-*` records. Covered in Task 3 (`justinSongFilters.test.ts` + `songs.ts` helper tests).

---

### Task 1: Isolated Git Repository & `feat/song-tab-justin-re-100` Branch

**Files:**
- Create: `.gitignore`

**Interfaces:**
- Produces: Isolated Git repo in `/Users/vking34/Documents/vibecode2/guitar` with baseline commit on `main` and active working branch `feat/song-tab-justin-re-100`.

- [ ] **Step 1: Create `.gitignore` in `/Users/vking34/Documents/vibecode2/guitar/.gitignore`**

Ignore `node_modules/`, `dist/`, `dev-dist/`, `.DS_Store`, `*.local`, and `.worktrees/`.

- [ ] **Step 2: Verify baseline tests & typecheck pass before committing**

Run: `npm run typecheck && npm test`
Expected: PASS (0 TS errors, all existing tests passing).

- [ ] **Step 3: Initialize local Git repo, verify ignored paths, commit `main`, and checkout `feat/song-tab-justin-re-100`**

Run inside `/Users/vking34/Documents/vibecode2/guitar`:
```bash
git init -b main
git status --short
git add .
git commit -m "chore: baseline Stringbound app before Song tab import"
git checkout -b feat/song-tab-justin-re-100
```
Expected: `git rev-parse --show-toplevel` prints `/Users/vking34/Documents/vibecode2/guitar`, `node_modules/` and `dist/` are excluded, and `git branch --show-current` prints `feat/song-tab-justin-re-100`.

---

### Task 2: `Song` Metadata Extension, Importer Script & 100-Song `JUSTIN_RE_SONGS` Catalog

**Files:**
- Modify: `src/domain/types.ts:128-144`
- Create: `scripts/import-justin-re-songs.mjs`
- Create: `src/data/justinReSongs.ts`
- Modify: `src/data/songs.ts:1700-1709`
- Test: `src/data/justinReSongs.test.ts`

**Interfaces:**
- Consumes: `Song`, `GradeId`, `SongStyle`, `TimeSignature`, `SongSection`, `SongMeasure` from `src/domain/types.ts`; `CHORD_MAP` from `src/data/chords.ts`; `MODULE_MAP` from `src/data/curriculum.ts`; `STRUMMING_PATTERN_MAP` from `src/data/strummingPatterns.ts`; `SONGS`, `SONG_MAP` from `src/data/songs.ts`.
- Produces:
  - Optional `artist?: string;` and `sourceModuleTag?: string;` on `Song` (`src/domain/types.ts`)
  - `JUSTIN_RE_SONGS: Song[]`, `JUSTIN_RE_SONG_MAP: Record<string, Song>`, `getJustinReSongById(id: string): Song | undefined`, `isJustinReSongId(id: string): boolean` (`src/data/justinReSongs.ts`)
  - `getAnySongById(id: string): Song | undefined`, `getSongRoutePath(songId: string): string` (`src/data/songs.ts`)

- [ ] **Step 1: Add optional `artist?: string` and `sourceModuleTag?: string` to `Song` in `src/domain/types.ts`**

Add both optional fields immediately after `subtitleVi: string;` on `Song`.

- [ ] **Step 2: Write the failing test `src/data/justinReSongs.test.ts`**

Create `src/data/justinReSongs.test.ts` asserting:
- `SONGS` still has length `44`.
- `JUSTIN_RE_SONGS` has length `100`, spans `Grade 1`, `Grade 2`, and `Grade 3`, and covers multiple `moduleId`s (including songs with `sourceModuleTag`).
- Every song ID starts with `'jg-re-'`, is unique, is absent from `SONG_MAP`, and `getJustinReSongById('toString') === undefined` and `getAnySongById('toString') === undefined`.
- `getAnySongById` resolves both `SONGS[0].id` and `JUSTIN_RE_SONGS[0].id`, and `getSongRoutePath` returns `/songs/${SONGS[0].id}` vs `/song/${JUSTIN_RE_SONGS[0].id}`.
- Every song in `JUSTIN_RE_SONGS` has `45 <= song.bpm <= 210`, `STRUMMING_PATTERN_MAP[song.strummingPatternId]` defined, `MODULE_MAP[song.moduleId!]` defined with matching `grade`, every measure chord (`chordId` and optional `secondChordId`) in `CHORD_MAP`, all `requiredChordIds` appearing in measures, and `resolveSongLyrics(song, undefined).lines.length === flattenSongMeasures(song).length`.

- [ ] **Step 3: Run test to verify it fails**

Run: `npx vitest run src/data/justinReSongs.test.ts`
Expected: FAIL because `src/data/justinReSongs.ts` and `getAnySongById` do not exist yet.

- [ ] **Step 4: Implement `scripts/import-justin-re-songs.mjs` and generate `src/data/justinReSongs.ts`**

Write `scripts/import-justin-re-songs.mjs` to:
1. Read `/Users/vking34/Downloads/justin_guitar_re/songdata/songcatalog.json` + `songdata/chords/<sid>.json` + chord grades from `src/data/chords.ts` + existing titles from `src/data/songs.ts` & `src/data/songYouTubeTracks.ts`.
2. Filter to clean real-artist songs (`!artist.toLowerCase().includes('musopian')`, non-Ukulele, non-Hidden, non-duplicate, `>= 8` chord bars, single meter in `4/4|3/4|6/8`, `<= 2` chords/bar, `45 <= round(bpm) <= 210`, all chords in `CHORD_MAP`).
3. Derive Stringbound `grade` from max chord grade, map `moduleId` to `g1-m0..g1-m7` / `g2-m4..g2-m6` / `g3-m7..g3-m8` by chord progression, preserve original Justin `Module N` tag in `sourceModuleTag` when present, map `strum` + `timeSignature` to `STRUMMING_PATTERN_MAP` IDs, and map `tags` to `SongStyle`.
4. Prioritize real-artist songs that have `sourceModuleTag`, then fill evenly across Grade 1 (`40`), Grade 2 (`35`), and Grade 3 (`25`) to **exact count 100** (deterministic sort), grouping bars into `sections` and generating `src/data/justinReSongs.ts`.
Run `node scripts/import-justin-re-songs.mjs`.

- [ ] **Step 5: Add `getAnySongById` and `getSongRoutePath` to `src/data/songs.ts`**

Import `getJustinReSongById` and `isJustinReSongId` from `./justinReSongs` and export `getAnySongById(id: string): Song | undefined` and `getSongRoutePath(songId: string): string` without modifying `SONGS` or `SONG_MAP`.

- [ ] **Step 6: Run integrity & existing tests**

Run: `npx vitest run src/data/justinReSongs.test.ts src/data/contentIntegrity.test.ts src/domain/analytics.test.ts`
Expected: PASS (all assertions pass; `SONGS` remains 44 and `JUSTIN_RE_SONGS` has 100 valid songs).

- [ ] **Step 7: Commit Task 2**

```bash
git add src/domain/types.ts scripts/import-justin-re-songs.mjs src/data/justinReSongs.ts src/data/songs.ts src/data/justinReSongs.test.ts
git commit -m "feat: import 100 Grade/Module-filtered songs from justin_guitar_re"
```

---

### Task 3: Filter Domain Logic, New `Song` Nav Tab, `JustinSongsPage` (`/song`) & Player/Analytics Wiring

**Files:**
- Create: `src/domain/justinSongFilters.ts`
- Test: `src/domain/justinSongFilters.test.ts`
- Create: `src/pages/JustinSongsPage.tsx`
- Modify: `src/components/layout/AppShell.tsx:24-45,237-264`
- Modify: `src/App.tsx:1-75`
- Modify: `src/pages/SongPlayerPage.tsx:46,80-102,735-750`
- Modify: `src/components/practice/PracticeAnalyticsPanel.tsx:14,85,192-198,699`
- Modify: `src/components/practice/PracticeLogTab.tsx:5,50,186`

**Interfaces:**
- Consumes: `JUSTIN_RE_SONGS`, `isJustinReSongId` from `src/data/justinReSongs.ts`; `getAnySongById`, `getSongRoutePath` from `src/data/songs.ts`; `MODULES`, `MODULE_MAP`, `LESSONS`, `getModuleBadgeLabel` from `src/data/curriculum.ts`; `evaluateSongReadiness`, `summarizeBestScoresBySong`, `summarizeSongPlayCounts` from `src/domain/analytics.ts`.
- Produces:
  - `JustinSongFilterState` and `filterJustinSongs(songs, knownChordIds, filters)` + `extractJustinModuleTags(songs)` in `src/domain/justinSongFilters.ts`
  - `JustinSongsPage` component in `src/pages/JustinSongsPage.tsx`
  - Top-level `Song` tab in `AppShell.tsx` and routes `/song`, `/song/:songId` in `App.tsx`

- [ ] **Step 1: Write the failing test `src/domain/justinSongFilters.test.ts`**

Test `filterJustinSongs` and `extractJustinModuleTags` with `JUSTIN_RE_SONGS` and `knownChordIds`:
- Filtering by `grade` (`'1'`, `'2'`, `'3'`), `moduleId` (e.g. `'g1-m2'`, `'g2-m6'`), `sourceModuleTag` (e.g. `'Module 2'`), `style`, `readiness` (`'ready'` / `'missing-one'`), and `query` (matching `titleVi`, `artist`, or chord ID).
- Verifying `extractJustinModuleTags(JUSTIN_RE_SONGS)` returns unique sorted `Module N` tags (`Module 1`, `Module 2`, ...).

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/domain/justinSongFilters.test.ts`
Expected: FAIL with missing module `src/domain/justinSongFilters`.

- [ ] **Step 3: Implement `src/domain/justinSongFilters.ts`**

Export `JustinSongFilterState`, `extractJustinModuleTags`, and `filterJustinSongs` reusing `evaluateSongReadiness` from `./analytics`.

- [ ] **Step 4: Run filter unit test to verify it passes**

Run: `npx vitest run src/domain/justinSongFilters.test.ts`
Expected: PASS.

- [ ] **Step 5: Add top-level `Song` tab in `src/components/layout/AppShell.tsx` and routes in `src/App.tsx`**

In `AppShell.tsx`:
- Add `{ to: '/song', label: 'Song', icon: Playlist, end: false }` (verify icon export in `@phosphor-icons/react`) to `NAV_ITEMS`.
- Update `isSongPlayerRoute` regex to `/^\/(songs|song)\/[^/]+/`.
- Update mobile bottom nav class `grid-cols-5` to `grid-cols-6`.
In `App.tsx`:
- Lazy-load `JustinSongsPage` and register `<Route path="/song" element={<JustinSongsPage />} />` and `<Route path="/song/:songId" element={<SongPlayerPage />} />`.

- [ ] **Step 6: Create `src/pages/JustinSongsPage.tsx` and update `SongPlayerPage.tsx`, `PracticeAnalyticsPanel.tsx`, `PracticeLogTab.tsx`**

- Build `JustinSongsPage.tsx` matching `SongsPage.tsx` visual tokens and card anatomy, with URL-synced filters for Readiness (`Tất cả (100)` / `Chơi được ngay` / `Thiếu 1 hợp âm`), Search (title, artist, chords), Grade (`1..3`), Stringbound Module (`g1-m0..g3-m9`), Justin Module Tag (`Module 0..13`), and Style, linking cards to `/song/${song.id}`.
- Update `SongPlayerPage.tsx` to load via `getAnySongById(songId)` and route back to `/song` when `isJustinReSongId(song.id)`.
- Update `PracticeAnalyticsPanel.tsx` and `PracticeLogTab.tsx` to use `getAnySongById` and `getSongRoutePath`.

- [ ] **Step 7: Run all unit tests and typecheck**

Run: `npm run typecheck && npm test`
Expected: PASS (0 TS errors, all test files pass).

- [ ] **Step 8: Commit Task 3**

```bash
git add src/domain/justinSongFilters.ts src/domain/justinSongFilters.test.ts src/pages/JustinSongsPage.tsx src/components/layout/AppShell.tsx src/App.tsx src/pages/SongPlayerPage.tsx src/components/practice/PracticeAnalyticsPanel.tsx src/components/practice/PracticeLogTab.tsx
git commit -m "feat: add top-level Song tab with Grade/Module filters and Play-Along wiring"
```

---

### Task 4: Full Build & Live Browser Verification

**Files:**
- Modify (only if browser verification surfaces visual/runtime issues)

- [ ] **Step 1: Run full verification suite (`typecheck`, `test`, `build`)**

Run: `npm run typecheck && npm test && npm run build`
Expected: PASS with 0 errors and clean Vite production bundle.

- [ ] **Step 2: Smoke-test `/song` and `/song/:songId` in headless/live browser**

Start `npm run dev` (or `npm run preview`), inspect `/song` (desktop + mobile viewport for 6-tab bottom bar, Grade/Module filtering, search), open a song at `/song/:songId`, verify Chord Highway + Grid + back-to-`/song` link, and confirm 0 console/page errors.

- [ ] **Step 3: Verify git state is clean and on the new branch**

Run: `git status --short && git branch --show-current && git log -n 4 --oneline`
Expected: Clean working tree on `feat/song-tab-justin-re-100` with baseline + feature commits.
