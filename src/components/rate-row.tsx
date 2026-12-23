import { View } from 'react-native';

import { C } from '@/theme';
import { Press, Txt } from './ui';

/** One tap to rate someone. 1 is not great, 3 is amazing. */
export const RateRow = ({ score, onPick, dark }: { score: number; onPick: (score: number) => void; dark?: boolean }) => (
  <View style={{ flexDirection: 'row', gap: 10 }}>
    {['Not great', 'Good', 'Amazing'].map((r, i) => {
      const on = score === i + 1;
      return (
        <Press key={r} aria-pressed={on} accessibilityState={{ selected: on }} onPress={() => onPick(i + 1)} style={{ flex: 1, minHeight: dark ? 52 : 64, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: dark ? (on ? C.yellow : C.chip) : on ? C.blue : C.palePink }}>
          <Txt f="semi" color={dark ? (on ? C.ink : C.white) : on ? C.white : C.ink}>{r}</Txt>
        </Press>
      );
    })}
  </View>
);
