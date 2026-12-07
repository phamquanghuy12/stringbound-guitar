# Full `justin_guitar_re` Expansion: Strumming Patterns, Time Signatures, Chord Collections & Full Song Catalog

**Date:** 2026-12-07  
**Status:** Ready for user approval (builder check resolved)  
**Scope:** Core music theory/rhythm/chord expansion (`src/domain`, `src/data`, `src/audio`, `src/components`), 3 new dedicated tabs inside `ToolsPage` (`/tools`), and maximum-scope import (~1,300+ songs) of `justin_guitar_re` into `/song` via lazy-loaded JSON (`public/data/justin-re-songs.json`) + lightweight static metadata index (`src/data/justinReSongIndex.ts`).

## Intent & Why

After proving the `Song` tab with 100 songs from `/Users/vking34/Downloads/justin_guitar_re`, the user chose **Phương án 1** (3 dedicated tabs inside `/tools`) and **Mức tối đa** (import all compatible song data) across all remaining musical assets from `justin_guitar_re`:
1. All **44 Strumming Patterns** from `extracted_textassets/GuitarStrummingPatternDefinitions.json`.
2. Expanded **Time Signatures** (`2/4`, `12/8`, `5/4`, `6/4`, `3/8` alongside `4/4`, `3/4`, `6/8`) supported across the scheduler, Metronome, Chord Highway, YouTube sync timeline, and Play-Along player.
3. All **154 chord voicings (141 unique chord names, including `<degree>` add9/add2 chords, `A7sus4`, thumb-over `D/F#`, and `-varN` variants)** from `extracted_textassets/StandardGuitarInstrumentDefinitionExtended.xml` plus **22 Chord Collections** from `extracted_textassets/LearningPathExerciseDefinition.json`.
4. **Maximum-scope song import (~1,300+ songs)** into `/song` (`public/data/justin-re-songs.json`) without bloating Vite's entry bundle or breaking the 44 built-in `SONGS`.

## Goals, Non-Goals & Anti-Goals

- **Goals:**
  - Expand `CHORDS` (`src/data/chords.ts`) into `CORE_CHORDS` (the original 38 Grade 1–3 curriculum chords, unchanged at indices `0..37`) + `EXTENDED_CHORDS` (all new unique canonical chords parsed from `StandardGuitarInstrumentDefinitionExtended.xml`, total ~141 canonical chords), supporting `FingerNumber = 0 | 1 | 2 | 3 | 4 | 5` (`5` = Thumb `T` rendered in `ChordDiagram.tsx`).
  - Import the **22 Chord Collections** from `LearningPathExerciseDefinition.json` into `src/data/chordCollections.ts` and expose them in a dedicated **`Chord Collections`** tab (`/tools?tab=collections`) with interactive strum + "Đánh dấu đã biết" toggle so users can mark extended song chords known directly.
  - Expand `STRUMMING_PATTERNS` (`src/data/strummingPatterns.ts`) with all **44 patterns** from `GuitarStrummingPatternDefinitions.json` (preserving the 12 core built-in pattern IDs untouched) and expose them in a dedicated **`Strumming Patterns`** tab (`/tools?tab=strumming`) with beat/stroke preview and 1-click launch into Metronome or `/song`.
  - Expand `TimeSignature` (`src/domain/types.ts`) to `'4/4' | '3/4' | '6/8' | '2/4' | '12/8' | '5/4' | '6/4' | '3/8'`, upgrade `SongPlaybackEngine`, `MetronomeEngine`, `ChordHighwayCanvas`, and `YouTubeSyncTimeline` for variable/multi-meter bars, and expose a dedicated **`Time Signatures`** tab (`/tools?tab=time-signatures`).
  - Import **all ~1,300+** non-Hidden, non-Ukulele songs covered by the expanded chord catalog from `justin_guitar_re` into `public/data/justin-re-songs.json` + lightweight static title manifest `src/data/justinReSongIndex.ts`, loaded lazily via `src/data/justinSongsLoader.ts` with paginated rendering (`60`/batch) on `/song` and filters for Readiness, Search, Artist, Genre, Grade, Module, JG Module Tag, **Time Signature**, and **Strumming Pattern**.
  - Raise `backupSchema.ts` `customSongLyrics` and `loopRange.endBar` max length from `500` to `1000` so the longest imported song (`jg-re-4919`, 533 bars) backs up and restores cleanly.
