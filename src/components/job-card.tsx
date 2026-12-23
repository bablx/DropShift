import { View } from 'react-native';

import { regionFor } from '@/lib/geo';
import { useNear } from '@/lib/near';
import type { Gig } from '@/lib/types';
import { C } from '@/theme';
import { MeDot, RouteMap, ShopDot } from './maps';
import { HAS_MAP, RealMap } from './real-map';
import { Txt } from './ui';

/** Map from you to the shop, with its name, address and distance. */
export function JobCard({ gig }: { gig: Gig }) {
  const { me, at, walk, far, ride } = useNear(gig);
  return (
    <View style={{ borderRadius: 26, backgroundColor: C.white, overflow: 'hidden' }}>
      {HAS_MAP && me ? (
        <View style={{ width: '100%', aspectRatio: 342 / 190, backgroundColor: C.mapPink }}>
          <RealMap label={`Map from you to ${gig.shop}`} region={regionFor(me, at)} line={[me, at]} pins={[{ id: 'me', at: me, art: <MeDot /> }, { id: 'shop', at, art: <ShopDot home={gig.home} /> }]} />
        </View>
      ) : <RouteMap shop={gig.shop} home={gig.home} />}
      <View style={{ paddingHorizontal: 18, paddingTop: 12, paddingBottom: 14, flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
        <View style={{ flex: 1 }}><Txt f="bold" size={21} lh={1.2}>{gig.shop}{gig.home ? ' (home)' : ''}</Txt><Txt size={16}>{gig.address}</Txt></View>
        <View style={{ alignItems: 'flex-end' }}><Txt f="bold" size={21} lh={1.2}>{ride ? far : `${walk} min`}</Txt><Txt size={16}>{ride ? 'away' : me ? `${far} away` : `${far} walk`}</Txt></View>
      </View>
    </View>
  );
}
