import { StatusBar } from 'expo-status-bar';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icons';
import { SwipeCard, type SwipeHandle } from '@/components/swipe-card';
import { Btn, Chip, Heading, Press, RoundBtn, Sheet, Txt, Wrap } from '@/components/ui';
import { PEOPLE } from '@/data/sample';
import { ALL_SKILLS, findPeople, MAX_KM, plural, rupees } from '@/lib/rules';
import { REAL } from '@/lib/supabase';
import type { Filters, Person } from '@/lib/types';
import { useDemo } from '@/state/demo';
import { useLive } from '@/state/live';
import { usePlace } from '@/state/place';
import { C } from '@/theme';

function Group<T extends string | number>({ title, options, value, onPick }: { title: string; options: { label: string; value: T }[]; value: T; onPick: (v: T) => void }) {
  return (
    <View style={{ gap: 8 }}>
      <Txt f="semi">{title}</Txt>
      <Wrap>{options.map((o) => <Chip key={o.label} height={46} label={o.label} on={o.value === value} onPress={() => onPick(o.value)} />)}</Wrap>
    </View>
  );
}
const same = <T extends string>(names: T[]) => names.map((n) => ({ label: n, value: n }));

export default function Swipe() {
  const { draft } = useDemo();
  const insets = useSafeAreaInsets();
  const { me } = usePlace();
  const { people, post, price, maxKm } = useLive();
  const furthest = REAL ? maxKm : MAX_KM;
  const wide: Filters = { skill: ALL_SKILLS, km: furthest, age: 'Any age', gender: 'Anyone' };
  const [list, setList] = useState<Person[] | null>(REAL ? null : PEOPLE);
  const [problem, setProblem] = useState('');
  const spot = useRef(me); // where the shop was when this screen opened
  const load = async () => {
    if (!REAL || !spot.current) return;
    const r = await people(spot.current);
    if (r.problem) setProblem(r.problem);
    setList(r.people);
  };
  const latest = useRef(load);
  useFocusEffect(useCallback(() => { void latest.current(); }, []));

  const everyone = list ?? [];
  const nobodyHasIt = findPeople(everyone, { ...wide, skill: draft.skill }).length === 0;
  const first: Filters = nobodyHasIt ? wide : { ...wide, skill: draft.skill };
  const [chosen, setF] = useState<Filters | null>(null);
  const f = chosen ?? first;
  const [gone, setGone] = useState<Person['id'][]>([]);
  const [open, setOpen] = useState(false);
  const top = useRef<SwipeHandle>(null);

  const left = findPeople(everyone, f).filter((p) => !gone.includes(p.id));
  const changed = (Object.keys(first) as (keyof Filters)[]).some((k) => f[k] !== first[k]);
  const change = (part: Partial<Filters>) => { setF({ ...f, ...part }); setGone([]); };
  const swiped = async (p: Person, dir: 1 | -1) => {
    setGone((g) => [...g, p.id]);
    setProblem('');
    if (dir !== 1) return;
    if (REAL) {
      const no = await post(spot.current, draft.skill, p);
      if (no) return setProblem(no);
      return router.push('/owner/ask');
    }
    router.push(`/owner/ask?person=${p.id}`);
  };
  const skills = [...new Set([ALL_SKILLS, ...(nobodyHasIt ? [] : [draft.skill]), 'Wiring', 'Tailoring', 'Painting', 'Cooking', 'Shop helper', 'Mehendi'])];

  return (
    <View style={{ flex: 1, backgroundColor: C.white, paddingTop: insets.top, paddingBottom: insets.bottom }}>
      <StatusBar style="dark" />
      <View style={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: 12, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <RoundBtn label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/owner/post'))}><Icon name="back" /></RoundBtn>
        <View style={{ flex: 1 }}>
          <Heading size={23} center>{list ? `${plural(left.length, 'person', 'people')} nearby` : 'Looking nearby…'}</Heading>
          <Txt size={15} color={C.muted} center>{problem ? problem : nobodyHasIt && everyone.length && f.skill === ALL_SKILLS ? `Nobody lists ${draft.skill} yet. Showing everyone.` : `${draft.time}, ${plural(draft.hours, 'hour')}, ${rupees(price.total)}`}</Txt>
        </View>
        <RoundBtn label="Filters" onPress={() => setOpen(true)} bg={changed ? C.yellow : C.palePink}><Icon name="filter" w={2.6} /></RoundBtn>
      </View>

      <View style={{ flex: 1, marginHorizontal: 16 }}>
        {!list ? null : left.length === 0 ? (
          <View style={[StyleSheet.absoluteFill, { borderRadius: 30, backgroundColor: C.palePink, padding: 32, alignItems: 'center', justifyContent: 'center', gap: 14 }]}>
            <Heading size={30} center>{everyone.length ? 'That’s everyone nearby' : 'Nobody is live nearby'}</Heading>
            <Txt center>{everyone.length ? 'Widen your filters, or look at the same people again.' : `Workers show up here when they are live within ${furthest} km. You can also go back and post the job on the map.`}</Txt>
            <Btn label={everyone.length ? 'Start over' : 'Look again'} height={52} size={18} bg={C.ink} style={{ paddingHorizontal: 24 }} onPress={() => { setGone([]); setProblem(''); void load(); }} />
          </View>
        ) : (
          left.slice(0, 2).map((p, i) => <SwipeCard key={p.id} ref={i === 0 ? top : undefined} person={p} top={i === 0} onSwiped={swiped} />).reverse()
        )}
      </View>

      <View style={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 18 }}>
        <RoundBtn label="Bring back the last person" size={54} onPress={() => setGone((g) => g.slice(0, -1))} style={{ opacity: gone.length ? 1 : 0.45 }}><Icon name="undo" size={24} w={2.8} /></RoundBtn>
        <RoundBtn label="Skip" size={74} bg={C.white} onPress={() => top.current?.fly(-1)} style={{ borderWidth: 3, borderColor: C.ink }}><Icon name="cross" size={32} w={3.4} /></RoundBtn>
        <Press accessibilityLabel="Hire" onPress={() => top.current?.fly(1)} style={{ height: 74, borderRadius: 37, backgroundColor: C.pink, paddingHorizontal: 30, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Icon name="tick" size={28} color={C.white} w={3.4} />
          <Txt f="heavy" size={24} lh={1.2} color={C.white}>Hire</Txt>
        </Press>
      </View>

      <Sheet open={open} onClose={() => setOpen(false)} title="Filters">
        <Group title="Skill" value={f.skill} onPick={(skill) => change({ skill })} options={same(skills)} />
        <Group title="How far" value={f.km} onPick={(km) => change({ km })} options={(furthest > 5 ? [2, 5, furthest] : [1, 2, 3]).map((n) => ({ label: `${n} km`, value: n }))} />
        <Group title="Age (everyone is 18 or over)" value={f.age} onPick={(age) => change({ age })} options={same<Filters['age']>(['Any age', '18 to 25', '26 to 40', 'Over 40'])} />
        {!REAL && <Group title="Gender (sample only)" value={f.gender} onPick={(gender) => change({ gender })} options={[{ label: 'Anyone', value: 'Anyone' }, { label: 'Women', value: 'Woman' }, { label: 'Men', value: 'Man' }]} />}
        <Btn label={left.length ? `Show ${plural(left.length, 'person', 'people')}` : 'Nobody matches'} height={60} onPress={() => setOpen(false)} />
      </Sheet>
    </View>
  );
}
