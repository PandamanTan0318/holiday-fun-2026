/** Something that keeps its own place in a row of random numbers, so a saved night carries on the same. */
export interface Dice {
  dice: number;
}

/** The next number from 0 up to 1. (Mulberry32.) */
export function roll(at: Dice): number {
  at.dice = (at.dice + 0x6d2b79f5) | 0;
  let t = Math.imul(at.dice ^ (at.dice >>> 15), 1 | at.dice);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export const below = (at: Dice, count: number): number => Math.floor(roll(at) * count);

export function shuffle<T>(at: Dice, things: readonly T[]): T[] {
  const mixed = [...things];
  for (let i = mixed.length - 1; i > 0; i--) {
    const j = below(at, i + 1);
    [mixed[i], mixed[j]] = [mixed[j]!, mixed[i]!];
  }
  return mixed;
}

export const some = <T>(at: Dice, things: readonly T[], count: number): T[] => shuffle(at, things).slice(0, count);
