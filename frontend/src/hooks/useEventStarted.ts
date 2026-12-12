import { useCallback, useSyncExternalStore } from 'react';

// Browsers store timer delays as signed 32-bit milliseconds.
const MAX_DELAY = 2_147_483_647;

export function useEventStarted(startsAt: string) {
  const start = Date.parse(startsAt);
  const subscribe = useCallback((notify: () => void) => {
    let timer: number | undefined;
    function schedule() {
      window.clearTimeout(timer);
      const remaining = start - Date.now();
      if (remaining > 0) {
        timer = window.setTimeout(schedule, Math.min(remaining, MAX_DELAY));
      }
      notify();
    }
    schedule();
    // Background tabs can suspend timers past the deadline.
    document.addEventListener('visibilitychange', schedule);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', schedule);
    };
  }, [start]);
  return useSyncExternalStore(subscribe, () => Date.now() >= start);
}
