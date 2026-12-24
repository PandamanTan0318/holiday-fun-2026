/** A putt, and how many steps after the start of a hole it is played. */
export interface Ace {
  readonly wait: number;
  readonly angle: number;
  readonly power: number;
}

/** How the partridge does each hole in one. The tests play them all. */
export const ACES: readonly Ace[] = [
  { wait: 472, angle: -0.649, power: 0.95 },
  { wait: 433, angle: -0.385, power: 0.89 },
  { wait: 257, angle: 1.244, power: 0.72 },
  { wait: 476, angle: -0.204, power: 0.94 },
  { wait: 279, angle: -0.106, power: 0.33 },
  { wait: 630, angle: 0.124, power: 0.88 },
  { wait: 300, angle: 0.145, power: 0.84 },
  { wait: 247, angle: 0.347, power: 0.9 },
  { wait: 270, angle: -0.071, power: 0.99 },
  { wait: 427, angle: 0.085, power: 0.92 },
  { wait: 268, angle: -1.05, power: 0.83 },
  { wait: 461, angle: -0.659, power: 0.93 },
  { wait: 300, angle: 0.1, power: 0.62 },
];
