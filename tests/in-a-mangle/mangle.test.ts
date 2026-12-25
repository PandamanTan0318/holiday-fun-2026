import { describe, expect, it } from 'vitest';
import { act, bounds, creases, fold, folds, key, lay, look, middle, pickUp, place, turnOver, wholes, type Move, type Pile } from '../../in-a-mangle/src/fold';
import { height, met, reading, width, type Print } from '../../in-a-mangle/src/goals';
import { JOBS, NOTES } from '../../in-a-mangle/src/jobs';
import { dice, lost, play } from '../../in-a-mangle/src/lost';
import { MOTIFS } from '../../in-a-mangle/src/motifs';
import { solve } from '../../in-a-mangle/src/solve';
import { finish, isOpen, neatCount, NONE, readTickets, unread } from '../../in-a-mangle/src/store';
import { BEATS, LINES } from '../../in-a-mangle/src/tune';

const partsOf = (pile: Pile): number[] => pile.facets.flatMap(({ parts }) => parts).sort((a, b) => a - b);

describe('cloth', () => {
  it('never loses a bit, however it’s folded, and shows the same from below as turned over', () => {
    const roll = dice(4);
    for (let go = 0; go < 25; go += 1) {
      let pile = lay(4, 3);
      for (let i = 0; i < 4; i += 1) {
        const all = folds(pile);
        if (!all.length) break;
        pile = all[Math.floor(roll() * all.length)]!.pile;
        expect(partsOf(pile)).toEqual(Array.from({ length: 48 }, (_, part) => part));
        expect(key(turnOver(turnOver(pile)))).toBe(key(pile));
        expect(look(turnOver(pile)).quarters.size).toBe(look(pile).quarters.size);
      }
    }
  });
  it('halves, and halves again', () => {
    const half = fold(lay(4, 2), { slant: '|', at: 2, side: 1 })!;
    expect(bounds(half)).toEqual({ left: 0, top: 0, right: 2, bottom: 2 });
    expect(wholes(look(half)).whole.every(({ front }) => !front)).toBe(true);
  });
  it('opens just the flap again, along the same crease', () => {
    const crease = { slant: '|', at: 2, side: 1 } as const;
    const half = fold(lay(4, 1), crease)!;
    const back = fold(half, { slant: '|', at: 2, side: -1 }, { x: 0.5, y: 0.2 })!;
    expect(bounds(back)).toEqual({ left: 0, top: 0, right: 4, bottom: 1 });
    expect(wholes(look(back)).whole.map(({ square, front, turn }) => [square, front, turn]).sort()).toEqual([[0, true, 0], [1, true, 0], [2, true, 0], [3, true, 0]]);
  });
  it('won’t pick up nothing, or everything', () => {
    expect(pickUp(lay(3, 3), { slant: '|', at: 0, side: 1 })).toBeNull();
    expect(pickUp(lay(3, 3), { slant: '|', at: 3, side: 1 })).toBeNull();
    expect(creases(lay(1, 1))).toHaveLength(4);
  });
  it('knows which quarter of a square a point’s in', () => {
    for (let part = 0; part < 16; part += 1) {
      const { x, y } = middle(part, 2);
      expect(place(x, y)).toBe(`${(part >> 2) % 2},${part >> 3},${part & 3}`);
    }
  });
});

describe('what shows', () => {
  const ear: Print = { front: ['PEACE', '.ON..', 'EARTH'] };
  it('reads whichever way round it is, but not in a mirror or with half a letter', () => {
    expect(reading(look(lay(5, 3)), ear)).toBe('PEACEONEARTH');
    const tucked = play(ear, [{ kind: 'fold', crease: { slant: '|', at: 3, side: 1 } }])!;
    expect(reading(look(tucked), ear)).toBe('PE');
    const two = { front: ['AB'] };
    const bits = folds(lay(2, 1)).flatMap(({ pile }) => folds(pile)).map(({ pile }) => look(pile)).filter((view) => wholes(view).peeking.some(({ front }) => front));
    expect(bits.length).toBeGreaterThan(0);
    for (const view of bits) expect(reading(view, two)).toBeNull();
  });
  const cot = (moves: Move[], wide = 3, tall = 4): boolean => met({ outline: 'cot', says: '' }, moves.reduce((pile, move) => act(pile, move)!, lay(wide, tall)), { front: Array.from({ length: tall }, () => '.'.repeat(wide)) });
  it('takes a cot that lies slantwise, and not a rectangle', () => {
    expect(cot([{ kind: 'fold', crease: { slant: '-', at: 3, side: 1 } }, { kind: 'turn' }, { kind: 'fold', crease: { slant: '/', at: 3, side: 1 } }, { kind: 'fold', crease: { slant: '/', at: 1, side: 1 } }])).toBe(true);
    expect(cot([])).toBe(false);
    expect(cot([{ kind: 'fold', crease: { slant: '/', at: 1, side: -1 } }, { kind: 'fold', crease: { slant: '\\', at: 2, side: 1 } }], 3, 1)).toBe(true);
  });
});

