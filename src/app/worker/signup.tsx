import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Icon } from '@/components/icons';
import { SignupArt } from '@/components/people';
import { Screen } from '@/components/screen';
import { Btn, Chip, Field, Heading, RoundBtn, Tag, Txt, Wrap } from '@/components/ui';
import { MIN_AGE, validAge } from '@/lib/rules';
import { useDemo } from '@/state/demo';
import { C } from '@/theme';

export default function WorkerSignup() {
  const { worker: w, setWorker, setLive, setOfferSeen } = useDemo();
  const [own, setOwn] = useState('');
  const [tried, setTried] = useState(false);
  const young = w.age.length === 2 && Number(w.age) < MIN_AGE;
  const problem = !w.name.trim() ? 'Add your name first' : young ? 'You need to be 18 or over to work here' : !validAge(w.age) ? 'Add your age first' : !w.skills.length ? 'Pick at least one skill' : '';
  const warn = young || (tried && !!problem);

  const toggle = (n: string) => setWorker({ ...w, skills: w.skills.includes(n) ? w.skills.filter((s) => s !== n) : [...w.skills, n] });
  const addOwn = () => {
    const v = own.trim();
    if (!v) return;
    // "photos" and "Photos" are the same skill
    const name = w.list.find((s) => s.toLowerCase() === v.toLowerCase()) ?? v[0].toUpperCase() + v.slice(1);
    setWorker({ ...w, list: w.list.includes(name) ? w.list : [name, ...w.list], skills: [name, ...w.skills.filter((s) => s !== name)] });
    setOwn('');
  };
  const go = () => {
    if (problem) return setTried(true);
    setLive(true);
    setOfferSeen(false);
    router.replace('/worker/home');
  };

  return (
    <Screen bg={C.plum} light>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <RoundBtn label="Back" bg={C.chip} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}><Icon name="back" color={C.white} /></RoundBtn>
        <Heading size={32} color={C.white} numberOfLines={1} adjustsFontSizeToFit style={{ flex: 1 }}>What can you do?</Heading>
      </View>
      <View style={{ minHeight: 218, borderRadius: 26, backgroundColor: C.yellow, overflow: 'hidden', transform: [{ rotate: '-2deg' }] }}>
        <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}><SignupArt /></View>
        <View style={{ flex: 1, width: 188, paddingLeft: 20, paddingVertical: 16, justifyContent: 'space-between', gap: 10 }}>
          <Txt f="heavy" size={33} lh={1.1}>{w.name.trim() || 'You'}{w.age ? `, ${w.age}` : ''}</Txt>
          <Wrap gap={6}>{w.skills.slice(0, 4).map((k) => <Tag key={k} label={k} size={15} radius={10} />)}</Wrap>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}><Field dark label="Name" value={w.name} maxLength={12} error={tried && !w.name.trim()} onChangeText={(name) => setWorker({ ...w, name })} /></View>
        <View style={{ width: 104 }}><Field dark label="Age" value={w.age} maxLength={2} keyboardType="number-pad" error={young || (tried && !validAge(w.age))} onChangeText={(age) => setWorker({ ...w, age: age.replace(/\D/g, '') })} /></View>
      </View>
      <View style={{ gap: 10 }}>
        <Txt f="semi" size={16} color={warn ? C.softPink : C.white} accessibilityRole={warn ? 'alert' : undefined}>{warn ? problem : 'Pick anything you’re good at'}</Txt>
        <Wrap>{w.list.map((n) => <Chip key={n} dark label={n} on={w.skills.includes(n)} onPress={() => toggle(n)} />)}</Wrap>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}><Field dark hideLabel label="Add your own skill" placeholder="Something else? Type it" value={own} maxLength={18} onChangeText={setOwn} onSubmitEditing={addOwn} returnKeyType="done" /></View>
          <Btn label="Add" height={54} size={17} bg={C.white} fg={C.ink} onPress={addOwn} style={{ borderRadius: 14, paddingHorizontal: 20 }} />
        </View>
      </View>
      <Btn label="Show me work nearby" bg={C.yellow} fg={C.ink} onPress={go} />
    </Screen>
  );
}
