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
import { useDemo } from '@/state/demo';
import { C } from '@/theme';

export default function OwnerSignup() {
  const { shop, setShop } = useDemo();
  const [located, setLocated] = useState(false);
  const [tried, setTried] = useState(false);
  const width = useAppWidth();
  const k = width / 390;
  const insets = useSafeAreaInsets();
  const noName = !shop.name.trim();
  const noAddress = !shop.address.trim();
  const rate = (by: number) => setShop({ ...shop, rate: clamp(shop.rate + by, 80, 600) });

  const open = () => {
    if (noName || noAddress) return setTried(true);
    router.replace('/owner/post');
  };

  return (
    <Screen bg={C.white} edge>
      <View style={{ backgroundColor: C.yellow, paddingTop: insets.top }}>
        <BoardArt width={width} />
        <View style={{ position: 'absolute', left: 37 * k, right: 37 * k, top: insets.top + 79 * k, height: 92 * k, borderWidth: 3, borderColor: C.ink, borderRadius: 13, backgroundColor: C.white, padding: 5 }}>
          <View style={{ flex: 1, backgroundColor: C.pink, borderRadius: 6, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 }}>
            <Txt f="heavy" size={27} lh={1.2} color={C.white} numberOfLines={1} adjustsFontSizeToFit>{shop.name.trim() || 'Your shop name'}</Txt>
            <Txt size={15} color={C.white}>Pays ₹{shop.rate} an hour</Txt>
          </View>
        </View>
        <RoundBtn label="Back" size={44} bg={C.white} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={{ position: 'absolute', left: 16, top: insets.top + 16 }}><Icon name="back" /></RoundBtn>
      </View>
      <View style={{ flex: 1, padding: 24, paddingBottom: insets.bottom + 24, justifyContent: 'space-between', gap: 18 }}>
        <Heading size={32}>Put up your board</Heading>
        <View style={{ gap: 14 }}>
          <Field label="Shop name" value={shop.name} maxLength={24} error={tried && noName} onChangeText={(name) => setShop({ ...shop, name })} />
          <View>
            <Field label="Address" value={shop.address} error={tried && noAddress} onChangeText={(address) => { setShop({ ...shop, address }); setLocated(false); }} />
            <Press onPress={() => { setLocated(true); setShop({ ...shop, address: '12, 5th Main Road' }); }} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start' }}>
              <Icon name="target" size={20} color={C.pinkText} w={2.5} />
              <Txt f="semi" size={16} color={C.pinkText}>{located ? 'Pinned to a sample location' : 'Use my current location'}</Txt>
            </Press>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flexShrink: 1 }}>
              <Txt f="semi" size={16}>Hourly rate</Txt>
              <Txt size={15} color={C.muted}>Change it any time</Txt>
            </View>
            <Stepper name="rate" value={`₹${shop.rate}`} size={28} less={() => rate(-10)} more={() => rate(10)} />
          </View>
        </View>
        {tried && (noName || noAddress) && <Txt accessibilityRole="alert" f="semi" size={16} color={C.pinkText}>Add your {noName ? 'shop name' : 'address'} first.</Txt>}
        <Btn label="Open my shop" height={60} onPress={open} />
      </View>
    </Screen>
  );
}
