import { create } from 'zustand';
import { playRoutineChime } from '../audio/rhythmVoice';
import type { PracticeRoutine, RoutineItem } from '../domain/types';
import { registerOnAppDataReset, useAppStore } from './useAppStore';

export interface RoutineSessionSummary {
  routineName: string;
  totalElapsedSeconds: number;
  completedItems: number;
  totalItems: number;
  savedToLog: boolean;
}

interface RoutineSessionState {
  activeRoutine: PracticeRoutine | null;
  currentIndex: number;
  remainingSeconds: number;
  isRunning: boolean;
  itemFinished: boolean;
  totalElapsedSeconds: number;
  lastTickAtMs: number | null;
  lastSummary: RoutineSessionSummary | null;

  startSession: (routine: PracticeRoutine) => void;
  togglePause: () => void;
  tickOneSecond: () => void;
  syncElapsed: (nowMs?: number) => void;
  extendOneMinute: () => void;
  goToNextItem: () => Promise<void>;
  goToItem: (index: number) => void;
  finishEarly: () => Promise<RoutineSessionSummary | null>;
  clearSummary: () => void;
  resetSession: () => void;
}

export const useRoutineSessionStore = create<RoutineSessionState>((set, get) => {
  const applyElapsedSeconds = (applied: number, nextAnchor: number | null) => {
    const state = get();
    if (!state.activeRoutine || !state.isRunning || state.itemFinished || applied <= 0) return;
    const clamped = Math.min(applied, state.remainingSeconds);
    const nextRemaining = Math.max(0, state.remainingSeconds - clamped);
    const nextElapsed = state.totalElapsedSeconds + clamped;
    if (nextRemaining === 0) {
      try {
        playRoutineChime();
      } catch {
        // Ignore if AudioContext has not been unlocked yet
      }
      set({
        remainingSeconds: 0,
        totalElapsedSeconds: nextElapsed,
        isRunning: false,
        itemFinished: true,
        lastTickAtMs: null,
      });
    } else {
      set({
        remainingSeconds: nextRemaining,
        totalElapsedSeconds: nextElapsed,
        lastTickAtMs: nextAnchor,
      });
    }
  };

  return {
    activeRoutine: null,
    currentIndex: 0,
    remainingSeconds: 0,
    isRunning: false,
    itemFinished: false,
    totalElapsedSeconds: 0,
    lastTickAtMs: null,
    lastSummary: null,

    startSession: (routine) => {
      if (routine.items.length === 0) return;
      set({
        activeRoutine: routine,
        currentIndex: 0,
        remainingSeconds: routine.items[0].durationSeconds,
        isRunning: true,
        itemFinished: false,
        totalElapsedSeconds: 0,
        lastTickAtMs: Date.now(),
        lastSummary: null,
      });
    },

    togglePause: () => {
      const { activeRoutine, itemFinished, isRunning } = get();
      if (!activeRoutine || itemFinished) return;
      if (isRunning) {
        get().syncElapsed();
        set({ isRunning: false, lastTickAtMs: null });
      } else {
        set({ isRunning: true, lastTickAtMs: Date.now() });
      }
    },

    tickOneSecond: () => {
      const state = get();
      if (!state.activeRoutine || !state.isRunning || state.itemFinished) return;
      applyElapsedSeconds(1, Date.now());
    },

    syncElapsed: (nowMs = Date.now()) => {
      const state = get();
      if (!state.activeRoutine || !state.isRunning || state.itemFinished) return;
      if (!Number.isFinite(nowMs)) return;
      const last = state.lastTickAtMs ?? nowMs;
      const deltaSec = Math.floor((nowMs - last) / 1000);
      if (deltaSec < 1) return;
      const applied = Math.min(deltaSec, state.remainingSeconds);
      applyElapsedSeconds(applied, last + applied * 1000);
    },

    extendOneMinute: () => {
      const state = get();
      if (!state.activeRoutine) return;
      set({
        remainingSeconds: state.remainingSeconds + 60,
        itemFinished: false,
        isRunning: true,
        lastTickAtMs: Date.now(),
      });
    },

    goToItem: (index) => {
      const { activeRoutine } = get();
      if (!activeRoutine || index < 0 || index >= activeRoutine.items.length) return;
      set({
        currentIndex: index,
        remainingSeconds: activeRoutine.items[index].durationSeconds,
        itemFinished: false,
        isRunning: true,
        lastTickAtMs: Date.now(),
      });
    },

    goToNextItem: async () => {
      const state = get();
      if (!state.activeRoutine) return;
      const nextIndex = state.currentIndex + 1;
      if (nextIndex < state.activeRoutine.items.length) {
        set({
          currentIndex: nextIndex,
          remainingSeconds: state.activeRoutine.items[nextIndex].durationSeconds,
          itemFinished: false,
          isRunning: true,
          lastTickAtMs: Date.now(),
        });
        return;
      }

      // Capture & clear activeRoutine synchronously BEFORE awaiting persistence so double-clicks
      // or concurrent finishEarly calls cannot write duplicate routine PracticeLogs.
      const finishedRoutine = state.activeRoutine;
      const elapsed = state.totalElapsedSeconds;
      const savedToLog = elapsed >= 30;
      const summary: RoutineSessionSummary = {
        routineName: finishedRoutine.name,
        totalElapsedSeconds: elapsed,
        completedItems: finishedRoutine.items.length,
        totalItems: finishedRoutine.items.length,
        savedToLog,
      };
      set({
        activeRoutine: null,
        currentIndex: 0,
        remainingSeconds: 0,
        isRunning: false,
        itemFinished: false,
        totalElapsedSeconds: 0,
        lastTickAtMs: null,
        lastSummary: summary,
      });
      if (savedToLog) {
        await useAppStore.getState().addPracticeLog({
          durationSeconds: elapsed,
          type: 'routine',
          title: finishedRoutine.name,
          referenceId: finishedRoutine.id,
        });
      }
    },

    finishEarly: async () => {
      const state = get();
      if (!state.activeRoutine) return null;
      const finishedRoutine = state.activeRoutine;
      const elapsed = state.totalElapsedSeconds;
      const savedToLog = elapsed >= 30;
      const summary: RoutineSessionSummary = {
        routineName: finishedRoutine.name,
        totalElapsedSeconds: elapsed,
        completedItems: state.currentIndex + (state.itemFinished ? 1 : 0),
        totalItems: finishedRoutine.items.length,
        savedToLog,
      };
      set({
        activeRoutine: null,
        currentIndex: 0,
        remainingSeconds: 0,
        isRunning: false,
        itemFinished: false,
        totalElapsedSeconds: 0,
        lastTickAtMs: null,
        lastSummary: summary,
      });
      if (savedToLog) {
        await useAppStore.getState().addPracticeLog({
          durationSeconds: elapsed,
          type: 'routine',
          title: `${finishedRoutine.name} (dừng sớm)`,
          referenceId: finishedRoutine.id,
        });
      }
      return summary;
    },

    clearSummary: () => set({ lastSummary: null }),

    resetSession: () =>
      set({
        activeRoutine: null,
        currentIndex: 0,
        remainingSeconds: 0,
        isRunning: false,
        itemFinished: false,
        totalElapsedSeconds: 0,
        lastTickAtMs: null,
        lastSummary: null,
      }),
  };
});

registerOnAppDataReset(() => {
  useRoutineSessionStore.getState().resetSession();
});

export function getActiveRoutineItem(state: RoutineSessionState): RoutineItem | null {
  if (!state.activeRoutine) return null;
  return state.activeRoutine.items[state.currentIndex] ?? null;
}
