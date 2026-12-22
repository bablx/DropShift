import { useEffect, useState } from 'react';
import { useWindowDimensions } from 'react-native';

import { MAX_WIDTH } from '@/theme';

/** Width of the app. On a computer it stays phone sized. */
export const useAppWidth = () => Math.min(useWindowDimensions().width, MAX_WIDTH);

/** The current time, refreshed while `on` is true. */
export function useNow(on: boolean, every = 500) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!on) return;
    const t = setInterval(() => setNow(Date.now()), every);
    return () => clearInterval(t);
  }, [on, every]);
  return now;
}

/** Seconds left out of `seconds`. Starts again whenever `key` changes. */
export function useCountdown(seconds: number, key: unknown, on = true) {
  const now = useNow(on, 250);
  const [start, setStart] = useState(() => ({ key, at: Date.now() }));
  if (start.key !== key) setStart({ key, at: now });
  return Math.max(0, Math.min(seconds, seconds - Math.floor((now - start.at) / 1000)));
}
