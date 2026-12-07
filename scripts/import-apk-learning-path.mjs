#!/usr/bin/env node
/**
 * Importer for the official Justin Guitar learning path extracted from the
 * XAPK text assets (reverse-engineered, personal/analysis use only).
 *
 * Sources (read-only):
 * - <SOURCE>/extracted_textassets/modules_v9.json               (23 modules UI)
 * - <SOURCE>/extracted_textassets/LearningPathSchemeDefinition.json (421 steps)
 * - <SOURCE>/extracted_textassets/practiceroutine_v4.json       (14 routines)
 * - <SOURCE>/extracted_textassets/LearningPathExerciseDefinition.json
 * - <SOURCE>/extracted_textassets/DynamicContentDefinition.json (video key titles)
 * - <SOURCE>/songdata/songcatalog.json                          (song id existence)
 *
 * Output: src/data/apkLearningPath.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SOURCE_DIR = '/Users/vking34/Downloads/justin_guitar_re';
const ASSETS_DIR = path.join(SOURCE_DIR, 'extracted_textassets');
const CATALOG_PATH = path.join(SOURCE_DIR, 'songdata', 'songcatalog.json');
const OUT_PATH = path.join(ROOT, 'src/data/apkLearningPath.ts');

const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const pick = (obj, keys) => {
  const out = {};
  for (const k of keys) {
    const v = obj[k];
    if (v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && v.length === 0)) {
      out[k] = v;
    }
  }
  return out;
};

const scheme = readJson(path.join(ASSETS_DIR, 'LearningPathSchemeDefinition.json'));
const modulesRaw = readJson(path.join(ASSETS_DIR, 'modules_v9.json'));
const routinesRaw = readJson(path.join(ASSETS_DIR, 'practiceroutine_v4.json'));
const exercisesRaw = readJson(path.join(ASSETS_DIR, 'LearningPathExerciseDefinition.json'));
const dynamicRaw = readJson(path.join(ASSETS_DIR, 'DynamicContentDefinition.json'));

// ---------------------------------------------------------------- steps
const STEP_KEYS = [
  'uid', 'type', 'title', 'subtitle', 'summary', 'description', 'info',
  'heading', 'alert', 'author', 'videoId', 'exercises', 'actions',
  'requiredActivityCount',
];
const steps = {};
for (const s of scheme.steps) {
  const shortType = String(s.type || '').replace('justin.step.', '');
  const row = pick({ ...s, type: shortType }, STEP_KEYS);
  if (Array.isArray(row.actions)) {
    row.actions = row.actions
      .map((a) => (a && a.label ? { label: a.label, key: String(a.key ?? '') } : null))
      .filter(Boolean);
  }
  steps[s.uid] = row;
}

// ------------------------------------------------------------ block parse
const DYNAMIC_VIDEOS = {};
for (const v of dynamicRaw.video ?? []) {
  if (v.key) DYNAMIC_VIDEOS[v.key] = pick(v, ['title', 'subtitle']);
}

function parseVideoLink(link = '') {
  const out = {};
  const stepUid = /module\/video\/step\/([\w-]+)/.exec(link);
  if (stepUid) out.stepUid = stepUid[1];
  const activity = /module\/video\/activity\/([\w-]+)/.exec(link);
  if (activity) out.activityKey = activity[1];
  const videoId = /[?&]videoId=(\d+)/.exec(link);
  if (videoId) out.videoId = videoId[1];
  const secret = /[?&]secret=([0-9a-f]{40})/.exec(link);
  if (secret) out.secret = secret[1];
  return out;
}

const DROPPED_TYPES = new Set(['padding', 'graybackground', 'separator']);

function normalizeBlock(c) {
  const type = c.type === 'module_section_title' ? 'section' : c.type === 'practice routine' ? 'routine' : c.type;
  if (DROPPED_TYPES.has(type)) return null;
  const b = { type };
  const simple = pick(c, ['title', 'subtitle', 'duration', 'step', 'header', 'description', 'image']);
  // `content` is a string on most blocks but an object on `chords`.
  if (typeof c.content === 'string') simple.content = c.content;
  Object.assign(b, simple);

  const link = c.link ?? '';
  if (type === 'video') {
    Object.assign(b, parseVideoLink(link));
    if (!b.step && !b.activityKey && !b.videoId) b.link = link; // keep unknown deep link as-is
  } else if (type === 'song') {
    const id = /module\/player\/(\d+)/.exec(link) ?? /karaoke\/player\/(\d+)/.exec(link) ?? /songId=(\d+)/.exec(link);
    if (id) b.songId = id[1];
    else b.link = link;
  } else if (type === 'practice') {
    const act = /[?&]activity=([^&]+)/.exec(link);
    if (act) b.activity = act[1];
  } else if (type === 'riff') {
    const slug = /newriff\/([\w-]+)/.exec(link);
    if (slug) b.slug = slug[1];
  } else if (type === 'you_can_play') {
    const ids = /songid=([\d,]+)/.exec(link);
    if (ids) b.songIds = ids[1].split(',').filter(Boolean);
  } else if (type === 'chords') {
    b.chords = c.content?.chords ?? [];
  } else if (type === 'tuner') {
    b.link = link;
  } else if (type === 'section') {
    b.steps = (c.steps ?? []).map((s) => {
      const l = s.link ?? '';
      if (/tuner/.test(l)) return { kind: 'tuner' };
      if (/newriff\//.test(l)) return { kind: 'riff', slug: /newriff\/([\w-]+)/.exec(l)?.[1] };
      const v = parseVideoLink(l);
      const stepTitle = v.stepUid ? steps[v.stepUid]?.title : undefined;
      const dynTitle = v.activityKey ? DYNAMIC_VIDEOS[v.activityKey]?.title : undefined;
      return { kind: 'video', label: stepTitle ?? dynTitle, ...v };
    });
  }
  return b;
}

// -------------------------------------------------------------- modules
const allSongIds = new Set();
const modules = [];
for (const key of Object.keys(modulesRaw).sort((a, b) => Number(a) - Number(b))) {
  const m = modulesRaw[key];
  const blocks = (m.content ?? []).map(normalizeBlock).filter(Boolean);
  for (const b of blocks) {
    if (b.songId) allSongIds.add(b.songId);
    for (const id of b.songIds ?? []) allSongIds.add(id);
  }
  const header = m.header ?? {};
  modules.push({
    id: Number(key),
    accessType: m.access_type_key ?? '',
    secondaryTitle: header.secondaryTitle ?? '',
    primaryTitle: header.primaryTitle ?? '',
    blocks,
  });
  const info = blocks.find((b) => b.type === 'info');
  const para = blocks.find((b) => b.type === 'paragraph');
  const chords = blocks.find((b) => b.type === 'chords');
  const last = modules[modules.length - 1];
  if (info?.content) last.info = info.content;
  if (para?.content) last.paragraph = para.content;
  if (chords?.chords) last.chords = chords.chords;
  else last.chords = [];
}

// ------------------------------------------------------------- routines
const routines = {};
for (const key of Object.keys(routinesRaw)) {
  const r = routinesRaw[key];
  const blocks = (r.content ?? []).map(normalizeBlock).filter(Boolean);
  routines[r.step] = {
    step: r.step,
    secondaryTitle: r.header?.secondaryTitle ?? '',
    primaryTitle: r.header?.primaryTitle ?? '',
    blocks,
  };
}

// --------------------------------------------------------- exercise defs
const exerciseDefs = (exercisesRaw.descriptions ?? []).map((d) =>
  pick(d, ['type', 'category', 'title', 'subtitle', 'description', 'items', 'duration']),
);

// ------------------------------------- which APK song ids exist in catalog
const catalog = readJson(CATALOG_PATH);
const catalogIds = new Set((catalog.songs ?? []).map((e) => String(Object.keys(e)[0])));
const catalogSongIds = {};
for (const id of [...allSongIds].sort((a, b) => Number(a) - Number(b))) {
  if (catalogIds.has(id)) catalogSongIds[id] = true;
}

// ------------------------------------------------------------------ emit
const header = `// AUTO-GENERATED by scripts/import-apk-learning-path.mjs from the Justin Guitar
// XAPK text assets (reverse-engineered; personal/analysis use only).
//
// Sources: modules_v9.json (23 official modules), LearningPathSchemeDefinition.json
// (421 path steps), practiceroutine_v4.json (14 daily routines),
// LearningPathExerciseDefinition.json, DynamicContentDefinition.json, songcatalog.json.
//
// Regenerate: node scripts/import-apk-learning-path.mjs

export type ApkBlockType =
  | 'section' | 'video' | 'song' | 'practice' | 'routine' | 'riff'
  | 'you_can_play' | 'chords' | 'heading' | 'info' | 'paragraph' | 'tuner';

export interface ApkSectionStep {
  kind: 'video' | 'tuner' | 'riff';
  label?: string;
  stepUid?: string;
  activityKey?: string;
  videoId?: string;
  secret?: string;
  slug?: string;
}

export interface ApkBlock {
  type: ApkBlockType;
  title?: string;
  subtitle?: string;
  duration?: string;
  /** uid into APK_STEPS */
  step?: string;
  /** video block referencing a LearningPath step uid */
  stepUid?: string;
  /** practice activity code, e.g. "chx.cpr.d,3" or "ccx.omc.a,d" */
  activity?: string;
  /** numeric Justin catalog id (song / karaoke player) */
  songId?: string;
  songIds?: string[];
  slug?: string;
  chords?: string[];
  header?: string;
  content?: string;
  description?: string;
  videoId?: string;
  secret?: string;
  activityKey?: string;
  link?: string;
  image?: string;
  steps?: ApkSectionStep[];
}

