import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icons';
import { PastJobs } from '@/components/past-jobs';
import { Screen } from '@/components/screen';
import { Btn, Chip, Dashes, Field, Heading, LinkBtn, Press, Stepper, Txt, Wrap } from '@/components/ui';
import { SKILLS } from '@/data/sample';
import { clamp, plural, rupees, searchSkills } from '@/lib/rules';
import { REAL } from '@/lib/supabase';
import type { StartTime } from '@/lib/types';
import { isActive, useDemo } from '@/state/demo';
import { useLive } from '@/state/live';
import { useFollowMe, usePlace } from '@/state/place';
import { C } from '@/theme';

const TIMES: StartTime[] = ['Right now', 'Tonight', 'Tomorrow'];

export default function PostJob() {
  const { shop, draft, setDraft, hire, ownerNotice, setOwnerNotice } = useDemo();
  const { post, looking, price } = useLive();
  const [busy, setBusy] = useState(false);
  const turnOn = useFollowMe(REAL && !hire); // real jobs start from where this phone is
  const { me, status } = usePlace();
  const [typed, setTyped] = useState('');
  const insets = useSafeAreaInsets();
  const { names, add } = searchSkills(SKILLS, typed, draft.skill);
  const checking = REAL && hire?.stage === 'confirming'; // paid, and waiting for the worker to say so
  const active = isActive(hire) && !checking;
  const [past, setPast] = useState(false);

  const pick = (skill: string) => { setDraft({ ...draft, skill }); setTyped(''); };
  // If something was typed but not tapped, use it, so the wrong skill is never sent.
  const go = async (to: '/owner/ask?mode=nearest' | '/owner/swipe') => {
    if (busy) return;
    const q = typed.trim();
    const skill = q ? SKILLS.find((s) => s.toLowerCase() === q.toLowerCase()) ?? q.slice(0, 22) : draft.skill;
    if (q) pick(skill);
    setOwnerNotice('');
    if (REAL && !me) { setOwnerNotice(status === 'finding' ? 'Still finding where you are. Try again in a moment.' : 'Turn on location so we can find people near you.'); return void turnOn(); }
    if (REAL && to !== '/owner/swipe') {
      setBusy(true);
      const problem = await post(me, skill);
      setBusy(false);
      if (problem) return setOwnerNotice(problem);
    }
    router.push(to);
  };

  return (
    <Screen bg={C.white} light edge>
      <View style={{ backgroundColor: C.pink, paddingTop: insets.top + 14, paddingHorizontal: 24, paddingBottom: 18, gap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Press accessibilityLabel="Edit who’s hiring" onPress={() => router.push('/owner/signup')} style={{ flex: 1, minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Icon name="pin" size={18} color={C.yellow} />
            <Txt f="semi" size={16} color={C.white} numberOfLines={1} style={{ flex: 1 }}>{shop.name}, {shop.address.replace(/^\d+\w*,\s*/, '')}</Txt>
          </Press>
          <Press onPress={() => router.dismissTo('/')} hitSlop={8} style={{ minHeight: 36, justifyContent: 'center' }}><Txt f="semi" size={15} color={C.white} style={{ textDecorationLine: 'underline' }}>Switch side</Txt></Press>
        </View>
        <Heading size={36} color={C.white}>What needs doing?</Heading>
      </View>
      <View style={{ flex: 1, padding: 24, paddingTop: 20, paddingBottom: insets.bottom + 24, justifyContent: 'space-between', gap: 16 }}>
        <View style={{ gap: 14 }}>
          <Field label="Skill" hideLabel placeholder="Type any skill" value={typed} onChangeText={setTyped} maxLength={22} autoCorrect={false} left={<View style={{ paddingLeft: 14 }}><Icon name="search" w={2.8} /></View>} />
          <View style={{ minHeight: 200 }}>
            <Wrap>
              {names.map((n) => <Chip key={n} label={n} on={n === draft.skill && !typed.trim()} onPress={() => pick(n)} />)}
              {add && <Chip label={`Add “${add}”`} add onPress={() => pick(add)} />}
            </Wrap>
          </View>
        </View>
        <View style={{ gap: 16 }}>
          <View style={{ flexDirection: 'row', gap: 4, backgroundColor: C.palePink, borderRadius: 16, padding: 4 }}>
            {TIMES.map((t) => {
              const on = t === draft.time;
              return (
                <Press key={t} aria-pressed={on} accessibilityState={{ selected: on }} onPress={() => setDraft({ ...draft, time: t })} style={{ flex: 1, minHeight: 46, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.ink : 'transparent' }}>
                  <Txt f="semi" size={16} color={on ? C.white : C.ink}>{t}</Txt>
                </Press>
              );
            })}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flexShrink: 1 }}>
              <Txt f="semi">For how long?</Txt>
              <Txt size={15} color={C.muted}>₹{shop.rate} an hour</Txt>
            </View>
            <Stepper name="hours" value={plural(draft.hours, 'hour')} size={25} width={86} less={() => setDraft({ ...draft, hours: clamp(draft.hours - 1, 1, 12) })} more={() => setDraft({ ...draft, hours: clamp(draft.hours + 1, 1, 12) })} />
          </View>
        </View>
        <View style={{ gap: 12 }}>
          <Dashes />
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flexShrink: 1 }}>
              <Txt f="semi">You pay after the shift</Txt>
              <Txt size={15} color={C.muted}>{price.fee ? `${rupees(price.pay)} to the worker + ${rupees(price.fee)} service fee` : 'All of it goes to the worker'}</Txt>
            </View>
            <Txt f="heavy" size={34} lh={1.15}>{rupees(price.total)}</Txt>
          </View>
        </View>
        {!!ownerNotice && <Txt accessibilityRole="alert" f="semi" size={16} color={C.pinkText}>{ownerNotice}</Txt>}
        {checking && (
          <Press onPress={() => router.push('/owner/track')} style={{ minHeight: 48, borderRadius: 16, backgroundColor: C.yellow, padding: 14 }}><Txt f="semi" size={16}>Waiting for {hire.person.name} to confirm your payment. Tap to see it.</Txt></Press>
        )}
        {looking ? (
          <View style={{ gap: 10, backgroundColor: C.palePink, borderRadius: 20, padding: 16 }}>
            <Txt f="semi">Your last job is still looking for someone.</Txt>
            <Btn label="See how it’s going" onPress={() => router.push('/owner/ask')} />
          </View>
        ) : active ? (
          <View style={{ gap: 10, backgroundColor: C.palePink, borderRadius: 20, padding: 16 }}>
            <Txt f="semi">{hire.person.name} is already hired for {hire.skill}. Finish that job first.</Txt>
            <Btn label={`Go to ${hire.person.name}’s job`} onPress={() => router.push('/owner/track')} />
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            <Press accessibilityLabel="Send the nearest person. Best for urgent work" onPress={() => go('/owner/ask?mode=nearest')} style={{ minHeight: 72, borderRadius: 20, backgroundColor: C.pink, paddingHorizontal: 20, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flex: 1 }}>
                <Txt f="bold" size={21} lh={1.2} color={C.white}>{busy ? 'Posting…' : 'Send the nearest person'}</Txt>
                <Txt size={15} color={C.white}>Best for urgent work</Txt>
              </View>
              <Icon name="bolt" size={28} color={C.yellow} />
            </Press>
            <Btn label="Swipe and choose myself" outline height={56} size={20} onPress={() => go('/owner/swipe')} />
          </View>
        )}
        {REAL && <LinkBtn label="Past jobs" onPress={() => setPast(true)} />}
        <PastJobs side="shop" open={past} onClose={() => setPast(false)} />
      </View>
    </Screen>
  );
}
