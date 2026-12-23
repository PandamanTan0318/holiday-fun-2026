import { areaOf, halfAngle, RIM, type Point } from './shape';
import type { Sheet } from './flake';

/** Shapes to punch, inside a circle of radius 1 with `y` towards the rim. */
export const PUNCHES = {
  circle: ring(28, () => 1),
  diamond: [[0, 1], [0.58, 0], [0, -1], [-0.58, 0]],
  star: ring(10, (i) => (i % 2 ? 0.42 : 1)),
  heart: heart(),
  leaf: leaf(),
} as const satisfies Record<string, readonly Point[]>;
export type Punch = keyof typeof PUNCHES;

function ring(count: number, far: (i: number) => number): Point[] {
  return Array.from({ length: count }, (_, i) => {
    const turn = (i / count) * Math.PI * 2;
    return [Math.sin(turn) * far(i), Math.cos(turn) * far(i)];
  });
}

function heart(): Point[] {
  return Array.from({ length: 32 }, (_, i) => {
    const t = (i / 32) * Math.PI * 2;
    return [Math.sin(t) ** 3 * 0.95, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2.5) / 15.5];
  });
}

function leaf(): Point[] {
  const side = Array.from({ length: 11 }, (_, i): Point => [Math.sin((i / 10) * Math.PI) ** 0.9 * 0.42, 1 - i / 5]);
  return [...side, ...side.slice(1, -1).reverse().map(([x, y]): Point => [-x, y])];
}

/** The outline of a punch on the paper. It always points away from the middle, so that halves on a fold match. */
export function punchAt(punch: Punch, [x, y]: Point, size: number): Point[] {
  const turn = Math.atan2(x, y);
  return PUNCHES[punch].map(([px, py]) => [
    Math.round(x + (px * Math.cos(turn) + py * Math.sin(turn)) * size),
    Math.round(y + (py * Math.cos(turn) - px * Math.sin(turn)) * size),
  ]);
}

const polar = (turn: number, far: number): Point => [Math.sin(turn) * far, Math.cos(turn) * far];

/** Grow an outline about its own middle. */
function swell(path: readonly Point[], by: number): Point[] {
  const x = path.reduce((sum, point) => sum + point[0], 0) / path.length;
  const y = path.reduce((sum, point) => sum + point[1], 0) / path.length;
  return path.map((point) => [x + (point[0] - x) * by, y + (point[1] - y) * by]);
}

function idea(sheet: Sheet, random: () => number): Point[] {
  const half = halfAngle(sheet.folds);
  const side = random() < 0.5 ? -1 : 1;
  const far = 190 + random() * 700;
  const across = far * half;
  const kind = random();
  if (sheet.cuts === 0 || kind < 0.16) {
    // Shape the rim: a point, a dip or a slope.
    const at = (random() * 1.6 - 0.8) * half;
    const deep = RIM - 60 - random() * 190;
    const edge = RIM - random() * 160;
    return [polar(-half * 1.6, edge), polar(-half, edge), polar(at, random() < 0.5 ? deep : RIM - 8), polar(half, deep + 40), polar(half * 1.6, deep + 40)];
  }
  if (kind < 0.24) return punchAt('circle', [0, 0], 40 + random() * 70);
  if (kind < 0.76) {
    // Out of a fold, slanting like the arms of an ice crystal.
    const deep = across * (0.45 + random() * 0.85);
    const wide = 26 + random() * 75;
    const slant = (random() - 0.25) * 190;
    const edge = side * half;
    const inner = side * (half - deep / far);
    const path = [polar(edge * 1.25, far - wide), polar(edge, far - wide), polar(inner, far + slant), polar(edge, far + wide), polar(edge * 1.25, far + wide)];
    if (random() < 0.4) path.splice(2, 1, polar(inner * 1.03, far + slant - wide * 0.45), polar(inner, far + slant + wide * 0.3));
    return path;
  }
  const names = Object.keys(PUNCHES) as Punch[];
  const punch = names[Math.floor(random() * names.length)]!;
  const place = random() < 0.35 ? side * half : (random() - 0.5) * half * 0.7;
  return punchAt(punch, polar(place, far), Math.min(34 + random() * 60, across * 0.5));
}

/** A cut that suits the paper as it is, or null when there is little left to cut. */
export function suggest(sheet: Sheet, random: () => number = Math.random): Point[] | null {
  const before = areaOf(sheet.paper);
  const whole = (halfAngle(sheet.folds) * RIM * RIM);
  if (before < whole * 0.42) return null;
  for (let tries = 0; tries < 60; tries++) {
    const path = idea(sheet, random);
    // Try it a little larger on a copy. If that falls apart or joins another hole, this one is too close.
    const roomy = sheet.copy();
    const result = roomy.cut(swell(path, 1.3));
    if (!result.ok || result.fallen.length !== 1) continue;
    const loss = before - areaOf(result.paper);
    if (loss > whole * 0.17 || loss < whole * 0.004) continue;
    if (sheet.copy().cut(path).ok) return path;
  }
  return null;
}
