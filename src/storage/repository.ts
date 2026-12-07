import { DEFAULT_ROUTINES } from '../data/curriculum';
import type {
  OmcRecord,
  PracticeLog,
  PracticeRoutine,
  SongMicScoreRecord,
  SongPlayEvent,
  SongPlayItemKind,
  StringboundBackupV1,
  UserProfile,
} from '../domain/types';

export function createDefaultProfile(): UserProfile {
  return {
    id: 'default',
    onboardingCompleted: false,
    knownChordIds: ['A', 'D'],
    completedLessonIds: [],
    completedModuleIds: [],
    songMastery: {},
    dailyGoalMinutes: 15,
    theme: 'light',
    leftHanded: false,
    audioMixer: { guitar: 0.85, drums: 0.7, click: 0.3 },
    micBetaEnabled: false,
    micLatencyMs: 40,
    micSensitivity: 'medium',
    activeRoutineId: DEFAULT_ROUTINES[0].id,
    showLyrics: true,
    customSongLyrics: {},
    customYouTubeTracks: {},
  };
}

export interface AccumulateSongPracticeTimeParams {
  dateISO: string;
  itemId: string;
  itemKind: SongPlayItemKind;
  title: string;
  deltaSeconds: number;
  includedInRoutine: boolean;
  nowMs?: number;
}

export interface StorageRepository {
  init(): Promise<void>;
  getProfile(): Promise<UserProfile>;
  saveProfile(profile: UserProfile): Promise<void>;

  listRoutines(): Promise<PracticeRoutine[]>;
  saveRoutine(routine: PracticeRoutine): Promise<void>;
  deleteRoutine(id: string): Promise<void>;

  listOmcRecords(): Promise<OmcRecord[]>;
  addOmcRecord(record: OmcRecord): Promise<void>;

  listPracticeLogs(): Promise<PracticeLog[]>;
  addPracticeLog(log: PracticeLog): Promise<void>;
  accumulateSongPracticeTime(params: AccumulateSongPracticeTimeParams): Promise<PracticeLog>;
  updatePracticeLogNote(id: string, notes: string): Promise<void>;
  deletePracticeLog(id: string): Promise<void>;

  listSongScoreRecords(): Promise<SongMicScoreRecord[]>;
  saveSongScoreRecord(record: SongMicScoreRecord): Promise<void>;
  deleteSongScoreRecord(id: string): Promise<void>;

  listSongPlayEvents(): Promise<SongPlayEvent[]>;
  addSongPlayEvent(event: SongPlayEvent): Promise<void>;
  deleteSongPlayEvent(id: string): Promise<void>;

  exportBackup(): Promise<StringboundBackupV1>;
  importBackup(backup: StringboundBackupV1): Promise<void>;
  resetAll(): Promise<void>;
}
