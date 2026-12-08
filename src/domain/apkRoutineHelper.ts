import {
  APK_EXERCISE_DEFS,
  type ApkBlock,
  type ApkExerciseDef,
  type ApkModule,
  type ApkRoutine,
  type ApkStep,
} from '../data/apkLearningPath';
import { CHORDS, getChordById } from '../data/chords';
import { getJustinReSongMeta } from '../data/justinReSongIndex';
import { RIFFS } from '../data/riffs';
import { STRUMMING_PATTERN_MAP } from '../data/strummingPatterns';
import type {
  GradeId,
  PracticeRoutine,
  RoutineItem,
  RoutineItemConfig,
  RoutineItemKind,
  SongCatalogIndexEntry,
} from './types';

export interface RichTextSpan {
  text: string;
  bold: boolean;
}

export interface RichTextLine {
  isBullet: boolean;
  spans: RichTextSpan[];
}

export interface ApkModuleSectionGroup {
  header: string | null;
  blocks: ApkBlock[];
}

export interface ParsedApkPracticeItem {
  kind: RoutineItemKind;
  durationSeconds: number;
  config: RoutineItemConfig;
  actionPath: string;
  actionLabel: string;
  exerciseDef?: ApkExerciseDef;
}

const CHORD_LOWER_LOOKUP = new Map<string, string>(
  CHORDS.map((c) => [c.id.toLowerCase(), c.id]),
);

export function normalizeChordForTrainer(raw?: string | null): string | null {
  const clean = (raw ?? '').trim();
  if (!clean) return null;
  const direct = getChordById(clean);
  if (direct) return direct.id;
  const lower = CHORD_LOWER_LOOKUP.get(clean.toLowerCase());
  return lower ?? null;
}

export function getApkModuleGrade(moduleId: number): GradeId {
  if (moduleId <= 7) return 1;
  if (moduleId <= 14) return 2;
  return 3;
}

export function parseApkRichText(text?: string | null): RichTextLine[] {
  if (!text) return [];
  return text
    .split(/\r?\n/)
    .map((rawLine) => rawLine.trim())
    .filter(Boolean)
    .map((line) => {
      const isBullet = /^<indent(?:=[^>]*)?>/i.test(line) || line.startsWith('•');
      const stripped = line
        .replace(/<\/?indent(?:=[^>]*)?>/gi, '')
        .replace(/^•\s*/, '')
        .trim();
      const spans: RichTextSpan[] = [];
      const parts = stripped.split(/(<font-weight="?[\d]+"?>[^<]*<\/font-weight>)/gi);
      for (const part of parts) {
        if (!part) continue;
        const boldMatch = /^<font-weight="?[\d]+"?>([^<]*)<\/font-weight>$/i.exec(part);
        if (boldMatch) {
          spans.push({ text: boldMatch[1], bold: true });
        } else {
          spans.push({ text: part, bold: false });
        }
      }
      return { isBullet, spans };
    });
}

/**
 * Strips all video blocks (`type === 'video'`) and `kind === 'video'` section badges,
 * then groups module items under non-empty section headings.
 */
export function extractModuleSectionsWithoutVideos(mod: ApkModule): ApkModuleSectionGroup[] {
  const groups: ApkModuleSectionGroup[] = [];
  let current: ApkModuleSectionGroup = { header: null, blocks: [] };

  for (const b of mod.blocks) {
    if (b.type === 'video' || b.type === 'info' || b.type === 'paragraph' || b.type === 'chords') {
      continue;
    }
    if (b.type === 'section') {
      if (current.blocks.length > 0) {
        groups.push(current);
      }
      current = { header: b.header ?? null, blocks: [] };
      continue;
    }
    current.blocks.push(b);
  }
  if (current.blocks.length > 0) {
    groups.push(current);
  }
  return groups;
}

function parseDurationSeconds(text?: string | null): number | null {
  if (!text) return null;
  const match = /(\d+):(\d{2})/.exec(text);
  if (!match) return null;
  const mins = Number(match[1]);
  const secs = Number(match[2]);
  if (!Number.isFinite(mins) || !Number.isFinite(secs)) return null;
  const total = mins * 60 + secs;
  return total >= 15 ? total : null;
}

export function findApkExerciseDef(
  subtitle?: string,
  title?: string,
  activity?: string,
): ApkExerciseDef | undefined {
  const act = (activity ?? '').toLowerCase();
  const sub = (subtitle ?? '').toLowerCase();
  const ttl = (title ?? '').toLowerCase();

  if (act.startsWith('stx.')) {
    const code = act.slice(4);
    const strumMatch = APK_EXERCISE_DEFS.find(
      (d) =>
        d.category === 'justin.activity.StrummingExercise' &&
        (d.title.toLowerCase() === ttl ||
          d.description.toLowerCase().includes(code)),
    );
    if (strumMatch) return strumMatch;
  }

  return (
    APK_EXERCISE_DEFS.find((d) => sub && sub.includes(d.subtitle.toLowerCase()) && d.title.toLowerCase() === ttl) ??
    APK_EXERCISE_DEFS.find((d) => ttl && d.title.toLowerCase() === ttl) ??
    APK_EXERCISE_DEFS.find((d) => sub && sub.includes(d.subtitle.toLowerCase()))
  );
}

/**
 * Decodes an APK `practice` block (and optional activity code) into interactive Stringbound config + route.
 */
