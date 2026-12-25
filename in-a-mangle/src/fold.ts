/**
 * Cloth, and what folding does to it. Everything’s in squares of the cloth, and nothing here knows about drawing.
 *
 * Each square is cut corner to corner into four quarters, because folds can go along the squares or across their corners.
 */

/** Where a point of the flat cloth has got to: x' = a·x + c·y + e and y' = b·x + d·y + f. All whole numbers. */
export type Matrix = readonly [a: number, b: number, c: number, d: number, e: number, f: number];
/** A piece that’s still flat, all in one go. `parts` are quarters: square × 4 + side (top, right, bottom, left). */
export interface Facet {
  readonly at: Matrix;
  readonly parts: readonly number[];
}
/** A cloth lying on the table, from the bottom of the pile up. */
export interface Pile {
  readonly wide: number;
  readonly tall: number;
  readonly facets: readonly Facet[];
}
/** `|` is x = at, `-` is y = at, `/` is x + y = at, and `\` is x − y = at. */
export type Slant = '|' | '-' | '/' | '\\';
export interface Crease {
  readonly slant: Slant;
  readonly at: number;
  /** Which side is picked up: 1 is the side where the sum is bigger. */
  readonly side: 1 | -1;
}
export interface Spot {
  readonly x: number;
  readonly y: number;
}
export type Move = { readonly kind: 'turn' } | { readonly kind: 'fold'; readonly crease: Crease; /** Pick up only what’s here, and what comes with it. Otherwise, everything. */ readonly by?: Spot };

const FLAT: Matrix = [1, 0, 0, 1, 0, 0];
export const lay = (wide: number, tall: number): Pile => ({ wide, tall, facets: [{ at: FLAT, parts: Array.from({ length: wide * tall * 4 }, (_, part) => part) }] });

export const apply = (m: Matrix, x: number, y: number): Spot => ({ x: m[0] * x + m[2] * y + m[4], y: m[1] * x + m[3] * y + m[5] });
/** First `inner`, then `outer`. */
export const after = (outer: Matrix, inner: Matrix): Matrix => [
  outer[0] * inner[0] + outer[2] * inner[1],
  outer[1] * inner[0] + outer[3] * inner[1],
  outer[0] * inner[2] + outer[2] * inner[3],
  outer[1] * inner[2] + outer[3] * inner[3],
  outer[0] * inner[4] + outer[2] * inner[5] + outer[4],
  outer[1] * inner[4] + outer[3] * inner[5] + outer[5],
];
export const isFront = ({ at }: Facet): boolean => at[0] * at[3] - at[1] * at[2] > 0;

export function mirror({ slant, at }: Pick<Crease, 'slant' | 'at'>): Matrix {
  if (slant === '|') return [-1, 0, 0, 1, 2 * at, 0];
  if (slant === '-') return [1, 0, 0, -1, 0, 2 * at];
  if (slant === '/') return [0, -1, -1, 0, at, at];
  return [0, 1, 1, 0, at, -at];
}
/** How far past the crease a point is. Bigger than nought on the side of bigger sums. */
export const past = ({ slant, at }: Pick<Crease, 'slant' | 'at'>, x: number, y: number): number =>
  (slant === '|' ? x : slant === '-' ? y : slant === '/' ? x + y : x - y) - at;

const MIDDLES = [[0.5, 1 / 6], [5 / 6, 0.5], [0.5, 5 / 6], [1 / 6, 0.5]] as const;
/** The middle of a quarter, on the flat cloth. */
export function middle(part: number, wide: number): Spot {
  const square = part >> 2;
  const [x, y] = MIDDLES[part & 3]!;
  return { x: (square % wide) + x, y: Math.floor(square / wide) + y };
}
/** A name for the quarter of the table that a point’s in. */
export function place(x: number, y: number): string {
  const left = Math.floor(x);
  const top = Math.floor(y);
  const across = x - left - 0.5;
  const down = y - top - 0.5;
  return `${left},${top},${Math.abs(across) > Math.abs(down) ? (across > 0 ? 1 : 3) : down > 0 ? 2 : 0}`;
}
const where = (pile: Pile, facet: Facet, part: number): Spot => {
  const { x, y } = middle(part, pile.wide);
  return apply(facet.at, x, y);
};

