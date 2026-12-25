/** Flat shapes, for shadows. `x` goes right and `y` goes down, and each is about 2 tall. */
export type Shape = (x: number, y: number) => boolean;
type Dot = readonly [x: number, y: number];

/** An ellipse, turned clockwise by `turn` radians. */
export function disc(cx: number, cy: number, rx: number, ry = rx, turn = 0): Shape {
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  return (x, y) => {
    const [dx, dy] = [x - cx, y - cy];
    return ((dx * cos + dy * sin) / rx) ** 2 + ((dy * cos - dx * sin) / ry) ** 2 <= 1;
  };
}

export const poly = (...dots: readonly Dot[]): Shape => (x, y) => {
  let inside = false;
  for (let i = 0, j = dots.length - 1; i < dots.length; j = i++) {
    const [[ax, ay], [bx, by]] = [dots[i]!, dots[j]!];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  }
  return inside;
};

/** A thick line through some dots, that may get thicker or thinner on its way. */
export const line = (wide: number, last: number, ...dots: readonly Dot[]): Shape => (x, y) =>
  dots.slice(1).some(([bx, by], i) => {
    const [ax, ay] = dots[i]!;
    const along = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1)));
    const reach = (wide + (last - wide) * ((i + along) / (dots.length - 1))) / 2;
    return Math.hypot(x - ax - (bx - ax) * along, y - ay - (by - ay) * along) <= reach;
  });

export const all = (...shapes: readonly Shape[]): Shape => (x, y) => shapes.some((shape) => shape(x, y));
export const less = (shape: Shape, ...holes: readonly Shape[]): Shape => (x, y) => shape(x, y) && !holes.some((hole) => hole(x, y));
export const both = (a: Shape, b: Shape): Shape => (x, y) => a(x, y) && b(x, y);
/** The same again on the other side. */
export const mirror = (shape: Shape): Shape => (x, y) => shape(x, y) || shape(-x, y);

const above = (at: number): Shape => (_, y) => y < at;

