/** A stitch in the pattern: 0 is the jumper's own wool, 1 and 2 are the wools of the picture. */
export type Stitch = 0 | 1 | 2;
/** What the knitter has put in a square: nothing yet, or a stitch they are sure of. */
export type Mark = Stitch | null;

/** So many stitches together of one wool. `long` is null when a moth has eaten the number. */
export interface Run {
  readonly wool: 1 | 2;
  readonly long: number | null;
}
export interface Pattern {
  readonly wide: number;
  readonly tall: number;
  /** Row by row. */
  readonly stitches: readonly Stitch[];
  /** What it says beside each row, and above each column. */
  readonly rows: readonly (readonly Run[])[];
  readonly cols: readonly (readonly Run[])[];
}
export interface Line {
  readonly way: 'row' | 'col';
  readonly at: number;
}

export function runs(line: readonly Mark[]): Run[] {
  const found: { wool: 1 | 2; long: number }[] = [];
  let before: Mark = 0;
  for (const stitch of line) {
    if (stitch === 1 || stitch === 2) {
      if (stitch === before) found.at(-1)!.long++;
      else found.push({ wool: stitch, long: 1 });
    }
    before = stitch;
  }
  return found;
}

/** Where line `at` keeps its stitches, in order. */
export function squares({ wide, tall }: { readonly wide: number; readonly tall: number }, { way, at }: Line): number[] {
  return way === 'row' ? Array.from({ length: wide }, (_, x) => at * wide + x) : Array.from({ length: tall }, (_, y) => y * wide + at);
}
export function lines({ wide, tall }: { readonly wide: number; readonly tall: number }): Line[] {
  return [...Array.from({ length: tall }, (_, at): Line => ({ way: 'row', at })), ...Array.from({ length: wide }, (_, at): Line => ({ way: 'col', at }))];
}
export const says = (pattern: Pattern, { way, at }: Line): readonly Run[] => (way === 'row' ? pattern.rows : pattern.cols)[at]!;

/** `eaten` says which numbers the moths have had: `r3.0` is the first number of the fourth row, `c0.1` the second of the first column. */
export function chart(wide: number, stitches: readonly Stitch[], eaten: readonly string[] = []): Pattern {
  const size = { wide, tall: stitches.length / wide };
  const read = (line: Line): Run[] =>
    runs(squares(size, line).map((i) => stitches[i]!)).map((run, i) => (eaten.includes(`${line.way[0]}${line.at}.${i}`) ? { ...run, long: null } : run));
  const every = lines(size).map(read);
  return { ...size, stitches, rows: every.slice(0, size.tall), cols: every.slice(size.tall) };
}

/**
 * Every wool each square of a line could still be, as bits (1 plain, 2 first wool, 4 second), given
 * what is known. Null when nothing fits.
 *
 * The numbers are read as a machine that takes one stitch at a time. A square can be whatever the
 * machine could take there and still get to the end.
 */
export function possible(says: readonly Run[], known: readonly Mark[]): number[] | null {
  // State 0 is before anything. Each run is then its stitches one by one, and the plain after it.
  const wool: Stitch[] = [0];
  const next: number[][] = [[0]];
  let ends = [0];
  let loose = [0];
  says.forEach((run, i) => {
    const first = wool.length;
    const long = run.long ?? 1;
    for (let k = 0; k < long; k++) {
      wool.push(run.wool);
      next.push(k < long - 1 ? [first + k + 1] : run.long === null ? [first + k] : []);
    }
    for (const from of loose) next[from]!.push(first);
    const last = first + long - 1;
    const gap = wool.length;
    wool.push(0);
    next.push([gap]);
    next[last]!.push(gap);
    // Two runs of different wools can touch.
    loose = says[i + 1]?.wool !== run.wool ? [gap, last] : [gap];
    ends = [gap, last];
  });

  const fits = (state: number, i: number) => known[i] === null || known[i] === wool[state];
  const length = known.length;
  const forward: Set<number>[] = [];
  let now = new Set([0, ...(says.length > 0 ? [1] : [])]);
  for (let i = 0; i < length; i++) {
    now = new Set([...now].filter((state) => fits(state, i)));
    forward.push(now);
    now = new Set([...now].flatMap((state) => next[state]!));
  }
  let onward = new Set(ends);
  const could = Array<number>(length).fill(0);
  for (let i = length - 1; i >= 0; i--) {
    const alive = [...forward[i]!].filter((state) => (i === length - 1 ? onward.has(state) : next[state]!.some((to) => onward.has(to))));
    if (alive.length === 0) return null;
    for (const state of alive) could[i]! |= 1 << wool[state]!;
    onward = new Set(alive);
  }
  return could;
}

