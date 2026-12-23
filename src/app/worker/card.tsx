import { router } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useRef, useState, type ComponentRef } from 'react';
import { Platform, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { CardArt } from '@/components/people';
import { PastJobs } from '@/components/past-jobs';
import { RateRow } from '@/components/rate-row';
import { Screen } from '@/components/screen';
import { UpiBox } from '@/components/upi-box';
import { Btn, Heading, LinkBtn, Press, Sheet, Tag, Txt } from '@/components/ui';
import { useAppWidth } from '@/lib/hooks';
import { lastFive, streak } from '@/lib/pay';
import { indiaToday, plural, rupees } from '@/lib/rules';
import { REAL } from '@/lib/supabase';
import { useDemo } from '@/state/demo';
import { useLive } from '@/state/live';
import { APP_NAME, C } from '@/theme';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function WorkerCard() {
  const { worker, shift, earned, done, cancelShift } = useDemo();
  const { workerStep, rate, days: workDays } = useLive();
  const [past, setPast] = useState(false);
  const card = useRef<ComponentRef<typeof View>>(null);
  const [message, setMessage] = useState('');
  const width = useAppWidth();
  const justPaid = shift?.stage === 'paid' ? shift.gig : null;

  // Sample streak: the three days before today, plus today once a shift is paid.
  const worked = 3 + (justPaid ? 1 : 0);
  const today = new Date().getDay();
  const inARow = streak(workDays, indiaToday());
  const boxes = REAL ? lastFive(workDays, indiaToday()) : [-3, -2, -1, 0, 1].map((d, i) => ({ name: DAYS[(today + d + 7) % 7], worked: i < worked }));

  const skills = [...worker.skills].sort((a, b) => (done[b] ?? 0) - (done[a] ?? 0)).slice(0, 3);
  if (justPaid && !skills.includes(justPaid.skill)) skills.splice(2, 1, justPaid.skill);

  const share = async () => {
    try {
      if (Platform.OS === 'web' || !(await Sharing.isAvailableAsync())) return setMessage('Sharing opens WhatsApp, Instagram and more when you use the app on a phone.');
      const file = await captureRef(card, { format: 'png', quality: 1 });
      await Sharing.shareAsync(file, { mimeType: 'image/png', dialogTitle: 'Share my skill card' });
    } catch {
      setMessage('The card could not be shared this time. Please try again.');
    }
  };
  const more = () => { router.dismissTo('/worker/home'); if (justPaid) { cancelShift(); if (REAL) void workerStep('close'); } };

  return (
    <Screen bg={C.plum} light>
      <View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <Heading size={justPaid ? 44 : 38} color={C.white} numberOfLines={1} adjustsFontSizeToFit style={{ flex: 1 }}>{justPaid ? `${rupees(justPaid.pay)} is yours` : `${rupees(earned)} earned`}</Heading>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Txt size={18} color={C.white}>{justPaid ? 'You confirmed it arrived' : 'All your shifts so far'}</Txt>
          <Press onPress={() => router.dismissTo('/')} hitSlop={10}><Txt f="semi" size={15} color={C.plumHint} style={{ textDecorationLine: 'underline' }}>Switch side</Txt></Press>
        </View>
      </View>

      <View ref={card} collapsable={false} style={{ height: Math.min(392, ((width - 48) * 392) / 342), borderRadius: 30, backgroundColor: C.softPink, overflow: 'hidden' }}>
        <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}><CardArt /></View>
        <Txt f="heavy" size={40} lh={1.05} style={{ position: 'absolute', left: 20, top: 18, maxWidth: '62%' }}>{worker.name},{'\n'}{worker.age}</Txt>
        <Txt f="heavy" size={18} style={{ position: 'absolute', right: 18, top: 12 }}>{APP_NAME}</Txt>
        <View style={{ position: 'absolute', left: 20, bottom: 20, gap: 8, alignItems: 'flex-start' }}>
          {skills.map((k) => <Tag key={k} size={17} bg={done[k] ? C.ink : C.pink} label={done[k] ? `${k}, ${plural(done[k], 'shift')}` : `${k}, just added`} />)}
        </View>
      </View>

      {REAL && justPaid && (
        <View style={{ gap: 8 }}>
          <Txt f="semi" color={C.white}>{shift?.score ? 'Thanks, that’s saved.' : `How was ${justPaid.shop}?`}</Txt>
          <RateRow dark score={shift?.score ?? 0} onPick={(n) => void rate('worker', n)} />
        </View>
      )}
      <View style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
          <Txt f="semi" color={C.white}>{REAL ? (inARow ? `${plural(inARow, 'day')} in a row` : 'Work today to start a streak') : `${worked} days in a row`}</Txt>
          {!REAL && <Txt f="semi" color={C.yellow}>{5 - worked} more for early access</Txt>}
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {boxes.map((d) => (
            <View key={d.name} accessible accessibilityLabel={`${d.name}, ${d.worked ? 'worked' : 'not yet'}`} style={{ flex: 1, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: d.worked ? C.yellow : C.chip }}>
              <Txt f="strong" size={16} color={d.worked ? C.ink : C.white}>{d.name}</Txt>
            </View>
          ))}
        </View>
      </View>
      {REAL && !justPaid && <UpiBox />}
      {REAL && <LinkBtn label="Past jobs" color={C.white} onPress={() => setPast(true)} />}
      <PastJobs side="work" open={past} onClose={() => setPast(false)} />
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Btn label="Share my card" size={20} bg={C.yellow} fg={C.ink} onPress={share} style={{ flex: 1 }} />
        <Btn label="Find more" size={20} bg={C.chip} onPress={more} style={{ flex: 1 }} />
      </View>
      <Sheet open={!!message} onClose={() => setMessage('')} title="Share my card">
        <Txt>{message}</Txt>
        <Btn label="OK" onPress={() => setMessage('')} />
      </Sheet>
    </Screen>
  );
}
