import { create } from 'zustand';
import type { ChordScoringSummary } from '../audio/dsp/realtimeChordScorer';
import { DEFAULT_ROUTINES, LESSONS, MODULES } from '../data/curriculum';
import { toLocalDateISO } from '../domain/analytics';
import { canonicalOmcPairKey } from '../domain/musicTheory';
import { isValidYouTubeVideoId } from '../domain/youtubeTrack';
import type {
  AudioMixerSettings,
  CustomYouTubeTrack,
  OmcRecord,
  PracticeLog,
  PracticeLogType,
  PracticeRoutine,
  SongMicScoreRecord,
  SongPlayEvent,
  SongPlayItemKind,
  StringboundBackupV1,
  UserProfile,
} from '../domain/types';
import { createDefaultProfile } from '../storage/repository';
import { makeDailySongLogId, storageRepository } from '../storage/dexieRepository';

interface AppState {
  hydrated: boolean;
  loadError: string | null;
  profile: UserProfile;
  routines: PracticeRoutine[];
  omcRecords: OmcRecord[];
  practiceLogs: PracticeLog[];
  songScoreRecords: SongMicScoreRecord[];
  songPlayEvents: SongPlayEvent[];

  hydrate: () => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  completeOnboarding: (knownChords: string[], activeRoutineId?: string) => Promise<void>;
  toggleKnownChord: (chordId: string) => Promise<void>;
  toggleLessonComplete: (lessonId: string) => Promise<void>;
  setSongMastery: (songId: string, stars: 1 | 2 | 3) => Promise<void>;
  setShowLyrics: (showLyrics: boolean) => Promise<void>;
  setCustomSongLyrics: (songId: string, lines: string[] | null) => Promise<void>;
  setCustomYouTubeTrack: (songId: string, track: CustomYouTubeTrack | null) => Promise<void>;
  setTheme: (theme: 'light' | 'dark') => Promise<void>;
  setMixer: (mixer: Partial<AudioMixerSettings>) => Promise<void>;
  setActiveRoutine: (routineId: string) => Promise<void>;
  saveRoutine: (routine: PracticeRoutine) => Promise<void>;
  deleteRoutine: (routineId: string) => Promise<void>;

  recordOmcResult: (params: {
    chordA: string;
    chordB: string;
    count: number;
    durationSeconds: 30 | 60;
    mode: 'manual' | 'mic';
    skipPracticeLog?: boolean;
  }) => Promise<OmcRecord>;

  addPracticeLog: (params: {
    durationSeconds: number;
    type: PracticeLogType;
    title: string;
    referenceId?: string;
    notes?: string;
  }) => Promise<PracticeLog>;

  accumulateSongPracticeTime: (params: {
    dateISO?: string;
    itemId: string;
    itemKind: SongPlayItemKind;
    title: string;
    deltaSeconds: number;
    includedInRoutine: boolean;
  }) => Promise<void>;

  recordSongPlay: (params: {
    itemId: string;
    itemKind: SongPlayItemKind;
    dateISO?: string;
  }) => Promise<SongPlayEvent>;

  undoLatestSongPlayToday: (itemId: string, todayISO?: string) => Promise<boolean>;

  updatePracticeLogNote: (id: string, notes: string) => Promise<void>;
  deletePracticeLog: (id: string) => Promise<void>;

  saveSongScoreRecord: (params: {
    id?: string;
    songId: string;
    tempoPercent: number;
    effectiveBpm: number;
    capo: number;
    isLoopRun: boolean;
    loopRange?: { startBar: number; endBar: number };
    summary: ChordScoringSummary;
  }) => Promise<SongMicScoreRecord>;
  deleteSongScoreRecord: (id: string) => Promise<void>;

  exportBackup: () => Promise<StringboundBackupV1>;
  importBackup: (backup: StringboundBackupV1) => Promise<void>;
  resetAllData: () => Promise<void>;
}

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

