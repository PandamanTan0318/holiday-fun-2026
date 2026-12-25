import { describe, expect, it } from 'vitest';
import { portrait } from '../../ministry-of-resolutions/src/look';
import { CLASHES, next, OTHERS, PAIRS, WISHES } from '../../ministry-of-resolutions/src/overtime';
import { LAST, SHIFTS } from '../../ministry-of-resolutions/src/people';
import { comingYear, dated, faults, right, RULES, slip } from '../../ministry-of-resolutions/src/rules';

const dice = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 2 ** 32;
};
const one = (id: string) => SHIFTS.flat().find((who) => who.id === id)!;

describe('the queue', () => {
  it('never breaks more than one regulation at a time', () => {
    SHIFTS.forEach((queue, shift) => {
      for (const who of queue) expect(faults(who, shift).length, who.id).toBeLessThanOrEqual(1);
    });
  });

  it('has the answers it was written with', () => {
    expect(SHIFTS.map((queue, shift) => queue.map((who) => faults(who, shift)[0] ?? 0).join(''))).toEqual(['0213302', '0450405', '71070606', '08503078', '908090004']);
  });

  it('uses every regulation on the day it comes in', () => {
    for (const { id, from } of RULES) expect(SHIFTS[from]!.some((who) => faults(who, from).includes(id)), `regulation ${id}`).toBe(true);
  });

  it('has different ids, and an answer from everybody', () => {
    const everybody = SHIFTS.flat();
    expect(new Set(everybody.map(({ id }) => id)).size).toBe(everybody.length);
    expect(everybody.at(-1)!.id).toBe(LAST);
    for (const who of everybody) {
      expect(who.granted, who.id).toBeTruthy();
      expect(portrait(who.look)).not.toMatch(/undefined|NaN/);
    }
  });

  it('puts the right year in everything', () => {
    expect(dated('YEAR, YEAR-1 and YEAR+2', 2027)).toBe('2027, 2026 and 2029');
    expect(comingYear(new Date(2026, 11, 27))).toBe(2027);
    expect(comingYear(new Date(2027, 0, 2))).toBe(2027);
  });
});

describe('the stamps', () => {
  it('wants the regulation that was broken', () => {
    const norman = one('marathon');
    expect(right(norman, 2, 0)).toBe(true);
    expect(right(norman, 1, 0)).toBe(false);
    expect(right(norman, 'granted', 0)).toBe(false);
    expect(right(one('doreen'), 'granted', 0)).toBe(true);
    expect(right(one('doreen'), 3, 0)).toBe(false);
  });

  it('says what was wrong on the pink slip', () => {
    expect(slip(one('marathon'), 2, 0, 2027)).toBeNull();
    expect(slip(one('marathon'), 'granted', 0, 2027)).toContain('Nobody had signed it');
    expect(slip(one('cyril'), 3, 0, 2027)).toContain('The form was for 1996');
    expect(slip(one('doreen'), 3, 0, 2027)).toContain('nothing wrong with it');
    expect(slip(one('gate'), 'granted', 3, 2027)).toContain('needed a shilling stamp. That was a sixpenny one');
  });
});

describe('overtime', () => {
  it('makes up people with one thing wrong, or nothing', () => {
    const roll = dice(4);
    const tally = Array.from({ length: 10 }, () => 0);
    for (let i = 0; i < 3000; i++) {
      const who = next(i, roll);
      const wrong = faults(who, 4);
      expect(wrong.length, JSON.stringify(who)).toBeLessThanOrEqual(1);
      tally[wrong[0] ?? 0]!++;
      // What they're holding is only against the regulations if it's what they're giving up.
      const wish = WISHES.find(({ line }) => line === who.lines[0]);
      if (wish?.with && who.look.holds === wish.with) expect(wrong).toEqual([7]);
      expect(who.record?.line).not.toBe(who.lines[0]);
    }
    expect(Math.min(...tally)).toBeGreaterThan(100);
    expect(tally[0]! / 3000).toBeCloseTo(0.42, 1);
  });

  it('has no line in two lists', () => {
    const lines = [...WISHES.flatMap(({ line, vague, again }) => [line, vague, again]), ...OTHERS];
    expect(new Set(lines).size).toBe(lines.length);
    expect(new Set([...CLASHES, ...PAIRS].map((two) => two.join())).size).toBe(CLASHES.length + PAIRS.length);
  });
});
