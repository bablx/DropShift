// The sample app's memory. It lives only while the app is open: no accounts, no internet.
// Real accounts (state/account.tsx) fill in the shop and worker. state/live.tsx fills in real jobs.
import { createContext, useCallback, useContext, useMemo, useState, type PropsWithChildren } from 'react';

import { WORKER_SKILLS } from '@/data/sample';
import type { Place } from '@/lib/geo';
import { totalPay } from '@/lib/rules';
import { REAL } from '@/lib/supabase';
import type { Gig, Person, StartTime } from '@/lib/types';

/** Whoever is hiring: a business or someone's home. */
export type Shop = { name: string; address: string; rate: number; home?: boolean };
export type Draft = { skill: string; time: StartTime; hours: number };
export type HireStage = 'coming' | 'code' | 'working' | 'pay' | 'confirming' | 'paid' | 'done';
/** Where a real worker was last seen on the way, and when. Gone once they arrive. */
export type Walk = Place & { seen: number };
/** phone, at (the job's place), walk, upi and score come from the server. */
export type Hire = Draft & { person: Person; rate: number; stage: HireStage; hiredAt: number; startedAt: number; phone?: string; at?: Place; walk?: Walk; upi?: string; score?: number; fee?: number };

/** dob (DD/MM/YYYY) is used by real accounts. The sample app only asks for an age, like the design. */
export type Worker = { name: string; age: string; dob: string; skills: string[]; list: string[] };
export type ShiftStage = 'going' | 'code' | 'working' | 'confirm' | 'paid';
/** code, phone and sent (the owner opened their payment app) come from the server. The sample app has its own. */
export type Shift = { gig: Gig; stage: ShiftStage; startedAt: number; code?: string; phone?: string; sent?: boolean; score?: number };

// A real account starts empty. The sample app starts filled in, so it can be tried quickly.
const SHOP: Shop = REAL ? { name: '', address: '', rate: 150 } : { name: 'Lakshmi Stores', address: '12, 5th Main Road', rate: 150 };
const WORKER: Worker = REAL
  ? { name: '', age: '', dob: '', skills: [], list: WORKER_SKILLS }
  : { name: 'Kiran', age: '22', dob: '', skills: ['Photos', 'Packing', 'DJ'], list: WORKER_SKILLS };
const DRAFT: Draft = { skill: 'Shop helper', time: 'Right now', hours: 6 };
const EARNED = REAL ? 0 : 3150;
const DONE: Record<string, number> = REAL ? {} : { Photos: 9, Packing: 5 };

function useDemoState() {
  const [shop, setShop] = useState(SHOP);
  const [draft, setDraft] = useState(DRAFT);
  const [hire, setHire] = useState<Hire | null>(null);

  const [worker, setWorker] = useState(WORKER);
  const [live, setLive] = useState(true);
  const [shift, setShift] = useState<Shift | null>(null);
  const [earned, setEarned] = useState(EARNED);
  const [done, setDone] = useState(DONE);
  const [offerSeen, setOfferSeen] = useState(false);
  const [notice, setNotice] = useState('');
  const [ownerNotice, setOwnerNotice] = useState('');
  const [setOff, setSetOff] = useState(''); // the later job this worker has set off for

  /** Forget everything, so the next person on this phone never sees it. */
  const reset = useCallback(() => {
    setShop(SHOP); setDraft(DRAFT); setHire(null); setWorker(WORKER); setLive(true); setShift(null);
    setEarned(EARNED); setDone(DONE); setOfferSeen(false); setNotice(''); setOwnerNotice(''); setSetOff('');
  }, []);
  /** Real hiring: what the server says replaces what is here. */
  const sync = useCallback((s: { hire: Hire | null; shift: Shift | null; earned: number; done: Record<string, number> }) => {
    setHire(s.hire); setShift(s.shift); setEarned(s.earned); setDone(s.done);
  }, []);

  return useMemo(
    () => ({
      shop, setShop, draft, setDraft, hire, reset, sync, ownerNotice, setOwnerNotice, setOff, setSetOff,
      /** A hire only exists after the worker has said yes. */
      startHire: (person: Person, time: StartTime = draft.time) =>
        setHire({ ...draft, time, person, rate: shop.rate, stage: 'coming', hiredAt: Date.now(), startedAt: 0 }),
      setHireStage: (stage: HireStage) =>
        setHire((h) => h && { ...h, stage, startedAt: stage === 'working' ? Date.now() : h.startedAt }),

      worker, setWorker, live, setLive, shift, earned, done, offerSeen, setOfferSeen, notice, setNotice,
      startShift: (gig: Gig) => setShift({ gig, stage: 'going', startedAt: 0 }),
      setShiftStage: (stage: ShiftStage) =>
        setShift((s) => s && { ...s, stage, startedAt: stage === 'working' ? Date.now() : s.startedAt }),
      cancelShift: () => setShift(null),
      /** Only the worker can say the money arrived. This is the single place a shift becomes "paid". */
      confirmPaid: () => {
        if (!shift || shift.stage !== 'confirm') return;
        setEarned((n) => n + shift.gig.pay);
        setDone((d) => ({ ...d, [shift.gig.skill]: (d[shift.gig.skill] ?? 0) + 1 }));
        setShift({ ...shift, stage: 'paid' });
      },
    }),
    [shop, draft, hire, worker, live, shift, earned, done, offerSeen, notice, ownerNotice, setOff, reset, sync],
  );
}

const Ctx = createContext<ReturnType<typeof useDemoState> | null>(null);

export function DemoProvider({ children }: PropsWithChildren) {
  return <Ctx.Provider value={useDemoState()}>{children}</Ctx.Provider>;
}

export function useDemo() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useDemo must be used inside DemoProvider');
  return v;
}

/** What the worker gets. A service fee, if there ever is one, is separate. */
export const hireTotal = (h: Hire) => totalPay(h.hours, h.rate);
export const isActive = (h: Hire | null): h is Hire => !!h && h.stage !== 'paid' && h.stage !== 'done';
