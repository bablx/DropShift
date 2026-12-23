import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Keyboard, Linking, Platform, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CodeInput } from '@/components/code-input';
import { Icon } from '@/components/icons';
import { Leave } from '@/components/leave';
import { PinkMap, ShopDot } from '@/components/maps';
import { MapFace } from '@/components/people';
import { RateRow } from '@/components/rate-row';
import { HAS_MAP, RealMap } from '@/components/real-map';
import { ReportSheet } from '@/components/report-sheet';
import { Screen } from '@/components/screen';
import { Btn, Dashes, Heading, LinkBtn, Press, RoundBtn, Sheet, Txt } from '@/components/ui';
import { WorkClock } from '@/components/work-clock';
import { SAMPLE_CODE, SAMPLE_PHONE } from '@/data/sample';
import { between, distanceLabel, metresBetween, offset, regionFor } from '@/lib/geo';
import { useAppWidth, useNow } from '@/lib/hooks';
import { PAY_APPS, upiLink } from '@/lib/pay';
import { plural, rupees, seenLabel, WALK_KM, walkMinutes } from '@/lib/rules';
import { REAL } from '@/lib/supabase';
import { hireTotal, useDemo, type Hire } from '@/state/demo';
import { useLive } from '@/state/live';
import { useFollowMe, usePlace } from '@/state/place';
import { C } from '@/theme';

const SECONDS_PER_MINUTE = 6; // the pretend walk is ten times faster than real life

export default function Track() {
  const { hire } = useDemo();
  return hire ? <TrackHire hire={hire} /> : <Leave to="/owner/post" />;
}

