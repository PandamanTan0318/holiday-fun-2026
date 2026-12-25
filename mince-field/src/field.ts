/** A field with mince pies under the snow, and animals who know roughly where they are. */
export const KINDS = ['robin', 'mole', 'hare', 'sheep', 'fox', 'owl'] as const;
export type Kind = (typeof KINDS)[number];

export interface Spec {
  readonly wide: number;
  readonly high: number;
  readonly pies: number;
  /** Who lives here. Somebody who’s in it twice turns up twice as often. */
  readonly kinds: readonly Kind[];
  /** Exactly where they are, for a field that somebody’s laid out on purpose. */
  readonly laid?: readonly string[];
}
export interface Field {
  readonly wide: number;
  readonly high: number;
  readonly pies: readonly boolean[];
  /** Who’s standing where. There’s nobody on a pie. */
  readonly who: readonly (Kind | null)[];
  /** Clear from the start: the gate, and wherever somebody’s already been. */
  readonly clear: readonly number[];
}
/** Steps, as across and down. */
type Step = readonly [number, number];
const square = (far: number): Step[] => {
  const all: Step[] = [];
  for (let y = -far; y <= far; y += 1) for (let x = -far; x <= far; x += 1) if (x || y) all.push([x, y]);
  return all;
};
const REACH: Readonly<Record<Kind, readonly Step[]>> = {
  robin: square(1),
  sheep: square(1),
  mole: [[0, -1], [-1, 0], [1, 0], [0, 1]],
  hare: [[-1, -2], [1, -2], [-2, -1], [2, -1], [-2, 1], [2, 1], [-1, 2], [1, 2]],
  fox: Array.from({ length: 11 }, (_, i) => i + 1).flatMap((far): Step[] => [[-far, 0], [far, 0], [0, -far], [0, far]]),
  owl: square(2),
};
type Size = Pick<Field, 'wide' | 'high'>;
/** Every square that somebody standing here is counting. */
export function sees({ wide, high }: Size, kind: Kind, at: number): number[] {
  const [x, y] = [at % wide, Math.floor(at / wide)];
  return REACH[kind].flatMap(([dx, dy]) => (x + dx >= 0 && x + dx < wide && y + dy >= 0 && y + dy < high ? [(y + dy) * wide + x + dx] : [])).sort((a, b) => a - b);
}
export const count = (field: Field, at: number): number => {
  const kind = field.who[at];
  return kind ? sees(field, kind, at).filter((each) => field.pies[each]).length : 0;
};
/** A sheep can’t count past one. */
export const says = (field: Field, at: number): string => {
  const many = count(field, at);
  return field.who[at] === 'sheep' && many > 1 ? 'lots' : String(many);
};

/* ---- Working it out ---- */
export interface Clue {
  readonly at: number;
  /** What it’s talking about that isn’t settled yet, and how many of those could be pies. */
  readonly left: readonly number[];
  readonly least: number;
  readonly most: number;
}
export interface Thought {
  readonly safe: readonly number[];
  readonly pies: readonly number[];
  /** Who you’d have to listen to. Nobody, if it’s from counting what’s left. */
  readonly from: readonly number[];
}
/** What’s known so far: true for a pie, false for clear, and null for nobody’s sure. */
export type Known = readonly (boolean | null)[];

function clue(field: Field, known: Known, at: number): Clue | null {
  const kind = field.who[at]!;
  const all = sees(field, kind, at);
  const left = all.filter((each) => known[each] === null);
  if (!left.length) return null;
  const found = all.filter((each) => known[each]).length;
  const many = count(field, at);
  if (kind === 'sheep' && many > 1) return { at, left, least: Math.max(0, 2 - found), most: left.length };
  return { at, left, least: many - found, most: many - found };
}
const settle = (left: readonly number[], least: number, most: number, from: readonly number[]): Thought | null =>
  !left.length ? null : most <= 0 ? { safe: left, pies: [], from } : least >= left.length ? { safe: [], pies: left, from } : null;

