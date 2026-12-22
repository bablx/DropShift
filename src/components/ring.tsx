import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { C } from '@/theme';
import { Txt } from './ui';

const LEN = 2 * Math.PI * 126;

/** Countdown circle. `part` goes from 1 (full) to 0 (empty). */
export function Ring({ part, text, big = true, size = 280 }: { part: number; text: string; big?: boolean; size?: number }) {
  return (
    <View style={{ width: size, height: size, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox="0 0 280 280" style={{ position: 'absolute' }}>
        <Circle cx={140} cy={140} r={126} fill="none" stroke={C.pinkDark} strokeWidth={16} />
        <Circle cx={140} cy={140} r={126} fill="none" stroke={C.yellow} strokeWidth={16} strokeLinecap="round" strokeDasharray={[LEN, LEN]} strokeDashoffset={LEN * (1 - part)} transform="rotate(-90 140 140)" />
      </Svg>
      <Txt f="heavy" size={big ? 88 : 60} lh={1.15} color={C.white}>{text}</Txt>
    </View>
  );
}
