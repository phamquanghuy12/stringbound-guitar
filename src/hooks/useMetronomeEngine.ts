import { useCallback, useEffect, useRef, useState } from 'react';
import { MetronomeEngine } from '../audio/metronomeEngine';

interface UseMetronomeEngineOptions {
  bpm: number;
  patternId: string;
  chordId: string | null;
  accentBeatOne: boolean;
  playStrumAudio: boolean;
}

export function useMetronomeEngine({
  bpm,
  patternId,
  chordId,
  accentBeatOne,
  playStrumAudio,
}: UseMetronomeEngineOptions) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeStep, setActiveStep] = useState(-1);
  const engineRef = useRef<MetronomeEngine | null>(null);

  useEffect(() => {
    const engine = new MetronomeEngine((evt) => {
      setActiveStep(evt.stepIndex);
    });
    engineRef.current = engine;
    return () => {
      engine.stop();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.configure({
      bpm,
      patternId,
      chordId,
      accentBeatOne,
      playStrumAudio,
    });
  }, [bpm, patternId, chordId, accentBeatOne, playStrumAudio]);

  const stop = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.stop();
    setIsPlaying(false);
    setActiveStep(-1);
  }, []);

  const start = useCallback(
    async (overridePatternId?: string) => {
      const engine = engineRef.current;
      if (!engine) return;
      if (overridePatternId) {
        engine.configure({
          bpm,
          patternId: overridePatternId,
          chordId,
          accentBeatOne,
          playStrumAudio,
        });
      }
      try {
        await engine.start();
        if (engine.running) {
          setIsPlaying(true);
        } else {
          setIsPlaying(false);
        }
      } catch {
        setIsPlaying(false);
      }
    },
    [bpm, chordId, accentBeatOne, playStrumAudio],
  );

  const togglePlay = useCallback(async () => {
    const engine = engineRef.current;
    if (!engine) return;
    if (isPlaying) {
      stop();
    } else {
      await start();
    }
  }, [isPlaying, stop, start]);

  return { isPlaying, activeStep, togglePlay, start, stop };
}
