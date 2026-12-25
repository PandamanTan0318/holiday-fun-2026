import { describe, expect, it } from 'vitest';
import { fieldOf, finished, NEW, readKept } from '../../mince-field/src/store';
import { advice, LAST, STOPS } from '../../mince-field/src/words';

const here = { size: null, seed: 1, open: [], holly: [], bangs: [] };
describe('what’s kept', () => {
  it('starts again from anything it can’t read', () => {
    for (const text of [null, '', 'pie', 'null', '[]', '3', '"x"']) expect(readKept(text)).toEqual(NEW);
    expect(readKept('{"stop":-4,"here":7,"out":[],"bangs":"lots","crossed":2.5,"clean":9}')).toEqual(NEW);
  });
  it('comes back as it was', () => {
    const field = fieldOf({ stop: 2, here });
    const open = [field.pies.indexOf(false)];
    const bangs = [field.pies.indexOf(true)];
    const holly = [field.pies.lastIndexOf(true)];
    const kept = { ...NEW, stop: 2, done: true, bangs: 3, crossed: 4, clean: 2, here: { ...here, open, bangs, holly }, out: { ...here, size: 'small' as const, seed: 99 } };
    expect(readKept(JSON.stringify(kept))).toEqual(kept);
  });
  it('only believes squares that could be like that', () => {
    const field = fieldOf({ stop: 0, here });
    const [pie, clear] = [field.pies.indexOf(true), field.pies.indexOf(false)];
    const read = readKept(JSON.stringify({ ...NEW, here: { ...here, open: [pie, clear, clear, 999, -1, 'x'], bangs: [clear, pie], holly: [pie, clear, 1.5] } })).here!;
    expect(read).toEqual({ ...here, open: [clear], bangs: [pie], holly: [] });
  });
  it('keeps the way up and other fields apart', () => {
    const wild = { ...here, size: 'bad' };
    expect(readKept(JSON.stringify({ ...NEW, here: wild, out: here }))).toEqual(NEW);
    expect(readKept(JSON.stringify({ ...NEW, stop: LAST + 1, here })).here).toBeNull();
  });
  it('knows when a field’s done', () => {
    const field = fieldOf({ stop: 0, here });
    const all = field.pies.flatMap((pie, at) => (pie ? [] : [at]));
    expect([finished(field, all), finished(field, all.slice(1))]).toEqual([true, false]);
  });
});
describe('what the shepherd says', () => {
  it('fits how many there are', () => {
    expect(advice(['owl'], false, 1)).toMatch(/the owl\. .*the marked square is a pie\.$/);
    expect(advice(['owl', 'owl'], false, 2)).toMatch(/^Those two owls .*the marked squares are all pies\.$/);
    expect(advice(['sheep', 'sheep'], true, 1)).toMatch(/^Those two sheep .*the marked square is clear\.$/);
    expect(advice(['fox', 'fox'], true, 1)).toMatch(/^Those two foxes /);
    expect(advice(['fox', 'mole'], true, 3)).toMatch(/^The fox and the mole .*the marked squares are clear\.$/);
    expect(advice([], true, 2)).toMatch(/The marked squares are clear\.$/);
  });
  it('has something to say after every field', () => {
    for (const { words, after } of STOPS.slice(0, LAST)) expect(words && after).toBeTruthy();
  });
});
