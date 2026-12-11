import { useEffect, useState } from 'react';

/**
 * The instant a live component counts from, in milliseconds (not exported from the package). With `now`, that
 * instant and no timer. Without, the clock, read again every second; the timer stops when the component leaves.
 */
export function useClock(now: Date | undefined): number {
  const [clock, setClock] = useState(() => Date.now());
  const ticking = now === undefined;
  useEffect(() => {
    if (!ticking) return;
    const timer = setInterval(() => setClock(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [ticking]);
  return now ? now.getTime() : clock;
}
