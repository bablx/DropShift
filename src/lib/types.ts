export type Look = {
  bg: string; halo: string; skin: string; skin2: string; hair: string; shirt: string; shade: string; apron: string; pocket: string;
  style: 'short' | 'long' | 'longBack';
  hat?: 'cap' | 'chef'; hatColor?: string; hatColor2?: string; beard?: boolean;
};

export type Person = {
  id: number | string; name: string; age: number; gender?: 'Man' | 'Woman'; km: number; skills: string[]; shifts: number;
  line: string; tags: string[]; trade: string; reply: 'yes' | 'no' | 'silent'; look: Look;
};

export type Gig = {
  id: string; tag: string; skill: string; job: string; shop: string; address: string; pay: number; hours: number;
  walk: number; km: number; start: string; x: number; y: number; bg: string; fg: string;
  home?: boolean; // someone's home, not a business
  at?: { latitude: number; longitude: number }; // real jobs have a real place
};

export type Filters = {
  skill: string; // 'All skills' or a skill name
  km: number;
  age: 'Any age' | '18 to 25' | '26 to 40' | 'Over 40';
  gender: 'Anyone' | 'Woman' | 'Man'; // sample mode only, needs legal advice before launch
};

export type StartTime = 'Right now' | 'Tonight' | 'Tomorrow';
