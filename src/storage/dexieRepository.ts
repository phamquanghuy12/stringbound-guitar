import Dexie, { type EntityTable } from 'dexie';
import { DEFAULT_ROUTINES } from '../data/curriculum';
import type {
  OmcRecord,
  PracticeLog,
  PracticeRoutine,
  SongMicScoreRecord,
  SongPlayEvent,
  StringboundBackupV1,
  UserProfile,
} from '../domain/types';
import {
  type AccumulateSongPracticeTimeParams,
  createDefaultProfile,
  type StorageRepository,
} from './repository';

export function makeDailySongLogId(
  dateISO: string,
  itemId: string,
  includedInRoutine: boolean,
): string {
  return `${includedInRoutine ? 'daily-song-routine' : 'daily-song'}:${dateISO}:${itemId}`;
}

function mergeProfileWithDefaults(found?: Partial<UserProfile>): UserProfile {
  const def = createDefaultProfile();
  if (!found) return def;
  return {
    ...def,
    ...found,
    id: 'default',
    audioMixer: { ...def.audioMixer, ...(found.audioMixer ?? {}) },
    showLyrics: typeof found.showLyrics === 'boolean' ? found.showLyrics : def.showLyrics,
    customSongLyrics: found.customSongLyrics ?? def.customSongLyrics,
    customYouTubeTracks: found.customYouTubeTracks ?? def.customYouTubeTracks,
  };
}

function sortRoutines(all: PracticeRoutine[]): PracticeRoutine[] {
  const defaultOrder = new Map(DEFAULT_ROUTINES.map((r, idx) => [r.id, idx]));
  return [...all].sort((a, b) => {
    if (a.isDefault !== b.isDefault) return a.isDefault ? -1 : 1;
    if (a.isDefault && b.isDefault) {
      return (defaultOrder.get(a.id) ?? 999) - (defaultOrder.get(b.id) ?? 999);
    }
    return b.updatedAt - a.updatedAt;
  });
}

class StringboundDatabase extends Dexie {
  profile!: EntityTable<UserProfile, 'id'>;
  routines!: EntityTable<PracticeRoutine, 'id'>;
  omcRecords!: EntityTable<OmcRecord, 'id'>;
  practiceLogs!: EntityTable<PracticeLog, 'id'>;
  songScoreRecords!: EntityTable<SongMicScoreRecord, 'id'>;
  songPlayEvents!: EntityTable<SongPlayEvent, 'id'>;

  constructor(dbName = 'StringboundDB') {
    super(dbName);
    this.version(1).stores({
      profile: 'id',
      routines: 'id, moduleId, updatedAt',
      omcRecords: 'id, pairKey, durationSeconds, createdAt',
      practiceLogs: 'id, dateISO, type, createdAt',
    });
    this.version(2).stores({
      profile: 'id',
      routines: 'id, moduleId, updatedAt',
      omcRecords: 'id, pairKey, durationSeconds, createdAt',
      practiceLogs: 'id, dateISO, type, createdAt',
      songScoreRecords: 'id, songId, dateISO, createdAt',
    });
    this.version(3).stores({
      profile: 'id',
      routines: 'id, moduleId, updatedAt',
      omcRecords: 'id, pairKey, durationSeconds, createdAt',
      practiceLogs: 'id, dateISO, type, createdAt',
      songScoreRecords: 'id, songId, dateISO, createdAt',
      songPlayEvents: 'id, itemId, itemKind, dateISO, createdAt',
    });
  }
}

export class DexieStorageRepository implements StorageRepository {
  private readonly db: StringboundDatabase;

  constructor(dbName = 'StringboundDB') {
    this.db = new StringboundDatabase(dbName);
  }

