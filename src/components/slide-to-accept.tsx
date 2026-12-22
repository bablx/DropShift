import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { C } from '@/theme';
import { Icon } from './icons';
import { Txt } from './ui';

const KNOB = 68;

/** Slide the yellow knob to the end. A half slide springs back, so nobody accepts by accident. */
export function SlideToAccept({ label, onDone }: { label: string; onDone: () => void }) {
  const [width, setWidth] = useState(0);
  const max = Math.max(1, width - KNOB - 12);
  const x = useSharedValue(0);
  const finish = () => {
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onDone();
  };
  const pan = usePanGesture({
    minDistance: 2,
    onUpdate: (e) => {
      'worklet';
      x.set(Math.min(max, Math.max(0, e.translationX)));
    },
    onDeactivate: (e) => {
      'worklet';
      if (clampEnd(e.translationX, max)) {
        x.set(withSpring(max, { duration: 200, dampingRatio: 1 }));
        scheduleOnRN(finish);
      } else x.set(withSpring(0, { duration: 400, dampingRatio: 0.8 }));
    },
  });
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));
  const text = useAnimatedStyle(() => ({ opacity: interpolate(x.get(), [0, max * 0.6], [1, 0], 'clamp') }));

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height: 80, borderRadius: 40, backgroundColor: C.pinkDark, overflow: 'hidden' }}>
      <Animated.View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', paddingLeft: 60 }, text]}><Txt f="bold" size={22} color={C.white}>{label}</Txt></Animated.View>
      <GestureDetector gesture={pan}>
        <Animated.View accessible accessibilityRole="button" accessibilityLabel={label} accessibilityActions={[{ name: 'activate' }]} onAccessibilityAction={finish} style={[{ position: 'absolute', left: 6, top: 6, width: KNOB, height: KNOB, borderRadius: KNOB / 2, backgroundColor: C.yellow, alignItems: 'center', justifyContent: 'center' }, knob]}>
          <Icon name="slide" size={32} w={3.4} />
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

function clampEnd(moved: number, max: number) {
  'worklet';
  return moved > max * 0.72;
}
