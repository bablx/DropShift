import { Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Platform, View } from 'react-native';

import { JobCard } from '@/components/job-card';
import { Leave } from '@/components/leave';
import { ReportSheet } from '@/components/report-sheet';
import { Screen } from '@/components/screen';
import { Btn, Heading, LinkBtn, Txt } from '@/components/ui';
import { UpiBox } from '@/components/upi-box';
import { WorkClock } from '@/components/work-clock';
import { StartCode } from '@/components/start-code';
import { directionsUrl } from '@/lib/geo';
import { useNear } from '@/lib/near';
import { plural, rupees } from '@/lib/rules';
import { REAL } from '@/lib/supabase';
import { useDemo, type Shift } from '@/state/demo';
import { useLive } from '@/state/live';
import { useFollowMe, usePlace } from '@/state/place';
import { C } from '@/theme';

const OWNER_STARTS_AFTER = 6000; // the pretend owner types your code in

export default function ShiftScreen() {
  const { shift } = useDemo();
  if (!shift) return <Leave to="/worker/home" />;
  if (shift.stage === 'paid') return <Redirect href="/worker/card" />;
  return shift.stage === 'going' ? <Going shift={shift} /> : <OnTheJob shift={shift} />;
}

/** Real jobs: tells the server, and keeps any problem to show. */
function useStep() {
  const { workerStep } = useLive();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const step = async (what: Parameters<typeof workerStep>[0]) => {
    if (busy) return false;
    setBusy(true);
    const p = await workerStep(what);
    setBusy(false);
    setProblem(p);
    return !p;
  };
  return { step, busy, problem };
}

function Going({ shift: { gig, phone } }: { shift: Shift }) {
  const { step, busy, problem } = useStep();
  const [report, setReport] = useState(false);
  const { worker, setShiftStage, cancelShift, setNotice, setOff, setSetOff } = useDemo();
  const now = gig.start === 'Right now';
  const turnOn = useFollowMe(true); // only on this screen: it stops the moment you arrive
  const { status } = usePlace();
  const { at, walk, here, far, ride } = useNear(gig);
  const ready = !REAL || now || setOff === gig.id; // a later job shares nothing until they set off
  const cancel = async () => {
    if (REAL && !(await step('cancel'))) return;
    setNotice('You gave that job back.');
    router.dismissTo('/worker/home');
    cancelShift();
  };
  const arrive = () => { if (REAL) void step('arrive'); else setShiftStage('code'); };
  return (
    <Screen bg={C.yellow}>
      <Txt f="bold" size={22} lh={1.2}>It’s yours, {worker.name}</Txt>
      <View>
        <Txt f="heavy" size={now ? 112 : 60} lh={1.05} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1} style={{ letterSpacing: -2 }}>{now ? (ride ? far : `${walk} min`) : gig.start.replace('At ', '')}</Txt>
        <Heading>{here && ready ? 'You’re here' : now ? 'Head over now' : 'Be there on time'}</Heading>
        <Txt size={18} style={{ marginTop: 4 }}>{!REAL ? 'Show your start code when you get there.' : ready ? `${gig.shop} can see you on the map until you arrive. Keep this screen open.` : `Tap “I’m on my way” when you leave. Until then ${gig.shop} can’t see where you are.`}</Txt>
      </View>
      <View style={{ gap: 4 }}>
        <JobCard gig={gig} />
        {at
          ? <LinkBtn label={ride ? 'Open directions' : 'Open walking directions'} size={17} onPress={() => Linking.openURL(directionsUrl(at, Platform.OS, ride)).catch(() => {})} />
          : status === 'finding' ? <Txt size={16} center style={{ marginTop: 10 }}>Finding where you are…</Txt> : <LinkBtn label="Turn on location" size={17} onPress={turnOn} />}
      </View>
      <View style={{ gap: 6 }}>
        <Btn label={ready ? 'I’ve arrived' : 'I’m on my way'} height={72} size={22} bg={C.ink} disabled={busy} onPress={ready ? arrive : () => setSetOff(gig.id)} style={{ borderRadius: 24 }} />
        {!!problem && <Txt accessibilityRole="alert" f="semi" size={16} center>{problem}</Txt>}
        {REAL && !!phone && <LinkBtn label={`Call ${gig.shop}`} size={17} onPress={() => Linking.openURL(`tel:${phone}`).catch(() => {})} />}
        <LinkBtn label="I can’t make it" size={17} onPress={cancel} />
        {REAL && <LinkBtn label="Report a problem" onPress={() => setReport(true)} />}
      </View>
      <ReportSheet open={report} onClose={() => setReport(false)} title="What’s wrong?" reasons={['Wrong address', 'Rude or unfair', 'Feel unsafe', 'Something else']} side="worker" />
    </Screen>
  );
}

