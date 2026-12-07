export type GradeId = 1 | 2 | 3;

/**
 * Guitar string index convention used everywhere in Stringbound:
 * 0 = String 6 (Low E2)
 * 1 = String 5 (A2)
 * 2 = String 4 (D3)
 * 3 = String 3 (G3)
 * 4 = String 2 (B3)
 * 5 = String 1 (High E4)
 */
export type FretValue = number | 'x';
export type FingerNumber = 0 | 1 | 2 | 3 | 4 | 5; // 5 = Thumb (T)

export interface BarreSpec {
  fret: number;
  fromStringIndex: number; // lower index = thicker string (0 = Low E)
  toStringIndex: number; // higher index = thinner string (5 = High E)
  finger: FingerNumber;
}

export type ChordCategory =
  | 'open-major'
  | 'open-minor'
  | 'dominant7'
  | 'maj7'
  | 'power'
  | 'barre'
  | 'sus-add9'
  | 'slash';

export interface ChordVoicing {
  id: string;
  frets: [FretValue, FretValue, FretValue, FretValue, FretValue, FretValue];
  fingers: [FingerNumber, FingerNumber, FingerNumber, FingerNumber, FingerNumber, FingerNumber];
  baseFret: number;
  barres?: BarreSpec[];
  labelVi?: string;
}

export interface ChordDefinition {
  id: string;
  symbol: string;
  nameVi: string;
  category: ChordCategory;
  grade: GradeId;
  rootPitchClass: number; // 0 = C, 1 = C#, ..., 11 = B
  pitchClasses: number[]; // distinct pitch classes in this chord (0..11)
  frets: [FretValue, FretValue, FretValue, FretValue, FretValue, FretValue];
  fingers: [FingerNumber, FingerNumber, FingerNumber, FingerNumber, FingerNumber, FingerNumber];
  baseFret: number;
  barres?: BarreSpec[];
  alternateVoicings?: ChordVoicing[];
  tipsVi: string;
}

export type TimeSignature = '4/4' | '3/4' | '6/8' | '2/4' | '12/8' | '5/4' | '6/4' | '3/8';
export type StrumAction = 'D' | 'U' | 'X' | 'P' | '-';

export interface StrummingPattern {
  id: string;
  nameVi: string;
  timeSignature: TimeSignature;
  beatsPerBar: number;
  subdivision: 2 | 3 | 4; // steps per beat (2 = 8th, 3 = triplet, 4 = 16th)
  steps: StrumAction[];
  stepLabels: string[];
  accentSteps: number[];
  arpeggioStrings?: (number | null)[]; // optional string index 0..5 for 'P' steps
  shuffleRatio?: number; // e.g., 0.66 for blues shuffle
  descriptionVi: string;
}

export interface ChordCollection {
  id: string;
  titleEn: string;
  titleVi: string;
  exerciseType: 'ChordPerfect' | 'OneMinuteChanges' | 'PerfectFastChanges' | 'ChordStudy';
  gradeLabel: string;
  moduleId?: string;
  chordIds: string[];
  descriptionVi: string;
}

export interface TimeSignatureInfo {
  id: TimeSignature;
  label: string;
  nameVi: string;
  beatsPerBar: number;
  beatUnit: number;
  feelVi: string;
  countingVi: string;
  defaultStrummingPatternId: string;
  examplesVi: string[];
}

export interface LessonStep {
  heading: string;
  body: string;
}

export interface CourseLessonItem {
  id: string;
  order: number;
  type: 'video' | 'practice' | 'song';
  titleEn: string;
  titleVi: string;
  subtitleVi: string;
  durationLabel?: string;
  patternId?: string;
  songId?: string;
  summaryVi: string;
}

export interface SpecialCourse {
  id: string;
  titleEn: string;
  titleVi: string;
  shortTitle: string;
  taglineVi: string;
  descriptionVi: string;
  durationLabel: string;
  lessons: CourseLessonItem[];
}

export interface Lesson {
  id: string;
  moduleId: string;
  grade: GradeId;
  order: number;
  titleVi: string;
  subtitleVi: string;
  durationMinutes: number;
  newChordIds: string[];
  focusChordIds: string[];
  strummingPatternId?: string;
  scaleId?: string;
  riffId?: string;
  objectivesVi: string[];
  stepsVi: LessonStep[];
  commonMistakesVi: string[];
  passCriteriaVi: string[];
  micCheckChordIds?: string[];
}

