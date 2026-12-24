import { crossing, distanceToWire, tangles, type Point, type Wire } from './geometry';

/** The side of the square that a knot lies in. */
export const BOARD = 1000;
/** How near a clip may come to a wire before it is caught on it. */
export const CLEARANCE = 22;
/** How close to the edge of the board a clip can be put. */
export const MARGIN = 40;

export interface BoxSpec {
  /** Where on the house the string from this box is hung. */
  readonly name: string;
  readonly clips: number;
  /** Wires for each clip: the more, the fewer ways there are to lay them flat. */
  readonly density: number;
  /** Clips nailed to the floor, which cannot be moved. */
  readonly nails: number;
}

export const BOXES: readonly BoxSpec[] = [
  { name: 'the porch rail', clips: 5, density: 1.3, nails: 0 },
  { name: 'the front door', clips: 6, density: 1.35, nails: 0 },
  { name: 'the left window', clips: 7, density: 1.4, nails: 0 },
  { name: 'the right window', clips: 8, density: 1.45, nails: 0 },
  { name: 'the garden fence', clips: 9, density: 1.5, nails: 0 },
  { name: 'the holly bush', clips: 10, density: 1.5, nails: 2 },
  { name: 'the porch roof', clips: 11, density: 1.55, nails: 0 },
  { name: 'the upstairs windows', clips: 12, density: 1.6, nails: 2 },
  { name: 'the chimney', clips: 13, density: 1.6, nails: 3 },
  { name: 'the gutter', clips: 14, density: 1.65, nails: 0 },
  { name: 'the roof', clips: 16, density: 1.65, nails: 3 },
  { name: 'the big fir tree', clips: 19, density: 1.7, nails: 2 },
];

/** Box `index` from 0. Past the twelve for the house come endless ones from the shed. */
export function specOf(index: number): BoxSpec {
  const box = BOXES[index];
  if (box) return box;
  const extra = index - BOXES.length;
  return {
    name: `shed box ${extra + 1}`,
    clips: 10 + ((extra * 5) % 13),
    density: 1.45 + (extra % 4) * 0.1,
    nails: (extra * 2) % 5,
  };
}

export interface Knot {
  readonly wires: readonly Wire[];
  /** A layout with nothing tangled. There is always at least this way out. */
  readonly home: readonly Point[];
  /** As it comes out of the box. */
  readonly start: readonly Point[];
  readonly nailed: readonly boolean[];
}

type Random = () => number;

export function random(seed: number): Random {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

function shuffle<T>(items: T[], next: Random): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [items[i], items[j]] = [items[j]!, items[i]!];
  }
  return items;
}

/** Clips scattered on a loose grid, so that no two start too close. */
function scatter(count: number, next: Random): Point[] {
  const side = Math.ceil(Math.sqrt(count * 1.4));
  const cell = (BOARD - MARGIN * 4) / side;
  const cells = shuffle([...Array(side * side).keys()], next).slice(0, count);
  return cells.map((at) => ({
    x: MARGIN * 2 + ((at % side) + 0.2 + next() * 0.6) * cell,
    y: MARGIN * 2 + (Math.floor(at / side) + 0.2 + next() * 0.6) * cell,
  }));
}

/** As many wires as will go between the clips without touching, shortest first. */
function triangulate(clips: readonly Point[]): Wire[] {
  const pairs: Wire[] = [];
  for (let a = 0; a < clips.length; a++) for (let b = a + 1; b < clips.length; b++) pairs.push([a, b]);
  const length = ([a, b]: Wire) => Math.hypot(clips[a]!.x - clips[b]!.x, clips[a]!.y - clips[b]!.y);
  pairs.sort((p, q) => length(p) - length(q));
  const wires: Wire[] = [];
  for (const [a, b] of pairs) {
    const [p, q] = [clips[a]!, clips[b]!];
    // Room to spare, so that the way out does not need a steady hand.
    if (clips.some((clip, v) => v !== a && v !== b && distanceToWire(clip, p, q) < CLEARANCE * 1.6)) continue;
    if (wires.some(([c, d]) => crossing(p, q, clips[c]!, clips[d]!))) continue;
    wires.push([a, b]);
  }
  return wires;
}

export function joined(count: number, wires: readonly Wire[]): boolean {
  const reached = new Set([0]);
  for (let grew = true; grew; ) {
    grew = false;
    for (const [a, b] of wires) {
      if (reached.has(a) === reached.has(b)) continue;
      reached.add(a).add(b);
      grew = true;
    }
  }
  return reached.size === count;
}

/** Take wires out until there are about `target`, keeping every clip on the string twice over. */
function thin(count: number, wires: Wire[], target: number, next: Random): Wire[] {
  let kept = wires;
  for (const wire of shuffle([...wires], next)) {
    if (kept.length <= target) break;
    const without = kept.filter((other) => other !== wire);
    const uses = (clip: number) => without.filter(([a, b]) => a === clip || b === clip).length;
    if (uses(wire[0]) >= 2 && uses(wire[1]) >= 2 && joined(count, without)) kept = without;
  }
  return kept;
}

/** Whether any two clips are too close to tell apart. */
const crowded = (clips: readonly Point[]): boolean =>
  clips.some((a, i) => clips.some((b, j) => i < j && Math.hypot(a.x - b.x, a.y - b.y) < 60));

/** Throw the loose clips round in a ring, keeping the worst of several throws. */
function muddle(home: readonly Point[], wires: readonly Wire[], nailed: readonly boolean[], next: Random): Point[] {
  const loose = nailed.filter((held) => !held).length;
  let worst: Point[] = [...home];
  let score = -1;
  for (let attempt = 0; attempt < 40; attempt++) {
    const spin = next() * Math.PI * 2;
    // A ring that shrinks now and then, to get past a clip nailed near the edge.
    const radius = 420 - (attempt % 5) * 45;
    const places = shuffle([...Array(loose).keys()], next).map((i) => {
      const angle = spin + (i / loose) * Math.PI * 2;
      return { x: BOARD / 2 + Math.cos(angle) * radius, y: BOARD / 2 + Math.sin(angle) * radius };
    });
    let taken = 0;
    const start = home.map((at, i) => (nailed[i] ? at : places[taken++]!));
    const found = tangles(start, wires, CLEARANCE);
    const caught = found.wires.filter(Boolean).length + found.knots.length / 100 - (crowded(start) ? wires.length : 0);
    if (caught > score) [worst, score] = [start, caught];
  }
  return worst;
}

/** The knot in a box. The same box is always knotted the same way. */
export function makeKnot(index: number): Knot {
  const spec = specOf(index);
  for (let attempt = 0; ; attempt++) {
    const next = random(Math.imul(index + 1, 7919) + attempt);
    const home = scatter(spec.clips, next);
    const all = triangulate(home);
    if (!joined(spec.clips, all)) continue;
    const wires = thin(spec.clips, all, Math.round(spec.clips * spec.density), next);
    const held = new Set(shuffle([...home.keys()], next).slice(0, spec.nails));
    const nailed = home.map((_, i) => held.has(i));
    const start = muddle(home, wires, nailed, next);
    if (crowded(start) || !tangles(start, wires, CLEARANCE).wires.some(Boolean)) continue;
    return { wires, home, start, nailed };
  }
}
