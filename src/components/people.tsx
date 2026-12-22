// Drawn people from the designs.
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Path, Rect } from 'react-native-svg';

import type { Look } from '@/lib/types';
import { C } from '@/theme';

const HAIR = {
  short: 'M117 158c-6-58 24-84 64-84 42 0 66 26 60 84-6-22-14-34-24-40-26 8-58 6-76-2-12 8-20 22-24 42z',
  long: 'M116 164c-4-62 26-92 63-92s67 30 63 92c-8-30-30-46-63-60-26 16-52 30-63 60z',
};
const LONG_BACK = 'M106 150c0-60 34-84 73-84s73 24 73 84v96c0 22-14 34-28 36h-90c-14-2-28-14-28-36z';
const HATS = {
  chef: ['M128 112V76c-34-8-28-58 10-52 14-26 68-26 82 0 38-6 44 44 10 52v36z', 'M128 92h102v22H128z'],
  cap: ['M116 126c0-46 28-64 63-64s63 18 63 64z', 'M112 120h134c26 0 44 6 50 16H112z'],
};
const BEARD = 'M119 200c4 44 28 66 60 66s56-22 60-66c-6 14-14 18-22 14-12-10-64-10-76 0-8 4-16 0-22-14zM152 224q27 26 54 0v12q-27 22-54 0z';

/** Big half-body picture for swipe cards. */
export function Portrait({ look: k }: { look: Look }) {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 358 420" preserveAspectRatio="xMidYMax meet">
      <Path d="M20 420c4-92 62-122 118-128h82c56 6 114 36 118 128z" fill={k.shirt} />
      <Path d="M232 293c62 8 102 38 106 127h-76c4-52-6-96-30-127z" fill={k.shade} />
      {k.style === 'longBack' && <Path d={LONG_BACK} fill={k.hair} />}
      <Path d="M146 236h66v54c-8 26-58 26-66 0z" fill={k.skin2} />
      <Ellipse cx={117} cy={190} rx={13} ry={18} fill={k.skin2} />
      <Ellipse cx={241} cy={190} rx={13} ry={18} fill={k.skin2} />
      <Path d="M119 150c0-50 26-66 60-66s60 16 60 66v44c0 42-28 66-60 66s-60-24-60-66z" fill={k.skin} />
      <Path d={k.style === 'short' ? HAIR.short : HAIR.long} fill={k.hair} />
      <Path d="M142 164q12-9 24 0M192 164q12-9 24 0" stroke={k.hair} strokeWidth={6} fill="none" strokeLinecap="round" />
      <Circle cx={154} cy={182} r={6} fill={C.ink} />
      <Circle cx={204} cy={182} r={6} fill={C.ink} />
      <Path d="M179 184q-9 20 3 23" stroke={k.skin2} strokeWidth={5} fill="none" strokeLinecap="round" />
      <Path d="M154 222q25 24 50 0z" fill={C.white} stroke="#6b1f2c" strokeWidth={3} strokeLinejoin="round" />
      {k.beard && <Path d={BEARD} fill={k.hair} />}
      {k.hat && <Path d={HATS[k.hat][0]} fill={k.hatColor} />}
      {k.hat && <Path d={HATS[k.hat][1]} fill={k.hatColor2} />}
      <Path d="M122 296l28 124h58l28-124-20-4-10 40h-54l-10-40z" fill={k.apron} />
      <Path d="M150 366h58v34h-58z" fill={k.pocket} />
    </Svg>
  );
}