  async init(): Promise<void> {
    await this.db.open();
    await this.db.transaction('rw', [this.db.profile, this.db.routines], async () => {
      const existingProfile = await this.db.profile.get('default');
      if (!existingProfile) {
        await this.db.profile.put(createDefaultProfile());
      }
      // Sync built-in default routines (adds new Grade 1 M0..M7 routines & refreshes default templates
      // while leaving any user-created custom routines completely untouched)
      const existing = await this.db.routines.toArray();
      const existingById = new Map(existing.map((r) => [r.id, r]));
      const toUpsert: PracticeRoutine[] = [];
      for (const def of DEFAULT_ROUTINES) {
        const current = existingById.get(def.id);
        if (!current || (current.isDefault && current.updatedAt < def.updatedAt)) {
          toUpsert.push(structuredClone(def));
        }
      }
      if (toUpsert.length > 0) {
        await this.db.routines.bulkPut(toUpsert);
      }
    });
  }

  async getProfile(): Promise<UserProfile> {
    const found = await this.db.profile.get('default');
    if (found) {
      return mergeProfileWithDefaults(found);
    }
    const def = createDefaultProfile();
    await this.db.profile.put(def);
    return def;
  }

  async saveProfile(profile: UserProfile): Promise<void> {
    await this.db.profile.put(profile);
  }

  async listRoutines(): Promise<PracticeRoutine[]> {
    const all = await this.db.routines.toArray();
    if (all.length === 0) {
      const seeded = structuredClone(DEFAULT_ROUTINES);
      await this.db.routines.bulkPut(seeded);
      return seeded;
    }
    return sortRoutines(all);
  }

  async saveRoutine(routine: PracticeRoutine): Promise<void> {
    await this.db.routines.put(routine);
  }

  async deleteRoutine(id: string): Promise<void> {
    await this.db.routines.delete(id);
  }

  async listOmcRecords(): Promise<OmcRecord[]> {
    return this.db.omcRecords.orderBy('createdAt').reverse().toArray();
  }

  async addOmcRecord(record: OmcRecord): Promise<void> {
    await this.db.omcRecords.put(record);
  }

  async listPracticeLogs(): Promise<PracticeLog[]> {
    return this.db.practiceLogs.orderBy('createdAt').reverse().toArray();
  }

  async addPracticeLog(log: PracticeLog): Promise<void> {
    await this.db.practiceLogs.put(log);
  }

  async accumulateSongPracticeTime(params: AccumulateSongPracticeTimeParams): Promise<PracticeLog> {
    if (!Number.isFinite(params.deltaSeconds)) {
      throw new RangeError('deltaSeconds must be a finite positive number');
    }
    const cleanDelta = Math.round(params.deltaSeconds);
    if (cleanDelta < 1) {
      throw new RangeError('deltaSeconds must be >= 1');
    }
    const now = params.nowMs !== undefined && Number.isFinite(params.nowMs) ? params.nowMs : Date.now();
    const id = makeDailySongLogId(params.dateISO, params.itemId, params.includedInRoutine);

    return this.db.transaction('rw', this.db.practiceLogs, async () => {
      const existing = await this.db.practiceLogs.get(id);
      const existingDuration =
        existing && Number.isFinite(existing.durationSeconds) && existing.durationSeconds > 0
          ? existing.durationSeconds
          : 0;
      const nextLog: PracticeLog = existing
        ? {
            ...existing,
            title: params.title,
            durationSeconds: Math.min(86400, existingDuration + cleanDelta),
            updatedAt: now,
            ...(params.includedInRoutine ? { includedInRoutine: true } : {}),
          }
        : {
            id,
            dateISO: params.dateISO,
            durationSeconds: Math.min(86400, cleanDelta),
            type: 'song',
            title: params.title,
            referenceId: params.itemId,
            createdAt: now,
            updatedAt: now,
            ...(params.includedInRoutine ? { includedInRoutine: true } : {}),
          };
      await this.db.practiceLogs.put(nextLog);
      return nextLog;
    });
  }

  async updatePracticeLogNote(id: string, notes: string): Promise<void> {
    await this.db.practiceLogs.update(id, { notes });
  }

  async deletePracticeLog(id: string): Promise<void> {
    await this.db.practiceLogs.delete(id);
  }

  async listSongScoreRecords(): Promise<SongMicScoreRecord[]> {
    return this.db.songScoreRecords.orderBy('createdAt').reverse().toArray();
  }

  async saveSongScoreRecord(record: SongMicScoreRecord): Promise<void> {
    await this.db.songScoreRecords.put(record);
  }

