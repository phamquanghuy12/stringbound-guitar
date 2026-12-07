# Song Practice Timer, Play Counter & Daily/Monthly/Yearly Analytics Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement automatic playback time tracking per song/riff per day, a completion checkmark button with persistent play counter + undo, and interactive Daily / Monthly / Yearly practice time summaries in Stringbound.

**Architecture:** Extend `PracticeLog` with optional `updatedAt` and `includedInRoutine` fields and add an atomic daily-merged accumulator (`daily-song:${dateISO}:${itemId}` / `daily-song-routine:${dateISO}:${itemId}`) plus a dedicated Dexie v3 `songPlayEvents` table (backwards-compatible with JSON Backup v1). Drive playback timing through a pure, unit-testable `PlaybackSessionTimer` wrapped by `useActivePlaybackTimer`, and render Day/Month/Year drill-down charts and song breakdowns in a dedicated `PracticeAnalyticsPanel` using pure domain aggregation helpers.

**Tech Stack:** React 19, TypeScript 5.7 (strict), Vite 6, Tailwind CSS v4, Zustand 5, Dexie 4 (IndexedDB), `@phosphor-icons/react`, Vitest 3 (`environment: 'node'`, `fake-indexeddb`).

**Spec:** `docs/superpowers/specs/2026-12-06-song-practice-tracking-design.md`

## Global Constraints

- Follow `design-system/stringbound/MASTER.md`: Warm Light + Dark Stage CSS variables only, `.font-mono-num` for all timers/durations/counts, minimum `44×44px` (`min-h-11`) touch targets on interactive controls, native HTML elements, `@media (prefers-reduced-motion: reduce)` safe, zero external chart libraries, zero `transition-all` or neon gradients.
- No manual stopwatch — song/riff duration is tracked strictly automatically while playback engine `isPlaying === true` (User Choice 1).
- Analytics default scope is **all activities** with a toggle to **songs & riffs only**, plus per-song breakdowns for both Chord Songs and Easy Riffs (User Choice A).
- Keep `schemaVersion: 1` for `StringboundBackupV1` with optional additive fields so legacy v1 backups import without error.
- Dexie DB upgrade `v2 -> v3` must preserve all existing `profile`, `routines`, `omcRecords`, `practiceLogs`, and `songScoreRecords` data.
- **Git safety:** `/Users/vking34/Documents/vibecode2/guitar` does not have its own `.git` repository (git lives in `$HOME`), so **do NOT run `git add` or `git commit`** during execution. Verify via `npm run typecheck`, `npm test`, and `npm run build` at the end of every task.
- TypeScript `tsconfig.app.json` enforces `strict`, `noUnusedLocals`, `noUnusedParameters`, `noUncheckedSideEffectImports`.

## Review Focus

1. **Routine abandonment / `< 30s` stop vs completed routine (invariant `all >= songs`):** Completed routines must never double-count embedded song time, yet closing/reloading a tab mid-routine or stopping `< 30s` must preserve flushed song time in `scope = 'all'` and Streak (pinned in Task 2 tests).
2. **Midnight (`00:00`) rollover during active playback:** Playing continuously across midnight splits elapsed seconds accurately between the previous `dateISO` and the new `dateISO` (pinned in Task 3 tests).
3. **Rapid play/pause & accidental `< 3s` tap:** Sub-3-second accidental taps do not write noisy logs; multiple short pauses within the same visit accumulate sub-second remainders and flush once `>= 3s` (pinned in Task 3 tests).
4. **Tick-only completion (0s playback) & Undo (`-1`) boundary:** Clicking `✓ Đã chơi xong` with 0s playback still increments play count, lists the song in Daily/Monthly/Yearly breakdowns, and `undoLatestSongPlayToday` only deletes today's latest event without ever touching prior days (pinned in Task 2 & Task 3 tests).
5. **Leap-year February & legacy Backup v1 sanitization:** Leap year (`2024-02` = 29 days) vs non-leap (`2026-02` = 28 days) month grids render exact day counts; legacy backups missing `songPlayEvents`/`updatedAt`/`includedInRoutine` parse cleanly and strip prototype-polluting keys (pinned in Task 1 & Task 2 tests).

---

### Task 1: Domain Types, Backup Schema Validation & Dexie v3 Storage

**Files:**
- Modify: `src/domain/types.ts:272-332`
- Modify: `src/domain/backupSchema.ts:1-20, 228-260, 446-484`
- Modify: `src/storage/repository.ts:1-56`
- Modify: `src/storage/dexieRepository.ts:1-227`
- Test: `src/domain/backupSchema.test.ts`
- Test: `src/storage/dexieRepository.test.ts`

