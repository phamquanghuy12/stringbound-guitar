import { MAX_LYRIC_LINE_LENGTH } from './lyrics';
import { canonicalOmcPairKey } from './musicTheory';
import type {
  ChordPerformanceStat,
  ChordTransitionStat,
  CustomYouTubeTrack,
  MicSensitivity,
  OmcRecord,
  PracticeLog,
  PracticeRoutine,
  RoutineItem,
  RoutineItemConfig,
  RoutineItemKind,
  SongMicScoreRecord,
  SongPlayEvent,
  StringboundBackupV1,
  UserProfile,
} from './types';
import { isValidYouTubeVideoId } from './youtubeTrack';

export type BackupParseResult =
  | { ok: true; data: StringboundBackupV1 }
  | { ok: false; errorVi: string };

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const MAX_BACKUP_TEXT_LENGTH = 5 * 1024 * 1024;
const MAX_ID_LEN = 128;
const MAX_TITLE_LEN = 200;
const MAX_NOTES_LEN = 2000;
const MAX_EXPORTED_AT_LEN = 64;
const MAX_PROFILE_LIST_LEN = 500;
const MAX_PROFILE_MAP_KEYS = 500;
const MAX_ROUTINES = 200;
const MAX_ROUTINE_ITEMS = 50;
const MAX_OMC_RECORDS = 10_000;
const MAX_PRACTICE_LOGS = 20_000;
const MAX_SONG_SCORE_RECORDS = 10_000;
const MAX_SONG_PLAY_EVENTS = 50_000;

const VALID_ROUTINE_KINDS = new Set<RoutineItemKind>([
  'chord-perfect',
  'omc',
  'strumming',
  'song',
  'riff',
  'free',
]);
const VALID_LOG_TYPES = new Set(['routine', 'omc', 'song', 'lesson', 'free']);

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isFiniteNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function isBoundedString(v: unknown, maxLen: number, allowEmpty = false): v is string {
  return typeof v === 'string' && v.length <= maxLen && (allowEmpty || v.length > 0);
}

function isStringArray(v: unknown, maxItems = Infinity, maxItemLen = Infinity): v is string[] {
  return (
    Array.isArray(v) &&
    v.length <= maxItems &&
    v.every((item) => typeof item === 'string' && item.length <= maxItemLen)
  );
}

function sanitizeIdList(v: unknown): string[] | null {
  if (!isStringArray(v, MAX_PROFILE_LIST_LEN, MAX_ID_LEN)) return null;
  const deduped: string[] = [];
  const seen = new Set<string>();
  for (const item of v) {
    if (item.length === 0 || FORBIDDEN_KEYS.has(item)) return null;
    if (!seen.has(item)) {
      seen.add(item);
      deduped.push(item);
    }
  }
  return deduped;
}

