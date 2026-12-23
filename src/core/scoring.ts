import type { Hazard } from './types';

/**
 * Points for bursting a snowball, before the combo. Quadratic, so one big
 * snowball is worth more than several small ones: that is the reason to wait.
 */
export function burstPoints(snow: number): number {
  return Math.round((snow * snow) / 10);
}

/** Points for crushing a rock, before the combo. */
export function crushPoints(rockHeight: number): number {
  return Math.round(rockHeight / 2);
}

/**
 * Whether a rolling snowball survives a hazard. A rock is crushed when it is no
 * taller than the snow under the panda's feet. Nothing rolls over a gap.
 */
export function canRollThrough(snow: number, hazard: Hazard): boolean {
  return hazard.kind === 'rock' && (hazard.crushed || hazard.height <= snow);
}

export type Medal = 'bronze' | 'silver' | 'gold' | 'panda';

/** Goals that stand in for winning, since the slope never ends. Best first. */
export const MEDALS: readonly { readonly medal: Medal; readonly score: number }[] = [
  { medal: 'panda', score: 10000 },
  { medal: 'gold', score: 5000 },
  { medal: 'silver', score: 2000 },
  { medal: 'bronze', score: 500 },
];

/** The best medal that a score earns, or null. */
export function medalFor(score: number): Medal | null {
  return MEDALS.find((goal) => score >= goal.score)?.medal ?? null;
}

/** The next medal to aim for, or null when the score has earned them all. */
export function nextMedal(score: number): { readonly medal: Medal; readonly score: number } | null {
  return MEDALS.filter((goal) => score < goal.score).at(-1) ?? null;
}