  async deleteSongScoreRecord(id: string): Promise<void> {
    await this.db.songScoreRecords.delete(id);
  }

  async listSongPlayEvents(): Promise<SongPlayEvent[]> {
    return this.db.songPlayEvents.orderBy('createdAt').reverse().toArray();
  }

  async addSongPlayEvent(event: SongPlayEvent): Promise<void> {
    await this.db.songPlayEvents.put(event);
  }

  async deleteSongPlayEvent(id: string): Promise<void> {
    await this.db.songPlayEvents.delete(id);
  }

  async exportBackup(): Promise<StringboundBackupV1> {
    return this.db.transaction(
      'r',
      [
        this.db.profile,
        this.db.routines,
        this.db.omcRecords,
        this.db.practiceLogs,
        this.db.songScoreRecords,
        this.db.songPlayEvents,
      ],
      async () => {
        const [rawProfile, rawRoutines, omcRecords, practiceLogs, songScoreRecords, songPlayEvents] =
          await Promise.all([
            this.db.profile.get('default'),
            this.db.routines.toArray(),
            this.db.omcRecords.orderBy('createdAt').reverse().toArray(),
            this.db.practiceLogs.orderBy('createdAt').reverse().toArray(),
            this.db.songScoreRecords.orderBy('createdAt').reverse().toArray(),
            this.db.songPlayEvents.orderBy('createdAt').reverse().toArray(),
          ]);

        return {
          schemaVersion: 1,
          exportedAt: new Date().toISOString(),
          profile: mergeProfileWithDefaults(rawProfile),
          routines: rawRoutines.length > 0 ? sortRoutines(rawRoutines) : structuredClone(DEFAULT_ROUTINES),
          omcRecords,
          practiceLogs,
          songScoreRecords,
          songPlayEvents,
        };
      },
    );
  }

  async importBackup(backup: StringboundBackupV1): Promise<void> {
    await this.db.transaction(
      'rw',
      [
        this.db.profile,
        this.db.routines,
        this.db.omcRecords,
        this.db.practiceLogs,
        this.db.songScoreRecords,
        this.db.songPlayEvents,
      ],
      async () => {
        await this.db.profile.clear();
        await this.db.routines.clear();
        await this.db.omcRecords.clear();
        await this.db.practiceLogs.clear();
        await this.db.songScoreRecords.clear();
        await this.db.songPlayEvents.clear();

        await this.db.profile.put(backup.profile);
        const routinesToPut = backup.routines.length > 0 ? backup.routines : structuredClone(DEFAULT_ROUTINES);
        await this.db.routines.bulkPut(routinesToPut);
        if (backup.omcRecords.length > 0) {
          await this.db.omcRecords.bulkPut(backup.omcRecords);
        }
        if (backup.practiceLogs.length > 0) {
          await this.db.practiceLogs.bulkPut(backup.practiceLogs);
        }
        if (backup.songScoreRecords && backup.songScoreRecords.length > 0) {
          await this.db.songScoreRecords.bulkPut(backup.songScoreRecords);
        }
        if (backup.songPlayEvents && backup.songPlayEvents.length > 0) {
          await this.db.songPlayEvents.bulkPut(backup.songPlayEvents);
        }
      },
    );
  }

  async resetAll(): Promise<void> {
    await this.db.transaction(
      'rw',
      [
        this.db.profile,
        this.db.routines,
        this.db.omcRecords,
        this.db.practiceLogs,
        this.db.songScoreRecords,
        this.db.songPlayEvents,
      ],
      async () => {
        await this.db.profile.clear();
        await this.db.routines.clear();
        await this.db.omcRecords.clear();
        await this.db.practiceLogs.clear();
        await this.db.songScoreRecords.clear();
        await this.db.songPlayEvents.clear();
        await this.db.profile.put(createDefaultProfile());
        await this.db.routines.bulkPut(structuredClone(DEFAULT_ROUTINES));
      },
    );
  }

  async closeAndDelete(): Promise<void> {
    this.db.close();
    await this.db.delete();
  }
}

export const storageRepository: StorageRepository = new DexieStorageRepository();
