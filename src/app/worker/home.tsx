import { StatusBar } from 'expo-status-bar';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icons';
import { DarkMap } from '@/components/maps';
import { HAS_MAP, RealMap } from '@/components/real-map';
import { Btn, Heading, Press, Txt } from '@/components/ui';
import { GIGS } from '@/data/sample';
import { metresBetween, metresFrom, regionAt } from '@/lib/geo';
import { useAppWidth } from '@/lib/hooks';
import { gigPlace, METRES_PER_STEP, useNear } from '@/lib/near';
import { bubbleSize, plural, rupees } from '@/lib/rules';
import { useDemo } from '@/state/demo';
import { useFollowMe, usePlace } from '@/state/place';
import { C } from '@/theme';

const JOB_ARRIVES_AFTER = 9000; // a pretend job request comes in while you look around

export default function WorkerHome() {
  const { worker, live, setLive, earned, shift, startShift, offerSeen, setOfferSeen, notice, setNotice } = useDemo();
  const [picked, setPicked] = useState('packing');
  const [box, setBox] = useState(0);
  const width = useAppWidth();
  const insets = useSafeAreaInsets();
  const busy = !!shift && shift.stage !== 'paid';
  const gig = GIGS.find((g) => g.id === picked) ?? GIGS[0];

  const turnOn = useFollowMe(live && !busy); // off means off: nothing follows you on a break
  const { me, base, setBase, status } = usePlace();
  const near = useNear(gig);
  const wandered = !!me && !!base && !busy && metresBetween(me, base) > 400;
  useEffect(() => {
    if (wandered) setBase(me); // far from where we started: place the sample jobs around you again
  }, [wandered, me, setBase]);

  useFocusEffect(
    useCallback(() => {
      if (!live || busy || offerSeen) return;
      const mine = GIGS.filter((g) => worker.skills.includes(g.skill));
      const job = mine.find((g) => g.start === 'Right now') ?? mine[0];
      if (!job) return; // no nearby job needs this worker's skills
      const t = setTimeout(() => {
        setOfferSeen(true);
        setNotice('');
        router.push(`/worker/offer?gig=${job.id}`);
      }, JOB_ARRIVES_AFTER);
      return () => clearTimeout(t);
    }, [live, busy, offerSeen, worker.skills, setOfferSeen, setNotice]),
  );

  const toggle = () => { setNotice(''); if (!live) setOfferSeen(false); setLive(!live); };
  const take = () => { setNotice(''); startShift(gig); router.push('/worker/shift'); };

  // Bubbles are placed on a 390 x 440 drawing (below the top bar) and squeezed to fit this phone.
  const kx = width / 390;
  const topBar = insets.top + 84;
  const ky = Math.max(0.4, (box - 34 - topBar) / 425);
  const k = Math.min(1, kx, Math.max(0.68, ky));
  const at = (x: number, y: number, size: number) => ({ position: 'absolute' as const, left: x * kx - size / 2, top: topBar + (y - 92) * ky - size / 2, width: size, height: size });
  const ring = 250 * k;
  // With a real location the bubbles sit on their true spots, and the map is zoomed to match.
  const real = HAS_MAP && live && !!me && !!base;
  const q = Math.min(kx, ky);
  const you = { x: 196 * kx, y: topBar + 238 * ky };
  const spot = (g: (typeof GIGS)[number], size: number) => {
    if (!real) return at(g.x, g.y, size);
    const m = metresFrom(me, gigPlace(g, base));
    return { position: 'absolute' as const, left: you.x + (m.east / METRES_PER_STEP) * q - size / 2, top: you.y - (m.north / METRES_PER_STEP) * q - size / 2, width: size, height: size };
  };

  const panelBg = busy ? C.yellow : !live ? C.chip : gig.bg === C.pink ? C.softPink : gig.bg;
  const fg = live || busy ? C.ink : C.white;

  return (
    <View style={{ flex: 1, backgroundColor: C.plum }}>
      <StatusBar style="light" />
      <View onLayout={(e) => setBox(e.nativeEvent.layout.height)} style={{ flex: 1, minHeight: 0 }}>
        {box > 0 && (
          <>
            <View style={{ position: 'absolute', left: 0, top: 0, width, height: box }}>
              {real ? <RealMap dark label="Map of jobs around you" bottom={34} region={regionAt(me, you.x, you.y, width, box, METRES_PER_STEP / q)} /> : <DarkMap width={width} height={box + 40} />}
            </View>
            <View style={at(196, 330, ring)}>
              <Svg width={ring} height={ring} viewBox="0 0 250 250">
                <Circle cx={125} cy={125} r={120} fill="none" stroke={live ? C.yellow : C.chip} strokeWidth={3} strokeDasharray={[4, 10]} strokeLinecap="round" />
                <Circle cx={125} cy={125} r={17} fill={C.white} />
                <Circle cx={125} cy={125} r={10} fill={live ? C.pink : '#8a6a80'} />
              </Svg>
            </View>
            {live && !busy && GIGS.map((g) => {
              const size = bubbleSize(g.pay) * k;
              const on = g.id === picked;
              return (
                <Press key={g.id} aria-pressed={on} accessibilityState={{ selected: on }} accessibilityLabel={`${g.job}, ${g.pay} rupees`} onPress={() => setPicked(g.id)} style={[spot(g, size), { borderRadius: size / 2, backgroundColor: g.bg, borderWidth: on ? 6 : 0, borderColor: g.bg === C.white ? C.pink : C.white, alignItems: 'center', justifyContent: 'center' }]}>
                  <Txt f="heavy" size={(g.pay >= 500 ? 27 : 22) * k} lh={1.1} color={g.fg} maxFontSizeMultiplier={1}>{rupees(g.pay)}</Txt>
                  <Txt f="semi" size={Math.max(12, 14 * k)} lh={1.2} color={g.fg} maxFontSizeMultiplier={1}>{g.tag}</Txt>
                </Press>
              );
            })}
          </>
        )}
        <View style={{ position: 'absolute', left: 16, right: 16, top: insets.top + 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Press accessibilityRole="switch" accessibilityLabel={live ? 'You’re live' : 'You’re off'} accessibilityState={{ checked: live }} aria-checked={live} onPress={toggle} style={{ height: 56, borderRadius: 28, paddingLeft: 8, paddingRight: 22, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: live ? C.pink : C.chip }}>
            <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: live ? C.pinkDark : C.ink }}><Icon name="power" color={C.white} /></View>
            <Txt f="bold" size={20} color={C.white}>{live ? 'You’re live' : 'You’re off'}</Txt>
          </Press>
          <Press accessibilityLabel={`${rupees(earned)} earned. See my card`} onPress={() => router.push('/worker/card')} style={{ height: 56, borderRadius: 28, paddingHorizontal: 20, justifyContent: 'center', backgroundColor: C.white }}>
            <Txt f="heavy" size={20}>{rupees(earned)}</Txt>
          </Press>
        </View>
        {!notice && live && !busy && (status === 'denied' || status === 'off') && (
          <Press onPress={turnOn} style={{ position: 'absolute', left: 16, right: 16, top: insets.top + 80, minHeight: 44, backgroundColor: C.white, borderRadius: 14, padding: 12 }}><Txt f="semi" size={16} center>Location is off. Tap to turn it on.</Txt></Press>
        )}
        {!!notice && (
          <View style={{ position: 'absolute', left: 16, right: 16, top: insets.top + 80, backgroundColor: C.white, borderRadius: 14, padding: 12 }}><Txt accessibilityRole="alert" f="semi" size={16} center>{notice}</Txt></View>
        )}
      </View>

      <View style={{ minHeight: 290 + insets.bottom, marginTop: -30, backgroundColor: panelBg, borderTopLeftRadius: 30, borderTopRightRadius: 30, paddingHorizontal: 24, paddingTop: 22, paddingBottom: insets.bottom + 24, justifyContent: 'space-between', gap: 14 }}>
        <View style={{ gap: 2 }}>
          <Heading size={32} color={fg}>{busy ? 'You have a job on' : live ? gig.job : 'Taking a break'}</Heading>
          <Txt size={18} color={fg}>{busy ? `${shift.gig.job}, ${shift.gig.shop}` : live ? `${gig.shop}, ${near.walk} min walk` : 'Nobody can send you work until you go live.'}</Txt>
        </View>
        {live && !busy && (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {[[rupees(gig.pay), 'paid today'], [plural(gig.hours, 'hour'), 'of work'], [gig.start, 'start']].map(([v, label]) => (
              <View key={label} style={{ flex: 1 }}><Txt f="heavy" size={25} lh={1.12} color={fg}>{v}</Txt><Txt f="medium" size={15} color={fg}>{label}</Txt></View>
            ))}
          </View>
        )}
        {busy ? <Btn label="Go to my job" bg={C.ink} onPress={() => router.push('/worker/shift')} /> : live ? <Btn label="I’m in" bg={C.ink} onPress={take} /> : <Btn label="Go live" bg={C.yellow} fg={C.ink} onPress={toggle} />}
      </View>
    </View>
  );
}
