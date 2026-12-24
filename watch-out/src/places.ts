import { along, chance, coast, ground, LAKE, LAP, mix, RAILS, SIZE, surface, toRails, toRiver } from './land';
import { CLEAR } from './sights';

/** What something is, for knowing what to say when it gets hit. */
export type Stuff = 'house' | 'chimney' | 'church' | 'clock' | 'shop' | 'bridge' | 'barn' | 'lighthouse' | 'pier' | 'ground' | 'sea' | 'tree' | 'train' | 'arch';

/** A box, which may have a pointed roof with its ridge along its own z. `turn` is as in three.js. */
export interface Solid {
  readonly stuff: Stuff;
  readonly x: number;
  readonly z: number;
  readonly turn: number;
  readonly w: number;
  readonly d: number;
  readonly low: number;
  readonly high: number;
  readonly ridge: number;
}
export type Town = 'village' | 'town' | 'harbour';
export interface House {
  readonly id: string;
  readonly town: Town;
  readonly who: string;
  readonly solid: Solid;
  /** Which of the paints it is done in. */
  readonly paint: number;
  /** The mouth of the chimney. */
  readonly pot: { readonly x: number; readonly y: number; readonly z: number };
}
export interface Tree {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly tall: number;
}
export type PadId = 'market' | 'store' | 'school';
export interface Pad {
  readonly id: PadId;
  readonly name: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly turn: number;
  readonly w: number;
  readonly d: number;
}

export const solids: Solid[] = [];
export const houses: House[] = [];
const box = (stuff: Stuff, x: number, z: number, w: number, d: number, low: number, high: number, turn = 0, ridge = 0): Solid => {
  const solid = { stuff, x, z, turn, w, d, low, high, ridge };
  solids.push(solid);
  return solid;
};
/** From a thing's own directions to the world's. */
export const out = (turn: number, x: number, z: number): [number, number] => [x * Math.cos(turn) + z * Math.sin(turn), z * Math.cos(turn) - x * Math.sin(turn)];
export const into = (turn: number, x: number, z: number): [number, number] => [x * Math.cos(turn) - z * Math.sin(turn), z * Math.cos(turn) + x * Math.sin(turn)];

const PEOPLE = [
  'Priya', 'Alfie', 'the twins', 'Mo', 'Beatrix', 'Kofi', 'Grandad Pete', 'Ines', 'Tomasz', 'baby Joan', 'Winnie', 'Hamish', 'Yuki', 'Dot', 'Femi', 'Clementine', 'Raj', 'Big Sue',
  'Little Sue', 'Ottoline', 'Jaz', 'Mabel', 'the Colonel', 'Ayesha', 'Rufus', 'Nell', 'Caspar', 'Olu', 'Mrs Tibbs', 'Bronwen', 'Stan', 'Zadie', 'Ivor', 'Mei', 'Gus', 'Philippa', 'Dev', 'Agnes',
  'the lodger', 'Saoirse', 'Kit', 'Marguerite', 'Leon', 'Hattie', 'Abdul', 'Fern', 'Uncle Roy', 'Anoushka', 'Barney', 'Lars',
] as const;

function house(town: Town, x: number, z: number, turn: number, w: number, d: number, tall: number, ridge: number): void {
  const n = houses.length;
  const floor = ground(x, z);
  const solid = box('house', x, z, w, d, floor - 3, floor + tall, turn, ridge);
  const side = chance(n, 3) < 0.5 ? -1 : 1;
  const [cx, cz] = out(turn, side * w * 0.2, d * (chance(n, 4) - 0.5) * 0.5);
  const top = floor + tall + ridge + 1.9;
  box('chimney', x + cx, z + cz, 2.2, 2.2, floor + tall, top - 0.3, turn);
  houses.push({ id: `${town}-${houses.filter((one) => one.town === town).length}`, town, who: PEOPLE[n % PEOPLE.length]!, solid, paint: Math.floor(chance(n, 9) * 6), pot: { x: x + cx, y: top, z: z + cz } });
}

