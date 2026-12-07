import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PracticeRoutine } from '../domain/types';

vi.mock('../audio/rhythmVoice', () => ({
  playRoutineChime: vi.fn(),
}));

import { useAppStore } from './useAppStore';
import { useRoutineSessionStore } from './useRoutineSessionStore';

const SINGLE_ITEM_ROUTINE: PracticeRoutine = {
  id: 'routine-test-1',
  name: 'Lịch tập kiểm thử',
  isDefault: false,
  updatedAt: 1000,
  items: [
    {
      id: 'item-1',
      title: 'Luyện chuyển hợp âm',
      kind: 'omc',
      durationSeconds: 120,
      config: { chordIds: ['A', 'D'] },
    },
  ],
};

describe('useRoutineSessionStore concurrency & re-entrancy', () => {
  beforeEach(async () => {
    await useAppStore.getState().hydrate();
    await useAppStore.getState().resetAllData();
    useRoutineSessionStore.setState({
      activeRoutine: null,
      currentIndex: 0,
      remainingSeconds: 0,
      isRunning: false,
      itemFinished: false,
      totalElapsedSeconds: 0,
      lastSummary: null,
    });
  });

  it('writes at most one routine PracticeLog when goToNextItem is double-clicked on final item', async () => {
    useRoutineSessionStore.getState().startSession(SINGLE_ITEM_ROUTINE);
    useRoutineSessionStore.setState({ totalElapsedSeconds: 60 });

    await Promise.all([
      useRoutineSessionStore.getState().goToNextItem(),
      useRoutineSessionStore.getState().goToNextItem(),
    ]);

    const routineLogs = useAppStore.getState().practiceLogs.filter((l) => l.type === 'routine');
    expect(routineLogs).toHaveLength(1);
    expect(routineLogs[0].durationSeconds).toBe(60);
    expect(useRoutineSessionStore.getState().activeRoutine).toBeNull();
  });

  it('writes at most one routine PracticeLog when finishEarly is double-clicked concurrently', async () => {
    useRoutineSessionStore.getState().startSession(SINGLE_ITEM_ROUTINE);
    useRoutineSessionStore.setState({ totalElapsedSeconds: 45 });

    const [first, second] = await Promise.all([
      useRoutineSessionStore.getState().finishEarly(),
      useRoutineSessionStore.getState().finishEarly(),
    ]);

    expect(first).not.toBeNull();
    expect(second).toBeNull();
    const routineLogs = useAppStore.getState().practiceLogs.filter((l) => l.type === 'routine');
    expect(routineLogs).toHaveLength(1);
    expect(routineLogs[0].durationSeconds).toBe(45);
  });

  it('advances via wall-clock Date.now() deltas across background tab sleep and resets cleanly on storage reset', async () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(100_000);
      useRoutineSessionStore.getState().startSession(SINGLE_ITEM_ROUTINE); // 120s remaining

      // Simulate browser background tab waking up 45 seconds later
      vi.setSystemTime(145_000);
      useRoutineSessionStore.getState().syncElapsed(145_000);

      expect(useRoutineSessionStore.getState().remainingSeconds).toBe(75);
      expect(useRoutineSessionStore.getState().totalElapsedSeconds).toBe(45);
    } finally {
      vi.useRealTimers();
    }

    // Resetting all app data must cancel the active routine session so nothing orphaned saves later
    await useAppStore.getState().resetAllData();
    expect(useRoutineSessionStore.getState().activeRoutine).toBeNull();
    expect(useRoutineSessionStore.getState().isRunning).toBe(false);
  });
});
