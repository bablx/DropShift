import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Linking, Platform, View } from 'react-native';

import { CodeInput } from '@/components/code-input';
import { JobCard } from '@/components/job-card';
import { ReportSheet } from '@/components/report-sheet';
import { Screen } from '@/components/screen';
import { Btn, Heading, LinkBtn, Txt } from '@/components/ui';
import { WorkClock } from '@/components/work-clock';
import { SAMPLE_CODE } from '@/data/sample';
import { directionsUrl } from '@/lib/geo';
import { useNear } from '@/lib/near';
import { plural, rupees } from '@/lib/rules';
import { useDemo, type Shift } from '@/state/demo';
import { useFollowMe, usePlace } from '@/state/place';
import { C } from '@/theme';

export default function ShiftScreen() {
  const { shift } = useDemo();
  if (!shift) return <Redirect href="/worker/home" />;
  if (shift.stage === 'paid') return <Redirect href="/worker/card" />;
  return shift.stage === 'going' ? <Going shift={shift} /> : <OnTheJob shift={shift} />;
}

function Going({ shift: { gig } }: { shift: Shift }) {
  const { worker, setShiftStage, cancelShift, setNotice } = useDemo();
  const now = gig.start === 'Right now';
  const turnOn = useFollowMe(true); // only on this screen: it stops the moment you arrive
  const { status } = usePlace();
  const { at, walk, here } = useNear(gig);
  const cancel = () => { setNotice('You gave that job back.'); router.dismissTo('/worker/home'); cancelShift(); };
  return (
    <Screen bg={C.yellow}>
      <Txt f="bold" size={22} lh={1.2}>It’s yours, {worker.name}</Txt>
      <View>
        <Txt f="heavy" size={now ? 112 : 76} lh={1.05} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1} style={{ letterSpacing: -2 }}>{now ? `${walk} min` : gig.start.replace('At ', '')}</Txt>
        <Heading>{here ? 'You’re here' : now ? 'Head over now' : 'Be there on time'}</Heading>
        <Txt size={18} style={{ marginTop: 4 }}>Ask for the start code when you get there.</Txt>
      </View>
      <View style={{ gap: 4 }}>
        <JobCard gig={gig} />
        {at
          ? <LinkBtn label="Open walking directions" size={17} onPress={() => Linking.openURL(directionsUrl(at, Platform.OS)).catch(() => {})} />
          : status === 'finding' ? <Txt size={16} center style={{ marginTop: 10 }}>Finding where you are…</Txt> : <LinkBtn label="Turn on location" size={17} onPress={turnOn} />}
      </View>
      <View style={{ gap: 6 }}>
        <Btn label="I’ve arrived" height={72} size={22} bg={C.ink} onPress={() => setShiftStage('code')} style={{ borderRadius: 24 }} />
        <LinkBtn label="I can’t make it" size={17} onPress={cancel} />
      </View>
    </Screen>
  );
}

function OnTheJob({ shift: { gig, stage, startedAt } }: { shift: Shift }) {
  const { setShiftStage, confirmPaid } = useDemo();
  const [code, setCode] = useState('');
  const [wrong, setWrong] = useState(false);
  const [report, setReport] = useState(false);
  const pay = rupees(gig.pay);

  const start = () => (code === SAMPLE_CODE ? setShiftStage('working') : (setWrong(true), setCode('')));
  const got = () => { confirmPaid(); router.replace('/worker/card'); };

  const text = {
    code: ['Type the start code', `Ask ${gig.shop} for the 4 numbers. Then the clock starts.`],
    working: ['You’re on the clock', `${gig.job} at ${gig.shop}. You both see the same clock.`],
    confirm: [`Did ${pay} arrive?`, 'Check your UPI app or bank message first. Say yes only when you can see the money.'],
  }[stage as 'code' | 'working' | 'confirm'];

  return (
    <Screen bg={C.plum} light>
      <View style={{ gap: 6, paddingTop: 20 }}>
        <Heading size={42} lh={1.08} color={C.white}>{text[0]}</Heading>
        <Txt size={18} color={C.white}>{text[1]}</Txt>
      </View>

      {stage === 'code' && (
        <View style={{ gap: 14 }}>
          <CodeInput label="Start code" dark length={4} value={code} onChange={(v) => { setCode(v); setWrong(false); }} />
          {wrong && <Txt accessibilityRole="alert" f="semi" color={C.softPink}>That code doesn’t match. Ask again and retry.</Txt>}
          <View style={{ backgroundColor: C.chip, borderRadius: 16, padding: 14 }}><Txt size={16} color={C.white}>Sample app: the code is {SAMPLE_CODE}.</Txt></View>
        </View>
      )}
      {stage === 'working' && (
        <View style={{ gap: 26 }}>
          <View><Txt f="heavy" size={76} lh={1.1} color={C.yellow}>{pay}</Txt><Txt size={18} color={C.white}>for {plural(gig.hours, 'hour')}, paid when you finish</Txt></View>
          <WorkClock dark startedAt={startedAt} hours={gig.hours} />
        </View>
      )}
      {stage === 'confirm' && (
        <View style={{ backgroundColor: C.softPink, borderRadius: 26, padding: 22 }}>
          <Txt f="semi">{gig.shop} says they sent</Txt>
          <Txt f="heavy" size={64} lh={1.15}>{pay}</Txt>
          <Txt size={16}>Sample app: no real money was sent.</Txt>
        </View>
      )}

      <View style={{ gap: 6 }}>
        {stage === 'code' && <Btn label="Start the clock" bg={C.yellow} fg={C.ink} disabled={code.length < 4} onPress={start} />}
        {stage === 'working' && <Btn label="I’m done" bg={C.yellow} fg={C.ink} onPress={() => setShiftStage('confirm')} />}
        {stage === 'confirm' && <Btn label="Yes, I got it" bg={C.yellow} fg={C.ink} onPress={got} />}
        <LinkBtn label={stage === 'confirm' ? 'No, not yet' : 'Report a problem'} color={C.white} onPress={() => setReport(true)} />
      </View>
      <ReportSheet open={report} onClose={() => setReport(false)} title={stage === 'confirm' ? 'What happened with the money?' : 'What’s wrong?'} reasons={stage === 'confirm' ? ['Nothing arrived', 'Wrong amount', 'They want to pay later', 'Something else'] : ['Different work', 'No start code', 'Feel unsafe', 'Something else']} />
    </Screen>
  );
}
