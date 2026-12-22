import { useState, type PropsWithChildren, type ReactNode } from 'react';
import {
  Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
  type PressableProps, type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewStyle,
} from 'react-native';
import Animated, { cubicBezier } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { C, F, MAX_WIDTH } from '@/theme';

type TxtProps = TextProps & { f?: keyof typeof F; size?: number; color?: string; lh?: number; center?: boolean };

// Both fonts are 1.6 to 1.67 times taller than their size. Phones slice the tops off letters when a line is
// shorter than that, so we add the missing space inside the text and take it back outside. Nothing moves.
const TALL = 1.67;

export function Txt({ f = 'body', size = 17, color = C.ink, lh = 1.35, center, style, ...rest }: TxtProps) {
  const room = Math.ceil(size * Math.max(0, TALL - lh));
  const { marginTop = 0, ...own } = StyleSheet.flatten(style) ?? {};
  return (
    <Text
      maxFontSizeMultiplier={1.3}
      {...rest}
      style={[{ fontFamily: F[f], fontSize: size, color, lineHeight: Math.round(size * lh), includeFontPadding: false, textAlign: center ? 'center' : undefined, paddingTop: room, marginTop: (Number(marginTop) || 0) - room }, own]}
    />
  );
}

export const Heading = (p: TxtProps) => <Txt accessibilityRole="header" f="heavy" size={34} lh={1.12} {...p} />;

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const EASE = cubicBezier(0.23, 1, 0.32, 1);

/** Anything you can tap. It shrinks slightly so the tap feels real. */
export function Press({ style, onPressIn, onPressOut, ...rest }: Omit<PressableProps, 'style'> & { style?: StyleProp<ViewStyle> }) {
  const [down, setDown] = useState(false);
  return (
    <AnimatedPressable
      accessibilityRole="button"
      {...rest}
      onPressIn={(e) => { setDown(true); onPressIn?.(e); }}
      onPressOut={(e) => { setDown(false); onPressOut?.(e); }}
      style={[style, { transform: [{ scale: down ? 0.97 : 1 }], transitionProperty: 'transform', transitionDuration: 120, transitionTimingFunction: EASE }]}
    />
  );
}

export function Btn({ label, onPress, bg = C.pink, fg = C.white, height = 62, size = 21, outline, disabled, style }: {
  label: string; onPress: () => void; bg?: string; fg?: string; height?: number; size?: number; outline?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle>;
}) {
  return (
    <Press
      onPress={onPress}
      disabled={disabled}
      accessibilityState={{ disabled: !!disabled }}
      style={[s.btn, { minHeight: height, backgroundColor: outline ? C.white : bg, opacity: disabled ? 0.45 : 1 }, outline && s.outline, style]}>
      <Txt f="bold" size={size} color={outline ? C.ink : fg} lh={1.2} center>{label}</Txt>
    </Press>
  );
}

export function LinkBtn({ label, onPress, color = C.ink, size = 16, style }: { label: string; onPress: () => void; color?: string; size?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <Press onPress={onPress} style={[s.link, style]}>
      <Txt f="semi" size={size} color={color} center style={s.underline}>{label}</Txt>
    </Press>
  );
}

export function RoundBtn({ label, onPress, size = 48, bg = C.palePink, children, style }: PropsWithChildren<{ label: string; onPress: () => void; size?: number; bg?: string; style?: StyleProp<ViewStyle> }>) {
  return (
    <Press accessibilityLabel={label} onPress={onPress} hitSlop={4} style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg }, s.center, style]}>
      {children}
    </Press>
  );
}

export function Chip({ label, on, onPress, dark, add, height = 44 }: { label: string; on?: boolean; onPress: () => void; dark?: boolean; add?: boolean; height?: number }) {
  const bg = dark ? (on ? C.yellow : C.chip) : on ? C.blue : add ? C.yellow : C.palePink;
  const fg = dark ? (on ? C.ink : C.white) : on ? C.white : C.ink;
  return (
    <Press onPress={onPress} accessibilityState={{ selected: !!on }} aria-pressed={!!on} style={[s.chip, { minHeight: height, backgroundColor: bg }]}>
      <Txt f="semi" size={16} color={fg}>{label}</Txt>
    </Press>
  );
}