**Interfaces:**
- Produces:
  - `src/domain/types.ts`:
    - `PracticeLog` extended with `updatedAt?: number; includedInRoutine?: boolean;`
    - `export type SongPlayItemKind = 'song' | 'riff';`
    - `export interface SongPlayEvent { id: string; itemId: string; itemKind: SongPlayItemKind; dateISO: string; createdAt: number; }`
    - `StringboundBackupV1` extended with `songPlayEvents?: SongPlayEvent[];`
  - `src/storage/repository.ts`:
    - `export interface AccumulateSongPracticeTimeParams { dateISO: string; itemId: string; itemKind: SongPlayItemKind; title: string; deltaSeconds: number; includedInRoutine: boolean; nowMs?: number; }`
    - `StorageRepository.accumulateSongPracticeTime(params: AccumulateSongPracticeTimeParams): Promise<PracticeLog>`
    - `StorageRepository.listSongPlayEvents(): Promise<SongPlayEvent[]>`
    - `StorageRepository.addSongPlayEvent(event: SongPlayEvent): Promise<void>`
    - `StorageRepository.deleteSongPlayEvent(id: string): Promise<void>`
  - `src/storage/dexieRepository.ts`:
    - `export function makeDailySongLogId(dateISO: string, itemId: string, includedInRoutine: boolean): string`
    - Dexie v3 table `songPlayEvents` + full `StorageRepository` implementation.

- [ ] **Step 1: Write failing tests in `src/domain/backupSchema.test.ts` and `src/storage/dexieRepository.test.ts`**

Add tests in `src/domain/backupSchema.test.ts`:
- `defaults songPlayEvents to [] for legacy v1 backups and validates/rejects malformed play events and new PracticeLog fields`:
  - Asserts `parseBackupJson(JSON.stringify(VALID_BACKUP))` returns `data.songPlayEvents` equal to `[]`.
  - Asserts valid `songPlayEvents` (`{ id: 'play-1', itemId: 'g1-island-sunshine', itemKind: 'song', dateISO: '2026-12-06', createdAt: 1700000000000 }`) and `PracticeLog` with `updatedAt: 1700000005000, includedInRoutine: true` parse successfully and preserve those fields.
  - Asserts rejection on invalid `itemKind: 'lesson'`, invalid `dateISO: '2026/12/06'`, forbidden `itemId: '__proto__'`, negative `updatedAt`, and non-boolean `includedInRoutine`.

