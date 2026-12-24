/** What a cell can hold. The numbers are only used while the page is open: boxes are saved as letters. */
export const M = {
  air: 0, felt: 1, snow: 2, water: 3, ice: 4, cocoa: 5, marshmallow: 6, toasted: 7, gingerbread: 8, crumbs: 9,
  log: 10, coal: 11, fire: 12, smoke: 13, steam: 14, kernel: 15, popcorn: 16, seed: 17, needles: 18, lights: 19, star: 20, trunk: 21,
} as const;
export type Matter = (typeof M)[keyof typeof M];

/** Gas gives way to everything, powder and liquid fall, and fixed things stay where they are glued. */
export type Kind = 'gas' | 'powder' | 'liquid' | 'fixed';

interface Nature {
  readonly kind: Kind;
  /** Stands for it in a saved box. */
  readonly letter: string;
  /** Shades to pick from, as 0xRRGGBB. */
  readonly inks: readonly number[];
  /** Ticks that it burns for. Coal never stops. */
  readonly burns?: number;
  /** Chance, each tick, that something alight beside it sets it alight. */
  readonly catches?: number;
}

/** In the order of `M`. */
export const NATURE: readonly Nature[] = [
  { kind: 'gas', letter: '.', inks: [0] },
  { kind: 'fixed', letter: 'f', inks: [0x3f7a5a, 0x3a7354, 0x448261, 0x36694d] },
  { kind: 'powder', letter: 's', inks: [0xffffff, 0xf4f8fd, 0xe9f1fa, 0xfafcff] },
  { kind: 'liquid', letter: 'w', inks: [0x4d9fd0, 0x4798ca, 0x55a8d8] },
  { kind: 'fixed', letter: 'i', inks: [0xb9e4f2, 0xc8ecf7, 0xaadcee, 0xd8f4fb] },
  { kind: 'liquid', letter: 'c', inks: [0x6b3b26, 0x633522, 0x75422b] },
  { kind: 'powder', letter: 'm', inks: [0xfff3ee, 0xffe3e4, 0xffd3da] },
  { kind: 'powder', letter: 't', inks: [0xdb9a4e, 0xc9843a, 0xe8b06a], burns: 90, catches: 0.05 },
  { kind: 'fixed', letter: 'g', inks: [0xb8713a, 0xb06a35, 0xc07a42], burns: 260, catches: 0.012 },
  { kind: 'powder', letter: 'b', inks: [0x9a5c30, 0xa86a3a, 0x8b5029], burns: 60, catches: 0.03 },
  { kind: 'fixed', letter: 'l', inks: [0x7a4a30, 0x6d4029, 0x865538], burns: 700, catches: 0.02 },
  { kind: 'powder', letter: 'k', inks: [0x34323d, 0x2b2933, 0x413e4b], burns: Infinity, catches: 0.015 },
  { kind: 'gas', letter: 'F', inks: [0xffd84d, 0xff9c2e, 0xf4572a] },
  { kind: 'gas', letter: 'S', inks: [0x8d8b96, 0x9c9aa5] },
  { kind: 'gas', letter: 'v', inks: [0xe6f0f5, 0xd8e8f0] },
  { kind: 'powder', letter: 'o', inks: [0xf0b429, 0xe2a11c, 0xf7c548] },
  { kind: 'powder', letter: 'p', inks: [0xfff8dc, 0xfff1bd, 0xffe99a], burns: 25, catches: 0.1 },
  { kind: 'powder', letter: 'e', inks: [0x8a5a2c, 0x9b6833] },
  { kind: 'fixed', letter: 'n', inks: [0x1f6b4a, 0x237552, 0x1a5d40, 0x2b8159], burns: 24, catches: 0.09 },
  { kind: 'fixed', letter: 'x', inks: [0xff5a4d, 0xffc93c, 0x4fc3f7, 0x7bdc6a, 0xff8ad1] },
  { kind: 'fixed', letter: 'y', inks: [0xffd23f, 0xffdd66, 0xffc61a] },
  { kind: 'fixed', letter: 'u', inks: [0x7a4a30, 0x6d4029, 0x865538], burns: 420, catches: 0.03 },
];

// Looked up for every cell on every tick, so kept to hand.
const KINDS = NATURE.map(({ kind }) => kind);
const BURNS = NATURE.map(({ burns = 0 }) => burns);
export const kindOf = (matter: number): Kind => KINDS[matter]!;
export const burnsFor = (matter: number): number => BURNS[matter]!;

/** What somebody can pour or put in the box. */
export type ToolId =
  | 'snow' | 'water' | 'ice' | 'cocoa' | 'marshmallow' | 'gingerbread' | 'log' | 'coal' | 'match' | 'kernel'
  | 'seed' | 'lights' | 'star' | 'rocket' | 'felt' | 'folk' | 'penguin' | 'reindeer' | 'scissors';

export interface Tool {
  readonly id: ToolId;
  readonly name: string;
  /** Poured by the handful, drawn as a thin line, or put down one at a time. */
  readonly way: 'pour' | 'thread' | 'place';
  readonly matter?: Matter;
}

export const TOOLS: readonly Tool[] = [
  { id: 'snow', name: 'Snow', way: 'pour', matter: M.snow },
  { id: 'water', name: 'Water', way: 'pour', matter: M.water },
  { id: 'ice', name: 'Ice', way: 'pour', matter: M.ice },
  { id: 'cocoa', name: 'Cocoa', way: 'pour', matter: M.cocoa },
  { id: 'marshmallow', name: 'Mallows', way: 'pour', matter: M.marshmallow },
  { id: 'gingerbread', name: 'Ginger\u00adbread', way: 'pour', matter: M.gingerbread },
  { id: 'log', name: 'Wood', way: 'pour', matter: M.log },
  { id: 'coal', name: 'Coal', way: 'pour', matter: M.coal },
  { id: 'match', name: 'Match', way: 'pour', matter: M.fire },
  { id: 'kernel', name: 'Corn', way: 'pour', matter: M.kernel },
  { id: 'lights', name: 'Lights', way: 'thread', matter: M.lights },
  { id: 'star', name: 'Star', way: 'place' },
  { id: 'rocket', name: 'Rocket', way: 'place' },
  { id: 'seed', name: 'Pine seed', way: 'place' },
  { id: 'felt', name: 'Felt', way: 'pour', matter: M.felt },
  { id: 'folk', name: 'Folk', way: 'place' },
  { id: 'penguin', name: 'Penguin', way: 'place' },
  { id: 'reindeer', name: 'Reindeer', way: 'place' },
  { id: 'scissors', name: 'Take out', way: 'pour', matter: M.air },
];
