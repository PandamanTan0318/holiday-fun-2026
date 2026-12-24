import { describe, expect, it } from 'vitest';
import { RANKS } from './goals';
import { chooseOutfit, OUTFITS, outfitWorn } from './outfits';
import { createStore } from './storage';

describe('the wardrobe', () => {
  it('has one outfit for each rank, each with its own name', () => {
    expect(OUTFITS.map(({ rank }) => rank)).toEqual(RANKS.map(([name]) => name));
    expect(new Set(OUTFITS.map(({ id }) => id)).size).toBe(OUTFITS.length);
    expect(new Set(OUTFITS.map(({ name }) => name)).size).toBe(OUTFITS.length);
  });

  it('starts everybody in the red scarf', () => {
    expect(OUTFITS[0]).toMatchObject({ id: 'red-scarf', goals: 0 });
    expect(outfitWorn(createStore(), 0)).toBe('red-scarf');
  });

  it('remembers what was chosen', () => {
    const store = createStore();
    chooseOutfit(store, 'goggles');
    expect(outfitWorn(store, 7)).toBe('goggles');
  });

  it('does not lend out what is not earned, or what does not exist', () => {
    const store = createStore();
    chooseOutfit(store, 'crown');
    expect(outfitWorn(store, 44)).toBe('red-scarf');
    expect(outfitWorn(store, 45)).toBe('crown');
    store.set('outfit', 'cape');
    expect(outfitWorn(store, 99)).toBe('red-scarf');
  });
});