export interface Bounds {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}
export function bounds(pile: Pile): Bounds {
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const facet of pile.facets) {
    for (const part of facet.parts) {
      // Two corners and the middle of the square.
      const square = part >> 2;
      const x = square % pile.wide;
      const y = Math.floor(square / pile.wide);
      const side = part & 3;
      for (const [cx, cy] of [[x + (side === 1 ? 1 : 0), y + (side === 2 ? 1 : 0)], [x + (side === 3 ? 0 : 1), y + (side === 0 ? 0 : 1)]] as const) {
        const spot = apply(facet.at, cx, cy);
        left = Math.min(left, spot.x);
        right = Math.max(right, spot.x);
        top = Math.min(top, spot.y);
        bottom = Math.max(bottom, spot.y);
      }
    }
  }
  return { left, top, right, bottom };
}

/** The quarters that share an edge with this one on the flat cloth. */
function neighbours(part: number, wide: number, tall: number): number[] {
  const square = part >> 2;
  const side = part & 3;
  const x = square % wide;
  const y = Math.floor(square / wide);
  const found = [square * 4 + ((side + 1) & 3), square * 4 + ((side + 3) & 3)];
  const [nx, ny] = ([[x, y - 1], [x + 1, y], [x, y + 1], [x - 1, y]] as const)[side]!;
  if (nx >= 0 && ny >= 0 && nx < wide && ny < tall) found.push((ny * wide + nx) * 4 + ((side + 2) & 3));
  return found;
}

export interface Lift {
  /** What stays on the table, and what’s picked up, both from the bottom up and as they lie now. */
  readonly stay: readonly Facet[];
  readonly lift: readonly Facet[];
}
/** What gets picked up by a fold, or null if it isn’t one: nothing would move, or nothing would stay. */
export function pickUp(pile: Pile, crease: Crease, by?: Spot): Lift | null {
  let taken: Set<number> | null = null;
  if (by) {
    // Which facet each quarter’s in, and what’s piled at each place, from the bottom up.
    const facetOf = new Map<number, number>();
    const piled = new Map<string, number[]>();
    const spot = new Map<number, string>();
    pile.facets.forEach((facet, i) => {
      for (const part of facet.parts) {
        const { x, y } = where(pile, facet, part);
        if (past(crease, x, y) * crease.side <= 0) continue;
        const name = place(x, y);
        facetOf.set(part, i);
        spot.set(part, name);
        const here = piled.get(name);
        if (here) here.push(part);
        else piled.set(name, [part]);
      }
    });
    /** Already folded along this very crease, so one can open without the other. */
    const isHinge = (part: number, next: number): boolean => {
      const a = middle(part, pile.wide);
      const b = middle(next, pile.wide);
      const edge = apply(pile.facets[facetOf.get(part)!]!.at, (a.x + b.x) / 2, (a.y + b.y) / 2);
      return Math.abs(past(crease, edge.x, edge.y)) < 1e-6;
    };
    const first = piled.get(place(by.x, by.y))?.at(-1);
    if (first === undefined) return null;
    taken = new Set([first]);
    const todo = [first];
    while (todo.length) {
      const part = todo.pop()!;
      const here = piled.get(spot.get(part)!)!;
      // What’s sewn to it comes too, unless the crease is between them. So does what’s on top of it.
      const sewn = neighbours(part, pile.wide, pile.tall).filter((next) => facetOf.has(next) && !isHinge(part, next));
      for (const next of [...sewn, ...here.slice(here.indexOf(part) + 1)]) {
        if (taken.has(next)) continue;
        taken.add(next);
        todo.push(next);
      }
    }
  }
  const stay: Facet[] = [];
  const lift: Facet[] = [];
  for (const facet of pile.facets) {
    const up: number[] = [];
    const down: number[] = [];
    for (const part of facet.parts) {
      const { x, y } = where(pile, facet, part);
      (past(crease, x, y) * crease.side > 0 && (!taken || taken.has(part)) ? up : down).push(part);
    }
    if (up.length) lift.push(down.length ? { at: facet.at, parts: up } : facet);
    if (down.length) stay.push(up.length ? { at: facet.at, parts: down } : facet);
  }
  return stay.length && lift.length ? { stay, lift } : null;
}

export function fold(pile: Pile, crease: Crease, by?: Spot): Pile | null {
  const picked = pickUp(pile, crease, by);
  if (!picked) return null;
  const over = mirror(crease);
  return { ...pile, facets: [...picked.stay, ...picked.lift.map(({ at, parts }) => ({ at: after(over, at), parts })).reverse()] };
}
/** The whole thing, over onto its front, left to right. */
export function turnOver(pile: Pile): Pile {
  const { left, right } = bounds(pile);
  const over: Matrix = [-1, 0, 0, 1, left + right, 0];
  return { ...pile, facets: pile.facets.map(({ at, parts }) => ({ at: after(over, at), parts })).reverse() };
}
export const act = (pile: Pile, move: Move): Pile | null => (move.kind === 'turn' ? turnOver(pile) : fold(pile, move.crease, move.by));

