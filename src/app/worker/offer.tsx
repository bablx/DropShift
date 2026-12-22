import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef } from 'react';
import { View } from 'react-native';

import { JobCard } from '@/components/job-card';
import { Screen } from '@/components/screen';
import { SlideToAccept } from '@/components/slide-to-accept';
import { Heading, LinkBtn, Txt } from '@/components/ui';
import { GIGS } from '@/data/sample';
import { useCountdown } from '@/lib/hooks';
import { OFFER_SECONDS, plural, rupees } from '@/lib/rules';
import { useDemo } from '@/state/demo';
import { useFollowMe } from '@/state/place';
import { C } from '@/theme';

export default function Offer() {
  const { gig: id } = useLocalSearchParams<{ gig?: string }>();
  const { startShift, setNotice } = useDemo();
  useFollowMe(true);
  const gig = GIGS.find((g) => g.id === id);
  const left = useCountdown(OFFER_SECONDS, id);
  const answered = useRef(false); // one answer only: a late slide cannot take an expired job

  const leave = (message = '') => {
    if (answered.current) return;
    answered.current = true;
    setNotice(message);
    router.dismissTo('/worker/home');
  };
  const take = () => {
    if (answered.current || !gig) return;
    answered.current = true;
    startShift(gig);
    router.replace('/worker/shift');
  };
  useEffect(() => {
    if (left === 0) leave('Time ran out, so that job went to someone else.');
  });

  if (!gig) return <Redirect href="/worker/home" />;
  const start = gig.start === 'Right now' ? 'Start now' : `Start ${gig.start.toLowerCase()}`;
  return (
    <Screen bg={C.pink} light>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <Txt f="bold" size={22} lh={1.2} color={C.white} style={{ flex: 1, maxWidth: 240 }}>A shop near you needs help</Txt>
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
          <LinkBtn label="Not this one" color={C.white} size={17} onPress={() => leave()} />
          <LinkBtn label="Take it" color={C.white} size={17} onPress={take} />
        </View>
      </View>
    </Screen>
  );
}
