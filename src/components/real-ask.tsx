import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useNow } from '@/lib/hooks';
import { OFFER_SECONDS, plural } from '@/lib/rules';
import { useDemo } from '@/state/demo';
import { useLive } from '@/state/live';
import { C } from '@/theme';
import { Leave } from './leave';
import { Ring } from './ring';
import { Screen } from './screen';
import { Btn, Heading, LinkBtn, Txt } from './ui';

/** Waiting for a real person to say yes. Everything here comes from the server. */
export function RealAsk() {
  const { search: s, ownerStep, maxKm } = useLive();
  const { hire } = useDemo();
  const [problem, setProblem] = useState('');
  const [leaving, setLeaving] = useState(false);
  const now = useNow(!!s?.asking);
  if (!s) return leaving ? null : <Leave to="/owner/post" />;

  const leave = async (step: 'cancel' | 'close', to: () => void) => {
    setLeaving(true);
    const p = await ownerStep(step);
    setProblem(p);
    if (p) return setLeaving(false);
    to();
  };
  const back = () => (router.canGoBack() ? router.back() : router.replace('/owner/post'));
  const toMap = () => { router.dismissTo('/owner/post'); router.push('/owner/track'); };

  const left = s.asking ? Math.max(0, Math.min(OFFER_SECONDS, Math.ceil((s.asking.until - now) / 1000))) : 0;
  const no = s.last ? `${s.last.name} ${s.last.status === 'declined' ? 'can’t come' : 'didn’t answer'}` : '';
  const right = hire?.time === 'Right now';
  const [title, sub] =
    hire ? [`${hire.person.name} said yes!`, right ? `They’re about ${hire.person.km} km away.` : `Booked for ${hire.time.toLowerCase()}.`]
    : s.status === 'failed' ? [no || 'Nobody took it', s.mode === 'pick' ? 'It happens. Pick someone else.' : 'This job has been open for two hours. Try again, or change it.']
    : s.asking ? [`Asking ${s.asking.name}`, `${no ? no + '. ' : ''}${s.mode === 'pick' ? 'They have 30 seconds to accept.' : `The ${no ? 'next closest' : 'closest'}${s.asking.km ? `, ${s.asking.km} km away` : ''}.`}`]
    : ['Still looking', `${s.asked ? `We asked ${plural(s.asked, 'person', 'people')} for ${s.skill}.` : `Nobody within ${maxKm} km is live for ${s.skill} right now.`} Your job is on the map, and the first person nearby to take it gets it.`];

  return (
    <Screen bg={C.pink} light pad={28}>
      <View style={{ gap: 10, paddingTop: 44 }}>
        <Heading size={46} color={C.white} center>{title}</Heading>
        <Txt size={19} color={C.white} center>{sub}</Txt>
        {!!problem && <Txt accessibilityRole="alert" f="semi" size={17} color={C.yellow} center>{problem}</Txt>}
      </View>
      {hire ? <Ring part={1} text="Hired" big={false} /> : s.asking ? <Ring part={left / OFFER_SECONDS} text={String(left)} /> : s.status === 'open' ? <Ring part={0} text="Posted" big={false} /> : null}
      <View style={{ gap: 10 }}>
        {hire ? (
          <>
            <Btn label={right ? 'See the job' : 'See the booking'} bg={C.white} fg={C.ink} onPress={toMap} />
            <LinkBtn label="Cancel this hire" color={C.white} size={18} onPress={() => leave('cancel', back)} />
          </>
        ) : s.status === 'failed' ? <Btn label="Go back" bg={C.white} fg={C.ink} disabled={leaving} onPress={() => leave('close', back)} />
          : (
            <>
              {s.mode === 'nearest' && !s.asking && <Btn label="Swipe and choose myself" bg={C.white} fg={C.ink} disabled={leaving} onPress={() => leave('cancel', () => router.replace('/owner/swipe'))} />}
              <LinkBtn label="Cancel request" color={C.white} size={18} onPress={() => leave('cancel', back)} />
            </>
          )}
      </View>
    </Screen>
  );
}
