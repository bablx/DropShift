import { useState } from 'react';

import { REAL } from '@/lib/supabase';
import { C } from '@/theme';
import { Btn, Chip, Sheet, Txt, Wrap } from './ui';

/** Lets either side say something is wrong. Step 5 sends this to a real help contact. */
export function ReportSheet({ open, onClose, title, reasons }: { open: boolean; onClose: () => void; title: string; reasons: string[] }) {
  const [picked, setPicked] = useState('');
  const [sent, setSent] = useState(false);
  const close = () => { onClose(); setPicked(''); setSent(false); };
  // Never pretend that a real report was sent.
  if (REAL) return (
    <Sheet open={open} onClose={close} title="Need help?">
      <Txt>Reports are not ready yet, so nothing can be sent from here. Talk to each other first.</Txt>
      <Txt f="semi">If you feel unsafe, leave and call 112.</Txt>
      <Btn label="Close" onPress={close} />
    </Sheet>
  );
  return (
    <Sheet open={open} onClose={close} title={sent ? 'Thanks for telling us' : title}>
      {sent ? (
        <Txt>In the real app this goes to the help team. This is a sample, so nothing was sent.</Txt>
      ) : (
        <Wrap>{reasons.map((r) => <Chip key={r} label={r} on={r === picked} onPress={() => setPicked(r)} />)}</Wrap>
      )}
      {sent ? <Btn label="Done" onPress={close} /> : <Btn label="Send" disabled={!picked} onPress={() => setSent(true)} />}
      {!sent && <Btn label="Never mind" height={52} size={18} bg={C.palePink} fg={C.ink} onPress={close} />}
    </Sheet>
  );
}
