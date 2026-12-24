import type { Being } from './beings';

/** Pictures in letters, a cell to each. The middle column of the bottom row stands on the being's place. */
const FOLK = {
  stand: ['..o..', '.hhh.', '.fff.', '.ccc.', '.ccc.', '.l.l.'],
  step: ['..o..', '.hhh.', '.fff.', '.ccc.', '.ccc.', '..l..'],
  glide: ['..o..', '.hhh.', '.fff.', 'sccc.', '.cccs', '.l..l'],
  ski: ['.o...', '.hhh.', '..ff.', '.ccc.', '.cc.s', 'ppppp'],
  warm: ['..o..', '.hhh.', '.fff.', '.cccs', '.ccc.', '.l.l.'],
  drink: ['..o..', '.hhh.', '.ffrr', '.ccrr', '.ccc.', '.l.l.'],
  sing: ['..o..', '.hhh.', '.fmf.', 'wwwww', '.ccc.', '.l.l.'],
  aim: ['w.o..', 's.hhh', '.cff.', '.ccc.', '.ccc.', '.l.l.'],
  build: ['.....', '..o..', '.hhh.', '.fff.', '.cccs', '.l.lw'],
  hop: ['..o..', 'shhhs', '.fff.', '.ccc.', '.ccc.', 'l...l'],
} as const;
const PENGUIN = {
  stand: ['.kkk.', '.kwbb', 'kkwwk', 'kkwwk', '.b.b.'],
  step: ['.kkk.', '.kwbb', 'kkwwk', 'kkwwk', '..bb.'],
  slide: ['......', 'kkkkk.', 'kkkkwb', 'wwwww.'],
} as const;
const REINDEER = {
  stand: ['.....a.a.', '......aa.', '......dd.', '.....dddr', 'dddddd...', '.dddddd..', '.d.d.dd..', '.d.d.d.d.'],
  step: ['.....a.a.', '......aa.', '......dd.', '.....dddr', 'dddddd...', '.dddddd..', '..d.d.d..', '..d.d.d..'],
  fly: ['.....a.a.', '......aa.', '......dd.', '.....dddr', 'dddddd...', '.ddddddd.', 'd.d.....d', '.........'],
} as const;
const SNOWMAN = {
  whole: ['.kkk.', '.kkk.', '.www.', '.wwb.', 'rrrr.', 'wwwww', 'wwwww'],
  half: ['.....', '.....', '.kkk.', '.kkk.', '.wwb.', 'rrrrr', 'wwwww'],
} as const;
const ROCKET = ['..r..', '.rrr.', '.www.', '.rrr.', '.www.', '..s..'];

const HATS = [0xe2412f, 0x2f7fd1, 0xf2b01e, 0x2f9e68, 0x8a4fc2, 0xf07bb0];
const COATS = [0x2f7fd1, 0xe2412f, 0x3b3f73, 0xf07bb0, 0x2f9e68, 0xf2701e];
const SKINS = [0xffd9b8, 0xe6ae7c, 0xb87848, 0x7d4c2e, 0xf6c79c];
const PLAIN: Record<string, number> = {
  k: 0x22253b, w: 0xffffff, b: 0xff9a2e, p: 0xf2b01e, m: 0x7a1f2b, r: 0xe2412f, l: 0x33304a, a: 0x6b4a2c, d: 0xa9713f, s: 0x5a4a3c,
};

export interface Pose {
  readonly rows: readonly string[];
  readonly ink: (letter: string) => number;
  /** Turned the other way. */
  readonly flip: boolean;
}

export function poseOf(being: Being, tick: number): Pose {
  const pick = <T>(list: readonly T[], turn: number): T => list[Math.floor(being.look * 997 * turn) % list.length]!;
  const step = Math.floor(being.stride * 0.55) % 2 === 1;
  const beat = Math.floor(tick / 14 + being.look * 2) % 2 === 1;
  const flip = being.facing === -1;
  let rows: readonly string[];
  switch (being.species) {
    case 'folk':
      if (being.frozen) rows = FOLK.hop;
      else if (being.skiing) rows = FOLK.ski;
      else if (!being.grounded && !being.swimming) rows = FOLK.hop;
      else if (being.skating) rows = FOLK.glide;
      else if (being.mood === 'walk') rows = step ? FOLK.step : FOLK.stand;
      else if (being.mood === 'warm') rows = beat ? FOLK.warm : FOLK.stand;
      else if (being.mood === 'sing') rows = beat ? FOLK.sing : FOLK.sing.map((row) => row.replace('m', 'f'));
      else if (being.mood === 'build') rows = beat ? FOLK.build : FOLK.warm;
      else rows = FOLK[being.mood];
      break;
    case 'penguin':
      rows = being.sliding || being.swimming ? PENGUIN.slide : step ? PENGUIN.step : PENGUIN.stand;
      break;
    case 'reindeer':
      rows = being.flying > 0 ? REINDEER.fly : step ? REINDEER.step : REINDEER.stand;
      break;
    case 'snowman':
      rows = being.going > 80 ? SNOWMAN.half : SNOWMAN.whole;
      break;
    case 'rocket':
      rows = ROCKET;
  }
  const inks: Record<string, number> = { ...PLAIN };
  if (being.species === 'folk') {
    inks.h = pick(HATS, 1);
    inks.c = pick(COATS, 3);
    inks.f = pick(SKINS, 7);
    inks.s = 0x4a4660;
    inks.o = 0xffffff;
  }
  if (being.species === 'rocket') inks.r = pick(HATS, 5);
  const shade = being.frozen ? 0xa8dcef : being.sooty > 0 ? 0x2a2730 : being.snowy > 0 ? 0xffffff : null;
  const ink = (letter: string): number => (shade === null ? inks[letter]! : mix(inks[letter]!, shade, being.frozen ? 0.5 : 0.65));
  return { rows, ink, flip };
}

export function mix(a: number, b: number, part: number): number {
  const channel = (shift: number): number => Math.round(((a >> shift) & 255) * (1 - part) + ((b >> shift) & 255) * part) << shift;
  return channel(16) | channel(8) | channel(0);
}
