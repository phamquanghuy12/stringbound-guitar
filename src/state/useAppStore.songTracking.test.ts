import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createDefaultProfile } from '../storage/repository';
import { storageRepository } from '../storage/dexieRepository';
import { useAppStore } from './useAppStore';

describe('useAppStore song practice tracking actions', () => {
  beforeEach(async () => {
    await useAppStore.getState().hydrate();
    await useAppStore.getState().resetAllData();
  });

  it('records song play events and only undoes today latest event without touching prior days', async () => {
    const store = useAppStore.getState();
    await store.recordSongPlay({
      itemId: 'g1-island-sunshine',
      itemKind: 'song',
      dateISO: '2026-12-05',
    });
    await store.recordSongPlay({
      itemId: 'g1-island-sunshine',
      itemKind: 'song',
      dateISO: '2026-12-06',
    });
    await store.recordSongPlay({
      itemId: 'g1-island-sunshine',
      itemKind: 'song',
      dateISO: '2026-12-06',
    });

    expect(useAppStore.getState().songPlayEvents).toHaveLength(3);

    // First undo removes one of today's events
    const undone1 = await useAppStore.getState().undoLatestSongPlayToday('g1-island-sunshine', '2026-12-06');
    expect(undone1).toBe(true);
    expect(useAppStore.getState().songPlayEvents).toHaveLength(2);

    // Second undo removes the remaining event from today
    const undone2 = await useAppStore.getState().undoLatestSongPlayToday('g1-island-sunshine', '2026-12-06');
    expect(undone2).toBe(true);
    expect(useAppStore.getState().songPlayEvents).toHaveLength(1);
    expect(useAppStore.getState().songPlayEvents[0].dateISO).toBe('2026-12-05');

    // Third undo returns false and preserves yesterday's event
    const undone3 = await useAppStore.getState().undoLatestSongPlayToday('g1-island-sunshine', '2026-12-06');
    expect(undone3).toBe(false);
    expect(useAppStore.getState().songPlayEvents).toHaveLength(1);
  });

  it('accumulates daily song practice time into a single merged PracticeLog per day', async () => {
    await useAppStore.getState().accumulateSongPracticeTime({
      dateISO: '2026-12-06',
      itemId: 'g1-island-sunshine',
      itemKind: 'song',
      title: 'Play-Along: Nắng sớm đảo xanh',
      deltaSeconds: 15,
      includedInRoutine: false,
    });
    await useAppStore.getState().accumulateSongPracticeTime({
      dateISO: '2026-12-06',
      itemId: 'g1-island-sunshine',
      itemKind: 'song',
      title: 'Play-Along: Nắng sớm đảo xanh',
      deltaSeconds: 25,
      includedInRoutine: false,
    });

    const songLogs = useAppStore
      .getState()
      .practiceLogs.filter((l) => l.referenceId === 'g1-island-sunshine' && l.dateISO === '2026-12-06');
    expect(songLogs).toHaveLength(1);
    expect(songLogs[0].durationSeconds).toBe(40);
  });

  it('preserves persisted user progress when updateProfile is invoked before hydrate() completes', async () => {
    // Persist an established returning-user profile directly to IndexedDB
    await storageRepository.saveProfile({
      ...createDefaultProfile(),
      onboardingCompleted: true,
      knownChordIds: ['A', 'D', 'E', 'G', 'C', 'Am', 'Em'],
      completedLessonIds: ['l-1-1', 'l-1-2'],
      songMastery: { 'g1-island-sunshine': 3 },
      theme: 'light',
    });

    // Simulate fresh cold-start boot where Zustand has default unhydrated state
    useAppStore.setState({
      hydrated: false,
      profile: createDefaultProfile(),
    });

    // User immediately toggles theme while hydrate() is still running
    const hydratePromise = useAppStore.getState().hydrate();
    const themePromise = useAppStore.getState().setTheme('dark');
    await Promise.all([hydratePromise, themePromise]);

    const saved = await storageRepository.getProfile();
    expect(saved.theme).toBe('dark');
    expect(saved.onboardingCompleted).toBe(true);
    expect(saved.knownChordIds).toEqual(['A', 'D', 'E', 'G', 'C', 'Am', 'Em']);
    expect(saved.completedLessonIds).toEqual(['l-1-1', 'l-1-2']);
    expect(saved.songMastery['g1-island-sunshine']).toBe(3);
  });

  it('serializes concurrent recordSongPlay + immediate undo and ignores NaN deltaSeconds', async () => {
    const store = useAppStore.getState();

    // Fire +1 and immediate undo without awaiting in between
    const pAdd = store.recordSongPlay({
      itemId: 'g1-island-sunshine',
      itemKind: 'song',
      dateISO: '2026-12-06',
    });
    const pUndo = useAppStore.getState().undoLatestSongPlayToday('g1-island-sunshine', '2026-12-06');
    await Promise.all([pAdd, pUndo]);

    expect(useAppStore.getState().songPlayEvents).toHaveLength(0);
    expect(await storageRepository.listSongPlayEvents()).toHaveLength(0);

    // Concurrent accumulate + resetAllData must leave DB and state clean
    const pAccum = useAppStore.getState().accumulateSongPracticeTime({
      dateISO: '2026-12-06',
      itemId: 'g1-island-sunshine',
      itemKind: 'song',
      title: 'Play-Along: Nắng sớm đảo xanh',
      deltaSeconds: 20,
      includedInRoutine: false,
    });
    const pReset = useAppStore.getState().resetAllData();
    await Promise.all([pAccum, pReset]);

    expect(useAppStore.getState().practiceLogs).toHaveLength(0);
    expect(await storageRepository.listPracticeLogs()).toHaveLength(0);

    // NaN deltaSeconds must be ignored safely
    await useAppStore.getState().accumulateSongPracticeTime({
      dateISO: '2026-12-06',
      itemId: 'g1-island-sunshine',
      itemKind: 'song',
      title: 'Play-Along: Nắng sớm đảo xanh',
      deltaSeconds: Number.NaN,
      includedInRoutine: false,
    });
    expect(useAppStore.getState().practiceLogs).toHaveLength(0);
    expect(await storageRepository.listPracticeLogs()).toHaveLength(0);
  });

  it('coalesces rapid sequential profile slider updates to final persisted state without redundant IndexedDB puts', async () => {
    const saveSpy = vi.spyOn(storageRepository, 'saveProfile');
    const store = useAppStore.getState();

    await Promise.all([
      store.setMixer({ guitar: 0.1, drums: 0.7, click: 0.35 }),
      useAppStore.getState().setMixer({ guitar: 0.2, drums: 0.7, click: 0.35 }),
      useAppStore.getState().setMixer({ guitar: 0.3, drums: 0.7, click: 0.35 }),
      useAppStore.getState().setMixer({ guitar: 0.4, drums: 0.7, click: 0.35 }),
      useAppStore.getState().setMixer({ guitar: 0.55, drums: 0.7, click: 0.35 }),
    ]);

    expect(saveSpy.mock.calls.length).toBeLessThanOrEqual(2);
    const saved = await storageRepository.getProfile();
    expect(saved.audioMixer.guitar).toBe(0.55);
    saveSpy.mockRestore();
  });
});
