import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icons';
import { Screen } from '@/components/screen';
import { BoardArt } from '@/components/shop-art';
import { Btn, Field, Heading, Press, RoundBtn, Stepper, Txt } from '@/components/ui';
import { useAppWidth } from '@/lib/hooks';
import { clamp } from '@/lib/rules';
import { REAL } from '@/lib/supabase';
import { useAccount } from '@/state/account';
import { useDemo } from '@/state/demo';
import { C } from '@/theme';

export default function OwnerSignup() {
  const { shop: saved } = useDemo();
  const { saveShop } = useAccount();
  // Changes stay on this screen until they are saved.
  const [shop, setShop] = useState(saved);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const [located, setLocated] = useState(false);
  const [tried, setTried] = useState(false);
  const width = useAppWidth();
  const k = width / 390;
  const insets = useSafeAreaInsets();
  const noName = !shop.name.trim();
  const noAddress = !shop.address.trim();
  const rate = (by: number) => setShop({ ...shop, rate: clamp(shop.rate + by, 80, 600) });

  const open = async () => {
    if (noName || noAddress) return setTried(true);
    if (busy) return;
    setBusy(true);
    const p = await saveShop(shop);
    setBusy(false);
    setProblem(p);
    if (p) return;
    router.replace('/owner/post');
  };

  return (
    <Screen bg={C.white} edge>
      <View style={{ backgroundColor: C.yellow, paddingTop: insets.top }}>
        <BoardArt width={width} />
        <View style={{ position: 'absolute', left: 37 * k, right: 37 * k, top: insets.top + 79 * k, height: 92 * k, borderWidth: 3, borderColor: C.ink, borderRadius: 13, backgroundColor: C.white, padding: 5 }}>
          <View style={{ flex: 1, backgroundColor: C.pink, borderRadius: 6, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 }}>
            <Txt f="heavy" size={27} lh={1.2} color={C.white} numberOfLines={1} adjustsFontSizeToFit>{shop.name.trim() || (shop.home ? 'Your name' : 'Your business name')}</Txt>
            <Txt size={15} color={C.white}>Pays ₹{shop.rate} an hour</Txt>
          </View>
        </View>
        <RoundBtn label="Back" size={44} bg={C.white} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={{ position: 'absolute', left: 16, top: insets.top + 16 }}><Icon name="back" /></RoundBtn>
      </View>
      <View style={{ flex: 1, padding: 24, paddingBottom: insets.bottom + 24, justifyContent: 'space-between', gap: 18 }}>
        <Heading size={32}>Who’s hiring?</Heading>
        <View style={{ gap: 14 }}>
          <View style={{ flexDirection: 'row', gap: 4, backgroundColor: C.palePink, borderRadius: 16, padding: 4 }}>
            {[{ label: 'A business', home: false }, { label: 'My home', home: true }].map((o) => {
              const on = !!shop.home === o.home;
              return <Press key={o.label} aria-pressed={on} accessibilityState={{ selected: on }} onPress={() => setShop({ ...shop, home: o.home })} style={{ flex: 1, minHeight: 46, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.ink : 'transparent' }}><Txt f="semi" size={16} color={on ? C.white : C.ink}>{o.label}</Txt></Press>;
            })}
          </View>
          <Field label={shop.home ? 'Your name' : 'Business name'} value={shop.name} maxLength={24} error={tried && noName} onChangeText={(name) => setShop({ ...shop, name })} />
          <View>
            <Field label="Address" value={shop.address} maxLength={200} error={tried && noAddress} onChangeText={(address) => { setShop({ ...shop, address }); setLocated(false); }} />
            {shop.home && <Txt size={15} color={C.muted} style={{ marginTop: 6 }}>Workers see your full address only after they accept.</Txt>}
            {/* Real shops type their address for now. A posted job uses the phone's own location. */}
            {!REAL && <Press onPress={() => { setLocated(true); setShop({ ...shop, address: '12, 5th Main Road' }); }} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start' }}>
              <Icon name="target" size={20} color={C.pinkText} w={2.5} />
              <Txt f="semi" size={16} color={C.pinkText}>{located ? 'Pinned to a sample location' : 'Use my current location'}</Txt>
            </Press>}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flexShrink: 1 }}>
              <Txt f="semi" size={16}>Hourly rate</Txt>
              <Txt size={15} color={C.muted}>Change it any time</Txt>
            </View>
            <Stepper name="rate" value={`₹${shop.rate}`} size={28} less={() => rate(-10)} more={() => rate(10)} />
          </View>
        </View>
        {tried && (noName || noAddress) && <Txt accessibilityRole="alert" f="semi" size={16} color={C.pinkText}>Add your {noName ? (shop.home ? 'name' : 'business name') : 'address'} first.</Txt>}
        {!!problem && <Txt accessibilityRole="alert" f="semi" size={16} color={C.pinkText}>{problem}</Txt>}
        <Btn label={busy ? 'Saving…' : 'Start hiring'} disabled={busy} height={60} onPress={open} />
      </View>
    </Screen>
  );
}
