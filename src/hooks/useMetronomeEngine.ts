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

  const togglePlay = useCallback(async () => {
    const engine = engineRef.current;
    if (!engine) return;
    if (isPlaying) {
      engine.stop();
      setIsPlaying(false);
      setActiveStep(-1);
    } else {
      await engine.start();
      setIsPlaying(true);
    }
  }, [isPlaying]);

  return { isPlaying, activeStep, togglePlay };
}
