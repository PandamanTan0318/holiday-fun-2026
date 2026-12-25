import { describe, expect, it } from 'vitest';
import { BACK, face, GRAN, thingArt } from '../../we-three-kings/src/art';
import { fullPack, THINGS } from '../../we-three-kings/src/pack';

describe('the pictures', () => {
  // The globe on the home page loads them as files, which is stricter than putting them in a page.
  it.each([['the back', BACK], ['Gran', GRAN], ...THINGS.map((thing) => [thing, thingArt(thing)]), ...fullPack().map((card) => [`${card.rank} ${card.suit}`, face(card, [], true)]), ['the dog', face({ rank: -1, suit: 'hearts', kind: 'dog' }, [])], ['the cracker', face({ rank: -1, suit: 'hearts', kind: 'cracker' }, [])]] as [string, string][])('%s is well formed', (_, svg) => {
    const open: string[] = [];
    for (const [, close, name, attributes, alone] of svg.matchAll(/<(\/?)([a-z]+)([^>]*?)(\/?)>/g)) {
      if (close) expect(open.pop()).toBe(name);
      else if (!alone) open.push(name!);
      const names = [...attributes!.matchAll(/([a-z-]+)="/gi)].map(([, attribute]) => attribute);
      expect(new Set(names).size, `${name!}${attributes!}`).toBe(names.length);
    }
    expect(open).toEqual([]);
    expect(svg).not.toMatch(/undefined|NaN/);
  });
});
