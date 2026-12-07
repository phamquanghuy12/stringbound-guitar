# `thinhnger last course` Grade 1 Capstone Module Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a standalone Grade 1 capstone module named `thinhnger last course` containing 1 graduation guide lesson, 1 default practice routine, and 10 progressive Medium→Hard JustinGuitar Grade 1 Play-Along songs (with original bar-synced Vietnamese lyrics) while keeping Grade 2–3 module numbering intact.

**Architecture:** Extend `CurriculumModule` with an optional `shortLabel?: string` and helper functions (`getModuleShortLabel`, `getModuleBadgeLabel`) so `g1-thinhnger-last-course` (`grade: 1, order: 8`) renders cleanly as `thinhnger last course` without colliding with Grade 2's `Module 8`. Register the module, lesson (`l-g1-tlc-1`), and auto-synced routine (`routine-g1-thinhnger-last-course`) in `src/data/curriculum.ts`, append the 10 curated songs to `src/data/songs.ts` and their 1-to-1 bar-aligned original Vietnamese lyrics to `src/data/songLyrics.ts`, then update UI labels/dynamic counts across `LearnPage`, `LessonDetailPage`, `SongsPage`, and `RiffPlayerPage`.

**Tech Stack:** TypeScript 5.7, React 19, Vite 6, Vitest 3, Dexie 4 (IndexedDB), Tailwind CSS 4.

**Spec:** `docs/superpowers/specs/2026-12-06-thinhnger-last-course-design.md`

## Global Constraints

- Exact module ID: `'g1-thinhnger-last-course'`; exact user-facing name included verbatim: `'thinhnger last course'`.
- Exact lesson ID: `'l-g1-tlc-1'`; exact default routine ID: `'routine-g1-thinhnger-last-course'`.
- All 10 new songs must use ONLY the 8 Grade 1 open chords (`A, D, E, Em, Am, Dm, C, G`) and supported time signatures (`4/4`, `3/4`, `6/8`) + existing `STRUMMING_PATTERNS` IDs.
- Zero overlap with the 23 existing Grade 1 songs in `src/data/songs.ts`.
- Every song must have 1-to-1 bar-synced original copyright-safe Vietnamese lyrics in `src/data/songLyrics.ts` (`lines.length === flattenSongMeasures(song).length`, >= 4 vocal lines, every line <= 140 chars).
- Keep Grade 2 (`Module 8–10`) and Grade 3 (`Module 11–13`) numbering unchanged; `LESSONS` order must remain sequential `1..N`.
- Do NOT run `git commit` in this workspace (the workspace folder has no local `.git`; parent home directory has an unrelated `.git`).

## Review Focus

- **Existing user IndexedDB upgrade:** When an existing user with 14 legacy routines in IndexedDB opens the app, `DexieStorageRepository.init()` must automatically insert `routine-g1-thinhnger-last-course` (bringing total routines to 15) without overwriting custom user routines. Covered in Task 4 (`dexieRepository.test.ts`).
- **Module 8 display collision:** `g1-thinhnger-last-course` has `grade: 1, order: 8` while `g2-m4` has `grade: 2, order: 8`; UI helpers must render `thinhnger last course` for the capstone module and `Module 8` / `Mod 8` for `g2-m4`. Covered in Task 1 & Task 4 (`contentIntegrity.test.ts`).
- **Onboarding & chord recommendation safety:** Because `g1-thinhnger-last-course` has `chordIds: []`, `getRecommendedModuleForKnownChords(MODULES, ['A', 'D'])` must still recommend the earliest module with unlearned chords (`g1-m2`), not skip or trap users in `g1-thinhnger-last-course`. Covered in Task 4 (`contentIntegrity.test.ts`).
- **Strict Grade 1 open-chord & non-duplication invariant:** Every measure (including `secondChordId` split bars) across all 10 `g1-thinhnger-last-course` songs must stay within `{'A','D','E','Em','Am','Dm','C','G'}` and avoid duplicating any M0–M7 song ID or title. Covered in Task 4 (`contentIntegrity.test.ts`).
- **Dynamic song/module counts in UI copy:** `LearnPage` and `SongsPage` must not display stale hardcoded `23 bài` or `Module 0–7` / `Mọi Module (0 → 13)` strings after adding the 9th Grade 1 module and 10 songs. Covered in Task 3 & verification (`typecheck` + `build`).

