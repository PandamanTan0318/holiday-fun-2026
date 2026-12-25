import { describe, expect, it } from 'vitest';
import { applause, gasps } from '../../stand-well-back/src/crowd';
import { letters, report } from '../../stand-well-back/src/paper';
import { met, REQUESTS } from '../../stand-well-back/src/requests';
import { BOX, EMPTY, KEPT_MOST, type Shell } from '../../stand-well-back/src/shells';
import { add, BAR, CUES_MOST, fromText, NOTHING, STEPS, toText, type Cue, type Show } from '../../stand-well-back/src/show';
import { freeId, quayNote, readShow, spareToText } from '../../stand-well-back/src/store';

const mine = (part: Partial<Shell> = {}): Shell => ({ ...BOX[0]!, id: 'own-0', name: 'Mine', ...part });
const put = (list: readonly (readonly [at: number, shell: string, x?: number, y?: number])[], own: readonly Shell[] = []): Show =>
  list.reduce<Show>((show, [at, shell, x = 0.5, y = 0.5]) => add(show, { at, shell, x, y }), { cues: [], own });
/** What a very good evening looks like. */
const GRAND = put(
  [
    [8, 'colonel', 0.1, 0.9], [8, 'pip', 0.8, 0.9], [16, 'own-0', 0.1, 0.9], [24, 'own-0', 0.15, 0.9], [32, 'panda', 0.5, 0.9],
    [36, 'pip'], [38, 'pip', 0.6], [40, 'pip', 0.4], [42, 'pip'],
    [60, 'heart'],
    ...Array.from({ length: 8 }, (_, i) => [STEPS - 16 + i, BOX[i]!.id, 0.1 + i * 0.1] as const),
  ],
  [mine()],
);

describe('a show', () => {
  it('stays inside the sky and the tune', () => {
    expect(put([[-1, 'colonel'], [STEPS, 'colonel']]).cues).toEqual([]);
    expect(put([[0, 'colonel', 4, -2]]).cues[0]).toMatchObject({ x: 1, y: 0 });
    expect(put([[3, 'colonel'], [3, 'colonel']]).cues).toHaveLength(1);
  });
  it('comes back from a link just as it was', () => {
    const back = fromText(toText(GRAND))!;
    expect(back.cues).toEqual([...GRAND.cues].sort((a, b) => a.at - b.at));
    expect(back.own).toEqual(GRAND.own);
    expect(toText(back)).toBe(toText(GRAND));
  });
  it('gets any name through a link, with the marks the link itself uses', () => {
    for (const name of ['Boom ~ Bang', 'a.b.c', '100%', '🎆 é', '<b>']) expect(fromText(toText(put([[1, 'own-0']], [mine({ name })])))!.own[0]!.name).toBe(name);
  });
  it('leaves out anything whose shell has gone', () => {
    expect(fromText(toText(put([[1, 'own-7'], [2, 'heart']])))!.cues.map(({ shell }) => shell)).toEqual(['heart']);
  });
  it('turns down links that aren’t shows', () => {
    const cue = '0zz00';
    for (const bad of ['', '2~', '1~abc', '1~zz000', '1~000zz', `1~${cue.repeat(CUES_MOST + 1)}`, '1~~10zz.x', '1~~1', '1~~13a.x', `1~${'~x'.repeat(KEPT_MOST + 1)}`]) expect(fromText(bad), bad.slice(0, 20)).toBeNull();
    const halfway = `${'a'.repeat(21)}${encodeURIComponent('🎆')}`;
    const show = fromText(toText(put([[1, 'own-0']], [mine()])).replace('.Mine', `.${halfway}`))!;
    expect(() => toText(show)).not.toThrow();
  });
});