const ONLY: Record<number, Stitch> = { 1: 0, 2: 1, 4: 2 };
/** The squares of a line that can only be one thing, and are not marked yet. */
export function certain(pattern: Pattern, marks: readonly Mark[], line: Line): { at: number; stitch: Stitch }[] | null {
  const where = squares(pattern, line);
  const could = possible(says(pattern, line), where.map((i) => marks[i]!));
  if (!could) return null;
  return where.flatMap((at, i) => {
    const stitch = ONLY[could[i]!];
    return marks[at] === null && stitch !== undefined ? [{ at, stitch }] : [];
  });
}

/** Knit as much as can be worked out a line at a time. Squares left null could not be. */
export function workOut(pattern: Pattern, from?: readonly Mark[]): Mark[] {
  const marks: Mark[] = from ? [...from] : pattern.stitches.map(() => null);
  const all = lines(pattern);
  const waiting = new Set(all.keys());
  for (const which of waiting) {
    waiting.delete(which);
    for (const { at, stitch } of certain(pattern, marks, all[which]!) ?? []) {
      marks[at] = stitch;
      waiting.add(Math.floor(at / pattern.wide)).add(pattern.tall + (at % pattern.wide));
    }
  }
  return marks;
}
export const fair = (pattern: Pattern): boolean => workOut(pattern).every((mark) => mark !== null);

/** Whether a line's picture stitches are all in, going by what it says. */
export function agrees(pattern: Pattern, marks: readonly Mark[], line: Line): boolean {
  const has = runs(squares(pattern, line).map((i) => marks[i]!));
  const want = says(pattern, line);
  return has.length === want.length && has.every((run, i) => run.wool === want[i]!.wool && (want[i]!.long ?? run.long) === run.long);
}
/** Whether a line has everything it asks for. With a hole in what it says, only once no square left could be wool. */
export function complete(pattern: Pattern, marks: readonly Mark[], line: Line): boolean {
  if (!agrees(pattern, marks, line)) return false;
  const told = says(pattern, line);
  if (told.every(({ long }) => long !== null)) return true;
  const known = squares(pattern, line).map((i) => marks[i]!);
  return possible(told, known)?.every((could, i) => known[i] !== null || could === 1) ?? false;
}
/** Whether the picture is done. Squares left empty count as plain. */
export const finished = (pattern: Pattern, marks: readonly Mark[]): boolean => pattern.stitches.every((stitch, i) => (marks[i] ?? 0) === stitch);
export const dropped = (pattern: Pattern, marks: readonly Mark[]): number[] => marks.flatMap((mark, i) => (mark !== null && mark !== pattern.stitches[i] ? [i] : []));

/** The line to look at next: the one that gives away the most. Only when nothing marked is wrong. */
export function lookAt(pattern: Pattern, marks: readonly Mark[]): { line: Line; sure: { at: number; stitch: Stitch }[] } | null {
  let best: { line: Line; sure: { at: number; stitch: Stitch }[] } | null = null;
  let most = 0;
  for (const line of lines(pattern)) {
    const sure = certain(pattern, marks, line) ?? [];
    // Stitches of the picture are worth more to a beginner than plain ones.
    const worth = sure.reduce((sum, { stitch }) => sum + (stitch === 0 ? 1 : 3), 0);
    if (worth > most) {
      most = worth;
      best = { line, sure };
    }
  }
  return best;
}

export function dice(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A Fair Isle star that can be worked out, the same every time for the same number. */
export function starOf(seed: number): Pattern {
  const roll = dice(seed);
  const wide = [9, 10, 11][Math.floor(roll() * 3)]!;
  const half = Math.ceil(wide / 2);
  for (;;) {
    // One eighth is made up and the rest is folded out from it, as with a paper snowflake.
    const eighth = Array.from({ length: half * half }, () => (roll() < 0.56 ? (roll() < 0.3 ? 2 : 1) : 0));
    const stitches = Array.from({ length: wide * wide }, (_, i): Stitch => {
      const x = Math.min(i % wide, wide - 1 - (i % wide));
      const y = Math.min(Math.floor(i / wide), wide - 1 - Math.floor(i / wide));
      return eighth[Math.min(x, y) * half + Math.max(x, y)] as Stitch;
    });
    const some = stitches.filter((stitch) => stitch > 0).length / stitches.length;
    if (some < 0.42 || some > 0.72 || !stitches.includes(2)) continue;
    const pattern = chart(wide, stitches);
    if (fair(pattern)) return pattern;
  }
}
