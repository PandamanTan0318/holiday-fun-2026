/** Flat geometry for wires and the clips that hold them. */
export interface Point {
  readonly x: number;
  readonly y: number;
}

/** A wire, from one clip to another. */
export type Wire = readonly [number, number];

const turn = (a: Point, b: Point, c: Point): number => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);

/** Where two wires cross through each other, or null. Touching ends do not count. */
export function crossing(a: Point, b: Point, c: Point, d: Point): Point | null {
  const [s, t] = [turn(c, d, a), turn(c, d, b)];
  if (s * t >= 0 || turn(a, b, c) * turn(a, b, d) >= 0) return null;
  const along = s / (s - t);
  return { x: a.x + (b.x - a.x) * along, y: a.y + (b.y - a.y) * along };
}

/** The distance from `p` to the nearest point of the wire from `a` to `b`. */
export function distanceToWire(p: Point, a: Point, b: Point): number {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const length = dx * dx + dy * dy;
  const along = length === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / length));
  return Math.hypot(p.x - a.x - dx * along, p.y - a.y - dy * along);
}

export interface Tangles {
  /** Which wires are caught on something. */
  readonly wires: boolean[];
  /** Where they are caught. */
  readonly knots: Point[];
}

/**
 * A wire is tangled if another crosses it, or if it runs under a clip that is
 * not one of its own two. A clip under a wire catches its own wires too, so
 * that nothing can be hidden by lying one wire along another.
 */
export function tangles(clips: readonly Point[], wires: readonly Wire[], clearance: number): Tangles {
  const caught = wires.map(() => false);
  const knots: Point[] = [];
  wires.forEach(([a, b], i) => {
    for (let j = i + 1; j < wires.length; j++) {
      const [c, d] = wires[j]!;
      if (a === c || a === d || b === c || b === d) continue;
      const at = crossing(clips[a]!, clips[b]!, clips[c]!, clips[d]!);
      if (!at) continue;
      caught[i] = caught[j] = true;
      knots.push(at);
    }
    clips.forEach((clip, v) => {
      if (v === a || v === b || distanceToWire(clip, clips[a]!, clips[b]!) >= clearance) return;
      caught[i] = true;
      wires.forEach(([c, d], j) => {
        if (c === v || d === v) caught[j] = true;
      });
      knots.push(clip);
    });
  });
  return { wires: caught, knots };
}