describe('what’s kept', () => {
  it('brings back shells that aren’t in the show yet', () => {
    const own = [mine(), mine({ id: 'own-3', name: 'Another', size: 2 })];
    const show = put([[4, 'own-3']], own);
    expect(readShow(toText(show), spareToText(own))).toEqual(show);
  });
  it('puts somebody else’s shells next to yours', () => {
    const both = readShow(toText(put([[4, 'own-0']], [mine({ name: 'Theirs' })])), spareToText([mine()]));
    expect(both.own.map(({ id, name }) => [id, name])).toEqual([['own-0', 'Mine'], ['own-1', 'Theirs']]);
    expect(both.cues[0]!.shell).toBe('own-1');
  });
  it('shrugs off rubbish', () => {
    for (const bad of ['', '{', '7', '[1,null,{}]', '[{"id":"own-0","stars":[]}]']) expect(readShow(bad, bad)).toEqual(NOTHING);
    expect(freeId([mine(), mine({ id: 'own-2' })])).toBe('own-1');
  });
  it('has something to say on the front page', () => {
    expect(quayNote(null, null)).toBeNull();
    expect(quayNote(toText(put([[1, 'heart']])), null)).toBe('1 firework ready for midnight');
    expect(quayNote(null, '41')).toBe('41 oohs from the crowd, at best');
    expect(quayNote('x', 'x')).toBeNull();
  });
});

describe('the requests', () => {
  it('can all be met in one show', () => {
    expect(met(GRAND)).toEqual(REQUESTS.map(({ id }) => id));
    expect(letters(GRAND).every(({ done }) => done)).toBe(true);
  });
  it('aren’t met by nothing at all', () => expect(met(NOTHING)).toEqual([]));
  it('aren’t met by shells with nothing in them', () => {
    const cues: Cue[] = Array.from({ length: 16 }, (_, i) => ({ at: i * BAR, x: 0.1, y: 1, shell: 'own-0' }));
    const show = { cues: [...cues, ...cues.slice(8).map((cue) => ({ ...cue, at: STEPS - 9 + cue.at / BAR - 8 }))], own: [mine({ stars: EMPTY })] };
    expect(met(show)).toEqual([]);
  });
  it('wants Major’s small ones one after another, with nothing big among them', () => {
    const four = [10, 12, 14, 16].map((at) => [at, 'pip'] as const);
    expect(met(put(four))).toContain('major');
    expect(met(put([...four, [14, 'panda']]))).not.toContain('major');
    expect(met(put([0.1, 0.3, 0.6, 0.9].map((x) => [10, 'pip', x] as const)))).not.toContain('major');
  });
  it('wants the harbourmaster’s lights the right way round', () => {
    expect(met(put([[4, 'colonel', 0.1], [4, 'pip', 0.9]]))).toContain('harbour');
    expect(met(put([[4, 'colonel', 0.9], [4, 'pip', 0.1]]))).not.toContain('harbour');
    expect(met(put([[4, 'colonel', 0.1], [5, 'pip', 0.9]]))).not.toContain('harbour');
  });
});

describe('the crowd, and the paper', () => {
  it('likes a change better than the same thing again', () => {
    const same = put(Array.from({ length: 10 }, (_, i) => [i * 6, 'colonel'] as const));
    const mixed = put(BOX.map(({ id }, i) => [i * 6, id] as const));
    expect(applause(mixed)).toBeGreaterThan(applause(same));
    expect(gasps(mixed).map(({ at }) => at)).toEqual(BOX.map((_, i) => i * 6));
  });
  it('coughs at an empty one', () => expect(gasps(put([[8, 'own-0']], [mine({ stars: EMPTY })]))[0]!.loud).toBe(0));
  it('has a headline for every sort of evening', () => {
    const many = (n: number, shell: (i: number) => string, x = 0.5, y = 0.5): Show => put(Array.from({ length: n }, (_, i) => [i % STEPS, shell(i), x + (i % 3) / 50, y] as const));
    const any = (i: number): string => BOX[i % BOX.length]!.id;
    const headline = (show: Show): string => report(show).headline;
    expect(headline(NOTHING)).toBe('Town looks up');
    expect(headline(put([[4, 'heart']]))).toBe('A firework let off');
    expect(headline(many(6, any, 0.5, 0))).toBe('Mayor’s hat found in harbour');
    expect(headline(many(110, any))).toBe('Night cancelled');
    expect(headline(many(8, () => 'pip'))).toBe('“Pip, Pop and Sons”, says firework');
    expect(headline(many(20, any, 0.1))).toBe('Town gets crick in neck');
    expect(report(many(20, any)).under).toBe('Yes, as it turned out');
    expect(report(put([[0, 'heart'], [2, 'pip'], [70, 'panda'], [100, 'points'], [120, 'colonel']])).under).toBe('No, as it turned out');
    for (const show of [GRAND, many(20, any)]) for (const text of report(show).text) expect(text).not.toMatch(/undefined|NaN/);
  });
});