/** The village: two rings of cottages round a green, with a church on it. */
for (const [r, count, from] of [[56, 7, 0.45], [98, 10, 0.2]] as const)
  for (let i = 0; i < count; i++) {
    const a = from + (i / count) * Math.PI * 2;
    const off = (chance(i, r) - 0.5) * 8;
    house('village', Math.sin(a) * (r + off), Math.cos(a) * (r + off), a + (chance(r, i) - 0.5) * 0.3, 11 + chance(i, 5) * 3, 13 + chance(i, 6) * 5, 6.5 + chance(i, 7) * 2, 5.5);
  }
export const CHURCH = { x: -4, z: -14, floor: ground(-4, -14) };
box('church', CHURCH.x, CHURCH.z, 12, 24, CHURCH.floor - 2, CHURCH.floor + 9, 0, 7);
box('church', CHURCH.x, CHURCH.z + 16, 8, 8, CHURCH.floor - 2, CHURCH.floor + 20, 0, 0);
box('church', CHURCH.x, CHURCH.z + 16, 4, 4, CHURCH.floor + 20, CHURCH.floor + 31, 0, 0);

/** The town: streets of tall houses, a clock and a shop to park on. */
export const CLOCK = { x: 405, z: -140, floor: ground(405, -140), tall: 52 };
export const STORE = { x: 453, z: -140, w: 40, d: 32, floor: ground(453, -140), tall: 25 };
box('clock', CLOCK.x, CLOCK.z, 11, 11, CLOCK.floor - 2, CLOCK.floor + CLOCK.tall);
box('clock', CLOCK.x, CLOCK.z, 5, 5, CLOCK.floor + CLOCK.tall, CLOCK.floor + CLOCK.tall + 11);
box('shop', STORE.x, STORE.z, STORE.w, STORE.d, STORE.floor - 2, STORE.floor + STORE.tall);
for (let row = 0; row < 5; row++)
  for (let column = 0; column < 5; column++) {
    const x = 405 + (column - 2) * 45;
    const z = -140 + (row - 2) * 44;
    if (Math.hypot(x - 405, z + 140) > 118 || (row === 2 && (column > 1 || column === 0))) continue;
    const n = row * 5 + column;
    house('town', x + (chance(n, 21) - 0.5) * 6, z + (chance(n, 22) - 0.5) * 6, chance(n, 23) < 0.5 ? 0 : Math.PI / 2, 15 + chance(n, 24) * 4, 17 + chance(n, 25) * 5, 13 + Math.floor(chance(n, 26) * 4) * 3, 7);
  }
/** The way into town, which is just wide enough. */
export const ARCH = { x: 300, z: -140, floor: ground(300, -140), gap: 17, tall: 17 };
for (const side of [-1, 1]) box('arch', ARCH.x, ARCH.z + side * (ARCH.gap / 2 + 3), 8, 6, ARCH.floor - 3, ARCH.floor + ARCH.tall + 8);
box('arch', ARCH.x, ARCH.z, 8, ARCH.gap, ARCH.floor + ARCH.tall, ARCH.floor + ARCH.tall + 8);

/** The harbour: two rows of cottages, a market, a pier and a lighthouse. */
for (let i = 0; i < 6; i++) house('harbour', -14 + i * 24, 402 + Math.sin(i * 2.1) * 3, (chance(i, 31) - 0.5) * 0.2, 11, 12, 6 + chance(i, 32) * 3, 5);
for (let i = 0; i < 5; i++) house('harbour', -2 + i * 25, 364 + Math.cos(i * 1.7) * 4, (chance(i, 33) - 0.5) * 0.3, 11, 13, 6 + chance(i, 34) * 4, 5);
export const MARKET = { x: 158, z: 396, w: 46, d: 20, floor: ground(158, 396), tall: 9 };
box('shop', MARKET.x, MARKET.z, MARKET.w, MARKET.d, MARKET.floor - 6, MARKET.floor + MARKET.tall);
export const PIER = { x: 60, from: 424, to: 530 };
box('pier', PIER.x, (PIER.from + PIER.to) / 2, 8, PIER.to - PIER.from, 3.2, 4.6);
export const LIGHTHOUSE = { x: 165, z: 560, tall: 46 };
box('lighthouse', LIGHTHOUSE.x, LIGHTHOUSE.z, 26, 26, -10, 4);
box('lighthouse', LIGHTHOUSE.x, LIGHTHOUSE.z, 9, 9, 4, LIGHTHOUSE.tall);