Add tests in `src/storage/dexieRepository.test.ts`:
- `upgrades v2 DB to v3 preserving existing records, accumulates daily song time atomically, and round-trips songPlayEvents in backup`:
  - Creates a `v2` Dexie database with 1 `practiceLogs` entry and 1 `songScoreRecords` entry, closes it, opens `DexieStorageRepository` (v3), verifies v2 records are preserved.
  - Calls `accumulateSongPracticeTime` twice on the same `(dateISO: '2026-12-06', itemId: 'g1-island-sunshine', includedInRoutine: false)` with `deltaSeconds: 15` then `deltaSeconds: 20` → verifies single log ID `'daily-song:2026-12-06:g1-island-sunshine'` with `durationSeconds === 35`.
  - Calls `accumulateSongPracticeTime` with `includedInRoutine: true`, `deltaSeconds: 40` on the same day/song → verifies separate log ID `'daily-song-routine:2026-12-06:g1-island-sunshine'` with `includedInRoutine === true` and `durationSeconds === 40`.
  - Calls `addSongPlayEvent` twice, checks `listSongPlayEvents()` returns newest-first, exports backup (`backup.songPlayEvents` length 2), calls `resetAll()` (empties `songPlayEvents`), calls `importBackup(backup)` (restores 2 events), calls `deleteSongPlayEvent` (leaves 1 event).

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/domain/backupSchema.test.ts src/storage/dexieRepository.test.ts`
Expected: FAIL (missing `songPlayEvents` / `accumulateSongPracticeTime`).

- [ ] **Step 3: Implement types, backup sanitization, and Dexie v3 repository**

- Update `src/domain/types.ts` with the Interfaces above.
- Update `src/domain/backupSchema.ts`:
  - In `sanitizePracticeLog`: validate optional `updatedAt` (`isFiniteNumber(v) && v >= 0`) and optional `includedInRoutine` (`typeof v === 'boolean'`).
  - Add `sanitizeSongPlayEvent(raw: unknown): SongPlayEvent | null` enforcing non-empty `id` and `itemId`, `!FORBIDDEN_KEYS.has(itemId)`, `itemKind === 'song' || itemKind === 'riff'`, `/^\d{4}-\d{2}-\d{2}$/.test(dateISO)`, and `isFiniteNumber(createdAt) && createdAt >= 0`.
  - Parse optional `parsed.songPlayEvents` in `parseBackupJson` (default `[]`).
- Update `src/storage/repository.ts` with `AccumulateSongPracticeTimeParams` and the 4 new repository methods.
- Update `src/storage/dexieRepository.ts`:
  - Export `makeDailySongLogId(dateISO, itemId, includedInRoutine)` returning `${includedInRoutine ? 'daily-song-routine' : 'daily-song'}:${dateISO}:${itemId}`.
  - Add `version(3)` schema with `songPlayEvents: 'id, itemId, itemKind, dateISO, createdAt'`.
  - Implement `accumulateSongPracticeTime` in a `'rw'` transaction on `this.db.practiceLogs`: read existing by stable ID; if found, update `durationSeconds: Math.min(86400, existing.durationSeconds + cleanDelta)` and `updatedAt: now`; if not found, insert new `PracticeLog` with `type: 'song'`, `referenceId: params.itemId`, `createdAt: now`, `updatedAt: now`, `includedInRoutine: params.includedInRoutine || undefined`.
  - Implement `listSongPlayEvents`, `addSongPlayEvent`, `deleteSongPlayEvent`, and include `this.db.songPlayEvents` in `exportBackup`, `importBackup`, and `resetAll`.

- [ ] **Step 4: Run tests and typecheck to verify Task 1 passes**

Run: `npx vitest run src/domain/backupSchema.test.ts src/storage/dexieRepository.test.ts && npm run typecheck`
Expected: PASS, 0 TypeScript errors.

---

### Task 2: Daily, Monthly & Yearly Analytics & Play Count Aggregation

**Files:**
- Modify: `src/domain/analytics.ts:29-125, 267-286` (and append new summary functions)
- Test: `src/domain/analytics.test.ts`

**Interfaces:**
- Consumes: `PracticeLog`, `SongPlayEvent`, `SongPlayItemKind` from `src/domain/types.ts`.
- Produces (exported from `src/domain/analytics.ts`):
  - `export type PracticeAnalyticsScope = 'all' | 'songs';`
  - `export interface SongPlayCountSummary { total: number; today: number; latestTodayEventId: string | null; }`
  - `export interface SongPeriodItemSummary { itemId: string; itemKind: SongPlayItemKind; title: string; durationSeconds: number; includedInRoutineSeconds: number; playsInPeriod: number; totalPlaysAllTime: number; }`
  - `export interface DailyPracticeSummary { dateISO: string; totalSeconds: number; totalSongPlays: number; distinctSongsCount: number; songBreakdown: SongPeriodItemSummary[]; otherActivities: PracticeLog[]; }`
  - `export interface MonthDayPoint { day: number; dateISO: string; weekdayVi: string; durationSeconds: number; minutes: number; songPlays: number; }`
  - `export interface MonthlyPracticeSummary { year: number; month: number; daysInMonth: number; totalSeconds: number; activeDays: number; avgSecondsPerActiveDay: number; totalSongPlays: number; days: MonthDayPoint[]; songBreakdown: SongPeriodItemSummary[]; }`
  - `export interface YearMonthPoint { month: number; labelVi: string; durationSeconds: number; minutes: number; activeDays: number; songPlays: number; }`
  - `export interface YearlyPracticeSummary { year: number; totalSeconds: number; activeDays: number; avgSecondsPerActiveMonth: number; totalSongPlays: number; bestMonth: { month: number; durationSeconds: number } | null; months: YearMonthPoint[]; songBreakdown: SongPeriodItemSummary[]; }`
  - `export type PracticeItemResolver = (itemId: string) => { title: string; itemKind: SongPlayItemKind } | undefined;`
  - `aggregateSecondsByDate(logs: readonly PracticeLog[], scope?: PracticeAnalyticsScope): Map<string, number>`
  - `getTotalPracticeSeconds(logs: readonly PracticeLog[], scope?: PracticeAnalyticsScope): number`
  - `formatDurationCompact(seconds: number): string` (updated for `>= 3600s`: `${h}g ${m}p` / `${h} giờ`)
  - `formatElapsedClock(seconds: number): string` (`MM:SS`, or `H:MM:SS` when `>= 3600s`)
  - `getDaysInMonth(year: number, month: number): number`
  - `summarizeSongPlayCounts(events: readonly SongPlayEvent[], todayISO?: string): Map<string, SongPlayCountSummary>`
  - `getSongSecondsForDate(logs: readonly PracticeLog[], itemId: string, dateISO: string): number`
  - `getDailyPracticeSummary(logs: readonly PracticeLog[], events: readonly SongPlayEvent[], dateISO: string, scope?: PracticeAnalyticsScope, resolveItem?: PracticeItemResolver): DailyPracticeSummary`
  - `getMonthlyPracticeSummary(logs: readonly PracticeLog[], events: readonly SongPlayEvent[], year: number, month: number, scope?: PracticeAnalyticsScope, resolveItem?: PracticeItemResolver): MonthlyPracticeSummary`
  - `getYearlyPracticeSummary(logs: readonly PracticeLog[], events: readonly SongPlayEvent[], year: number, scope?: PracticeAnalyticsScope, resolveItem?: PracticeItemResolver): YearlyPracticeSummary`

- [ ] **Step 1: Write failing tests in `src/domain/analytics.test.ts`**

Add tests pinning:
1. `reconciles routine-embedded song logs without double-counting completed routines and without losing abandoned or <30s routine song time`:
   - Day 1 (completed routine 600s + routine song 240s + standalone song 180s): `scope: 'all'` = `780s`, `scope: 'songs'` = `420s`, `getSongSecondsForDate` = `420s`.
   - Day 2 (abandoned routine: 0s routine log + 300s `includedInRoutine: true` song): `scope: 'all'` = `300s` (qualifies for Streak!), `scope: 'songs'` = `300s`.
   - Day 3 (short `<30s` routine: 0s routine log + 15s `includedInRoutine: true` song): `scope: 'all'` = `15s`, `scope: 'songs'` = `15s`.
   - Asserts `allSeconds >= songsSeconds` on all days and `calculateStreakStats` counts Day 1 and Day 2.
2. `summarizes song play counts (total, today, latestTodayEventId) and supports tick-only 0s songs in daily breakdown`:
   - 2 events yesterday (`createdAt: 100, 200`), 2 events today (`createdAt: 300, 400`) → `total: 4`, `today: 2`, `latestTodayEventId: 'ev-400'`.
   - Song with 0s playback today and 1 play event today appears in `getDailyPracticeSummary(...).songBreakdown` with `durationSeconds: 0, playsInPeriod: 1, totalPlaysAllTime: 1`.
   - Song played only yesterday has `today: 0, latestTodayEventId: null`.
3. `computes monthly summary accurately across leap year Feb 2024 (29d), non-leap Feb 2026 (28d), and 31-day months with all vs songs scope`:
   - Asserts `daysInMonth` and `days.length` equal `29` for `(2024, 2)` and `28` for `(2026, 2)`.
   - Verifies `totalSeconds`, `activeDays`, `avgSecondsPerActiveDay`, `totalSongPlays`, per-day `durationSeconds`/`songPlays`, and sorted `songBreakdown`.
4. `computes yearly summary across 12 months with bestMonth, activeDays, and songBreakdown`:
   - Multi-month dataset spanning Jan, Jun, Dec 2026 → asserts `months` length 12 (`T1..T12`), `bestMonth`, `activeDays`, `avgSecondsPerActiveMonth`, `totalSongPlays`, and sorted `songBreakdown`.
5. `formats durations >= 1 hour compactly and formats elapsed clock`:
   - `formatDurationCompact(0)` -> `'0 giây'`, `formatDurationCompact(45)` -> `'45 giây'`, `formatDurationCompact(300)` -> `'5 phút'`, `formatDurationCompact(150)` -> `'2p 30s'`, `formatDurationCompact(3600)` -> `'1 giờ'`, `formatDurationCompact(5100)` -> `'1g 25p'`.
   - `formatElapsedClock(75)` -> `'01:15'`, `formatElapsedClock(3665)` -> `'1:01:05'`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/domain/analytics.test.ts`