export function parseApkPracticeBlock(block: ApkBlock, step?: ApkStep): ParsedApkPracticeItem {
  const act = (block.activity ?? '').trim();
  const sub = `${block.subtitle ?? ''} ${block.title ?? ''}`.toLowerCase();
  const exerciseDef = findApkExerciseDef(block.subtitle, block.title, act);

  const explicitDur =
    parseDurationSeconds(block.duration) ??
    parseDurationSeconds(block.subtitle) ??
    (exerciseDef?.duration ? exerciseDef.duration * 60 : null) ??
    60;

  let kind: RoutineItemKind = 'free';
  const config: RoutineItemConfig = {};
  let actionPath = '/practice';
  let actionLabel = 'Mở Luyện tập';

  // 1. One-Minute Changes / Perfect Fast Changes / Anchor Finger (two-chord drill)
  const twoChordMatch = /^(?:ccx\.omc|chx\.afn|chx\.pfc)\.([^,]+),([^,]+)/i.exec(act);
  if (twoChordMatch || sub.includes('one minute') || sub.includes('fast changes') || sub.includes('anchor finger')) {
    const cA = normalizeChordForTrainer(twoChordMatch?.[1]);
    const cB = normalizeChordForTrainer(twoChordMatch?.[2]);
    kind = 'omc';
    if (cA && cB && cA !== cB) {
      config.chordIds = [cA, cB];
      actionPath = `/practice?tab=omc&a=${encodeURIComponent(cA)}&b=${encodeURIComponent(cB)}`;
    } else {
      actionPath = '/practice?tab=omc';
    }
    actionLabel = 'Luyện One-Minute Changes';
    return { kind, durationSeconds: explicitDur, config, actionPath, actionLabel, exerciseDef };
  }

  // 2. Chord Perfect (single chord drill)
  const chordMatch = /^chx\.cpr\.([^,]+)/i.exec(act);
  if (chordMatch || sub.includes('chord perfect')) {
    const cId =
      normalizeChordForTrainer(chordMatch?.[1]) ??
      normalizeChordForTrainer(block.title?.replace(/\s*chord$/i, ''));
    kind = 'chord-perfect';
    if (cId) {
      config.chordIds = [cId];
      actionPath = `/practice?tab=chord-perfect&chord=${encodeURIComponent(cId)}`;
    } else {
      actionPath = '/practice?tab=chord-perfect';
    }
    actionLabel = 'Luyện Chord Perfect';
    return { kind, durationSeconds: explicitDur, config, actionPath, actionLabel, exerciseDef };
  }

  // 3. Strumming Exercise
  const strumMatch = /^stx\.([a-z0-9-]+)/i.exec(act);
  if (strumMatch || sub.includes('strumming') || sub.includes('faithful') || sub.includes('6/8')) {
    kind = 'strumming';
    const rawId = strumMatch?.[1];
    if (rawId && Object.prototype.hasOwnProperty.call(STRUMMING_PATTERN_MAP, rawId)) {
      config.strummingPatternId = rawId;
    }
    config.bpm = step?.exercises?.[0]?.bpm ?? 80;
    actionPath = '/tools?tab=strumming';
    actionLabel = 'Mở Điệu quạt & Metronome';
    return { kind, durationSeconds: explicitDur, config, actionPath, actionLabel, exerciseDef };
  }

  // 4. Scales / Finger Gym / Technique -> Metronome tool
  if (act.startsWith('fnx.') || act.startsWith('ilx.') || act.startsWith('chx.') || sub.includes('scale')) {
    actionPath = '/tools?tab=metronome';
    actionLabel = 'Tập với Metronome';
  }

  return { kind, durationSeconds: explicitDur, config, actionPath, actionLabel, exerciseDef };
}

export function resolveApkSongTarget(
  songId?: string,
): { songId: string; meta: SongCatalogIndexEntry | null; url: string | null } {
  const clean = (songId ?? '').trim();
  if (!clean) return { songId: '', meta: null, url: null };
  const fullId = `jg-re-${clean}`;
  const meta = getJustinReSongMeta(fullId) ?? null;
  return {
    songId: clean,
    meta,
    url: meta ? `/song/${fullId}` : null,
  };
}

export function resolveApkRiffId(moduleId: number, block: ApkBlock): string | null {
  const title = (block.title ?? '').toLowerCase();
  if (title.includes('peter gunn')) return 'riff-peter-gunn';
  if (title.includes('seven nation')) return 'riff-seven-nation-army';
  if (title.includes('smoke on the water')) return 'riff-smoke-on-the-water';
  if (title.includes('satisfaction')) return 'riff-satisfaction';
  if (title.includes('come as you are')) return 'riff-come-as-you-are';
  if (title.includes('sunshine')) return 'riff-sunshine-of-your-love';
  if (title.includes('day tripper')) return 'riff-day-tripper';
  const grade1ModRiffs = RIFFS.filter((r) => r.moduleId === `g1-m${moduleId}`);
  return grade1ModRiffs[0]?.id ?? null;
}

/**
 * Converts one of the 14 official APK `APK_ROUTINES` into a runnable Stringbound `PracticeRoutine`
 * for `useRoutineSessionStore.startSession(...)`.
 */
export function buildPracticeRoutineFromApk(
  routine: ApkRoutine,
  step?: ApkStep,
): PracticeRoutine {
  const items: RoutineItem[] = [];
  let idx = 0;
  for (const block of routine.blocks) {
    if (block.type !== 'practice') continue;
    const parsed = parseApkPracticeBlock(block, step);
    idx += 1;
    items.push({
      id: `apk-${routine.step}-item-${idx}`,
      title: block.subtitle ? `${block.title ?? 'Bài tập'} (${block.subtitle})` : (block.title ?? `Bài tập ${idx}`),
      kind: parsed.kind,
      durationSeconds: parsed.durationSeconds,
      config: parsed.config,
    });
  }

  return {
    id: `apk-routine-${routine.step}`,
    name: `${routine.secondaryTitle}: ${routine.primaryTitle}`,
    isDefault: false,
    updatedAt: 0,
    items,
  };
}
