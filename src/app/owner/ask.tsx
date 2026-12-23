import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { RealAsk } from '@/components/real-ask';
import { Ring } from '@/components/ring';
import { Screen } from '@/components/screen';
import { Btn, Heading, LinkBtn, Txt } from '@/components/ui';
import { PEOPLE } from '@/data/sample';
import { useCountdown } from '@/lib/hooks';
import { nextNearest, OFFER_SECONDS, plural, walkMinutes } from '@/lib/rules';
import { REAL } from '@/lib/supabase';
import type { Person } from '@/lib/types';
import { useDemo } from '@/state/demo';
import { C } from '@/theme';

const ANSWER_AFTER = 4; // pretend workers answer after four seconds

/** Asks one person, or in "nearest" mode asks the closest and moves to the next if they say no. */
function SampleAsk() {
  const { person: id, mode, time } = useLocalSearchParams<{ person?: string; mode?: string; time?: string }>();
  const { draft, startHire, setHireStage } = useDemo();
  const nearest = mode === 'nearest';
  const when = time === 'Tomorrow' ? 'Tomorrow' : draft.time;

  const [who, setWho] = useState(() => (nearest ? nextNearest(PEOPLE, draft.skill, []) : PEOPLE.find((p) => String(p.id) === id)));
  const [asked, setAsked] = useState<Person['id'][]>([]);
  const [saidNo, setSaidNo] = useState('');
  const [state, setState] = useState<'asking' | 'yes' | 'no'>(who ? 'asking' : 'no');
  const left = useCountdown(OFFER_SECONDS, who?.id, state === 'asking');

  useEffect(() => {
    if (state !== 'asking' || !who) return;
    const silent = who.reply === 'silent';
    const t = setTimeout(() => {
      if (who.reply === 'yes') {
        startHire(who, when);
        return setState('yes');
      }
      const all = [...asked, who.id];
      const next = nearest ? nextNearest(PEOPLE, draft.skill, all) : undefined;
      setAsked(all);
      setSaidNo(silent ? `${who.name} didn’t answer.` : `${who.name} can’t come.`);
      if (next) setWho(next);
      else setState('no');
    }, (silent ? OFFER_SECONDS : ANSWER_AFTER) * 1000);
    return () => clearTimeout(t);
  }, [asked, draft.skill, nearest, startHire, state, when, who]);

  const back = () => (router.canGoBack() ? router.back() : router.replace('/owner/post'));
  const toMap = () => { router.dismissTo('/owner/post'); router.push('/owner/track'); };
  const minutes = who ? walkMinutes(who.km) : 0;

  let title = `Asking ${who?.name}`;
  let sub = `${saidNo ? saidNo + ' ' : ''}${nearest ? `${who?.name} is ${saidNo ? 'the next closest' : 'the closest'}, ${who?.km} km away.` : 'They have 30 seconds to accept.'}`;
  if (state === 'yes') {
    title = `${who?.name} said yes!`;
    sub = when === 'Right now' ? `On the way, about ${plural(minutes, 'minute')} on foot.` : `Booked for ${when.toLowerCase()}.`;
  } else if (state === 'no') {
    title = nearest ? 'Nobody is free nearby' : saidNo.replace('.', '');
    sub = nearest ? (asked.length ? `We asked ${plural(asked.length, 'person', 'people')} within 3 km for ${draft.skill}.` : `Nobody within 3 km lists ${draft.skill} yet.`) + ' You can look through everyone yourself.' : 'It happens. Pick someone else.';
  }

  return (
    <Screen bg={C.pink} light pad={28}>
      <View style={{ gap: 10, paddingTop: 44 }}>
        <Heading size={46} color={C.white} center>{title}</Heading>
        <Txt size={19} color={C.white} center>{sub}</Txt>
      </View>
      {state === 'asking' && <Ring part={left / OFFER_SECONDS} text={String(left)} />}
      {state === 'yes' && <Ring part={1} text="Hired" big={false} />}
      <View style={{ gap: 10 }}>
        {state === 'asking' && <LinkBtn label="Cancel request" color={C.white} size={18} onPress={back} />}
        {state === 'yes' && (
          <>
            <Btn label={when === 'Right now' ? 'See them on the map' : 'See the booking'} bg={C.white} fg={C.ink} onPress={toMap} />
            <LinkBtn label="Cancel this hire" color={C.white} size={18} onPress={() => { setHireStage('done'); back(); }} />
          </>
        )}
        {state === 'no' && (
          <>
            {nearest && <Btn label="Swipe and choose myself" bg={C.white} fg={C.ink} onPress={() => router.replace('/owner/swipe')} />}
            {nearest ? <LinkBtn label="Change the job" color={C.white} size={18} onPress={back} /> : <Btn label="Go back" bg={C.white} fg={C.ink} onPress={back} />}
          </>
        )}
      </View>
    </Screen>
  );
}

export default REAL ? RealAsk : SampleAsk;