/** The driving school: a field, and a barn with both doors open. */
export const SCHOOL = { x: -60, z: 228, floor: ground(-60, 228) };
export const BARN = { x: -22, z: 200, floor: ground(-22, 200), gap: 17, tall: 14, long: 26 };
for (const side of [-1, 1]) box('barn', BARN.x + side * (BARN.gap / 2 + 0.6), BARN.z, 1.2, BARN.long, BARN.floor - 2, BARN.floor + BARN.tall);
box('barn', BARN.x, BARN.z, BARN.gap + 3, BARN.long + 1, BARN.floor + BARN.tall, BARN.floor + BARN.tall + 0.8, 0, 7);

/** The road from the village to the town, over the river. */
export const BRIDGE = { x: 219, z: 80, long: 104, deck: 16, wide: 9, legs: 21 };
box('bridge', BRIDGE.x, BRIDGE.z, BRIDGE.long, BRIDGE.wide, BRIDGE.deck - 1.6, BRIDGE.deck);
for (const x of [-1, 1]) for (const z of [-1, 1]) box('bridge', BRIDGE.x + x * BRIDGE.legs, BRIDGE.z + z * 4.6, 3, 1.6, -4, BRIDGE.deck + 17);

export interface Span {
  readonly x: number;
  readonly z: number;
  readonly heading: number;
  readonly long: number;
  /** Has a leg under it. */
  readonly leg: boolean;
}
/** Every bit of railway with nothing under it. */
export const spans: Span[] = [];
{
  let since = 0;
  const step = LAP / Math.round(LAP / 5);
  for (let at = 0; at < LAP - 1; at += step) {
    const { x, z, heading } = along(at);
    if (ground(x, z) > RAILS - 3) {
      since = 3;
      continue;
    }
    const leg = ++since > 4;
    if (leg) since = 0;
    spans.push({ x, z, heading, long: step + 0.6, leg });
    box('bridge', x, z, 6, step + 0.6, RAILS - 2.4, RAILS - 0.1, -heading);
    if (leg) box('bridge', x, z, 5, 3, -6, RAILS - 2, -heading);
  }
}

export const pads: Readonly<Record<PadId, Pad>> = {
  market: { id: 'market', name: 'the fish market', x: MARKET.x, y: MARKET.floor + MARKET.tall, z: MARKET.z, turn: 0, w: MARKET.w, d: MARKET.d },
  store: { id: 'store', name: 'Bauble & Sons', x: STORE.x, y: STORE.floor + STORE.tall, z: STORE.z, turn: 0, w: STORE.w, d: STORE.d },
  school: { id: 'school', name: 'the driving school', x: SCHOOL.x, y: SCHOOL.floor, z: SCHOOL.z, turn: 0, w: 34, d: 34 },
};

export const trees: Tree[] = [];
{
  const near = (x: number, z: number, room: number): boolean => solids.some((one) => Math.hypot(one.x - x, one.z - z) < Math.max(one.w, one.d) * 0.6 + room);
  for (let n = 0; trees.length < 1150 && n < 9000; n++) {
    // Mostly the woods to the west, then wherever they like.
    const wood = n % 5 < 3;
    const x = wood ? -330 + (chance(n, 41) + chance(n, 42) - 1) * 230 : (chance(n, 43) - 0.5) * (SIZE - 330);
    const z = wood ? -60 + (chance(n, 44) + chance(n, 45) - 1) * 250 : (chance(n, 46) - 0.6) * (SIZE - 500);
    const y = ground(x, z);
    if (y < 3 || y > 105 || z > coast(x) - 18) continue;
    if (toRails(x, z) < 11 || toRiver(x, z) < 36 || Math.abs(ground(x + 6, z) - y) > 6) continue;
    if (Math.hypot(x, z) < 122 && chance(n, 47) > 0.12) continue;
    if (Math.hypot(x, z) < 34 || Math.hypot(x - SCHOOL.x, z - SCHOOL.z) < 46 || Math.hypot(x - LAKE.x, z - LAKE.z) < 64) continue;
    if (Math.abs(z - ARCH.z) < 14 && Math.abs(x - ARCH.x) < 50) continue;
    if (Math.abs(x - BARN.x) < 13 && Math.abs(z - BARN.z) < 50) continue;
    if (near(x, z, 5) || CLEAR.some(([cx, cz, room]) => Math.hypot(x - cx, z - cz) < room)) continue;
    trees.push({ x, y, z, tall: mix(8, 17, chance(n, 48)) });
  }
}

