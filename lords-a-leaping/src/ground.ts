/** The size of a dish, in the units everything is measured in. */
export const WIDE = 384;
export const HIGH = 216;

export const AIR = 0;
export const SOFT = 1;
export const GILT = 2;
/** Bread rolls hold you up, but nobody bangs their head on one. */
export const BREAD = 3;

export type Point = readonly [x: number, y: number];
/** A piece of the picture on a dish. Later ones go over earlier ones. */
export interface Shape {
  readonly points: readonly Point[];
  readonly kind: 'soft' | 'gilt' | 'hole';
}

export function box(x: number, y: number, right: number, bottom: number, kind: Shape['kind'] = 'soft'): Shape {
  return { points: [[x, y], [right, y], [right, bottom], [x, bottom]], kind };
}
export function round(x: number, y: number, wide: number, high: number, kind: Shape['kind'] = 'soft'): Shape {
  const points: Point[] = [];
  for (let i = 0; i < 40; i++) points.push([x + Math.cos((i / 40) * Math.PI * 2) * wide, y + Math.sin((i / 40) * Math.PI * 2) * high]);
  return { points, kind };
}
/** Corners joined up with a smooth line, for hills. */
export function hill(corners: readonly Point[], kind: Shape['kind'] = 'soft'): Shape {
  const points: Point[] = [];
  const last = corners.length - 1;
  for (let i = 0; i < last; i++) {
    const [from, to] = [corners[i]!, corners[i + 1]!];
    for (let step = 0; step < 10; step++) {
      const along = step / 10;
      const ease = along * along * (3 - 2 * along);
      points.push([from[0] + (to[0] - from[0]) * along, from[1] + (to[1] - from[1]) * ease]);
    }
  }
  points.push(corners[last]!);
  return { points: [...points, [corners[last]![0], HIGH + 4], [corners[0]![0], HIGH + 4]], kind };
}

function inside(points: readonly Point[], x: number, y: number): boolean {
  let within = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [ax, ay] = points[i]!;
    const [bx, by] = points[j]!;
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) within = !within;
  }
  return within;
}

/** What’s solid, square by square. */
export class Ground {
  readonly cells = new Uint8Array(WIDE * HIGH);
  constructor(shapes: readonly Shape[]) {
    for (const { points, kind } of shapes) {
      const xs = points.map(([x]) => x);
      const ys = points.map(([, y]) => y);
      const value = kind === 'soft' ? SOFT : kind === 'gilt' ? GILT : AIR;
      for (let y = Math.max(0, Math.floor(Math.min(...ys))); y < Math.min(HIGH, Math.max(...ys)); y++) {
        for (let x = Math.max(0, Math.floor(Math.min(...xs))); x < Math.min(WIDE, Math.max(...xs)); x++) {
          if (inside(points, x + 0.5, y + 0.5)) this.cells[y * WIDE + x] = value;
        }
      }
    }
  }
  /** The sides of the dish are as good as walls. Above it and below it there’s nothing. */
  at(x: number, y: number): number {
    x = Math.floor(x);
    y = Math.floor(y);
    if (x < 0 || x >= WIDE) return GILT;
    return y < 0 || y >= HIGH ? AIR : this.cells[y * WIDE + x]!;
  }
  /** Something to stand on. */
  floor(x: number, y: number): boolean {
    return this.at(x, y) !== AIR;
  }
  /** Something to walk into. */
  wall(x: number, y: number): boolean {
    const what = this.at(x, y);
    return what === SOFT || what === GILT;
  }
  /** Takes away a square or a disc of anything that isn’t gilded. */
  clear(left: number, top: number, right: number, bottom: number, circle = false): void {
    const [cx, cy, r] = [(left + right) / 2, (top + bottom) / 2, (right - left) / 2];
    for (let y = Math.max(0, Math.floor(top)); y < Math.min(HIGH, bottom); y++) {
      for (let x = Math.max(0, Math.floor(left)); x < Math.min(WIDE, right); x++) {
        if (circle && (x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 > r * r) continue;
        if (this.cells[y * WIDE + x] !== GILT) this.cells[y * WIDE + x] = AIR;
      }
    }
  }
  bake(left: number, top: number, right: number, bottom: number): void {
    for (let y = Math.max(0, top); y < Math.min(HIGH, bottom); y++) {
      for (let x = Math.max(0, left); x < Math.min(WIDE, right); x++) {
        if (this.cells[y * WIDE + x] === AIR) this.cells[y * WIDE + x] = BREAD;
      }
    }
  }
}
