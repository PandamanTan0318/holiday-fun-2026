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

/** By the `id` of the link in index.html. A link with none gets a plain round one. */
export const SHELLS: Readonly<Record<string, readonly Star[]>> = {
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