Expected: FAIL (missing new exports).

- [ ] **Step 3: Implement analytics functions in `src/domain/analytics.ts`**

- Implement `aggregateSecondsByDate(logs, scope = 'all')`:
  - When `scope === 'songs'`, accumulate `durationSeconds` for logs with `log.type === 'song'` (including `includedInRoutine`).
  - When `scope === 'all'`, bucket per `dateISO` into `{ nonRoutine, routineLog, routineSong }` and store `nonRoutine + Math.max(0, routineSong - routineLog)` for every `dateISO` with `> 0`.
- Implement `getTotalPracticeSeconds(logs, scope = 'all')` summing `aggregateSecondsByDate(logs, scope)`.
- Implement `formatDurationCompact`, `formatElapsedClock`, `getDaysInMonth`, `summarizeSongPlayCounts`, `getSongSecondsForDate`, `getDailyPracticeSummary`, `getMonthlyPracticeSummary`, and `getYearlyPracticeSummary` cleanly using a shared private helper `buildSongBreakdown(periodLogs, periodEvents, allPlayCounts, resolveItem)`.
- In `buildSongBreakdown`: group `periodLogs` where `type === 'song'` by `referenceId ?? log.id`, merge with `periodEvents` grouped by `itemId`, resolve `{ title, itemKind }` via `resolveItem` with fallback to `log.title` / `event.itemKind`, sort by `durationSeconds` desc then `playsInPeriod` desc then `title` asc.

- [ ] **Step 4: Run tests and typecheck to verify Task 2 passes**

Run: `npx vitest run src/domain/analytics.test.ts && npm run typecheck`
Expected: PASS, 0 TypeScript errors.

---

### Task 3: Pure Active Playback Session Timer, Zustand Store & React Hook

**Files:**
- Create: `src/domain/playbackSessionTimer.ts`
- Test: `src/domain/playbackSessionTimer.test.ts`
- Modify: `src/state/useAppStore.ts:1-130, 294-335, 389-415`
- Create: `src/hooks/useActivePlaybackTimer.ts`

**Interfaces:**
- Consumes:
  - `toLocalDateISO` from `src/domain/analytics.ts`
  - `SongPlayEvent`, `SongPlayItemKind` from `src/domain/types.ts`
  - `storageRepository` from `src/storage/dexieRepository.ts`
  - `useRoutineSessionStore` from `src/state/useRoutineSessionStore.ts`