const SQUARE = 36;
const key = (x: number, z: number): number => Math.floor(x / SQUARE) * 4096 + Math.floor(z / SQUARE);
const boxes = new Map<number, Solid[]>();
const woods = new Map<number, Tree[]>();
const put = <T>(map: Map<number, T[]>, at: number, thing: T): void => void (map.get(at)?.push(thing) ?? map.set(at, [thing]));
for (const solid of solids) {
  const reach = Math.hypot(solid.w, solid.d) / 2 + 4;
  for (let i = Math.floor((solid.x - reach) / SQUARE); i <= Math.floor((solid.x + reach) / SQUARE); i++)
    for (let j = Math.floor((solid.z - reach) / SQUARE); j <= Math.floor((solid.z + reach) / SQUARE); j++) put(boxes, i * 4096 + j, solid);
}
for (const tree of trees)
  for (const dx of [-5, 5])
    for (const dz of [-5, 5]) {
      const at = key(tree.x + dx, tree.z + dz);
      if (!woods.get(at)?.includes(tree)) put(woods, at, tree);
    }
/** Only what is near enough to hit. */
export const solidsNear = (x: number, z: number): readonly Solid[] => boxes.get(key(x, z)) ?? [];
export const treesNear = (x: number, z: number): readonly Tree[] => woods.get(key(x, z)) ?? [];

/** How high a solid's roof is over a place in its own directions. */
export const roof = ({ high, ridge, w }: Solid, x: number): number => high + ridge * Math.max(0, 1 - Math.abs(x) / (w / 2));

export interface Touch {
  readonly stuff: Stuff;
  /** Which way is out, and how far. */
  readonly nx: number;
  readonly ny: number;
  readonly nz: number;
  readonly deep: number;
}
/** The solid that a ball is in, if it is in one. */
export function touching(x: number, y: number, z: number, r: number): Touch | undefined {
  for (const solid of solidsNear(x, z)) {
    const [lx, lz] = into(solid.turn, x - solid.x, z - solid.z);
    const sideways = solid.w / 2 + r - Math.abs(lx);
    const lengthways = solid.d / 2 + r - Math.abs(lz);
    if (sideways <= 0 || lengthways <= 0) continue;
    const up = roof(solid, lx) + r - y;
    const down = y - (solid.low - r);
    if (up <= 0 || down <= 0) continue;
    const { stuff } = solid;
    // A ball that is barely in the top is on the roof, even close to its edge.
    const least = Math.min(up * 0.6, sideways, lengthways, down);
    if (least === up * 0.6) return { stuff, nx: 0, ny: 1, nz: 0, deep: up };
    if (least === down) return { stuff, nx: 0, ny: -1, nz: 0, deep: down };
    const [nx, nz] = least === sideways ? out(solid.turn, Math.sign(lx) || 1, 0) : out(solid.turn, 0, Math.sign(lz) || 1);
    return { stuff, nx, ny: 0, nz, deep: least };
  }
  return undefined;
}
/** What a parcel would land on at a point, if it has landed. */
export function under(x: number, y: number, z: number): Stuff | undefined {
  for (const solid of solidsNear(x, z)) {
    const [lx, lz] = into(solid.turn, x - solid.x, z - solid.z);
    if (Math.abs(lx) < solid.w / 2 && Math.abs(lz) < solid.d / 2 && y < roof(solid, lx) && y > solid.low) return solid.stuff;
  }
  if (y > surface(x, z)) return undefined;
  return ground(x, z) < 0 ? 'sea' : 'ground';
}
