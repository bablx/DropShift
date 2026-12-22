import { View } from 'react-native';

import type { Gig } from '@/lib/types';
import { C } from '@/theme';
import { RouteMap } from './maps';
import { Txt } from './ui';

/** Route picture with the shop's name, address and distance. */
export const JobCard = ({ gig }: { gig: Gig }) => (
  <View style={{ borderRadius: 26, backgroundColor: C.white, overflow: 'hidden' }}>
    <RouteMap shop={gig.shop} />
    <View style={{ paddingHorizontal: 18, paddingTop: 12, paddingBottom: 14, flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
      <View style={{ flex: 1 }}><Txt f="bold" size={21} lh={1.2}>{gig.shop}</Txt><Txt size={16}>{gig.address}</Txt></View>
      <View style={{ alignItems: 'flex-end' }}><Txt f="bold" size={21} lh={1.2}>{gig.walk} min</Txt><Txt size={16}>{gig.km} km walk</Txt></View>
    </View>
  </View>
);