- Produces:
  - `src/domain/playbackSessionTimer.ts`:
    - `export interface PlaybackFlushChunk { dateISO: string; deltaSeconds: number; includedInRoutine: boolean; }`
    - `export class PlaybackSessionTimer` with methods:
      - `constructor(options?: { minCommitSeconds?: number; autoFlushIntervalSeconds?: number; dateISOFromMs?: (ms: number) => string })`
      - `syncState(params: { isPlaying: boolean; isRoutineClockTicking: boolean; nowMs: number }): PlaybackFlushChunk[]`
      - `tick(nowMs: number): PlaybackFlushChunk[]`
      - `forceFlush(nowMs: number): PlaybackFlushChunk[]`
      - `getLiveDisplay(nowMs: number): { sessionElapsedSeconds: number; unflushedSeconds: number }`
  - `src/state/useAppStore.ts`:
    - State: `songPlayEvents: SongPlayEvent[]`
    - Actions:
      - `accumulateSongPracticeTime(params: { dateISO?: string; itemId: string; itemKind: SongPlayItemKind; title: string; deltaSeconds: number; includedInRoutine: boolean }): Promise<void>`
      - `recordSongPlay(params: { itemId: string; itemKind: SongPlayItemKind; dateISO?: string }): Promise<SongPlayEvent>`
      - `undoLatestSongPlayToday(itemId: string, todayISO?: string): Promise<boolean>`
  - `src/hooks/useActivePlaybackTimer.ts`:
    - `export function useActivePlaybackTimer(params: { itemId: string; itemKind: SongPlayItemKind; title: string; isPlaying: boolean }): { sessionElapsedSeconds: number; todayTotalSeconds: number }`

- [ ] **Step 1: Write failing tests in `src/domain/playbackSessionTimer.test.ts`**

Write tests pinning:
1. `ignores accidental < 3s play-pause tap, then preserves remainder and commits when cumulative reaches >= 3s`:
   - Play `0 -> 1800ms` then pause → `[]` chunks emitted.
   - Resume `5000ms -> 6600ms` then pause (total `3400ms`) → emits `[{ deltaSeconds: 3, includedInRoutine: false }]`, keeping `400ms` remainder.
   - Resume `10000ms -> 10700ms` then pause (adds `700ms` -> `1100ms`, since session already committed `>= 3s`, or `>= 1s` post-threshold!) → emits `[{ deltaSeconds: 1, ... }]`.
2. `auto-flushes every 15 seconds during continuous playback without double-counting`:
   - Play `0 -> 15000ms`, `tick(15000)` → emits `deltaSeconds: 15`.
   - `tick(20000)` → emits `[]`.
   - Pause at `23000ms` → emits `deltaSeconds: 8` (total 23s exact).
3. `splits elapsed seconds accurately across midnight (00:00) rollover`:
   - Inject local date timestamps for `2026-12-06 23:59:50` to `2026-12-07 00:00:10` (20s total).
   - `forceFlush` emits two chunks: `10s` on `'2026-12-06'` and `10s` on `'2026-12-07'`.
4. `flushes prior segment immediately when isRoutineClockTicking toggles mid-playback`:
   - Play 8s with `isRoutineClockTicking: true`, then `syncState({ isPlaying: true, isRoutineClockTicking: false, nowMs })` → immediately flushes `8s` with `includedInRoutine: true`; subsequent 6s pause flushes `6s` with `includedInRoutine: false`.
