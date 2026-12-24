import type { Pen } from './ink';
import { chance } from './ink';

/** A snowflake’s shape. No two seeds are alike, near enough. */
export interface Flake {
  /** Pairs of side branches on each arm: how far along, how long. */
  readonly sides: readonly (readonly [at: number, long: number])[];
  readonly heart: 'none' | 'hexagon' | 'star' | 'ring';
  readonly tip: 'plain' | 'dot' | 'fork' | 'diamond';
}
const HEARTS = ['none', 'hexagon', 'star', 'ring'] as const;
const TIPS = ['plain', 'dot', 'fork', 'diamond'] as const;

export function makeFlake(seed: number): Flake {
  const roll = (n: number) => chance(seed * 7.13 + n);
  const count = 1 + Math.floor(roll(1) * 3);
  return {
    sides: Array.from({ length: count }, (_, i) => [0.3 + ((i + roll(10 + i) * 0.5) / count) * 0.6, 0.14 + roll(20 + i) * 0.26] as const),
    heart: HEARTS[Math.floor(roll(2) * 4)]!,
    tip: TIPS[Math.floor(roll(3) * 4)]!,
  };
}
/** In words, for anybody who can’t see it. */
export const describe = (flake: Flake): string =>
  `${['one', 'two', 'three'][flake.sides.length - 1]} ${flake.sides.length === 1 ? 'branch' : 'branches'} an arm, ${flake.tip} tips, ${flake.heart === 'none' ? 'nothing' : `a ${flake.heart}`} in the middle`;

/** Several snowflakes that can be told apart, of which two are the same. Returns which shape each is. */
export function matching(count: number, random: () => number): { flakes: Flake[]; pair: [number, number] } {
  const flakes: Flake[] = [];
  const looks = new Set<string>();
  while (flakes.length < count - 1) {
    const flake = makeFlake(random() * 1000);
    // Different in words as well as to look at.
    if (looks.has(describe(flake))) continue;
    looks.add(describe(flake));
    flakes.push(flake);
  }
  const one = Math.floor(random() * flakes.length);
  const two = Math.floor(random() * count);
  flakes.splice(two, 0, flakes[one]!);
  return { flakes, pair: [one < two ? one : one + 1, two] };
}

export function drawFlake(pen: Pen, flake: Flake, x: number, y: number, r: number, turn: number, colour: string, wide = 0.09): void {
  pen.save();
  pen.translate(x, y);
  pen.rotate(turn);
  pen.scale(r, r);
  pen.strokeStyle = pen.fillStyle = colour;
  pen.lineWidth = wide;
  pen.lineCap = pen.lineJoin = 'round';
  for (let arm = 0; arm < 6; arm++) {
    pen.beginPath();
    pen.moveTo(0, 0);
    pen.lineTo(0, -0.92);
    for (const [at, long] of flake.sides) {
      pen.moveTo(-long * 0.87, -at - long * 0.5);
      pen.lineTo(0, -at);
      pen.lineTo(long * 0.87, -at - long * 0.5);
    }
    if (flake.tip === 'fork') {
      pen.moveTo(-0.13, -1);
      pen.lineTo(0, -0.84);
      pen.lineTo(0.13, -1);
    }
    pen.stroke();
    if (flake.tip === 'dot' || flake.tip === 'diamond') {
      pen.beginPath();
      if (flake.tip === 'dot') pen.arc(0, -0.93, 0.1, 0, Math.PI * 2);
      else for (const [dx, dy] of [[0, -1.1], [0.11, -0.93], [0, -0.76], [-0.11, -0.93]] as const) pen.lineTo(dx, dy);
      pen.fill();
    }
    pen.rotate(Math.PI / 3);
  }
  if (flake.heart === 'ring') {
    pen.beginPath();
    pen.arc(0, 0, 0.24, 0, Math.PI * 2);
    pen.stroke();
  } else if (flake.heart !== 'none') {
    pen.beginPath();
    for (let i = 0; i < 12; i++) {
      const far = flake.heart === 'hexagon' ? (i % 2 ? 0.2 : 0.23) : i % 2 ? 0.12 : 0.34;
      pen.lineTo(Math.sin((i * Math.PI) / 6) * far, Math.cos((i * Math.PI) / 6) * far);
    }
    pen.fill();
  }
  pen.restore();
}
