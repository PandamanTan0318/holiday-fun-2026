import * as library from 'polygon-clipping';

// The package's types describe named exports, but its browser build has only a default one.
const clip = (library as unknown as { default?: typeof library }).default ?? library;

export type Point = [number, number];
export type Ring = Point[];
/** An outline followed by its holes. */
export type Piece = Ring[];

/**
 * Paper is measured from the middle of the snowflake. The folded wedge points
 * down, with its tip at 0,0, and `y` goes up to the rim at this distance.
 */
export const RIM = 1000;
/** Points on the finished snowflake, for each way to fold the sheet. */
export const FOLDS = [4, 6, 8] as const;
export type Folds = (typeof FOLDS)[number];

/** Thinner than this and paper tears. */
const BRIDGE = 9;
const TINY = 90;
/** Starting or ending this close to the paper's edge counts as outside it. */
const REACH = 26;
const FAR = 6000;

/** Half the angle of the folded wedge. */
export const halfAngle = (folds: Folds): number => Math.PI / (2 * folds);

export function wedge(folds: Folds): Piece {
  const half = halfAngle(folds);
  const ring: Ring = [[0, 0]];
  const steps = 16;
  for (let i = steps; i >= 0; i--) {
    const turn = -half + (2 * half * i) / steps;
    ring.push([RIM * Math.sin(turn), RIM * Math.cos(turn)]);
  }
  ring.push([0, 0]);
  return [ring];
}

export function areaOf(piece: Piece): number {
  return piece.reduce((sum, ring, i) => sum + Math.abs(signedArea(ring)) * (i === 0 ? 1 : -1), 0);
}

function signedArea(ring: Ring): number {
  let sum = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x, y] = ring[i]!;
    const [nextX, nextY] = ring[(i + 1) % ring.length]!;
    sum += x * nextY - nextX * y;
  }
  return sum / 2;
}

/** The nearest place on the uncut wedge's edge, and how far outside it `point` is (less than 0 is inside). */
function edgeNear([x, y]: Point, folds: Folds): { at: Point; out: number; away: Point } {
  const half = halfAngle(folds);
  const far = Math.hypot(x, y);
  const turn = Math.atan2(x, y);
  const side = x < 0 ? -1 : 1;
  const edge: Point = [side * Math.sin(half), Math.cos(half)];
  const along = Math.max(0, Math.min(RIM, x * edge[0] + y * edge[1]));
  const onFold: Point = [edge[0] * along, edge[1] * along];
  const toFold = Math.hypot(x - onFold[0], y - onFold[1]);
  const inside = Math.abs(turn) <= half && far <= RIM;
  const toRim = Math.abs(turn) <= half ? Math.abs(RIM - far) : Infinity;
  const at: Point = toRim < toFold ? [RIM * Math.sin(turn), RIM * Math.cos(turn)] : onFold;
  const away: Point = toRim < toFold ? [Math.sin(turn), Math.cos(turn)] : [side * Math.cos(half), -Math.sin(half)];
  const distance = Math.min(toRim, toFold);
  return { at, out: inside ? -distance : distance, away };
}

/** Tidy a drawn path: whole numbers, no needless points, and ends that reach past a nearby edge. */
export function tidyPath(path: readonly Point[], folds: Folds): Point[] {
  const drawn = path.map(([x, y]): Point => [x, y]);
  for (const [i, put] of [[0, 'unshift'], [drawn.length - 1, 'push']] as const) {
    const end = drawn[i];
    if (!end) continue;
    const { at, out, away } = edgeNear(end, folds);
    if (out <= 2 && out > -REACH) drawn[put]([at[0] + away[0] * 14, at[1] + away[1] * 14]);
  }
  const limit = (n: number): number => Math.round(Math.max(-1500, Math.min(1500, n)));
  return simplify(drawn, 1.6).map(([x, y]): Point => [limit(x), limit(y)])
    .filter(([x, y], i, all) => i === 0 || x !== all[i - 1]![0] || y !== all[i - 1]![1]);
}

function simplify(points: Point[], tolerance: number): Point[] {
  if (points.length < 3) return points;
  const first = points[0]!;
  const last = points.at(-1)!;
  const long = Math.hypot(last[0] - first[0], last[1] - first[1]);
  let worst = 0;
  let split = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i]!;
    const off = long < 1e-6
      ? Math.hypot(x - first[0], y - first[1])
      : Math.abs((last[0] - first[0]) * (first[1] - y) - (first[0] - x) * (last[1] - first[1])) / long;
    if (off > worst) {
      worst = off;
      split = i;
    }
  }
  if (worst <= tolerance) return [first, last];
  return [...simplify(points.slice(0, split + 1), tolerance), ...simplify(points.slice(split), tolerance).slice(1)];
}

/** Whether a cut goes in at one edge and out at another, rather than looping round something. */
export function goesThrough(path: readonly Point[], folds: Folds): boolean {
  const first = path[0];
  const last = path.at(-1);
  return !!first && !!last && edgeNear(first, folds).out > 2 && edgeNear(last, folds).out > 2;
}