export interface ApkModule {
  id: number;
  accessType: string;
  secondaryTitle: string;
  primaryTitle: string;
  info?: string;
  paragraph?: string;
  chords: string[];
  blocks: ApkBlock[];
}

export interface ApkStep {
  uid: string;
  type: string;
  title?: string;
  subtitle?: string;
  summary?: string;
  description?: string;
  info?: string;
  heading?: string;
  alert?: string;
  author?: string;
  videoId?: string;
  requiredActivityCount?: number;
  exercises?: { type: string; key?: string; category?: string; items?: string[]; interactive?: boolean; looped?: boolean; bpm?: number }[];
  actions?: { label: string; key: string }[];
}

export interface ApkRoutine {
  step: string;
  secondaryTitle: string;
  primaryTitle: string;
  blocks: ApkBlock[];
}

export interface ApkExerciseDef {
  type: string;
  category?: string;
  title: string;
  subtitle: string;
  description: string;
  items?: string[];
  duration?: number;
}
`;

const out = [
  header,
  `export const APK_MODULES: ApkModule[] = ${JSON.stringify(modules)};`,
  '',
  `export const APK_STEPS: Record<string, ApkStep> = ${JSON.stringify(steps)};`,
  '',
  `export const APK_ROUTINES: Record<string, ApkRoutine> = ${JSON.stringify(routines)};`,
  '',
  `export const APK_EXERCISE_DEFS: ApkExerciseDef[] = ${JSON.stringify(exerciseDefs)};`,
  '',
  `export const APK_VIDEO_TITLES: Record<string, { title: string; subtitle?: string }> = ${JSON.stringify(DYNAMIC_VIDEOS)};`,
  '',
  `/** APK-referenced song ids that exist in songcatalog.json (linkable to /song/jg-re-<id>). */`,
  `export const APK_CATALOG_SONG_IDS: Record<string, true> = ${JSON.stringify(catalogSongIds)};`,
  '',
  `export function getApkModule(id: number): ApkModule | undefined {
  return APK_MODULES.find((m) => m.id === id);
}

export function getApkStep(uid: string): ApkStep | undefined {
  return APK_STEPS[uid];
}

export function getApkRoutine(stepUid: string): ApkRoutine | undefined {
  return APK_ROUTINES[stepUid];
}

export function isApkCatalogSong(songId: string): boolean {
  return Object.prototype.hasOwnProperty.call(APK_CATALOG_SONG_IDS, songId);
}
`,
].join('\n');

fs.writeFileSync(OUT_PATH, out);
console.log(
  `written: ${modules.length} modules, ${Object.keys(steps).length} steps, ` +
    `${Object.keys(routines).length} routines, ${exerciseDefs.length} exercise defs, ` +
    `${Object.keys(catalogSongIds).length}/${allSongIds.size} song ids in catalog -> ${OUT_PATH}`,
);