---

### Task 1: Module Label Contract, Capstone Module, Lesson & Routine

**Files:**
- Modify: `src/domain/types.ts:89-99`
- Modify: `src/data/curriculum.ts:8-33,115-137,1285-1335,2140-2160,2368-2380`
- Test: `src/data/contentIntegrity.test.ts`

**Interfaces:**
- Consumes: `CurriculumModule`, `Lesson`, `PracticeRoutine` from `src/domain/types.ts`; song IDs `'g1-tlc-country-roads'` and `'g1-tlc-how-to-save-a-life'` (produced in Task 2).
- Produces:
  - `CurriculumModule.shortLabel?: string` in `src/domain/types.ts`
  - `getModuleShortLabel(mod: Pick<CurriculumModule, 'order' | 'shortLabel'>): string` in `src/data/curriculum.ts`
  - `getModuleBadgeLabel(mod: Pick<CurriculumModule, 'order' | 'shortLabel'>): string` in `src/data/curriculum.ts`
  - Module `'g1-thinhnger-last-course'`, Lesson `'l-g1-tlc-1'`, Default Routine `'routine-g1-thinhnger-last-course'` in `src/data/curriculum.ts`.

- [ ] **Step 1: Add `shortLabel?: string` to `CurriculumModule` in `src/domain/types.ts`**

Add optional `shortLabel?: string;` on `CurriculumModule` (right after `order: number;`).

- [ ] **Step 2: Add `g1-thinhnger-last-course` module, lesson `l-g1-tlc-1`, routine `routine-g1-thinhnger-last-course`, and label helpers in `src/data/curriculum.ts`**

  - In `GRADES[0]`:
    - Update `titleVi` to `'Grade 1 — Giáo trình Người mới (Chuẩn JustinGuitar: Module 0 → Module 7 + thinhnger last course)'`.
    - Update `descriptionVi` to mention the 33 Grade 1 Play-Along songs including the 10-song `thinhnger last course` Medium→Hard capstone.
    - Append `'g1-thinhnger-last-course'` to `moduleIds`.
  - In `MODULES` (immediately after `g1-m7`):
    - Add module with `id: 'g1-thinhnger-last-course'`, `grade: 1`, `order: 8`, `shortLabel: 'thinhnger last course'`, `titleVi: 'thinhnger last course — Luyện tập cuối khóa Grade 1'`, `summaryVi` describing the 10 Medium→Hard JustinGuitar Grade 1 songs, `lessonIds: ['l-g1-tlc-1']`, `chordIds: []`, `recommendedOmcPairs: [['G', 'C'], ['C', 'Dm'], ['Em', 'D'], ['Am', 'G']]`, `defaultRoutineId: 'routine-g1-thinhnger-last-course'`.
  - In `LESSONS` (immediately after `l-7-3`):
    - Insert lesson `l-g1-tlc-1` (`moduleId: 'g1-thinhnger-last-course'`, `grade: 1`, `order: 34`, `durationMinutes: 10`, `newChordIds: []`, `focusChordIds: ['G', 'C', 'D', 'Em', 'Am', 'Dm', 'A', 'E']`, `strummingPatternId: 'old-faithful'`) with structured 3-tier Medium→Medium-Hard→Hard roadmap steps covering all 10 songs.
    - Increment `order` by `+1` on all subsequent Grade 2 & Grade 3 lessons (`l-g2-1` becomes `35` through `l-g3-6` becoming `49`).
  - In `DEFAULT_ROUTINES` (immediately after `routine-g1-m7`):
    - Add `routine-g1-thinhnger-last-course` (`name: 'Lịch tập Grade 1 — thinhnger last course (18 phút)'`, `moduleId: 'g1-thinhnger-last-course'`, `isDefault: true`, `updatedAt: 2`) with 5 items: OMC `C ↔ Dm` (60s), OMC `G ↔ C` (60s), `old-faithful` strumming @ 106 BPM (180s), song `g1-tlc-country-roads` (360s), song `g1-tlc-how-to-save-a-life` (420s).
  - Export `getModuleShortLabel(mod)` (`mod.shortLabel ?? \`Module ${mod.order}\``) and `getModuleBadgeLabel(mod)` (`mod.shortLabel ?? \`Mod ${mod.order}\``).

