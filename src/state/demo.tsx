// The sample app's memory. It lives only while the app is open: no accounts, no internet.
// In step 2 and 3 the real server takes over this job.
import { createContext, useContext, useMemo, useState, type PropsWithChildren } from 'react';

import { WORKER_SKILLS } from '@/data/sample';
import { totalPay } from '@/lib/rules';
import type { Gig, Person, StartTime } from '@/lib/types';

export type Shop = { name: string; address: string; rate: number };
export type Draft = { skill: string; time: StartTime; hours: number };
export type HireStage = 'coming' | 'code' | 'working' | 'pay' | 'confirming' | 'paid' | 'done';
export type Hire = Draft & { person: Person; rate: number; stage: HireStage; hiredAt: number; startedAt: number };

export type Worker = { name: string; age: string; skills: string[]; list: string[] };
export type ShiftStage = 'going' | 'code' | 'working' | 'confirm' | 'paid';
export type Shift = { gig: Gig; stage: ShiftStage; startedAt: number };

function useDemoState() {
  const [shop, setShop] = useState<Shop>({ name: 'Lakshmi Stores', address: '12, 5th Main Road', rate: 150 });
  const [draft, setDraft] = useState<Draft>({ skill: 'Shop helper', time: 'Right now', hours: 6 });
  const [hire, setHire] = useState<Hire | null>(null);

  const [worker, setWorker] = useState<Worker>({ name: 'Kiran', age: '22', skills: ['Photos', 'Packing', 'DJ'], list: WORKER_SKILLS });
  const [live, setLive] = useState(true);
  const [shift, setShift] = useState<Shift | null>(null);
  const [earned, setEarned] = useState(3150);
  const [done, setDone] = useState<Record<string, number>>({ Photos: 9, Packing: 5 });
  const [offerSeen, setOfferSeen] = useState(false);
  const [notice, setNotice] = useState('');

  return useMemo(
    () => ({
      shop, setShop, draft, setDraft, hire,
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
    [shop, draft, hire, worker, live, shift, earned, done, offerSeen, notice],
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

export const hireTotal = (h: Hire) => totalPay(h.hours, h.rate);
export const isActive = (h: Hire | null): h is Hire => !!h && h.stage !== 'paid' && h.stage !== 'done';