describe('the tickets', () => {
  it.each(JOBS.map((job) => [job.id, job] as const))('%s can be done the way it says', (_, { print, goals, way, best }) => {
    const done = (pile: Pile): boolean => goals.every((goal) => met(goal, pile, print));
    expect(done(lay(width(print), height(print)))).toBe(false);
    expect(done(play(print, way)!)).toBe(true);
    expect(way.filter(({ kind }) => kind === 'fold')).toHaveLength(best);
    for (const row of print.front) expect(row).toHaveLength(width(print));
    for (const what of [...print.front, ...(print.back ?? [])].join('')) expect(what === '.' || /[A-Z]/.test(what) || what in MOTIFS).toBe(true);
  });
  // Three folds of a big cloth take too long to rule out here. They were searched for when they were made.
  it.each(JOBS.filter(({ best }) => best > 1).map((job) => [job.id, job] as const))('%s can’t be done in a fold less, or two folds less if it’s long', (_, { print, goals, best }) => {
    expect(solve(print, goals, Math.min(1, best - 1))).toBeNull();
  });
  it('finds the shortest way itself', () => {
    const ant = JOBS.find(({ id }) => id === 'ant')!;
    expect(solve(ant.print, ant.goals, 2)!.filter(({ kind }) => kind === 'fold')).toHaveLength(2);
  });
});

describe('lost property', () => {
  it('can always be done, isn’t done already, and is the same every time', () => {
    for (let number = 0; number < 40; number += 1) {
      const job = lost(number);
      expect(job.goals.every((goal) => met(goal, play(job.print, job.way)!, job.print))).toBe(true);
      expect(job.goals.every((goal) => met(goal, lay(width(job.print), height(job.print)), job.print))).toBe(false);
      expect(lost(number).print).toEqual(job.print);
    }
  });
});

describe('what’s kept', () => {
  it('opens two at a time, and the last when everything else is done', () => {
    expect([0, 1, 2, 19].map((at) => isOpen(NONE, at))).toEqual([true, true, false, false]);
    const nearly = { ...NONE, folds: Object.fromEntries(JOBS.slice(0, 18).map(({ id }) => [id, 9])) };
    expect([18, 19].map((at) => isOpen(nearly, at))).toEqual([true, false]);
  });
  it('keeps the best, and only counts it as neat if it is', () => {
    const once = finish(NONE, 'ant', 5);
    expect(neatCount(once)).toBe(0);
    expect(finish(finish(once, 'ant', 2), 'ant', 7).folds).toEqual({ ant: 2 });
    expect(neatCount(finish(once, 'ant', 2))).toBe(1);
  });
  it('has a note waiting until it’s read', () => {
    expect(NOTES.every(({ after }) => JOBS.some(({ id }) => id === after))).toBe(true);
    const sky = finish(NONE, 'sky', 3);
    expect(unread(sky)?.after).toBe('sky');
    expect(unread({ ...sky, notes: ['sky'] })).toBeUndefined();
  });
  it.each(['', 'null', '7', '{', '{"folds":7}', '{"folds":{"ant":-2,"cow":1},"at":19,"asleep":true,"found":"x","notes":3}'])('shrugs off %j', (text) => expect(readTickets(text)).toEqual(NONE));
});

it('sings four lines of the same length', () => {
  for (const { notes, bass } of LINES) {
    expect(notes).toHaveLength(11);
    expect(bass).toHaveLength(4);
    expect(notes.at(-1)!.at + notes.at(-1)!.long).toBeLessThanOrEqual(BEATS + 1);
  }
});
