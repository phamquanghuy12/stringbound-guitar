# `thinhnger last course` — Grade 1 Capstone Module Design

**Date:** 2026-12-06  
**Status:** Approved by user  
**Scope:** Small-to-medium curriculum & content expansion in Stringbound (`src/domain`, `src/data`, `src/pages`, tests)

## Intent & Why

Learners finishing JustinGuitar Grade 1 Modules 0–7 currently have 23 built-in Play-Along songs covering early-to-late Grade 1 basics. The user wants a dedicated Grade 1 graduation practice module named **`thinhnger last course`** containing **10 of the best, most popular JustinGuitar Grade 1 Guitar songs**, **excluding every song already present in the app**, curated and ordered progressively from **Medium → Hard within Grade 1** so learners truly stress-test all 8 Grade 1 open chords (`A, D, E, Em, Am, Dm, C, G`), split bars, Capo usage, 6/8 time, Old Faithful, Rock 8th, Air Changes, and Dynamics before advancing to Grade 2.

## Goals, Non-Goals & Anti-Goals

- **Goals:**
  - Create a standalone Grade 1 module `g1-thinhnger-last-course` (`thinhnger last course`) positioned at the end of Grade 1 (`GRADES[0]`, after `g1-m7`).
  - Add 10 verified JustinGuitar Grade 1 Guitar songs (from `justinguitar.com/songs?grades=1&instruments=0`, zero overlap with existing 23 Grade 1 songs), ordered **Medium → Hard** (`1` to `10`).
  - Keep 100% of all 10 songs within the 8 Grade 1 open chords (`A, D, E, Em, Am, Dm, C, G`) so every song is immediately playable ("Chơi được ngay") upon finishing Grade 1.
  - Provide 1 capstone study-guide lesson (`l-g1-tlc-1`), 1 default practice routine (`routine-g1-thinhnger-last-course`, auto-synced by Dexie for existing users), and 1-to-1 bar-synced original copyright-safe Vietnamese lyrics for all 10 songs.
  - Display the capstone module cleanly as `thinhnger last course` across `LearnPage`, `LessonDetailPage`, `SongsPage`, and `RiffPlayerPage` without colliding with Grade 2's `Module 8`.
- **Non-Goals:**
  - Adding Grade 2/3 barre or extended chords (`F`, `Bm`, `D6/9`, `A7sus4`) or 9/8 meter support.
  - Adding curated YouTube video IDs to `songYouTubeTracks.ts` (can be added separately after oEmbed verification; users can still attach custom YouTube tracks per song).
  - Renumbering Grade 2 (`Module 8–10`) or Grade 3 (`Module 11–13`).
- **Anti-Goals:**
  - Duplicating any of the 23 existing Grade 1 songs or including Ukulele-only lessons (e.g., *Let It Be (UKE)*).
  - Breaking existing user progress, IndexedDB custom routines, or `contentIntegrity.test.ts` / `dexieRepository.test.ts` invariants.
  - Including copyrighted song lyrics.

## Constraints

- **Chords:** Must only reference existing Grade 1 open chords in `src/data/chords.ts` (`A, D, E, Em, Am, Dm, C, G`).
- **Time signatures & strumming:** Must use supported `TimeSignature` (`4/4`, `3/4`, `6/8`) and existing `STRUMMING_PATTERNS` IDs (`folk-4-4`, `old-faithful`, `slow-6-8`, `rock-8th`).
- **Lyrics:** Every song must have a `SONG_LYRICS[song.id]` entry with `lines.length === flattenSongMeasures(song).length`, >= 4 singable vocal lines, every line <= 140 chars, and 100% original Vietnamese lyrics.
- **Curriculum invariants (`contentIntegrity.test.ts`):** Every module in `GRADES` must have `lessonIds.length >= 1`, a valid `defaultRoutineId` in `DEFAULT_ROUTINES`, and `LESSONS.map(l => l.order)` must be sequential `1..N`.
- **Workspace note:** `/Users/vking34/Documents/vibecode2/guitar` is not an isolated git repo (parent home directory contains an unrelated `.git`), so do not run `git commit` inside it.