- [ ] **Step 3: Verify TypeScript compilation for Task 1 types & exports**

Run: `npm run typecheck`
Expected: PASS (0 errors).

---

### Task 2: Author the 10 Progressive Medium → Hard Grade 1 Songs & Bar-Synced Lyrics

**Files:**
- Modify: `src/data/songs.ts:1-10,845-860`
- Modify: `src/data/songLyrics.ts:1-10,670-700`

**Interfaces:**
- Consumes: `Song` from `src/domain/types.ts`; `BuiltInSongLyrics` from `src/domain/lyrics.ts`; module ID `'g1-thinhnger-last-course'` from Task 1.
- Produces: 10 `Song` entries in `SONGS` (`g1-tlc-jolene`, `g1-tlc-country-roads`, `g1-tlc-last-christmas`, `g1-tlc-a-girl-like-you`, `g1-tlc-beautiful-things`, `g1-tlc-yellow-submarine`, `g1-tlc-somebody-to-love`, `g1-tlc-how-to-save-a-life`, `g1-tlc-heroes`, `g1-tlc-mrs-robinson`) and 10 matching `SONG_LYRICS` entries aligned 1-to-1 with `flattenSongMeasures(song)`.

- [ ] **Step 1: Add all 10 `thinhnger last course` songs to `src/data/songs.ts` (immediately after `g1-acoustic-journey`, before Grade 2)**

Update the top docblock counts (44 built-in songs; 33 Grade 1 songs: 23 across M0–M7 + 10 in `thinhnger last course`). Add the 10 songs in exact Medium → Hard order:
1. `g1-tlc-jolene` — Jolene (Dolly Parton · `Am, C, G` · `folk-4-4` · 4/4 · 106 BPM · Capo 4 · 28 bars)
2. `g1-tlc-country-roads` — Take Me Home, Country Roads (John Denver · `G, Em, D, C` · `old-faithful` · 4/4 · 82 BPM · Capo 2 · 28 bars)
3. `g1-tlc-last-christmas` — Last Christmas (Wham! · `C, Am, Dm, G` · `old-faithful` · 4/4 · 106 BPM · Capo 0 · 28 bars)
4. `g1-tlc-a-girl-like-you` — A Girl Like You (Edwyn Collins · `Am, Dm, Em` with `Dm/Em` & `Dm/Am` split bars · `folk-4-4` · 4/4 · 118 BPM · Capo 3 · 24 bars)
5. `g1-tlc-beautiful-things` — Beautiful Things (Benson Boone · `C, G, D, Em` · `slow-6-8` · 6/8 · 70 BPM · Capo 3 · 24 bars)
6. `g1-tlc-yellow-submarine` — Yellow Submarine (The Beatles · `G, D, C, Em, Am` · `folk-4-4` · 4/4 · 110 BPM · Capo 0 · 24 bars)
7. `g1-tlc-somebody-to-love` — Somebody To Love (Jefferson Airplane · `Em, A, D, G` with half-bar splits · `rock-8th` · 4/4 · 118 BPM · Capo 2 · 24 bars)
8. `g1-tlc-how-to-save-a-life` — How To Save A Life (The Fray · `G, D, Em, C, Am` · `old-faithful` · 4/4 · 120 BPM · Capo 3 · 28 bars)
9. `g1-tlc-heroes` — Heroes (David Bowie · `D, G, C, Am, Em` with 12-bar Chorus · `rock-8th` · 4/4 · 112 BPM · Capo 0 · 28 bars)
10. `g1-tlc-mrs-robinson` — Mrs. Robinson (Simon & Garfunkel · `E, A, D, G, C, Am` with split bars · `folk-4-4` · 4/4 · 104 BPM · Capo 2 · 28 bars)

