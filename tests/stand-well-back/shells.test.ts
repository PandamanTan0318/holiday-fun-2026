import { describe, expect, it } from 'vitest';
import { BOX, cleanName, counts, EMPTY, flights, isHeart, mainly, partners, SLOTS, starsToText, textToStars } from '../../stand-well-back/src/shells';

describe('shells', () => {
  it('has 127 places, the same on both sides', () => {
    expect(SLOTS).toHaveLength(127);
    for (let i = 0; i < SLOTS.length; i++) expect(partners(i, 'two')).toHaveLength(Math.abs(SLOTS[i]!.x) < 0.01 ? 1 : 2);
  });
  it('packs six at a time all the way round', () => {
    for (let i = 0; i < SLOTS.length; i++) expect(partners(i, 'six')).toHaveLength(i === 63 ? 1 : 6);
  });
  it('has a box in which everything has stars, and only one heart', () => {
    expect(BOX.filter(isHeart).map(({ id }) => id)).toEqual(['heart']);
    for (const shell of BOX) expect(counts(shell)[0]).toBeLessThan(120);
    expect(new Set(BOX.map(({ id }) => id)).size).toBe(BOX.length);
  });
  it('writes stars as text and reads them back', () => {
    for (const { stars } of [...BOX, { stars: EMPTY }]) expect(textToStars(starsToText(stars))).toEqual(stars);
    for (const bad of ['', '1', '1a', 'zz', `${starsToText(EMPTY)}0a`]) expect(textToStars(bad)).toBeNull();
  });
  it('throws a picture flat, and a ball all round', () => {
    const depth = (id: string): number => Math.max(...flights(BOX.find((shell) => shell.id === id)!).filter((_, i) => i % 5 === 2));
    expect(depth('heart')).toBe(0);
    expect(depth('colonel')).toBeGreaterThan(0.8);
  });
  it('knows what there’s most of', () => {
    expect(mainly(BOX[0]!)).toBe(1);
    expect(mainly({ ...BOX[0]!, stars: EMPTY })).toBe(0);
  });
  it('never leaves half an emoji in a name', () => {
    expect(cleanName(`${'a'.repeat(21)}🎆`)).toBe('a'.repeat(21));
    expect(cleanName('  ')).toBe('No name');
    expect(cleanName('Bang 🎆')).toBe('Bang 🎆');
  });
});
