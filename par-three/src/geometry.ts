export interface Vec {
  readonly x: number;
  readonly y: number;
}

export const TAU = Math.PI * 2;
export const at = (x: number, y: number): Vec => ({ x, y });
export const gap = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y);
export const clamp = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value));
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
/** The point `t` of the way from `a` to `b`. */
export const between = (a: Vec, b: Vec, t: number): Vec => at(mix(a.x, b.x, t), mix(a.y, b.y, t));
/** `a` in the direction of `angle`, `length` away. */
export const along = (a: Vec, angle: number, length: number): Vec => at(a.x + Math.cos(angle) * length, a.y + Math.sin(angle) * length);

export function inside(point: Vec, shape: readonly Vec[]): boolean {
  let within = false;
  for (let i = 0, j = shape.length - 1; i < shape.length; j = i++) {
    const a = shape[i]!;
    const b = shape[j]!;
    if (a.y > point.y !== b.y > point.y && point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x) within = !within;
  }
  return within;
}

/** The nearest point to `p` on the line from `a` to `b`. */
export function nearest(p: Vec, a: Vec, b: Vec): Vec {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = dx * dx + dy * dy;
  const t = length ? clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / length, 0, 1) : 0;
  return at(a.x + dx * t, a.y + dy * t);
}

/** A closed shape with its corners rounded off, by as much as each side has room for. */
export function rounded(radius: number, ...corners: readonly (readonly [x: number, y: number, radius?: number])[]): Vec[] {
  const points: Vec[] = [];
  corners.forEach(([x, y, own = radius], i) => {
    const corner = at(x, y);
    const [ax, ay] = corners[(i + corners.length - 1) % corners.length]!;
    const [bx, by] = corners[(i + 1) % corners.length]!;
    const before = at(ax, ay);
    const after = at(bx, by);
    const reach = Math.min(own, gap(corner, before) / 2, gap(corner, after) / 2);
    if (reach < 0.01) {
      points.push(corner);
      return;
    }
    const from = between(corner, before, reach / gap(corner, before));
    const to = between(corner, after, reach / gap(corner, after));
    const steps = Math.max(2, Math.ceil(reach / 2.5));
    for (let step = 0; step <= steps; step++) {
      const t = step / steps;
      points.push(between(between(from, corner, t), between(corner, to, t), t));
    }
  });
  return points;
}

export function oval(middle: Vec, rx: number, ry = rx, steps = 40): Vec[] {
  return Array.from({ length: steps }, (_, i) => at(middle.x + Math.cos((i / steps) * TAU) * rx, middle.y + Math.sin((i / steps) * TAU) * ry));
}

export const box = (left: number, top: number, right: number, bottom: number, radius = 0): Vec[] =>
  rounded(radius, [left, top], [right, top], [right, bottom], [left, bottom]);

/** A closed walk, and where along it a distance gets you. */
export class Lap {
  readonly length: number;
  private readonly marks: number[] = [];

  constructor(private readonly points: readonly Vec[]) {
    let length = 0;
    points.forEach((point, i) => {
      this.marks.push(length);
      length += gap(point, points[(i + 1) % points.length]!);
    });
    this.length = length;
  }

  at(distance: number): Vec {
    const left = ((distance % this.length) + this.length) % this.length;
    let i = this.marks.length - 1;
    while (this.marks[i]! > left) i--;
    const a = this.points[i]!;
    const b = this.points[(i + 1) % this.points.length]!;
    return between(a, b, (left - this.marks[i]!) / (gap(a, b) || 1));
  }
}