export const Tag = ({ label, bg = C.ink, size = 16, radius = 12 }: { label: string; bg?: string; size?: number; radius?: number }) => (
  <View style={{ backgroundColor: bg, borderRadius: radius, paddingHorizontal: 12, paddingVertical: 4 }}>
    <Txt f="semi" size={size} color={C.white}>{label}</Txt>
  </View>
);

export const Wrap = ({ children, gap = 8 }: PropsWithChildren<{ gap?: number }>) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>{children}</View>;

export function Field({ label, dark, error, hideLabel, left, style, ...rest }: TextInputProps & { label: string; dark?: boolean; error?: boolean; hideLabel?: boolean; left?: ReactNode; style?: StyleProp<TextStyle> }) {
  const line = error ? (dark ? C.softPink : C.pinkText) : dark ? C.white : C.ink;
  return (
    <View style={{ gap: 5 }}>
      {!hideLabel && <Txt f="semi" size={16} color={dark ? C.white : C.ink}>{label}</Txt>}
      <View style={[s.field, { borderColor: line, backgroundColor: dark ? C.plum : C.white }]}>
        {left}
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={dark ? C.plumHint : '#80687a'}
          maxFontSizeMultiplier={1.3}
          {...rest}
          style={[s.input, noOutline, { color: dark ? C.white : C.ink, paddingLeft: left ? 10 : 16 }, style]}
        />
      </View>
    </View>
  );
}

/** Minus and plus buttons around a value. */
export function Stepper({ value, less, more, name, width = 72, size = 26 }: { value: string; less: () => void; more: () => void; name: string; width?: number; size?: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <RoundBtn label={`Less ${name}`} onPress={less} bg={C.white} style={s.outline}><Txt f="bold" size={26} lh={1.2}>−</Txt></RoundBtn>
      <Txt f="heavy" size={size} lh={1.2} center style={{ minWidth: width }}>{value}</Txt>
      <RoundBtn label={`More ${name}`} onPress={more} bg={C.yellow}><Txt f="bold" size={26} lh={1.2}>+</Txt></RoundBtn>
    </View>
  );
}

/** Dashed line. Drawn as small blocks because phones do not all support one-sided dashes. */
export const Dashes = () => (
  <View style={{ height: 2, flexDirection: 'row', overflow: 'hidden', gap: 4 }}>
    {Array.from({ length: 48 }, (_, i) => <View key={i} style={{ width: 6, height: 2, backgroundColor: C.dash }} />)}
  </View>
);

/** A panel that slides over the bottom of the screen. */
export function Sheet({ open, onClose, title, children }: PropsWithChildren<{ open: boolean; onClose: () => void; title: string }>) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <View style={s.shadeWrap}>
        <Pressable accessibilityLabel="Close" onPress={onClose} style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(33,6,26,0.6)' }]} />
        <View style={s.sheet}>
          <ScrollView bounces={false} contentContainerStyle={{ padding: 24, paddingBottom: 24 + insets.bottom, gap: 18 }}>
            <Heading size={28}>{title}</Heading>
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

// Browsers draw their own box around a focused field. Our field already has a border.
const noOutline = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as unknown as TextStyle) : undefined;

const s = StyleSheet.create({
  btn: { borderRadius: 20, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 6 },
  outline: { borderWidth: 2, borderColor: C.ink },
  link: { minHeight: 44, alignSelf: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  underline: { textDecorationLine: 'underline' },
  center: { alignItems: 'center', justifyContent: 'center' },
  chip: { borderRadius: 15, paddingHorizontal: 13, justifyContent: 'center' },
  field: { minHeight: 54, borderWidth: 2, borderRadius: 14, flexDirection: 'row', alignItems: 'center' },
  input: { flex: 1, minWidth: 0, alignSelf: 'stretch', paddingVertical: 0, paddingRight: 14, fontFamily: F.medium, fontSize: 18 },
  shadeWrap: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  sheet: { width: '100%', maxWidth: MAX_WIDTH, maxHeight: '88%', backgroundColor: C.white, borderTopLeftRadius: 30, borderTopRightRadius: 30, overflow: 'hidden' },
});