function sanitizeProfile(raw: unknown): UserProfile | null {
  if (!isRecord(raw)) return null;
  if (raw.id !== 'default') return null;
  if (typeof raw.onboardingCompleted !== 'boolean') return null;
  const knownChordIds = sanitizeIdList(raw.knownChordIds);
  if (!knownChordIds) return null;
  const completedLessonIds = sanitizeIdList(raw.completedLessonIds);
  if (!completedLessonIds) return null;
  const completedModuleIds = sanitizeIdList(raw.completedModuleIds);
  if (!completedModuleIds) return null;
  if (!isRecord(raw.songMastery)) return null;

  const masteryEntries = Object.entries(raw.songMastery);
  if (masteryEntries.length > MAX_PROFILE_MAP_KEYS) return null;
  const cleanMastery: Record<string, 1 | 2 | 3> = {};
  for (const [k, val] of masteryEntries) {
    if (FORBIDDEN_KEYS.has(k)) continue;
    if (!isBoundedString(k, MAX_ID_LEN)) return null;
    if (val !== 1 && val !== 2 && val !== 3) return null;
    cleanMastery[k] = val;
  }

  if (!isFiniteNumber(raw.dailyGoalMinutes) || raw.dailyGoalMinutes < 1 || raw.dailyGoalMinutes > 240) {
    return null;
  }
  if (raw.theme !== 'light' && raw.theme !== 'dark') return null;
  if (typeof raw.leftHanded !== 'boolean') return null;
  if (!isRecord(raw.audioMixer)) return null;

  const { guitar, drums, click } = raw.audioMixer;
  if (
    !isFiniteNumber(guitar) ||
    !isFiniteNumber(drums) ||
    !isFiniteNumber(click) ||
    guitar < 0 ||
    guitar > 1 ||
    drums < 0 ||
    drums > 1 ||
    click < 0 ||
    click > 1
  ) {
    return null;
  }
  if (typeof raw.micBetaEnabled !== 'boolean') return null;
  if (!isBoundedString(raw.activeRoutineId, MAX_ID_LEN, true)) return null;

  let showLyrics = true;
  if (raw.showLyrics !== undefined) {
    if (typeof raw.showLyrics !== 'boolean') return null;
    showLyrics = raw.showLyrics;
  }

  let micLatencyMs = 40;
  if (raw.micLatencyMs !== undefined) {
    if (!isFiniteNumber(raw.micLatencyMs) || raw.micLatencyMs < -150 || raw.micLatencyMs > 300) {
      return null;
    }
    micLatencyMs = Math.round(raw.micLatencyMs);
  }

  let micSensitivity: MicSensitivity = 'medium';
  if (raw.micSensitivity !== undefined) {
    if (raw.micSensitivity !== 'low' && raw.micSensitivity !== 'medium' && raw.micSensitivity !== 'high') {
      return null;
    }
    micSensitivity = raw.micSensitivity;
  }

  const cleanCustomLyrics: Record<string, string[]> = {};
  if (raw.customSongLyrics !== undefined) {
    if (!isRecord(raw.customSongLyrics)) return null;
    const lyricsEntries = Object.entries(raw.customSongLyrics);
    if (lyricsEntries.length > MAX_PROFILE_MAP_KEYS) return null;
    for (const [songId, lines] of lyricsEntries) {
      if (FORBIDDEN_KEYS.has(songId)) continue;
      if (!isBoundedString(songId, MAX_ID_LEN)) return null;
      if (!isStringArray(lines, 1000, MAX_LYRIC_LINE_LENGTH)) return null;
      cleanCustomLyrics[songId] = [...lines];
    }
  }

  const cleanCustomYouTubeTracks: Record<string, CustomYouTubeTrack> = {};
  if (raw.customYouTubeTracks !== undefined) {
    if (!isRecord(raw.customYouTubeTracks)) return null;
    const ytEntries = Object.entries(raw.customYouTubeTracks);
    if (ytEntries.length > MAX_PROFILE_MAP_KEYS) return null;
    for (const [songId, item] of ytEntries) {
      if (FORBIDDEN_KEYS.has(songId)) continue;
      if (!isBoundedString(songId, MAX_ID_LEN)) return null;
      if (!isRecord(item)) return null;
      if (typeof item.videoId !== 'string' || !isValidYouTubeVideoId(item.videoId)) return null;
      if (!isFiniteNumber(item.offsetSeconds) || item.offsetSeconds < 0 || item.offsetSeconds > 600) {
        return null;
      }
      if (!isFiniteNumber(item.syncBpm) || item.syncBpm < 40 || item.syncBpm > 240) {
        return null;
      }
      if (typeof item.wrapProgression !== 'boolean') return null;
      cleanCustomYouTubeTracks[songId] = {
        videoId: item.videoId,
        offsetSeconds: Math.round(item.offsetSeconds * 100) / 100,
        syncBpm: Math.round(item.syncBpm),
        wrapProgression: item.wrapProgression,
      };
    }
  }

  return {
    id: 'default',
    onboardingCompleted: raw.onboardingCompleted,
    knownChordIds,
    completedLessonIds,
    completedModuleIds,
    songMastery: cleanMastery,
    dailyGoalMinutes: Math.round(raw.dailyGoalMinutes),
    theme: raw.theme,
    leftHanded: raw.leftHanded,
    audioMixer: { guitar, drums, click },
    micBetaEnabled: raw.micBetaEnabled,
    micLatencyMs,
    micSensitivity,
    activeRoutineId: raw.activeRoutineId,
    showLyrics,
    customSongLyrics: cleanCustomLyrics,
    customYouTubeTracks: cleanCustomYouTubeTracks,
  };
}

