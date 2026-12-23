// Map maths, with no screens in it, so it is easy to test.
export type Place = { latitude: number; longitude: number };
export type Region = Place & { latitudeDelta: number; longitudeDelta: number };

const METRES_PER_DEGREE = 111320;
const rad = (d: number) => (d * Math.PI) / 180;
const lonMetres = (latitude: number) => METRES_PER_DEGREE * Math.cos(rad(latitude));

/** The spot this many metres east and north of a place. */
export const offset = (p: Place, east: number, north: number): Place => ({
  latitude: p.latitude + north / METRES_PER_DEGREE,
  longitude: p.longitude + east / lonMetres(p.latitude),
});

/** How far `b` is from `a`, in metres east and north. Good for short city distances. */
export const metresFrom = (a: Place, b: Place) => ({
  east: (b.longitude - a.longitude) * lonMetres(a.latitude),
  north: (b.latitude - a.latitude) * METRES_PER_DEGREE,
});

/** Straight-line distance in metres. */
export const metresBetween = (a: Place, b: Place) => {
  const { east, north } = metresFrom(a, b);
  return Math.hypot(east, north);
};

/** 450 -> "450 m", 1240 -> "1.2 km" */
export const distanceLabel = (metres: number) => (metres < 995 ? `${Math.round(metres / 10) * 10} m` : `${(metres / 1000).toFixed(1)} km`);

/** Somewhere between two places. 0 is `a`, 1 is `b`. */
export const between = (a: Place, b: Place, t: number): Place => ({
  latitude: a.latitude + (b.latitude - a.latitude) * t,
  longitude: a.longitude + (b.longitude - a.longitude) * t,
});

/** The part of the map that shows both places with space around them. */
export const regionFor = (a: Place, b: Place): Region => ({
  ...between(a, b, 0.5),
  latitudeDelta: Math.max(0.002, Math.abs(a.latitude - b.latitude) * 2.2),
  longitudeDelta: Math.max(0.002, Math.abs(a.longitude - b.longitude) * 1.7),
});

/** The part of the map that puts `p` at pixel x, y of a width x height map, at this many metres per pixel. */
export function regionAt(p: Place, x: number, y: number, width: number, height: number, scale: number): Region {
  const middle = offset(p, (width / 2 - x) * scale, (y - height / 2) * scale);
  return { ...middle, latitudeDelta: (height * scale) / METRES_PER_DEGREE, longitudeDelta: (width * scale) / lonMetres(p.latitude) };
}

/** Opens directions in the phone's own maps app: on foot, or its usual way when it is too far to walk. */
export const directionsUrl = (to: Place, os: string, ride = false) => {
  const at = `${to.latitude.toFixed(6)},${to.longitude.toFixed(6)}`;
  return os === 'ios' ? `https://maps.apple.com/?daddr=${at}${ride ? '' : '&dirflg=w'}` : `https://www.google.com/maps/dir/?api=1&destination=${at}${ride ? '' : '&travelmode=walking'}`;
};

/** The same middle, showing more (2) or less (0.5) of the map. Stops at street level and at city level. */
export function zoomed(r: Region, by: number): Region {
  const latitudeDelta = Math.min(1, Math.max(0.0008, r.latitudeDelta * by));
  const k = latitudeDelta / r.latitudeDelta;
  return { ...r, latitudeDelta, longitudeDelta: r.longitudeDelta * k };
}

/** True when two views of the map look the same to a person. */
export const sameView = (a: Region, b: Region) =>
  Math.abs(a.latitude - b.latitude) < a.latitudeDelta * 0.02 &&
  Math.abs(a.longitude - b.longitude) < a.longitudeDelta * 0.02 &&
  Math.abs(a.latitudeDelta / b.latitudeDelta - 1) < 0.03;

/** How big to draw things on the map: 1 at the start, smaller when zoomed out. Moves in small steps so the map stays smooth. */
export const drawScale = (start: Region, now: Region) => Math.min(1.3, Math.max(0.4, Math.round((start.latitudeDelta / now.latitudeDelta) * 10) / 10));
