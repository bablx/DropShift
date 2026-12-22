import { useRef, type ComponentRef } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { C } from '@/theme';
import { Txt } from './ui';

/** Boxes for a one-time code or start code. One hidden text box does the typing. */
export function CodeInput({ length, value, onChange, dark, label }: { length: number; value: string; onChange: (v: string) => void; dark?: boolean; label: string }) {
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const big = length <= 4;
  return (
    <Pressable accessible={false} onPress={() => input.current?.focus()}>
      <View pointerEvents="none" style={{ flexDirection: 'row', gap: big ? 12 : 8 }}>
        {Array.from({ length }, (_, i) => {
          const on = i < value.length;
          const next = i === value.length;
          return (
            <View key={i} style={{ flex: 1, height: big ? 82 : 62, borderRadius: big ? 18 : 14, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: on ? C.yellow : next ? (dark ? C.yellow : C.pink) : dark ? C.white : C.ink, backgroundColor: on ? C.yellow : 'transparent' }}>
              <Txt f="heavy" size={big ? 44 : 28} lh={1.2}>{value[i] ?? ''}</Txt>
            </View>
          );
        })}
      </View>
      <TextInput
        ref={input}
        accessibilityLabel={label}
        value={value}
        onChangeText={(t) => onChange(t.replace(/\D/g, '').slice(0, length))}
        keyboardType="number-pad"
        textContentType={big ? 'none' : 'oneTimeCode'}
        autoComplete={big ? 'off' : 'sms-otp'}
        maxLength={length}
        caretHidden
        style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, opacity: 0.02, color: 'transparent' }}
      />
    </Pressable>
  );
}