export interface CurriculumModule {
  id: string;
  grade: GradeId;
  order: number;
  shortLabel?: string;
  titleVi: string;
  summaryVi: string;
  lessonIds: string[];
  chordIds: string[];
  recommendedOmcPairs: [string, string][];
  defaultRoutineId: string;
}

export interface CurriculumGrade {
  id: GradeId;
  titleVi: string;
  taglineVi: string;
  descriptionVi: string;
  moduleIds: string[];
}

export interface SongMeasure {
  chordId: string;
  secondChordId?: string; // split bar: half bar first chord, half bar second chord
  strummingPatternId?: string;
}

export interface SongSection {
  label: string;
  measures: SongMeasure[];
}

export type SongStyle =
  | 'Folk / Acoustic'
  | 'Pop Ballad'
  | 'Rock / Power'
  | 'Blues'
  | 'Fingerstyle';

export interface Song {
  id: string;
  titleVi: string;
  subtitleVi: string;
  artist?: string;
  genres?: string[];
  sourceModuleTag?: string;
  grade: GradeId;
  moduleId?: string;
  style: SongStyle;
  bpm: number;
  timeSignature: TimeSignature;
  key: string;
  defaultCapo: number;
  strummingPatternId: string;
  requiredChordIds: string[];
  tipVi: string;
  sections: SongSection[];
}

export interface FlattenedMeasure {
  barIndex: number; // 0-based
  sectionLabel: string;
  isSectionStart: boolean;
  chordId: string;
  secondChordId?: string;
  strummingPatternId: string;
}

export interface SongCatalogIndexEntry {
  id: string;
  titleVi: string;
  subtitleVi: string;
  artist?: string;
  genres?: string[];
  sourceModuleTag?: string;
  grade: GradeId;
  moduleId?: string;
  style: SongStyle;
  bpm: number;
  timeSignature: TimeSignature;
  key: string;
  defaultCapo: number;
  strummingPatternId: string;
  requiredChordIds: string[];
  tipVi: string;
  barCount: number;
}

export type TuningPresetId = 'standard' | 'drop-d' | 'half-step-down' | 'chromatic';

export interface TuningPreset {
  id: TuningPresetId;
  nameVi: string;
  shortLabel: string;
  midiNotes: [number, number, number, number, number, number]; // low E to high E
  noteLabels: [string, string, string, string, string, string];
}

export interface ScaleDefinition {
  id: string;
  nameVi: string;
  rootPitchClass: number;
  pitchClasses: number[];
  positionFretStart: number;
  positionFretEnd: number;
  descriptionVi: string;
}

export interface AudioMixerSettings {
  guitar: number; // 0..1
  drums: number; // 0..1
  click: number; // 0..1
}

export type MicSensitivity = 'low' | 'medium' | 'high';
/**
 * Audio sources for the play-along backing sound:
 * - 'synth'  : offline synthesized guitar + drums backing (default practice mode)
 * - 'youtube': real singer vocals track (YouTube, with sync calibration)
 * - 'band'   : real-band backing track (Musopia BandFull = band+vocals, or BandNoVocals = real band instrumental)
 */
export type SongAudioSource = 'synth' | 'youtube' | 'band';

/** Which real-band stream to play when `SongAudioSource === 'band'`. */
export type BandTrackKind = 'vocal' | 'backing';

export interface CustomYouTubeTrack {
  videoId: string;
  offsetSeconds: number;
  syncBpm: number;
  wrapProgression: boolean;
}

export interface UserProfile {
  id: 'default';
  onboardingCompleted: boolean;
  knownChordIds: string[];
  completedLessonIds: string[];
  completedModuleIds: string[];
  songMastery: Record<string, 1 | 2 | 3>;
  dailyGoalMinutes: number;
  theme: 'light' | 'dark';
  leftHanded: boolean;
  audioMixer: AudioMixerSettings;
  micBetaEnabled: boolean;
  micLatencyMs?: number;
  micSensitivity?: MicSensitivity;
  activeRoutineId: string;
  showLyrics: boolean;
  customSongLyrics?: Record<string, string[]>;
  customYouTubeTracks?: Record<string, CustomYouTubeTrack>;
}

