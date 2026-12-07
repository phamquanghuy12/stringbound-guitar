import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  ArrowClockwise,
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  Flame,
  GridFour,
  Microphone,
  MicrophoneSlash,
  MicrophoneStage,
  MusicNotes,
  Pause,
  Play,
  Repeat,
  SlidersHorizontal,
  SpeakerHigh,
  Star,
  Trash,
  TrendUp,
  Waves,
  YoutubeLogo,
} from '@phosphor-icons/react';
import {
  buildChordTemplate,
  matchChordFromDbSpectrum,
} from '../audio/dsp/chromagramChord';
import {
  type BarGradeSnapshot,
  type ChordScoringSummary,
  RealtimeChordScorer,
  type ScoredChordSlot,
} from '../audio/dsp/realtimeChordScorer';
import {
  computeInputMeterLevel,
  computeRms,
  detectPitchYIN,
  sensitivityToMinRms,
} from '../audio/dsp/yinPitch';
import { getBarDurationSeconds, type LoopBounds } from '../audio/lookaheadScheduler';
import { SongPlaybackEngine } from '../audio/songPlaybackEngine';
import type { VisualTimelineSource, YouTubeSyncTimeline } from '../audio/youtubeTimeline';
import { getChordById } from '../data/chords';
import { isJustinReSongId } from '../data/justinReSongIndex';
import { getBuiltInSongLyrics } from '../data/songLyrics';
import { getBuiltInYouTubeTrack } from '../data/songYouTubeTracks';
import { getAnySongById, resolveAnySongAsync } from '../data/songLookup';
import { getStrummingPatternById } from '../data/strummingPatterns';
import { getBandBackingTrackForSong } from '../data/bandBackingTracks';
import { analyzeChordDiagnostics, flattenSongMeasures, getSongScoreHistory } from '../domain/analytics';
import { shouldIgnoreGlobalShortcut } from '../domain/keyboardShortcuts';
import { resolveSongLyrics } from '../domain/lyrics';
import { frequencyToPitchInfo, transposeChordSymbol } from '../domain/musicTheory';
import type { BandTrackKind, MicSensitivity, Song, SongAudioSource, StrummingPattern } from '../domain/types';
import { resolveYouTubeTrackConfig } from '../domain/youtubeTrack';
import { useActivePlaybackTimer } from '../hooks/useActivePlaybackTimer';
import { useMicStream } from '../hooks/useMicStream';
import { useWakeLock } from '../hooks/useWakeLock';
import { useAppStore } from '../state/useAppStore';
import { useRoutineSessionStore } from '../state/useRoutineSessionStore';
import { ChordDiagram } from '../components/guitar/ChordDiagram';
import { ChordHighwayCanvas } from '../components/guitar/ChordHighwayCanvas';
import { LyricsEditorDialog } from '../components/guitar/LyricsEditorDialog';
import {
  createMicLevelChannel,
  LiveMicLevelBar,
  MicCalibrationPanel,
} from '../components/guitar/MicCalibrationBar';
import { SongGridView } from '../components/guitar/SongGridView';
import { SongLyricsPanel } from '../components/guitar/SongLyricsPanel';
import { SongPracticeTrackerBar } from '../components/guitar/SongPracticeTrackerBar';
import { SongScoreSummaryCard } from '../components/guitar/SongScoreSummaryCard';
import {
  YouTubeVocalDock,
  type YouTubeVocalController,
} from '../components/guitar/YouTubeVocalDock';
import { WeakChordsCard, WeakTransitionsCard } from '../components/practice/ChordDiagnosticsCards';
import { AudioMixerControls } from '../components/ui/AudioMixerControls';
import { EmptyState } from '../components/ui/EmptyState';
import { SongAccuracyChart } from '../components/ui/SparklineChart';

export function SongPlayerPage() {
  const { songId } = useParams<{ songId: string }>();
  const location = useLocation();
  const syncSong = songId ? getAnySongById(songId) : undefined;
  const [resolvedAsyncSong, setResolvedAsyncSong] = useState<Song | undefined>(undefined);
  const [resolvingSongId, setResolvingSongId] = useState<string | null>(null);
  const [asyncError, setAsyncError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    if (!songId || syncSong || !isJustinReSongId(songId)) {
      setResolvingSongId(null);
      return;
    }
    let active = true;
    setResolvingSongId(songId);
    setAsyncError(false);
    void resolveAnySongAsync(songId)
      .then((found) => {
        if (active) setResolvedAsyncSong(found);
      })
      .catch(() => {
        if (active) setAsyncError(true);
      })
      .finally(() => {
        if (active) setResolvingSongId((curr) => (curr === songId ? null : curr));
      });
    return () => {
      active = false;
    };
  }, [songId, syncSong, retryCount]);

  const song = syncSong ?? (resolvedAsyncSong?.id === songId ? resolvedAsyncSong : undefined);
  const fallbackFromSongRoute = location.pathname.startsWith('/song/') || location.pathname === '/song';

  if (!song) {
    if (resolvingSongId === songId && !asyncError) {
      return (
        <div className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
          <div className="h-7 w-64 animate-pulse rounded bg-[var(--bg-subtle)]" />
          <div className="h-44 w-full animate-pulse rounded-xl bg-[var(--bg-subtle)]" />
        </div>
      );
    }
    return (
      <EmptyState
        title="Không tìm thấy bài hát"
        description={
          asyncError
            ? 'Không thể tải dữ liệu bài hát từ thư viện.'
            : 'Bài hát bạn chọn không có trong thư viện Play-Along.'
        }
        action={
          <div className="flex flex-wrap gap-2">
            {asyncError && (
              <button
                type="button"
                onClick={() => setRetryCount((c) => c + 1)}
                className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-sm font-bold text-[var(--text-primary)]"
              >
                Thử tải lại
              </button>
            )}
            <Link
              to={fallbackFromSongRoute ? '/song' : '/songs'}
              className="inline-flex min-h-11 items-center rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-bold text-[var(--accent-on-primary)] no-underline"
            >
              {fallbackFromSongRoute ? 'Quay về tab Song' : 'Quay về Kho bài hát'}
            </Link>
          </div>
        }
      />
    );
  }

  return <SongPlayerInner key={song.id} song={song} />;
}

function sensitivityToMinChromaEnergy(sensitivity: MicSensitivity): number {
  switch (sensitivity) {
    case 'high':
      return 0.0025;
    case 'low':
      return 0.011;
    case 'medium':
    default:
      return 0.005;
  }
}

function formatChordSlotFeedback(slot: ScoredChordSlot): {
  tone: 'perfect' | 'good' | 'wrong' | 'miss';
  text: string;
} {
  if (slot.grade === 'perfect') {
    return { tone: 'perfect', text: `Chuẩn nhịp! Hợp âm ${slot.chordId}` };
  }
  if (slot.grade === 'good') {
    return { tone: 'good', text: `Đạt · Vào ${slot.chordId} hơi trễ` };
  }
  if (slot.grade === 'wrong') {
    return {
      tone: 'wrong',
      text: `Chưa khớp: nghe ${slot.detectedChordId ?? '?'} thay vì ${slot.chordId}`,
    };
  }
  return { tone: 'miss', text: `Bỏ lỡ ô ${slot.chordId} (#${slot.barIndex + 1})` };
}

