// The phone's real location. It stays in this phone's memory, except that state/live.tsx sends it
// while a worker is live and waiting for work or walking to a job, and once when an owner looks for people or posts a job.
import * as Location from 'expo-location';
import { useFocusEffect } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import { AppState, Linking, Platform } from 'react-native';

import type { Place } from '@/lib/geo';

/** finding = waiting for GPS, denied = the user said no, off = the phone could not find itself */
export type PlaceStatus = 'finding' | 'on' | 'denied' | 'off';

function usePlaceState() {
  const [me, setMe] = useState<Place | null>(null);
  const [base, setBase] = useState<Place | null>(null); // sample shops are placed around this spot, so they stay still while you walk
  const [status, setStatus] = useState<PlaceStatus>('finding');
  const [tries, setTries] = useState(0);
  return useMemo(() => ({ me, setMe, base, setBase, status, setStatus, tries, setTries }), [me, base, status, tries]);
}

const Ctx = createContext<ReturnType<typeof usePlaceState> | null>(null);

export const PlaceProvider = ({ children }: PropsWithChildren) => <Ctx.Provider value={usePlaceState()}>{children}</Ctx.Provider>;

export function usePlace() {
  const v = useContext(Ctx);
  if (!v) throw new Error('usePlace must be used inside PlaceProvider');
  return v;
}

/** Follows the phone while this screen is open and `on` is true. It stops as soon as either ends. */
export function useFollowMe(on: boolean) {
  const { setMe, setBase, status, setStatus, tries, setTries } = usePlace();

  useFocusEffect(
    useCallback(() => {
      if (!on) return;
      let stopped = false;
      let watch: Location.LocationSubscription | undefined;
      const found = ({ coords }: Location.LocationObject) => {
        if (stopped) return;
        const here = { latitude: coords.latitude, longitude: coords.longitude };
        setMe(here);
        setBase((b) => b ?? here);
        setStatus('on');
      };
      const failed = () => { if (!stopped) setStatus('off'); };
      (async () => {
        try {
          const { granted } = await Location.requestForegroundPermissionsAsync();
          if (stopped) return;
          if (!granted) return setStatus('denied');
          const w = await Location.watchPositionAsync({ accuracy: Location.Accuracy.High, distanceInterval: 5, timeInterval: 3000 }, found, failed);
          if (stopped) w.remove();
          else watch = w;
        } catch {
          failed();
        }
      })();
      return () => { stopped = true; watch?.remove(); };
      // `tries` is here so that "Turn on location" starts again
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [on, tries, setMe, setBase, setStatus]),
  );

  // Coming back from the phone's settings: check again.
  const waiting = on && (status === 'denied' || status === 'off');
  useEffect(() => {
    if (!waiting) return;
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') setTries((n) => n + 1); });
    return () => sub.remove();
  }, [waiting, setTries]);

  return useCallback(async () => {
    const p = await Location.getForegroundPermissionsAsync().catch(() => null);
    if (p && !p.granted && !p.canAskAgain && Platform.OS !== 'web') Linking.openSettings();
    else setTries((n) => n + 1);
  }, [setTries]);
}