function sanitizeRoutineConfig(raw: unknown): RoutineItemConfig | null {
  if (!isRecord(raw)) return null;
  const clean: RoutineItemConfig = {};

  if (raw.chordIds !== undefined) {
    if (!isStringArray(raw.chordIds, 12, MAX_ID_LEN)) return null;
    clean.chordIds = [...raw.chordIds];
  }
  if (raw.songId !== undefined) {
    if (!isBoundedString(raw.songId, MAX_ID_LEN)) return null;
    clean.songId = raw.songId;
  }
  if (raw.riffId !== undefined) {
    if (!isBoundedString(raw.riffId, MAX_ID_LEN)) return null;
    clean.riffId = raw.riffId;
  }
  if (raw.strummingPatternId !== undefined) {
    if (!isBoundedString(raw.strummingPatternId, MAX_ID_LEN)) return null;
    clean.strummingPatternId = raw.strummingPatternId;
  }
  if (raw.bpm !== undefined) {
    if (!isFiniteNumber(raw.bpm) || raw.bpm < 40 || raw.bpm > 220) return null;
    clean.bpm = Math.round(raw.bpm);
  }

  return clean;
}

function sanitizeRoutine(raw: unknown): PracticeRoutine | null {
  if (!isRecord(raw)) return null;
  if (!isBoundedString(raw.id, MAX_ID_LEN) || !isBoundedString(raw.name, MAX_TITLE_LEN)) return null;
  if (typeof raw.isDefault !== 'boolean' || !isFiniteNumber(raw.updatedAt) || raw.updatedAt < 0) return null;
  if (raw.moduleId !== undefined && !isBoundedString(raw.moduleId, MAX_ID_LEN)) return null;
  if (!Array.isArray(raw.items) || raw.items.length < 1 || raw.items.length > MAX_ROUTINE_ITEMS) return null;

  const cleanItems: RoutineItem[] = [];
  for (const item of raw.items) {
    if (!isRecord(item)) return null;
    if (!isBoundedString(item.id, MAX_ID_LEN) || !isBoundedString(item.title, MAX_TITLE_LEN)) return null;
    if (typeof item.kind !== 'string' || !VALID_ROUTINE_KINDS.has(item.kind as RoutineItemKind)) return null;
    if (!isFiniteNumber(item.durationSeconds) || item.durationSeconds <= 0 || item.durationSeconds > 7200) {
      return null;
    }
    const cleanConfig = sanitizeRoutineConfig(item.config);
    if (!cleanConfig) return null;
    cleanItems.push({
      id: item.id,
      title: item.title,
      kind: item.kind as RoutineItemKind,
      durationSeconds: Math.round(item.durationSeconds),
      config: cleanConfig,
    });
  }

  return {
    id: raw.id,
    name: raw.name,
    isDefault: raw.isDefault,
    moduleId: raw.moduleId,
    updatedAt: raw.updatedAt,
    items: cleanItems,
  };
}

function sanitizeOmcRecord(raw: unknown): OmcRecord | null {
  if (!isRecord(raw)) return null;
  if (
    !isBoundedString(raw.id, MAX_ID_LEN) ||
    !isBoundedString(raw.pairKey, MAX_ID_LEN) ||
    !isBoundedString(raw.chordA, MAX_ID_LEN) ||
    !isBoundedString(raw.chordB, MAX_ID_LEN) ||
    FORBIDDEN_KEYS.has(raw.pairKey) ||
    FORBIDDEN_KEYS.has(raw.chordA) ||
    FORBIDDEN_KEYS.has(raw.chordB) ||
    !isFiniteNumber(raw.count) ||
    raw.count < 0 ||
    raw.count > 500 ||
    (raw.durationSeconds !== 30 && raw.durationSeconds !== 60) ||
    (raw.mode !== 'manual' && raw.mode !== 'mic') ||
    !isFiniteNumber(raw.createdAt) ||
    raw.createdAt < 0 ||
    raw.pairKey !== canonicalOmcPairKey(raw.chordA, raw.chordB)
  ) {
    return null;
  }
  return {
    id: raw.id,
    pairKey: raw.pairKey,
    chordA: raw.chordA,
    chordB: raw.chordB,
    count: Math.round(raw.count),
    durationSeconds: raw.durationSeconds,
    mode: raw.mode,
    createdAt: raw.createdAt,
  };
}

