import * as Haptics from 'expo-haptics';
import { useEffect, useImperativeHandle, type Ref } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { Easing, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { useAppWidth } from '@/lib/hooks';
import { plural, tripLabel, WALK_KM } from '@/lib/rules';
import type { Person } from '@/lib/types';
import { C } from '@/theme';
import { Portrait } from './people';
import { Tag, Txt, Wrap } from './ui';

export type SwipeHandle = { fly: (dir: 1 | -1) => void };
const FAR_ENOUGH = 90;
const FLICK = 700;

export function SwipeCard({ person: p, top, onSwiped, ref }: { person: Person; top: boolean; onSwiped: (p: Person, dir: 1 | -1) => void; ref?: Ref<SwipeHandle> }) {
  const width = useAppWidth();
  const reduced = useReducedMotion();
  const x = useSharedValue(0);
  const front = useSharedValue(top ? 1 : 0);
  const leaving = useSharedValue(false);

  useEffect(() => {
    front.set(withTiming(top ? 1 : 0, { duration: reduced ? 0 : 180 }));
  }, [front, top, reduced]);

  const done = (dir: 1 | -1) => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onSwiped(p, dir);
  };
  const leave = (dir: 1 | -1) => {
    'worklet';
    if (leaving.get()) return;
    leaving.set(true);
    x.set(withTiming(dir * width * 1.4, { duration: 220, easing: Easing.bezier(0.23, 1, 0.32, 1) }, () => scheduleOnRN(done, dir)));
  };
  useImperativeHandle(ref, () => ({ fly: (dir) => leave(dir) }));

  const pan = usePanGesture({
    enabled: top,
    activeOffsetX: [-8, 8],
    onUpdate: (e) => {
      'worklet';
      if (!leaving.get()) x.set(e.translationX);
    },
    onDeactivate: (e) => {
      'worklet';
      const flick = Math.abs(e.velocityX) > FLICK && e.velocityX * e.translationX > 0;
      if (Math.abs(e.translationX) > FAR_ENOUGH || flick) leave(e.translationX > 0 ? 1 : -1);
      else if (!leaving.get()) x.set(withSpring(0, { duration: 400, dampingRatio: 0.8, velocity: e.velocityX }));
    },
  });

  const card = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }, { rotate: `${x.get() / 22}deg` }, { scale: interpolate(front.get(), [0, 1], [0.95, 1]) }],
  }));
  const yes = useAnimatedStyle(() => ({ opacity: interpolate(x.get(), [0, FAR_ENOUGH], [0, 1], 'clamp') }));
  const no = useAnimatedStyle(() => ({ opacity: interpolate(x.get(), [-FAR_ENOUGH, 0], [1, 0], 'clamp') }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        accessible={top}
        accessibilityLabel={`${p.name}, ${p.age}. ${tripLabel(p.km)}. ${p.line}`}
        style={[StyleSheet.absoluteFill, { borderRadius: 30, overflow: 'hidden', backgroundColor: p.look.bg }, card]}>
        <View style={{ flex: 1, minHeight: 0, overflow: 'hidden', paddingTop: 70 }}>
          <View style={{ position: 'absolute', right: -42, bottom: 90, width: 300, height: 300, borderRadius: 150, backgroundColor: p.look.halo }} />
          <View style={{ flex: 1, minHeight: 0 }}><Portrait look={p.look} /></View>
        </View>
        <View style={{ backgroundColor: C.ink, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 20, gap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 10 }}>
            <Txt f="heavy" size={34} lh={1.15} color={C.white}>{p.name}, {p.age}</Txt>
            <Txt f="bold" size={20} color={C.yellow}>{p.shifts ? plural(p.shifts, 'shift') : 'First shift'}</Txt>
          </View>
          <Txt color={C.white}>{p.line}</Txt>
          <View style={{ marginTop: 6 }}><Wrap>{p.tags.map((t) => <Tag key={t} label={t} bg={C.chip} />)}</Wrap></View>
        </View>
        <View style={{ position: 'absolute', left: 18, top: 18, backgroundColor: C.white, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 6 }}>
          <Txt f="bold" size={18} lh={1.25}>{tripLabel(p.km)}{p.km > WALK_KM ? '' : `, ${p.km} km`}</Txt>
        </View>
        <Animated.View style={[s.stamp, { left: 20, borderColor: C.blueDark, transform: [{ rotate: '-12deg' }] }, yes]}><Txt f="heavy" size={34} lh={1.2} color={C.blueDark}>Hire</Txt></Animated.View>
        <Animated.View style={[s.stamp, { right: 20, borderColor: C.pinkText, transform: [{ rotate: '12deg' }] }, no]}><Txt f="heavy" size={34} lh={1.2} color={C.pinkText}>Skip</Txt></Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}

const s = StyleSheet.create({
  stamp: { position: 'absolute', top: 78, borderWidth: 5, borderRadius: 14, backgroundColor: C.white, paddingHorizontal: 16, paddingVertical: 2 },
});