function TrackHire({ hire }: { hire: Hire }) {
  const { shop, setHireStage } = useDemo();
  const [sheet, setSheet] = useState<'' | 'call' | 'upi' | 'report' | 'hours'>('');
  const [rating, setRating] = useState(0);
  const [payNote, setPayNote] = useState('');
  const [code, setCode] = useState('');
  const [wrong, setWrong] = useState(false);
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const { ownerStep, rate } = useLive();
  /** Real jobs: tell the server, and show any problem. */
  const step = async (...what: Parameters<typeof ownerStep>) => {
    if (busy) return false;
    setBusy(true);
    const p = await ownerStep(...what);
    setBusy(false);
    setProblem(p);
    return !p;
  };
  const width = useAppWidth();
  const insets = useSafeAreaInsets();
  const { person: p, stage } = hire;
  const name = p.name;
  const total = rupees(hireTotal(hire));
  const later = hire.time !== 'Right now';

  const now = useNow(stage === 'coming' && (REAL || !later));
  const walk = walkMinutes(p.km);
  const gone = Math.max(0, (now - hire.hiredAt) / 1000 / SECONDS_PER_MINUTE);
  const away = Math.max(0, Math.ceil(walk - gone));
  // The worker's place on the map is only shown on the way. After that the pin just sits at the shop.
  const progress = stage === 'coming' ? (later || REAL ? 0 : Math.min(0.92, 0.3 + 0.62 * (gone / walk))) : 1;

  // Real jobs: the server sends the job's place and, until they arrive, where the worker is.
  // Sample: your shop is where this phone is, and a pretend worker walks in from a made-up spot nearby.
  useFollowMe(!REAL && stage === 'coming');
  const { base } = usePlace();
  const door = REAL ? hire.at : base;
  const seen = stage === 'coming' ? hire.walk : undefined;
  const from = REAL ? seen ?? door : door && offset(door, p.km * -450, p.km * -890);
  const who = REAL ? seen : stage === 'coming' && door && from ? between(from, door, progress) : undefined;
  const metres = seen && door ? metresBetween(seen, door) : 0;

  // Pretend worker confirms the money a few seconds after the owner pays.
  useEffect(() => {
    if (REAL || stage !== 'confirming') return;
    const t = setTimeout(() => setHireStage('paid'), 4000);
    return () => clearTimeout(t);
  }, [stage, setHireStage]);

  const start = async () => {
    if (REAL) { await step('start', code); return setCode(''); }
    if (code === SAMPLE_CODE) setHireStage('working');
    else setWrong(true);
    setCode('');
  };
  const home = () => router.dismissTo('/owner/post');

  /** Opens a payment app. Opening it proves nothing: only the worker can say that the money arrived. */
  const openPay = async (app = PAY_APPS[PAY_APPS.length - 1]) => {
    setSheet('');
    setPayNote('');
    if (stage === 'pay' && !(await step('sent'))) return;
    Linking.openURL(upiLink(hire.upi!, name, hireTotal(hire), app.start)).catch(() =>
      setPayNote(app.start.startsWith('upi:') ? 'No payment app opened. Copy the UPI ID and pay from your own app.' : `${app.name} isn’t on this phone. Pick another app.`));
  };
  const pay = () => { if (REAL && hire.upi && Platform.OS !== 'ios') void openPay(); else setSheet('upi'); };
  const copy = () => Clipboard.setStringAsync(hire.upi!).then(() => setPayNote('Copied. Paste it in your payment app.'), () => setPayNote('Couldn’t copy it. Type it in instead.'));
  const view = {
    coming: later
      ? { title: `${name} is booked`, sub: `${hire.time}, ${plural(hire.hours, 'hour')} at ${shop.name}.`, cta: `${name} has arrived`, next: () => setHireStage('code'), alt: 'Get someone else', other: () => { setHireStage('done'); home(); } }
      : { title: away ? `${name} is ${away} min away` : `${name} is almost there`, sub: `Walking to ${shop.name}.`, cta: `${name} has arrived`, next: () => setHireStage('code'), alt: 'Get someone else', other: () => { setHireStage('done'); home(); } },
    code: { title: `Type ${name}’s code`, sub: `Ask ${name} for the 4 numbers. Only you can start the shift.`, cta: 'Start the shift', next: start, alt: `${name} isn’t here yet`, other: () => setHireStage('coming') },
    working: { title: `${name} is working`, sub: 'You both see the same clock.', cta: 'Finish the shift', next: () => setHireStage('pay'), alt: 'Report a problem', other: () => setSheet('report') },
    pay: { title: 'Good work today', sub: `The money goes straight to ${name}’s UPI.`, cta: `Pay ${total}`, next: pay, alt: 'Something’s wrong with the hours', other: () => setSheet('hours') },
    confirming: { title: `Waiting for ${name}`, sub: `It says “paid” only after ${name} taps “I’ve received the money”.`, cta: `Waiting for ${name}…`, next: () => {}, alt: 'Report a problem', other: () => setSheet('report') },
    paid: { title: `Paid. How was ${name}?`, sub: rating ? 'Thanks, saved for this sample.' : 'One tap is enough.', cta: `Hire ${name} again tomorrow`, next: () => router.push(`/owner/ask?person=${p.id}&time=Tomorrow`), alt: 'Back to the start', other: () => { setHireStage('done'); home(); } },
  };
  // Real jobs: the worker's own phone says when they arrive, and the server checks every step.
  const cancel = async () => { if (await step('cancel')) home(); };
  const close = async () => { if (await step('close')) home(); };
  const real: Partial<Record<Hire['stage'], Partial<(typeof view)['coming']>>> = {
    coming: seen ? {
      title: metres < 60 ? `${name} is almost there` : `${name} is ${metres > WALK_KM * 1000 ? distanceLabel(metres) : `${walkMinutes(metres / 1000)} min`} away`,
      sub: now - seen.seen < 30000 ? `${distanceLabel(metres)} from ${shop.name}.` : `Last seen ${seenLabel(now - seen.seen)} ago, ${distanceLabel(metres)} away.`,
      cta: `Waiting for ${name} to arrive…`, next: () => {}, alt: 'Cancel this hire', other: cancel,
    } : { title: later ? `${name} is booked` : `${name} is on the way`, sub: later ? `${hire.time}, ${plural(hire.hours, 'hour')} at ${shop.name}.` : `They were ${p.km} km away when they said yes.`, cta: `Waiting for ${name} to arrive…`, next: () => {}, alt: 'Cancel this hire', other: cancel },
    code: { alt: 'Cancel this hire', other: cancel },
    working: { next: () => step('finish') },
    pay: { sub: `Tap Pay and pick your payment app. It goes straight to ${name}.` },
    confirming: { cta: 'Open my payment app again', next: pay, alt: 'Post another job', other: home },
    paid: { title: `Paid. How was ${name}?`, sub: hire.score ? 'Thanks, that’s saved.' : 'One tap is enough.', cta: 'Post another job', next: close, alt: 'Back to the start', other: close },
  };
  const now2 = stage === 'done' ? 'paid' : stage;
  const v = { ...view[now2], ...(REAL ? real[now2] : {}) };

  return (
    <Screen bg={C.mapPink} edge>
      <View style={{ flex: 1, minHeight: 220, overflow: 'hidden' }}>
        {HAS_MAP && door && from ? (
          <RealMap label={`Map showing ${name} and your place`} bottom={34} region={regionFor(from, door)} line={who ? [who, door] : undefined}
            pins={[{ id: 'shop', at: door, art: <ShopDot size={56} home={shop.home} /> }, ...(who ? [{ id: 'worker', at: who, art: <MapFace look={p.look} size={64} /> }] : [])]} />
        ) : <View style={{ position: 'absolute', left: 0, top: 0, marginTop: insets.top }}><PinkMap width={width} look={p.look} name={name} progress={progress} /></View>}
        <RoundBtn label="Back" bg={C.white} onPress={home} style={{ position: 'absolute', left: 16, top: insets.top + 16 }}><Icon name="back" /></RoundBtn>
      </View>
      <View style={{ minHeight: 388 + insets.bottom, backgroundColor: C.white, borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 24, paddingBottom: insets.bottom + 20, justifyContent: 'space-between', gap: 18 }}>
        <View style={{ gap: 4 }}>
          <Heading>{v.title}</Heading>
          <Txt>{v.sub}</Txt>
        </View>

        {stage === 'coming' && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.palePink, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 14 }}>
            <View style={{ flex: 1 }}>
              <Txt f="bold" size={21} lh={1.2}>{name}, {p.trade}</Txt>
              <Txt size={16}>{p.shifts ? plural(p.shifts, 'shift') + ' done' : 'First shift'}</Txt>
            </View>
            <RoundBtn label={`Call ${name}`} size={52} bg={C.blue} onPress={() => setSheet('call')}><Icon name="phone" size={24} color={C.white} /></RoundBtn>
          </View>
        )}
        {stage === 'code' && (
          <View style={{ gap: 12 }}>
            <CodeInput label="Start code" length={4} value={code} onChange={(v) => { setCode(v); setWrong(false); if (v.length === 4) Keyboard.dismiss(); }} />
            {wrong
              ? <Txt accessibilityRole="alert" f="semi" color={C.pinkText}>That code doesn’t match. Check {name}’s phone and try again.</Txt>
              : !REAL && <Txt size={16}>Sample app: the code is {SAMPLE_CODE}.</Txt>}
          </View>
        )}
        {stage === 'working' && <WorkClock startedAt={hire.startedAt} hours={hire.hours} />}
        {(stage === 'pay' || stage === 'confirming') && (
          <View style={{ gap: 12 }}>
            <Dashes />
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Txt>{plural(hire.hours, 'hour')} at ₹{hire.rate}</Txt>
              <Txt f="heavy" size={44} lh={1.15}>{total}</Txt>
            </View>
            {!!hire.fee && <Txt size={16}>This is {name}’s pay. The {rupees(hire.fee)} service fee is separate.</Txt>}
            <Dashes />
            {REAL && !!hire.upi && (
              <Press accessibilityLabel={`Copy ${name}’s UPI ID, ${hire.upi}`} onPress={copy} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Txt size={16} numberOfLines={1} style={{ flex: 1 }}>To {hire.upi}</Txt>
                <Txt f="semi" size={16} color={C.pinkText}>Copy</Txt>
              </Press>
            )}
            {!!payNote && <Txt accessibilityRole="alert" f="semi" size={16}>{payNote}</Txt>}
          </View>
        )}
        {(stage === 'paid' || stage === 'done') && (
          <RateRow score={REAL ? hire.score ?? 0 : rating} onPick={async (n) => { if (REAL) setProblem(await rate('owner', n)); else setRating(n); }} />
        )}

        <View style={{ gap: 4 }}>
          {!!problem && <Txt accessibilityRole="alert" f="semi" size={16} color={C.pinkText} center>{problem}</Txt>}
          <Btn label={v.cta} onPress={v.next} disabled={busy || (!REAL && stage === 'confirming') || (REAL && stage === 'coming') || (stage === 'code' && code.length < 4)} />
          <LinkBtn label={v.alt} onPress={v.other} />
          {REAL && v.alt !== 'Report a problem' && <LinkBtn label="Report a problem" onPress={() => setSheet('report')} />}
        </View>
      </View>

      <Sheet open={sheet === 'call'} onClose={() => setSheet('')} title={`Call ${name}`}>
        <Txt f="heavy" size={28}>{REAL ? hire.phone : SAMPLE_PHONE}</Txt>
        <Txt>{REAL ? 'You can see this number only while the job is on.' : 'This is a made-up number. You can see a number only after you have both agreed to the job.'}</Txt>
        {REAL && <Btn label="Call now" bg={C.blue} onPress={() => Linking.openURL(`tel:${hire.phone}`).catch(() => {})} />}
        <Btn label="Close" onPress={() => setSheet('')} />
      </Sheet>
      <Sheet open={sheet === 'upi'} onClose={() => setSheet('')} title={REAL && !hire.upi ? 'No UPI ID yet' : `Pay ${total} with`}>
        {!REAL ? (
          <>
            <Txt>In the real app, your own payment app opens here with {name}’s details and the amount filled in. This app never holds your money.</Txt>
            <Txt f="semi">This is a sample. No money moves.</Txt>
            <Btn label="Open my payment app" onPress={() => { setSheet(''); setHireStage('confirming'); }} />
          </>
        ) : hire.upi ? (
          <>
            {PAY_APPS.map((app) => <Btn key={app.name} label={app.name} height={56} size={19} bg={C.blue} onPress={() => openPay(app)} />)}
            <Txt size={16}>Check the name in the app before you pay.</Txt>
          </>
        ) : <Txt>{name} hasn’t added a UPI ID. Ask them to add it on their screen, then tap Pay again. If you pay in cash, {name} just taps “I’ve received the money”.</Txt>}
        <Btn label="Not yet" height={52} size={18} bg={C.palePink} fg={C.ink} onPress={() => setSheet('')} />
      </Sheet>
      <ReportSheet open={sheet === 'report'} onClose={() => setSheet('')} title="What’s wrong?" reasons={['Didn’t come', 'Left early', 'Work not done', 'Felt unsafe', 'Payment problem', 'Something else']} side="owner" />
      <ReportSheet open={sheet === 'hours'} onClose={() => setSheet('')} title="What’s wrong with the hours?" reasons={['Worked less', 'Worked more', 'Clock started late', 'Something else']} side="owner" />
    </Screen>
  );
}
