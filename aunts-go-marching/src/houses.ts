import { AUNTS, type AuntId } from './aunts';
import { THING_IDS, type ThingId } from './things';

/** Tiles across and down. On a tall screen the plan is turned on its side. */
export const ACROSS = 14;
export const DOWN = 9;

export type Spot = readonly [x: number, y: number];
export type Stuff = 'tree' | 'table' | 'plant' | 'piano' | 'bed' | 'bath' | 'sink' | 'snowman' | 'pond' | 'boxes' | 'telly' | 'clock' | 'cake';

export interface House {
  readonly id: string;
  readonly name: string;
  readonly note: string;
  /** Corners of each way in, ending where you are. */
  readonly ways: readonly (readonly Spot[])[];
  /** What there is no room to stand on. */
  readonly stuff: readonly (readonly [Stuff, number, number])[];
  readonly things: readonly ThingId[];
  readonly purse: number;
  /** How much more fuss the aunts want here. */
  readonly tough: number;
  /** How much that grows by with every wave. */
  readonly climb: number;
  readonly carpet: string;
  /** Who comes, wave by wave. The reunion makes up its own. */
  readonly waves: readonly string[];
}

const upTo = (count: number): readonly ThingId[] => THING_IDS.slice(0, count);

export const HOUSES: readonly House[] = [
  {
    id: 'hall', name: 'Our hall', note: 'They come in at the front door. I’ll be behind the coats.',
    ways: [[[-1, 2], [4, 2], [4, 6], [9, 6], [9, 2], [12, 2]]],
    stuff: [['clock', 6, 0], ['plant', 0, 4], ['boxes', 1, 7], ['plant', 12, 7], ['table', 11, 4]],
    things: upTo(2), purse: 150, tough: 1, climb: 1.1, carpet: '#ff9d8a',
    waves: ['mabel 4 2.2', 'mabel 7 1.6', 'dot 6 1.2; mabel 3 2 @6', 'mabel 8 1.1; dot 4 .8 @7', 'dot 12 .6', 'mabel 10 .9; gertrude 1 @5'],
  },
  {
    id: 'lounge', name: 'The front room', note: 'There’s trifle. We’re not meant to touch the trifle.',
    ways: [[[-1, 7], [2, 7], [2, 1], [6, 1], [6, 7], [10, 7], [10, 3], [12, 3]]],
    stuff: [['tree', 0, 1], ['telly', 4, 8], ['piano', 8, 0], ['table', 4, 4], ['plant', 12, 8]],
    things: upTo(3), purse: 180, tough: 1, climb: 1.08, carpet: '#ffc46b',
    waves: ['mabel 6 1.6', 'prudence 5 2', 'dot 8 .7; mabel 5 1.2 @4', 'prudence 5 1.4; mabel 6 1 @3', 'mabel 16 .5', 'gertrude 2 5; dot 8 .6 @4', 'prudence 8 1; mabel 10 .7 @3', 'gertrude 3 4; prudence 5 1.2 @2; dot 10 .5 @12'],
  },
  {
    id: 'church', name: 'The church hall', note: 'A bring and buy sale. They’ve brought each other.',
    ways: [[[-1, 1], [11, 1], [11, 4], [2, 4], [2, 7], [12, 7]]],
    stuff: [['cake', 5, 5], ['table', 8, 6], ['boxes', 0, 3], ['piano', 13, 0], ['boxes', 13, 5], ['cake', 5, 2]],
    things: upTo(4), purse: 190, tough: 1.1, climb: 1.09, carpet: '#a8d98a',
    waves: ['mabel 8 1.1', 'edna 6 1.6', 'edna 5 1.4; dot 8 .7 @4', 'prudence 5 1.2; edna 5 1.2 @1', 'gertrude 2 4; mabel 10 .7 @2', 'dot 18 .4', 'edna 8 .9; prudence 8 .9 @3', 'gertrude 3 3; edna 6 1 @6', 'mabel 20 .4; gertrude 2 3 @6; dot 10 .5 @10'],
  },
  {
    id: 'stairs', name: 'Up the stairs', note: 'If they get as far as the airing cupboard, I’m done for.',
    ways: [[[3, -1], [3, 3], [1, 3], [1, 7], [7, 7], [7, 2], [11, 2], [11, 6], [12, 6]]],
    stuff: [['clock', 0, 1], ['bed', 5, 4], ['bath', 9, 5], ['plant', 9, 8], ['sink', 13, 3], ['boxes', 4, 0]],
    things: upTo(5), purse: 210, tough: 1.15, climb: 1.09, carpet: '#9fc6ff',
    waves: ['mabel 8 1; dot 5 .6 @5', 'winifred 6 1.4', 'edna 6 1.1; winifred 4 1.2 @3', 'gertrude 3 3.5', 'winifred 8 .8; prudence 5 1 @2', 'dot 22 .33', 'gertrude 3 3; edna 8 .8 @2', 'mabel 14 .5; winifred 8 .8 @5', 'gertrude 5 2.6; winifred 8 .8 @6'],
  },
  {
    id: 'kitchen', name: 'The kitchen', note: 'There’s a back door. Nobody told me they knew about the back door.',
    ways: [[[-1, 1], [5, 1], [5, 4], [12, 4]], [[-1, 7], [8, 7], [8, 4], [12, 4]]],
    stuff: [['sink', 3, 4], ['table', 10, 1], ['cake', 11, 7], ['sink', 1, 4], ['plant', 13, 8]],
    things: upTo(6), purse: 260, tough: 1.1, climb: 1.09, carpet: '#ffe066',
    waves: ['mabel 10 .9', 'jean 5 1.8', 'prudence 6 1 /0; edna 6 1 /1', 'jean 6 1.3; dot 10 .5 @4', 'winifred 10 .8', 'gertrude 4 2.6; jean 4 1.4 @3', 'mabel 24 .35', 'jean 10 .9; edna 8 .8 @4', 'dot 26 .28; winifred 8 .7 @5', 'gertrude 6 2; jean 8 1 @4'],
  },
  {
    id: 'garden', name: 'The garden', note: 'It goes round and crosses over, because that’s where Dad cleared the snow.',
    ways: [[[-1, 4], [9, 4], [9, 1], [5, 1], [5, 7], [12, 7]]],
    stuff: [['snowman', 7, 2], ['pond', 11, 3], ['tree', 1, 1], ['tree', 2, 7], ['tree', 13, 1], ['boxes', 8, 8]],
    things: THING_IDS, purse: 280, tough: 1.2, climb: 1.1, carpet: '#c9b8ff',
    waves: ['mabel 12 .8', 'bunty 5 1.8', 'bunty 5 1.4; edna 6 1 @3', 'jean 8 1; dot 10 .5 @3', 'bunty 8 1; winifred 6 1 @4', 'gertrude 5 2.4', 'prudence 10 .7; bunty 6 1.1 @3', 'mabel 26 .32; jean 5 1 @4', 'gertrude 5 2; bunty 6 1 @4', 'winifred 14 .55; gertrude 4 2.2 @3'],
  },
  {
    id: 'hotel', name: 'The Grand Hotel', note: 'Cousin Denise is getting married, and I’m in the middle of the dance floor.',
    ways: [[[-1, 1], [10, 1], [10, 4], [7, 4]], [[14, 7], [3, 7], [3, 4], [7, 4]]],
    stuff: [['cake', 5, 2], ['piano', 12, 2], ['table', 0, 4], ['plant', 1, 8], ['table', 13, 5], ['cake', 8, 6]],
    things: THING_IDS, purse: 520, tough: 0.8, climb: 1.12, carpet: '#ff9ed0',
    waves: ['mabel 12 1.1', 'marjorie 2 4; mabel 8 1.1', 'edna 6 1.2; prudence 6 1.2', 'marjorie 3 2.5; jean 6 1.2 @1', 'gertrude 5 2.2; marjorie 2 3 @2', 'dot 30 .25; bunty 6 1 @3', 'winifred 14 .5; marjorie 3 2 @2', 'jean 12 .7; edna 8 .7 @3', 'gertrude 8 1.8; marjorie 4 2 @1', 'bunty 12 .7; jean 8 .8 @3', 'gertrude 8 1.5; winifred 12 .6 @5; marjorie 4 2 @3'],
  },
  {
    id: 'nanas', name: 'Nana’s house', note: 'All of them. Even the one from the photograph on the landing.',
    ways: [[[-1, 8], [12, 8], [12, 1], [2, 1], [2, 6], [9, 6], [9, 3], [5, 3]]],
    stuff: [['clock', 0, 0], ['telly', 7, 4], ['piano', 0, 6], ['plant', 13, 0], ['tree', 13, 7]],
    things: THING_IDS, purse: 340, tough: 1.5, climb: 1.12, carpet: '#ffb38a',
    waves: ['mabel 14 .6; dot 8 .4 @4', 'carol 3 2.4; mabel 12 .6', 'edna 10 .7; carol 3 2 @1', 'jean 10 .8; marjorie 3 2 @1', 'gertrude 6 1.8; carol 3 2 @1', 'winifred 16 .45; bunty 6 1 @3', 'dot 36 .22; marjorie 3 2 @1', 'jean 12 .6; carol 5 1.4 @1', 'gertrude 10 1.4; marjorie 4 2 @2', 'mabel 30 .25; bunty 10 .7 @3; carol 4 1.6 @2', 'hortensia 1; jean 8 1 @8; carol 4 2 @5', 'nana 1'],
  },
];

