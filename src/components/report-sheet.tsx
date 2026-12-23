import { useState } from 'react';

import { REAL } from '@/lib/supabase';
import { useLive } from '@/state/live';
import { C } from '@/theme';
import { Btn, Chip, Sheet, Txt, Wrap } from './ui';

/** Lets either side say something is wrong. Real reports are saved privately on the server. */
export function ReportSheet({ open, onClose, title, reasons, side }: { open: boolean; onClose: () => void; title: string; reasons: string[]; side: 'owner' | 'worker' }) {
  const { report } = useLive();
  const [picked, setPicked] = useState('');
  const [block, setBlock] = useState(false);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const close = () => { onClose(); setPicked(''); setBlock(false); setSent(false); setProblem(''); };
  const send = async () => {
    if (REAL) {
      if (busy) return;
      setBusy(true);
      const p = await report(side, picked, block);
      setBusy(false);
      if (p) return setProblem(p);
    }
    setSent(true);
  };
  return (
    <Sheet open={open} onClose={close} title={sent ? 'Thanks for telling us' : title}>
      {sent ? (
        <Txt>{!REAL ? 'In the real app this goes to the help team. This is a sample, so nothing was sent.' : `Your report is saved, and the other person isn’t told.${block ? ' You won’t be matched with them again.' : ''} This job stays open until one of you finishes or cancels it.`}</Txt>
      ) : (
        <Wrap>{reasons.map((r) => <Chip key={r} label={r} on={r === picked} onPress={() => setPicked(r)} />)}</Wrap>
      )}
      {REAL && !sent && <Chip label={block ? '✓ Never match us again' : 'Never match us again'} on={block} onPress={() => setBlock(!block)} />}
      {REAL && <Txt f="semi">If you feel unsafe, leave and call 112.</Txt>}
      {!!problem && <Txt accessibilityRole="alert" f="semi" color={C.pinkText}>{problem}</Txt>}
      {sent ? <Btn label="Done" onPress={close} /> : <Btn label={busy ? 'Sending…' : 'Send'} disabled={!picked || busy} onPress={send} />}
      {!sent && <Btn label="Never mind" height={52} size={18} bg={C.palePink} fg={C.ink} onPress={close} />}
    </Sheet>
  );
}