## Approaches Considered

1. **Standalone Grade 1 capstone module with optional `shortLabel` (Selected):**
   - Add `g1-thinhnger-last-course` (`grade: 1, order: 8, shortLabel: 'thinhnger last course'`) at the end of `GRADES[0].moduleIds`, with 1 capstone lesson, 10 songs, and 1 default routine. Add `getModuleShortLabel` / `getModuleBadgeLabel` helpers so UI renders `thinhnger last course` while Grade 2 stays `Module 8–10`.
   - *Trade-off:* Adds one optional display property (`shortLabel?: string`) on `CurriculumModule` and tiny helper updates across 4 pages, but completely avoids renumbering Grade 2–3 or confusing users with two "Module 8" labels.
2. **Append the 10 songs into existing Module 7 (`g1-m7`):**
   - *Why rejected:* Directly violates the user's explicit request to create a separate module named `thinhnger last course`, and clutters the official JustinGuitar Module 7 graduation card with 13 songs.
3. **Add as numbered `Module 8` in Grade 1 and renumber Grade 2–3 to `Module 9–14`:**
   - *Why rejected:* Unnecessary churn across Grade 2–3 titles, routine names, lesson references, and tests, and weakens the distinct custom capstone identity (`thinhnger last course`).

## Approved Song Setlist (Medium → Hard, Verified JustinGuitar Grade 1 Guitar)

| # | Song ID | Title / Artist (JustinGuitar G1 Rank) | Tier | Chords | Rhythm & Meter | BPM | Capo |
|---|---------|----------------------------------------|------|--------|----------------|-----|------|
| 1 | `g1-tlc-jolene` | Jolene — Dolly Parton (#7) | Medium | `Am, C, G` | `folk-4-4` (4/4) | 106 | 4 |
| 2 | `g1-tlc-country-roads` | Take Me Home, Country Roads — John Denver (#20) | Medium | `G, Em, D, C` | `old-faithful` (4/4) | 82 | 2 |
| 3 | `g1-tlc-last-christmas` | Last Christmas — Wham! (#49) | Medium | `C, Am, Dm, G` | `old-faithful` (4/4) | 106 | 0 |
| 4 | `g1-tlc-a-girl-like-you` | A Girl Like You — Edwyn Collins (#24) | Medium-Hard | `Am, Dm, Em` (split bars) | `folk-4-4` (4/4) | 118 | 3 |
| 5 | `g1-tlc-beautiful-things` | Beautiful Things — Benson Boone (#90) | Medium-Hard | `C, G, D, Em` | `slow-6-8` (6/8) | 70 | 3 |
| 6 | `g1-tlc-yellow-submarine` | Yellow Submarine — The Beatles (#21) | Medium-Hard | `G, D, C, Em, Am` | `folk-4-4` (4/4) | 110 | 0 |
| 7 | `g1-tlc-somebody-to-love` | Somebody To Love — Jefferson Airplane (#36) | Hard-leaning | `Em, A, D, G` (split bars) | `rock-8th` (4/4) | 118 | 2 |
| 8 | `g1-tlc-how-to-save-a-life` | How To Save A Life — The Fray (#14) | Hard | `G, D, Em, C, Am` | `old-faithful` (4/4) | 120 | 3 |
| 9 | `g1-tlc-heroes` | Heroes — David Bowie (#15) | Hard | `D, G, C, Am, Em` | `rock-8th` (4/4) | 112 | 0 |
| 10 | `g1-tlc-mrs-robinson` | Mrs. Robinson — Simon & Garfunkel (#71) | Hard Capstone | `E, A, D, G, C, Am` (split bars) | `folk-4-4` (4/4) | 104 | 2 |

## Left to Builder

- Craft musically accurate, loop-friendly Intro/Verse/Chorus/Outro chord bar charts (24–28 bars each) matching JustinGuitar's Grade 1 arrangements.
- Author engaging, natural, bar-aligned original Vietnamese lyrics in `src/data/songLyrics.ts` for all 10 tracks.
- Ensure `npm run typecheck`, `npm test`, and `npm run build` all pass cleanly.
