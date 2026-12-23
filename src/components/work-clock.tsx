import { View } from 'react-native';

import { useNow } from '@/lib/hooks';
import { clockLabel, plural, workedMinutes } from '@/lib/rules';
import { REAL } from '@/lib/supabase';
import { C } from '@/theme';
import { Txt } from './ui';

/** The clock both sides see. In the sample app it runs fast so a shift takes about a minute. */
export function WorkClock({ startedAt, hours, dark }: { startedAt: number; hours: number; dark?: boolean }) {
  const minutes = workedMinutes(startedAt, useNow(true), hours, REAL ? 1 / 60 : undefined);
  const fg = dark ? C.white : C.ink;
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Txt f="semi" color={fg}>{clockLabel(minutes)} done</Txt>
        <Txt f="semi" color={fg}>{plural(hours, 'hour')} booked</Txt>
      </View>
      <View accessibilityRole="progressbar" style={{ height: 26, borderRadius: 13, backgroundColor: dark ? C.chip : C.palePink, overflow: 'hidden' }}>
        <View style={{ width: `${(minutes / (hours * 60)) * 100}%`, height: 26, borderRadius: 13, backgroundColor: dark ? C.yellow : C.blue }} />
      </View>
      {!REAL && <Txt size={14} color={dark ? C.plumHint : C.muted}>Sample clock: runs fast so you can try it.</Txt>}
    </View>
  );
}