export const SHAPES = {
  duck: all(disc(0.1, 0.4, 0.95, 0.58), disc(-0.55, -0.52, 0.42), line(0.5, 0.7, [-0.5, -0.4], [-0.45, 0.25]), poly([-0.85, -0.72], [-1.42, -0.44], [-0.85, -0.3]), poly([0.7, 0.35], [1.35, -0.28], [1.0, 0.6])),
  cat: all(disc(-0.05, 0.5, 0.52, 0.58), line(0.62, 0.8, [-0.18, -0.2], [-0.1, 0.4]), disc(-0.26, -0.42, 0.44, 0.36), poly([-0.68, -0.45], [-0.66, -1.02], [-0.26, -0.7]), poly([0.16, -0.45], [0.14, -1.02], [-0.26, -0.7]), line(0.2, 0.16, [0.3, 0.95], [0.85, 0.9], [1.0, 0.5], [0.8, 0.2]), line(0.26, 0.26, [-0.4, 0.4], [-0.4, 0.97])),
  boat: all(poly([-1.15, 0.45], [1.25, 0.45], [0.85, 0.98], [-0.75, 0.98]), line(0.13, 0.13, [0, -1], [0, 0.6]), poly([0.04, -0.92], [1.02, 0.24], [0.04, 0.24]), poly([-0.04, -0.62], [-0.85, 0.24], [-0.04, 0.24])),
  key: all(less(disc(0, -0.6, 0.44), disc(0, -0.6, 0.2)), line(0.22, 0.22, [0, -0.2], [0, 0.92]), line(0.2, 0.2, [0, 0.86], [0.46, 0.86]), line(0.2, 0.2, [0, 0.5], [0.36, 0.5])),
  heart: all(disc(-0.46, -0.42, 0.53), disc(0.46, -0.42, 0.53), poly([-0.91, -0.14], [0, 1], [0.91, -0.14], [0, -0.6])),
  fish: all(disc(-0.25, 0, 0.98, 0.56), poly([0.45, 0], [1.3, -0.72], [1.1, 0], [1.3, 0.72]), poly([-0.5, -0.4], [0.05, -0.86], [0.35, -0.35]), poly([-0.3, 0.45], [0.05, 0.8], [0.2, 0.4])),
  anchor: all(less(disc(0, -0.78, 0.24), disc(0, -0.78, 0.1)), line(0.2, 0.2, [0, -0.6], [0, 0.9]), line(0.18, 0.18, [-0.46, -0.36], [0.46, -0.36]), less(both(disc(0, 0.2, 0.84, 0.8), (_, y) => y > 0.24), disc(0, 0.08, 0.6, 0.62)), poly([-0.98, 0.42], [-0.76, -0.02], [-0.5, 0.42]), poly([0.98, 0.42], [0.76, -0.02], [0.5, 0.42])),
  teapot: all(disc(0, 0.3, 0.72, 0.64), poly([-0.45, 0.8], [0.45, 0.8], [0.5, 0.98], [-0.5, 0.98]), both(disc(0, -0.2, 0.45, 0.32), above(-0.2)), disc(0, -0.6, 0.13), line(0.36, 0.17, [-0.55, 0.45], [-0.95, 0.15], [-1.2, -0.3]), less(disc(0.72, 0.22, 0.47, 0.44), disc(0.76, 0.22, 0.28, 0.26))),
  umbrella: all(less(both(disc(0, 0.02, 1.08, 0.86), above(0.02)), disc(-0.72, 0.1, 0.36, 0.2), disc(0, 0.1, 0.36, 0.2), disc(0.72, 0.1, 0.36, 0.2)), line(0.1, 0.1, [0, -1], [0, -0.8]), line(0.15, 0.15, [0, -0.1], [0, 0.78], [0.08, 0.9], [0.22, 0.93], [0.36, 0.86], [0.38, 0.7])),
  rabbit: all(disc(0.12, 0.5, 0.56, 0.5), disc(-0.38, -0.12, 0.35, 0.3), line(0.2, 0.17, [-0.32, -0.3], [-0.16, -0.92]), line(0.2, 0.17, [-0.2, -0.24], [0.14, -0.8]), disc(0.72, 0.5, 0.18), line(0.24, 0.24, [-0.3, 0.2], [-0.28, 0.9]), line(0.22, 0.22, [0.05, 0.92], [0.5, 0.92])),
  moose: all(disc(0.32, 0.12, 0.66, 0.36), line(0.52, 0.42, [-0.15, 0.0], [-0.62, -0.32]), line(0.36, 0.34, [-0.62, -0.36], [-1.02, 0.0]), line(0.12, 0.06, [-0.8, -0.05], [-0.68, 0.34]), poly([-0.62, -0.5], [-1.1, -0.72], [-1.12, -1], [-0.94, -0.84], [-0.86, -1], [-0.7, -0.84], [-0.58, -1], [-0.44, -0.8], [-0.24, -0.98], [-0.18, -0.66], [-0.5, -0.46]), line(0.17, 0.13, [-0.08, 0.3], [-0.14, 0.93]), line(0.17, 0.13, [0.12, 0.3], [0.1, 0.93]), line(0.18, 0.13, [0.72, 0.3], [0.66, 0.93]), line(0.2, 0.13, [0.86, 0.2], [0.94, 0.6], [0.88, 0.93])),
  house: all(poly([-0.72, -0.1], [0.72, -0.1], [0.72, 1], [0.16, 1], [0.16, 0.46], [-0.16, 0.46], [-0.16, 1], [-0.72, 1]), poly([-1.0, -0.06], [0, -0.92], [1.0, -0.06]), poly([0.38, -0.98], [0.62, -0.98], [0.62, -0.2], [0.38, -0.2])),
  snail: all(disc(0.2, 0.08, 0.76, 0.76), line(0.3, 0.12, [-0.55, 0.82], [0.4, 0.84], [1.25, 0.92]), line(0.34, 0.3, [-0.35, 0.82], [-0.85, 0.55], [-0.98, 0.05]), line(0.09, 0.09, [-0.95, 0.0], [-0.82, -0.6]), line(0.09, 0.09, [-1.02, 0.0], [-1.18, -0.55]), disc(-0.82, -0.62, 0.09), disc(-1.18, -0.57, 0.09)),
  boot: all(poly([-0.42, -1], [0.38, -1], [0.38, 0.55], [-0.4, 0.55]), disc(-0.62, 0.62, 0.5, 0.28), poly([-0.6, 0.35], [0.4, 0.3], [0.4, 0.8], [-0.62, 0.88]), poly([-1.1, 0.78], [0.42, 0.78], [0.42, 1], [0.05, 1], [-0.02, 0.9], [-1.06, 0.92])),
  crown: all(poly([-0.95, 0.9], [-1.12, -0.55], [-0.5, 0.12], [0, -0.82], [0.5, 0.12], [1.12, -0.55], [0.95, 0.9]), disc(0, -0.86, 0.14), disc(-1.12, -0.6, 0.13), disc(1.12, -0.6, 0.13)),
  mushroom: all(both(disc(0, 0.05, 1.05, 1.02), above(0.08)), disc(0, 0.06, 1.05, 0.13), line(0.42, 0.62, [0, 0.1], [0, 0.74])),
  spruce: all(poly([0, -1], [0.42, -0.42], [-0.42, -0.42]), poly([0, -0.7], [0.66, 0.1], [-0.66, 0.1]), poly([0, -0.3], [0.9, 0.7], [-0.9, 0.7]), line(0.24, 0.24, [0, 0.6], [0, 0.92])),
  swan: all(disc(0.28, 0.5, 0.86, 0.45), poly([0.55, 0.3], [1.3, -0.2], [1.08, 0.62]), line(0.34, 0.19, [-0.4, 0.5], [-0.72, 0.15], [-0.42, -0.3], [-0.38, -0.68], [-0.62, -0.84]), disc(-0.62, -0.8, 0.2, 0.17), poly([-0.7, -0.92], [-1.12, -0.62], [-0.66, -0.66])),
  guitar: all(disc(0, 0.62, 0.5, 0.4), disc(0, 0.1, 0.37, 0.32), line(0.17, 0.17, [0, 0.1], [0, -0.8]), poly([-0.17, -1], [0.17, -1], [0.13, -0.68], [-0.13, -0.68])),
  bear: all(disc(0, 0.28, 0.56, 0.66), disc(0, -0.55, 0.38, 0.35), disc(-0.31, -0.84, 0.16), disc(0.31, -0.84, 0.16), line(0.27, 0.24, [-0.42, -0.02], [-0.86, 0.28]), line(0.27, 0.24, [0.42, -0.02], [0.86, 0.28]), line(0.36, 0.34, [-0.28, 0.6], [-0.34, 0.85]), line(0.36, 0.34, [0.28, 0.6], [0.34, 0.85])),
  whale: all(both(disc(-0.25, 0.3, 1.0, 0.66), above(0.62)), line(0.6, 0.16, [0.4, 0.3], [0.95, 0.1], [1.16, -0.36]), poly([1.1, -0.28], [0.7, -0.62], [1.12, -0.5], [1.52, -0.72], [1.28, -0.26]), line(0.12, 0.1, [-0.45, -0.2], [-0.45, -0.72]), line(0.12, 0.1, [-0.45, -0.7], [-0.62, -0.94], [-0.86, -0.82]), line(0.12, 0.1, [-0.45, -0.7], [-0.28, -0.94], [-0.04, -0.82])),
  plane: all(line(0.26, 0.2, [0, -0.86], [0, 0.8]), poly([0, -0.4], [1.2, 0.3], [1.2, 0.48], [0, 0.16], [-1.2, 0.48], [-1.2, 0.3]), poly([0, 0.55], [0.48, 0.88], [0.48, 1], [0, 0.88], [-0.48, 1], [-0.48, 0.88]), disc(0, -0.84, 0.13, 0.16)),
  bell: all(poly([-0.42, -0.4], [0.42, -0.4], [0.5, 0.2], [0.88, 0.62], [-0.88, 0.62], [-0.5, 0.2]), both(disc(0, -0.4, 0.42, 0.4), above(-0.38)), less(disc(0, -0.84, 0.17), disc(0, -0.84, 0.06)), disc(0, 0.72, 0.24)),
  coffee: all(poly([-0.42, -0.62], [0.42, -0.62], [0.72, 0.98], [-0.72, 0.98]), both(disc(0, -0.62, 0.42, 0.24), above(-0.6)), disc(0, -0.9, 0.11), poly([-0.45, -0.5], [-1.0, -0.42], [-0.6, 0.2]), less(disc(0.62, 0.14, 0.46, 0.52), disc(0.66, 0.14, 0.27, 0.34))),
  // The two in the last horseshoe.
  suitcase: all(poly([-1.05, -0.45], [1.05, -0.45], [1.05, 0.95], [-1.05, 0.95]), line(0.16, 0.16, [-0.36, -0.42], [-0.36, -0.88], [0.36, -0.88], [0.36, -0.42])),
  chair: all(poly([-0.6, -1], [-0.38, -1], [-0.32, 0.1], [-0.55, 0.1]), line(0.2, 0.2, [-0.5, -0.88], [-0.38, -0.88]), poly([-0.6, 0.02], [0.62, 0.02], [0.62, 0.24], [-0.6, 0.24]), line(0.15, 0.13, [-0.46, 0.16], [-0.62, 0.93]), line(0.15, 0.13, [0.5, 0.16], [0.62, 0.93]), line(0.1, 0.1, [-0.52, 0.6], [0.54, 0.6])),
} satisfies Record<string, Shape>;

