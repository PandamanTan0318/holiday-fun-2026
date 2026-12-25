/** The New Year's fireworks: one shell for each page, and the picture it bursts into. */

export interface Star {
  /** Where it ends up. The burst reaches from -1 to 1 both ways, and `y` is downwards. */
  readonly x: number;
  readonly y: number;
  readonly colour: string;
  /** 1 is an ordinary star. */
  readonly size: number;
}

/** `count` stars round a circle. `turn` is in whole turns, clockwise from the top. */
export function ring(count: number, radius: number, colour: string, size = 1, turn = 0): Star[] {
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / count + turn) * Math.PI * 2;
    return { x: Math.sin(angle) * radius, y: -Math.cos(angle) * radius, colour, size };
  });
}

/** Stars evenly along a path of `[x, y]` corners, both ends included. */
export function path(corners: readonly (readonly [number, number])[], count: number, colour: string, size = 1): Star[] {
  const lengths = corners.slice(1).map(([x, y], i) => Math.hypot(x - corners[i]![0], y - corners[i]![1]));
  const whole = lengths.reduce((sum, length) => sum + length, 0);
  return Array.from({ length: count }, (_, n) => {
    let along = (n / Math.max(1, count - 1)) * whole;
    let leg = 0;
    while (leg < lengths.length - 1 && along > lengths[leg]!) along -= lengths[leg++]!;
    const [x0, y0] = corners[leg]!;
    const [x1, y1] = corners[leg + 1]!;
    const part = lengths[leg] ? Math.min(1, along / lengths[leg]!) : 0;
    return { x: x0 + (x1 - x0) * part, y: y0 + (y1 - y0) * part, colour, size };
  });
}

/** Stars all over the inside of a shape, `gap` apart. */
export function fill(corners: readonly (readonly [number, number])[], gap: number, colour: string, size = 1): Star[] {
  const inside = (x: number, y: number): boolean =>
    corners.reduce((odd, [x0, y0], i) => {
      const [x1, y1] = corners[(i + 1) % corners.length]!;
      return y0 > y !== y1 > y && x < x0 + ((y - y0) / (y1 - y0)) * (x1 - x0) ? !odd : odd;
    }, false);
  const stars: Star[] = [];
  for (let row = -Math.ceil(1 / gap); row * gap <= 1; row++) {
    for (let column = -Math.ceil(1 / gap); column * gap <= 1; column++) {
      const [x, y] = [(column + (row % 2 ? 0.5 : 0)) * gap, row * gap];
      if (inside(x, y)) stars.push({ x, y, colour, size });
    }
  }
  return stars;
}