/** After Nana's, for as long as you can stand it. */
export const REUNION: House = {
  id: 'reunion', name: 'The reunion', note: 'There’s no end to this family. How long can I last?',
  ways: [[[-1, 2], [3, 2], [3, 6], [7, 6], [7, 2], [10, 2], [10, 5], [12, 5]], [[-1, 6], [3, 6], [7, 6], [7, 2], [10, 2], [10, 5], [12, 5]]],
  stuff: [['cake', 5, 4], ['table', 0, 4], ['piano', 12, 0], ['tree', 5, 1], ['plant', 13, 8]],
  things: THING_IDS, purse: 340, tough: 1.0, climb: 1.075, carpet: '#8fe0d0', waves: [],
};
export const ALL_HOUSES: readonly House[] = [...HOUSES, REUNION];
export const houseOf = (id: unknown): House | undefined => ALL_HOUSES.find((house) => house.id === id);

export interface Group {
  readonly kind: AuntId;
  readonly count: number;
  /** Seconds between them. */
  readonly gap: number;
  /** Seconds before the first. */
  readonly wait: number;
  /** Which way they come, or turn about. */
  readonly way?: number;
}

/** "mabel 6 1.2 @4 /1" is six Mabels, 1.2 seconds apart, after 4 seconds, the second way. */
export function parseWave(text: string): Group[] {
  return text.split(';').map((part) => {
    const found = /^(\w+) (\d+)(?: (\d*\.?\d+))?(?: @(\d+))?(?: \/(\d))?$/.exec(part.trim());
    if (!found || !Object.hasOwn(AUNTS, found[1]!)) throw new Error(`No such wave: ${part}`);
    const group = { kind: found[1] as AuntId, count: Number(found[2]), gap: Number(found[3] ?? 1), wait: Number(found[4] ?? 0) };
    return found[5] ? { ...group, way: Number(found[5]) } : group;
  });
}

