import { beside, column, isTree, Layout, row, SIDES, square, SQUARES, TREE, type Piece, type Side } from './layout';

/** Small, quick and seeded, so that a layout can be made again. */
export function dice(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Make up a layout: a winding loop round the tree, a short cut or two, and a village. */
export function surprise(random: () => number): Layout {
  const layout = new Layout();
  const pick = <T>(from: readonly T[]): T => from[Math.floor(random() * from.length)]!;
  const loop = wind(random);
  loop.forEach((at, i) => layout.connect(at, loop[(i + 1) % loop.length]!));
  shortCuts(layout, random, 1 + Math.floor(random() * 2));

  const every = Array.from({ length: SQUARES }, (_, at) => at);
  const shuffled = every.map((at) => [random(), at] as const).sort((a, b) => a[0] - b[0]).map(([, at]) => at);
  const apart = (a: number, b: number): number => Math.abs(column(a) - column(b)) + Math.abs(row(a) - row(b));

  const stations: number[] = [];
  for (const at of shuffled) {
    if (stations.length === 3) break;
    if (isTree(at) || layout.hasTrack(at) || stations.some((other) => apart(at, other) < 5)) continue;
    layout.place(at, 'station');
    if (layout.platform(at) !== null) stations.push(at);
    else layout.clear(at);
  }

  // A tunnel needs a stretch of straight track that no train stops at.
  const quiet = (at: number): boolean =>
    layout.straight(at) !== null && layout.stationsAt(at).length === 0 && apart(at, square(TREE.x, TREE.z)) > 2;
  let tunnels = 0;
  for (const at of shuffled) {
    if (tunnels === 2) break;
    if (!quiet(at) || layout.piece(at)) continue;
    const next = beside(at, layout.straight(at) === 1 ? 1 : 2);
    if (next === null || !quiet(next) || layout.straight(next) !== layout.straight(at)) continue;
    layout.place(at, 'hill');
    layout.place(next, 'hill');
    tunnels++;
  }
  const arch = shuffled.find((at) => quiet(at) && !layout.piece(at) && SIDES.every((side) => !hill(layout, at, side)));
  if (arch !== undefined) layout.place(arch, 'arch');

  const village: readonly Piece[] = ['fir', 'fir', 'fir', 'cottage', 'cottage', 'snowman', 'lamp'];
  for (const at of shuffled) {
    if (isTree(at) || layout.hasTrack(at) || layout.piece(at) || random() > 0.62) continue;
    layout.place(at, pick(village));
  }
  return layout;
}

const hill = (layout: Layout, at: number, side: Side): boolean => {
  const next = beside(at, side);
  return next !== null && layout.piece(next) === 'hill';
};

/** A loop of squares that starts tight round the tree and has stretches pushed out of it. */
function wind(random: () => number): number[] {
  const { x, z, size } = TREE;
  let loop: number[] = [];
  const far = size + 1;
  for (let i = 0; i < far; i++) loop.push(square(x - 1 + i, z - 1));
  for (let i = 0; i < far; i++) loop.push(square(x + size, z - 1 + i));
  for (let i = 0; i < far; i++) loop.push(square(x + size - i, z + size));
  for (let i = 0; i < far; i++) loop.push(square(x - 1, z + size - i));

  const goal = 34 + Math.floor(random() * 14);
  for (let tries = 0; loop.length < goal && tries < 600; tries++) {
    const start = Math.floor(random() * loop.length);
    const turned = [...loop.slice(start), ...loop.slice(0, start)];
    const long = 2 + Math.floor(random() * 4);
    const stretch = turned.slice(0, long);
    const way = SIDES.find((side) => beside(stretch[0]!, side) === stretch[1]);
    if (way === undefined || !stretch.every((at, i) => i === 0 || beside(stretch[i - 1]!, way) === at)) continue;
    const out = ((way + (random() < 0.5 ? 1 : 3)) % 4) as Side;
    const deep = 1 + Math.floor(random() * 4);
    const taken = new Set(loop);
    const reach = (from: number): number[] | null => {
      const squares: number[] = [];
      let at: number | null = from;
      for (let i = 0; i < deep; i++) {
        at = beside(at, out);
        if (at === null || isTree(at) || taken.has(at)) return null;
        squares.push(at);
      }
      return squares;
    };
    const columns = stretch.map(reach);
    if (columns.some((squares) => squares === null)) continue;
    const [first, ...rest] = columns as number[][];
    const last = rest.pop()!;
    const top = rest.map((squares) => squares.at(-1)!);
    loop = [stretch[0]!, ...first!, ...top, ...last.reverse(), ...turned.slice(long - 1)];
  }
  return loop;
}

/** Join up track across empty squares, which makes a set of points at each end. */
function shortCuts(layout: Layout, random: () => number, count: number): void {
  for (let tries = 0; count > 0 && tries < 200; tries++) {
    const start = Math.floor(random() * SQUARES);
    const way = Math.floor(random() * 4) as Side;
    if (layout.sides(start).length !== 2 || layout.leads(start, way)) continue;
    const squares = [start];
    let at = beside(start, way);
    while (at !== null && !layout.hasTrack(at) && !isTree(at)) {
      squares.push(at);
      at = beside(at, way);
    }
    if (at === null || isTree(at) || squares.length < 3 || layout.sides(at).length !== 2) continue;
    squares.push(at);
    squares.forEach((to, i) => i > 0 && layout.connect(squares[i - 1]!, to));
    count--;
  }
}
