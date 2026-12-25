import { look, turnOver, wholes, type Look, type Pile, type Seen, type Spot } from './fold';

/** What’s printed on a cloth, a letter to a square. `.` is nothing. */
export interface Print {
  readonly front: readonly string[];
  /** As you’d see it with the cloth turned over, left to right. */
  readonly back?: readonly string[];
}
export const width = ({ front }: Print): number => front[0]!.length;
export const height = ({ front }: Print): number => front.length;
/** What’s printed on one side of a square. */
export function printed(print: Print, square: number, front: boolean): string {
  const wide = width(print);
  const x = square % wide;
  const y = Math.floor(square / wide);
  return (front ? print.front[y]?.[x] : print.back?.[y]?.[wide - 1 - x]) ?? '.';
}

export type Outline = 'triangle' | 'house' | 'cot' | 'diamond';
export type Goal = (
  /** Exactly this many whole ones, and no bits of others. */
  | { readonly show: string; readonly count: number }
  | { readonly hide: string }
  | { readonly beside: readonly [string, string] }
  | { readonly apart: readonly [string, string] }
  | { readonly size: readonly [number, number] }
  | { readonly outline: Outline }
  | { readonly reads: string }
  | { readonly like: Pile }
) & {
  readonly says: string;
  /** For the side that’s face down. */
  readonly under?: true;
};

const turned = ({ x, y }: Spot): Spot => ({ x: -y, y: x });
/** Quarter names after a quarter turn of the table, clockwise: the top becomes the right. */
function rotate(names: readonly string[]): string[] {
  return names.map((name) => {
    const [x, y, side] = name.split(',').map(Number) as [number, number, number];
    return `${-y - 1},${x},${(side + 1) & 3}`;
  });
}
/** Moved to the corner of the table and sorted, so the same shape has the same name. The tail after the side is kept. */
function settle(names: readonly string[], tails: readonly string[] = []): string {
  const spots = names.map((name) => name.split(',').map(Number) as [number, number, number]);
  const left = Math.min(...spots.map(([x]) => x));
  const top = Math.min(...spots.map(([, y]) => y));
  return spots.map(([x, y, side], i) => `${x - left},${y - top},${side}${tails[i] ?? ''}`).sort().join(' ');
}

const all = (squares: readonly (readonly [number, number])[]): string[] => squares.flatMap(([x, y]) => [0, 1, 2, 3].map((side) => `${x},${y},${side}`));
/** Is this set of quarters the shape, at any size from two squares wide up? */
const OUTLINES: Record<Outline, (size: number) => string[]> = {
  // Half a square, from corner to corner.
  triangle: (n) => Array.from({ length: n }, (_, y) => [...all(Array.from({ length: n - 1 - y }, (_, x) => [x, y] as const)), `${n - 1 - y},${y},0`, `${n - 1 - y},${y},3`]).flat(),
  // A pointed roof with walls under it, at least one square high.
  house: (n) => (n % 2 ? [] : [
    ...Array.from({ length: n / 2 }, (_, y) => [`${n / 2 - 1 - y},${y},1`, `${n / 2 - 1 - y},${y},2`, `${n / 2 + y},${y},2`, `${n / 2 + y},${y},3`, ...all(Array.from({ length: 2 * y }, (_, i) => [n / 2 - y + i, y] as const))]).flat(),
  ]),
  // A row that’s a slope, some squares, and a slope the other way, wider at the top.
  // There’s more than one, so `cots` has them.
  cot: () => [],
  diamond: (n) => (n % 2 ? [] : Array.from({ length: n }, (_, y) => {
    const row = y < n / 2 ? y : n - 1 - y;
    const upper = y < n / 2;
    return [
      `${n / 2 - 1 - row},${y},1`, `${n / 2 - 1 - row},${y},${upper ? 2 : 0}`, `${n / 2 + row},${y},3`, `${n / 2 + row},${y},${upper ? 2 : 0}`,
      ...all(Array.from({ length: 2 * row }, (_, i) => [n / 2 - row + i, y] as const)),
    ];
  }).flat()),
};
/** Wide at the top and sloping in at both ends, either along the squares or across their corners. */
function cots(): string[][] {
  const found: string[][] = [];
  for (let wide = 3; wide <= 8; wide += 1) {
    for (let deep = 1; wide - 2 * deep >= 1; deep += 1) {
      found.push(Array.from({ length: deep }, (_, y) => {
        const last = wide - 1 - y;
        return [`${y},${y},0`, `${y},${y},1`, `${last},${y},0`, `${last},${y},3`, ...all(Array.from({ length: wide - 2 - 2 * y }, (_, i) => [y + 1 + i, y] as const))];
      }).flat());
    }
  }
  // A triangle with its point cut off.
  const corner = (size: number): string[] => OUTLINES.triangle(size);
  for (let size = 2; size <= 8; size += 1) {
    for (let cut = 1; cut < size; cut += 1) {
      const gone = new Set(corner(cut));
      found.push(corner(size).filter((name) => !gone.has(name)));
    }
  }
  return found;
}
function hasOutline(view: Look, outline: Outline): boolean {
  const names = [...view.quarters.keys()];
  const shapes = new Set<string>(outline === 'cot' ? cots().map((shape) => settle(shape)) : []);
  for (let size = 1; size <= 8; size += 1) {
    const shape = OUTLINES[outline](size);
    if (!shape.length) continue;
    if (outline !== 'house') shapes.add(settle(shape));
    // The walls can be any height.
    else for (let walls = 1; walls <= 6; walls += 1) shapes.add(settle([...shape, ...all(Array.from({ length: walls * size }, (_, i) => [i % size, size / 2 + Math.floor(i / size)] as const))]));
  }
  let round = names;
  for (let turn = 0; turn < 4; turn += 1) {
    if (shapes.has(settle(round))) return true;
    round = rotate(round);
  }
  return false;
}

