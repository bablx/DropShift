// Real hiring. While the app is open it asks the server every few seconds "what should I show?" and puts the
// answer where the screens already look (state/demo.tsx). In the sample app this file does nothing.
import { router, usePathname } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type PropsWithChildren } from 'react';
import { AppState, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { KeepAwake } from '@/components/keep-awake';
import { Txt } from '@/components/ui';
import { GIGS } from '@/data/sample';
import type { Place } from '@/lib/geo';
import { toGig, toPerson, type ServerGig, type ServerPerson } from '@/lib/server';
import { serviceFee, totalPay } from '@/lib/rules';
import { REAL, supabase } from '@/lib/supabase';
import type { Gig, Person, StartTime } from '@/lib/types';
import { C } from '@/theme';
import { attempt, useAccount } from './account';
import { useDemo, type HireStage, type ShiftStage } from './demo';
import { usePlace } from './place';

const EVERY = 2500;

type Status = 'open' | 'accepted' | 'arrived' | 'working' | 'finished' | 'sent' | 'paid' | 'cancelled' | 'failed';
type OwnerJob = {
  id: string; skill: string; mode: 'nearest' | 'pick'; status: Status; start: string; hours: number; rate: number; total: number; km: number | null;
  accepted_at: string | null; started_at: string | null; cancelled_by: 'owner' | 'worker' | null; asked: number;
  asking: { name: string; km: number | null; expires_at: string } | null; last: { name: string; status: string } | null;
  worker: ServerPerson | null; phone: string | null; lat: number; lng: number; walk: { lat: number; lng: number; at: string } | null;
  upi: string | null; score: number | null; fee: number;
};
type Shift = ServerGig & { status: Status; started_at: string | null; cancelled_by: string | null; code: string | null; phone: string | null };
type Offer = ServerGig & { offer: string; expires_at: string };
type State = { now: string; fee_percent: number; max_km?: number; owner: OwnerJob | null; worker: { earned: number; done: Record<string, number>; offer: Offer | null; shift: Shift | null; gigs: ServerGig[]; upi: string | null; days: string[]; score: number | null } | null };
export type PastJob = { id: string; skill: string; who: string | null; pay: number; hours: number; status: Status; at: string };

const HIRE: Partial<Record<Status, HireStage>> = { accepted: 'coming', arrived: 'code', working: 'working', finished: 'pay', sent: 'confirming', paid: 'paid' };
const SHIFT: Partial<Record<Status, ShiftStage>> = { accepted: 'going', arrived: 'code', working: 'working', finished: 'confirm', sent: 'confirm', paid: 'paid' };

/** The owner's job while it is still looking for someone. `until` is this phone's time. */
export type Search = Pick<OwnerJob, 'skill' | 'mode' | 'status' | 'asked' | 'last'> & { asking: { name: string; km: number | null; until: number } | null; name?: string };
export type LiveOffer = { id: string; gig: Gig; until: number };

function useLiveState() {
  const { status, sides } = useAccount();
  const { live, shift, hire, draft, shop, setOff, sync, setNotice, setOwnerNotice } = useDemo();
  const { me } = usePlace();
  const path = usePathname();
  const [search, setSearch] = useState<Search | null>(null);
  const [offer, setOffer] = useState<LiveOffer | null>(null);
  const [gigs, setGigs] = useState<Gig[]>(REAL ? [] : GIGS);
  const [feePercent, setFeePercent] = useState(0); // set on the server, and 0 for now
  const [maxKm, setMaxKm] = useState(3); // how far apart people are matched, set on the server
  const [upi, setUpi] = useState('');
  const [days, setDays] = useState<string[]>([]); // the days they worked, newest first
  const [offline, setOffline] = useState(false);

  const ids = useRef({ job: '', shift: '' });
  const skew = useRef<number | null>(null); // this phone's clock minus the server's
  const last = useRef('');
  const turn = useRef(0); // an answer from before your last tap is thrown away
  const closed = useRef(new Set<string>());

  // Location goes to the server only while a worker is live, on a worker screen and without a job.
  const working = !!shift && shift.stage !== 'paid' && shift.stage !== 'confirm'; // waiting for money does not stop new work
  const onWorkerSide = path.startsWith('/worker') && path !== '/worker/signup';
  const waiting = live && onWorkerSide && !working;
  // With a job on, it goes only to the owner who hired them, and only while they walk over with the job screen open.
  const walking = shift?.stage === 'going' && path === '/worker/shift' && (shift.gig.start === 'Right now' || setOff === shift.gig.id);
  const spot = me && { p_lat: me.latitude, p_lng: me.longitude };
  const report: [string, object] = walking && spot ? ['on_my_way', spot] : ['my_state', !sides.worker ? {} : waiting && spot ? { p_live: true, ...spot } : { p_live: false }];
  const now = useRef(report);
  useEffect(() => { now.current = report; });

  // A shop is asking for you: open the offer, once, from any worker screen.
  const opened = useRef('');
  const asked = !working && onWorkerSide && path !== '/worker/offer' ? offer?.id : undefined;
  useEffect(() => {
    if (!REAL || !asked || opened.current === asked) return;
    opened.current = asked;
    setNotice('');
    router.push('/worker/offer');
  }, [asked, setNotice]);

  const show = useCallback((s: State) => {
    const drift = Date.now() - Date.parse(s.now);
    if (skew.current === null || Math.abs(drift - skew.current) > 2000) skew.current = drift;
    const here = (t: string | null) => (t ? Date.parse(t) + skew.current! : 0);
    const close = (id: string, tell: () => void) => {
      if (closed.current.has(id)) return;
      closed.current.add(id);
      tell();
      void supabase?.rpc('job_step', { p_job: id, p_step: 'close' });
    };

    const { owner: o, worker: w } = s;
    if (o?.status === 'cancelled') close(o.id, () => setOwnerNotice(`${o.worker?.name ?? 'Your worker'} can’t come any more. Send someone else.`));
    if (w?.shift?.status === 'cancelled') close(w.shift.id, () => setNotice(`${w.shift!.shop} cancelled that job.`));

    setFeePercent(Number(s.fee_percent));
    setMaxKm(s.max_km ?? 3);
    const next = JSON.stringify([o, w, skew.current]);
    if (next === last.current) return;
    last.current = next;

    ids.current = { job: o?.id ?? '', shift: w?.shift?.id ?? '' };
    const hireStage = o && HIRE[o.status];
    const shiftStage = w?.shift && SHIFT[w.shift.status];
    sync({
      hire: o?.worker && hireStage
        ? { skill: o.skill, time: o.start as StartTime, hours: o.hours, rate: o.rate, person: toPerson({ ...o.worker, km: o.km ?? 0.1 }), stage: hireStage, hiredAt: here(o.accepted_at), startedAt: here(o.started_at), phone: o.phone ? `+${o.phone}` : undefined,
          at: { latitude: o.lat, longitude: o.lng }, walk: o.walk ? { latitude: o.walk.lat, longitude: o.walk.lng, seen: here(o.walk.at) } : undefined,
          upi: o.upi ?? undefined, score: o.score ?? undefined, fee: o.fee }
        : null,
      shift: w?.shift && shiftStage
        ? { gig: toGig(w.shift), stage: shiftStage, startedAt: here(w.shift.started_at), code: w.shift.code ?? undefined, phone: w.shift.phone ? `+${w.shift.phone}` : undefined, sent: w.shift.status !== 'finished', score: w.score ?? undefined }
        : null,
      earned: w?.earned ?? 0,
      done: w?.done ?? {},
    });
    setSearch(o && o.status !== 'cancelled' ? { skill: o.skill, mode: o.mode, status: o.status, asked: o.asked, last: o.last, name: o.worker?.name, asking: o.asking && { name: o.asking.name, km: o.asking.km, until: here(o.asking.expires_at) } } : null);
    setOffer(w?.offer ? { id: w.offer.offer, gig: toGig(w.offer), until: here(w.offer.expires_at) } : null);
    setGigs((w?.gigs ?? []).map(toGig));
    setUpi(w?.upi ?? '');
    setDays(w?.days ?? []);
  }, [sync, setNotice, setOwnerNotice]);

  const signedIn = REAL && status === 'in';
  useEffect(() => {
    if (!signedIn) return;
    let stopped = false;
    let misses = 0;
    let timer: ReturnType<typeof setTimeout>;
    const ask = async () => {
      if (AppState.currentState !== 'background') {
        const mine = turn.current;
        const r = await attempt<unknown>(() => supabase!.rpc(...now.current));
        if (stopped) return;
        misses = r.problem ? misses + 1 : 0;
        setOffline(misses > 2);
        if (!r.problem && mine === turn.current) show(r.data as State);
      }
      timer = setTimeout(ask, EVERY);
    };
    void ask();
    return () => {
      stopped = true;
      clearTimeout(timer);
      last.current = '';
      setSearch(null); setOffer(null); setGigs([]); setUpi(''); setDays([]); setOffline(false);
    };
  }, [signedIn, show]);

  const looking = search?.status === 'open' && !hire;
  // The app only hears from the server while it is open, so the screen stays on when something is expected.
  const awake = signedIn && (looking || walking || (waiting && !!sides.worker));

  const pay = totalPay(draft.hours, shop.rate);
  const fee = serviceFee(pay, feePercent);

  return useMemo(() => {
    /** Tells the server what was tapped and shows the result at once. Gives back a problem, or ''. */
    const tell = async (what: string, args: Record<string, unknown>) => {
      if (!supabase) return '';
      turn.current++;
      const r = await attempt<unknown>(() => supabase!.rpc(what, args));
      turn.current++;
      if (!r.problem) show(r.data as State);
      return r.problem;
    };
    return {
      search, offer, gigs, offline, looking, awake, upi, days, maxKm,
      /** The price of the job being posted: the worker gets `pay`, the owner pays `total`. */
      price: { pay, fee, total: pay + fee },
      /** Asks the closest person, or one chosen person. */
      post: (at: Place | null, skill = draft.skill, worker?: Person) =>
        tell('create_job', { p_skill: skill, p_starts: draft.time, p_hours: draft.hours, p_lat: at?.latitude ?? null, p_lng: at?.longitude ?? null, p_worker: worker?.id ?? null, p_total: pay + fee }),
      people: async (at: Place) => {
        const r = await attempt<unknown>(() => supabase!.rpc('nearby_workers', { p_lat: at.latitude, p_lng: at.longitude }));
        return { problem: r.problem, people: r.problem ? [] : (r.data as (ServerPerson & { km: number })[]).map(toPerson) };
      },
      answer: (yes: boolean) => tell('answer_offer', { p_offer: offer?.id, p_yes: yes }),
      claim: (id: string) => tell('claim_job', { p_job: id }),
      ownerStep: (step: 'start' | 'finish' | 'sent' | 'cancel' | 'close', code?: string) => tell('job_step', { p_job: ids.current.job, p_step: step, p_code: code ?? null }),
      saveUpi: (id: string) => tell('save_upi', { p_upi: id }),
      rate: (side: 'owner' | 'worker', score: number) => tell('rate_job', { p_job: side === 'owner' ? ids.current.job : ids.current.shift, p_score: score }),
      report: (side: 'owner' | 'worker', reason: string, block: boolean) => tell('report_job', { p_job: side === 'owner' ? ids.current.job : ids.current.shift, p_reason: reason, p_block: block }),
      history: async () => {
        const r = await attempt<unknown>(() => supabase!.rpc('my_history'));
        return { shop: [], work: [], ...(r.data as { shop: PastJob[]; work: PastJob[] } | null), problem: r.problem };
      },
      workerStep: (step: 'arrive' | 'finish' | 'got_money' | 'cancel' | 'close') => tell('job_step', { p_job: ids.current.shift, p_step: step }),
    };
  }, [search, offer, gigs, offline, looking, awake, upi, days, maxKm, pay, fee, draft, show]);
}

const Ctx = createContext<ReturnType<typeof useLiveState> | null>(null);

export function LiveProvider({ children }: PropsWithChildren) {
  const value = useLiveState();
  const insets = useSafeAreaInsets();
  return (
    <Ctx.Provider value={value}>
      {children}
      {value.awake && <KeepAwake />}
      {value.offline && (
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: insets.bottom + 8, alignItems: 'center' }}>
          <View style={{ backgroundColor: C.ink, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 8 }}><Txt accessibilityRole="alert" f="semi" size={15} color={C.white}>No connection. Trying again…</Txt></View>
        </View>
      )}
    </Ctx.Provider>
  );
}

export function useLive() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useLive must be used inside LiveProvider');
  return v;
}