/** By the `id` of the link in index.html. A link with none gets a plain round one. */
export const SHELLS: Readonly<Record<string, readonly Star[]>> = {
  // A clock, with the second hand ten seconds short.
  'second-hand': [
    ...ring(48, 0.97, '#ffc93c'),
    ...ring(12, 0.79, '#fff6e3', 1.35),
    ...path([[0, 0], [0, -0.4]], 7, '#ff6b5e', 1.1),
    ...path([[0, 0], [-0.06, -0.6]], 10, '#8fb8ff', 1.1),
    ...path([[0.13, 0.08], [-0.53, -0.31]], 14, '#ffffff', 0.9),
    ...ring(7, 0.09, '#ffc93c', 0.9),
  ],
  // A tin horseshoe, with a flame in it.
  'tin-omens': [
    ...path([[-0.42, 0.86], [-0.72, 0.42], [-0.8, -0.1], [-0.6, -0.6], [-0.22, -0.88], [0.22, -0.88], [0.6, -0.6], [0.8, -0.1], [0.72, 0.42], [0.42, 0.86]], 40, '#d5e2f2'),
    ...path([[-0.24, 0.72], [-0.49, 0.34], [-0.55, -0.08], [-0.42, -0.42], [-0.15, -0.62], [0.15, -0.62], [0.42, -0.42], [0.55, -0.08], [0.49, 0.34], [0.24, 0.72]], 28, '#9fb4d6', 0.9),
    ...fill([[0, -0.38], [0.14, -0.1], [0.2, 0.12], [0.13, 0.32], [0, 0.38], [-0.13, 0.32], [-0.2, 0.12], [-0.12, -0.06]], 0.085, '#ffb347', 1.1),
  ],
  // A camera, with its flash going off.
  'everybody-in': [
    ...path([[-0.9, -0.36], [-0.42, -0.36], [-0.28, -0.6], [0.28, -0.6], [0.42, -0.36], [0.9, -0.36], [0.9, 0.62], [-0.9, 0.62], [-0.9, -0.36]], 52, '#ffcf4d'),
    ...ring(24, 0.36, '#f4f0ff').map((star) => ({ ...star, y: star.y + 0.12 })),
    ...ring(12, 0.18, '#8fd0ff', 1.1).map((star) => ({ ...star, y: star.y + 0.12 })),
    ...ring(6, 0.1, '#ffffff', 1.2).map((star) => ({ x: star.x + 0.6, y: star.y - 0.78, colour: star.colour, size: star.size })),
    { x: 0.6, y: -0.78, colour: '#ffffff', size: 1.7 },
  ],
  // A toy on a keyring, with a small face on its screen.
  'grow-up-so-fast': [
    ...ring(40, 1, '#ff6f96').map((star) => ({ ...star, y: star.y * 0.86 + 0.1 })),
    ...ring(8, 0.09, '#eef2ff', 0.7).map((star) => ({ ...star, y: star.y - 0.87 })),
    ...path([[-0.5, -0.42], [0.5, -0.42], [0.5, 0.34], [-0.5, 0.34], [-0.5, -0.42]], 38, '#ffd23f'),
    ...path([[-0.2, -0.24], [-0.2, -0.08]], 3, '#d6ff9e'),
    ...path([[0.2, -0.24], [0.2, -0.08]], 3, '#d6ff9e'),
    ...path([[-0.24, 0.06], [-0.12, 0.16], [0.12, 0.16], [0.24, 0.06]], 8, '#d6ff9e'),
    { x: -0.32, y: 0.58, colour: '#6fd6ff', size: 2 },
    { x: 0, y: 0.66, colour: '#ffd23f', size: 2 },
    { x: 0.32, y: 0.58, colour: '#8fe57f', size: 2 },
  ],
  // A picture that’s only clear in one corner.
  'new-years-resolution': [
    ...path([[-0.8, -0.8], [0.8, -0.8], [0.8, 0.8], [-0.8, 0.8], [-0.8, -0.8]], 64, '#ffffff'),
    ...path([[0, -0.7], [0, 0.7]], 14, '#ffffff', 0.8),
    ...path([[-0.7, 0], [0.7, 0]], 14, '#ffffff', 0.8),
    { x: -0.4, y: -0.4, colour: '#5b7dff', size: 4 },
    { x: -0.4, y: 0.4, colour: '#ff6a5c', size: 4 },
    ...[0.2, 0.6].flatMap((x) => [-0.6, -0.2].map((y) => ({ x, y, colour: '#ffd23e', size: 2.4 }))),
    ...[0.12, 0.31, 0.5, 0.69].flatMap((x, i) => [0.12, 0.31, 0.5, 0.69].map((y, j) => ({ x, y, colour: ['#7ef0a8', '#5fd4ff', '#ff8fd0', '#ffd23e'][(i + j) % 4]!, size: 1.3 }))),
  ].map((star) => ({ ...star, x: star.x * 0.95, y: star.y * 0.95 })),
  // Somebody in a paper hat. It’ll come to you.
  'auld-acquaintance': [
    ...ring(38, 0.72, '#ffc79a').filter((star) => star.y > -0.42).map((star) => ({ ...star, y: star.y + 0.3 })),
    ...path([[-0.62, -0.18], [-0.7, -0.78], [-0.34, -0.44], [0, -0.96], [0.34, -0.44], [0.7, -0.78], [0.62, -0.18], [-0.62, -0.18]], 48, '#c58bff'),
    ...path([[-0.24, 0.12], [-0.17, -0.02], [0, -0.06], [0.18, 0], [0.25, 0.14], [0.17, 0.3], [0.02, 0.4], [0, 0.56]], 17, '#ffcf5e', 1.2),
    { x: 0, y: 0.76, colour: '#ffcf5e', size: 2.2 },
  ].map((star) => ({ ...star, x: star.x * 0.86, y: star.y * 0.86 - 0.14 })),
  // A stork with a bundle, over the edge of the world.
  'midnight-somewhere': [
    ...fill([[-0.45, -0.06], [-0.62, -0.5], [-0.46, -0.92], [-0.16, -0.62], [0.02, -0.12], [0.16, 0], [0.02, 0.14], [-0.3, 0.16], [-0.5, 0.08]], 0.098, '#ffffff'),
    ...path([[0.12, -0.02], [0.28, -0.08], [0.32, -0.24], [0.36, -0.38]], 7, '#ffffff', 1.2),
    ...ring(5, 0.06, '#ffffff', 1, 0.1).map((star) => ({ ...star, x: star.x + 0.38, y: star.y - 0.42 })),
    ...path([[0.5, -0.4], [0.8, -0.3]], 6, '#ff8a3c'),
    ...path([[-0.5, 0.1], [-0.86, 0.24]], 6, '#ff8a3c'),
    ...fill([[0.78, -0.26], [0.9, 0.02], [0.86, 0.18], [0.72, 0.24], [0.6, 0.18], [0.62, 0]], 0.082, '#ff8fbe'),
    ...path([[-0.8, 0.62], [-0.56, 0.5], [-0.28, 0.43], [0, 0.4], [0.28, 0.43], [0.56, 0.5], [0.8, 0.62]], 26, '#8fd6e8'),
    ...fill([[-0.42, 0.5], [-0.06, 0.48], [-0.12, 0.7], [-0.34, 0.76]], 0.1, '#8fe3a0'),
    ...fill([[0.16, 0.52], [0.46, 0.56], [0.42, 0.78], [0.2, 0.74]], 0.1, '#8fe3a0'),
  ],
  // A rubber stamp's mark, come down a bit crooked, with a tick in it.
  'ministry-of-resolutions': [
    ...path([[-0.93, -0.3], [0.72, -0.62], [0.93, 0.3], [-0.72, 0.62], [-0.93, -0.3]], 52, '#ff6a55', 1.1),
    ...path([[-0.79, -0.2], [0.62, -0.47], [0.79, 0.2], [-0.62, 0.47], [-0.79, -0.2]], 38, '#ffb3a3', 0.7),
    ...path([[-0.32, 0.02], [-0.06, 0.26], [0.34, -0.3]], 15, '#8fe3a0', 1.5),
    ...path([[-0.38, 0.06], [-0.06, 0.36], [0.4, -0.28]], 13, '#d8ffd9', 0.9),
  ],
  // A firework of a firework: a rocket, on its way.
  'stand-well-back': [
    ...fill([[-0.24, -0.4], [0.24, -0.4], [0.24, 0.22], [-0.24, 0.22]], 0.105, '#ff4d42', 1.1),
    ...path([[-0.24, -0.24], [0.24, -0.24]], 6, '#ffd23f', 1.4),
    ...path([[-0.24, 0.08], [0.24, 0.08]], 6, '#ffd23f', 1.4),
    ...fill([[-0.38, -0.42], [0, -0.96], [0.38, -0.42]], 0.105, '#6fd6ff', 1.1),
    ...path([[0.32, -0.3], [0.32, 0.92]], 15, '#ffcf96', 0.8),
    ...path([[-0.08, 0.32], [-0.14, 0.6], [-0.28, 0.9]], 8, '#ffb13d', 1.2),
    ...path([[0.02, 0.34], [0, 0.66], [-0.04, 0.98]], 8, '#fff1b8', 1.3),
    ...path([[0.1, 0.32], [0.14, 0.56], [0.18, 0.8]], 7, '#ffb13d', 1.2),
    ...path([[-0.18, 0.34], [-0.36, 0.56], [-0.6, 0.72]], 7, '#ff8f4a'),
  ],
  // A boot with a tartan top, coming down.
  'best-foot-forward': [
    ...fill([[-0.42, -0.5], [0.12, -0.5], [0.14, 0.02], [0.62, 0.14], [0.84, 0.34], [0.86, 0.46], [-0.42, 0.46]], 0.105, '#6fb8ff', 1.05),
    ...path([[-0.46, 0.58], [0.9, 0.58]], 15, '#ffb13d', 1.3),
    ...path([[-0.46, -0.64], [0.16, -0.64]], 8, '#ff4d42', 1.4),
    ...path([[-0.46, -0.78], [0.16, -0.78]], 8, '#8fe3a0', 1.4),
    ...path([[-0.46, -0.92], [0.16, -0.92]], 8, '#ff4d42', 1.4),
    ...path([[0.22, -0.32], [0.4, -0.38]], 3, '#ffffff'),
    ...path([[0.22, -0.14], [0.42, -0.16]], 3, '#ffffff'),
    ...path([[-0.6, 0.8], [-0.4, 0.88], [-0.2, 0.8], [0, 0.88], [0.2, 0.8], [0.4, 0.88], [0.6, 0.8]], 18, '#eef2ff', 0.8),
  ],
};

