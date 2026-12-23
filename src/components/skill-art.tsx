import { View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';

import { rupees } from '@/lib/rules';
import { C } from '@/theme';
import { Txt } from './ui';

const W = '#ffffff', Y = C.yellow, P = C.pink, S = C.softPink, B = '#6f8bff', O = '#ff8a3d', L = '#3fbf7f', N = 'none';
const dot = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;

// Sticker pictures on a 48 x 48 square: [shape, colour], back to front. Every shape gets a dark outline.
const ART: Record<string, [string, string][]> = {
  'shop helper': [['M9 20h30v21H9z', W], ['M26 28h8v13h-8z', Y], ['M14 27h7v7h-7z', B], ['M9 8h30l5 12H4z', P], ['M19 8l-3 12M29 8l3 12', N]],
  // Not a skill: the map pin for a home.
  'a home': [['M10 21h28v21H10z', W], ['M20 29h8v13h-8z', B], ['M32 7h5v9h-5z', Y], ['M24 5L4 23h40z', P]],
  tailoring: [['M15 13h18v22H15z', P], ['M15 19l18 4M15 26l18 4', N], ['M11 6h26v7H11z', Y], ['M11 35h26v7H11z', Y]],
  painting: [['M36 14h6v11H24v6', N], ['M7 7h29v13H7z', P], ['M20 30h8v13h-8z', Y]],
  wiring: [['M24 4a13 13 0 0 0-7 24v5h14v-5a13 13 0 0 0-7-24z', Y], ['M18 33h12v9H18z', W], ['M26 11l-6 8h8l-6 8', N]],
  cooking: [['M9 27H4M39 27h5', N], ['M9 20h30v15a6 6 0 0 1-6 6H15a6 6 0 0 1-6-6z', P], [dot(24, 10, 3.5), Y], ['M7 14h34v7H7z', W]],
  mehendi: [['M15 44v-9L7 24a3.2 3.2 0 0 1 5-4l4 4V11a3 3 0 0 1 6 0v9-13a3 3 0 0 1 6 0v13-9a3 3 0 0 1 6 0v11-5a3 3 0 0 1 6 0v14c0 6-3 9-6 13z', S], [dot(26, 31, 5), P], [dot(26, 31, 1.2), Y]],
  packing: [['M6 15l18-9 18 9v19l-18 9-18-9z', Y], ['M6 15l18 9 18-9M24 24v19', N], ['M14 11l18 9v7l5-2.5v-7l-18-9z', W]],
  photos: [['M5 14h9l3-6h14l3 6h9v26H5z', W], [dot(24, 26, 9), B], [dot(24, 26, 3.5), Y], ['M37 20h1', N]],
  cleaning: [['M17 20h13l4 9v14H13V29z', B], ['M19 13h9v7h-9z', W], ['M14 5h16l4 8H14z', Y], ['M8 5L5 3M8 9H4M8 13l-3 2', N], ['M13 31h21v7H13z', W]],
  tutoring: [['M24 13C18 8 11 8 5 10v28c6-2 13-2 19 3z', W], ['M24 13c6-5 13-5 19-3v28c-6-2-13-2-19 3z', Y], ['M11 18c3 0 5 0 7 1M11 25c3 0 5 0 7 1', N]],
  gardening: [['M24 30V18', N], ['M24 21C14 21 9 15 9 6c10 0 15 5 15 15z', L], ['M24 25c0-9 5-13 15-13 0 9-5 13-15 13z', L], ['M12 29h24l-4 14H16z', O]],
  dj: [['M9 30v-6a15 15 0 0 1 30 0v6', N], ['M5 27h9v15h-4a5 5 0 0 1-5-5z', Y], ['M34 27h9v10a5 5 0 0 1-5 5h-4z', Y], ['M21 25v11M27 22v14', N]],
  'data entry': [['M9 8h30v23H9z', Y], ['M16 16h10M16 23h16', N], ['M4 31h40v4a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z', W]],
  'pet care': [[dot(9.5, 22, 4.5), S], [dot(18, 11, 5), S], [dot(30, 11, 5), S], [dot(38.5, 22, 4.5), S], ['M24 21c8 0 13 8 13 14s-6 8-13 5c-7 3-13 1-13-5s5-14 13-14z', P]],
  plumbing: [['M21 9h6v8h-6z', Y], ['M15 7h18', N], ['M6 16h26a9 9 0 0 1 9 9v5H31v-4H6z', W], ['M36 34c5 6 4 9 0 9s-5-3 0-9z', B]],
  haircuts: [['M17 30L33 5M31 30L15 5', N], [dot(13, 35, 6.5), P], [dot(35, 35, 6.5), P], [dot(24, 19, 1.2), Y]],
  baking: [['M12 26h24l-4 16H16z', Y], ['M20 27l1 15M28 27l-1 15', N], ['M10 27a7 7 0 0 1 3-12 11 11 0 0 1 22 0 7 7 0 0 1 3 12z', S], [dot(24, 6, 3.5), P]],
  delivery: [['M3 11h25v24H3z', P], ['M28 19h9l7 9v7H28z', W], ['M33 24h3l3 4h-6z', B], [dot(13, 36, 5), Y], [dot(35, 36, 5), Y]],
  'event setup': [['M24 9V3h7', N], ['M8 22h32v19H8z', W], ['M24 23l-7 18h14z', Y], ['M24 8L4 23h40z', P]],
  billing: [['M11 5h26v38l-5-4-4 4-4-4-4 4-4-4-5 4z', W], ['M18 13h12M18 20h12', N], ['M18 26h12v6H18z', Y]],
  moving: [['M10 37v5M38 37v5', N], ['M10 26V14a5 5 0 0 1 5-5h18a5 5 0 0 1 5 5v12z', S], ['M4 24a5 5 0 0 1 10 0v5h20v-5a5 5 0 0 1 10 0v13H4z', P]],
  'video editing': [['M6 20h36v21H6z', W], ['M6 9h36v11H6z', Y], ['M16 9l-5 11M27 9l-5 11M38 9l-5 11', N], ['M20 25l10 5.5-10 5.5z', P]],
};
const STAR: [string, string][] = [['M24 4l6 13 14 2-10 9.5 2.5 14L24 36l-12.5 6.5L14 28.5 4 19l14-2z', Y]];

export const Shapes = ({ skill }: { skill: string }) => (
  <>
    {(ART[skill.trim().toLowerCase()] ?? STAR).map(([d, fill]) => <Path key={d} d={d} fill={fill} stroke={C.ink} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />)}
  </>
);

/** The little picture for a skill. Skills people add themselves get a star. */
export const SkillArt = ({ skill, size = 48 }: { skill: string; size?: number }) => (
  <Svg width={size} height={size} viewBox="-1 -1 50 50"><Shapes skill={skill} /></Svg>
);

/** A job on the map: a bright badge with a picture of the work and the pay on a tag below it. */
export function JobBadge({ skill, pay, color, on, size }: { skill: string; pay: number; color: string; on: boolean; size: number }) {
  const text = Math.max(12, Math.min(24, size * 0.21));
  const tag = text * 1.5;
  const glow = color === C.yellow ? C.pink : C.yellow; // the picked job stands out from its own colour
  return (
    <View style={{ width: Math.max(size, text * 4), height: size + tag * 0.45, alignItems: 'center' }}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Circle cx={50} cy={50} r={50} fill={on ? glow : C.white} />
        <Circle cx={50} cy={50} r={on ? 42 : 45} fill={color === C.white ? '#c9d3ff' : color} />
        <Ellipse cx={33} cy={24} rx={13} ry={6} fill={C.white} opacity={0.4} transform="rotate(-35 33 24)" />
        <G transform="translate(23 15) scale(1.13)"><Shapes skill={skill} /></G>
      </Svg>
      <View style={{ position: 'absolute', bottom: 0, height: tag, borderRadius: tag / 2, paddingHorizontal: text * 0.55, justifyContent: 'center', backgroundColor: on ? glow : C.white }}>
        <Txt f="heavy" size={text} lh={1.2} color={on && glow === C.pink ? C.white : C.ink} maxFontSizeMultiplier={1} numberOfLines={1}>{rupees(pay)}</Txt>
      </View>
    </View>
  );
}