/** The letters that show, row by row, whichever way round the table makes them the right way up. */
export function reading(view: Look, print: Print): string | null {
  const { whole, peeking } = wholes(view);
  const isLetter = (seen: Seen): boolean => /[A-Z]/.test(printed(print, seen.square, seen.front));
  if (peeking.some(isLetter)) return null;
  const letters = whole.filter(isLetter);
  const [first] = letters;
  if (!first || letters.some(({ turn }) => turn !== first.turn)) return null;
  let spots: (Spot & { letter: string })[] = letters.map(({ x, y, square, front }) => ({ x, y, letter: printed(print, square, front) }));
  for (let turn = first.turn; turn % 4; turn += 1) spots = spots.map((spot) => ({ ...turned(spot), letter: spot.letter }));
  return spots.sort((a, b) => a.y - b.y || a.x - b.x).map(({ letter }) => letter).join('');
}

/** Printed things that look the same whichever way up they are. */
const SAME_ALL_ROUND = '*%';
/** The same picture, whichever way round it is. A plain square’s the same as any other. */
function pictures(view: Look, print: Print): string[] {
  let names = [...view.quarters.keys()];
  const seen = [...view.quarters.values()];
  return [0, 1, 2, 3].map((turn) => {
    const tails = seen.map((quarter) => {
      const what = printed(print, quarter.square, quarter.front);
      if (what === '.') return `=${quarter.front ? 'plain' : 'back'}`;
      if (SAME_ALL_ROUND.includes(what)) return `=${what}`;
      // The back’s print runs the other way, so its left is the cloth’s right.
      const side = quarter.front || quarter.side % 2 === 0 ? quarter.side : (quarter.side + 2) & 3;
      return `=${what}${side}${(quarter.turn + turn) & 3}`;
    });
    const picture = settle(names, tails);
    names = rotate(names);
    return picture;
  });
}

export function met(goal: Goal, pile: Pile, print: Print): boolean {
  const view = look(goal.under ? turnOver(pile) : pile);
  if ('outline' in goal) return hasOutline(view, goal.outline);
  if ('reads' in goal) return reading(view, print) === goal.reads.replaceAll(' ', '');
  if ('like' in goal) return pictures(view, print).includes(pictures(look(goal.like), print)[0]!);
  const { whole, peeking } = wholes(view);
  if ('size' in goal) {
    const spots = [...view.quarters.keys()].map((name) => name.split(',').map(Number) as [number, number, number]);
    const xs = spots.map(([x]) => x);
    const ys = spots.map(([, y]) => y);
    const wide = Math.max(...xs) - Math.min(...xs) + 1;
    const tall = Math.max(...ys) - Math.min(...ys) + 1;
    const [a, b] = goal.size;
    return view.quarters.size === a * b * 4 && ((wide === a && tall === b) || (wide === b && tall === a));
  }
  const what = (seen: Seen): string => printed(print, seen.square, seen.front);
  if ('show' in goal) return !peeking.some((seen) => goal.show.includes(what(seen))) && whole.filter((seen) => goal.show.includes(what(seen))).length === goal.count;
  if ('hide' in goal) return ![...whole, ...peeking].some((seen) => goal.hide.includes(what(seen)));
  const [one, other] = 'beside' in goal ? goal.beside : goal.apart;
  if ([...peeking].some((seen) => what(seen) === one || what(seen) === other)) return false;
  const ones = whole.filter((seen) => what(seen) === one);
  const others = whole.filter((seen) => what(seen) === other);
  if (!ones.length || !others.length) return false;
  const near = ones.some((a) => others.some((b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1));
  // Corners count as next to each other for people who aren’t speaking.
  const touching = ones.some((a) => others.some((b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) <= 1));
  return 'beside' in goal ? near : !touching;
}