function isValidCalendarDateISO(v: unknown): v is string {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const [y, m, d] = v.split('-').map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

function sanitizePracticeLog(raw: unknown): PracticeLog | null {
  if (!isRecord(raw)) return null;
  if (
    !isBoundedString(raw.id, MAX_ID_LEN) ||
    !isValidCalendarDateISO(raw.dateISO) ||
    !isFiniteNumber(raw.durationSeconds) ||
    raw.durationSeconds < 0 ||
    raw.durationSeconds > 86400 ||
    typeof raw.type !== 'string' ||
    !VALID_LOG_TYPES.has(raw.type) ||
    !isBoundedString(raw.title, MAX_TITLE_LEN, true) ||
    !isFiniteNumber(raw.createdAt) ||
    raw.createdAt < 0
  ) {
    return null;
  }
  if (
    raw.referenceId !== undefined &&
    (!isBoundedString(raw.referenceId, MAX_ID_LEN) || FORBIDDEN_KEYS.has(raw.referenceId))
  ) {
    return null;
  }
  if (raw.notes !== undefined && !isBoundedString(raw.notes, MAX_NOTES_LEN, true)) return null;
  if (raw.updatedAt !== undefined && (!isFiniteNumber(raw.updatedAt) || raw.updatedAt < 0)) return null;
  if (raw.includedInRoutine !== undefined && typeof raw.includedInRoutine !== 'boolean') return null;

  return {
    id: raw.id,
    dateISO: raw.dateISO,
    durationSeconds: Math.round(raw.durationSeconds),
    type: raw.type as PracticeLog['type'],
    title: raw.title,
    referenceId: raw.referenceId,
    notes: raw.notes,
    createdAt: raw.createdAt,
    ...(raw.updatedAt !== undefined ? { updatedAt: raw.updatedAt } : {}),
    ...(raw.includedInRoutine !== undefined ? { includedInRoutine: raw.includedInRoutine } : {}),
  };
}

function sanitizeSongPlayEvent(raw: unknown): SongPlayEvent | null {
  if (!isRecord(raw)) return null;
  if (
    !isBoundedString(raw.id, MAX_ID_LEN) ||
    !isBoundedString(raw.itemId, MAX_ID_LEN) ||
    FORBIDDEN_KEYS.has(raw.itemId) ||
    (raw.itemKind !== 'song' && raw.itemKind !== 'riff') ||
    !isValidCalendarDateISO(raw.dateISO) ||
    !isFiniteNumber(raw.createdAt) ||
    raw.createdAt < 0
  ) {
    return null;
  }
  return {
    id: raw.id,
    itemId: raw.itemId,
    itemKind: raw.itemKind,
    dateISO: raw.dateISO,
    createdAt: raw.createdAt,
  };
}

function isNonNegCount(v: unknown, max = 10000): v is number {
  return isFiniteNumber(v) && v >= 0 && v <= max;
}

function isValidChordId(v: unknown): v is string {
  return typeof v === 'string' && v.length > 0 && !FORBIDDEN_KEYS.has(v);
}

function extractGradeCounts(raw: Record<string, unknown>) {
  if (
    !isNonNegCount(raw.perfect) ||
    !isNonNegCount(raw.good) ||
    !isNonNegCount(raw.wrong) ||
    !isNonNegCount(raw.miss)
  ) {
    return null;
  }
  return {
    perfect: Math.round(raw.perfect),
    good: Math.round(raw.good),
    wrong: Math.round(raw.wrong),
    miss: Math.round(raw.miss),
  };
}

function sanitizeChordStat(raw: unknown): ChordPerformanceStat | null {
  if (!isRecord(raw) || !isValidChordId(raw.chordId)) return null;
  const counts = extractGradeCounts(raw);
  return counts ? { chordId: raw.chordId, ...counts } : null;
}

function sanitizeTransitionStat(raw: unknown): ChordTransitionStat | null {
  if (!isRecord(raw) || !isValidChordId(raw.fromChordId) || !isValidChordId(raw.toChordId)) {
    return null;
  }
  const counts = extractGradeCounts(raw);
  return counts ? { fromChordId: raw.fromChordId, toChordId: raw.toChordId, ...counts } : null;
}

function sanitizeSongScoreRecord(raw: unknown): SongMicScoreRecord | null {
  if (!isRecord(raw)) return null;
  if (
    !isBoundedString(raw.id, MAX_ID_LEN) ||
    !isBoundedString(raw.songId, MAX_ID_LEN) ||
    FORBIDDEN_KEYS.has(raw.songId) ||
    !isValidCalendarDateISO(raw.dateISO) ||
    !isFiniteNumber(raw.createdAt) ||
    raw.createdAt < 0 ||
    !isFiniteNumber(raw.tempoPercent) ||
    raw.tempoPercent < 50 ||
    raw.tempoPercent > 125 ||
    !isFiniteNumber(raw.effectiveBpm) ||
    raw.effectiveBpm < 20 ||
    raw.effectiveBpm > 300 ||
    !isFiniteNumber(raw.capo) ||
    raw.capo < 0 ||
    raw.capo > 12 ||
    typeof raw.isLoopRun !== 'boolean' ||
    !isNonNegCount(raw.score, 1000000) ||
    !isFiniteNumber(raw.accuracyPct) ||
    raw.accuracyPct < 0 ||
    raw.accuracyPct > 100 ||
    !isNonNegCount(raw.bestStreak) ||
    !isNonNegCount(raw.perfectCount) ||
    !isNonNegCount(raw.goodCount) ||
    !isNonNegCount(raw.wrongCount) ||
    !isNonNegCount(raw.missCount) ||
    !isNonNegCount(raw.totalFinalized)
  ) {
    return null;
  }

  let loopRange: SongMicScoreRecord['loopRange'];
  if (raw.loopRange !== undefined) {
    if (!isRecord(raw.loopRange)) return null;
    if (
      !isFiniteNumber(raw.loopRange.startBar) ||
      !isFiniteNumber(raw.loopRange.endBar) ||
      raw.loopRange.startBar < 0 ||
      raw.loopRange.endBar < raw.loopRange.startBar ||
      raw.loopRange.endBar > 1000
    ) {
      return null;
    }
    loopRange = {
      startBar: Math.round(raw.loopRange.startBar),
      endBar: Math.round(raw.loopRange.endBar),
    };
  }

  if (!Array.isArray(raw.chordStats) || raw.chordStats.length > 40) return null;
  const chordStats: ChordPerformanceStat[] = [];
  for (const item of raw.chordStats) {
    const clean = sanitizeChordStat(item);
    if (!clean) return null;
    chordStats.push(clean);
  }

  if (!Array.isArray(raw.transitionStats) || raw.transitionStats.length > 80) return null;
  const transitionStats: ChordTransitionStat[] = [];
  for (const item of raw.transitionStats) {
    const clean = sanitizeTransitionStat(item);
    if (!clean) return null;
    transitionStats.push(clean);
  }

  return {
    id: raw.id,
    songId: raw.songId,
    dateISO: raw.dateISO,
    createdAt: raw.createdAt,
    tempoPercent: Math.round(raw.tempoPercent),
    effectiveBpm: Math.round(raw.effectiveBpm),
    capo: Math.round(raw.capo),
    isLoopRun: raw.isLoopRun,
    loopRange,
    score: Math.round(raw.score),
    accuracyPct: Math.round(raw.accuracyPct),
    bestStreak: Math.round(raw.bestStreak),
    perfectCount: Math.round(raw.perfectCount),
    goodCount: Math.round(raw.goodCount),
    wrongCount: Math.round(raw.wrongCount),
    missCount: Math.round(raw.missCount),
    totalFinalized: Math.round(raw.totalFinalized),
    chordStats,
    transitionStats,
  };
}

export function parseBackupJson(rawText: string): BackupParseResult {
  if (typeof rawText !== 'string' || rawText.length > MAX_BACKUP_TEXT_LENGTH) {
    return {
      ok: false,
      errorVi: 'Tệp sao lưu vượt quá giới hạn dung lượng 5 MB cho phép.',
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      ok: false,
      errorVi: 'Tệp không phải định dạng JSON hợp lệ. Hãy chọn đúng tệp sao lưu .json đã xuất từ Stringbound.',
    };
  }

  if (!isRecord(parsed)) {
    return { ok: false, errorVi: 'Cấu trúc tệp sao lưu không hợp lệ.' };
  }

  if (parsed.schemaVersion !== 1) {
    return {
      ok: false,
      errorVi: `Phiên bản sao lưu không được hỗ trợ (schemaVersion: ${String(parsed.schemaVersion ?? 'trống')}). Stringbound hiện hỗ trợ phiên bản 1.`,
    };
  }

  if (!isBoundedString(parsed.exportedAt, MAX_EXPORTED_AT_LEN)) {
    return { ok: false, errorVi: 'Thiếu hoặc sai định dạng dấu thời gian xuất sao lưu (exportedAt).' };
  }

  const profile = sanitizeProfile(parsed.profile);
  if (!profile) {
    return { ok: false, errorVi: 'Dữ liệu hồ sơ người học (profile) trong tệp sao lưu bị thiếu hoặc sai định dạng.' };
  }

  if (!Array.isArray(parsed.routines) || parsed.routines.length > MAX_ROUTINES) {
    return { ok: false, errorVi: 'Danh sách lịch tập (routines) trong tệp sao lưu không hợp lệ.' };
  }
  const routines: PracticeRoutine[] = [];
  const routineIds = new Set<string>();
  for (const r of parsed.routines) {
    const clean = sanitizeRoutine(r);
    if (!clean || routineIds.has(clean.id)) {
      return { ok: false, errorVi: 'Danh sách lịch tập (routines) trong tệp sao lưu không hợp lệ.' };
    }
    routineIds.add(clean.id);
    routines.push(clean);
  }

  if (!Array.isArray(parsed.omcRecords) || parsed.omcRecords.length > MAX_OMC_RECORDS) {
    return { ok: false, errorVi: 'Dữ liệu kỷ lục One-Minute Changes (omcRecords) không hợp lệ.' };
  }
  const omcRecords: OmcRecord[] = [];
  const omcIds = new Set<string>();
  for (const rec of parsed.omcRecords) {
    const clean = sanitizeOmcRecord(rec);
    if (!clean || omcIds.has(clean.id)) {
      return { ok: false, errorVi: 'Dữ liệu kỷ lục One-Minute Changes (omcRecords) không hợp lệ.' };
    }
    omcIds.add(clean.id);
    omcRecords.push(clean);
  }

  if (!Array.isArray(parsed.practiceLogs) || parsed.practiceLogs.length > MAX_PRACTICE_LOGS) {
    return { ok: false, errorVi: 'Dữ liệu nhật ký luyện tập (practiceLogs) không hợp lệ.' };
  }
  const practiceLogs: PracticeLog[] = [];
  const logIds = new Set<string>();
  for (const log of parsed.practiceLogs) {
    const clean = sanitizePracticeLog(log);
    if (!clean || logIds.has(clean.id)) {
      return { ok: false, errorVi: 'Dữ liệu nhật ký luyện tập (practiceLogs) không hợp lệ.' };
    }
    logIds.add(clean.id);
    practiceLogs.push(clean);
  }

  const songScoreRecords: SongMicScoreRecord[] = [];
  if (parsed.songScoreRecords !== undefined) {
    if (!Array.isArray(parsed.songScoreRecords) || parsed.songScoreRecords.length > MAX_SONG_SCORE_RECORDS) {
      return { ok: false, errorVi: 'Dữ liệu điểm chấm Micro bài hát (songScoreRecords) không hợp lệ.' };
    }
    const scoreIds = new Set<string>();
    for (const rec of parsed.songScoreRecords) {
      const clean = sanitizeSongScoreRecord(rec);
      if (!clean || scoreIds.has(clean.id)) {
        return { ok: false, errorVi: 'Dữ liệu điểm chấm Micro bài hát (songScoreRecords) không hợp lệ.' };
      }
      scoreIds.add(clean.id);
      songScoreRecords.push(clean);
    }
  }

  const songPlayEvents: SongPlayEvent[] = [];
  if (parsed.songPlayEvents !== undefined) {
    if (!Array.isArray(parsed.songPlayEvents) || parsed.songPlayEvents.length > MAX_SONG_PLAY_EVENTS) {
      return { ok: false, errorVi: 'Dữ liệu số lần chơi bài hát (songPlayEvents) không hợp lệ.' };
    }
    const playIds = new Set<string>();
    for (const ev of parsed.songPlayEvents) {
      const clean = sanitizeSongPlayEvent(ev);
      if (!clean || playIds.has(clean.id)) {
        return { ok: false, errorVi: 'Dữ liệu số lần chơi bài hát (songPlayEvents) không hợp lệ.' };
      }
      playIds.add(clean.id);
      songPlayEvents.push(clean);
    }
  }

  if (profile.activeRoutineId && routines.length > 0 && !routineIds.has(profile.activeRoutineId)) {
    profile.activeRoutineId = routines[0].id;
  }

  return {
    ok: true,
    data: {
      schemaVersion: 1,
      exportedAt: parsed.exportedAt,
      profile,
      routines,
      omcRecords,
      practiceLogs,
      songScoreRecords,
      songPlayEvents,
    },
  };
}