5. `excludes paused gaps from sessionElapsedSeconds and handles clock rollback safely`:
   - Play 5s, pause 60s, play 4s → `sessionElapsedSeconds === 9`. If `nowMs < lastMs`, delta clamps to 0.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/domain/playbackSessionTimer.test.ts`
Expected: FAIL (`Cannot find module './playbackSessionTimer'`).

- [ ] **Step 3: Implement `PlaybackSessionTimer`, store actions, and `useActivePlaybackTimer`**

- Create `src/domain/playbackSessionTimer.ts`:
  - Track `isPlaying`, `isRoutineClockTicking`, `segmentStartMs`, `segmentDateISO`, `pendingMs`, `sessionCommittedMs`, `hasCommittedOnce`.
  - When crossing midnight (`dateISOFromMs(nowMs) !== segmentDateISO`), compute exact local midnight boundary `nextDayStartMs` (`new Date(y, m - 1, d + 1, 0, 0, 0, 0).getTime()`) so elapsed ms before midnight goes into `segmentDateISO` and elapsed ms after midnight starts fresh in the new day (looping safely if multiple days).
  - Once `hasCommittedOnce` is true (or `pendingMs >= minCommitSeconds * 1000`), flushing emits `Math.floor(pendingMs / 1000)` whole seconds and retains `pendingMs % 1000`.
- Update `src/state/useAppStore.ts`:
  - Load `songPlayEvents` in `hydrate`, `importBackup`, `resetAllData`.
  - Add `accumulateSongPracticeTime`: guard `deltaSeconds >= 1`, apply optimistic update in `practiceLogs` by `makeDailySongLogId`, serialize/persist via `storageRepository.accumulateSongPracticeTime`, then refresh `practiceLogs` from repository.
  - Add `recordSongPlay`: construct `SongPlayEvent` with `makeId('play')`, optimistic prepend to `songPlayEvents`, persist via `storageRepository.addSongPlayEvent`.
  - Add `undoLatestSongPlayToday(itemId, todayISO = toLocalDateISO())`: find newest `SongPlayEvent` matching `e.itemId === itemId && e.dateISO === todayISO`; if none return `false`; else optimistically remove, persist `deleteSongPlayEvent`, return `true`.
- Create `src/hooks/useActivePlaybackTimer.ts`:
  - Instantiate `PlaybackSessionTimer` in a `useRef` (reset when `itemId` changes after flushing previous item!).
  - Subscribe to `isRoutineClockTicking = useRoutineSessionStore((s) => Boolean(s.activeRoutine && s.isRunning && !s.itemFinished))`.
  - Run `useEffect` calling `timer.syncState({ isPlaying, isRoutineClockTicking, nowMs: Date.now() })` and dispatching emitted chunks to `useAppStore.getState().accumulateSongPracticeTime`.
  - While `isPlaying`, run a `250ms` interval calling `timer.tick(Date.now())`, updating live display state, and flushing any 15s/midnight chunks.
  - Attach `window.addEventListener('pagehide', ...)` and unmount cleanup calling `timer.forceFlush(Date.now())`.
  - Compute `todayTotalSeconds = getSongSecondsForDate(practiceLogs, itemId, todayISO) + live.unflushedSeconds`.

- [ ] **Step 4: Run tests and typecheck to verify Task 3 passes**

Run: `npx vitest run src/domain/playbackSessionTimer.test.ts && npm run typecheck`
Expected: PASS, 0 TypeScript errors.

---

### Task 4: Player Timer & Checkmark UI + Catalog Play Count Badges + Settings Backup Preview

**Files:**
- Create: `src/components/guitar/SongPracticeTrackerBar.tsx`
- Modify: `src/pages/SongPlayerPage.tsx:120-200, 296-341, 506-555, 622-670, 1144-1205, 1387-1424`
- Modify: `src/components/guitar/RiffTabPlayer.tsx:48-55, 118-175, 460-548, 1173-1246`
- Modify: `src/pages/RiffPlayerPage.tsx:1-85`
- Modify: `src/pages/SongsPage.tsx:1-35, 285-392, 410-465`
- Modify: `src/pages/HomePage.tsx:1-75, 159-190, 290-338`
- Modify: `src/pages/SettingsPage.tsx:358-372`

**Interfaces:**
- Consumes:
  - `useActivePlaybackTimer` from `src/hooks/useActivePlaybackTimer.ts`
  - `formatDurationCompact`, `formatElapsedClock`, `summarizeSongPlayCounts` from `src/domain/analytics.ts`
  - `useAppStore` (`songPlayEvents`, `recordSongPlay`, `undoLatestSongPlayToday`)
- Produces:
  - `SongPracticeTrackerBar`:
    ```ts
    interface SongPracticeTrackerBarProps {
      itemId: string;
      itemKind: SongPlayItemKind;
      itemTitle: string;
      isPlaying: boolean;
      sessionElapsedSeconds: number;
      todayTotalSeconds: number;
      compact?: boolean;
    }
    ```

- [ ] **Step 1: Create `src/components/guitar/SongPracticeTrackerBar.tsx`**

Implement a clean, high-contrast Warm Acoustic Studio tracker bar:
- Left cluster (time readout):
  - `Timer` icon (`weight={isPlaying ? 'fill' : 'regular'}`), active accent tint when `isPlaying`.
  - `Lượt này` + `formatElapsedClock(sessionElapsedSeconds)` (`.font-mono-num`).
  - Divider `·` + `Hôm nay` + `formatDurationCompact(todayTotalSeconds)` (`.font-mono-num`).
- Right cluster (completion tick + count + undo):
  - Primary tactile button (`min-h-11`): `CheckCircle` icon + `Đã chơi xong` → calls `recordSongPlay({ itemId, itemKind })` and shows polite status confirmation `"Đã tích lượt thứ ${nextTotal}!"` (auto-clears after 4s).
  - Readout: `Đã chơi: ${total} lần` (`.font-mono-num`), plus `(hôm nay ${today})` when `today > 0`.
  - Undo button (`min-h-11` / `aria-label="Hoàn tác 1 lượt chơi hôm nay"`) rendered **only** when `today > 0`, calling `undoLatestSongPlayToday(itemId)`.

- [ ] **Step 2: Integrate into `SongPlayerPage.tsx`**

- Attach `useActivePlaybackTimer({ itemId: song.id, itemKind: 'song', title: \`Play-Along: \${song.titleVi}\`, isPlaying })`.
- Render `<SongPracticeTrackerBar />` cleanly above or integrated with the transport section so it is visible at music-stand distance on desktop and mobile.
- Remove legacy duplicate `PracticeLog` auto-logging (`loggedThisVisitRef`, `playStartAtRef`, and `addPracticeLog` inside `onStateChange` and `handleLogScoredSong`) so playback time is measured solely by `useActivePlaybackTimer` and never double-counted. Keep `persistScoreForCurrentRun` and Mic scoring summary messages intact.

- [ ] **Step 3: Integrate into `RiffTabPlayer.tsx` & `RiffPlayerPage.tsx`**

- Attach `useActivePlaybackTimer({ itemId: riff.id, itemKind: 'riff', title: \`Easy Riff: \${riff.titleVi}\`, isPlaying })` in `RiffTabPlayer.tsx`.
- Render `<SongPracticeTrackerBar compact={compact} />` in `RiffTabPlayer.tsx`.
- Remove legacy `playStartAtRef` / `Math.max(60, ...)` fake-duration `addPracticeLog` in `RiffTabPlayer.tsx` and `RiffPlayerPage.tsx`. Keep Mic score summary card working (and if user clicks "Lưu điểm vào Nhật ký" in Mic summary, save the score summary note cleanly onto today's riff log or omit duplicate fake time).

- [ ] **Step 4: Add play count badges to `SongsPage.tsx` & `HomePage.tsx`, and backup preview count in `SettingsPage.tsx`**

- In `SongsPage.tsx`: compute `playCounts = useMemo(() => summarizeSongPlayCounts(songPlayEvents), [songPlayEvents])`; render a compact `✓ {count.total} lần` badge on both Chord Song cards and Easy Riff cards when `count.total > 0`.
- In `HomePage.tsx`: render `✓ {count.total} lần` badge on Ready-to-Play song cards when `count.total > 0`, and add a subtle link `Thống kê Ngày · Tháng · Năm →` pointing to `/practice?tab=log` inside the Today's Practice card footer/header area.
- In `SettingsPage.tsx`: update import confirmation text to include `${pendingImport.songPlayEvents?.length ?? 0} lượt tích bài hát`.

- [ ] **Step 5: Run full unit test suite and typecheck**

Run: `npm test && npm run typecheck`
Expected: PASS, 0 TypeScript errors.

---

### Task 5: Daily, Monthly & Yearly Analytics Panel (`PracticeAnalyticsPanel` + `PracticePage`)

**Files:**
- Create: `src/components/practice/PracticeAnalyticsPanel.tsx`
- Modify: `src/pages/PracticePage.tsx:1-125, 692-740, 947-1036`

**Interfaces:**
- Consumes:
  - `getDailyPracticeSummary`, `getMonthlyPracticeSummary`, `getYearlyPracticeSummary`, `formatDurationCompact`, `addDaysISO`, `toLocalDateISO` from `src/domain/analytics.ts`
  - `getSongById` from `src/data/songs.ts`, `getRiffById` from `src/data/riffs.ts`
  - `PracticeLog`, `SongPlayEvent` from `src/domain/types.ts`
- Produces:
  - `PracticeAnalyticsPanel`:
    ```ts
    interface PracticeAnalyticsPanelProps {
      practiceLogs: PracticeLog[];
      songPlayEvents: SongPlayEvent[];
      dailyGoalMinutes: number;
    }
    ```

- [ ] **Step 1: Build `src/components/practice/PracticeAnalyticsPanel.tsx`**

Implement clean, responsive, keyboard-accessible Day / Month / Year analytics panel:
- **URL-synced controls** (via `useSearchParams`, preserving `?tab=log`):
  - Period tabs (`role="tablist"`): `Theo Ngày` (`day`) | `Theo Tháng` (`month`) | `Theo Năm` (`year`), default `'day'` (or `'month'` — default `'day'` so opening Nhật ký shows today's detail right away alongside Streak!).
  - Scope segmented buttons: `Tất cả hoạt động` (`all`) | `Chỉ bài hát & Riff` (`songs`).
- **Item resolver helper:** looks up `getSongById(id)` (`kind: 'song'`) then `getRiffById(id)` (`kind: 'riff'`), giving both clean Vietnamese title and direct navigation link (`/songs/${id}` or `/riffs/${id}`).
- **View 1 — Theo Ngày (`day`):**
  - Navigation bar: `[ < ]` previous day, native `<input type="date" max={todayISO} />` with readable Vietnamese label (`Hôm nay · DD/MM/YYYY`), `[ > ]` next day (disabled when `selectedDateISO >= todayISO`), plus `Hôm nay` quick button.
  - KPI row (3 cards): Tổng thời gian ngày + tiến độ `%` mục tiêu ngày (`dailyGoalMinutes`), Số bài đã chơi, Tổng lượt tích hoàn thành.
  - Song & Riff breakdown list: each item links to `/songs/:id` or `/riffs/:id`, displays duration (`formatDurationCompact`), subtle note if part was during Routine, plays on that date (`✓ K lần ngày này`), and all-time count (`Tổng N`).
  - Other activities list (when `scope === 'all'` and `otherActivities.length > 0`).
- **View 2 — Theo Tháng (`month`):**
  - Navigation bar: `[ < ]` prev month, `Tháng M / YYYY`, `[ > ]` next month (disabled past current month), plus `Tháng này` quick button.
  - KPI row (4 cards): Tổng thời gian tháng, Số ngày có tập (`activeDays / daysInMonth`), TB / ngày tập, Tổng lượt tích tháng.
  - **Interactive Daily Bar Chart (1 → 28/29/30/31):**
    - Horizontal scroll container on narrow screens (`min-w-[560px]` inside `overflow-x-auto`), full fit on desktop.
    - Dashed horizontal goal line at `dailyGoalMinutes`.
    - Each day is an accessible `<button type="button" aria-pressed={isSelected}>` showing bar fill (`--status-intune` when `>= dailyGoalMinutes`, `--accent-primary` when `> 0`, `--bg-subtle` when `0`), day number label, and native `title` tooltip with full date, duration, and play count.
    - Clicking any day highlights it and updates an inline **Chi tiết ngày DD/MM/YYYY** summary strip directly below the chart, with a `Xem đầy đủ ngày này →` button that jumps straight to `Theo Ngày` for that exact `dateISO`.
  - Monthly Top Songs & Riffs list (shows top 8 with expand toggle if more).
- **View 3 — Theo Năm (`year`):**
  - Navigation bar: `[ < ]` prev year, `Năm YYYY`, `[ > ]` next year (disabled past current year), plus `Năm nay` quick button.
  - KPI row (4 cards): Tổng thời gian năm, Số ngày có tập, Tháng tập nhiều nhất, Tổng lượt tích năm.
  - **Interactive 12-Month Bar Chart (`T1 → T12`):**
    - 12 clickable `<button type="button">` columns displaying compact duration label on top, proportional bar, `T1..T12` label, and active days count (`Xd`) beneath.
    - Clicking any month jumps directly to `Theo Tháng` for `(selectedYear, month)`.
  - Two-column breakdown below: (1) Active months table (click any row to open that month), (2) Top Songs & Riffs of the year (duration + plays in year + all-time plays).

- [ ] **Step 2: Wire `PracticeAnalyticsPanel` into `src/pages/PracticePage.tsx`**

- Read `songPlayEvents` from `useAppStore`.
- In `activeTab === 'log'`, place `<PracticeAnalyticsPanel />` as the primary analytics section alongside the `Chuỗi thói quen (Streak)` card (keeping total accumulated seconds using updated `getTotalPracticeSeconds(practiceLogs, 'all')`).
- In `Nhật ký các buổi tập`, display a subtle `Trong lịch tập` tag on entries where `log.includedInRoutine === true`, and keep notes editing + deletion working identically.

- [ ] **Step 3: Run tests, typecheck, and production build**

Run: `npm run typecheck && npm test && npm run build`
Expected: All unit tests PASS, 0 TypeScript errors, Vite production build succeeds cleanly.

---

### Task 6: End-to-End Verification & Walkthrough

**Files:**
- No code changes expected unless verification catches a layout or interaction issue.

- [ ] **Step 1: Run complete automated check suite**

Run: `npm run typecheck && npm test && npm run build`
Expected: 100% pass across all test suites and clean build.

- [ ] **Step 2: Visual & interactive verification in live browser (`vite dev` on port 4173)**

Verify via browser inspection across Warm Light & Dark Stage modes and Desktop (`1280px`) + Mobile (`375px`):
1. Open a song on `/songs/:songId`, press Play for ~6 seconds, pause → verify `Lượt này` & `Hôm nay` update accurately, reload page → verify `Hôm nay` duration persisted in IndexedDB.
2. Click `✓ Đã chơi xong` twice → verify display updates to `2 lần (hôm nay 2)`; click `Hoàn tác (-1)` → drops to `1 lần (hôm nay 1)`; navigate to `/songs` and `/` → verify `✓ 1 lần` badge shows on card.
3. Open `/practice?tab=log` → inspect `Theo Ngày` (song duration + play count), switch to `Theo Tháng` (click today's bar → inline detail + drill-down), switch to `Theo Năm` (click current month bar → jumps to Month view), toggle `Tất cả hoạt động` vs `Chỉ bài hát & Riff`.
4. Open `/settings` → trigger Backup Export & verify JSON contains `songPlayEvents` and valid `practiceLogs`; re-import backup and confirm confirmation preview shows `lượt tích bài hát`.

- [ ] **Step 3: Write Walkthrough Artifact**

Document completed changes, automated test results, and visual verification results in the conversation's `walkthrough.md` artifact.
