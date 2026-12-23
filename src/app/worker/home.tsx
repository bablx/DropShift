import { StatusBar } from 'expo-status-bar';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icons';
import { DarkMap, MeDot } from '@/components/maps';
import { HAS_MAP, RealMap } from '@/components/real-map';
import { JobBadge, SkillArt } from '@/components/skill-art';
import { Btn, Heading, Press, Txt } from '@/components/ui';
import { GIGS } from '@/data/sample';
import { metresBetween, regionAt } from '@/lib/geo';
import { useAppWidth } from '@/lib/hooks';
import { gigPlace, METRES_PER_STEP, useNear } from '@/lib/near';
import { bubbleSize, plural, rupees } from '@/lib/rules';
import { REAL } from '@/lib/supabase';
import type { Gig } from '@/lib/types';
import { useDemo } from '@/state/demo';
import { useLive } from '@/state/live';
import { useFollowMe, usePlace } from '@/state/place';
import { C } from '@/theme';

const JOB_ARRIVES_AFTER = 9000; // a pretend job request comes in while you look around

export default function WorkerHome() {
  const { worker, live, setLive, earned, shift, startShift, offerSeen, setOfferSeen, notice, setNotice } = useDemo();
  const [picked, setPicked] = useState('packing');
  const [box, setBox] = useState(0);
  const [scale, setScale] = useState(1); // how big to draw the bubbles on the real map
  const width = useAppWidth();
  const insets = useSafeAreaInsets();
  const owed = REAL && shift?.stage === 'confirm'; // waiting for money, and free for other work
  const busy = !!shift && shift.stage !== 'paid' && !owed;
  const { gigs, claim, maxKm } = useLive();
  const [taking, setTaking] = useState(false);
  const found: Gig | undefined = gigs.find((g) => g.id === picked) ?? gigs[0];
  const gig = found ?? GIGS[0]; // only drawn when `found`

  const turnOn = useFollowMe(live && !busy); // off means off: nothing follows you on a break
  const { me, base, setBase, status } = usePlace();
  const near = useNear(gig);
  const wandered = !!me && !!base && !busy && metresBetween(me, base) > 400;
  useEffect(() => {
    if (wandered && !REAL) setBase(me); // far from where we started: place the sample jobs around you again
  }, [wandered, me, setBase]);

  useFocusEffect(
    useCallback(() => {
      if (REAL || !live || busy || offerSeen) return;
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
  const take = async () => {
    setNotice('');
    if (REAL) {
      if (taking) return;
      setTaking(true);
      const problem = await claim(gig.id);
      setTaking(false);
      if (problem) return setNotice(problem);
      return router.push('/worker/shift');
    }
    startShift(gig);
    router.push('/worker/shift');
  };

  // Bubbles are placed on a 390 x 440 drawing (below the top bar) and squeezed to fit this phone.
  const kx = width / 390;
  const topBar = insets.top + 84;
  const ky = Math.max(0.4, (box - 34 - topBar) / 425);
  const k = Math.min(1, kx, Math.max(0.68, ky));
  const at = (x: number, y: number, size: number) => ({ position: 'absolute' as const, left: x * kx - size / 2, top: topBar + (y - 92) * ky - size / 2, width: size, height: size });
  const ring = 250 * k;
  // With a real location the bubbles are pinned to the map, so they move with it when you drag or zoom.
  const real = HAS_MAP && live && !!me && !!base;
  const q = Math.min(kx, ky);
  // Real jobs can be far away: start zoomed out just enough to show the closest few. Whole steps keep the map still.
  const reach = REAL && me ? gigs.map((g) => metresBetween(me, gigPlace(g, me))).sort((a, b) => a - b).slice(0, 6).at(-1) ?? 0 : 0;
  const out = Math.max(1, Math.ceil(reach / 700));
  const you = { x: 196 * kx, y: topBar + 238 * ky };
  const bubble = (g: Gig, z = 1) => {
    const size = bubbleSize(g.pay) * k * z;
    const on = g.id === gig.id;
    return { size, on, label: `${g.job}, ${g.pay} rupees`, art: <JobBadge skill={g.skill} pay={g.pay} color={g.bg} on={on} size={size} /> };
  };

  const panelBg = busy ? C.yellow : !live ? C.chip : !found ? C.softPink : gig.bg === C.pink ? C.softPink : gig.bg;
  const fg = live || busy ? C.ink : C.white;

  return (
    <View style={{ flex: 1, backgroundColor: C.plum }}>
      <StatusBar style="light" />
      <View onLayout={(e) => setBox(e.nativeEvent.layout.height)} style={{ flex: 1, minHeight: 0 }}>
        {box > 0 && (
          <>
            <View style={{ position: 'absolute', left: 0, top: 0, width, height: box }}>
              {real ? (
                <RealMap
                  dark label="Map of jobs around you" bottom={34} onScale={setScale}
                  region={regionAt(me, you.x, you.y, width, box, (METRES_PER_STEP * out) / q)}
                  ring={{ at: me, metres: 120 * METRES_PER_STEP }}
                  pins={[
                    { id: 'me', at: me, art: <MeDot color={C.pink} />, label: 'You are here' },
                    ...(busy ? [] : gigs.map((g) => {
                      const b = bubble(g, scale);
                      return { id: g.id, at: gigPlace(g, base), label: b.label, top: b.on, onPress: () => setPicked(g.id), art: <View style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}>{b.art}</View> };
                    })),
                  ]}
                />
              ) : <DarkMap width={width} height={box + 40} />}
            </View>
            {!real && <View style={at(196, 330, ring)}>
              <Svg width={ring} height={ring} viewBox="0 0 250 250">
                <Circle cx={125} cy={125} r={120} fill="none" stroke={live ? C.yellow : C.chip} strokeWidth={3} strokeDasharray={[4, 10]} strokeLinecap="round" />
                <Circle cx={125} cy={125} r={17} fill={C.white} />
                <Circle cx={125} cy={125} r={10} fill={live ? C.pink : '#8a6a80'} />
              </Svg>
            </View>}
            {!real && live && !busy && gigs.map((g) => {
              const b = bubble(g);
              return <Press key={g.id} aria-pressed={b.on} accessibilityState={{ selected: b.on }} accessibilityLabel={b.label} onPress={() => setPicked(g.id)} style={[at(g.x, g.y, b.size), { alignItems: 'center' }]}>{b.art}</Press>;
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
        {!notice && owed && !(live && (status === 'denied' || status === 'off')) && (
          <Press onPress={() => router.push('/worker/shift')} style={{ position: 'absolute', left: 16, right: 16, top: insets.top + 80, minHeight: 44, backgroundColor: C.yellow, borderRadius: 14, padding: 12 }}><Txt f="semi" size={16} center>Did {rupees(shift.gig.pay)} from {shift.gig.shop} arrive? Tap to answer.</Txt></Press>
        )}
        {!!notice && (
          <View style={{ position: 'absolute', left: 16, right: 16, top: insets.top + 80, backgroundColor: C.white, borderRadius: 14, padding: 12 }}><Txt accessibilityRole="alert" f="semi" size={16} center>{notice}</Txt></View>
        )}
      </View>

      <View style={{ minHeight: 290 + insets.bottom, marginTop: -30, backgroundColor: panelBg, borderTopLeftRadius: 30, borderTopRightRadius: 30, paddingHorizontal: 24, paddingTop: 22, paddingBottom: insets.bottom + 24, justifyContent: 'space-between', gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Heading size={32} color={fg}>{busy ? 'You have a job on' : !live ? 'Taking a break' : found ? gig.job : 'Looking for work'}</Heading>
          <Txt size={18} color={fg}>{busy ? `${shift.gig.job}, ${shift.gig.shop}` : !live ? 'Nobody can send you work until you go live.' : found ? `${gig.shop}${gig.home ? ' (home)' : ''}, ${near.trip}` : `Keep this screen open. Jobs within ${maxKm} km show up here by themselves.`}</Txt>
        </View>
        {(busy || (live && found)) && <SkillArt skill={busy ? shift.gig.skill : gig.skill} size={60} />}
        </View>
        {live && !busy && found && (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {[[rupees(gig.pay), gig.start === 'Tomorrow' ? 'paid that day' : 'paid today'], [plural(gig.hours, 'hour'), 'of work'], [gig.start, 'start']].map(([v, label]) => (
              <View key={label} style={{ flex: 1 }}><Txt f="heavy" size={25} lh={1.12} color={fg}>{v}</Txt><Txt f="medium" size={15} color={fg}>{label}</Txt></View>
            ))}
          </View>
        )}
        {busy ? <Btn label="Go to my job" bg={C.ink} onPress={() => router.push('/worker/shift')} /> : live ? <Btn label={!found ? 'Waiting for jobs…' : taking ? 'One moment…' : 'I’m in'} disabled={!found || taking} bg={C.ink} onPress={take} /> : <Btn label="Go live" bg={C.yellow} fg={C.ink} onPress={toggle} />}
      </View>
    </View>
  );
}