const STORAGE_WRITE_WARN =
  'Không thể ghi vào IndexedDB (trình duyệt có thể đang hạn chế lưu trữ cục bộ). Thay đổi vẫn được giữ trong phiên hiện tại.';

const appResetListeners = new Set<() => void>();

export function registerOnAppDataReset(listener: () => void): () => void {
  appResetListeners.add(listener);
  return () => {
    appResetListeners.delete(listener);
  };
}

function notifyAppDataReset(): void {
  for (const cb of appResetListeners) {
    try {
      cb();
    } catch {
      // Ignore listener errors during global reset
    }
  }
}

export const useAppStore = create<AppState>((set, get) => {
  let hydratePromise: Promise<void> | null = null;
  let persistQueue: Promise<void> = Promise.resolve();
  let profileMutationSeq = 0;

  const enqueuePersist = (fn: () => Promise<void>): Promise<void> => {
    const run = persistQueue.then(async () => {
      try {
        await fn();
        if (get().loadError === STORAGE_WRITE_WARN) {
          set({ loadError: null });
        }
      } catch (err) {
        console.error('[Stringbound] IndexedDB write failed:', err);
        set({ loadError: STORAGE_WRITE_WARN });
      }
    });
    persistQueue = run;
    return run;
  };

  const ensureHydrated = async (): Promise<void> => {
    if (!get().hydrated) {
      await get().hydrate();
    }
  };

  const loadAllFromStorage = async () => {
    const [profile, routines, omcRecords, practiceLogs, songScoreRecords, songPlayEvents] = await Promise.all([
      storageRepository.getProfile(),
      storageRepository.listRoutines(),
      storageRepository.listOmcRecords(),
      storageRepository.listPracticeLogs(),
      storageRepository.listSongScoreRecords(),
      storageRepository.listSongPlayEvents(),
    ]);
    return { profile, routines, omcRecords, practiceLogs, songScoreRecords, songPlayEvents };
  };

  const mutateProfile = async (updater: (current: UserProfile) => UserProfile): Promise<void> => {
    await ensureHydrated();
    const next: UserProfile = { ...updater(get().profile), id: 'default' };
    const mySeq = ++profileMutationSeq;
    set({ profile: next });
    await enqueuePersist(() => {
      if (mySeq !== profileMutationSeq) return Promise.resolve();
      return storageRepository.saveProfile(next);
    });
  };

  return {
  hydrated: false,
  loadError: null,
  profile: createDefaultProfile(),
  routines: [],
  omcRecords: [],
  practiceLogs: [],
  songScoreRecords: [],
  songPlayEvents: [],

  hydrate: async () => {
    if (hydratePromise) return hydratePromise;
    hydratePromise = (async () => {
      try {
        await storageRepository.init();
        const data = await loadAllFromStorage();
        set({
          hydrated: true,
          loadError: null,
          ...data,
        });
      } catch (err) {
        console.error('[Stringbound] IndexedDB hydrate failed:', err);
        set({
          hydrated: true,
          loadError:
            'Không thể mở bộ nhớ IndexedDB trên trình duyệt (có thể đang ở chế độ duyệt web riêng tư hạn chế lưu trữ). Ứng dụng vẫn hoạt động trong phiên hiện tại.',
        });
      } finally {
        hydratePromise = null;
      }
    })();
    return hydratePromise;
  },

  updateProfile: async (patch) => {
    await mutateProfile((current) => ({ ...current, ...patch, id: 'default' }));
  },

  completeOnboarding: async (knownChords, activeRoutineId) => {
    const merged = Array.from(new Set(knownChords));
    await mutateProfile((current) => ({
      ...current,
      onboardingCompleted: true,
      knownChordIds: merged.length > 0 ? merged : ['A', 'D'],
      activeRoutineId: activeRoutineId ?? current.activeRoutineId,
    }));
  },

  toggleKnownChord: async (chordId) => {
    await mutateProfile((current) => {
      const exists = current.knownChordIds.includes(chordId);
      const knownChordIds = exists
        ? current.knownChordIds.filter((c) => c !== chordId)
        : [...current.knownChordIds, chordId];
      return { ...current, knownChordIds };
    });
  },

  toggleLessonComplete: async (lessonId) => {
    const lesson = LESSONS.find((l) => l.id === lessonId);
    await mutateProfile((current) => {
      const alreadyDone = current.completedLessonIds.includes(lessonId);
      const completedLessonIds = alreadyDone
        ? current.completedLessonIds.filter((id) => id !== lessonId)
        : [...current.completedLessonIds, lessonId];

      // Completing a lesson automatically unlocks its new chords!
      const knownSet = new Set(current.knownChordIds);
      if (!alreadyDone && lesson) {
        lesson.newChordIds.forEach((c) => knownSet.add(c));
      }

      // Recompute completed modules
      const doneSet = new Set(completedLessonIds);
      const completedModuleIds = MODULES.filter((m) => m.lessonIds.every((id) => doneSet.has(id))).map(
        (m) => m.id,
      );

      return {
        ...current,
        completedLessonIds,
        completedModuleIds,
        knownChordIds: Array.from(knownSet),
      };
    });
  },

  setSongMastery: async (songId, stars) => {
    await mutateProfile((current) => ({
      ...current,
      songMastery: { ...current.songMastery, [songId]: stars },
    }));
  },

  setShowLyrics: async (showLyrics) => {
    await get().updateProfile({ showLyrics });
  },

  setCustomSongLyrics: async (songId, lines) => {
    await mutateProfile((current) => {
      const nextLyrics = { ...(current.customSongLyrics ?? {}) };
      if (!lines || lines.every((l) => l.trim().length === 0)) {
        delete nextLyrics[songId];
      } else {
        nextLyrics[songId] = lines;
      }
      return { ...current, customSongLyrics: nextLyrics };
    });
  },

  setCustomYouTubeTrack: async (songId, track) => {
    if (track && !isValidYouTubeVideoId(track.videoId)) return;
    await mutateProfile((current) => {
      const nextTracks = { ...(current.customYouTubeTracks ?? {}) };
      if (!track) {
        delete nextTracks[songId];
      } else {
        const safeOffset = Number.isFinite(track.offsetSeconds)
          ? Math.max(0, Math.min(600, Math.round(track.offsetSeconds * 100) / 100))
          : 0;
        const safeBpm = Number.isFinite(track.syncBpm)
          ? Math.max(40, Math.min(240, Math.round(track.syncBpm)))
          : 100;
        nextTracks[songId] = {
          videoId: track.videoId,
          offsetSeconds: safeOffset,
          syncBpm: safeBpm,
          wrapProgression: track.wrapProgression,
        };
      }
      return { ...current, customYouTubeTracks: nextTracks };
    });
  },

  setTheme: async (theme) => {
    await get().updateProfile({ theme });
  },

  setMixer: async (mixerPatch) => {
    await mutateProfile((current) => ({
      ...current,
      audioMixer: { ...current.audioMixer, ...mixerPatch },
    }));
  },

  setActiveRoutine: async (routineId) => {
    await get().updateProfile({ activeRoutineId: routineId });
  },

  saveRoutine: async (routine) => {
    await ensureHydrated();
    const updated = { ...routine, updatedAt: Date.now() };
    set((s) => ({
      routines: [...s.routines.filter((r) => r.id !== updated.id), updated],
    }));
    await enqueuePersist(async () => {
      await storageRepository.saveRoutine(updated);
      const routines = await storageRepository.listRoutines();
      set({ routines });
    });
  },

  deleteRoutine: async (routineId) => {
    await ensureHydrated();
    const remaining = get().routines.filter((r) => r.id !== routineId);
    set({ routines: remaining });
    await enqueuePersist(async () => {
      await storageRepository.deleteRoutine(routineId);
      const routines = await storageRepository.listRoutines();
      set({ routines });
    });
    const currentActiveId = get().profile.activeRoutineId;
    const latestRoutines = get().routines;
    const nextActive =
      currentActiveId === routineId
        ? latestRoutines[0]?.id ?? DEFAULT_ROUTINES[0]?.id ?? 'routine-g1-m0'
        : currentActiveId;
    if (nextActive !== currentActiveId) {
      await get().updateProfile({ activeRoutineId: nextActive });
    }
  },

  recordOmcResult: async ({ chordA, chordB, count, durationSeconds, mode, skipPracticeLog }) => {
    const safeCount = Number.isFinite(count) ? Math.max(0, Math.min(500, Math.round(count))) : 0;
    const rec: OmcRecord = {
      id: makeId('omc'),
      pairKey: canonicalOmcPairKey(chordA, chordB),
      chordA,
      chordB,
      count: safeCount,
      durationSeconds,
      mode,
      createdAt: Date.now(),
    };
    set((s) => ({ omcRecords: [rec, ...s.omcRecords] }));
    await enqueuePersist(() => storageRepository.addOmcRecord(rec));

    if (!skipPracticeLog) {
      await get().addPracticeLog({
        durationSeconds,
        type: 'omc',
        title: `One-Minute Changes: ${chordA} ↔ ${chordB} (${rec.count} lần)`,
        referenceId: rec.pairKey,
      });
    }
    return rec;
  },

  addPracticeLog: async ({ durationSeconds, type, title, referenceId, notes }) => {
    const safeDuration = Number.isFinite(durationSeconds)
      ? Math.max(1, Math.min(86400, Math.round(durationSeconds)))
      : 1;
    const log: PracticeLog = {
      id: makeId('log'),
      dateISO: toLocalDateISO(),
      durationSeconds: safeDuration,
      type,
      title,
      referenceId,
      notes,
      createdAt: Date.now(),
    };
    set((s) => ({ practiceLogs: [log, ...s.practiceLogs] }));
    await enqueuePersist(() => storageRepository.addPracticeLog(log));
    return log;
  },

  accumulateSongPracticeTime: async ({
    dateISO,
    itemId,
    itemKind,
    title,
    deltaSeconds,
    includedInRoutine,
  }) => {
    if (!Number.isFinite(deltaSeconds)) return;
    const cleanDelta = Math.round(deltaSeconds);
    if (cleanDelta < 1) return;
    const effectiveDate = dateISO ?? toLocalDateISO();
    const now = Date.now();
    const stableId = makeDailySongLogId(effectiveDate, itemId, includedInRoutine);

    // Optimistic state update so UI updates instantaneously without waiting for full-table reloads
    set((s) => {
      const idx = s.practiceLogs.findIndex((l) => l.id === stableId);
      if (idx >= 0) {
        const nextLogs = [...s.practiceLogs];
        const prev = nextLogs[idx];
        const prevDur = Number.isFinite(prev.durationSeconds) && prev.durationSeconds > 0 ? prev.durationSeconds : 0;
        nextLogs[idx] = {
          ...prev,
          title,
          durationSeconds: Math.min(86400, prevDur + cleanDelta),
          updatedAt: now,
        };
        return { practiceLogs: nextLogs };
      }
      const created: PracticeLog = {
        id: stableId,
        dateISO: effectiveDate,
        durationSeconds: Math.min(86400, cleanDelta),
        type: 'song',
        title,
        referenceId: itemId,
        createdAt: now,
        updatedAt: now,
        ...(includedInRoutine ? { includedInRoutine: true } : {}),
      };
      return { practiceLogs: [created, ...s.practiceLogs] };
    });

    await enqueuePersist(async () => {
      await storageRepository.accumulateSongPracticeTime({
        dateISO: effectiveDate,
        itemId,
        itemKind,
        title,
        deltaSeconds: cleanDelta,
        includedInRoutine,
        nowMs: now,
      });
    });
  },

  recordSongPlay: async ({ itemId, itemKind, dateISO }) => {
    const ev: SongPlayEvent = {
      id: makeId('play'),
      itemId,
      itemKind,
      dateISO: dateISO ?? toLocalDateISO(),
      createdAt: Date.now(),
    };
    set((s) => ({ songPlayEvents: [ev, ...s.songPlayEvents] }));
    await enqueuePersist(() => storageRepository.addSongPlayEvent(ev));
    return ev;
  },

  undoLatestSongPlayToday: async (itemId, todayISO = toLocalDateISO()) => {
    const candidates = get().songPlayEvents.filter(
      (e) => e.itemId === itemId && e.dateISO === todayISO,
    );
    if (candidates.length === 0) return false;
    const latest = candidates.reduce((best, cur) => (cur.createdAt >= best.createdAt ? cur : best));
    set((s) => ({ songPlayEvents: s.songPlayEvents.filter((e) => e.id !== latest.id) }));
    await enqueuePersist(() => storageRepository.deleteSongPlayEvent(latest.id));
    return true;
  },

  updatePracticeLogNote: async (id, notes) => {
    set((s) => ({
      practiceLogs: s.practiceLogs.map((l) => (l.id === id ? { ...l, notes } : l)),
    }));
    await enqueuePersist(() => storageRepository.updatePracticeLogNote(id, notes));
  },

  deletePracticeLog: async (id) => {
    set((s) => ({ practiceLogs: s.practiceLogs.filter((l) => l.id !== id) }));
    await enqueuePersist(() => storageRepository.deletePracticeLog(id));
  },

  saveSongScoreRecord: async ({
    id,
    songId,
    tempoPercent,
    effectiveBpm,
    capo,
    isLoopRun,
    loopRange,
    summary,
  }) => {
    const existing = id ? get().songScoreRecords.find((r) => r.id === id) : undefined;
    const record: SongMicScoreRecord = {
      id: id ?? makeId('score'),
      songId,
      dateISO: existing?.dateISO ?? toLocalDateISO(),
      createdAt: existing?.createdAt ?? Date.now(),
      tempoPercent: Math.round(tempoPercent),
      effectiveBpm: Math.round(effectiveBpm),
      capo: Math.round(capo),
      isLoopRun,
      loopRange: isLoopRun ? loopRange : undefined,
      score: summary.score,
      accuracyPct: summary.accuracyPct,
      bestStreak: summary.bestStreak,
      perfectCount: summary.perfectCount,
      goodCount: summary.goodCount,
      wrongCount: summary.wrongCount,
      missCount: summary.missCount,
      totalFinalized: summary.totalFinalized,
      chordStats: summary.chordStats.map((c) => ({ ...c })),
      transitionStats: summary.transitionStats.map((t) => ({ ...t })),
    };

    set((s) => ({
      songScoreRecords: [record, ...s.songScoreRecords.filter((r) => r.id !== record.id)].sort(
        (a, b) => b.createdAt - a.createdAt,
      ),
    }));
    await enqueuePersist(() => storageRepository.saveSongScoreRecord(record));
    return record;
  },

  deleteSongScoreRecord: async (id) => {
    set((s) => ({ songScoreRecords: s.songScoreRecords.filter((r) => r.id !== id) }));
    await enqueuePersist(() => storageRepository.deleteSongScoreRecord(id));
  },

  exportBackup: async () => {
    await persistQueue;
    return storageRepository.exportBackup();
  },

  importBackup: async (backup) => {
    const run = persistQueue.then(async () => {
      profileMutationSeq += 1;
      await storageRepository.importBackup(backup);
      const data = await loadAllFromStorage();
      set({ ...data, loadError: null });
      notifyAppDataReset();
    });
    persistQueue = run.catch(() => {});
    return run;
  },

  resetAllData: async () => {
    const run = persistQueue.then(async () => {
      profileMutationSeq += 1;
      await storageRepository.resetAll();
      const data = await loadAllFromStorage();
      set({ ...data, loadError: null });
      notifyAppDataReset();
    });
    persistQueue = run.catch(() => {});
    return run;
  },
  };
});
