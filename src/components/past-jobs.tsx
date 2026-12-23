import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { plural, rupees } from '@/lib/rules';
import { useLive, type PastJob } from '@/state/live';
import { C } from '@/theme';
import { SkillArt } from './skill-art';
import { Btn, Sheet, Txt } from './ui';

const day = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' });

/** The last 30 finished jobs, for the shop or for the worker. Real accounts only. */
export function PastJobs({ side, open, onClose }: { side: 'shop' | 'work'; open: boolean; onClose: () => void }) {
  return <Sheet open={open} onClose={onClose} title="Past jobs">{open && <List side={side} />}<Btn label="Close" onPress={onClose} /></Sheet>;
}

function List({ side }: { side: 'shop' | 'work' }) {
  const { history } = useLive();
  const [jobs, setJobs] = useState<PastJob[] | null>(null);
  const [problem, setProblem] = useState('');
  const [load] = useState(() => history);
  useEffect(() => {
    let gone = false;
    void load().then((r) => { if (!gone) { setProblem(r.problem); setJobs(r[side]); } });
    return () => { gone = true; };
  }, [load, side]);

  if (problem) return <Txt accessibilityRole="alert" f="semi" color={C.pinkText}>{problem}</Txt>;
  if (!jobs) return <Txt>Loading…</Txt>;
  if (!jobs.length) return <Txt>Finished jobs will show up here.</Txt>;
  return (
    <View style={{ gap: 12 }}>
      {jobs.map((j) => (
        <View key={j.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <SkillArt skill={j.skill} size={42} />
          <View style={{ flex: 1 }}>
            <Txt f="semi">{j.skill}, {j.who ?? 'Someone'}</Txt>
            <Txt size={15} color={C.muted}>{day(j.at)}, {plural(j.hours, 'hour')}{j.status === 'paid' ? '' : ', not confirmed as paid yet'}</Txt>
          </View>
          <Txt f="heavy" size={20}>{rupees(j.pay)}</Txt>
        </View>
      ))}
    </View>
  );
}
