// One place for every colour and font in the app.
export const APP_NAME = 'ekdin'; // placeholder name: change it here

export const C = {
  pink: '#d40f66',
  pinkDark: '#a5084d',
  pinkText: '#b30b55',
  softPink: '#ff9cc4',
  palePink: '#f4e6ee',
  mapPink: '#ffd9e8',
  yellow: '#ffd02b',
  yellowSoft: '#ffdf6b',
  blue: '#2447d8',
  blueDark: '#1a34a8',
  ink: '#21061a',
  muted: '#6b4a62',
  plum: '#2c0a24',
  chip: '#4b2540',
  plumHint: '#c9a9bf',
  dash: '#d9bccd',
  maroon: '#7a0b41',
  maroonDark: '#5f0631',
  white: '#ffffff',
} as const;

// Baloo 2 for headings, numbers and buttons. Mukta for everything else.
export const F = {
  heavy: 'Baloo2_800ExtraBold',
  bold: 'Baloo2_700Bold',
  body: 'Mukta_400Regular',
  medium: 'Mukta_500Medium',
  semi: 'Mukta_600SemiBold',
  strong: 'Mukta_700Bold',
} as const;

export const MAX_WIDTH = 430; // on a computer screen the app stays phone sized