/** What can be seen of a square of the table: which square of the cloth, which face, and how far round it’s been turned. */
export interface Seen {
  readonly square: number;
  readonly front: boolean;
  /** Quarter turns clockwise, as the print looks. */
  readonly turn: number;
}
/** What’s on top at each place. */
export interface Look {
  readonly quarters: ReadonlyMap<string, Seen & { readonly side: number }>;
}
const seen = (facet: Facet, part: number): Seen & { side: number } => {
  const front = isFront(facet);
  // Where the print’s “right” points on the table. The back’s print is the other way round on the cloth.
  const [a, b] = facet.at;
  const [x, y] = front ? [a, b] : [-a, -b];
  return { square: part >> 2, front, turn: x === 1 ? 0 : y === 1 ? 1 : x === -1 ? 2 : 3, side: part & 3 };
};
export function look(pile: Pile): Look {
  const quarters = new Map<string, Seen & { side: number }>();
  for (const facet of pile.facets) {
    for (const part of facet.parts) {
      const { x, y } = where(pile, facet, part);
      quarters.set(place(x, y), seen(facet, part));
    }
  }
  return { quarters };
}
/** The squares of the table where a whole square of the cloth shows. Anything else that shows is only part of one. */
export function wholes({ quarters }: Look): { whole: (Seen & Spot)[]; peeking: Seen[] } {
  const whole: (Seen & Spot)[] = [];
  const peeking: Seen[] = [];
  const squares = new Map<string, (Seen & { side: number })[]>();
  for (const [name, quarter] of quarters) {
    const square = name.slice(0, name.lastIndexOf(','));
    const list = squares.get(square);
    if (list) list.push(quarter);
    else squares.set(square, [quarter]);
  }
  for (const [name, list] of squares) {
    const first: Seen = list[0]!;
    if (list.length === 4 && list.every(({ square, front, turn }) => square === first.square && front === first.front && turn === first.turn)) {
      const [x, y] = name.split(',').map(Number) as [number, number];
      whole.push({ x, y, square: first.square, front: first.front, turn: first.turn });
    } else peeking.push(...list);
  }
  return { whole, peeking };
}

const SLANTS: readonly Slant[] = ['|', '-', '/', '\\'];
/** Every crease that would go somewhere across the cloth. */
export function creases(pile: Pile): Crease[] {
  const { left, top, right, bottom } = bounds(pile);
  const range: Record<Slant, readonly [number, number]> = { '|': [left, right], '-': [top, bottom], '/': [left + top, right + bottom], '\\': [left - bottom, right - top] };
  return SLANTS.flatMap((slant) => {
    const [from, to] = range[slant];
    const found: Crease[] = [];
    for (let at = from + 1; at < to; at += 1) {
      for (const side of [1, -1] as const) if (pickUp(pile, { slant, at, side })) found.push({ slant, at, side });
    }
    return found;
  });
}
/** Every different fold there is, whether it takes everything or only a flap. */
export function folds(pile: Pile): { move: Move & { kind: 'fold' }; pile: Pile }[] {
  const found: { move: Move & { kind: 'fold' }; pile: Pile }[] = [];
  const spots = [...look(pile).quarters.keys()].map((name) => {
    const [x, y, side] = name.split(',').map(Number) as [number, number, number];
    return { x: x + MIDDLES[side]![0], y: y + MIDDLES[side]![1] };
  });
  for (const crease of creases(pile)) {
    const whole = fold(pile, crease)!;
    const known = new Set([key(whole)]);
    found.push({ move: { kind: 'fold', crease }, pile: whole });
    for (const by of spots) {
      if (past(crease, by.x, by.y) * crease.side <= 0) continue;
      const flap = fold(pile, crease, by);
      if (!flap) continue;
      const name = key(flap);
      if (known.has(name)) continue;
      known.add(name);
      found.push({ move: { kind: 'fold', crease, by }, pile: flap });
    }
  }
  return found;
}
/** The same for two piles that lie the same way, wherever they are on the table. */
export function key(pile: Pile): string {
  const { left, top } = bounds(pile);
  return pile.facets.map(({ at: [a, b, c, d, e, f], parts }) => `${a}${b}${c}${d},${e - left},${f - top}:${parts.length}.${parts[0]}`).join('|');
}
