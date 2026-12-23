// Drawn maps from the designs. Used in the browser, and on phones when location is off.
import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, interpolate, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

import type { Look } from '@/lib/types';
import { C } from '@/theme';
import { Shapes } from './skill-art';
import { MapFace } from './people';

// The walking route, as points on the 390-wide drawing.
const X = [118, 107, 245, 236];
const Y = [418, 251, 227, 132];
const AT = [0, 0.42, 0.77, 1];

/** Owner's map. `progress` is 0 at the start of the walk and 1 at the shop. */
export function PinkMap({ width, look, name, progress }: { width: number; look: Look; name: string; progress: number }) {
  const k = width / 390;
  const p = useSharedValue(progress);
  useEffect(() => {
    p.set(withTiming(progress, { duration: 900, easing: Easing.linear }));
  }, [p, progress]);
  const walker = useAnimatedStyle(() => ({
    transform: [{ translateX: interpolate(p.get(), AT, X) * k - 38 }, { translateY: interpolate(p.get(), AT, Y) * k - 38 }],
  }));
  return (
    <View accessible accessibilityLabel={`Map showing ${name} and your place`} style={{ width, height: 520 * k }}>
      <Svg width={width} height={520 * k} viewBox="0 0 390 520">
        <Rect width={390} height={520} fill={C.mapPink} />
        <Path d="M-10 330C80 300 120 380 210 350s120-90 200-70v250H-10z" fill="#ffc7dc" />
        <Path d="M250 -10h150v110l-120 20z" fill="#c9d2f2" />
        <G fill="none" stroke={C.white} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M-10 110L400 60M-10 270L400 200M-10 440L400 370M80 -10L130 530M220 -10L270 530M340 -10L370 530" strokeWidth={22} />
          <Path d="M20 -10L40 530M150 100L170 420M300 80L320 380M-10 190L400 130M-10 355L400 285" strokeWidth={9} />
        </G>
        <Path d="M118 418L107 251L245 227L233 91" fill="none" stroke={C.pink} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
        <Path d="M233 104c-24-28-30-38-30-52a30 30 0 0 1 60 0c0 14-6 24-30 52z" fill={C.yellow} stroke={C.white} strokeWidth={5} />
        <G transform="translate(214 31) scale(0.8)"><Shapes skill="Shop helper" /></G>
      </Svg>
      <Animated.View style={[{ position: 'absolute', left: 0, top: 0 }, walker]}><MapFace look={look} /></Animated.View>
    </View>
  );
}

/** Worker's dark street map. Bubbles are placed on top of it. */
export const DarkMap = ({ width, height }: { width: number; height: number }) => (
  <Svg width={width} height={height} viewBox="0 0 390 600" preserveAspectRatio="xMidYMin slice">
    <Rect width={390} height={600} fill={C.plum} />
    <Path d="M-10 420C90 380 140 470 230 430s110-80 180-60v240H-10z" fill="#3a1130" />
    <Path d="M260 90h150v130l-130 24z" fill="#1f1746" />
    <G fill="none" stroke={C.chip} strokeLinecap="round">
      <Path d="M-10 190L400 130M-10 350L400 280M-10 520L400 450M70 -10L130 610M220 -10L275 610M345 -10L375 610" strokeWidth={20} />
      <Path d="M20 -10L45 610M150 170L172 500M300 150L322 460M-10 270L400 205M-10 435L400 365" strokeWidth={8} />
    </G>
  </Svg>
);

/** Small route picture on a job card. */
export const RouteMap = ({ shop, home }: { shop: string; home?: boolean }) => (
  <View accessible accessibilityLabel={`Route from you to ${shop}`} style={{ width: '100%', aspectRatio: 342 / 136 }}>
    <Svg width="100%" height="100%" viewBox="0 0 342 136">
      <Rect width={342} height={136} fill={C.mapPink} />
      <Path d="M-10 100L352 60M-10 30L352 0M70 -10L90 146M190 -10L206 146M290 -10L304 146" stroke={C.white} strokeWidth={16} />
      <Path d="M50 94L200 77L193 14" fill="none" stroke={C.pink} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx={50} cy={94} r={14} fill={C.white} />
      <Circle cx={50} cy={94} r={8} fill={C.blue} />
      <Circle cx={193} cy={26} r={21} fill={C.white} />
      <Circle cx={193} cy={26} r={18} fill={C.yellow} />
      <G transform="translate(180 13) scale(0.54)"><Shapes skill={home ? 'A home' : 'Shop helper'} /></G>
    </Svg>
  </View>
);

/** Blue dot for "you are here". */
export const MeDot = ({ color = C.blue }: { color?: string }) => (
  <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' }}>
    <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: color }} />
  </View>
);

/** Bright round shop marker. */
export const ShopDot = ({ size = 46, home }: { size?: number; home?: boolean }) => (
  <Svg width={size} height={size} viewBox="0 0 34 34">
    <Circle cx={17} cy={17} r={17} fill={C.white} />
    <Circle cx={17} cy={17} r={14.8} fill={C.yellow} />
    <G transform="translate(6.2 5.8) scale(0.45)"><Shapes skill={home ? 'A home' : 'Shop helper'} /></G>
  </Svg>
);