Every `requiredChordIds` entry must appear in `sections[].measures`, and every chord in every measure (including `secondChordId`) must belong strictly to `['A', 'D', 'E', 'Em', 'Am', 'Dm', 'C', 'G']`.

- [ ] **Step 2: Add bar-synchronized original Vietnamese lyrics for all 10 songs in `src/data/songLyrics.ts`**

Update the top comment to reflect 44 Play-Along songs. Add all 10 `SONG_LYRICS` entries (`kind: 'practice-adaptation'`) right after `g1-acoustic-journey`, verifying exact bar counts (`28, 28, 28, 24, 24, 24, 24, 28, 28, 28`), >= 4 vocal lines each, every line <= 140 characters, and 100% original copyright-safe Vietnamese lyrics.

- [ ] **Step 3: Run typecheck**

Run: `npm run typecheck`
Expected: PASS (0 errors).

---

### Task 3: Update UI Labels & Dynamic Counts Across Pages

**Files:**
- Modify: `src/pages/LearnPage.tsx:1-50,200-220`
- Modify: `src/pages/LessonDetailPage.tsx:10-20,280-345`
- Modify: `src/pages/SongsPage.tsx:1-15,120-135,220-255,295-315,430-450`
- Modify: `src/pages/RiffPlayerPage.tsx:1-10,35-55`

**Interfaces:**
- Consumes: `getModuleShortLabel`, `getModuleBadgeLabel`, `MODULES` from `src/data/curriculum.ts`; `SONGS` from `src/data/songs.ts`.
- Produces: Clean UI display of `thinhnger last course` without `Module 8` collision, and accurate dynamic Grade 1 song/module counts.

- [ ] **Step 1: Update `src/pages/LearnPage.tsx`**

  - Import `getModuleShortLabel` and `MODULES` from `../data/curriculum`.
  - Update header subtitle (line 38) to compute Grade 1 module count dynamically and mention `Module 0 → Module 7` + `thinhnger last course`.
  - Replace `Nạp lịch tập Module ${mod.order}` (line 211) with `Nạp lịch tập ${getModuleShortLabel(mod)}`.

- [ ] **Step 2: Update `src/pages/LessonDetailPage.tsx`**

  - Import `getModuleShortLabel` from `../data/curriculum`.
  - Replace `Module ${mod.order}` on lines 289, 306, and 335 with `${getModuleShortLabel(mod)}`.

- [ ] **Step 3: Update `src/pages/SongsPage.tsx`**

  - Import `getModuleBadgeLabel` from `../data/curriculum`.
  - Compute `grade1SongCount = useMemo(() => SONGS.filter((s) => s.grade === 1).length, [])`.
  - Update header subtitle (line 127) to show `riêng Grade 1 phủ trọn ${grade1SongCount} bài (Module 0 → Module 7 & thinhnger last course)`.
  - Update Grade 1 select option (line 229) to `Grade 1 — Cơ bản (Module 0–7 & thinhnger last course)` and all-modules option (line 245) to `Mọi Module (${MODULES.length} module)`.
  - Replace `` ` · Mod ${mod.order}` `` on lines 308 and 445 with `` ` · ${getModuleBadgeLabel(mod)}` ``.

