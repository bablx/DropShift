import { View } from 'react-native';

import { SAMPLE_CODE } from '@/data/sample';
import { C } from '@/theme';
import { Txt } from './ui';

/** The code the worker shows to the owner. */
export const StartCode = ({ code = SAMPLE_CODE }: { code?: string }) => (
  <View accessible accessibilityLabel={`Start code ${code.split('').join(' ')}`} style={{ flexDirection: 'row', gap: 12 }}>
    {code.split('').map((d, i) => (
      <View key={i} style={{ flex: 1, height: 82, borderRadius: 18, backgroundColor: C.yellow, alignItems: 'center', justifyContent: 'center' }}><Txt f="heavy" size={44} lh={1.2}>{d}</Txt></View>
    ))}
  </View>
);
