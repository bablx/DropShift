import { usePlace } from '@/state/place';
import { distanceLabel, metresBetween, offset, type Place } from './geo';
import { walkMinutes } from './rules';
import type { Gig } from './types';

/** Metres in real life for one step on the 390-wide design drawing. */
export const METRES_PER_STEP = 4.2;

/** Real jobs have a place. Sample shops do not exist, so each one is given a real spot near you. */
export const gigPlace = (g: Gig, base: Place) => g.at ?? offset(base, (g.x - 196) * METRES_PER_STEP, (330 - g.y) * METRES_PER_STEP);

/** How far a job is from this phone right now. Without a location it uses the sample distance. */
export function useNear(gig: Gig) {
  const { me, base } = usePlace();
  if (!me || !base) return { me: null, at: null, walk: gig.walk, far: `${gig.km} km`, here: false };
  const at = gigPlace(gig, base);
  const metres = metresBetween(me, at);
  return { me, at, walk: walkMinutes(metres / 1000), far: distanceLabel(metres), here: metres < 40 };
}
