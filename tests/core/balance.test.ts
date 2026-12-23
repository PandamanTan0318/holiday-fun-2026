import { describe, expect, it } from 'vitest';
import { hasty, jumper, patient, play, type Bot } from '../helpers/play';
import { seeds } from '../helpers/random';

describe('push your luck', () => {
  const average = (bot: Bot) =>
    seeds(100).reduce((sum, seed) => sum + play(bot, 60, seed).score, 0) / 100;

  it('makes patience outscore hopping, and hopping outscore button mashing', () => {
    const mashing = average(() => true);
    const early = average(hasty(15));
    const jumping = average(jumper);
    const waiting = average(patient);
    expect(early).toBeGreaterThan(mashing);
    expect(jumping).toBeGreaterThan(early);
    expect(waiting).toBeGreaterThan(jumping);
  });

  it('ends a run that never presses, or only mashes', () => {
    for (const seed of seeds(100)) {
      expect(play(() => false, 120, seed).wreck, `seed ${seed}`).not.toBeNull();
      expect(play(() => true, 120, seed).wreck, `mashing, seed ${seed}`).not.toBeNull();
    }
  });
});
