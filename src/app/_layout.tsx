import { Baloo2_700Bold } from '@expo-google-fonts/baloo-2/700Bold';
import { Baloo2_800ExtraBold } from '@expo-google-fonts/baloo-2/800ExtraBold';
import { Mukta_400Regular } from '@expo-google-fonts/mukta/400Regular';
import { Mukta_500Medium } from '@expo-google-fonts/mukta/500Medium';
import { Mukta_600SemiBold } from '@expo-google-fonts/mukta/600SemiBold';
import { Mukta_700Bold } from '@expo-google-fonts/mukta/700Bold';
import { useFonts } from 'expo-font';
import { router, Stack, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';

import { REAL } from '@/lib/supabase';
import { AccountProvider, useAccount } from '@/state/account';
import { DemoProvider } from '@/state/demo';
import { LiveProvider } from '@/state/live';
import { PlaceProvider } from '@/state/place';
import { MAX_WIDTH } from '@/theme';

SplashScreen.preventAutoHideAsync();

/** Real accounts only: opens the right side for someone already signed in, and keeps everyone else on the start screen. */
function Doorkeeper() {
  const { status, sides } = useAccount();
  const path = usePathname();
  const opened = useRef(false);
  useEffect(() => {
    if (!REAL) return;
    const inside = path.startsWith('/owner') || path.startsWith('/worker');
    if (status === 'out' && inside) router.replace('/');
    // With both a shop and a worker profile, let them choose on the start screen.
    if (!opened.current && path === '/' && status === 'in' && sides.shop !== sides.worker) router.push(sides.shop ? '/owner/post' : '/worker/home');
    opened.current = true;
  }, [status, sides, path]);
  return null;
}

export default function Layout() {
  const [ready, error] = useFonts({ Baloo2_700Bold, Baloo2_800ExtraBold, Mukta_400Regular, Mukta_500Medium, Mukta_600SemiBold, Mukta_700Bold });
  if (!ready && !error) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <KeyboardProvider>
        <DemoProvider>
          <AccountProvider>
          <PlaceProvider>
          <LiveProvider>
          <View style={{ flex: 1, backgroundColor: '#e3dee2', alignItems: 'center' }}>
            <View style={{ flex: 1, width: '100%', maxWidth: MAX_WIDTH, overflow: 'hidden' }}>
              <Stack screenOptions={{ headerShown: false }}>
                <Stack.Screen name="worker/offer" options={{ animation: 'fade', gestureEnabled: false }} />
                <Stack.Screen name="owner/ask" options={{ animation: 'fade', gestureEnabled: false }} />
              </Stack>
              <Doorkeeper />
            </View>
          </View>
          </LiveProvider>
          </PlaceProvider>
          </AccountProvider>
        </DemoProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}
