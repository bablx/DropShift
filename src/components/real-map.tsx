// The phone's own map: Apple Maps on iPhone, Google Maps on Android.
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import MapView, { Circle, Marker, Polyline } from 'react-native-maps';

import { drawScale, sameView, zoomed, type Place, type Region } from '@/lib/geo';
import { C } from '@/theme';
import { RoundBtn, Txt } from './ui';

// An installed Android app needs its own Google Maps key, and opening a map without one closes the app.
// Until there is a key (then set this to true) that app shows the drawn map. Expo Go and iPhone need no key.
const ANDROID_HAS_KEY = false;
export const HAS_MAP = Platform.OS !== 'android' || ANDROID_HAS_KEY || Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
export type Pin = { id: string; at: Place; art: ReactNode; label?: string; top?: boolean; onPress?: () => void };
export type RealMapProps = {
  region: Region; label: string; pins?: Pin[]; line?: [Place, Place]; dark?: boolean;
  ring?: { at: Place; metres: number };
  onScale?: (scale: number) => void; // told when zooming changes how big things should be drawn
  bottom?: number; // space at the bottom that a panel covers
};

/** Drag, pinch or use the buttons. It follows `region` until you move it, then waits for "Back to the start view". */
export function RealMap({ region, pins = [], line, ring, dark, label, onScale, bottom = 0 }: RealMapProps) {
  const map = useRef<MapView>(null);
  const shown = useRef(region); // what is on screen now
  const settled = useRef<Region | null>(null); // where the app itself last left the map
  const touched = useRef(false);
  const lastScale = useRef(0);
  const [moved, setMoved] = useState(false);
  const { latitude, longitude, latitudeDelta, longitudeDelta } = region;

  useEffect(() => {
    if (moved || touched.current) return;
    map.current?.animateToRegion({ latitude, longitude, latitudeDelta, longitudeDelta }, 400);
  }, [moved, latitude, longitude, latitudeDelta, longitudeDelta]);

  const rescale = (r: Region) => {
    const scale = drawScale(region, r);
    if (scale === lastScale.current) return;
    lastScale.current = scale;
    onScale?.(scale);
  };
  const stopped = (r: Region) => {
    rescale(r);
    shown.current = r;
    if (!touched.current) settled.current = r;
    else if (settled.current && sameView(settled.current, r)) touched.current = false; // only a tap
    else setMoved(true);
  };
  const zoom = (by: number) => {
    touched.current = true;
    setMoved(true);
    const next = zoomed(shown.current, by);
    shown.current = next; // so quick taps add up
    map.current?.animateToRegion(next, 250);
  };
  const reset = () => { touched.current = false; setMoved(false); };

  return (
    <View style={StyleSheet.absoluteFill}>
      <MapView
        ref={map}
        accessibilityLabel={label}
        style={StyleSheet.absoluteFill}
        initialRegion={region}
        onRegionChange={rescale}
        onRegionChangeComplete={stopped}
        onPanDrag={() => { touched.current = true; }}
        onTouchStart={() => { touched.current = true; }}
        userInterfaceStyle={dark ? 'dark' : 'light'}
        customMapStyle={dark ? NIGHT : undefined}
        legalLabelInsets={{ top: 0, left: 10, right: 0, bottom }}
        rotateEnabled={false}
        pitchEnabled={false}
        toolbarEnabled={false}
        moveOnMarkerPress={false}
        showsCompass={false}
        showsPointsOfInterests={false}>
        {ring && <Circle center={ring.at} radius={ring.metres} strokeColor={C.yellow} strokeWidth={3} lineDashPattern={[4, 10]} fillColor="transparent" />}
        {line && <Polyline coordinates={line} strokeColor={C.pink} strokeWidth={5} lineDashPattern={[2, 9]} lineCap="round" />}
        {pins.map((p) => (
          <Marker key={p.id} coordinate={p.at} anchor={{ x: 0.5, y: 0.5 }} zIndex={p.top ? 3 : p.onPress ? 2 : 1} accessibilityLabel={p.label} onPress={p.onPress}>{p.art}</Marker>
        ))}
      </MapView>
      <View pointerEvents="box-none" style={{ position: 'absolute', right: 10, bottom: bottom + 8, gap: 4 }}>
        {moved && <RoundBtn label="Back to the start view" size={44} bg={C.yellow} onPress={reset}><View style={s.target}><View style={s.dot} /></View></RoundBtn>}
        <RoundBtn label="Zoom in" size={44} bg={C.white} onPress={() => zoom(0.5)} style={s.edge}><Txt f="bold" size={26} lh={1.2}>+</Txt></RoundBtn>
        <RoundBtn label="Zoom out" size={44} bg={C.white} onPress={() => zoom(2)} style={s.edge}><Txt f="bold" size={26} lh={1.2}>−</Txt></RoundBtn>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  edge: { borderWidth: 1, borderColor: C.dash },
  target: { width: 22, height: 22, borderRadius: 11, borderWidth: 3, borderColor: C.ink, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.ink },
});

// Android only. iPhone has its own dark map.
const NIGHT = [
  { elementType: 'geometry', stylers: [{ color: C.plum }] },
  { elementType: 'labels.text.fill', stylers: [{ color: C.plumHint }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: C.plum }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: C.chip }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#1f1746' }] },
];