export type RiffDifficulty = 'Siêu dễ (1 dây)' | 'Dễ (2 dây)' | 'Trung bình nhẹ (Chuyển dây)';
export type RiffNoteTechnique = 'normal' | 'slide' | 'hammer' | 'pull' | 'pm';

export interface RiffNote {
  /** 0-based subdivision step across the whole riff (0 .. totalBars * beatsPerBar * subdivision - 1) */
  stepIndex: number;
  /** 0 = String 6 (Low E) .. 5 = String 1 (High E) */
  stringIndex: number;
  fret: number;
  finger?: FingerNumber;
  durationSteps?: number;
  technique?: RiffNoteTechnique;
  pickDirection?: 'D' | 'U';
}

export interface RiffDefinition {
  id: string;
  titleVi: string;
  artistRef: string;
  subtitleVi: string;
  grade: GradeId;
  moduleId: string;
  difficulty: RiffDifficulty;
  bpm: number;
  timeSignature: TimeSignature;
  beatsPerBar: number;
  subdivision: 2 | 4;
  totalBars: number;
  shuffleRatio?: number;
  pickingTipVi: string;
  whyImportantVi: string;
  notes: RiffNote[];
}

export type RoutineItemKind = 'chord-perfect' | 'omc' | 'strumming' | 'song' | 'riff' | 'free';

export interface RoutineItemConfig {
  chordIds?: string[];
  songId?: string;
  riffId?: string;
  bpm?: number;
  strummingPatternId?: string;
}

export interface RoutineItem {
  id: string;
  title: string;
  kind: RoutineItemKind;
  durationSeconds: number;
  config: RoutineItemConfig;
}

export interface PracticeRoutine {
  id: string;
  name: string;
  moduleId?: string;
  isDefault: boolean;
  items: RoutineItem[];
  updatedAt: number;
}

export interface OmcRecord {
  id: string;
  pairKey: string; // canonical sorted key, e.g. "A|D"
  chordA: string;
  chordB: string;
  count: number;
  durationSeconds: 30 | 60;
  mode: 'manual' | 'mic';
  createdAt: number;
}

export type PracticeLogType = 'routine' | 'omc' | 'song' | 'lesson' | 'free';

export interface PracticeLog {
  id: string;
  dateISO: string; // YYYY-MM-DD in local time
  durationSeconds: number;
  type: PracticeLogType;
  title: string;
  referenceId?: string;
  notes?: string;
  createdAt: number;
  updatedAt?: number;
  includedInRoutine?: boolean;
}

export type SongPlayItemKind = 'song' | 'riff';

export interface SongPlayEvent {
  id: string;
  itemId: string;
  itemKind: SongPlayItemKind;
  dateISO: string; // YYYY-MM-DD in local time
  createdAt: number;
}

export interface ChordPerformanceStat {
  chordId: string;
  perfect: number;
  good: number;
  wrong: number;
  miss: number;
}

export interface ChordTransitionStat {
  fromChordId: string;
  toChordId: string;
  perfect: number;
  good: number;
  wrong: number;
  miss: number;
}

export interface SongMicScoreRecord {
  id: string;
  songId: string;
  dateISO: string; // YYYY-MM-DD in local time
  createdAt: number;
  tempoPercent: number; // 50..125
  effectiveBpm: number;
  capo: number; // 0..12
  isLoopRun: boolean;
  loopRange?: { startBar: number; endBar: number }; // 0-based inclusive
  score: number;
  accuracyPct: number; // 0..100
  bestStreak: number;
  perfectCount: number;
  goodCount: number;
  wrongCount: number;
  missCount: number;
  totalFinalized: number;
  chordStats: ChordPerformanceStat[];
  transitionStats: ChordTransitionStat[];
}

export interface StringboundBackupV1 {
  schemaVersion: 1;
  exportedAt: string;
  profile: UserProfile;
  routines: PracticeRoutine[];
  omcRecords: OmcRecord[];
  practiceLogs: PracticeLog[];
  songScoreRecords?: SongMicScoreRecord[];
  songPlayEvents?: SongPlayEvent[];
}
