/** Walls to grow over, made of six-sided stones. */
export type Quirk = 'none' | 'sun' | 'deer' | 'organ' | 'choir' | 'crown' | 'mistletoe';
export interface Plan {
  readonly id: string;
  readonly quirk: Quirk;
  /**
   * A row of stones a line, every other line set half a stone in. A dot is bare
   * wall, a space is no wall at all, v is where the ivy starts, h the holly, and
   * any other letter is a window: stones with the same letter are the same one.
   */
  readonly rows: readonly string[];
}
export interface Pane {
  readonly id: string;
  readonly cells: readonly number[];
  /** Every stone that touches it. Whoever has most of these has the window. */
  readonly round: readonly number[];
  readonly worth: number;
}
export interface Wall extends Plan {
  readonly wide: number;
  readonly high: number;
  /** What touches each place, by number, going round. Only places with wall. */
  readonly next: readonly (readonly number[])[];
  readonly wallAt: readonly boolean[];
  readonly panes: readonly Pane[];
  readonly starts: { readonly ivy: readonly number[]; readonly holly: readonly number[] };
}

/** The six ways to go from a stone, on lines that are set in and lines that aren’t. */
export const WAYS = [0, 1, 2, 3, 4, 5] as const;
export function go(at: number, way: number, wide: number, high: number): number {
  const x = at % wide;
  const y = (at - x) / wide;
  const inset = y % 2;
  const [dx, dy] = ([[1, 0], [inset, 1], [inset - 1, 1], [-1, 0], [inset - 1, -1], [inset, -1]] as const)[way]!;
  return x + dx < 0 || x + dx >= wide || y + dy < 0 || y + dy >= high ? -1 : (y + dy) * wide + x + dx;
}

export function build(plan: Plan): Wall {
  const high = plan.rows.length;
  const wide = Math.max(...plan.rows.map((row) => row.length));
  const signs = plan.rows.flatMap((row) => [...row.padEnd(wide)]);
  const grows = signs.map((sign) => '.vh'.includes(sign));
  const beside = signs.map((_, at) => WAYS.map((way) => go(at, way, wide, high)).filter((to) => to >= 0));
  const letters = [...new Set(signs.filter((sign) => !' .vh'.includes(sign)))];
  const all = (sign: string): number[] => signs.flatMap((each, at) => (each === sign ? [at] : []));
  return {
    ...plan,
    wide,
    high,
    wallAt: grows,
    next: beside.map((to) => to.filter((each) => grows[each])),
    panes: letters.map((id) => {
      const cells = all(id);
      const round = [...new Set(cells.flatMap((cell) => beside[cell]!))].filter((cell) => grows[cell]);
      return { id, cells, round, worth: cells.length };
    }),
    starts: { ivy: all('v'), holly: all('h') },
  };
}

export const PLANS: readonly Plan[] = [
  { id: 'lychgate', quirk: 'none', rows: [
    '  ...  ',
    ' ....  ',
    ' ..a.. ',
    '...... ',
    '.b...c.',
    '...... ',
    '..dd...',
    'v....h ',
  ] },
  { id: 'rising-sun', quirk: 'sun', rows: [
    '  ....  ',
    ' ..a..  ',
    ' ...... ',
    '....... ',
    '.b.dd.c.',
    '....... ',
    '........',
    '.e...f. ',
    'v......h',
  ] },
  { id: 'running-deer', quirk: 'deer', rows: [
    '   ..   ',
    '  ...   ',
    ' ..a..  ',
    ' .....  ',
    '..b..c..',
    '....... ',
    '...dd...',
    'v.....h ',
    '..e..f..',
    '....... ',
  ] },
  { id: 'merry-organ', quirk: 'organ', rows: [
    '   ..   ',
    ' .....  ',
    ' ..aa.. ',
    '...a... ',
    '.b....c.',
    '.b...c. ',
    '........',
    '..d.e.. ',
    '........',
    '.v....h ',
  ] },
  { id: 'choir', quirk: 'choir', rows: [
    '  ....  ',
    ' .a.b.  ',
    ' ...... ',
    '....... ',
    '..c..d..',
    '....... ',
    '........',
    '.e.f.g. ',
    '........',
    'v.....h ',
  ] },
  { id: 'crown', quirk: 'crown', rows: [
    '   ...   ',
    '  .aa.   ',
    '  ..a..  ',
    '  ....   ',
    ' ..b.c.. ',
    ' ......  ',
    '....d....',
    '........ ',
    '.ee...ff.',
    '........ ',
    '...g.k...',
    'v......h ',
  ] },
];
