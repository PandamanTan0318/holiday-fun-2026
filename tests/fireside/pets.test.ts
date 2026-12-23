import { describe, expect, it } from 'vitest';
import { Pet, type Act } from '../../fireside/src/pets';
import { seeded } from '../../holiday/src/compose';

const HABITS = { asleep: ['twitch', 'dream'], awake: ['yawn'] } as const;
const wait = (pet: Pet, seconds: number): void => {
  for (let t = 0; t < seconds; t += 0.05) pet.advance(0.05);
};

describe('a pet', () => {
  it('starts asleep, wakes when petted, and nods off again', () => {
    const pet = new Pet(HABITS, () => 0.5);
    expect(pet.sleeping).toBe(true);
    pet.pat('wag');
    expect(pet.act).toBe('wag');
    expect(pet.joy).toBe(1);
    wait(pet, 1);
    expect(pet.wake).toBeGreaterThan(0.9);
    wait(pet, 14);
    expect(pet.sleeping).toBe(true);
    expect(pet.wake).toBeLessThan(0.1);
    expect(pet.joy).toBe(0);
  });

  it('chews what it is given, and then stops', () => {
    const pet = new Pet(HABITS, () => 0.5);
    pet.eat();
    wait(pet, 1);
    expect(pet.through('chew')).toBeGreaterThan(0.3);
    expect(pet.swell('chew')).toBeGreaterThan(0);
    wait(pet, 2);
    expect(pet.through('chew')).toBe(0);
  });

  it('is never woken for less time than it was already going to be awake', () => {
    const pet = new Pet(HABITS, () => 0.5);
    pet.rouse(10);
    pet.rouse(1);
    wait(pet, 5);
    expect(pet.sleeping).toBe(false);
  });

  it('keeps busy by itself for hours, asleep and awake', () => {
    const pet = new Pet(HABITS, seeded(7));
    const seen = new Set<Act>();
    let awake = 0;
    for (let i = 0; i < 72_000; i++) {
      pet.advance(0.1);
      if (pet.act) seen.add(pet.act);
      if (!pet.sleeping) awake++;
      expect(pet.wake).toBeGreaterThanOrEqual(0);
      expect(pet.wake).toBeLessThanOrEqual(1);
    }
    expect([...seen].sort()).toEqual(['dream', 'twitch', 'yawn']);
    // Mostly asleep. It is a nap.
    expect(awake / 72_000).toBeGreaterThan(0.05);
    expect(awake / 72_000).toBeLessThan(0.5);
  });
});