const CROWD: readonly (readonly [AuntId, number, number])[] = [
  ['mabel', 1, 1], ['dot', 2, 0.7], ['prudence', 3, 1.6], ['edna', 4, 1.6], ['winifred', 6, 2.4], ['jean', 7, 2.4], ['gertrude', 5, 7], ['bunty', 9, 2.8], ['marjorie', 11, 3.4], ['carol', 13, 3.4],
];

/** Wave `number` of the reunion, counted from 1. Always the same, so scores can be compared. */
export function reunionWave(number: number): Group[] {
  let dice = (number * 7919 + 101) % 2147483647;
  const roll = (): number => (dice = (dice * 48271) % 2147483647) / 2147483647;
  roll();
  const open = CROWD.filter(([, from]) => from <= number);
  const groups: Group[] = [];
  let budget = 6 + number * 2.2;
  if (number % 10 === 0) {
    groups.push({ kind: 'hortensia', count: Math.min(6, number / 10), gap: 6, wait: 2 });
    budget *= 0.6;
  }
  const parts = Math.min(3, 1 + Math.floor(number / 4));
  for (let i = 0; i < parts; i++) {
    const [kind, , worth] = open[Math.floor(roll() * open.length)]!;
    const count = Math.min(40, Math.max(1, Math.round(budget / parts / worth)));
    groups.push({ kind, count, gap: Math.max(0.25, (0.55 + worth * 0.2) * 0.985 ** number), wait: i * 3 });
  }
  return groups;
}
/** How much more fuss than usual everybody wants, in this wave. */
export const toughAt = (house: House, number: number): number => house.tough * house.climb ** (number - 1);

export const waveOf = (house: House, number: number): Group[] => (house === REUNION ? reunionWave(number) : parseWave(house.waves[number - 1]!));

/** Every tile that is walked on, as "x,y". */
export function carpetOf(house: House): Set<string> {
  const tiles = new Set<string>();
  for (const way of house.ways) {
    for (let i = 1; i < way.length; i++) {
      const [ax, ay] = way[i - 1]!;
      const [bx, by] = way[i]!;
      const long = Math.abs(bx - ax) + Math.abs(by - ay);
      for (let n = 0; n <= long; n++) tiles.add(`${ax + (Math.sign(bx - ax) * n)},${ay + (Math.sign(by - ay) * n)}`);
    }
  }
  return tiles;
}
export const lengthOf = (way: readonly Spot[]): number => way.slice(1).reduce((sum, [x, y], i) => sum + Math.abs(x - way[i]![0]) + Math.abs(y - way[i]![1]), 0);

/** Where somebody is who has gone this far, and which way she faces. */
export function along(way: readonly Spot[], gone: number): { x: number; y: number; dx: number; dy: number } {
  let left = gone;
  for (let i = 1; i < way.length; i++) {
    const [ax, ay] = way[i - 1]!;
    const [bx, by] = way[i]!;
    const long = Math.abs(bx - ax) + Math.abs(by - ay);
    const dx = Math.sign(bx - ax);
    const dy = Math.sign(by - ay);
    if (left <= long || i === way.length - 1) {
      const far = Math.min(left, long);
      return { x: ax + dx * far, y: ay + dy * far, dx, dy };
    }
    left -= long;
  }
  throw new Error('A way in with one corner');
}
