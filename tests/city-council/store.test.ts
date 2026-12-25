import { describe, expect, it } from 'vitest';
import { begin, free, type Move } from '../../city-council/src/plan';
import { before, BLANK, readDrawer, replay } from '../../city-council/src/store';

const first = begin(3).plots.flatMap((_, i) => (free(begin(3), i) ? [i] : []));
const moves: Move[] = [{ do: 'refuse', card: 1 }, { do: 'build', card: 0, at: first[0]! }];

describe('the drawer', () => {
  it('keeps a city as what was decided in it', () => {
    const drawer = readDrawer(JSON.stringify({ seed: 3, moves, built: 2, best: 230, ended: ['tower', 'shed', 'inn', 'moon'] }));
    expect(drawer).toEqual({ seed: 3, moves, last: null, built: 2, best: 230, ended: expect.arrayContaining(['shed', 'tower']) as string[] });
    expect(drawer.ended).toHaveLength(2);
    expect(replay(3, moves).city).toEqual(replay(3, drawer.moves).city);
  });
  it('stops at anything that couldn’t have happened', () => {
    expect(replay(3, [...moves, { do: 'shed', keep: false }, moves[1]!]).moves).toEqual(moves);
    expect(readDrawer(JSON.stringify({ seed: 3, moves: [moves[0], { do: 'dance' }, moves[1]] })).moves).toEqual([moves[0]]);
  });
  it.each([null, '', 'nonsense', '[]', '7', '{"seed":"x","moves":{},"built":-4,"best":1e999,"ended":"all"}'])('starts again from %j', (text) => expect(readDrawer(text)).toEqual(BLANK));
  it('knows where a plan began', () => {
    expect(before(3, moves, 0)).toBe(0);
    expect(before(3, moves, 1)).toBe(2);
  });
});
