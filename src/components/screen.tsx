import { StatusBar } from 'expo-status-bar';
import type { PropsWithChildren } from 'react';
import { View, type ViewStyle } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * A full page. Content spreads out on tall phones, and scrolls on small phones or when the keyboard is open.
 * `edge` means the page draws its own top area (pictures and maps that go behind the clock).
 */
export function Screen({ bg, light, edge, pad = 24, gap = 18, children }: PropsWithChildren<{ bg: string; light?: boolean; edge?: boolean; pad?: number; gap?: number }>) {
  const insets = useSafeAreaInsets();
  const content: ViewStyle = {
    flexGrow: 1,
    justifyContent: edge ? 'flex-start' : 'space-between',
    paddingTop: edge ? 0 : insets.top + 16,
    paddingBottom: edge ? 0 : insets.bottom + 24,
    paddingHorizontal: edge ? 0 : pad,
    gap: edge ? 0 : gap,
  };
  return (
    <View style={{ flex: 1, backgroundColor: bg }}>
      <StatusBar style={light ? 'light' : 'dark'} />
      <KeyboardAwareScrollView bottomOffset={24} bounces={false} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={content}>
        {children}
      </KeyboardAwareScrollView>
    </View>
  );
}
