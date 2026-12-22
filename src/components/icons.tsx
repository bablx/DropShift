import Svg, { Circle, Path } from 'react-native-svg';

import { C } from '@/theme';

const lines = {
  back: ['M15 5l-7 7 7 7'],
  go: ['M5 12h14', 'M13 6l6 6-6 6'],
  cross: ['M6 6l12 12', 'M18 6L6 18'],
  tick: ['M5 13l5 5L20 7'],
  undo: ['M8 5L4 9l4 4', 'M4 9h9a6 6 0 0 1 0 12H9'],
  slide: ['M5 6l6 6-6 6', 'M13 6l6 6-6 6'],
  power: ['M12 3v9', 'M6.5 7a8 8 0 1 0 11 0'],
  search: ['M15.5 15.5L21 21'],
  target: ['M12 2v4', 'M12 18v4', 'M2 12h4', 'M18 12h4'],
  filter: ['M4 7h9', 'M19 7h1', 'M4 17h1', 'M11 17h9'],
} as const;
const solids = {
  bolt: 'M13 2L4 14h6l-1 8 9-12h-6z',
  pin: 'M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7z',
  phone: 'M6.6 2.5l3 .3 1.4 5-2.3 1.9a14 14 0 0 0 5.6 5.6l1.9-2.3 5 1.4.3 3c0 2-1.5 3.6-3.5 3.6C10 21 3 14 3 6c0-2 1.6-3.5 3.6-3.5z',
} as const;

export function Icon({ name, size = 22, color = C.ink, w = 3 }: { name: keyof typeof lines | keyof typeof solids; size?: number; color?: string; w?: number }) {
  if (name in solids) {
    return <Svg width={size} height={size} viewBox="0 0 24 24"><Path d={solids[name as keyof typeof solids]} fill={color} /></Svg>;
  }
  const p = { stroke: color, strokeWidth: w, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' } as const;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {lines[name as keyof typeof lines].map((d) => <Path key={d} d={d} {...p} />)}
      {name === 'search' && <Circle cx={10.5} cy={10.5} r={6.5} {...p} />}
      {name === 'target' && <Circle cx={12} cy={12} r={6} {...p} />}
      {name === 'filter' && <Circle cx={16} cy={7} r={2.6} {...p} />}
      {name === 'filter' && <Circle cx={8} cy={17} r={2.6} {...p} />}
    </Svg>
  );
}
