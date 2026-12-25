/** Pieces of the pit. Each is one letter, so a whole pit saves as text. */
export const OPEN = ' ';
export const EARTH = '.';
export const COAL = 'c';
export const STONE = 's';
export const PUDDING = 'p';
export const GAS = 'g';
export const CRACKER = 'x';
export const LIGHTS = 'l';
export const WASSAIL = 'w';
export const ICE = 'i';
export const COINS = 'm';
export const FIND = 'f';
export const PIECES = [OPEN, EARTH, COAL, STONE, PUDDING, GAS, CRACKER, LIGHTS, WASSAIL, ICE, COINS, FIND] as const;
export type Piece = (typeof PIECES)[number];

export type Pattern = 'waves' | 'zigzags' | 'circles' | 'crosses' | 'leaves' | 'lines' | 'diamonds' | 'tiles' | 'shards' | 'ferns';

/** How many in a hundred of each thing there are. */
export type Mix = Partial<Record<'coal' | 'stone' | 'pudding' | 'gas' | 'cracker' | 'lights' | 'wassail' | 'ice' | 'coins', number>>;

export interface Stratum {
  readonly id: string;
  readonly name: string;
  /** For the sign at the top of the gallery. */
  readonly when: string;
  readonly says: string;
  readonly rows: number;
  /** How hard it is to dig: about what the drill that suits it manages. */
  readonly hard: number;
  /** Which coal’s here: an index into COALS. */
  readonly coal: number;
  readonly mix: Mix;
  readonly ink: string;
  readonly pattern: Pattern;
}

export interface Coal {
  readonly name: string;
  readonly worth: number;
}
export const COALS: readonly Coal[] = [
  { name: 'nutty slack', worth: 2 },
  { name: 'house coal', worth: 5 },
  { name: 'steam coal', worth: 11 },
  { name: 'anthracite', worth: 22 },
  { name: 'jet', worth: 42 },
];

export const STRATA: readonly Stratum[] = [
  { id: 'last-year', name: 'Last Year', when: 'The top of the ground', says: 'Mostly wrapping paper.', rows: 11, hard: 1, coal: 0, ink: '#23706a', pattern: 'waves', mix: { coal: 15, stone: 2, coins: 1, wassail: 0.6 } },
  { id: 'batteries', name: 'Batteries Not Included', when: '1990s', says: 'Look out for tangled lights. Dig one and it lights the place up.', rows: 12, hard: 1.35, coal: 0, ink: '#5d4694', pattern: 'zigzags', mix: { coal: 15, stone: 3, lights: 2, pudding: 1.5, coins: 1, wassail: 0.8 } },
  { id: 'brown', name: 'Brown and Orange', when: '1970s', says: 'Sprout gas. If Dilys puffs up, there’s some very near. It bubbles.', rows: 12, hard: 1.8, coal: 1, ink: '#bb5a24', pattern: 'circles', mix: { coal: 14, stone: 3, gas: 5, pudding: 2, lights: 0.8, coins: 1, wassail: 0.9 } },
  { id: 'make-do', name: 'Make Do and Mend', when: '1940s', says: 'There’s a blackout on, so your lamp’s half covered. Some of the crackers never went off.', rows: 12, hard: 2.4, coal: 1, ink: '#5f6c3f', pattern: 'crosses', mix: { coal: 15, stone: 6, cracker: 4, gas: 1.5, pudding: 2, coins: 1, wassail: 0.9 } },
  { id: 'pudding', name: 'The Pudding Seam', when: '1840s', says: 'They’re heavy, they’re round, and there’s nothing holding them up but what you’re digging.', rows: 13, hard: 3, coal: 2, ink: '#8d2b3a', pattern: 'leaves', mix: { coal: 15, stone: 3, pudding: 11, gas: 1.5, cracker: 0.8, lights: 0.8, coins: 1.2, wassail: 1 } },
  { id: 'banned', name: 'Nothing', when: '1650s', says: 'Christmas was banned. Somebody’s still making sure.', rows: 7, hard: 3.6, coal: 2, ink: '#77766f', pattern: 'lines', mix: { coal: 5, stone: 3 } },
  { id: 'misrule', name: 'Misrule', when: '1400s', says: 'Hot wassail comes out of the walls. So do the boars.', rows: 13, hard: 4, coal: 3, ink: '#a87a1d', pattern: 'diamonds', mix: { coal: 14, stone: 3, pudding: 3, gas: 2, wassail: 3, lights: 0.8, coins: 1.5 } },
  { id: 'saturnalia', name: 'Saturnalia', when: 'AD 80', says: 'Good solid walls. Go round to the door, or take a cracker to them.', rows: 13, hard: 4.8, coal: 3, ink: '#a8432f', pattern: 'tiles', mix: { coal: 15, stone: 5, cracker: 1.5, gas: 2, pudding: 2, wassail: 1.2, coins: 2 } },
  { id: 'white', name: 'A White One', when: 'The Ice Age', says: 'Hit the ice and it cracks all the way along.', rows: 13, hard: 5.6, coal: 4, ink: '#3f80a6', pattern: 'shards', mix: { coal: 11, stone: 4, ice: 34, pudding: 3, gas: 1.5, lights: 0.8, wassail: 1.2 } },
  { id: 'first', name: 'Before There Was a Christmas', when: '300 million years ago', says: 'It’s warm. And there’s a light on.', rows: 18, hard: 6.4, coal: 4, ink: '#24573d', pattern: 'ferns', mix: { coal: 20, stone: 4, gas: 3, cracker: 1, wassail: 1.2, pudding: 1.5, lights: 1.2 } },
];

/** The first row of each stratum. Row 0 is the top of the shaft. */
export const TOPS: readonly number[] = STRATA.map((_, i) => 1 + STRATA.slice(0, i).reduce((sum, { rows }) => sum + rows, 0));
export const DEEP = 1 + STRATA.reduce((sum, { rows }) => sum + rows, 0);
export function stratumAt(row: number): number {
  let at = 0;
  while (at < STRATA.length - 1 && row >= TOPS[at + 1]!) at += 1;
  return at;
}
