// The rules of the app, with no screens in them, so they are easy to test.
import type { Filters, Person } from './types.ts';

export const ALL_SKILLS = 'All skills';
export const OFFER_SECONDS = 30;
export const MIN_AGE = 18;
export const MAX_KM = 3;

/** 125000 -> "₹1,25,000", the way it is written in India. */
export function rupees(n: number): string {
  const s = String(Math.round(n));
  const last3 = s.slice(-3);
  const rest = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return '₹' + (rest ? rest + ',' + last3 : last3);
}

export const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;
/** Further than this is a ride, so walking minutes stop being useful. */
export const WALK_KM = 3;
/** "10 min walk" when it is close, "7.2 km away" when it is not. */
export const tripLabel = (km: number) => (km > WALK_KM ? `${km.toFixed(1)} km away` : `${walkMinutes(km)} min walk`);
export const walkMinutes = (km: number) => Math.max(1, Math.round(km * 12));
export const totalPay = (hours: number, rate: number) => hours * rate;
/** What the owner pays on top of the worker's pay. The percentage comes from the server and is 0 for now. */
export const serviceFee = (pay: number, percent: number) => Math.round((pay * percent) / 100);
export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
export const hasSkill = (p: Person, skill: string) => p.skills.some((s) => same(s, skill));

const ageFits = (age: number, f: Filters['age']) =>
  f === 'Any age' || (f === '18 to 25' && age <= 25) || (f === '26 to 40' && age > 25 && age <= 40) || (f === 'Over 40' && age > 40);

/** People who fit the filters, closest first. Nobody under 18 is ever shown. */
export function findPeople(people: Person[], f: Filters): Person[] {
  return people
    .filter((p) => p.age >= MIN_AGE && p.km <= f.km)
    .filter((p) => f.skill === ALL_SKILLS || hasSkill(p, f.skill))
    .filter((p) => f.gender === 'Anyone' || p.gender === f.gender)
    .filter((p) => ageFits(p.age, f.age))
    .sort((a, b) => a.km - b.km);
}

/** The next closest person with the skill who has not been asked yet. */
export function nextNearest(people: Person[], skill: string, asked: Person['id'][]): Person | undefined {
  return findPeople(people, { skill, km: MAX_KM, age: 'Any age', gender: 'Anyone' }).find((p) => !asked.includes(p.id));
}

/** Skills to show while typing, and whether the typed one can be added as new. */
export function searchSkills(all: string[], typed: string, chosen: string): { names: string[]; add: string | null } {
  const q = typed.trim();
  if (!q) {
    const first = all.slice(0, 12);
    return { names: first.includes(chosen) ? first : [chosen, ...first.slice(0, 11)], add: null };
  }
  const known = all.some((s) => same(s, q));
  const names = all.filter((s) => s.toLowerCase().includes(q.toLowerCase()));
  return known ? { names, add: null } : { names: names.slice(0, 9), add: q.slice(0, 22) };
}

export const validPhone = (digits: string) => /^[6-9]\d{9}$/.test(digits);
/** Adds the slashes while typing: 05032001 -> 05/03/2001 */
export const typeDob = (t: string) => t.replace(/\D/g, '').slice(0, 8).replace(/^(\d{2})(\d)/, '$1/$2').replace(/^(\d{2}\/\d{2})(\d)/, '$1/$2');
/** 05/03/2001 -> 2001-03-05, or null if there is no such day. */
export function dobToIso(dob: string): string | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(dob);
  if (!m) return null;
  const iso = `${m[3]}-${m[2]}-${m[1]}`;
  const d = new Date(iso + 'T00:00:00Z');
  return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === iso ? iso : null;
}
export const isoToDob = (iso: string) => iso.split('-').reverse().join('/');
/** Full years between two dates written like 2001-03-05. */
export const ageOn = (born: string, today: string) => Number(today.slice(0, 4)) - Number(born.slice(0, 4)) - (today.slice(5) < born.slice(5) ? 1 : 0);
export const indiaToday = (now = Date.now()) => new Date(now + 5.5 * 3600_000).toISOString().slice(0, 10);
export const validAge = (age: string) => /^\d{2}$/.test(age) && Number(age) >= MIN_AGE;

/** 40000 -> "40 sec", 130000 -> "2 min" */
export const seenLabel = (ms: number) => (ms < 60000 ? `${Math.round(ms / 1000)} sec` : `${Math.floor(ms / 60000)} min`);

/** Bigger pay, bigger bubble. */
export const bubbleSize = (pay: number) => clamp(70 + pay * 0.0485, 76, 140);

/** Sample mode only: one real second counts as five work minutes, so a shift can be tried quickly. */
export const SAMPLE_MINUTES_PER_SECOND = 5;
export function workedMinutes(startedAt: number, now: number, hours: number, perSecond = SAMPLE_MINUTES_PER_SECOND): number {
  return clamp(Math.floor(((now - startedAt) / 1000) * perSecond), 0, hours * 60);
}
export function clockLabel(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? `${h} hr ${m} min` : `${m} min`;
}
