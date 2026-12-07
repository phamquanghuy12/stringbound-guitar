import { useEffect } from 'react';

/**
 * Safely keeps the screen awake while practicing guitar (Play-Along, Routine Timer, Tuner).
 * Automatically releases on pause, tab hide, or unmount; no-ops gracefully on unsupported browsers.
 */
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || typeof navigator === 'undefined' || !('wakeLock' in navigator)) return;

    let sentinel: WakeLockSentinel | null = null;
    let acquiring = false;
    let cancelled = false;

    const acquire = async () => {
      if (cancelled || acquiring || (sentinel && !sentinel.released)) return;
      acquiring = true;
      try {
        const nextSentinel = await navigator.wakeLock.request('screen');
        if (cancelled) {
          await nextSentinel.release().catch(() => {});
          return;
        }
        if (sentinel && !sentinel.released) {
          await nextSentinel.release().catch(() => {});
          return;
        }
        sentinel = nextSentinel;
      } catch {
        // Ignore WakeLock permission or power-saver denials
      } finally {
        acquiring = false;
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && !cancelled) {
        void acquire();
      }
    };

    void acquire();
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibility);
      const current = sentinel;
      sentinel = null;
      if (current && !current.released) {
        void current.release().catch(() => {});
      }
    };
  }, [active]);
}
