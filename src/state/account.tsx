// Who is signed in. With server keys this is a real account; without them it is the sample login.
import * as SplashScreen from 'expo-splash-screen';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import { View } from 'react-native';

import { Btn, Heading, Txt } from '@/components/ui';
import { SAMPLE_OTP, WORKER_SKILLS } from '@/data/sample';
import { problemText } from '@/lib/problems';
import { ageOn, indiaToday, isoToDob } from '@/lib/rules';
import { REAL, supabase } from '@/lib/supabase';
import { C } from '@/theme';
import { useDemo, type Shop, type Worker } from './demo';

type Saved = { shop: Shop | null; worker: { name: string; dob: string; skills: string[] } | null };
type Status = 'loading' | 'offline' | 'out' | 'in';
export type Sides = { shop: boolean; worker: boolean };

/** Slow internet should end in a clear message, not an endless wait. */
function within<T>(work: PromiseLike<T>, seconds = 15): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  return Promise.race([work, new Promise<never>((_, no) => { timer = setTimeout(() => no(new Error('timeout')), seconds * 1000); })]).finally(() => clearTimeout(timer));
}

/** Runs one server action. Gives back the result, or a message a person can act on. */
export async function attempt<T>(work: () => PromiseLike<{ data: T; error: unknown }>): Promise<{ data: T; problem: '' } | { data: null; problem: string }> {
  try {
    const { data, error } = await within(work());
    return error ? { data: null, problem: problemText(error) } : { data, problem: '' };
  } catch (e) {
    return { data: null, problem: problemText(e) };
  }
}

function useAccountState() {
  const { setShop, setWorker, reset } = useDemo();
  const [status, setStatus] = useState<Status>(REAL ? 'loading' : 'out');
  const [sides, setSides] = useState<Sides>({ shop: false, worker: false });

  const show = useCallback((a: Saved): Sides => {
    if (a.shop) setShop(a.shop);
    if (a.worker) {
      const { name, dob, skills } = a.worker;
      setWorker({ name, dob: isoToDob(dob), age: String(ageOn(dob, indiaToday())), skills, list: [...skills.filter((s) => !WORKER_SKILLS.includes(s)), ...WORKER_SKILLS] });
    }
    const has = { shop: !!a.shop, worker: !!a.worker };
    setSides(has);
    setStatus('in');
    return has;
  }, [setShop, setWorker]);

  const clear = useCallback(() => {
    reset();
    setSides({ shop: false, worker: false });
    setStatus('out');
  }, [reset]);

  /** Opens the saved login, if there is one. */
  const open = useCallback(async () => {
    if (!supabase) return;
    try {
      const { data, error } = await within(supabase.auth.getSession());
      if (!data.session) return error?.name === 'AuthRetryableFetchError' ? setStatus('offline') : clear();
      const mine = await within(supabase.rpc('my_account'));
      if (!mine.error) show(mine.data as Saved);
      else if (mine.status === 401) { await supabase.auth.signOut({ scope: 'local' }); clear(); } else setStatus('offline');
    } catch {
      setStatus('offline');
    }
  }, [show, clear]);

  useEffect(() => {
    if (!supabase) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the state changes only after the server answers
    void open();
    // The server can end a login too, for example if the account is removed.
    const { data } = supabase.auth.onAuthStateChange((event) => { if (event === 'SIGNED_OUT') clear(); });
    return () => data.subscription.unsubscribe();
  }, [open, clear]);

  return useMemo(() => ({
    status, sides,
    retry: () => { setStatus('loading'); void open(); },

    /** Each action returns a problem to show, or '' when it worked. */
    sendCode: async (phone: string) => (supabase ? (await attempt(() => supabase!.auth.signInWithOtp({ phone: '+91' + phone }))).problem : ''),

    verify: async (phone: string, code: string): Promise<{ problem: string; sides: Sides }> => {
      const none = { shop: false, worker: false };
      if (!supabase) return { problem: code === SAMPLE_OTP ? '' : problemText({ code: 'otp_expired' }), sides: none };
      const login = await attempt(() => supabase!.auth.verifyOtp({ phone: '+91' + phone, token: code, type: 'sms' }));
      if (login.problem) return { problem: login.problem, sides: none };
      const mine = await attempt(() => supabase!.rpc('my_account'));
      if (mine.problem) { setStatus('offline'); return { problem: mine.problem, sides: none }; }
      return { problem: '', sides: show(mine.data as Saved) };
    },

    saveShop: async (shop: Shop) => {
      if (!supabase) { setShop(shop); return ''; }
      const r = await attempt(() => supabase!.rpc('save_shop', { shop_name: shop.name, address: shop.address, hourly_rate: shop.rate, kind: shop.home ? 'home' : 'business' }));
      if (!r.problem) show(r.data as Saved);
      return r.problem;
    },

    /** dobIso is only used by real accounts. The server works out the age itself. */
    saveWorker: async (worker: Worker, dobIso: string | null) => {
      if (!supabase) { setWorker(worker); return ''; }
      const r = await attempt(() => supabase!.rpc('save_worker', { name: worker.name, date_of_birth: dobIso, skills: worker.skills }));
      if (!r.problem) show(r.data as Saved);
      return r.problem;
    },

    /** Removes the account for good. The server refuses while a job is on. */
    deleteAccount: async () => {
      const { problem } = await attempt(() => supabase!.rpc('delete_account'));
      if (problem) return problem;
      await supabase!.auth.signOut({ scope: 'local' }).catch(() => {});
      clear();
      return '';
    },

    /** Signs out this phone only. It works without internet too. */
    signOut: async () => {
      await supabase?.auth.signOut({ scope: 'local' }).catch(() => {});
      clear();
    },
  }), [status, sides, open, show, clear, setShop, setWorker]);
}

const Ctx = createContext<ReturnType<typeof useAccountState> | null>(null);

export function AccountProvider({ children }: PropsWithChildren) {
  const account = useAccountState();
  const waiting = account.status === 'loading';
  // Keep the opening picture up until we know who is signed in.
  useEffect(() => { if (!waiting) SplashScreen.hideAsync(); }, [waiting]);
  return <Ctx.Provider value={account}>{waiting ? null : account.status === 'offline' ? <Offline onRetry={account.retry} /> : children}</Ctx.Provider>;
}

export function useAccount() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAccount must be used inside AccountProvider');
  return v;
}

const Offline = ({ onRetry }: { onRetry: () => void }) => (
  <View style={{ flex: 1, backgroundColor: C.pink, justifyContent: 'center', alignItems: 'center', padding: 24 }}>
    <View style={{ width: '100%', maxWidth: 342, gap: 18 }}>
      <Heading size={36} color={C.white}>Can’t connect</Heading>
      <Txt size={18} color={C.white}>You’re still signed in. Check your internet and try again.</Txt>
      <Btn label="Try again" bg={C.yellow} fg={C.ink} onPress={onRetry} />
    </View>
  </View>
);
