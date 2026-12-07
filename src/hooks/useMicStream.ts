import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { type MicSession, type MicStatus, startMicSession } from '../audio/micManager';

export function useMicStream(fftSize = 8192) {
  const [status, setStatus] = useState<MicStatus>('idle');
  const [errorVi, setErrorVi] = useState<string | null>(null);
  const sessionRef = useRef<MicSession | null>(null);
  const mountedRef = useRef(true);
  const requestIdRef = useRef(0);
  const inFlightRef = useRef<Promise<MicSession | null> | null>(null);

  const stop = useCallback(() => {
    requestIdRef.current += 1;
    inFlightRef.current = null;
    if (sessionRef.current) {
      sessionRef.current.stop();
      sessionRef.current = null;
    }
    if (mountedRef.current) {
      setStatus('idle');
      setErrorVi(null);
    }
  }, []);

  const start = useCallback(async (): Promise<MicSession | null> => {
    if (sessionRef.current) {
      return sessionRef.current;
    }
    if (inFlightRef.current) {
      return inFlightRef.current;
    }
    const reqId = ++requestIdRef.current;
    setStatus('requesting');
    setErrorVi(null);

    const promise = (async () => {
      const res = await startMicSession(fftSize);
      if (requestIdRef.current === reqId) {
        inFlightRef.current = null;
      }
      if (!mountedRef.current || reqId !== requestIdRef.current) {
        if (res.ok) {
          res.session.stop();
        }
        return null;
      }
      if (!res.ok) {
        setStatus(res.status);
        setErrorVi(res.messageVi);
        return null;
      }
      sessionRef.current = res.session;
      setStatus('active');
      return res.session;
    })();

    inFlightRef.current = promise;
    return promise;
  }, [fftSize]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      requestIdRef.current += 1;
      inFlightRef.current = null;
      if (sessionRef.current) {
        sessionRef.current.stop();
        sessionRef.current = null;
      }
    };
  }, []);

  return useMemo(
    () => ({
      status,
      errorVi,
      sessionRef,
      start,
      stop,
      isActive: status === 'active',
    }),
    [status, errorVi, start, stop],
  );
}