/** Close a path that starts and ends off the paper by going round, well clear of it. */
function goRound(path: readonly Point[], folds: Folds): Ring {
  const outward = (point: Point): Point => {
    const { at, out } = edgeNear(point, folds);
    return [point[0] + ((point[0] - at[0]) / out) * FAR, point[1] + ((point[1] - at[1]) / out) * FAR];
  };
  const from = outward(path.at(-1)!);
  const to = outward(path[0]!);
  const start = Math.atan2(from[1], from[0]);
  let turn = Math.atan2(to[1], to[0]) - start;
  if (turn > Math.PI) turn -= 2 * Math.PI;
  if (turn < -Math.PI) turn += 2 * Math.PI;
  const steps = Math.ceil(Math.abs(turn) / 0.5);
  const ring: Ring = [...path, from];
  for (let i = 1; i < steps; i++) {
    const angle = start + (turn * i) / steps;
    ring.push([FAR * Math.cos(angle), FAR * Math.sin(angle)]);
  }
  ring.push(to);
  return ring;
}

/** Whether enough paper lies along a fold to hold a piece to its mirror image. */
function heldAt(piece: Piece, folds: Folds, side: 1 | -1): boolean {
  const half = halfAngle(folds);
  const off = ([x, y]: Point): number => Math.abs(x * Math.cos(half) - side * y * Math.sin(half));
  return piece[0]!.some((point, i, ring) => {
    const next = ring[(i + 1) % ring.length]!;
    return off(point) < 0.5 && off(next) < 0.5 && Math.hypot(next[0] - point[0], next[1] - point[1]) > BRIDGE;
  });
}

/** Prefers the piece round the middle, unless much more paper is outside it. */
function worth(piece: Piece): number {
  return areaOf(piece) * (piece[0]!.some(([x, y]) => Math.hypot(x, y) < 1) ? 3 : 1);
}

export type CutResult =
  | { readonly ok: true; readonly paper: Piece; readonly fallen: Piece[] }
  /** Nothing would come off, or no piece left would hold together once unfolded. */
  | { readonly ok: false; readonly why: 'missed' | 'pieces' };

/**
 * Cut along `path`. A path that ends inside the paper closes itself, and what it
 * loops round falls out. Whatever is no longer joined to the rest falls too.
 */
export function cut(paper: Piece, path: readonly Point[], folds: Folds): CutResult {
  if (path.length < 2 || (path.length < 3 && !goesThrough(path, folds))) return { ok: false, why: 'missed' };
  const through = goesThrough(path, folds);
  const loop: Piece = [through ? goRound(path, folds) : [...path]];
  let rest: Piece[];
  let inside: Piece[];
  try {
    rest = clip.difference(paper, loop);
    inside = clip.intersection(paper, loop);
  } catch {
    return { ok: false, why: 'missed' }; // The library gives up on a few very tangled paths.
  }
  const kept = (through ? [...rest, ...inside] : rest)
    .filter((piece) => heldAt(piece, folds, 1) && heldAt(piece, folds, -1))
    .sort((a, b) => worth(b) - worth(a))[0];
  if (!kept) return { ok: false, why: 'pieces' };
  const fallen = [...rest, ...inside].filter((piece) => piece !== kept && areaOf(piece) > 4);
  if (fallen.reduce((sum, piece) => sum + areaOf(piece), 0) < TINY) return { ok: false, why: 'missed' };
  return { ok: true, paper: kept, fallen };
}

/** How many layers the folded sheet has. */
export const layers = (folds: Folds): number => folds * 2;

/**
 * One layer of the sheet laid flat, in canvas directions (`y` down). Layers are
 * numbered clockwise from the top and every other one is a mirror image. A
 * hair's breadth is added at the folds, so that no gap shows between layers.
 */
export function layer(paper: Piece, folds: Folds, index: number): Piece {
  const half = halfAngle(folds);
  const middle = (index + 0.5) * half * 2;
  const mirror = Math.abs(index % 2) === 1;
  return paper.map((ring) => {
    const placed = ring.map(([x, y]): Point => {
      const far = Math.hypot(x, y);
      let turn = Math.atan2(x, y);
      if (far > 1 && Math.abs(Math.abs(turn) - half) * far < 0.5) turn += (Math.sign(turn) * 0.6) / far;
      const angle = middle + (mirror ? -turn : turn);
      return [far * Math.sin(angle), -far * Math.cos(angle)];
    });
    // Mirroring turns outlines round, and overlaps only add up when all go the same way.
    return mirror ? placed.reverse() : placed;
  });
}

/** The whole snowflake as separate outlines, or null when it cannot be worked out. */
export function unfolded(paper: Piece, folds: Folds): Piece[] | null {
  try {
    const [first, ...others] = Array.from({ length: layers(folds) }, (_, i) => layer(paper, folds, i));
    return clip.union(first!, ...others);
  } catch {
    return null;
  }
}

/** Written as an SVG path, which canvas reads too. Fill it with the nonzero rule. */
export function pathData(pieces: readonly Piece[], digits = 1): string {
  return pieces
    .flat()
    .map((ring) => `M${ring.map(([x, y]) => `${+x.toFixed(digits)} ${+y.toFixed(digits)}`).join('L')}Z`)
    .join('');
}
