import { router } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useRef, useState, type ComponentRef } from 'react';
import { Platform, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { CardArt } from '@/components/people';
import { Screen } from '@/components/screen';
import { Btn, Heading, Press, Sheet, Tag, Txt } from '@/components/ui';
import { useAppWidth } from '@/lib/hooks';
import { plural, rupees } from '@/lib/rules';
import { REAL } from '@/lib/supabase';
import { useDemo } from '@/state/demo';
import { useLive } from '@/state/live';
import { APP_NAME, C } from '@/theme';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function WorkerCard() {
  const { worker, shift, earned, done, cancelShift } = useDemo();
  const { workerStep } = useLive();
  const card = useRef<ComponentRef<typeof View>>(null);
  const [message, setMessage] = useState('');
  const width = useAppWidth();
  const justPaid = shift?.stage === 'paid' ? shift.gig : null;

  // Sample streak: the three days before today, plus today once a shift is paid.
  const worked = 3 + (justPaid ? 1 : 0);
  const today = new Date().getDay();
  const days = [-3, -2, -1, 0, 1].map((d) => DAYS[(today + d + 7) % 7]);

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

      {/* The streak is a sample until step 5 counts real days. */}
      {!REAL && <View style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
          <Txt f="semi" color={C.white}>{worked} days in a row</Txt>
          <Txt f="semi" color={C.yellow}>{5 - worked} more for early access</Txt>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {days.map((d, i) => (
            <View key={d} accessible accessibilityLabel={`${d}, ${i < worked ? 'worked' : 'not yet'}`} style={{ flex: 1, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: i < worked ? C.yellow : C.chip }}>
              <Txt f="strong" size={16} color={i < worked ? C.ink : C.white}>{d}</Txt>
            </View>
          ))}
        </View>
      </View>}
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
