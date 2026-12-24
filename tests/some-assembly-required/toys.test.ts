import { describe, expect, it } from 'vitest';
import { motion, NOTCHES, plain, TOP, type Cam } from '../../some-assembly-required/src/machine';
import { motionsOf, TOYS, type Toy } from '../../some-assembly-required/src/toys';
import { SOLUTIONS } from './solutions';

const cams = (texts: readonly string[]): Cam[] => texts.map((text) => [...text].map(Number));
const met = (toy: Toy, all: readonly Cam[]): boolean[] => {
  const motions = motionsOf(toy, (part, fast) => motion(part, all[part.cam]!, fast));
  return toy.wishes.map((wish) => wish.check(motions).ok);
};

describe.each(TOYS.map((toy) => [toy.id, toy] as const))('the order for %s', (id, toy) => {
  const answer = cams(SOLUTIONS[id]!);

  it('can be done', () => {
    expect(answer).toHaveLength(toy.wheels.length);
    expect(met(toy, answer)).toEqual(toy.wishes.map(() => true));
  });

  it('is not done to begin with', () => {
    expect(met(toy, toy.wheels.map(plain)).every(Boolean)).toBe(false);
  });

  it('is just as right an hour later', () => {
    for (let by = 1; by < NOTCHES; by++) {
      const later = answer.map((cam, i) => cam.map((_, n) => cam[(n + by * (toy.wheels[i]!.fast ? 2 : 1)) % NOTCHES]!));
      expect(met(toy, later), `${by} hours on`).toEqual(toy.wishes.map(() => true));
    }
  });

  it('needs every one of its cams', () => {
    toy.wheels.forEach((_, i) => {
      for (const flat of [0, 2, TOP]) {
        const without = answer.map((cam, j) => (i === j ? cam.map(() => flat) : cam));
        expect(met(toy, without).every(Boolean), `cam ${i} flat at ${flat}`).toBe(false);
      }
    });
  });

  it('every wish can fail', () => {
    const spoiled = toy.wishes.map(() => false);
    for (const cam of ['000000000000', '444444444444', '222222222222', '404040404040', '444444000000', '012343210000', '444444444440']) {
      const same = toy.wheels.map(() => cams([cam])[0]!);
      met(toy, same).forEach((ok, i) => (spoiled[i] ||= !ok));
    }
    expect(spoiled).toEqual(toy.wishes.map(() => true));
  });
});

describe('answers that follow the clues', () => {
  it.each([
    ['pudding', ['400000400000']],
    ['pudding', ['420002400000']],
    ['seesaw', ['440000440000']],
    ['star', ['012343210000', '000024444000']],
    ['choir', ['444000000000', '000000444000']],
  ])('%s takes %j', (id, texts) => {
    const toy = TOYS.find((one) => one.id === id)!;
    const all = met(toy, cams(texts));
    expect(id === 'star' ? all[1] : all.every(Boolean)).toBe(true);
  });

  it('nothing is ticked before anything is cut, but what is true of a toy that stands still', () => {
    const ticked = TOYS.flatMap((toy) => met(toy, toy.wheels.map(plain)).flatMap((ok, i) => (ok ? [`${toy.id} ${i}`] : [])));
    expect(ticked).toEqual([]);
  });
});
