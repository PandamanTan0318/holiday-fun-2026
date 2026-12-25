import { THINGS, type ThingId } from './things';

/** The space inside, a row at a time: `o` can be seen from outside, `.` can't, `#` is car. */
export type Boot = readonly string[];
export type Square = readonly [x: number, y: number];
export interface Packed {
  readonly id: ThingId;
  /** The top left corner of its shape, however it's turned. */
  readonly x: number;
  readonly y: number;
  /** Quarter turns, clockwise. */
  readonly turn: number;
}
export type Rule = 'up' | 'bare' | 'floor' | 'at' | 'away' | 'apart' | 'beside';
export interface Grumble {
  readonly id: ThingId;
  readonly rule: Rule;
  /** What it's grumbling about. */
  readonly other?: ThingId;
}

const turned = new Map<string, readonly Square[]>();
/** The squares something takes up, from its own corner. */
export function squares(id: ThingId, turn: number): readonly Square[] {
  const key = `${id}${turn}`;
  const known = turned.get(key);
  if (known) return known;
  let rows = [...THINGS[id].shape];
  for (let i = 0; i < turn; i++) rows = [...rows[0]!].map((_, x) => rows.map((row) => row[x]!).reverse().join(''));
  const all = rows.flatMap((row, y) => [...row].flatMap((each, x): Square[] => (each === '#' ? [[x, y]] : [])));
  turned.set(key, all);
  return all;
}
export const size = (id: ThingId, turn: number): Square => {
  const { shape } = THINGS[id];
  return turn % 2 ? [shape.length, shape[0]!.length] : [shape[0]!.length, shape.length];
};
export const covers = ({ id, x, y, turn }: Packed): Square[] => squares(id, turn).map(([dx, dy]) => [x + dx, y + dy]);
/** The turns that make a difference. */
export function turns(id: ThingId): number[] {
  if (THINGS[id].up) return [0];
  const seen = new Set<string>();
  return [0, 1, 2, 3].filter((turn) => {
    const key = squares(id, turn).join(' ');
    return !seen.has(key) && seen.add(key);
  });
}

export const inside = (boot: Boot, x: number, y: number): boolean => (boot[y]?.[x] ?? '#') !== '#';
const key = (x: number, y: number) => y * 32 + x;
/** Whose each square is. */
function owners(packed: readonly Packed[]): Map<number, ThingId> {
  return new Map(packed.flatMap((each) => covers(each).map(([x, y]) => [key(x, y), each.id] as const)));
}
export function fits(boot: Boot, packed: readonly Packed[], thing: Packed): boolean {
  const taken = owners(packed.filter(({ id }) => id !== thing.id));
  return covers(thing).every(([x, y]) => inside(boot, x, y) && !taken.has(key(x, y)));
}
/** Lets everything that isn't resting on something drop until it is. */
export function settle(boot: Boot, packed: readonly Packed[]): Packed[] {
  let now = [...packed];
  for (;;) {
    const owner = owners(now);
    const held = new Set<ThingId>();
    for (let before = -1; before !== held.size; ) {
      before = held.size;
      for (const each of now) {
        if (held.has(each.id)) continue;
        const rests = covers(each).some(([x, y]) => {
          const under = owner.get(key(x, y + 1));
          return !inside(boot, x, y + 1) || (under !== undefined && under !== each.id && held.has(under));
        });
        if (rests) held.add(each.id);
      }
    }
    if (held.size === now.length) return now;
    now = now.map((each) => (held.has(each.id) ? each : { ...each, y: each.y + 1 }));
  }
}

