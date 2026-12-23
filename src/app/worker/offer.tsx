import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';

import { JobCard } from '@/components/job-card';
import { Leave } from '@/components/leave';
import { Screen } from '@/components/screen';
import { SlideToAccept } from '@/components/slide-to-accept';
import { Heading, LinkBtn, Txt } from '@/components/ui';
import { GIGS } from '@/data/sample';
import { useCountdown, useNow } from '@/lib/hooks';
import { OFFER_SECONDS, plural, rupees } from '@/lib/rules';
import { REAL } from '@/lib/supabase';
import { useDemo } from '@/state/demo';
import { useLive } from '@/state/live';
import { useFollowMe } from '@/state/place';
import { C } from '@/theme';

export default function Offer() {
  const { gig: id } = useLocalSearchParams<{ gig?: string }>();
  const { startShift, setNotice } = useDemo();
  useFollowMe(true);
  const { offer, answer } = useLive();
  const [asked] = useState(offer); // the one this screen opened for
  const gig = REAL ? asked?.gig : GIGS.find((g) => g.id === id);
  const sample = useCountdown(OFFER_SECONDS, id, !REAL);
  const now = useNow(REAL, 250);
  const left = REAL ? Math.max(0, Math.min(OFFER_SECONDS, Math.ceil(((asked?.until ?? 0) - now) / 1000))) : sample;
  const answered = useRef(false); // one answer only: a late slide cannot take an expired job

  const leave = (message = '') => {
    if (answered.current) return;
    answered.current = true;
    setNotice(message);
    router.dismissTo('/worker/home');
  };
  const no = () => { if (REAL && !answered.current) void answer(false); leave(); };
  const take = async () => {
    if (answered.current || !gig) return;
    answered.current = true;
    if (REAL) {
      const problem = await answer(true);
      if (!problem) return router.replace('/worker/shift');
      answered.current = false;
      return leave(problem);
    }
    startShift(gig);
    router.replace('/worker/shift');
  };
  useEffect(() => {
    // It also closes when the shop cancels.
    if (left === 0) leave('Time ran out, so that job went to someone else.');
    else if (REAL && asked && offer?.id !== asked.id) leave(left > 2 ? `${gig?.shop} cancelled that job.` : 'Time ran out, so that job went to someone else.');
  });

  if (!gig) return <Leave to="/worker/home" />;
  const start = gig.start === 'Right now' ? 'Start now' : `Start ${gig.start.toLowerCase()}`;
  return (
    <Screen bg={C.pink} light>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <Txt f="bold" size={22} lh={1.2} color={C.white} style={{ flex: 1, maxWidth: 240 }}>{gig.home ? 'Someone near you needs help at home' : 'A shop near you needs help'}</Txt>
        <View accessible accessibilityLabel={`${left} seconds left`} style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' }}><Txt f="heavy" size={28} lh={1.2} color={C.yellow}>{left}</Txt></View>
      </View>
      <View>
        <Txt f="heavy" size={112} lh={1.05} color={C.white} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1} style={{ letterSpacing: -2 }}>{rupees(gig.pay)}</Txt>
        <Heading color={C.white}>{gig.job}</Heading>
        <Txt size={18} color={C.white} style={{ marginTop: 4 }}>{start}, {plural(gig.hours, 'hour')}, paid the same day.</Txt>
      </View>
      <JobCard gig={gig} />
      <View style={{ gap: 6 }}>
        <SlideToAccept label="Slide to take it" onDone={take} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-evenly' }}>
          <LinkBtn label="Not this one" color={C.white} size={17} onPress={no} />
          <LinkBtn label="Take it" color={C.white} size={17} onPress={take} />
        </View>
      </View>
    </Screen>
  );
}
