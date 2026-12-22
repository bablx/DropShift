import Svg, { Circle, G, Path, Rect, Text } from 'react-native-svg';

import { APP_NAME, C, F } from '@/theme';

const SIGNS = [
  [72, 194, 72, C.pink, C.white, 'Tailor'], [152, 194, 80, C.white, C.ink, 'Painter'], [240, 194, 78, C.yellow, C.ink, 'Baker'],
  [72, 227, 58, C.yellow, C.ink, 'DJ'], [138, 227, 90, C.ink, C.white, 'Electrician'], [236, 227, 82, C.white, C.ink, 'Tutor'],
] as const;

/** The shop picture on the first screen. */
export const ShopArt = ({ width, height }: { width: number; height: number }) => (
  <Svg width={width} height={height} viewBox="0 0 390 446" preserveAspectRatio="xMidYMax slice" accessibilityLabel="A small shop with signs for many skills and a board that says helper needed today">
    <Rect width={390} height={446} fill={C.yellow} />
    <Circle cx={318} cy={70} r={104} fill={C.yellowSoft} />
    <Path d="M0 150 L58 150 L58 118 L104 118 L104 446 L0 446Z" fill="#f2b20c" />
    <Path d="M320 132 L390 132 L390 446 L320 446Z" fill="#f2b20c" />
    <Rect x={14} y={180} width={26} height={36} rx={3} fill="#d99a00" />
    <Rect x={346} y={168} width={26} height={36} rx={3} fill="#d99a00" />
    <Rect x={44} y={96} width={302} height={350} fill={C.maroon} />
    <Rect x={300} y={96} width={46} height={350} fill={C.maroonDark} />
    <Rect x={62} y={262} width={266} height={184} fill="#ff8a3d" />
    <Path d="M195 262 L262 446 L128 446Z" fill="#ffa65c" />
    <Rect x={194} y={262} width={2} height={26} fill="#3a0a2c" />
    <Path d="M174 302 Q195 272 216 302Z" fill={C.white} />
    <Circle cx={195} cy={303} r={7} fill="#fff3b8" />
    <Rect x={78} y={306} width={78} height={6} fill={C.maroon} />
    <Rect x={86} y={284} width={16} height={22} rx={4} fill={C.white} />
    <Rect x={107} y={278} width={14} height={28} rx={4} fill={C.blue} />
    <Rect x={126} y={288} width={18} height={18} rx={4} fill={C.pink} />
    <Rect x={236} y={306} width={78} height={6} fill={C.maroon} />
    <Path d="M246 288h26v10a8 8 0 0 1-8 8h-10a8 8 0 0 1-8-8z" fill={C.white} />
    <Path d="M282 288h22v10a8 8 0 0 1-8 8h-6a8 8 0 0 1-8-8z" fill={C.yellow} />
    <Rect x={50} y={372} width={290} height={16} rx={3} fill={C.white} />
    <Rect x={62} y={388} width={266} height={58} fill={C.blue} />
    <Rect x={62} y={388} width={266} height={9} fill={C.blueDark} />
    <Rect x={232} y={340} width={44} height={32} rx={3} fill={C.white} />
    <Rect x={250} y={340} width={8} height={32} fill={C.pink} />
    <Rect x={282} y={350} width={34} height={22} rx={3} fill={C.ink} />
    <Rect x={288} y={336} width={22} height={14} rx={3} fill={C.yellow} />
    <Rect x={62} y={176} width={266} height={86} fill="#c9d2f2" />
    <Path d="M62 190h266M62 204h266M62 218h266M62 232h266M62 246h266" stroke="#94a3dc" strokeWidth={3} />
    <Rect x={58} y={258} width={274} height={9} rx={3} fill="#5f6fb5" />
    {SIGNS.map(([x, y, w, bg, fg, label]) => (
      <G key={label}>
        <Rect x={x} y={y} width={w} height={27} rx={5} fill={bg} />
        <Text x={x + w / 2} y={y + 19} textAnchor="middle" fontFamily={F.strong} fontSize={16} fill={fg}>{label}</Text>
      </G>
    ))}
    <Path d="M34 112h322l18 62H16z" fill={C.white} />
    <Path d="M34 112h46l-14 62H16zM126 112h46l-5 62h-51zM218 112h46l10 62h-51zM310 112h46l18 62h-51z" fill={C.blue} />
    <Path d="M16 174h50a25 17 0 0 1-50 0zM116 174h51a25 17 0 0 1-51 0zM223 174h51a25 17 0 0 1-51 0zM323 174h51a25 17 0 0 1-51 0z" fill={C.blueDark} />
    <Path d="M66 174h50a25 17 0 0 1-50 0zM167 174h56a28 17 0 0 1-56 0zM274 174h49a25 17 0 0 1-49 0z" fill="#dfe4f7" />
    <Path d="M92 268l10 32M168 268l-10 32" stroke={C.white} strokeWidth={3} />
    <G transform="rotate(-4 130 332)">
      <Rect x={78} y={298} width={112} height={76} rx={8} fill={C.ink} />
      <Rect x={74} y={294} width={112} height={76} rx={8} fill={C.white} />
      <Text x={130} y={326} textAnchor="middle" fontFamily={F.heavy} fontSize={25} fill={C.pink}>Helper</Text>
      <Text x={130} y={350} textAnchor="middle" fontFamily={F.bold} fontSize={17} fill={C.ink}>needed today</Text>
    </G>
    <Text x={24} y={64} fontFamily={F.heavy} fontSize={38} fill={C.ink}>{APP_NAME}</Text>
  </Svg>
);

/** The awning and shutter behind the shop board. */
export const BoardArt = ({ width }: { width: number }) => (
  <Svg width={width} height={(width * 268) / 390} viewBox="0 0 390 268">
    <Circle cx={70} cy={40} r={90} fill={C.yellowSoft} />
    <Rect x={30} y={196} width={330} height={72} fill={C.maroon} />
    <Path d="M30 206h330M30 222h330M30 238h330M30 254h330" stroke={C.maroonDark} strokeWidth={3} />
    <Path d="M18 176h354l10 30H8z" fill={C.white} />
    <Path d="M18 176h44l-6 30H8zM106 176h44l-3 30H100zM194 176h45l2 30h-47zM283 176h44l5 30h-47z" fill={C.blue} />
    <Path d="M90 60v24M300 60v24" stroke={C.ink} strokeWidth={4} />
  </Svg>
);