/** Everything that isn't happy, and why. */
export function grumbles(boot: Boot, packed: readonly Packed[]): Grumble[] {
  const owner = owners(packed);
  return packed.flatMap((each): Grumble[] => {
    const { id } = each;
    const thing = THINGS[id];
    const mine = covers(each);
    const next = (dx: number, dy: number) =>
      mine.flatMap(([x, y]) => {
        const other = owner.get(key(x + dx, y + dy));
        return other === undefined || other === id ? [] : [other];
      });
    const round = [...new Set([...next(0, -1), ...next(1, 0), ...next(0, 1), ...next(-1, 0)])];
    const out: Grumble[] = [];
    if (thing.up && each.turn) out.push({ id, rule: 'up' });
    const above = thing.bare && next(0, -1)[0];
    if (above) out.push({ id, rule: 'bare', other: above });
    if (thing.floor && next(0, 1).length) out.push({ id, rule: 'floor', other: next(0, 1)[0]! });
    const seen = mine.some(([x, y]) => boot[y]?.[x] === 'o');
    if (thing.window && (thing.window === 'at') !== seen) out.push({ id, rule: thing.window });
    const enemy = round.find((other) => THINGS[other].kinds?.some((kind) => thing.apart?.includes(kind)));
    if (enemy) out.push({ id, rule: 'apart', other: enemy });
    if (thing.beside && !round.includes(thing.beside)) out.push({ id, rule: 'beside', other: thing.beside });
    return out;
  });
}

/**
 * Ways to pack all of `ids` with nobody grumbling. Fills the boot a square at a time from the bottom, so whatever's under a
 * square is settled before the square is.
 */
export function* packings(boot: Boot, ids: readonly ThingId[], limit = Infinity, shuffle = <T>(list: T[]): T[] => list): Generator<Packed[]> {
  const order: Square[] = [];
  for (let y = boot.length - 1; y >= 0; y--) for (let x = 0; x < boot[y]!.length; x++) if (inside(boot, x, y)) order.push([x, y]);
  const area = (id: ThingId) => squares(id, 0).length;
  let tries = 0;
  const packed: Packed[] = [];
  const taken = new Map<number, ThingId>();
  const gone = new Set<number>();
  // Each turn, moved so that its first square to be filled is at 0, 0.
  const ways = new Map(ids.map((id) => [id, turns(id).map((turn) => {
    const all = squares(id, turn);
    const low = Math.max(...all.map(([, y]) => y));
    const left = Math.min(...all.filter(([, y]) => y === low).map(([x]) => x));
    return { turn, low, left };
  })]));
  function* go(at: number, left: readonly ThingId[], spare: number): Generator<Packed[]> {
    if (tries++ > limit) return;
    if (!left.length) {
      if (settle(boot, packed).every((each, i) => each.y === packed[i]!.y) && !grumbles(boot, packed).length) yield [...packed];
      return;
    }
    while (at < order.length && taken.has(key(...order[at]!))) at++;
    if (at >= order.length) return;
    const [x, y] = order[at]!;
    for (const id of shuffle([...left])) {
      for (const way of shuffle([...ways.get(id)!])) {
        const thing: Packed = { id, turn: way.turn, x: x - way.left, y: y - way.low };
        const mine = covers(thing);
        if (!mine.every(([cx, cy]) => inside(boot, cx, cy) && !taken.has(key(cx, cy)) && !gone.has(key(cx, cy)))) continue;
        const { floor, window } = THINGS[id];
        const below = mine.map(([cx, cy]) => taken.get(key(cx, cy + 1)));
        if (below.some((under) => under && (floor || THINGS[under].bare))) continue;
        if (window && (window === 'at') !== mine.some(([cx, cy]) => boot[cy]![cx] === 'o')) continue;
        for (const [cx, cy] of mine) taken.set(key(cx, cy), id);
        packed.push(thing);
        yield* go(at + 1, left.filter((other) => other !== id), spare);
        packed.pop();
        for (const [cx, cy] of mine) taken.delete(key(cx, cy));
      }
    }
    if (spare) {
      gone.add(key(x, y));
      yield* go(at + 1, left, spare - 1);
      gone.delete(key(x, y));
    }
  }
  const spare = order.length - ids.reduce((sum, id) => sum + area(id), 0);
  if (spare >= 0) yield* go(0, ids, spare);
}
