import { useState } from 'react';

import { C } from '@/theme';
import { Btn, Chip, Sheet, Txt, Wrap } from './ui';

/** Lets either side say something is wrong. Step 5 sends this to a real help contact. */
export function ReportSheet({ open, onClose, title, reasons }: { open: boolean; onClose: () => void; title: string; reasons: string[] }) {
  const [picked, setPicked] = useState('');
  const [sent, setSent] = useState(false);
  const close = () => { onClose(); setPicked(''); setSent(false); };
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