/** Small round face for the map. */
export function MapFace({ look: k, size = 76 }: { look: Look; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="-38 -38 76 76">
      <Defs><ClipPath id="face"><Circle r={33} /></ClipPath></Defs>
      <Circle r={38} fill={C.white} />
      <Circle r={33} fill={k.bg} />
      <G clipPath="url(#face)">
        {k.style !== 'short' && <Path d="M-17 -4a17 17 0 0 1 34 0v18h-34z" fill={k.hair} />}
        <Path d="M-21 25a22 17 0 0 1 42 0 33 33 0 0 1-42 0z" fill={k.shirt} />
        <Path d="M-13-6h26v9a13 14 0 0 1-26 0z" fill={k.skin} />
        <Path d="M-15-5a15 16 0 0 1 30 0z" fill={k.hat ? k.hatColor : k.hair} />
        {k.hat === 'cap' && <Path d="M-15-6H22v4H-15z" fill={k.hatColor2} />}
        {k.hat === 'chef' && <Path d="M-14-16c-8-10 4-16 8-11 3-5 11-5 13 0 6-4 13 4 7 11z" fill={k.hatColor} />}
        <Circle cx={-5} cy={2} r={1.8} fill={C.ink} />
        <Circle cx={5} cy={2} r={1.8} fill={C.ink} />
        <Path d="M-5 8q5 5 10 0" stroke={C.ink} strokeWidth={2} fill="none" />
      </G>
    </Svg>
  );
}

/** The worker on the sign-up card. */
export const SignupArt = () => (
  <Svg width="100%" height="100%" viewBox="0 0 342 218" preserveAspectRatio="xMaxYMax slice">
    <Circle cx={268} cy={112} r={100} fill="#ffdf6b" />
    <Path d="M178 218c4-44 34-60 66-64h46c30 4 52 22 56 64z" fill={C.pink} />
    <Path d="M250 128h34v32c-6 14-28 14-34 0z" fill="#965a33" />
    <Path d="M230 78c0-30 16-40 37-40s37 10 37 40v26c0 26-17 40-37 40s-37-14-37-40z" fill="#b87446" />
    <Path d="M227 88c-6-44 14-60 40-60s46 16 40 60c-6-16-14-22-22-26-16 6-32 4-44-2-8 6-12 14-14 28z" fill="#1c0f14" />
    <Circle cx={252} cy={96} r={4} fill={C.ink} />
    <Circle cx={282} cy={96} r={4} fill={C.ink} />
    <Path d="M252 120q15 15 30 0z" fill={C.white} stroke="#6b1f2c" strokeWidth={2} />
  </Svg>
);

/** The worker on the shareable skill card. */
export const CardArt = () => (
  <Svg width="100%" height="100%" viewBox="0 0 342 392" preserveAspectRatio="xMidYMax slice">
    <Circle cx={230} cy={150} r={140} fill="#ffb8d5" />
    <Path d="M78 392c4-92 58-128 114-134h78c52 6 82 34 92 84v50z" fill={C.yellow} />
    <Path d="M262 260c50 8 84 32 96 82v50h-68c4-56-4-100-28-132z" fill="#f2b20c" />
    <Path d="M202 208h58v54c-8 24-50 24-58 0z" fill="#965a33" />
    <Path d="M172 124c0-46 24-62 58-62s58 16 58 62v42c0 40-28 62-58 62s-58-22-58-62z" fill="#b87446" />
    <Path d="M168 138c-8-66 24-92 62-92s70 26 62 92c-8-24-20-34-34-40-24 10-48 6-68-4-12 10-20 24-22 44z" fill="#1c0f14" />
    <Circle cx={206} cy={154} r={6} fill={C.ink} />
    <Circle cx={254} cy={154} r={6} fill={C.ink} />
    <Path d="M194 138q12-8 24 0M242 138q12-8 24 0" stroke="#1c0f14" strokeWidth={5} fill="none" strokeLinecap="round" />
    <Path d="M204 190q26 26 52 0z" fill={C.white} stroke="#6b1f2c" strokeWidth={3} strokeLinejoin="round" />
    <Path d="M190 276l24 116M270 276l-20 116" stroke={C.ink} strokeWidth={7} />
    <Rect x={196} y={318} width={76} height={52} rx={9} fill={C.ink} />
    <Rect x={218} y={309} width={30} height={12} rx={4} fill={C.ink} />
    <Circle cx={234} cy={344} r={19} fill={C.white} />
    <Circle cx={234} cy={344} r={12} fill={C.blue} />
  </Svg>
);
