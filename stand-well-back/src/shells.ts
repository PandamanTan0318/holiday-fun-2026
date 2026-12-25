/**
 * What a firework's made of. A shell is cut in half to pack it, and there are 127 places for a star. Wherever a star
 * goes in the shell is where it goes in the sky.
 */

export type Pot = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
export const POTS: readonly { readonly name: string; readonly what: string; readonly colour: string }[] = [
  { name: 'Nothing', what: 'an empty place', colour: '#000000' },
  { name: 'Red', what: 'strontium', colour: '#ff3b30' },
  { name: 'Orange', what: 'calcium', colour: '#ff8a1f' },
  { name: 'Yellow', what: 'sodium, like a street lamp', colour: '#ffd93b' },
  { name: 'Green', what: 'barium', colour: '#38e06a' },
  { name: 'Blue', what: 'copper, and the hardest to get right', colour: '#3f8cff' },
  { name: 'Violet', what: 'a bit of red and a bit of blue', colour: '#b65cff' },
  { name: 'Glitter', what: 'magnesium, and it twinkles', colour: '#f4f7ff' },
  { name: 'Willow', what: 'charcoal, and it takes its time coming down', colour: '#ffb648' },
  { name: 'Crackle', what: 'nobody will tell us', colour: '#ffe9b0' },
];

export interface Slot {
  /** From -1 to 1, `y` upwards. */
  readonly x: number;
  readonly y: number;
}
const RINGS = 6;
/** Every place, a row at a time from the top. */
export const SLOTS: readonly Slot[] = Array.from({ length: RINGS * 2 + 1 }, (_, i) => RINGS - i).flatMap((row) =>
  Array.from({ length: RINGS * 2 + 1 - Math.abs(row) }, (_, i) => ({ x: (i - (RINGS * 2 - Math.abs(row)) / 2) / RINGS, y: (row * Math.sqrt(0.75)) / RINGS })),
);

export const SIZES = ['Small', 'Medium', 'Large'] as const;
export type Size = 0 | 1 | 2;
export interface Shell {
  readonly id: string;
  readonly name: string;
  /** Thrown flat, so it's a picture, or spun round into a ball. */
  readonly round: boolean;
  readonly size: Size;
  /** One pot for each place. */
  readonly stars: readonly Pot[];
}

export const EMPTY: readonly Pot[] = SLOTS.map(() => 0);
const pack = (put: (x: number, y: number, r: number) => Pot): Pot[] => SLOTS.map(({ x, y }) => put(x, y, Math.hypot(x, y)));

const heart = (x: number, y: number): boolean => {
  const [u, v] = [x * 1.25, y * 1.25 + 0.18];
  return (u * u + v * v - 0.72) ** 3 - 1.35 * u * u * v ** 3 <= 0;
};
const inStar = (x: number, y: number, big: number): boolean => {
  const angle = Math.atan2(x, y);
  const part = Math.abs(((((angle / (Math.PI * 2)) * 5) % 1) + 1.5) % 1 - 0.5) * 2;
  return Math.hypot(x, y) <= big * (0.44 + 0.56 * part ** 1.5);
};

export const BOX: readonly Shell[] = [
  { id: 'colonel', name: 'The Colonel', round: true, size: 1, stars: pack((_x, _y, r) => (r > 0.8 ? 1 : r < 0.36 ? 7 : 0)) },
  { id: 'geoffrey', name: 'Weeping Geoffrey', round: true, size: 2, stars: pack((_x, y, r) => (r > 0.55 && r < 0.9 && y > -0.5 ? 8 : 0)) },
  { id: 'saturn', name: 'Saturn on a Budget', round: true, size: 1, stars: pack((x, y, r) => (r < 0.42 ? 2 : Math.abs(y) < 0.08 && Math.abs(x) > 0.72 ? 5 : 0)) },
  { id: 'crackling', name: 'Auntie’s Crackling', round: true, size: 1, stars: pack((_x, _y, r) => (r > 0.6 && r < 0.95 ? 9 : 0)) },
  { id: 'heart', name: 'Have a Heart', round: false, size: 1, stars: pack((x, y) => (heart(x, y) ? 1 : 0)) },
  { id: 'cheer', name: 'Cheer Up', round: false, size: 1, stars: pack((x, y, r) => (r > 0.86 ? 3 : (Math.abs(Math.abs(x) - 0.33) < 0.1 && y > 0.1 && y < 0.5) || (r > 0.46 && r < 0.67 && y < -0.22) ? 3 : 0)) },
  { id: 'pip', name: 'Pip, Pop and Sons', round: true, size: 0, stars: pack((_x, _y, r) => (r > 0.8 ? 4 : r < 0.2 ? 3 : 0)) },
  { id: 'thistle', name: 'The Thistle', round: true, size: 1, stars: pack((x, y, r) => (y > 0.2 && r > 0.5 ? 6 : r < 0.36 ? 4 : Math.abs(x) < 0.1 && y < 0 ? 4 : 0)) },
  { id: 'points', name: 'Five Points', round: false, size: 2, stars: pack((x, y) => (inStar(x, y, 1.04) ? (inStar(x, y, 0.62) ? 7 : 5) : 0)) },
  {
    id: 'panda',
    name: 'Panda Monium',
    round: false,
    size: 2,
    // Nobody's ever made a black firework, so the panda's are blue.
    stars: pack((x, y) => {
      if (Math.hypot(Math.abs(x) - 0.6, y - 0.62) < 0.27) return 5;
      if (Math.hypot(x / 0.86, (y + 0.1) / 0.78) > 1) return 0;
      if (Math.hypot((Math.abs(x) - 0.34) / 0.2, (y - 0.02) / 0.24) < 1) return 5;
      return Math.hypot(x / 0.17, (y + 0.4) / 0.12) < 1 ? 5 : 7;
    }),
  },
];

