import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { CodeInput } from '@/components/code-input';
import { Icon } from '@/components/icons';
import { Screen } from '@/components/screen';
import { Btn, Field, Heading, LinkBtn, RoundBtn, Txt } from '@/components/ui';
import { SAMPLE_OTP } from '@/data/sample';
import { validPhone } from '@/lib/rules';
import { C } from '@/theme';

/** Phone number, then a one-time code. Sample mode: no text message is sent. */
export default function SignIn() {
  const { role } = useLocalSearchParams<{ role?: string }>();
  const dark = role === 'worker';
  const [step, setStep] = useState<'phone' | 'code' | 'side'>('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const fg = dark ? C.white : C.ink;

  const sendCode = () => {
    if (!validPhone(phone)) return setError('Enter a 10-digit mobile number. It should start with 6, 7, 8 or 9.');
    setError('');
    setStep('code');
  };
  const check = () => {
    if (code !== SAMPLE_OTP) return setError('That code doesn’t match. Try again.');
    setError('');
    if (role === 'owner') router.replace('/owner/signup');
    else if (role === 'worker') router.replace('/worker/signup');
    else setStep('side');
  };
  const back = () => {
    setError('');
    if (step === 'code') { setCode(''); setStep('phone'); } else if (router.canGoBack()) router.back(); else router.replace('/');
  };

  const title = step === 'phone' ? 'What’s your number?' : step === 'code' ? 'Type the code' : 'Welcome back';
  const sub = step === 'phone' ? 'We send a one-time code. No password to remember.' : step === 'code' ? `Sent to +91 ${phone.slice(0, 5)} ${phone.slice(5)}` : 'Where do you want to go?';

  return (
    <Screen bg={dark ? C.plum : C.white} light={dark}>
      <View style={{ gap: 28 }}>
        <RoundBtn label="Back" onPress={back} bg={dark ? C.chip : C.palePink}><Icon name="back" color={fg} /></RoundBtn>
        <View style={{ gap: 6 }}>
          <Heading size={36} color={fg}>{title}</Heading>
          <Txt size={18} color={fg}>{sub}</Txt>
        </View>
        {step === 'phone' && (
          <Field
            label="Mobile number" dark={dark} error={!!error} value={phone} onChangeText={(t) => { setPhone(t.replace(/\D/g, '').slice(0, 10)); setError(''); }}
            keyboardType="phone-pad" autoComplete="tel" placeholder="10-digit number" onSubmitEditing={sendCode} returnKeyType="done"
            left={<Txt f="semi" size={18} color={fg} style={{ paddingLeft: 16 }}>+91</Txt>}
          />
        )}
        {step === 'code' && <CodeInput label="One-time code" length={6} value={code} dark={dark} onChange={(v) => { setCode(v); setError(''); }} />}
        {!!error && <Txt accessibilityRole="alert" f="semi" size={16} color={dark ? C.softPink : C.pinkText}>{error}</Txt>}
        {step !== 'side' && (
          <View style={{ backgroundColor: dark ? C.chip : C.palePink, borderRadius: 16, padding: 14 }}>
            <Txt size={16} color={fg}>{step === 'phone' ? 'Sample app: any 10-digit number works. Nothing is sent or saved.' : `Sample app: the code is ${SAMPLE_OTP}.`}</Txt>
          </View>
        )}
      </View>
      {step === 'phone' && <Btn label="Send me a code" onPress={sendCode} bg={dark ? C.yellow : C.pink} fg={dark ? C.ink : C.white} />}
      {step === 'code' && (
        <View style={{ gap: 6 }}>
          <Btn label="Continue" onPress={check} disabled={code.length < 6} bg={dark ? C.yellow : C.pink} fg={dark ? C.ink : C.white} />
          <LinkBtn label="Change my number" color={fg} onPress={back} />
        </View>
      )}
      {step === 'side' && (
        <View style={{ gap: 12 }}>
          <Btn label="My shop" onPress={() => router.replace('/owner/post')} />
          <Btn label="My work" onPress={() => router.replace('/worker/home')} bg={C.yellow} fg={C.ink} />
        </View>
      )}
    </Screen>
  );
}
