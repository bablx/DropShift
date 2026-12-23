// Turns what the server sends into what the screens draw.
import { plural, walkMinutes } from './rules.ts';
import type { Gig, Look, Person } from './types.ts';

export type ServerGig = { id: string; skill: string; shop: string; address: string; pay: number; hours: number; start: string; lat: number; lng: number; home?: boolean };
export type ServerPerson = { id: string; name: string; age: number; shifts: number; skills: string[]; rated: number; good: number };

/** The same small number for the same id every time, so colours do not jump around. */
const pick = (id: string, n: number) => [...id].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) % 9973, 7) % n;

// There are no photos yet, so everyone gets the same drawn face in different colours.
const FACE = { skin: '#b87446', skin2: '#965a33', hair: '#1c0f14', shirt: '#ffffff', shade: '#dfe4f7', style: 'short', hat: 'cap' } as const;
const LOOKS: Look[] = [
  { ...FACE, bg: '#ffd02b', halo: '#ffdf6b', apron: '#2447d8', pocket: '#1a34a8', hatColor: '#2447d8', hatColor2: '#1a34a8' },
  { ...FACE, bg: '#6f8bff', halo: '#8fa5ff', apron: '#d40f66', pocket: '#a5084d', hatColor: '#d40f66', hatColor2: '#a5084d' },
  { ...FACE, bg: '#ff9cc4', halo: '#ffb8d5', apron: '#2447d8', pocket: '#1a34a8', hatColor: '#ffd02b', hatColor2: '#f2b20c' },
  { ...FACE, bg: '#ff8a3d', halo: '#ffa65c', apron: '#21061a', pocket: '#4b2540', hatColor: '#21061a', hatColor2: '#4b2540' },
];
const BUBBLES = [['#d40f66', '#ffffff'], ['#ffd02b', '#21061a'], ['#6f8bff', '#21061a'], ['#ff9cc4', '#21061a'], ['#ff8a3d', '#21061a']];

export function toPerson(p: ServerPerson & { km: number }): Person {
  return {
    id: p.id, name: p.name, age: p.age, km: Number(p.km), skills: p.skills, shifts: p.shifts, tags: p.skills.slice(0, 4),
    line: p.rated ? `Rated good or better on ${p.good} of ${plural(p.rated, 'job')}.` : p.shifts ? 'Live now and ready to work.' : 'New here. Give them a first try.',
    trade: p.skills.slice(0, 2).join(' and ').toLowerCase(), reply: 'yes', look: LOOKS[pick(p.id, LOOKS.length)],
  };
}

export function toGig(g: ServerGig): Gig {
  const [bg, fg] = BUBBLES[pick(g.skill, BUBBLES.length)];
  // x, y, km and walk are only used by the drawn map and before the phone knows where it is.
  return { id: g.id, tag: g.skill, skill: g.skill, job: g.skill, shop: g.shop, address: g.address, home: g.home, pay: g.pay, hours: g.hours, start: g.start, at: { latitude: g.lat, longitude: g.lng }, km: 1, walk: walkMinutes(1), x: 196, y: 200, bg, fg };
}