- **Non-Goals:**
  - Changing the 44 built-in `SONGS` (`src/data/songs.ts`), `CORE_CHORDS` (38) mastery matrix in `PracticeLogTab`, `OnboardingModal` Grade 1–2 chord checklist, or Grade 1–3 curriculum lessons (`curriculum.ts`).
  - Importing copyrighted song lyrics (`type: lyric`) or Musopia `.m4a` streaming URLs.
  - Generating synthetic voicings for the ~89 songs whose rare chords (`Gb`, `C#7`, `Ab7`, `F#7`, `F#m7`, etc.) do not appear in `StandardGuitarInstrumentDefinitionExtended.xml`.
- **Anti-Goals:**
  - Bundling an 8+ MB static `.ts` array of ~1,300 songs into Vite's initial entry or `PracticePage` chunks.
  - Adding 3 extra columns (`grid-cols-9`) to the 375px mobile bottom navigation bar.

## Architecture & Settled Design Calls

### 1. Chords, `<degree>` Parsing, Variants & `knownChordIds` UX
- **Types (`src/domain/types.ts`):**
  - `FingerNumber = 0 | 1 | 2 | 3 | 4 | 5` (`5` renders `'T'` for thumb in `ChordDiagram.tsx`).
  - `ChordCollection`: `{ id: string; category: string; title: string; subtitle: string; description: string; chordIds: string[] }`.
  - Optional `alternateVoicings?: Array<{ label: string; frets: ChordDefinition['frets']; fingers: ChordDefinition['fingers']; baseFret: number; barres?: BarreSpec[] }>` on `ChordDefinition`.
- **Builder-check call — MusicXML `<degree>` & `-varN` / `Emin7` modeling:**
  - Parse `<degree>` elements in `StandardGuitarInstrumentDefinitionExtended.xml` (`9, add` → `add9`; `2, add` → `add2`) so `Fadd9`, `Gadd9`, `Dadd9`, `Aadd9`, `Eadd9`, `Badd9`, and `Cadd2/B` do not overwrite base `F/C/G/D/A/E/B/C/B` entries (yielding **141 unique chord names** in XML, including `A7sus4-var1` and `Cadd2/B`).
  - Keep `CORE_CHORDS` (38) unchanged at the start of `CHORDS`, append unique canonical new chords (`EXTENDED_CHORDS`, normalizing `A7sus4-var1` → `A7sus4`), attach `-var1/-var2/-var3` variants as `alternateVoicings` on their canonical chord (`G`, `D/F#`, `C/E`, `C/G`, `G/B`, `G5`, `A`, `A7sus4`) plus a `CHORD_ALIAS_MAP` (`Emin7` → `Em7`, `D/F#-var1` / `D-var1/F#` → `D/F#`), so `ToolsPage` / `ChordPerfectPanel` / `OmcTrainerPanel` stay clean without duplicate `-var1` clutter while every item in `CHORD_COLLECTIONS` resolves cleanly!
- **Builder-check call — `knownChordIds` UX for extended song chords:**
  - `PracticeLogTab` mastery matrix and `OnboardingModal` explicitly use `CORE_CHORDS` (38) so existing Grade 1–3 onboarding & progress metrics stay intact.
  - `ToolsPage` (`Kho hợp âm & Cần đàn`, showing all ~141 `CHORDS`) gains an `"Đã biết / Chưa biết"` filter, and `ChordCollectionsPanel` (`/tools?tab=collections`) includes a 1-click **"Đánh dấu đã biết"** toggle per chord so users can unlock extended chords used in `/song` Readiness filtering effortlessly.

### 2. Strumming Patterns & Triplet / Silent Fallbacks
- **Data (`src/data/strummingPatterns.ts`):**
  - Preserve `CORE_STRUMMING_PATTERNS` (12 built-in patterns).
  - Import all **44 patterns** from `GuitarStrummingPatternDefinitions.json` as `JUSTIN_STRUMMING_PATTERNS` (`down -> 'D'`, `up -> 'U'`, `muted -> 'X'`, `none | invisible -> '-'`).
- **Builder-check call — Triplet encoding & `beats=8` normalization:**
  - Keep `subdivision: 3` for `12-*` (`beatsPerBar: 4`, 12 steps), `9-1` (`beatsPerBar: 3`, 9 steps), and `18-*` (`beatsPerBar: 6`, 18 steps), preserving exact triplet timing without collapsing `18-*` or losing triplet rest accuracy.
  - Normalize `16-4`, `16-5`, `16-6` (`beats: 8, steps: 16`) to `beatsPerBar: 4, subdivision: 4` (16 sixteenth steps per 4/4 bar).
- **Builder-check call — Silent/invalid `strum` fallback:**
  - Songs in `songcatalog.json` with `strum: "none"`, `""`, or invalid codes (`"4--1"`, `"6-5"`, `"Part 2"`) map to playable meter-matching patterns (`down-quarter`, `waltz-3-4`, `slow-6-8`, `meter-2-4`, `strum-12-0`, `meter-5-4`), and `12/8` songs tagged `"4-1"` map to `strum-12-0` (`beatsPerBar: 4, subdivision: 3`), guaranteeing zero silent Play-Along songs and strict `pattern.timeSignature === song.timeSignature`.