export type ShapeName = keyof typeof SHAPES;

/** Rows from top to bottom of every shadow. */
export const ROWS = 40;

/** A shape as a grid of squares, as tall as every other. */
export interface Tile {
  readonly wide: number;
  /** Row by row from the top. */
  readonly on: Uint8Array;
}

const tiles = new Map<ShapeName, Tile>();

export function tile(name: ShapeName): Tile {
  const kept = tiles.get(name);
  if (kept) return kept;
  const shape: Shape = SHAPES[name];
  // Where it is, found by looking.
  const FINE = 0.02;
  let [left, right, top, bottom] = [9, -9, 9, -9];
  for (let y = -1.3; y <= 1.3; y += FINE) for (let x = -1.8; x <= 1.8; x += FINE) if (shape(x, y)) {
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  const unit = (bottom - top) / ROWS;
  const wide = Math.max(1, Math.round((right - left) / unit));
  const on = new Uint8Array(wide * ROWS);
  for (let row = 0; row < ROWS; row++) for (let i = 0; i < wide; i++) {
    let hits = 0;
    for (const dy of [0.2, 0.5, 0.8]) for (const dx of [0.2, 0.5, 0.8]) if (shape(left + ((i + dx) / wide) * (right - left), top + (row + dy) * unit)) hits++;
    on[row * wide + i] = hits >= 4 ? 1 : 0;
  }
  const made = { wide, on };
  tiles.set(name, made);
  return made;
}
