import { Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Keyboard, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CodeInput } from '@/components/code-input';
import { Icon } from '@/components/icons';
import { PinkMap, ShopDot } from '@/components/maps';
import { MapFace } from '@/components/people';
import { HAS_MAP, RealMap } from '@/components/real-map';
import { ReportSheet } from '@/components/report-sheet';
import { Screen } from '@/components/screen';
import { Btn, Dashes, Heading, LinkBtn, Press, RoundBtn, Sheet, Txt } from '@/components/ui';
import { WorkClock } from '@/components/work-clock';
import { SAMPLE_CODE, SAMPLE_PHONE } from '@/data/sample';
import { between, offset, regionFor } from '@/lib/geo';
import { useAppWidth, useNow } from '@/lib/hooks';
import { plural, rupees, walkMinutes } from '@/lib/rules';
import { hireTotal, useDemo, type Hire } from '@/state/demo';
import { useFollowMe, usePlace } from '@/state/place';
import { C } from '@/theme';

const SECONDS_PER_MINUTE = 6; // the pretend walk is ten times faster than real life

export default function Track() {
  const { hire } = useDemo();
  return hire ? <TrackHire hire={hire} /> : <Redirect href="/owner/post" />;
}

function TrackHire({ hire }: { hire: Hire }) {
  const { shop, setHireStage } = useDemo();
  const [sheet, setSheet] = useState<'' | 'call' | 'upi' | 'report' | 'hours'>('');
  const [rating, setRating] = useState('');
  const [code, setCode] = useState('');
  const [wrong, setWrong] = useState(false);
  const width = useAppWidth();
  const insets = useSafeAreaInsets();
  const { person: p, stage } = hire;
  const name = p.name;
  const total = rupees(hireTotal(hire));
  const later = hire.time !== 'Right now';

  const now = useNow(stage === 'coming' && !later);
  const walk = walkMinutes(p.km);
  const gone = Math.max(0, (now - hire.hiredAt) / 1000 / SECONDS_PER_MINUTE);
  const away = Math.max(0, Math.ceil(walk - gone));
  // The worker's place on the map is only shown on the way. After that the pin just sits at the shop.
  const progress = stage === 'coming' ? (later ? 0 : Math.min(0.92, 0.3 + 0.62 * (gone / walk))) : 1;

  // Your shop is where this phone is. The worker is still pretend, so they walk in from a made-up spot nearby.
  useFollowMe(stage === 'coming');
  const { base: door } = usePlace();
  const from = door && offset(door, p.km * -450, p.km * -890);

  // Pretend worker confirms the money a few seconds after the owner pays.
  useEffect(() => {
    if (stage !== 'confirming') return;
    const t = setTimeout(() => setHireStage('paid'), 4000);
    return () => clearTimeout(t);
  }, [stage, setHireStage]);

  const start = () => {
    if (code === SAMPLE_CODE) setHireStage('working');
    else setWrong(true);
    setCode('');
  };
  const home = () => router.dismissTo('/owner/post');
  const view = {
    coming: later
      ? { title: `${name} is booked`, sub: `${hire.time}, ${plural(hire.hours, 'hour')} at ${shop.name}.`, cta: `${name} has arrived`, next: () => setHireStage('code'), alt: 'Get someone else', other: () => { setHireStage('done'); home(); } }
      : { title: away ? `${name} is ${away} min away` : `${name} is almost there`, sub: `Walking to ${shop.name}.`, cta: `${name} has arrived`, next: () => setHireStage('code'), alt: 'Get someone else', other: () => { setHireStage('done'); home(); } },
    code: { title: `Type ${name}’s code`, sub: `Ask ${name} for the 4 numbers. Only you can start the shift.`, cta: 'Start the shift', next: start, alt: `${name} isn’t here yet`, other: () => setHireStage('coming') },
    working: { title: `${name} is working`, sub: 'You both see the same clock.', cta: 'Finish the shift', next: () => setHireStage('pay'), alt: 'Report a problem', other: () => setSheet('report') },
    pay: { title: 'Good work today', sub: `The money goes straight to ${name}’s UPI.`, cta: `Pay ${total}`, next: () => setSheet('upi'), alt: 'Something’s wrong with the hours', other: () => setSheet('hours') },
    confirming: { title: `Checking with ${name}`, sub: `We say “paid” only after ${name} gets the money.`, cta: `Waiting for ${name}…`, next: () => {}, alt: 'Report a problem', other: () => setSheet('report') },
    paid: { title: `Paid. How was ${name}?`, sub: rating ? 'Thanks, saved for this sample.' : 'One tap is enough.', cta: `Hire ${name} again tomorrow`, next: () => router.push(`/owner/ask?person=${p.id}&time=Tomorrow`), alt: 'Back to the start', other: () => { setHireStage('done'); home(); } },
  };
  const v = view[stage === 'done' ? 'paid' : stage];

  return (
    <Screen bg={C.mapPink} edge>
      <View style={{ flex: 1, minHeight: 220, overflow: 'hidden' }}>
        {HAS_MAP && door && from ? (
          <RealMap label={`Map showing ${name} and your shop`} bottom={34} region={regionFor(from, door)} line={stage === 'coming' ? [between(from, door, progress), door] : undefined}
            pins={[{ id: 'shop', at: door, art: <ShopDot size={48} /> }, ...(stage === 'coming' ? [{ id: 'worker', at: between(from, door, progress), art: <MapFace look={p.look} size={64} /> }] : [])]} />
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
              : <Txt size={16}>Sample app: the code is {SAMPLE_CODE}.</Txt>}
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
            <Dashes />
          </View>
        )}
        {(stage === 'paid' || stage === 'done') && (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {['Not great', 'Good', 'Amazing'].map((r) => {
              const on = r === rating;
              return <Press key={r} aria-pressed={on} accessibilityState={{ selected: on }} onPress={() => setRating(r)} style={{ flex: 1, minHeight: 64, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.blue : C.palePink }}><Txt f="semi" color={on ? C.white : C.ink}>{r}</Txt></Press>;
            })}
          </View>
        )}

        <View style={{ gap: 4 }}>
          <Btn label={v.cta} onPress={v.next} disabled={stage === 'confirming' || (stage === 'code' && code.length < 4)} />
          <LinkBtn label={v.alt} onPress={v.other} />
        </View>
      </View>

      <Sheet open={sheet === 'call'} onClose={() => setSheet('')} title={`Call ${name}`}>
        <Txt f="heavy" size={28}>{SAMPLE_PHONE}</Txt>
        <Txt>This is a made-up number. You can see a number only after you have both agreed to the job.</Txt>
        <Btn label="Close" onPress={() => setSheet('')} />
      </Sheet>
      <Sheet open={sheet === 'upi'} onClose={() => setSheet('')} title={`Pay ${total} by UPI`}>
        <Txt>In the real app, your own UPI app opens here with {name}’s details and the amount filled in. This app never holds your money.</Txt>
        <Txt f="semi">This is a sample. No money moves.</Txt>
        <Btn label="I have paid" onPress={() => { setSheet(''); setHireStage('confirming'); }} />
        <Btn label="Not yet" height={52} size={18} bg={C.palePink} fg={C.ink} onPress={() => setSheet('')} />
      </Sheet>
      <ReportSheet open={sheet === 'report'} onClose={() => setSheet('')} title="What’s wrong?" reasons={['Left early', 'Work not done', 'Felt unsafe', 'Payment problem', 'Something else']} />
      <ReportSheet open={sheet === 'hours'} onClose={() => setSheet('')} title="What’s wrong with the hours?" reasons={['Worked less', 'Worked more', 'Clock started late', 'Something else']} />
    </Screen>
  );
}
