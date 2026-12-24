import { describe, expect, it } from 'vitest';
import { DAFTS } from '../../lost-in-translation/src/daft';
import { PAGES, PETTIGREW, VERSES } from '../../lost-in-translation/src/notes';
import { answer, PLACES, type Line } from '../../lost-in-translation/src/places';
import { scene } from '../../lost-in-translation/src/scenes';
import { read, WORDS, write } from '../../lost-in-translation/src/tongue';
import { reach, SAYINGS, told } from './solve';

const said = (lines: readonly Line[]): string[] => lines.flatMap(({ say }) => (say ? read(say).map(({ word }) => word) : []));

describe.each(PLACES.map((place) => [place.name, place] as const))('%s', (_, place) => {
  const states = reach(place, SAYINGS);

  it('can always be sorted out by doing what the hints say', () => {
    for (const start of states) {
      let state = start;
      for (let i = 0; i < 6 && !place.done(state); i++) state = { ...state, ...answer(place, state, told(place.hint(state).answer)).set };
      expect(place.done(state), JSON.stringify(start)).toBe(true);
    }
  });
  it('stays sorted out, whatever you say', () => {
    for (const state of states.filter(place.done)) for (const words of SAYINGS) expect(place.done({ ...state, ...answer(place, state, read(words)).set }), `${words} ${JSON.stringify(state)}`).toBe(true);
  });
  it('has something to say about everything you can point at', () => {
    for (const state of states) {
      const props = scene(place.id, state).props.map(({ id }) => id);
      const taps = place.taps(state);
      for (const id of props) expect(taps[id]?.length, `${id} ${JSON.stringify(state)}`).toBeGreaterThan(0);
      expect(new Set(props).size).toBe(props.length);
    }
  });
  it('never denies what its own people say about how things are', () => {
    for (const state of states) for (const words of place.so(state)) {
      const { lines } = answer(place, state, read(words.replaceAll('+', '').replaceAll('*', '')));
      expect(lines.map(({ act }) => act).join(' '), `${words} ${JSON.stringify(state)}`).not.toMatch(/It isn’t so|don’t find it|that size/);
    }
  });
  it('only has people talking who are there, in words that exist', () => {
    for (const state of states) {
      const lines = [...Object.values(place.taps(state)).flat(), ...SAYINGS.flatMap((words) => answer(place, state, read(words)).lines), ...(place.done(state) ? place.leave : [])];
      for (const { who, say, act } of lines) {
        expect(say || act).toBeTruthy();
        if (!say) continue;
        expect(read(say).length, say).toBe(say.split(/\s+/).length);
        expect(who, say).toBeTruthy();
        const everywhere = states.flatMap((one) => scene(place.id, one).props.map(({ id }) => id));
        if (who !== 'chimney') expect(everywhere, say).toContain(who);
      }
    }
  });
  it('only needs words you’ve heard by then', () => {
    const at = PLACES.indexOf(place);
    const heard = new Set(PLACES.slice(0, at).flatMap((one) => reach(one, []).flatMap((state) => said(Object.values(one.taps(state)).flat()))));
    let state = place.start;
    while (!place.done(state)) {
      said(Object.values(place.taps(state)).flat()).forEach((word) => heard.add(word));
      const tokens = told(place.hint(state).answer);
      for (const { word } of tokens) expect(heard, word).toContain(word);
      state = { ...state, ...answer(place, state, tokens).set };
    }
  });
});

describe('the notebook', () => {
  it('has a drawing and one of Dr Pettigrew’s guesses for every word', () => {
    expect(PAGES.flat().map(({ word }) => word).sort()).toEqual([...WORDS].sort());
    expect(Object.keys(PETTIGREW).sort()).toEqual([...WORDS].sort());
  });
  it('never has the drawings in the order you hear the words', () => {
    for (const page of PAGES) expect(page.map(({ word }) => word)).not.toEqual([...page].map(({ word }) => word).sort((a, b) => WORDS.indexOf(a) - WORDS.indexOf(b)));
  });
  it('can have every daft thing said in it', () => {
    const got = new Set(PLACES.flatMap((place) => reach(place, SAYINGS).flatMap((state) => SAYINGS.concat('nonny nonny').map((words) => answer(place, state, read(words)).daft))));
    expect(DAFTS.filter((id) => !got.has(id))).toEqual([]);
  });
});

describe('the choruses', () => {
  it.each(VERSES.map((verse) => [verse.from, verse] as const))('%s has notes for every word', (_, { refrain, tune }) => {
    expect(read(refrain)).toHaveLength(refrain.split(' ').length);
    expect(tune).toHaveLength(read(refrain).length);
  });
  it('can be said to anybody', () => {
    for (const place of PLACES) for (const { refrain } of VERSES) expect(answer(place, place.start, read(write(read(refrain)))).lines.length).toBeGreaterThan(0);
  });
});
