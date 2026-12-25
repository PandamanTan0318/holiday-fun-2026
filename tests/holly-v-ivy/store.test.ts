import { describe, expect, it } from 'vitest';
import { play, steps } from '../../holly-v-ivy/src/rules';
import { BLANK, giftsFor, owed, readRecord, replay, type Sitting } from '../../holly-v-ivy/src/store';
import { DOES, HEARINGS, HOLLYS, IVYS, offered } from '../../holly-v-ivy/src/words';
import { PLANS } from '../../holly-v-ivy/src/wall';

const sitting: Sitting = { wall: 'crown', mistletoe: true, hearing: -1, you: 'both', level: 'fair', gifts: { ivy: ['line'], holly: ['far'] }, seed: 99, steps: [] };

describe('the record', () => {
  it('starts again from anything it can’t read', () => {
    for (const text of [null, '', '{', '3', 'null', '[]', '{"won":"six"}', '{"won":-4,"verses":7,"sitting":[]}']) expect(readRecord(text)).toEqual(BLANK);
  });
  it('only keeps verses that were won, and were on offer', () => {
    expect(readRecord(JSON.stringify({ won: 2, verses: ['tendril', 'grudge', 'seed', 'root'] })).verses).toEqual(['tendril', 'seed']);
    expect(readRecord(JSON.stringify({ won: 4, verses: ['tendril', 'seed', 'root', 'root', 'shadow'] })).verses).toEqual(['tendril', 'seed', 'root', 'shadow']);
    expect(owed(readRecord('{"won":1}'))).toBe(true);
    expect(owed(readRecord('{"won":6,"verses":["tendril","seed","root","shadow"]}'))).toBe(false);
    expect(readRecord('{"won":5,"verdict":"take"}').verdict).toBeNull();
    expect(readRecord('{"won":6,"verdict":"toString"}').verdict).toBeNull();
  });
  it('comes back to the same wall, mistletoe and all', () => {
    let { match } = replay(sitting);
    const { roll } = replay(sitting);
    const done = [];
    for (let i = 0; i < 20 && !match.over; i += 1) {
      const all = steps(match);
      const step = all[(i * 7) % all.length]!;
      done.push(step);
      match = play(match, step, roll).match;
    }
    expect(match.leaves).toContain('mistletoe');
    const { open } = readRecord(JSON.stringify({ open: { ...sitting, steps: done } }));
    expect(replay(open!).match).toEqual(match);
  });
  it('stops at a step that makes no sense, and keeps hearings and open court apart', () => {
    const odd = { ...sitting, steps: [{ at: 88 }, { at: 'x' }, { at: 3 }] };
    expect(readRecord(JSON.stringify({ open: odd })).open?.steps).toEqual([]);
    expect(readRecord(JSON.stringify({ sitting })).sitting).toBeNull();
    expect(readRecord(JSON.stringify({ won: 0, sitting: { ...sitting, hearing: 1 } })).sitting).toBeNull();
  });
});
describe('the words', () => {
  it('has a hearing for every wall and a verse for every gift', () => {
    expect(HEARINGS).toHaveLength(PLANS.length);
    expect(new Set(IVYS.map(({ gift }) => gift)).size).toBe(Object.keys(DOES).length);
    expect(giftsFor(5, ['tendril', 'seed', 'root', 'shadow'])).toEqual({ ivy: ['line', 'far', 'keep', 'shut'], holly: HOLLYS.map(({ gift }) => gift) });
  });
  it('offers two verses at a time, and then the ones left out', () => {
    expect(offered([]).map(({ id }) => id)).toEqual(['tendril', 'grudge']);
    expect(offered(['grudge', 'seed', 'root']).map(({ id }) => id)).toEqual(['tendril', 'fondness', 'shadow']);
    expect(offered(['grudge', 'seed', 'root', 'tendril'])).toEqual([]);
  });
});