function SongPlayerInner({ song }: { song: Song }) {
  const micSensitivity: MicSensitivity = useAppStore((s) => s.profile.micSensitivity ?? 'medium');
  const micLatencyMs = useAppStore((s) => s.profile.micLatencyMs ?? 40);
  const audioMixer = useAppStore((s) => s.profile.audioMixer);
  const theme = useAppStore((s) => s.profile.theme);
  const leftHanded = useAppStore((s) => s.profile.leftHanded);
  const showLyrics = useAppStore((s) => s.profile.showLyrics);
  const currentStars = useAppStore((s) => s.profile.songMastery[song.id] ?? 0);
  const customLyrics = useAppStore((s) => s.profile.customSongLyrics?.[song.id]);
  const customYouTubeTrack = useAppStore((s) => s.profile.customYouTubeTracks?.[song.id]);
  const songScoreRecords = useAppStore((s) => s.songScoreRecords);
  const updateProfile = useAppStore((s) => s.updateProfile);
  const setMixer = useAppStore((s) => s.setMixer);
  const setSongMastery = useAppStore((s) => s.setSongMastery);
  const setShowLyrics = useAppStore((s) => s.setShowLyrics);
  const setCustomSongLyrics = useAppStore((s) => s.setCustomSongLyrics);
  const setCustomYouTubeTrack = useAppStore((s) => s.setCustomYouTubeTrack);
  const deleteSongScoreRecord = useAppStore((s) => s.deleteSongScoreRecord);
  const activeRoutine = useRoutineSessionStore((s) => s.activeRoutine);

  const mic = useMicStream(8192);

  const measures = useMemo(() => flattenSongMeasures(song), [song]);
  const pattern = useMemo(() => getStrummingPatternById(song.strummingPatternId), [song]);
  const resolvedLyrics = useMemo(
    () => resolveSongLyrics(song, getBuiltInSongLyrics(song.id), customLyrics),
    [song, customLyrics],
  );
  const builtInYouTubeTrack = useMemo(() => getBuiltInYouTubeTrack(song.id), [song.id]);
  const resolvedYouTubeTrack = useMemo(
    () => resolveYouTubeTrackConfig(song, builtInYouTubeTrack, customYouTubeTrack),
    [song, builtInYouTubeTrack, customYouTubeTrack],
  );

  const [audioSource, setAudioSource] = useState<SongAudioSource>('synth');
  const [ytTimeline, setYtTimeline] = useState<YouTubeSyncTimeline | null>(null);
  const [ytIsPlaying, setYtIsPlaying] = useState(false);
  const [ytPlaybackRate, setYtPlaybackRate] = useState(1);
  const ytControllerRef = useRef<YouTubeVocalController | null>(null);
  const bandAudioRef = useRef<HTMLAudioElement | null>(null);

  // Real-band backing track state (source === 'band')
  const [bandTrackKind, setBandTrackKind] = useState<BandTrackKind>('backing');
  const [bandSpeed, setBandSpeed] = useState(1);
  const bandBackingTrack = useMemo(
    () => (audioSource === 'band' ? getBandBackingTrackForSong(song, bandTrackKind) : null),
    [audioSource, bandTrackKind, song],
  );
  const bandVariant =
    bandBackingTrack && bandBackingTrack.variants.length > 0
      ? bandBackingTrack.variants.find((v) => v.speed === bandSpeed) ??
        bandBackingTrack.variants[bandBackingTrack.variants.length - 1]
      : null;
  const bandStreamUrl = bandVariant?.url ?? null;
  const bandHasTrack = bandBackingTrack !== null;

  const [viewMode, setViewMode] = useState<'highway' | 'grid'>('highway');
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeBarIndex, setActiveBarIndex] = useState(0);
  const [isCountIn, setIsCountIn] = useState(false);
  const [countInBeat, setCountInBeat] = useState(1);
  const [tempoPercent, setTempoPercent] = useState(100);
  const [capo, setCapo] = useState(song.defaultCapo);
  const [loopEnabled, setLoopEnabled] = useState(false);
  const [loopStart, setLoopStart] = useState(0);
  const [loopEnd, setLoopEnd] = useState(() => Math.min(3, Math.max(0, measures.length - 1)));
  const [loopStartDraft, setLoopStartDraft] = useState('1');
  const [loopEndDraft, setLoopEndDraft] = useState(() =>
    String(Math.min(4, Math.max(1, measures.length))),
  );
  const [showMixer, setShowMixer] = useState(false);
  const [lyricsEditorOpen, setLyricsEditorOpen] = useState(false);
  const [sessionLoggedMsg, setSessionLoggedMsg] = useState<string | null>(null);
  const [engine, setEngine] = useState<SongPlaybackEngine | null>(null);

  // Realtime Mic Chord & Note Scoring State
  const [autoMuteGuitar, setAutoMuteGuitar] = useState(true);
  const [showMicCalibration, setShowMicCalibration] = useState(false);
  const [inputLevelChannel] = useState(() => createMicLevelChannel(0));
  const [liveHeardChord, setLiveHeardChord] = useState<{ chordId: string; confidence: number } | null>(null);
  const [liveHeardNote, setLiveHeardNote] = useState<{ label: string; cents: number } | null>(null);
  const [lastChordFeedback, setLastChordFeedback] = useState<{
    tone: 'perfect' | 'good' | 'wrong' | 'miss';
    text: string;
  } | null>(null);
  const [barGradesState, setBarGradesState] = useState<Map<number, BarGradeSnapshot>>(() => new Map());
  const [chordSummary, setChordSummary] = useState<ChordScoringSummary | null>(null);
  const [showChordSummary, setShowChordSummary] = useState(false);
  const [isSavingScore, setIsSavingScore] = useState(false);
  const [confirmDeleteScoreId, setConfirmDeleteScoreId] = useState<string | null>(null);
  const [deletingScoreId, setDeletingScoreId] = useState<string | null>(null);
  const [savedScoreInfo, setSavedScoreInfo] = useState<{
    recordId: string;
    isNewRecord: boolean;
    autoSaved: boolean;
    fingerprint: string;
  } | null>(null);

  const engineRef = useRef<SongPlaybackEngine | null>(null);
  const micLatencyMsRef = useRef(micLatencyMs);
  micLatencyMsRef.current = micLatencyMs;
  const chordScorerRef = useRef<RealtimeChordScorer | null>(null);
  const getChordScorer = useCallback(() => {
    if (!chordScorerRef.current) {
      chordScorerRef.current = new RealtimeChordScorer({ latencyOffsetMs: micLatencyMsRef.current });
    }
    return chordScorerRef.current;
  }, []);
  const barGradesRef = useRef<Map<number, BarGradeSnapshot>>(new Map());
  const micActiveRef = useRef(mic.isActive);
  micActiveRef.current = mic.isActive;
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;
  const sensitivityRef = useRef<MicSensitivity>(micSensitivity);
  sensitivityRef.current = micSensitivity;
  const tempoPercentRef = useRef(tempoPercent);
  tempoPercentRef.current = tempoPercent;
  const capoRef = useRef(capo);
  capoRef.current = capo;
  const currentRunScoreIdRef = useRef<string | null>(null);
  const lastSavedFingerprintRef = useRef<string | null>(null);
  const savingScoreRef = useRef(false);
  const runEpochRef = useRef(0);

  const effectiveIsPlaying = audioSource === 'youtube' ? ytIsPlaying : isPlaying;
  useWakeLock(effectiveIsPlaying || mic.isActive);

  const playbackTimer = useActivePlaybackTimer({
    itemId: song.id,
    itemKind: 'song',
    title: `Play-Along: ${song.titleVi}`,
    isPlaying: effectiveIsPlaying,
  });

  // Capo-aware chord templates including common open-chord distractors so 1-chord songs discriminate cleanly
  const chordTemplates = useMemo(() => {
    const poolIds = Array.from(
      new Set([...song.requiredChordIds, 'A', 'D', 'E', 'G', 'C', 'Am', 'Em', 'Dm']),
    );
    return poolIds
      .map((id) => getChordById(id))
      .filter((c): c is NonNullable<typeof c> => Boolean(c))
      .map((c) => buildChordTemplate(c, capo));
  }, [song.requiredChordIds, capo]);
  const chordTemplatesRef = useRef(chordTemplates);
  chordTemplatesRef.current = chordTemplates;

  useEffect(() => {
    chordScorerRef.current?.setLatencyOffsetMs(micLatencyMs);
  }, [micLatencyMs]);

  const activeLoop: LoopBounds | null = useMemo(
    () => (loopEnabled ? { startBar: Math.min(loopStart, loopEnd), endBar: Math.max(loopStart, loopEnd) } : null),
    [loopEnabled, loopStart, loopEnd],
  );
  const activeLoopRef = useRef<LoopBounds | null>(activeLoop);
  activeLoopRef.current = activeLoop;

  const songHistory = useMemo(
    () => getSongScoreHistory(songScoreRecords, song.id),
    [songScoreRecords, song.id],
  );
  const songDiagnostics = useMemo(
    () => analyzeChordDiagnostics(songScoreRecords, { songId: song.id, maxRunsPerItem: 10, minAttempts: 2 }),
    [songScoreRecords, song.id],
  );
  const weakTransitionItems = useMemo(
    () =>
      songDiagnostics.weakTransitions.slice(0, 4).map((wt) => ({
        key: `${wt.fromChordId}->${wt.toChordId}`,
        fromChordId: wt.fromChordId,
        toChordId: wt.toChordId,
        chordA: wt.fromChordId,
        chordB: wt.toChordId,
        accuracyPct: wt.accuracyPct,
        hits: wt.hits,
        attempts: wt.attempts,
        failPct: wt.failPct,
        latePct: wt.latePct,
      })),
    [songDiagnostics.weakTransitions],
  );

  const buildScoreFingerprint = useCallback(
    (summary: ChordScoringSummary) =>
      `${summary.totalFinalized}:${summary.score}:${summary.accuracyPct}:${tempoPercentRef.current}:${capoRef.current}:${Boolean(activeLoopRef.current)}`,
    [],
  );

  const persistScoreForCurrentRun = useCallback(
    async (summary: ChordScoringSummary, autoSaved: boolean) => {
      if (summary.totalFinalized === 0 || savingScoreRef.current) return null;
      const fingerprint = buildScoreFingerprint(summary);
      if (lastSavedFingerprintRef.current === fingerprint && currentRunScoreIdRef.current) {
        return null;
      }

      savingScoreRef.current = true;
      setIsSavingScore(true);
      const epoch = runEpochRef.current;
      try {
        const loop = activeLoopRef.current;
        const isLoopRun = Boolean(loop);
        const runScoreId = currentRunScoreIdRef.current ?? undefined;
        const otherRuns = useAppStore
          .getState()
          .songScoreRecords.filter((r) => r.songId === song.id && r.id !== runScoreId);
        const prevBest = otherRuns.reduce((max, r) => (r.accuracyPct > max ? r.accuracyPct : max), -1);
        const effBpm = Math.round((song.bpm * tempoPercentRef.current) / 100);

        const saved = await useAppStore.getState().saveSongScoreRecord({
          id: runScoreId,
          songId: song.id,
          tempoPercent: tempoPercentRef.current,
          effectiveBpm: effBpm,
          capo: capoRef.current,
          isLoopRun,
          loopRange: loop ? { startBar: loop.startBar, endBar: loop.endBar } : undefined,
          summary,
        });

        if (runEpochRef.current !== epoch) {
          return saved;
        }

        currentRunScoreIdRef.current = saved.id;
        lastSavedFingerprintRef.current = fingerprint;
        const isNewRecord = otherRuns.length > 0 && saved.accuracyPct > prevBest;
        setSavedScoreInfo({ recordId: saved.id, isNewRecord, autoSaved, fingerprint });
        return saved;
      } finally {
        savingScoreRef.current = false;
        setIsSavingScore(false);
      }
    },
    [buildScoreFingerprint, song.bpm, song.id],
  );

  const persistScoreRef = useRef(persistScoreForCurrentRun);
  persistScoreRef.current = persistScoreForCurrentRun;

  // StrictMode-safe lifecycle: instantiate & dispose strictly inside useEffect, never during render
  useEffect(() => {
    const initialMixer = useAppStore.getState().profile.audioMixer;
    const eng = new SongPlaybackEngine(song, {
      mixer: initialMixer,
      capo: song.defaultCapo,
      onChordSlotScheduled: (evt) => {
        if (micActiveRef.current) {
          getChordScorer().registerScheduledSlot(evt);
        }
      },
      onStateChange: ({ isPlaying: playing, finished, maxRatio }) => {
        setIsPlaying(playing);
        const scorer = chordScorerRef.current;
        if (!playing && micActiveRef.current && scorer) {
          scorer.flushOnStop(eng.getCurrentAudioTime());
          const map = scorer.getBarGradeMap();
          barGradesRef.current = map;
          setBarGradesState(new Map(map));
          const summary = scorer.getSummary();
          setChordSummary(summary);
          if (finished || summary.totalFinalized >= 2) {
            setShowChordSummary(true);
          }
          const minAutoSaveSlots = Math.min(4, measures.length);
          if ((finished || maxRatio >= 0.7) && summary.totalFinalized >= minAutoSaveSlots) {
            void persistScoreRef.current(summary, true);
          }
        }
      },
    });
    engineRef.current = eng;
    setEngine(eng);

    return () => {
      eng.dispose();
      engineRef.current = null;
      setEngine(null);
    };
  }, [song, measures.length, getChordScorer]);

  useEffect(() => {
    engine?.setTempoMultiplier(tempoPercent / 100);
  }, [engine, tempoPercent]);

  useEffect(() => {
    engine?.setCapo(capo);
  }, [engine, capo]);

  useEffect(() => {
    engine?.setLoop(activeLoop);
  }, [engine, activeLoop]);

  useEffect(() => {
    // Real-band backing source: band track carries guitar/drums itself -> silence offline synth layers
    const effectiveMixer =
      audioSource === 'band'
        ? { guitar: 0, drums: 0, click: 0 }
        : mic.isActive && autoMuteGuitar
          ? { ...audioMixer, guitar: 0 }
          : audioMixer;
    engine?.setMixer(effectiveMixer);
  }, [engine, audioMixer, mic.isActive, autoMuteGuitar, audioSource]);

  // Real-band backing track element: load stream URL when source/kind/song/speed changes
  useEffect(() => {
    const bandEl = bandAudioRef.current;
    if (!bandEl) return;
    if (audioSource !== 'band') {
      bandEl.pause();
      bandEl.removeAttribute('src');
      bandEl.load();
      return;
    }
    if (!bandStreamUrl) return;
    bandEl.src = bandStreamUrl;
    bandEl.playbackRate = bandSpeed;
    bandEl.volume = 0.9;
  }, [audioSource, bandStreamUrl, bandSpeed]);

  // Mirror engine play/pause state onto the real-band <audio> element
  useEffect(() => {
    if (audioSource !== 'band') return;
    const bandEl = bandAudioRef.current;
    if (!bandEl) return;
    if (isPlaying) {
      void bandEl.play().catch(() => undefined);
    } else {
      bandEl.pause();
    }
  }, [audioSource, isPlaying]);

  // Realtime Mic DSP loop (~25Hz chromagram + YIN note hint + RMS meter)
  useEffect(() => {
    if (!mic.isActive) {
      inputLevelChannel.setLevel(0);
      setLiveHeardChord(null);
      setLiveHeardNote(null);
      return;
    }

    let rafId = 0;
    let lastDspAt = 0;
    let lastMeterAt = 0;
    let lastChordAt = 0;
    let lastNoteAt = 0;
    let lastShownChordId: string | null = null;
    let lastShownNoteLabel: string | null = null;

    const tick = (now: number) => {
      if (now - lastDspAt >= 40) {
        lastDspAt = now;
        const session = mic.sessionRef.current;
        if (!session) return;

        session.analyser.getFloatTimeDomainData(session.timeDomainBuffer);
        session.analyser.getFloatFrequencyData(session.frequencyBuffer);

        const rms = computeRms(session.timeDomainBuffer);
        const minRms = sensitivityToMinRms(sensitivityRef.current);
        const minEnergy = sensitivityToMinChromaEnergy(sensitivityRef.current);

        if (now - lastMeterAt >= 75) {
          lastMeterAt = now;
          inputLevelChannel.setLevel(computeInputMeterLevel(rms));
        }

        const chordMatch =
          rms >= minRms * 0.85
            ? matchChordFromDbSpectrum(
                session.frequencyBuffer,
                session.sampleRate,
                session.analyser.fftSize,
                chordTemplatesRef.current,
                {
                  minConfidence: 0.72,
                  minMargin: 0.03,
                  minEnergy,
                },
              )
            : null;

        if (chordMatch) {
          lastChordAt = now;
          if (chordMatch.chordId !== lastShownChordId) {
            lastShownChordId = chordMatch.chordId;
            setLiveHeardChord({ chordId: chordMatch.chordId, confidence: chordMatch.confidence });
          }
        } else if (lastShownChordId !== null && now - lastChordAt > 900) {
          lastShownChordId = null;
          setLiveHeardChord(null);
        }

        const pitch = detectPitchYIN(session.timeDomainBuffer, session.sampleRate, { minRms });
        if (pitch) {
          lastNoteAt = now;
          const info = frequencyToPitchInfo(pitch.frequency);
          if (info.label !== lastShownNoteLabel) {
            lastShownNoteLabel = info.label;
            setLiveHeardNote({ label: info.label, cents: info.cents });
          }
        } else if (lastShownNoteLabel !== null && now - lastNoteAt > 800) {
          lastShownNoteLabel = null;
          setLiveHeardNote(null);
        }

        if (isPlayingRef.current && engineRef.current) {
          const scorer = getChordScorer();
          const res = scorer.feedChordFrame({
            audioTime: engineRef.current.getCurrentAudioTime(),
            match: chordMatch,
            rms,
          });
          if (res.changed) {
            const map = scorer.getBarGradeMap();
            barGradesRef.current = map;
            setBarGradesState(new Map(map));
            setChordSummary(scorer.getSummary());
            if (res.latestSlot) {
              setLastChordFeedback(formatChordSlotFeedback(res.latestSlot));
            }
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [mic.isActive, mic.sessionRef, inputLevelChannel, getChordScorer]);

  const resetChordScoring = useCallback(() => {
    runEpochRef.current += 1;
    currentRunScoreIdRef.current = null;
    lastSavedFingerprintRef.current = null;
    const scorer = getChordScorer();
    scorer.reset();
    barGradesRef.current = new Map();
    setBarGradesState(new Map());
    setChordSummary(scorer.getSummary());
    setLastChordFeedback(null);
    setShowChordSummary(false);
    setSavedScoreInfo(null);
  }, [getChordScorer]);

  const handleToggleMicScoring = useCallback(async () => {
    if (mic.isActive) {
      if (isPlayingRef.current && engineRef.current && chordScorerRef.current) {
        const scorer = chordScorerRef.current;
        scorer.flushOnStop(engineRef.current.getCurrentAudioTime());
        const map = scorer.getBarGradeMap();
        barGradesRef.current = map;
        setBarGradesState(new Map(map));
        const summary = scorer.getSummary();
        setChordSummary(summary);
        if (summary.totalFinalized >= 2) {
          setShowChordSummary(true);
        }
      }
      mic.stop();
      return;
    }
    const session = await mic.start();
    if (!session) return;
    resetChordScoring();
  }, [mic, resetChordScoring]);

  const handleSwitchAudioSource = useCallback((nextSource: SongAudioSource) => {
    if (nextSource === audioSource) return;
    if (nextSource === 'youtube') {
      engineRef.current?.pause();
      setIsCountIn(false);
    } else {
      ytControllerRef.current?.pause();
      setYtIsPlaying(false);
      setIsCountIn(false);
    }
    if (nextSource === 'band') {
      // Band backing takes over the timeline; stop offline synth scheduler cleanly
      engineRef.current?.pause();
    }
    if (nextSource !== 'band') {
      const el = bandAudioRef.current;
      if (el) {
        el.pause();
        el.removeAttribute('src');
        el.load?.();
      }
    }
    setAudioSource(nextSource);
  }, [audioSource]);

  const handleYouTubeControllerChange = useCallback((ctrl: YouTubeVocalController | null) => {
    ytControllerRef.current = ctrl;
  }, []);

  const handleTogglePlay = useCallback(async () => {
    if (audioSource === 'youtube') {
      const ctrl = ytControllerRef.current;
      if (!ctrl || !ctrl.isReady()) return;
      if (ytIsPlaying) {
        ctrl.pause();
      } else {
        ctrl.play();
      }
      return;
    }
    const eng = engineRef.current;
    if (!eng) return;
    if (isPlaying) {
      eng.pause();
      bandAudioRef.current?.pause();
    } else {
      setShowChordSummary(false);
      // Real-band backing track plays straight into the song timeline (no synthetic count-in)
      await eng.play(audioSource === 'band' ? false : true);
      if (audioSource === 'band') {
        const bandEl = bandAudioRef.current;
        if (bandEl) {
          void bandEl.play().catch(() => undefined);
        }
      }
    }
  }, [audioSource, ytIsPlaying, isPlaying]);

  // Real-band backing track -> map 0-based bar index to absolute seconds in the band stream
  const bandBarStartSeconds = useCallback(
    (barIndex: number): number => {
      const tempoMult = tempoPercentRef.current / 100;
      const measurePatterns: StrummingPattern[] = [];
      const upto = Math.min(Math.max(0, barIndex), measures.length);
      for (let i = 0; i < upto; i += 1) {
        const m = measures[i];
        const p =
          m.strummingPatternId && m.strummingPatternId !== pattern.id
            ? getStrummingPatternById(m.strummingPatternId)
            : pattern;
        measurePatterns.push(p);
      }
      let acc = 0;
      for (const p of measurePatterns) {
        acc += getBarDurationSeconds({
          bpm: song.bpm,
          tempoMultiplier: tempoMult,
          beatsPerBar: p.beatsPerBar,
          subdivision: p.subdivision,
          shuffleRatio: p.shuffleRatio,
        });
      }
      return acc;
    },
    [measures, pattern, song.bpm],
  );

  const handleRestart = useCallback(async () => {
    const startBar = activeLoop ? activeLoop.startBar : 0;
    if (audioSource === 'youtube') {
      const ctrl = ytControllerRef.current;
      if (!ctrl || !ctrl.isReady()) return;
      setActiveBarIndex(startBar);
      setIsCountIn(false);
      ctrl.seekToBar(startBar);
      ctrl.play();
      return;
    }
    const eng = engineRef.current;
    if (!eng) return;
    eng.stop(true);
    if (mic.isActive) {
      resetChordScoring();
    }
    setActiveBarIndex(startBar);
    // Real-band backing plays straight into the song timeline (no synthetic count-in)
    await eng.play(audioSource === 'band' ? false : true);
    if (audioSource === 'band') {
      const bandEl = bandAudioRef.current;
      if (bandEl && bandStreamUrl) {
        bandEl.currentTime = bandBarStartSeconds(startBar);
        void bandEl.play().catch(() => undefined);
      }
    }
  }, [audioSource, activeLoop, mic.isActive, resetChordScoring, bandBarStartSeconds, bandStreamUrl]);

  const handleLogScoredSong = useCallback(async () => {
    const sc = chordScorerRef.current?.getSummary();
    if (!sc || sc.totalFinalized === 0) return;

    const saved = await persistScoreForCurrentRun(sc, false);
    if (!saved) return;
    setSessionLoggedMsg(`Đã lưu kết quả chấm Micro (${sc.accuracyPct}% chính xác) vào lịch sử bài này!`);
  }, [persistScoreForCurrentRun]);

  const handleConfirmDeleteScore = useCallback(
    async (recordId: string) => {
      if (deletingScoreId) return;
      setDeletingScoreId(recordId);
      try {
        await deleteSongScoreRecord(recordId);
        setConfirmDeleteScoreId((curr) => (curr === recordId ? null : curr));
        if (currentRunScoreIdRef.current === recordId) {
          currentRunScoreIdRef.current = null;
          lastSavedFingerprintRef.current = null;
          setSavedScoreInfo(null);
        }
      } finally {
        setDeletingScoreId(null);
      }
    },
    [deleteSongScoreRecord, deletingScoreId],
  );

  const handleToggleLyrics = useCallback(() => {
    void setShowLyrics(!showLyrics);
  }, [showLyrics, setShowLyrics]);

  const handleSeekToBar = useCallback((barIndex: number) => {
    if (audioSource === 'youtube') {
      ytControllerRef.current?.seekToBar(barIndex);
    } else {
      if (micActiveRef.current && isPlayingRef.current) {
        chordScorerRef.current?.markDiscontinuity();
      }
      engineRef.current?.seekToBar(barIndex);
      if (audioSource === 'band') {
        const bandEl = bandAudioRef.current;
        if (bandEl && bandStreamUrl) {
          bandEl.currentTime = bandBarStartSeconds(barIndex);
          if (isPlayingRef.current) {
            void bandEl.play().catch(() => undefined);
          }
        }
      }
    }
    setActiveBarIndex(barIndex);
    setIsCountIn(false);
  }, [audioSource, bandBarStartSeconds, bandStreamUrl]);

  // Keep real-band element position in sync with engine timeline (covers A-B loop + drift)
  useEffect(() => {
    if (audioSource !== 'band' || !effectiveIsPlaying) return;
    let lastBarIndex = -1;
    const id = setInterval(() => {
      const bandEl = bandAudioRef.current;
      const eng = engineRef.current;
      const snap = eng?.getVisualSnapshot();
      if (!bandEl || !snap) return;
      const barIdx = Math.max(0, Math.floor(snap.barFloat));
      if (barIdx !== lastBarIndex) {
        lastBarIndex = barIdx;
        const target = bandBarStartSeconds(barIdx);
        if (Math.abs(bandEl.currentTime - target) > 0.05) {
          try {
            bandEl.currentTime = target;
          } catch {
            // transient media-element seek failure; next tick will retry
          }
        }
      }
    }, 120);
    return () => clearInterval(id);
  }, [audioSource, effectiveIsPlaying, bandBarStartSeconds]);

  // Hands-free desktop shortcuts: Space (play/pause), R (restart), L (loop), C (lyrics), M (mic), Up/Down (tempo)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (lyricsEditorOpen) return;
      if (shouldIgnoreGlobalShortcut(e)) return;
      const tempoStep = audioSource === 'youtube' ? 25 : 5;
      if (e.code === 'Space') {
        e.preventDefault();
        void handleTogglePlay();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        void handleRestart();
      } else if (e.key === 'l' || e.key === 'L') {
        e.preventDefault();
        setLoopEnabled((v) => !v);
      } else if (e.key === 'c' || e.key === 'C') {
        e.preventDefault();
        handleToggleLyrics();
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        void handleToggleMicScoring();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setTempoPercent((t) => Math.min(125, t + tempoStep));
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setTempoPercent((t) => Math.max(50, t - tempoStep));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [audioSource, handleTogglePlay, handleRestart, handleToggleLyrics, handleToggleMicScoring, lyricsEditorOpen]);

  const activeTimeline: VisualTimelineSource | null =
    audioSource === 'youtube' ? (ytTimeline ?? engine) : engine;

  // Keep Grid mode highlighted bar synced during playback too (both Synth and YouTube!)
  useEffect(() => {
    if (!effectiveIsPlaying) {
      setIsCountIn(false);
      return;
    }
    if (viewMode !== 'grid') return;
    const id = setInterval(() => {
      const snap = activeTimeline?.getVisualSnapshot();
      if (snap) {
        setActiveBarIndex(snap.currentBarIndex);
        setIsCountIn(snap.isCountIn);
        setCountInBeat(snap.countInBeat);
      }
    }, 120);
    return () => clearInterval(id);
  }, [viewMode, effectiveIsPlaying, activeTimeline]);

  const handleActiveBarChange = useCallback((barIdx: number, countIn: boolean, beat: number) => {
    setActiveBarIndex(barIdx);
    setIsCountIn(countIn);
    setCountInBeat(beat);
  }, []);

  const currentMeasure = measures[activeBarIndex] ?? measures[0];
  const nextMeasure = measures[activeBarIndex + 1] ?? null;
  const activeChord = getChordById(currentMeasure.chordId);
  const nextChord = nextMeasure ? getChordById(nextMeasure.chordId) : null;
  const effectiveBpm =
    audioSource === 'youtube'
      ? Math.round((resolvedYouTubeTrack?.syncBpm ?? song.bpm) * ytPlaybackRate)
      : Math.round((song.bpm * tempoPercent) / 100);

  const isImportedJustinSong = isJustinReSongId(song.id);
  const backPath = isImportedJustinSong ? '/song' : '/songs';
  const backLabel = isImportedJustinSong
    ? `Tab Song · Grade ${song.grade}`
    : `Kho bài hát · Grade ${song.grade}`;

  return (
    <div className="space-y-5">
      {/* Real-band backing track audio element (BandFull = band+vocals | BandNoVocals = real band) */}
      <audio
        ref={bandAudioRef}
        preload="none"
        className="hidden"
        aria-hidden="true"
        data-testid="band-backing-audio"
      />

      {/* Top Song Meta & Mode Switch */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <Link
            to={backPath}
            className="inline-flex min-h-8 items-center gap-1 text-xs font-semibold text-[var(--text-secondary)] no-underline hover:text-[var(--accent-primary)]"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            <span>{backLabel}</span>
          </Link>
          <h1 className="truncate text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
            {song.titleVi}
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">
            {song.artist ? `${song.artist} · ` : ''}
            {song.genres && song.genres.length > 0 ? `${song.genres.join(', ')} · ` : ''}
            {pattern.nameVi} · Giọng gốc {song.key}
            {capo > 0 ? ` · Capo ngăn ${capo} (vang giọng ${transposeChordSymbol(song.key, capo)})` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={showLyrics}
            onClick={handleToggleLyrics}
            title={showLyrics ? 'Tắt lời bài hát (phím C)' : 'Bật lời bài hát (phím C)'}
            className={`inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border px-3.5 text-xs font-bold transition-colors ${
              showLyrics
                ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                : 'border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <MicrophoneStage
              size={16}
              weight={showLyrics ? 'fill' : 'regular'}
              className={showLyrics ? 'text-[var(--accent-primary)]' : ''}
              aria-hidden="true"
            />
            <span>{showLyrics ? 'Lời: Bật (C)' : 'Lời: Tắt (C)'}</span>
          </button>

          <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-0.5">
            <button
              type="button"
              aria-pressed={viewMode === 'highway'}
              onClick={() => setViewMode('highway')}
              className={`inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-md px-3 text-xs font-bold transition-colors ${
                viewMode === 'highway'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              <Waves size={16} aria-hidden="true" />
              <span>Chord Highway</span>
            </button>
            <button
              type="button"
              aria-pressed={viewMode === 'grid'}
              onClick={() => setViewMode('grid')}
              className={`inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-md px-3 text-xs font-bold transition-colors ${
                viewMode === 'grid'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              <GridFour size={16} aria-hidden="true" />
              <span>Grid cả bài</span>
            </button>
          </div>
        </div>
      </header>

      {/* Dual Audio Source Bar: Offline Synth Backing vs Real Singer Vocals (YouTube) */}
      <div
        role="region"
        aria-label="Chọn nguồn âm thanh phát bài hát"
        className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5"
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-[var(--text-secondary)]">Nguồn nhạc:</span>
          <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-0.5">
            <button
              type="button"
              aria-pressed={audioSource === 'synth'}
              onClick={() => handleSwitchAudioSource('synth')}
              className={`inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-md px-3 text-xs font-bold transition-colors ${
                audioSource === 'synth'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <MusicNotes size={15} weight={audioSource === 'synth' ? 'fill' : 'regular'} aria-hidden="true" />
              <span>Nhạc đệm Synth (Offline)</span>
            </button>
            <button
              type="button"
              aria-pressed={audioSource === 'youtube'}
              onClick={() => handleSwitchAudioSource('youtube')}
              className={`inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-md px-3 text-xs font-bold transition-colors ${
                audioSource === 'youtube'
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <YoutubeLogo size={16} weight={audioSource === 'youtube' ? 'fill' : 'regular'} aria-hidden="true" />
              <span>Giọng ca sĩ (YouTube)</span>
            </button>
            <button
              type="button"
              aria-pressed={audioSource === 'band'}
              onClick={() => handleSwitchAudioSource('band')}
              className={`inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-md px-3 text-xs font-bold transition-colors ${
                audioSource === 'band'
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <SpeakerHigh size={15} weight={audioSource === 'band' ? 'fill' : 'regular'} aria-hidden="true" />
              <span>Real-Band Backing Track</span>
            </button>
          </div>
        </div>

        <span className="text-xs text-[var(--text-secondary)]">
          {audioSource === 'band' ? (
            bandBackingTrack ? (
              bandBackingTrack.streamType === 'BandFull'
                ? 'Real-band vocal track đã sẵn (Band + Giọng ca) — dùng cho Vocal Track.'
                : 'Real-band backing track đã sẵn (Band thuần, bạn tự hát / tự chơi).'
            ) : (
              'Chưa có Real-Band backing track cho bài này — đang dùng Nhạc đệm Synth (Offline).'
            )
          ) : resolvedYouTubeTrack ? (
            resolvedYouTubeTrack.isCustom
              ? 'Đã gắn link YouTube cá nhân'
              : `Có sẵn bản gốc: ${resolvedYouTubeTrack.artistLabel}`
          ) : (
            'Chưa gắn video — bấm Giọng ca sĩ (YouTube) để dán link bất kỳ'
          )}
        </span>
      </div>

      {/* Real-Band Backing Track controls (source === 'band') */}
      {audioSource === 'band' && (
        <section
          role="region"
          aria-label="Cấu hình Real-Band Backing Track"
          className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-[var(--text-secondary)]">Loại track:</span>
            <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-0.5">
              <button
                type="button"
                aria-pressed={bandTrackKind === 'backing'}
                disabled={!bandHasTrack}
                onClick={() => setBandTrackKind('backing')}
                className={`inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-md px-3 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                  bandTrackKind === 'backing'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span>Real-Band Backing (Band, không MC)</span>
              </button>
              <button
                type="button"
                aria-pressed={bandTrackKind === 'vocal'}
                disabled={!bandHasTrack}
                onClick={() => setBandTrackKind('vocal')}
                className={`inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-md px-3 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                  bandTrackKind === 'vocal'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span>Vocal (Band + Giọng ca)</span>
              </button>
            </div>
          </div>

          {bandBackingTrack && bandVariant && bandBackingTrack.variants.length > 1 ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-[var(--text-secondary)]">Tốc độ:</span>
              <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-0.5">
                {bandBackingTrack.variants.map((v) => (
                  <button
                    key={v.speed}
                    type="button"
                    aria-pressed={bandSpeed === v.speed}
                    onClick={() => setBandSpeed(v.speed)}
                    className={`inline-flex min-h-10 cursor-pointer items-center rounded-md px-2.5 text-xs font-bold transition-colors ${
                      bandSpeed === v.speed
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span className="font-mono-num">{v.speed}×</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </section>
      )}

      {/* Embedded YouTube Vocal Player & Sync Calibration Dock */}
      {audioSource === 'youtube' && (
        <YouTubeVocalDock
          song={song}
          totalBars={measures.length}
          measures={measures}
          pattern={pattern}
          track={resolvedYouTubeTrack}
          hasBuiltInTrack={Boolean(builtInYouTubeTrack)}
          tempoPercent={tempoPercent}
          loop={activeLoop}
          onTimelineChange={setYtTimeline}
          onControllerChange={handleYouTubeControllerChange}
          onPlayingChange={setYtIsPlaying}
          onPlaybackRateChange={setYtPlaybackRate}
          onSaveTrack={(nextTrack) => void setCustomYouTubeTrack(song.id, nextTrack)}
          onSwitchToSynth={() => handleSwitchAudioSource('synth')}
        />
      )}

      {/* Mic Permission Error Alert */}
      {mic.errorVi && (
        <div
          role="alert"
          className="rounded-xl border border-[var(--status-danger)] bg-[var(--status-danger-soft)] p-3 text-sm text-[var(--text-primary)]"
        >
          {mic.errorVi}
        </div>
      )}

      {/* Realtime Mic Chord & Note Scoring HUD */}
      {mic.isActive && (
        <section
          aria-label="Bảng chấm nhạc thời gian thực qua Micro"
          className="space-y-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] p-3.5 sm:p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[var(--status-intune)]">
                <Microphone size={15} weight="fill" aria-hidden="true" />
                <span>Micro đang chấm bài realtime</span>
              </span>
              {audioSource === 'youtube' && (
                <span className="rounded bg-[var(--status-warn-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--status-warn)]">
                  Đang phát YouTube: Micro vẫn nhận hợp âm bạn bấm, chấm điểm từng ô nhịp dùng ở chế độ Synth
                </span>
              )}
              {capo > 0 && (
                <span className="font-mono-num rounded bg-[var(--accent-secondary-soft)] px-2 py-0.5 text-[11px] font-bold text-[var(--accent-secondary)]">
                  Capo +{capo} (tự dịch cao độ)
                </span>
              )}
              {autoMuteGuitar && (
                <span className="rounded bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)]">
                  Đang tắt đàn đệm (tránh lọt loa)
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <LiveMicLevelBar channel={inputLevelChannel} />
              <button
                type="button"
                aria-expanded={showMicCalibration}
                onClick={() => setShowMicCalibration((v) => !v)}
                className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                  showMicCalibration
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                    : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                }`}
              >
                <SlidersHorizontal size={14} aria-hidden="true" />
                <span>Tùy chỉnh Micro</span>
              </button>
            </div>
          </div>

          {showMicCalibration && (
            <MicCalibrationPanel
              sensitivity={micSensitivity}
              latencyMs={micLatencyMs}
              autoMuteGuitar={autoMuteGuitar}
              muteLabel="Tự tắt đàn guitar đệm khi chấm (chỉ giữ trống/bass/click để tránh lọt loa)"
              onChangeSensitivity={(val) => void updateProfile({ micSensitivity: val })}
              onChangeLatencyMs={(val) => void updateProfile({ micLatencyMs: val })}
              onToggleAutoMuteGuitar={setAutoMuteGuitar}
            />
          )}

          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2">
              <div className="text-[11px] font-semibold text-[var(--text-secondary)]">Đang nghe</div>
              <div className="mt-0.5 flex flex-wrap items-baseline gap-2 text-base font-extrabold text-[var(--text-primary)]">
                {liveHeardChord ? (
                  <>
                    <span className="font-mono-num text-[var(--accent-primary)]">{liveHeardChord.chordId}</span>
                    <span className="font-mono-num text-xs font-semibold text-[var(--text-secondary)]">
                      {Math.round(liveHeardChord.confidence * 100)}%
                    </span>
                  </>
                ) : liveHeardNote ? (
                  <span className="font-mono-num">
                    {liveHeardNote.label}{' '}
                    <span className="text-xs font-semibold text-[var(--text-secondary)]">
                      ({liveHeardNote.cents > 0 ? `+${liveHeardNote.cents}` : liveHeardNote.cents}¢)
                    </span>
                  </span>
                ) : (
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">Đang lắng nghe…</span>
                )}
                {liveHeardChord && liveHeardNote && (
                  <span className="font-mono-num text-[11px] font-semibold text-[var(--text-secondary)]">
                    · Nốt {liveHeardNote.label}
                  </span>
                )}
              </div>
            </div>

            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2">
              <div className="text-[11px] font-semibold text-[var(--text-secondary)]">Độ chính xác</div>
              <div className="font-mono-num mt-0.5 text-lg font-extrabold text-[var(--status-intune)]">
                {chordSummary && chordSummary.totalFinalized > 0 ? `${chordSummary.accuracyPct}%` : '—'}
              </div>
            </div>

            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2">
              <div className="text-[11px] font-semibold text-[var(--text-secondary)]">Chuỗi chuẩn</div>
              <div className="font-mono-num mt-0.5 flex items-center gap-1 text-lg font-extrabold text-[var(--accent-primary)]">
                <Flame size={17} weight="fill" aria-hidden="true" />
                <span>{chordSummary?.currentStreak ?? 0}</span>
                {chordSummary && chordSummary.bestStreak > 0 && (
                  <span className="ml-1 text-[11px] font-semibold text-[var(--text-secondary)]">
                    (Max {chordSummary.bestStreak})
                  </span>
                )}
              </div>
            </div>

            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2">
              <div className="text-[11px] font-semibold text-[var(--text-secondary)]">Chuẩn / Đạt / Lỡ</div>
              <div className="font-mono-num mt-0.5 flex items-center gap-2 text-sm font-extrabold">
                <span className="text-[var(--status-intune)]">{chordSummary?.perfectCount ?? 0}</span>
                <span className="text-[var(--text-secondary)]">/</span>
                <span className="text-[var(--status-warn)]">{chordSummary?.goodCount ?? 0}</span>
                <span className="text-[var(--text-secondary)]">/</span>
                <span className="text-[var(--status-danger)]">
                  {(chordSummary?.wrongCount ?? 0) + (chordSummary?.missCount ?? 0)}
                </span>
              </div>
            </div>
          </div>

          <div aria-live="polite" className="text-xs">
            {lastChordFeedback ? (
              <span
                className={`inline-flex items-center rounded-md px-2.5 py-1 font-bold ${
                  lastChordFeedback.tone === 'perfect'
                    ? 'bg-[var(--status-intune-soft)] text-[var(--status-intune)]'
                    : lastChordFeedback.tone === 'good'
                      ? 'bg-[var(--status-warn-soft)] text-[var(--status-warn)]'
                      : 'bg-[var(--status-danger-soft)] text-[var(--status-danger)]'
                }`}
              >
                {lastChordFeedback.text}
              </span>
            ) : (
              <span className="text-[var(--text-secondary)]">
                {isPlaying
                  ? 'Hãy quạt hoặc rải hợp âm đúng khi ô nhịp chạm vạch cam trên Chord Highway!'
                  : 'Bấm "Phát (Space)" để nhạc chạy và chấm hợp âm realtime theo từng ô nhịp.'}
              </span>
            )}
          </div>
        </section>
      )}

      {/* Main Visual Stage: 60fps Chord Highway (+ Optional Synced Lyrics) OR Clickable Full-Song Grid */}
      {viewMode === 'highway' ? (
        <div className="space-y-3">
          {activeTimeline ? (
            <ChordHighwayCanvas
              engine={activeTimeline}
              measures={measures}
              pattern={pattern}
              capo={capo}
              loop={activeLoop}
              theme={theme}
              isPlaying={effectiveIsPlaying}
              activeBarIndex={activeBarIndex}
              syncKey={
                resolvedYouTubeTrack
                  ? `${resolvedYouTubeTrack.offsetSeconds}:${resolvedYouTubeTrack.syncBpm}:${resolvedYouTubeTrack.wrapProgression}`
                  : ''
              }
              barGradesRef={barGradesRef}
              onActiveBarChange={handleActiveBarChange}
            />
          ) : (
            <div className="h-[196px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)]" />
          )}

          {showLyrics && (
            <SongLyricsPanel
              lyrics={resolvedLyrics}
              activeBarIndex={activeBarIndex}
              isPlaying={effectiveIsPlaying}
              isCountIn={isCountIn}
              countInBeat={countInBeat}
              capo={capo}
              loop={activeLoop}
              onSeekToBar={handleSeekToBar}
              onOpenEditor={() => setLyricsEditorOpen(true)}
              onHideLyrics={() => void setShowLyrics(false)}
            />
          )}
        </div>
      ) : (
        <SongGridView
          song={song}
          activeBarIndex={activeBarIndex}
          activeLoop={activeLoop}
          resolvedLyrics={resolvedLyrics}
          barGradesState={barGradesState}
          showLyrics={showLyrics}
          onSeekToBar={handleSeekToBar}
          onOpenEditor={() => setLyricsEditorOpen(true)}
        />
      )}

      {/* End-of-Run Play-Along Mic Scoring Summary */}
      {showChordSummary && chordSummary && chordSummary.totalFinalized > 0 && (
        <SongScoreSummaryCard
          chordSummary={chordSummary}
          tempoPercent={tempoPercent}
          effectiveBpm={effectiveBpm}
          currentStars={currentStars}
          isCurrentRunSaved={
            savedScoreInfo !== null &&
            savedScoreInfo.fingerprint === buildScoreFingerprint(chordSummary)
          }
          isSavingScore={isSavingScore}
          savedScoreInfo={savedScoreInfo}
          onClose={() => setShowChordSummary(false)}
          onRestart={() => void handleRestart()}
          onSaveMasteryStars={(stars) => void setSongMastery(song.id, stars)}
          onSaveRun={() => void handleLogScoredSong()}
        />
      )}

      {/* Auto Playback Timer & Completion Checkmark Counter */}
      <SongPracticeTrackerBar
        itemId={song.id}
        itemKind="song"
        itemTitle={song.titleVi}
        isPlaying={effectiveIsPlaying}
        sessionElapsedSeconds={playbackTimer.sessionElapsedSeconds}
        todayTotalSeconds={playbackTimer.todayTotalSeconds}
      />

      {/* Transport Bar + Tempo + Capo + Loop + Mic + Mixer */}
      <section
        aria-label="Bảng điều khiển trình phát Play-Along"
        className="space-y-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleTogglePlay()}
              className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-6 text-base font-bold text-[var(--accent-on-primary)] transition-colors hover:bg-[var(--accent-primary-hover)]"
            >
              {effectiveIsPlaying ? (
                <>
                  <Pause size={20} weight="fill" aria-hidden="true" />
                  <span>Tạm dừng</span>
                </>
              ) : (
                <>
                  <Play size={20} weight="fill" aria-hidden="true" />
                  <span>Phát (Space)</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => void handleRestart()}
              aria-label="Chơi lại từ đầu (phím R)"
              title="Chơi lại từ đầu (R)"
              className="inline-flex h-12 w-12 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
            >
              <ArrowClockwise size={20} aria-hidden="true" />
            </button>

            <button
              type="button"
              aria-pressed={mic.isActive}
              onClick={() => void handleToggleMicScoring()}
              className={`inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-lg border px-4 text-xs font-bold transition-colors ${
                mic.isActive
                  ? 'border-[var(--status-intune)] bg-[var(--status-intune-soft)] text-[var(--status-intune)]'
                  : 'border-[var(--accent-secondary)] bg-[var(--accent-secondary-soft)] text-[var(--accent-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]'
              }`}
            >
              {mic.isActive ? (
                <>
                  <MicrophoneSlash size={17} weight="bold" aria-hidden="true" />
                  <span>Tắt chấm Micro (M)</span>
                </>
              ) : (
                <>
                  <Microphone size={17} weight="fill" aria-hidden="true" />
                  <span>Chấm nhạc Micro (M)</span>
                </>
              )}
            </button>
          </div>

          {/* Tempo Slider (50% - 125%; snaps cleanly to 25% steps in YouTube mode) */}
          <div className="flex flex-1 min-w-52 max-w-sm items-center gap-3">
            <label htmlFor="song-tempo-slider" className="shrink-0 text-xs font-bold text-[var(--text-secondary)]">
              Tốc độ
            </label>
            <input
              id="song-tempo-slider"
              type="range"
              min={50}
              max={125}
              step={audioSource === 'youtube' ? 25 : 5}
              value={audioSource === 'youtube' ? Math.round(tempoPercent / 25) * 25 : tempoPercent}
              onChange={(e) => setTempoPercent(Number(e.target.value))}
              className="flex-1 cursor-pointer"
            />
            <span className="font-mono-num shrink-0 text-sm font-extrabold text-[var(--text-primary)]">
              {audioSource === 'youtube' ? `${Math.round(ytPlaybackRate * 100)}%` : `${tempoPercent}%`} ({effectiveBpm})
            </span>
          </div>

          {/* Loop, Capo & Mixer Triggers */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={loopEnabled}
              onClick={() => setLoopEnabled((v) => !v)}
              className={`inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-xs font-bold transition-colors ${
                loopEnabled
                  ? 'border-[var(--accent-secondary)] bg-[var(--accent-secondary)] text-white'
                  : 'border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--text-primary)]'
              }`}
            >
              <Repeat size={16} aria-hidden="true" />
              <span>Lặp A–B (L)</span>
            </button>

            <div className="flex items-center gap-1.5">
              <label htmlFor="song-capo-select" className="text-xs font-bold text-[var(--text-secondary)]">
                Capo
              </label>
              <select
                id="song-capo-select"
                value={capo}
                onChange={(e) => setCapo(Number(e.target.value))}
                className="font-mono-num min-h-11 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-2.5 text-xs font-bold text-[var(--text-primary)]"
              >
                {[0, 1, 2, 3, 4, 5, 6, 7].map((c) => (
                  <option key={c} value={c}>
                    {c === 0 ? 'Không' : `Ngăn ${c}`}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              aria-expanded={showMixer}
              onClick={() => setShowMixer((v) => !v)}
              className={`inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-xs font-bold transition-colors ${
                showMixer
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                  : 'border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--text-primary)]'
              }`}
            >
              <SlidersHorizontal size={16} aria-hidden="true" />
              <span>Mixer</span>
            </button>
          </div>
        </div>

        {/* Loop A-B Bar Pickers when Loop is ON */}
        {loopEnabled && (
          <div className="flex flex-wrap items-center gap-4 border-t border-[var(--border-subtle)] pt-3 text-sm">
            <span className="font-semibold text-[var(--accent-secondary)]">Vòng lặp đoạn khó:</span>
            <label className="flex items-center gap-2">
              <span className="text-xs text-[var(--text-secondary)]">Từ ô nhịp</span>
              <input
                type="number"
                min={1}
                max={measures.length}
                value={loopStartDraft}
                onChange={(e) => {
                  const raw = e.target.value;
                  setLoopStartDraft(raw);
                  const parsed = Number.parseInt(raw, 10);
                  if (Number.isFinite(parsed) && parsed >= 1 && parsed <= measures.length) {
                    setLoopStart(parsed - 1);
                  }
                }}
                onBlur={() => {
                  const parsed = Number.parseInt(loopStartDraft, 10);
                  const clamped = Number.isFinite(parsed)
                    ? Math.max(1, Math.min(measures.length, parsed))
                    : loopStart + 1;
                  setLoopStart(clamped - 1);
                  setLoopStartDraft(String(clamped));
                }}
                className="font-mono-num min-h-10 w-16 rounded-md border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-2 text-center font-bold"
              />
            </label>
            <label className="flex items-center gap-2">
              <span className="text-xs text-[var(--text-secondary)]">Đến ô nhịp</span>
              <input
                type="number"
                min={1}
                max={measures.length}
                value={loopEndDraft}
                onChange={(e) => {
                  const raw = e.target.value;
                  setLoopEndDraft(raw);
                  const parsed = Number.parseInt(raw, 10);
                  if (Number.isFinite(parsed) && parsed >= 1 && parsed <= measures.length) {
                    setLoopEnd(parsed - 1);
                  }
                }}
                onBlur={() => {
                  const parsed = Number.parseInt(loopEndDraft, 10);
                  const clamped = Number.isFinite(parsed)
                    ? Math.max(1, Math.min(measures.length, parsed))
                    : loopEnd + 1;
                  setLoopEnd(clamped - 1);
                  setLoopEndDraft(String(clamped));
                }}
                className="font-mono-num min-h-10 w-16 rounded-md border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-2 text-center font-bold"
              />
            </label>
          </div>
        )}

        {/* Independent Mixer Panel */}
        {showMixer && (
          <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-3">
            {mic.isActive && autoMuteGuitar && (
              <p className="text-xs text-[var(--status-warn)]">
                Kênh <strong>Đàn guitar đệm</strong> đang tạm tắt để tránh tiếng loa lọt vào Micro. Bỏ chọn mục tự tắt trong <strong>Tùy chỉnh Micro</strong> nếu bạn đang đeo tai nghe.
              </p>
            )}
            <AudioMixerControls
              mixer={audioMixer}
              onChangeMixer={(patch) => void setMixer(patch)}
              compactLabelGap
            />
          </div>
        )}
      </section>

      {/* Active Chord -> Upcoming Chord Music-Stand Companion + Tip & Mastery */}
      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <section
          aria-label="Sơ đồ hợp âm hiện tại và kế tiếp"
          className="flex flex-wrap items-center justify-around gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
        >
          {activeChord && (
            <div className="flex flex-col items-center">
              <span className="mb-1 text-xs font-bold text-[var(--accent-primary)]">Đang chơi (Ô #{activeBarIndex + 1})</span>
              <ChordDiagram
                chord={activeChord}
                size="lg"
                leftHanded={leftHanded}
                capo={capo}
                showStrumButton
              />
            </div>
          )}

          {nextChord && (
            <>
              <ArrowRight size={24} className="hidden text-[var(--text-secondary)] sm:block" aria-hidden="true" />
              <div className="flex flex-col items-center opacity-85">
                <span className="mb-1 text-xs font-semibold text-[var(--text-secondary)]">Sắp tới (Ô #{activeBarIndex + 2})</span>
                <ChordDiagram
                  chord={nextChord}
                  size="sm"
                  leftHanded={leftHanded}
                  capo={capo}
                />
              </div>
            </>
          )}
        </section>

        <section className="flex flex-col justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div>
            <h2 className="text-base font-extrabold text-[var(--text-primary)]">Ghi chú kỹ thuật</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">{song.tipVi}</p>
            <p className="mt-3 text-xs text-[var(--text-secondary)]">
              Phím tắt rảnh tay: <kbd className="font-mono-num rounded bg-[var(--bg-subtle)] px-1.5 py-0.5">Space</kbd> Phát/Dừng ·{' '}
              <kbd className="font-mono-num rounded bg-[var(--bg-subtle)] px-1.5 py-0.5">R</kbd> Chơi lại ·{' '}
              <kbd className="font-mono-num rounded bg-[var(--bg-subtle)] px-1.5 py-0.5">L</kbd> Lặp A–B ·{' '}
              <kbd className="font-mono-num rounded bg-[var(--bg-subtle)] px-1.5 py-0.5">C</kbd> Bật/Tắt lời ·{' '}
              <kbd className="font-mono-num rounded bg-[var(--bg-subtle)] px-1.5 py-0.5">M</kbd> Chấm Micro ·{' '}
              <kbd className="font-mono-num rounded bg-[var(--bg-subtle)] px-1.5 py-0.5">↑/↓</kbd> Tốc độ
            </p>
          </div>

          <div className="space-y-3 border-t border-[var(--border-subtle)] pt-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-bold text-[var(--text-primary)]">Mức độ làm chủ bài này:</span>
              <div className="flex items-center gap-1" role="group" aria-label="Chấm mức tự đánh giá bài hát từ 1 đến 3 sao">
                {([1, 2, 3] as const).map((star) => (
                  <button
                    key={star}
                    type="button"
                    aria-pressed={currentStars >= star}
                    aria-label={`${star} sao`}
                    onClick={() => void setSongMastery(song.id, star)}
                    className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--accent-primary)] hover:border-[var(--accent-primary)]"
                  >
                    <Star size={20} weight={currentStars >= star ? 'fill' : 'regular'} aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>

            {sessionLoggedMsg && (
              <div
                role="status"
                className="flex items-center gap-2 rounded-lg bg-[var(--status-intune-soft)] px-3 py-2 text-xs font-semibold text-[var(--status-intune)]"
              >
                <CheckCircle size={16} weight="fill" aria-hidden="true" />
                <span>{sessionLoggedMsg}</span>
              </div>
            )}

            {activeRoutine && (
              <p className="text-xs text-[var(--text-secondary)]">
                Đang tập trong lịch <strong>{activeRoutine.name}</strong> — thời gian phát bài hát vẫn được ghi nhận riêng cho bài này mà không cộng trùng vào tổng thời gian ngày.
              </p>
            )}
          </div>
        </section>
      </div>

      {/* Per-Song Mic Score Progress Chart & Accumulated Weaknesses */}
      {songHistory.totalRuns > 0 && (
        <section
          aria-label="Tiến độ chấm Micro và điểm yếu của bài hát"
          className="space-y-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[var(--text-primary)]">
              <TrendUp size={18} className="text-[var(--accent-primary)]" aria-hidden="true" />
              <span>Tiến độ chấm Micro bài này ({songHistory.totalRuns} lượt)</span>
            </h2>
            <div className="font-mono-num flex flex-wrap items-center gap-3 text-xs font-semibold text-[var(--text-secondary)]">
              {(songHistory.bestFullRun ?? songHistory.bestAnyRun) && (
                <span>
                  Cao nhất:{' '}
                  <strong className="text-[var(--status-intune)]">
                    {(songHistory.bestFullRun ?? songHistory.bestAnyRun)!.accuracyPct}%
                  </strong>{' '}
                  @ {(songHistory.bestFullRun ?? songHistory.bestAnyRun)!.tempoPercent}%
                  {!songHistory.bestFullRun ? ' (lặp đoạn)' : ''}
                </span>
              )}
              {songHistory.improvementDeltaPct !== null && (
                <span
                  className={
                    songHistory.improvementDeltaPct >= 0
                      ? 'text-[var(--status-intune)]'
                      : 'text-[var(--status-warn)]'
                  }
                >
                  Tiến bộ: {songHistory.improvementDeltaPct >= 0 ? '+' : ''}
                  {songHistory.improvementDeltaPct}%
                </span>
              )}
            </div>
          </div>

          <div>
            <SongAccuracyChart records={songHistory.runs} />
            <p className="mt-1 text-center text-[11px] text-[var(--text-secondary)]">
              ● Trọn bài · ○ Lặp đoạn A–B · Đường xanh đứt nét: mốc chuẩn 90% (3 sao)
            </p>
          </div>

          {(weakTransitionItems.length > 0 || songDiagnostics.weakChords.length > 0) && (
            <div className="grid gap-4 border-t border-[var(--border-subtle)] pt-4 md:grid-cols-2">
              {weakTransitionItems.length > 0 && (
                <WeakTransitionsCard
                  items={weakTransitionItems}
                  title="Bước chuyển hay trượt trong bài này"
                  variant="inline"
                />
              )}

              {songDiagnostics.weakChords.length > 0 && (
                <WeakChordsCard
                  items={songDiagnostics.weakChords.slice(0, 4)}
                  title="Hợp âm cần củng cố trong bài này"
                  variant="inline"
                />
              )}
            </div>
          )}

          <div className="border-t border-[var(--border-subtle)] pt-3">
            <h3 className="mb-2 text-xs font-extrabold text-[var(--text-secondary)]">
              Lịch sử các lượt gần nhất
            </h3>
            <ul className="divide-y divide-[var(--border-subtle)]">
              {[...songHistory.runs]
                .reverse()
                .slice(0, 6)
                .map((rec) => (
                  <li key={rec.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-num font-extrabold text-[var(--text-primary)]">
                        {rec.accuracyPct}%
                      </span>
                      <span className="font-mono-num text-[var(--text-secondary)]">
                        {rec.dateISO} · {rec.tempoPercent}% ({rec.effectiveBpm} BPM)
                        {rec.capo > 0 ? ` · Capo +${rec.capo}` : ''}
                      </span>
                      {rec.isLoopRun && (
                        <span className="font-mono-num rounded bg-[var(--accent-secondary-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--accent-secondary)]">
                          {rec.loopRange
                            ? `Lặp ô ${rec.loopRange.startBar + 1}–${rec.loopRange.endBar + 1}`
                            : 'Lặp đoạn'}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num text-[11px] text-[var(--text-secondary)]">
                        {rec.perfectCount} chuẩn · {rec.goodCount} trễ · {rec.wrongCount + rec.missCount} lỡ
                      </span>
                      {confirmDeleteScoreId === rec.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={deletingScoreId === rec.id}
                            onClick={() => void handleConfirmDeleteScore(rec.id)}
                            className="inline-flex min-h-9 cursor-pointer items-center rounded-md bg-[var(--status-danger)] px-2.5 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {deletingScoreId === rec.id ? 'Đang xóa…' : 'Xác nhận xóa'}
                          </button>
                          <button
                            type="button"
                            disabled={deletingScoreId === rec.id}
                            onClick={() => setConfirmDeleteScoreId(null)}
                            className="inline-flex min-h-9 cursor-pointer items-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 text-xs font-semibold text-[var(--text-secondary)]"
                          >
                            Hủy
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteScoreId(rec.id)}
                          aria-label={`Xóa lượt chấm ${rec.accuracyPct}% ngày ${rec.dateISO}`}
                          className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-md border border-[var(--border-subtle)] text-[var(--status-danger)] hover:border-[var(--status-danger)]"
                        >
                          <Trash size={15} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </li>
                ))}
            </ul>
          </div>
        </section>
      )}

      <LyricsEditorDialog
        open={lyricsEditorOpen}
        songTitle={song.titleVi}
        resolvedLines={resolvedLyrics.lines}
        hasCustomLyrics={resolvedLyrics.source === 'custom'}
        onSave={(lines) => void setCustomSongLyrics(song.id, lines)}
        onClose={() => setLyricsEditorOpen(false)}
      />
    </div>
  );
}
