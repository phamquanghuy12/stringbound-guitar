# `Song` Tab & 100-Song `justin_guitar_re` Import Design

**Date:** 2026-12-07  
**Status:** Pending user approval  
**Scope:** New top-level `Song` tab (`/song`, `/song/:songId`), reproducible 100-song importer from `justin_guitar_re`, Play-Along integration, and isolated Git branch workflow (`guitar/`)

## Intent & Why

The user wants to import an initial batch of **100 songs** filtered by **Grade & Module** exclusively from `/Users/vking34/Downloads/justin_guitar_re` (ignoring `/Users/vking34/Downloads/data`), placed in a **dedicated new `Song` tab** separate from the existing 44 curated Play-Along songs & 8 Easy Riffs, on a **new Git branch**.

## Goals, Non-Goals & Anti-Goals

- **Goals:**
  - Initialize an isolated Git repository inside `/Users/vking34/Documents/vibecode2/guitar` (without touching `/Users/vking34/.git` in the parent home directory), commit the current codebase baseline to `main`, and work on a new branch `feat/song-tab-justin-re-100`.
  - Add a new top-level **`Song`** destination in `AppShell.tsx` (`Hôm nay | Lộ trình | Bài hát | Song | Luyện tập | Công cụ`) routing to `/song` and `/song/:songId`.
  - Add a reproducible importer script (`scripts/import-justin-re-songs.mjs`) that reads `/Users/vking34/Downloads/justin_guitar_re/songdata/songcatalog.json` + `songdata/chords/<id>.json` and outputs `src/data/justinReSongs.ts` containing **100 clean songs** filtered across **Grade 1–3** and **Modules**.
  - Support full Grade, Module, chord-readiness, style, and search filtering on `/song`, and open any imported song in the full Play-Along player (`SongPlayerPage`) with Chord Highway, Grid view, Tempo, Capo, A–B Loop, Synth backing, and Realtime Mic Chord Scoring.
- **Non-Goals:**
  - Modifying or merging into the 44 built-in `SONGS` in `src/data/songs.ts` or altering `contentIntegrity.test.ts`'s 44-song invariants.
  - Importing copyrighted song lyrics (`type: lyric` in `structures/*.json`) or Musopia `.m4a` streaming URLs.
  - Importing songs requiring chords outside the 38 chords in `src/data/chords.ts`, meters outside `4/4 | 3/4 | 6/8`, or `>2` chords in a single bar.
- **Anti-Goals:**
  - Committing home-directory dotfiles into `/Users/vking34/.git`.
  - Polluting `HomePage`, `LearnPage`, or `SongsPage` counts/recommendations with the 100 imported tracks.

## Approaches Considered

1. **Cách 1 — Top-level `Song` tab (`/song` + `/song/:songId`) with Grade/Module-balanced 100-song dataset (Selected by user):**
   - Adds a 6th top-level nav tab `Song` in `AppShell.tsx` (desktop sidebar + 6-column mobile bottom bar) and a dedicated `JustinSongsPage` (`src/pages/JustinSongsPage.tsx`).
   - Reuses `SongPlayerPage` at `/song/:songId` (with back link returning to `/song`), keeping `SONGS` (44) completely isolated in `/songs`.
   - *Trade-off:* Mobile bottom bar expands from 5 to 6 compact items (`grid-cols-6`), while giving `Song` clean top-level separation as requested.
2. **Cách 2 — 3rd segmented tab inside `/songs` (`SongsPage.tsx`) (Rejected by user):**
   - Keeps 5 nav items, but nests `Song` under `Bài hát` instead of creating an independent tab.

## Data Selection & Mapping Contract

- **Source filter rules (`justin_guitar_re`):**
  1. Exclude `Essential Ukulele` and `Hidden` songs.
  2. Exclude duplicates overlapping the existing 44 songs in `src/data/songs.ts` / `songYouTubeTracks.ts`.
  3. Require `>= 8` non-empty chord bars, a single consistent meter in `{'4/4', '3/4', '6/8'}`, `<= 2` chords per bar, `45 <= round(bpm) <= 210`, and 100% of chords present in `CHORD_MAP` (38 chords).
  4. Trim leading count-in empty bars (`chords: []`), group consecutive bars by `part` (`Intro`, `Verse`, `Chorus`, etc., falling back to `Main` if null), and map 1-chord / 2-chord bars to `SongMeasure` (`chordId`, `secondChordId`).
- **100-song Grade & Module selection:**
  - Assign Stringbound `grade` (`1 | 2 | 3`) from the highest chord grade in `requiredChordIds` (`chords.ts`), and map `moduleId` to Stringbound modules (`g1-m0..g1-m7`, `g2-m4..g2-m6`, `g3-m7..g3-m9`) by chord set while also preserving `sourceModuleTag` (e.g., `Module 2`) and `artist` on `Song`.
  - Prioritize non-duplicate real-artist `Module`-tagged songs first, then top up with clean real-artist songs balanced across Grade 1 (~40), Grade 2 (~35), and Grade 3 (~25) to reach **exactly 100 songs**.
- **Strumming mapping:** Map catalog `strum` codes (`1-1`, `4-1`, `8-1`, `8-2`, `8-3`, `3-1`, `6-0`, `12-0`, `12-1`, `16-1..3`, etc.) to existing `STRUMMING_PATTERNS` IDs matching each song's `timeSignature`.
- **Lyrics & integrity:** Imported songs have no entries in `SONG_LYRICS` (`resolveSongLyrics` safely renders section/instrumental cues and allows user-entered custom local lyrics). Dedicated unit tests verify all 100 songs in `JUSTIN_RE_SONGS` satisfy `CHORD_MAP`, `MODULE_MAP`, `STRUMMING_PATTERN_MAP`, and non-collision with `SONGS`.

## Left to Builder & Verification

- Initialize `.git` inside `guitar/`, create baseline commit on `main`, and branch `feat/song-tab-justin-re-100`.
- Implement importer script, `src/data/justinReSongs.ts`, `src/pages/JustinSongsPage.tsx`, `AppShell` + `App.tsx` + `SongPlayerPage.tsx` integration, and integrity/routing tests.
- Run `npm run typecheck`, `npm test`, and `npm run build` cleanly, plus verify `/song` and `/song/:songId` rendering.