/** The next thing that anybody could be certain of, from one animal if possible and two if not. */
export function think(field: Field, known: Known, open: readonly number[]): Thought | null {
  const clues = open.flatMap((at) => clue(field, known, at) ?? []).sort((a, b) => a.left.length - b.left.length);
  for (const { at, left, least, most } of clues) {
    const sure = settle(left, least, most, [at]);
    if (sure) return sure;
  }
  const sets = clues.map(({ left }) => new Set(left));
  for (let i = 0; i < clues.length; i += 1) {
    for (let j = 0; j < clues.length; j += 1) {
      if (i === j) continue;
      const [a, b] = [clues[i]!, clues[j]!];
      const both = a.left.filter((each) => sets[j]!.has(each));
      if (!both.length) continue;
      const only = a.left.filter((each) => !sets[j]!.has(each));
      const others = b.left.length - both.length;
      // However many are in the part that they’re both looking at.
      const least = Math.max(0, b.least - others, a.least - only.length);
      const most = Math.min(both.length, a.most, b.most);
      const sure = settle(only, a.least - most, a.most - least, [a.at, b.at]) ?? settle(both, least, most, [a.at, b.at]);
      if (sure) return sure;
    }
  }
  // Everybody knows how many she made.
  const left = known.flatMap((each, at) => (each === null ? [at] : []));
  const many = field.pies.filter(Boolean).length - known.filter(Boolean).length;
  return settle(left, many, many, []);
}
/** Nought means that everywhere it’s looking is clear, so all of that can be cleared as well. */
export function clearing(field: Field, open: ReadonlySet<number>, at: number): number[] {
  const all = new Set(open);
  const next = [at];
  const fresh: number[] = [];
  while (next.length) {
    const here = next.shift()!;
    if (all.has(here)) continue;
    all.add(here);
    fresh.push(here);
    if (field.who[here] && !count(field, here)) next.push(...sees(field, field.who[here], here));
  }
  return fresh;
}

/* ---- Laying it out ---- */
export function dice(seed: number): () => number {
  let at = seed >>> 0;
  return () => {
    at = (at + 0x6d2b79f5) >>> 0;
    let mix = Math.imul(at ^ (at >>> 15), 1 | at);
    mix = (mix + Math.imul(mix ^ (mix >>> 7), 61 | mix)) ^ mix;
    return ((mix ^ (mix >>> 14)) >>> 0) / 4294967296;
  };
}
/** Goes through a field the way that somebody careful would, and says where they’d be stuck. */
export function walk(field: Field): { readonly open: ReadonlySet<number>; readonly known: Known; readonly thoughts: number; readonly pairs: number } {
  const open = new Set<number>();
  const known: (boolean | null)[] = field.pies.map(() => null);
  const clear = (at: number): void => {
    for (const each of clearing(field, open, at)) {
      open.add(each);
      known[each] = false;
    }
  };
  field.clear.forEach(clear);
  let [thoughts, pairs] = [0, 0];
  for (;;) {
    const next = think(field, known, [...open]);
    if (!next) return { open, known, thoughts, pairs };
    thoughts += 1;
    if (next.from.length > 1) pairs += 1;
    for (const at of next.pies) known[at] = true;
    next.safe.forEach(clear);
  }
}
/** Lays out a field that never needs a guess. If one can’t be crossed, somebody’s been there already and left a gap. */
export function lay(spec: Spec, seed: number): Field {
  const { wide, high, kinds, laid } = spec;
  const roll = dice(seed);
  const gate = (high - 1) * wide + Math.floor(wide / 2);
  const all = Array.from({ length: wide * high }, (_, i) => i);
  for (let go = 0; ; go += 1) {
    const pies = all.map((at) => laid?.[Math.floor(at / wide)]?.[at % wide] === '#');
    if (!laid) {
      const spare = all.filter((at) => at !== gate);
      for (let i = 0; i < spec.pies; i += 1) pies[spare.splice(Math.floor(roll() * spare.length), 1)[0]!] = true;
    }
    const who = all.map((at) => (pies[at] ? null : kinds[Math.floor(roll() * kinds.length)]!));
    let field: Field = { wide, high, pies, who, clear: [gate] };
    // The longer it takes, the less fussy it is about gaps.
    const gaps = 1 + Math.floor(go / 60);
    for (let gap = 0; gap <= gaps; gap += 1) {
      const { open } = walk(field);
      const shut = all.filter((at) => !pies[at] && !open.has(at));
      if (!shut.length) return field;
      field = { ...field, clear: [...field.clear, shut[Math.floor(roll() * shut.length)]!] };
    }
  }
}