function OnTheJob({ shift: { gig, stage, startedAt, code, sent } }: { shift: Shift }) {
  const { step, busy, problem } = useStep();
  const { setShiftStage, confirmPaid } = useDemo();
  const [report, setReport] = useState(false);
  const pay = rupees(gig.pay);

  // Only the owner can start the shift, so there is no start button here.
  useEffect(() => {
    if (REAL || stage !== 'code') return;
    const t = setTimeout(() => setShiftStage('working'), OWNER_STARTS_AFTER);
    return () => clearTimeout(t);
  }, [stage, setShiftStage]);

  const got = async () => {
    if (REAL) return void step('got_money'); // the card opens by itself once the server says paid
    confirmPaid();
    router.replace('/worker/card');
  };

  const text = {
    code: ['Show this code', `${gig.shop} types it in and starts your shift.`],
    working: ['You’re on the clock', `${gig.job} at ${gig.shop}. You both see the same clock.`],
    confirm: [`Did ${pay} arrive?`, 'Check your UPI app or bank message first. Tap the button only when you can see the money.'],
  }[stage as 'code' | 'working' | 'confirm'];

  return (
    <Screen bg={C.plum} light>
      <View style={{ gap: 6, paddingTop: 20 }}>
        <Heading size={42} lh={1.08} color={C.white}>{text[0]}</Heading>
        <Txt size={18} color={C.white}>{text[1]}</Txt>
      </View>

      {stage === 'code' && (
        <View style={{ gap: 14 }}>
          <StartCode code={code} />
          {!REAL && <View style={{ backgroundColor: C.chip, borderRadius: 16, padding: 14 }}><Txt size={16} color={C.white}>Sample app: a pretend owner starts it in a few seconds.</Txt></View>}
        </View>
      )}
      {stage === 'working' && (
        <View style={{ gap: 26 }}>
          <View><Txt f="heavy" size={76} lh={1.1} color={C.yellow}>{pay}</Txt><Txt size={18} color={C.white}>for {plural(gig.hours, 'hour')}, paid when you finish</Txt></View>
          <WorkClock dark startedAt={startedAt} hours={gig.hours} />
          {REAL && <UpiBox />}
        </View>
      )}
      {stage === 'confirm' && (
        <View style={{ backgroundColor: C.softPink, borderRadius: 26, padding: 22 }}>
          <Txt f="semi">{REAL && !sent ? `${gig.shop} owes you` : `${gig.shop} is paying you`}</Txt>
          <Txt f="heavy" size={64} lh={1.15}>{pay}</Txt>
          <Txt size={16}>{!REAL ? 'Sample app: no real money was sent.' : sent ? 'They opened their payment app.' : 'They haven’t opened their payment app yet.'}</Txt>
        </View>
      )}
      {REAL && stage === 'confirm' && <UpiBox />}

      <View style={{ gap: 6 }}>
        {stage === 'code' && <Btn label="Waiting for the owner…" bg={C.yellow} fg={C.ink} disabled onPress={() => {}} />}
        {stage === 'working' && <Btn label="I’m done" bg={C.yellow} fg={C.ink} disabled={busy} onPress={() => { if (REAL) void step('finish'); else setShiftStage('confirm'); }} />}
        {stage === 'confirm' && <Btn label="I’ve received the money" bg={C.yellow} fg={C.ink} disabled={busy} onPress={got} />}
        {!!problem && <Txt accessibilityRole="alert" f="semi" size={16} color={C.softPink} center>{problem}</Txt>}
        <LinkBtn label={stage === 'confirm' ? 'No, not yet' : 'Report a problem'} color={C.white} onPress={() => setReport(true)} />
        {REAL && stage === 'confirm' && <LinkBtn label="Look for more work" color={C.white} onPress={() => router.dismissTo('/worker/home')} />}
      </View>
      <ReportSheet open={report} onClose={() => setReport(false)} title={stage === 'confirm' ? 'What happened with the money?' : 'What’s wrong?'} reasons={stage === 'confirm' ? ['Nothing arrived', 'Wrong amount', 'They want to pay later', 'Something else'] : ['Different work', 'They won’t start the shift', 'Feel unsafe', 'Something else']} side="worker" />
    </Screen>
  );
}
