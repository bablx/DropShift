// The phone's own map: Apple Maps on iPhone, Google Maps on Android.
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';

import type { Place, Region } from '@/lib/geo';
import { C } from '@/theme';

export const HAS_MAP = true;
export type Pin = { id: string; at: Place; art: ReactNode };

export function RealMap({ region, pins = [], line, dark, label, bottom = 0 }: { region: Region; pins?: Pin[]; line?: [Place, Place]; dark?: boolean; label: string; bottom?: number }) {
  return (
    <View accessible accessibilityLabel={label} pointerEvents="none" style={StyleSheet.absoluteFill}>
      <MapView
        style={StyleSheet.absoluteFill}
        region={region}
        userInterfaceStyle={dark ? 'dark' : 'light'}
        customMapStyle={dark ? NIGHT : undefined}
        legalLabelInsets={{ top: 0, left: 10, right: 0, bottom }}
        scrollEnabled={false}
        zoomEnabled={false}
        rotateEnabled={false}
        pitchEnabled={false}
        toolbarEnabled={false}
        showsCompass={false}
        showsPointsOfInterests={false}>
        {line && <Polyline coordinates={line} strokeColor={C.pink} strokeWidth={5} lineDashPattern={[2, 9]} lineCap="round" />}
        {pins.map((p) => <Marker key={p.id} coordinate={p.at} anchor={{ x: 0.5, y: 0.5 }}>{p.art}</Marker>)}
      </MapView>
    </View>
  );
}

// Android only. iPhone has its own dark map.
const NIGHT = [
  { elementType: 'geometry', stylers: [{ color: C.plum }] },
  { elementType: 'labels.text.fill', stylers: [{ color: C.plumHint }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: C.plum }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: C.chip }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#1f1746' }] },
];
