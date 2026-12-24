import { describe, expect, it } from 'vitest';
import { ART } from '../../first-no-l/src/art';
import { TUNE } from '../../first-no-l/src/audio';
import { PAGES, type Page } from '../../first-no-l/src/pages';
import { GROUNDS, place } from '../../first-no-l/src/places';
import { ALL_WORDS, begin, isDone, isShown, moves, play, solve, spell, type State } from '../../first-no-l/src/rules';
import { EMPTY, isOpen, join, nextPage, readBook } from '../../first-no-l/src/store';
import { WORDS } from '../../first-no-l/src/words';

/** Every state that can be reached on a page. */
function everything(page: Page): State[] {
  const key = (state: State) => JSON.stringify(state);
  const all = new Map([[key(begin(page)), begin(page)]]);
  for (const state of all.values()) {
    for (const move of moves(page, state)) {
      const outcome = play(page, state, move);
      if (outcome.ok) all.set(key(outcome.state), outcome.state);
    }
  }
  return [...all.values()];
}
const page = (id: string): Page => PAGES.find((one) => one.id === id)!;

describe('the words', () => {
  it('are each there once, with a picture and a meaning', () => {
    expect(new Set(ALL_WORDS).size).toBe(ALL_WORDS.length);
    expect(Object.keys(WORDS).sort()).toEqual([...ALL_WORDS].sort());
    expect(Object.keys(ART).sort()).toEqual([...ALL_WORDS].sort());
  });

  it('only differ by an L', () => {
    for (const thing of PAGES.flatMap((one) => one.things)) {
      expect(new Set(thing.forms.map((word) => word.replace('L', ''))).size, thing.forms.join()).toBeLessThanOrEqual(1 + Number(thing.id === 'gold'));
      for (const word of thing.forms) expect(word.split('L').length, word).toBeLessThanOrEqual(2);
    }
  });

  it('have refusals that can come up', () => {
    for (const one of PAGES) {
      const near = one.things.flatMap((thing) => thing.forms.flatMap((word) => (word.includes('L') ? [spell(word, 'take')] : Array.from({ length: word.length + 1 }, (_, gap) => spell(word, gap)))));
      for (const word of Object.keys(one.refusals ?? {})) expect(near).toContain(word);
    }
  });
});

describe.each(PAGES.map((one) => [one.id, one] as const))('the page %s', (_, one) => {
  const states = everything(one);

  it('can be finished from everywhere, but not at once', () => {
    expect(isDone(one, begin(one))).toBe(false);
    for (const state of states) expect(solve(one, state), JSON.stringify(state)).not.toBeNull();
  });

  it('never makes or loses an L', () => {
    const count = (state: State) => Object.values(state.words).join('').split('L').length + state.pocket;
    expect(new Set(states.map(count)).size).toBe(1);
  });

  it('lets every move be taken back by hand', () => {
    for (const state of states) {
      for (const move of moves(one, state)) {
        const next = play(one, state, move);
        if (!next.ok) throw new Error('a move that is no move');
        const back = moves(one, next.state).some((undo) => {
          const outcome = play(one, next.state, undo);
          return outcome.ok && JSON.stringify(outcome.state) === JSON.stringify(state);
        });
        expect(back, `${JSON.stringify(state.words)} to ${next.word}`).toBe(true);
      }
    }
  });

  it('shows every word it has', () => {
    const seen = new Set(states.flatMap((state) => one.things.filter((thing) => isShown(thing, state.words)).map((thing) => state.words[thing.id])));
    expect([...seen].sort()).toEqual(one.things.flatMap((thing) => thing.forms).sort());
  });

  it('has somewhere to happen', () => {
    expect(GROUNDS[one.id]).toBeDefined();
    for (const tall of [false, true]) expect(place(one.id, tall)).not.toMatch(/NaN|undefined/);
  });
});

describe('moves', () => {
  it('take an L out, and put it where it was asked to go', () => {
    const yard = page('yard');
    const at = (spit: string): State => ({ words: { wind: 'BOW', amp: 'LAMP', spit, pleas: 'PLEAS', sow: 'SOW' }, pocket: 1 });
    expect(play(yard, at('SPIT'), { thing: 'spit', gap: 2 })).toMatchObject({ ok: true, word: 'SPLIT', state: { pocket: 0 } });
    expect(play(yard, at('SPIT'), { thing: 'spit', gap: 3 })).toMatchObject({ ok: true, word: 'SPILT' });
    expect(play(yard, at('SPLIT'), { thing: 'spit', gap: 'take' })).toMatchObject({ ok: true, word: 'SPIT', state: { pocket: 2 } });
    expect(play(yard, at('SPIT'), { thing: 'spit', gap: 0 })).toMatchObject({ ok: false, word: 'LSPIT' });
  });

  it('need an L, a thing in sight and nothing in the way', () => {
    const wall = page('wall');
    expect(play(wall, begin(wall), { thing: 'adder', gap: 0 })).toMatchObject({ ok: false, say: expect.stringContaining('growl') as string });
    expect(play(wall, { ...begin(wall), pocket: 0 }, { thing: 'pie', gap: 2 })).toMatchObject({ ok: false, say: expect.stringContaining('pocket') as string });
    expect(play(page('inn'), begin(page('inn')), { thing: 'oaf', gap: 0 })).toMatchObject({ ok: false });
    expect(play(page('kings'), begin(page('kings')), { thing: 'gold', gap: 'take' })).toMatchObject({ ok: false, word: 'GOD', say: expect.stringContaining('Better not') as string });
  });

  it('end on the last L there is, in the last place anybody would look', () => {
    expect(solve(page('sky'), begin(page('sky')))).toEqual([{ thing: 'lend', gap: 'take' }, { thing: 'sign', gap: 3 }]);
  });
});

describe('the book', () => {
  it('comes back as it was, without what makes no sense', () => {
    expect(readBook('{"words":["COD","COD","NOPE",4],"pages":["wall","fields","moon"]}')).toEqual({ words: ['COD'], pages: ['fields', 'wall'] });
    for (const text of [null, '', 'null', '7', '[]', '{"words":"COD","pages":{}}']) expect(readBook(text)).toEqual(EMPTY);
  });

  it('adds two tabs together', () => {
    expect(join({ words: ['COD'], pages: ['wall'] }, { words: ['COLD'], pages: ['fields'] })).toEqual({ words: ['COLD', 'COD'], pages: ['fields', 'wall'] });
  });

  it('opens one page after another', () => {
    const book = { words: [], pages: ['fields'] };
    expect([0, 1, 2].map((i) => isOpen(book, i))).toEqual([true, true, false]);
    expect(nextPage(book)).toBe(1);
    expect(nextPage({ words: [], pages: PAGES.map((one) => one.id) })).toBe(0);
  });
});

it('plays The First Nowell in whole bars', () => {
  const beats = TUNE.reduce((sum, [, long]) => sum + long, 0);
  expect(beats % 3).toBeCloseTo(1);
});
