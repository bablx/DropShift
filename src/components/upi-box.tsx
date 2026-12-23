import { useState } from 'react';
import { View } from 'react-native';

import { validUpi } from '@/lib/pay';
import { useLive } from '@/state/live';
import { C } from '@/theme';
import { Btn, Field, Press, Txt } from './ui';

/** Where the worker wants to be paid. Real accounts only. */
export function UpiBox() {
  const { upi, saveUpi } = useLive();
  const [editing, setEditing] = useState(false);
  const [typed, setTyped] = useState('');
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);

  if (upi && !editing) {
    return (
      <Press accessibilityLabel={`Paid to ${upi}. Change`} onPress={() => { setTyped(upi); setEditing(true); }} style={{ minHeight: 48, borderRadius: 16, backgroundColor: C.chip, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Txt size={16} color={C.white} numberOfLines={1} style={{ flex: 1 }}>Paid to {upi}</Txt>
        <Txt f="semi" size={16} color={C.yellow}>Change</Txt>
      </Press>
    );
  }
  const save = async () => {
    if (busy) return;
    if (!validUpi(typed)) return setProblem('A UPI ID looks like name@bank. You can find it in your UPI app.');
    setBusy(true);
    const p = await saveUpi(typed.trim());
    setBusy(false);
    setProblem(p);
    if (!p) setEditing(false);
  };
  return (
    <View style={{ gap: 10, borderRadius: 20, backgroundColor: C.chip, padding: 16 }}>
      <Field dark label="Your UPI ID, so shops can pay you" placeholder="name@bank" value={typed} error={!!problem} onChangeText={(t) => { setTyped(t); setProblem(''); }} maxLength={140} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" />
      {!!problem && <Txt accessibilityRole="alert" f="semi" size={15} color={C.softPink}>{problem}</Txt>}
      <Btn label={busy ? 'Saving…' : 'Save'} height={50} size={18} bg={C.yellow} fg={C.ink} disabled={busy || !typed.trim()} onPress={save} />
    </View>
  );
}
