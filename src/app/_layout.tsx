import { Baloo2_700Bold } from '@expo-google-fonts/baloo-2/700Bold';
import { Baloo2_800ExtraBold } from '@expo-google-fonts/baloo-2/800ExtraBold';
import { Mukta_400Regular } from '@expo-google-fonts/mukta/400Regular';
import { Mukta_500Medium } from '@expo-google-fonts/mukta/500Medium';
import { Mukta_600SemiBold } from '@expo-google-fonts/mukta/600SemiBold';
import { Mukta_700Bold } from '@expo-google-fonts/mukta/700Bold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';

import { DemoProvider } from '@/state/demo';
import { PlaceProvider } from '@/state/place';
import { MAX_WIDTH } from '@/theme';

SplashScreen.preventAutoHideAsync();

export default function Layout() {
  const [ready, error] = useFonts({ Baloo2_700Bold, Baloo2_800ExtraBold, Mukta_400Regular, Mukta_500Medium, Mukta_600SemiBold, Mukta_700Bold });
  useEffect(() => {
    if (ready || error) SplashScreen.hideAsync();
  }, [ready, error]);
  if (!ready && !error) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <KeyboardProvider>
        <DemoProvider>
          <PlaceProvider>
          <View style={{ flex: 1, backgroundColor: '#e3dee2', alignItems: 'center' }}>
            <View style={{ flex: 1, width: '100%', maxWidth: MAX_WIDTH, overflow: 'hidden' }}>
              <Stack screenOptions={{ headerShown: false }}>
                <Stack.Screen name="worker/offer" options={{ animation: 'fade', gestureEnabled: false }} />
                <Stack.Screen name="owner/ask" options={{ animation: 'fade', gestureEnabled: false }} />
              </Stack>
            </View>
          </View>
          </PlaceProvider>
        </DemoProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}