export const OWN_MOST = 8;
/** With somebody else's as well, if you've changed their show. A link can number 26. */
export const KEPT_MOST = 16;
export const NAME_MOST = 22;
/** Cutting an emoji in half leaves something that can't go in a link. */
export const cleanName = (name: string): string => name.slice(0, NAME_MOST).replace(/\p{Surrogate}/gu, '').trim() || 'No name';

/** Stars, counted by pot. */
export function counts(shell: Shell): number[] {
  const tally = POTS.map(() => 0);
  for (const pot of shell.stars) tally[pot]!++;
  return tally;
}
/** Whatever there's most of, or 0 if it's empty. */
export function mainly(shell: Shell): Pot {
  const tally = counts(shell);
  tally[0] = 0;
  const most = Math.max(...tally);
  return most ? (tally.indexOf(most) as Pot) : 0;
}
/** Whether anybody would say it was a heart, whoever packed it. */
export function isHeart(shell: Shell): boolean {
  if (shell.round) return false;
  let [both, either] = [0, 0];
  SLOTS.forEach(({ x, y }, i) => {
    const [full, should] = [shell.stars[i] !== 0, heart(x, y)];
    if (full && should) both++;
    if (full || should) either++;
  });
  return both / either >= 0.8;
}

const LEAN = 0.36;
/** Which way everything goes: x, y and z from -1 to 1, the pot, and a number of its own from 0 to 1. */
export function flights(shell: Shell): Float32Array {
  const out: number[] = [];
  let seed = 1;
  const chance = (): number => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  SLOTS.forEach(({ x, y }, i) => {
    const pot = shell.stars[i]!;
    if (!pot) return;
    if (!shell.round) {
      out.push(x, y, 0, pot, chance());
      return;
    }
    // Each place goes half of the way round, and the one across from it does the rest.
    const copies = Math.max(1, Math.ceil(Math.abs(x) * 7));
    const start = chance() * 0.5;
    for (let n = 0; n < copies; n++) {
      const angle = ((n + start) / copies - 0.5) * Math.PI;
      const loose = 0.96 + chance() * 0.08;
      const [u, v, w] = [x * Math.cos(angle) * loose, y * loose, x * Math.sin(angle) * loose];
      // Leaning a bit, so that a ring looks like one.
      out.push(u, v * Math.cos(LEAN) - w * Math.sin(LEAN), v * Math.sin(LEAN) + w * Math.cos(LEAN), pot, chance());
    }
  });
  return new Float32Array(out);
}

/** The places that go with one, when they're packed several at a time. */
export function partners(at: number, how: 'one' | 'two' | 'six'): number[] {
  const { x, y } = SLOTS[at]!;
  const spots: [number, number][] =
    how === 'one'
      ? [[x, y]]
      : how === 'two'
        ? [[x, y], [-x, y]]
        : Array.from({ length: 6 }, (_, i) => {
            const turn = (i * Math.PI) / 3;
            return [x * Math.cos(turn) - y * Math.sin(turn), x * Math.sin(turn) + y * Math.cos(turn)];
          });
  return [...new Set(spots.map(([u, v]) => SLOTS.findIndex((slot) => Math.hypot(slot.x - u, slot.y - v) < 0.03)))].filter((i) => i >= 0);
}

/** Stars as text: runs of a pot, each a digit and then a letter for how many. */
const LETTERS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
export function starsToText(stars: readonly Pot[]): string {
  let text = '';
  for (let i = 0; i < stars.length; ) {
    let long = 1;
    while (long < LETTERS.length && stars[i + long] === stars[i]) long++;
    text += `${stars[i]}${LETTERS[long - 1]!}`;
    i += long;
  }
  return text;
}
export function textToStars(text: string): Pot[] | null {
  if (!/^(?:\d[a-zA-Z])+$/.test(text)) return null;
  const stars: Pot[] = [];
  for (let i = 0; i < text.length; i += 2) {
    const long = LETTERS.indexOf(text[i + 1]!) + 1;
    if (stars.length + long > SLOTS.length) return null;
    for (let n = 0; n < long; n++) stars.push(Number(text[i]) as Pot);
  }
  return stars.length === SLOTS.length ? stars : null;
}
