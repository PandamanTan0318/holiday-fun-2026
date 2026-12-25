import { describe, expect, it } from 'vitest';
import { allowed, dueIn, holder, line, loose, play, score, settled, singing, start, steps, winner, type Gift, type Match, type Side, type Step } from '../../holly-v-ivy/src/rules';
import { build, go, PLANS, type Plan } from '../../holly-v-ivy/src/wall';
import { think } from '../../holly-v-ivy/src/think';
import { dice } from '../../holly-v-ivy/src/store';

const wall = (rows: readonly string[], quirk: Plan['quirk'] = 'none') => build({ id: 'test', quirk, rows });
const begin = (rows: readonly string[], gifts: Partial<Match['gifts']> = {}, quirk?: Plan['quirk']): Match => ({ ...start(wall(rows, quirk), { ivy: [], holly: [], ...gifts }), left: 2 });
const at = (match: Match, x: number, y: number): number => y * match.wall.wide + x;
/** With some leaves already up. */
const with_ = (match: Match, side: Side, ...cells: readonly number[]): Match => ({ ...match, leaves: match.leaves.map((leaf, i) => (cells.includes(i) ? side : leaf)) });

describe('the walls', () => {
  it('lets both of them get everywhere, and to every window', () => {
    for (const plan of PLANS) {
      const built = build(plan);
      const seen = new Set(built.starts.ivy);
      for (const each of seen) built.next[each]!.forEach((to) => seen.add(to));
      expect(seen.size, plan.id).toBe(built.wallAt.filter(Boolean).length);
      expect(built.starts.holly, plan.id).toHaveLength(1);
      for (const pane of built.panes) expect(pane.round.length, `${plan.id} ${pane.id}`).toBeGreaterThan(4);
    }
  });
  it('goes the same way back', () => {
    for (let from = 0; from < 42; from += 1) {
      for (let way = 0; way < 6; way += 1) {
        const to = go(from, way, 7, 6);
        if (to >= 0) expect(go(to, (way + 3) % 6, 7, 6)).toBe(from);
      }
    }
  });
});

describe('growing', () => {
  it('has a short first turn, then two leaves each', () => {
    let match = start(build(PLANS[0]!), { ivy: [], holly: [] });
    match = play(match, steps(match)[0]!).match;
    expect([match.turn, match.left, match.round]).toEqual(['holly', 2, 0]);
    match = play(match, steps(match)[0]!).match;
    expect([match.turn, match.left]).toEqual(['holly', 1]);
    match = play(match, steps(match)[0]!).match;
    expect([match.turn, match.left, match.round]).toEqual(['ivy', 2, 1]);
  });
  it('only grows next to its own, on bare wall', () => {
    const match = begin(['v....h']);
    expect(steps(match)).toEqual([{ at: 1 }]);
    expect(allowed(match, { at: 5 })).toBe(false);
  });
  it('turns a leaf that three touch, but not whatever that one touches', () => {
    // The leaf in the middle has two of the ivy’s on it already.
    let match = begin(['.....', '.....', '.....', 'v...h']);
    const middle = at(match, 2, 1);
    const [a, b, c] = match.wall.next[middle]!;
    match = with_(with_(match, 'holly', middle), 'ivy', a!, b!);
    const { match: after, news } = play(match, { at: c! });
    expect(after.leaves[middle]).toBe('ivy');
    expect(news[1]).toEqual({ kind: 'turned', side: 'ivy', cells: [middle] });
    const kept = play({ ...match, kept: [middle] }, { at: c! }).match;
    expect(kept.leaves[middle]).toBe('holly');
  });
  it('gives a window to whoever has more round it, and to nobody if it’s level', () => {
    const match = begin(['...', ' a..', '...', 'v.h']);
    const { round } = match.wall.panes[0]!;
    expect(holder(match, 0)).toBeNull();
    expect(holder(with_(match, 'holly', round[0]!), 0)).toBe('holly');
    expect(holder(with_(with_(match, 'holly', round[0]!), 'ivy', round[1]!), 0)).toBeNull();
  });
  it('fills in what only one of them can reach, and stays with the holly if it’s level', () => {
    const match = { ...begin(['v... ...h']), left: 1 };
    const { match: after, news } = play(match, { at: 1 });
    expect(after.over).toBe(true);
    expect(news.at(-1)).toMatchObject({ kind: 'settled' });
    expect(after.leaves.filter((leaf) => leaf === 'ivy')).toHaveLength(4);
    expect(winner(after)).toBe('holly');
  });
});