### 3. Time Signatures, Multi-Meter Playback & Canvas/YouTube Sync
- **Builder-check call — `12/8`, `6/8`, `3/8`, `2/4`, `5/4`, `6/4` beat & accent semantics:**
  - `12/8` uses dotted-quarter beat (`beatsPerBar: 4, subdivision: 3`) matching `justin_guitar_re` BPMs (`46–93`) and `strum-12-*`; `6/8` stays `beatsPerBar: 6` (with `subdivision: 2` or `3`); `3/8` uses `beatsPerBar: 3, subdivision: 2`; `2/4` uses `2`; `5/4` uses `5` (3+2 accent on beats 1 & 4); `6/4` uses `6` (accent on beats 1 & 4).
  - Normalize rare 1-bar pickups `'1/4'` → `'2/4'` and `'12/4' | '4/2'` → `'4/4'` during import.
- **Builder-check call — Multi-meter `SongPlaybackEngine`, `ChordHighwayCanvas`, & `YouTubeSyncTimeline`:**
  - `SongPlaybackEngine` reads `getStrummingPatternById(measure.strummingPatternId)` per measure (using `song.strummingPatternId` for count-in), and `advanceSongCursor` uses the active bar's `steps.length`.
  - `ChordHighwayCanvas` computes per-measure visual width proportionally to bar duration (`barDuration / referenceBarDuration * baseBarWidth`) and draws beat ticks / strum arrows from each bar's resolved pattern so playhead velocity stays constant across `4/4 <-> 2/4` transitions.
  - `YouTubeSyncTimeline` accumulates per-measure durations (rather than assuming `barIndex * singleBarDuration`) when mapping YouTube time ↔ bar position.

### 4. Maximum-Scope Song Import (`~1,300+` Songs) & Async Lookup
- **Builder-check call — Lightweight static index + full lazy JSON:**
  - `scripts/import-justin-re-songs.mjs` outputs:
    1. `public/data/justin-re-songs.json` (all ~1,300+ songs with full `sections`, fetched once and cached by `src/data/justinSongsLoader.ts`, precached offline by `vite-plugin-pwa`).
    2. `src/data/justinReSongIndex.ts` (~70 KB raw metadata map `id -> { id, titleVi, artist, grade, moduleId, timeSignature, sourceModuleTag }`, no `sections`!), so `PracticeLogTab`, `PracticeAnalyticsPanel`, and `getSongRoutePath` resolve titles synchronously with zero fetch waterfall while `SongPlayerPage` shows a brief loading state on direct `/song/:id` navigation until `loadJustinSongs()` finishes.
- **Builder-check call — Deduplication at maximum scope:**
  - Deduplicate exact internal duplicates within `songcatalog.json` (by `normalizedTitle + artist`, keeping the richest arrangement), while **keeping** the ~11 full-length `justin_guitar_re` arrangements whose titles also exist in simplified form in `Bài hát` (`SONGS`), since the user explicitly requested maximum scope in the independent `Song` tab.
  - Compress `3–7` chord bars into `{ chordId: chords[0].name, secondChordId: chords[Math.floor(chords.length / 2)].name }` when distinct, clamp outlier BPMs (`255`, `277`) or allow `35..280` BPM, and raise `backupSchema.ts` `customSongLyrics` / `loopRange.endBar` max from `500` to `1000`.

### 5. Navigation (`ToolsPage` 3 New Tabs)
- Keep the 6 top-level mobile/desktop nav destinations intact (`Hôm nay | Lộ trình | Bài hát | Song | Luyện tập | Công cụ`).
- Expand `ToolsPage.tsx` (`ToolsTab`) to 6 dedicated tabs: `Tuner | Metronome | Kho hợp âm | Strumming Patterns | Time Signatures | Chord Collections`, plus optional direct desktop sidebar quick-links under `Công cụ`.
- Expand `JustinSongsPage.tsx` filters to include **Time Signature (`Nhịp`)** and **Strumming Pattern (`Điệu quạt`)** alongside Search / Artist / Genre / Grade / Module / JG Module / Readiness, with `60`-card incremental pagination (`Hiển thị thêm`).

## Left to Builder

- Visual layout details of `StrummingPatternsPanel`, `TimeSignaturesPanel`, and `ChordCollectionsPanel` matching `ToolsPage` tokens.
- Automated `grade` / `category` / `nameVi` generation rules for the ~103 extended chords.