export const PLAIN: readonly Star[] = [
  ...ring(30, 0.95, '#ffd66e'),
  ...ring(22, 0.68, '#ff8f6b', 1, 0.02),
  ...ring(14, 0.4, '#fff1d8'),
  ...ring(6, 0.16, '#ffd66e'),
];

/** Seconds from one launch to the next. */
export const ROUND = 9;
const RISE = 1.1;
const OPEN = 1;
const FADE_AT = 6.8;
const FADE = 1.5;

export interface Moment {
  /** How far up the rocket is, from 0 to 1. */
  readonly rise: number;
  /** How far open the burst is, from 0 to 1. */
  readonly open: number;
  /** How bright, from 0 to 1. */
  readonly glow: number;
  /** Seconds since it burst, for falling. */
  readonly age: number;
}

/** What a firework looks like so many seconds after its launch. */
export function moment(time: number): Moment {
  if (time < RISE) {
    const left = 1 - Math.max(0, time) / RISE;
    return { rise: 1 - left * left, open: 0, glow: time < 0 ? 0 : 1, age: 0 };
  }
  const age = time - RISE;
  const left = Math.max(0, 1 - age / OPEN);
  return { rise: 1, open: 1 - left ** 4, glow: Math.max(0, Math.min(1, 1 - (time - FADE_AT) / FADE)), age };
}

/** The clock of one firework. While somebody is pointing at it, it stays open. */
export class Fuse {
  lively = false;
  constructor(public time: number) {}

  advance(seconds: number): void {
    this.time += seconds;
    if (this.lively && this.time > FADE_AT) this.time = this.time < FADE_AT + 0.4 ? FADE_AT : 0;
    if (this.time > ROUND) this.time -= ROUND;
  }
}

/** Fully open, for when nothing should move. */
export const STILL = 3;