- [ ] **Step 4: Update `src/pages/RiffPlayerPage.tsx`**

  - Import `getModuleShortLabel` from `../data/curriculum`.
  - Replace `` ` · Module ${mod.order}` `` on line 45 with `` ` · ${getModuleShortLabel(mod)}` ``.

- [ ] **Step 5: Run typecheck**

Run: `npm run typecheck`
Expected: PASS (0 errors).

---

### Task 4: Update & Expand Integrity and Storage Tests + Full Verification

**Files:**
- Modify: `src/data/contentIntegrity.test.ts:1-65,180-199`
- Modify: `src/storage/dexieRepository.test.ts:20-35`

**Interfaces:**
- Consumes: `MODULES`, `DEFAULT_ROUTINES`, `GRADES`, `MODULE_MAP`, `getModuleShortLabel`, `getModuleBadgeLabel` from `src/data/curriculum.ts`; `SONGS`, `getSongsByModuleId` from `src/data/songs.ts`; `getRecommendedModuleForKnownChords` from `src/domain/analytics.ts`; `DexieStorageRepository` from `src/storage/dexieRepository.ts`.
- Produces: Comprehensive automated regression coverage for catalog counts, capstone module invariants, label non-collision, chord recommendation safety, and Dexie auto-sync upgrade.

- [ ] **Step 1: Update `src/data/contentIntegrity.test.ts`**

  - Update expected counts: `MODULES` = `15`, `DEFAULT_ROUTINES` = `15`, `SONGS` = `44`.
  - Update `grade1Modules.map((m) => m.order)` assertion to `[0, 1, 2, 3, 4, 5, 6, 7, 8]`.
  - Add test `'verifies thinhnger last course capstone module has 10 unique Grade 1 open-chord songs and distinct UI labels'`:
    - Confirms `MODULE_MAP['g1-thinhnger-last-course']` is the last item of `GRADES[0].moduleIds`.
    - Confirms `getModuleShortLabel(capstone)` === `'thinhnger last course'` and `getModuleBadgeLabel(capstone)` === `'thinhnger last course'`, while `getModuleShortLabel(MODULE_MAP['g2-m4'])` === `'Module 8'` and `getModuleBadgeLabel(MODULE_MAP['g2-m4'])` === `'Mod 8'`.
    - Confirms `getSongsByModuleId('g1-thinhnger-last-course')` has length `10`, every song has `grade === 1`, every chord in `requiredChordIds` and every measure (`chordId`, `secondChordId`) is in `new Set(['A', 'D', 'E', 'Em', 'Am', 'Dm', 'C', 'G'])`.
    - Confirms zero duplicate song IDs and zero overlap with M0–M7 song titles.
    - Confirms `getRecommendedModuleForKnownChords(MODULES, ['A', 'D'])?.id === 'g1-m2'` (capstone does not interfere with onboarding chord recommendation).

- [ ] **Step 2: Update `src/storage/dexieRepository.test.ts`**

  - Update `'seeds default profile and 15 module routines on init'` to assert `expect(routines).toHaveLength(15)` and `expect(routines.some((r) => r.id === 'routine-g1-thinhnger-last-course')).toBe(true)`.
  - Add test `'auto-syncs newly added routine-g1-thinhnger-last-course into an existing DB while preserving custom routines'`:
    - Seed a DB, delete `routine-g1-thinhnger-last-course` and save a custom routine (`isDefault: false`), re-run `init()`, and assert both `routine-g1-thinhnger-last-course` and the custom routine exist.

- [ ] **Step 3: Run full test suite, typecheck, and production build**

Run:
```bash
npm run typecheck && npm test && npm run build
```
Expected:
- `tsc -b --noEmit`: 0 errors
- `vitest run`: all test files PASS (0 failures)
- `vite build`: clean production bundle with 0 errors.
