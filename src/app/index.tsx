import { router } from 'expo-router';
import { useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icons';
import { Screen } from '@/components/screen';
import { ShopArt } from '@/components/shop-art';
import { Heading, LinkBtn, Press, Txt } from '@/components/ui';
import { useAppWidth } from '@/lib/hooks';
import { useAccount } from '@/state/account';
import { C } from '@/theme';

function Choice({ title, sub, bg, arrow, onPress }: { title: string; sub: string; bg: string; arrow: string; onPress: () => void }) {
  return (
    <Press onPress={onPress} accessibilityLabel={`${title}. ${sub}`} style={{ minHeight: 72, borderRadius: 20, backgroundColor: bg, paddingHorizontal: 20, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <View style={{ flex: 1 }}>
        <Txt f="bold" size={21} lh={1.2}>{title}</Txt>
        <Txt size={15}>{sub}</Txt>
      </View>
      <Icon name="go" size={26} color={arrow} />
    </Press>
  );
}

export default function Start() {
  const { status, sides, signOut } = useAccount();
  const isIn = status === 'in';
  const width = useAppWidth();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const art = Math.min((width * 446) / 390, height * 0.53);
  return (
    <Screen bg={C.pink} edge>
      <View style={{ backgroundColor: C.yellow, paddingTop: insets.top }}><ShopArt width={width} height={art} /></View>
      <View style={{ flex: 1, padding: 24, paddingBottom: insets.bottom + 16, justifyContent: 'space-between', gap: 18 }}>
        <Heading size={42} lh={1.05} color={C.white}>Work for a day.{'\n'}Help in minutes.</Heading>
        <View style={{ gap: 12 }}>
          <Choice title="I need someone" sub="For any job, big or small" bg={C.white} arrow={C.pink} onPress={() => router.push(!isIn ? '/sign-in?role=owner' : sides.shop ? '/owner/post' : '/owner/signup')} />
          <Choice title="I want work" sub="Any small skill counts, no degree" bg={C.yellow} arrow={C.ink} onPress={() => router.push(!isIn ? '/sign-in?role=worker' : sides.worker ? '/worker/home' : '/worker/signup')} />
        </View>
        {isIn
          ? <LinkBtn label="Sign out" color={C.white} onPress={signOut} />
          : <LinkBtn label="I already have an account" color={C.white} onPress={() => router.push('/sign-in?role=returning')} />}
      </View>
    </Screen>
  );
}