describe('verses', () => {
  const rows = ['.......', '.......', '.......', '.......', 'v.....h'];
  const all: Gift[] = ['far', 'turn', 'keep', 'shut', 'line', 'more'];
  const match = begin(rows, { ivy: all, holly: ['shut'] });
  it('each work once', () => {
    const { match: after } = play(match, { at: at(match, 5, 1), gift: 'far' });
    expect(after.leaves[at(match, 5, 1)]).toBe('ivy');
    expect(after.gifts.ivy).not.toContain('far');
    expect(allowed(after, { at: 2, gift: 'far' })).toBe(false);
  });
  it('grow a line, up to anything in the way', () => {
    const from = at(match, 1, 4);
    expect(line(match, from, 0)).toHaveLength(3);
    expect(line(with_(match, 'holly', from + 2), from, 0)).toHaveLength(2);
    expect(allowed(with_(match, 'holly', from + 1), { at: from, gift: 'line', way: 0 })).toBe(false);
    expect(play(match, { at: from, gift: 'line', way: 0 }).match.left).toBe(1);
  });
  it('grow two more', () => expect(play(match, { at: 0, gift: 'more' }).match.left).toBe(4));
  it('turn one that’s touching', () => {
    const next = with_(match, 'holly', at(match, 1, 4));
    expect(play(next, { at: at(match, 1, 4), gift: 'turn' }).match.leaves[at(match, 1, 4)]).toBe('ivy');
    expect(allowed(next, { at: at(match, 6, 4), gift: 'turn' })).toBe(false);
  });
  it('keep the other one away for a turn, even if it does the same back', () => {
    let next = with_(match, 'holly', at(match, 3, 2));
    next = play({ ...next, left: 1 }, { at: at(match, 1, 2), gift: 'far' }).match;
    next = { ...match, leaves: next.leaves, turn: 'ivy', left: 1 };
    next = play(next, { at: at(match, 1, 3), gift: 'shut' }).match;
    const barred = next.wall.next[at(match, 1, 3)]!;
    expect(next.turn).toBe('holly');
    next = play(next, { at: at(match, 4, 1), gift: 'shut' }).match;
    expect(barred.every((each) => !allowed(next, { at: each }))).toBe(true);
    next = play(next, steps(next)[0]!).match;
    expect(next.shut.holly).toEqual([]);
    expect(next.shut.ivy.length).toBeGreaterThan(0);
  });
  it('can still be used when there’s nowhere left to grow, or left alone', () => {
    const full = begin(['vhh'], { ivy: ['turn'] });
    expect(settled(full)).toBe(false);
    expect(allowed(full, { at: 0, rest: true })).toBe(true);
    expect(allowed(match, { at: 0, rest: true })).toBe(false);
    expect(play(full, { at: 1, gift: 'turn' }).match).toMatchObject({ over: true, leaves: ['ivy', 'ivy', 'holly'] });
    // If the other one can’t do anything either, that’s that.
    expect(play(full, { at: 0, rest: true }).match.over).toBe(true);
    const both = begin(['vhh'], { ivy: ['turn'], holly: ['turn'] });
    const once = play(both, { at: 0, rest: true }).match;
    expect([once.over, once.turn]).toEqual([false, 'holly']);
    expect(play(once, { at: 0, rest: true }).match.over).toBe(true);
  });
});

describe('what’s different about each wall', () => {
  it('gives away one leaf a turn in the sun', () => {
    const match = begin(['.....', '.....', 'v...h'], {}, 'sun');
    const { match: after, news } = play(match, { at: 5 });
    expect(after.left).toBe(2);
    expect(news.map(({ kind }) => kind)).toEqual(['grew', 'warmed']);
    expect(play(after, { at: 0 }).match.left).toBe(1);
  });
  it('sends deer along the bottom, who leave something to grow from', () => {
    const match: Match = { ...begin(['.....', '.....', 'v...h'], {}, 'deer'), round: 2, turn: 'holly', left: 1 };
    expect(dueIn(match)).toBe(1);
    const { match: after, news } = play(with_(match, 'ivy', 0), { at: 13 });
    expect(news.find(({ kind }) => kind === 'deer')).toEqual({ kind: 'deer', cells: [10] });
    expect(after.leaves[14]).toBe('holly');
    expect(dueIn({ ...match, round: 9 })).toBe(0);
  });
  it('shakes off whatever’s only holding on by one', () => {
    const match = with_(begin(['.....', '.....', 'v...h'], {}, 'organ'), 'ivy', 11, 5);
    expect(loose(match)).toEqual([14]);
  });
  it('counts what’s sung as soon as it’s been sung', () => {
    const match: Match = { ...begin(['....', ' a..', '....', 'v..h'], {}, 'choir'), turn: 'holly', left: 1 };
    expect(singing(match)).toBe(0);
    const { match: after } = play(with_(match, 'ivy', match.wall.panes[0]!.round[0]!), { at: 14 });
    expect(after.sung).toEqual({ ivy: 1, holly: 0 });
    expect(score(after, 'ivy')).toBe(2);
  });
});

describe('the computer', () => {
  it('finishes every wall, whatever it’s been given', () => {
    for (const plan of [...PLANS, { ...PLANS[3]!, quirk: 'mistletoe' as const }]) {
      const roll = dice(7);
      let match = start(build(plan), { ivy: ['line', 'more', 'keep', 'turn'], holly: ['far', 'turn', 'shut', 'keep'] });
      const used: Step[] = [];
      for (; !match.over && used.length < 300; ) {
        const step = think(match, { ideas: match.turn === 'ivy' ? 1 : 2, ahead: false, muddle: 1 }, roll)!;
        expect(allowed(match, step), `${plan.id} ${JSON.stringify(step)}`).toBe(true);
        used.push(step);
        match = play(match, step, roll).match;
      }
      expect(match.over, plan.id).toBe(true);
      expect(match.leaves.every((leaf, i) => leaf || !match.wall.wallAt[i]), plan.id).toBe(true);
    }
  });
  it('does better when it thinks', () => {
    let won = 0;
    for (let game = 0; game < 6; game += 1) {
      const roll = dice(game);
      let match = start(build(PLANS[1]!), { ivy: [], holly: [] });
      while (!match.over) match = play(match, think(match, match.turn === 'holly' ? { ideas: 5, ahead: true, muddle: 0.3 } : { ideas: 1, ahead: false, muddle: 2.4 }, roll)!, roll).match;
      if (winner(match) === 'holly') won += 1;
    }
    expect(won).toBeGreaterThanOrEqual(5);
  });
});
