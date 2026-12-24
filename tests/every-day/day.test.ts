import { describe, expect, it } from 'vitest';
import { act, options, relive } from '../../every-day/src/acts';
import { LAST, MORNING, PEOPLE, ROOMS, WRONGS, absent, barred, beside, clock, held, lovely, perfect, photograph, way, where, type Day, type Wrong } from '../../every-day/src/day';
import { HAPPENINGS } from '../../every-day/src/happenings';
import { PERFECT } from '../../every-day/e2e/perfect';
import { DAFT_ONES, PLACES, WENT_WRONG, doing, morning, talk, verdict } from '../../every-day/src/words';

/** Does each of these in turn, and complains if one can’t be done. */
function live(did: readonly string[], from: Day = MORNING): Day {
  let day = from;
  for (const id of did) {
    const next = act(day, id);
    if (!next) throw new Error(`Can’t ${id} at ${clock(day.t)} in ${day.you}: ${options(day).map((one) => one.id + (one.no ? ` (${one.no})` : '')).join(', ')}`);
    day = next.day;
  }
  return day;
}
const waits = (many: number): string[] => Array<string>(many).fill('wait');
const until = (day: Day, t: number): Day => live(waits(t - day.t), day);
const wrongs = (did: readonly string[]): readonly Wrong[] => photograph(until(live(did), LAST)).wrong;
const said = (did: readonly string[]): string[] => {
  let day = MORNING;
  const heard: string[] = [];
  for (const id of did) {
    const next = act(day, id)!;
    day = next.day;
    heard.push(...next.said.flatMap((one) => one.happening ?? []));
  }
  return heard;
};

describe('a Christmas Day', () => {
  it('goes entirely wrong if you leave it alone', () => {
    const photo = photograph(live(waits(LAST)));
    expect(photo.wrong).toEqual(WRONGS);
    expect(photo.daft).toEqual(['bed']);
    expect(verdict(photo)).toBe('You slept through it');
  });

  it('can go entirely right', () => {
    const photo = photograph(live(PERFECT));
    expect(PERFECT).toHaveLength(LAST);
    expect(photo).toEqual({ wrong: [], daft: [] });
    expect(perfect(photo)).toBe(true);
  });

  it('ends at six, and not after', () => {
    const night = live(PERFECT);
    expect(act(night, 'wait')).toBeNull();
    expect(options(night)).toEqual([]);
    expect(clock(night.t)).toBe('6:00');
  });

  it('is the same every time, up to wherever you like', () => {
    for (const t of [0, 11, 37, 60]) expect(relive(MORNING, PERFECT.slice(0, t))).toEqual(live(PERFECT.slice(0, t)));
    expect(relive(MORNING, ['go:landing', 'go:garden', 'wait']).t).toBe(1);
  });

  it('lets go of nothing until Mrs Pym’s in it', () => {
    const lonely = PERFECT.map((id) => (id === 'camera' ? 'wait' : id));
    const photo = photograph(live(lonely));
    expect(photo.wrong).toEqual(['pym']);
    expect(lovely(photo)).toBe(true);
    expect(perfect(photo)).toBe(false);
    expect(verdict(photo)).toBe('Nothing went wrong');
  });

  it('wants you in the photograph too', () => {
    const photo = photograph(live([...PERFECT.slice(0, -1), 'go:hall']));
    expect(absent(photo)).toBe(true);
    expect(perfect(photo)).toBe(false);
  });
});

describe('putting things right', () => {
  const toBathroom = ['go:landing', 'go:bathroom'];
  const down = ['go:landing', 'go:hall'];

  it('the teeth, first thing', () => expect(wrongs([...toBathroom, 'take:teeth', ...down, 'go:living', 'teeth'])).not.toContain('teeth'));
  it('the teeth, out of the manger and under the door', () => {
    const did = [...down, 'go:living', ...waits(5), 'take:teeth', 'go:hall', 'go:landing', 'teeth'];
    expect(said(did)).toEqual(expect.arrayContaining(['posted', 'bolted']));
    expect(wrongs(did)).not.toContain('teeth');
  });
  it('Gran turns you out of the bathroom and bolts it', () => {
    const day = live([...toBathroom, ...waits(7)]);
    expect(day.you).toBe('landing');
    expect(barred(day, 'bathroom')).toBe('bolted');
    expect(act(day, 'go:bathroom')).toBeNull();
  });

  it('the teeth, if they’re left in the bathroom', () => {
    const did = [...toBathroom, 'take:teeth', 'wait', 'drop:teeth'];
    expect(said([...did, ...waits(4)])).toContain('returned');
    expect(wrongs(did)).not.toContain('teeth');
  });

  it('Holly, by mending the bell', () => expect(wrongs([...down, 'go:kitchen', 'take:battery', 'go:hall', 'go:path', 'bell'])).not.toContain('holly'));
  it('Holly, by mending the bell while Kev’s pressing it', () => expect(wrongs([...down, 'go:kitchen', 'take:battery', 'go:hall', 'go:path', ...waits(12), 'bell'])).not.toContain('holly'));
  it('Holly, by letting Kev in and running', () => {
    const letIn = [...down, ...waits(15), 'door'];
    expect(wrongs([...letIn, 'go:landing', 'go:ours', 'fetch'])).not.toContain('holly');
    expect(wrongs(letIn)).toContain('holly');
  });

  it('the turkey, but only at the right time', () => {
    const hedgehog = [...down, 'go:living', ...waits(3), 'take:hedgehog', 'go:hall', 'go:kitchen'];
    const at = (t: number): readonly Wrong[] => wrongs([...hedgehog, ...waits(t - hedgehog.length), 'hedgehog']);
    expect([25, 26, 31].map((t) => at(t).includes('turkey'))).toEqual([true, false, false]);
    expect(wrongs([...down, 'go:kitchen', ...waits(29), 'putout'])).toContain('turkey');
  });
  it('Biscuit’s present stays shut until nine', () => {
    const early = live([...down, 'go:living']);
    expect(options(early).find(({ id }) => id === 'take:hedgehog')?.no).toContain('nine o’clock');
    expect(act(early, 'take:hedgehog')).toBeNull();
  });

  it('Mum’s present, if she isn’t looking', () => {
    const got = [...toBathroom, 'take:pole', 'go:landing', 'ladder', 'go:attic', 'take:record', ...down, 'go:living'];
    const day = until(live(got), 11);
    expect(options(day).find(({ id }) => id === 'record')?.no).toBeUndefined();
    expect(wrongs([...got, ...waits(1), 'record'])).not.toContain('present');
    const dinner = live(['go:hall', 'go:kitchen'], until(live(got), 34));
    expect(options(dinner).find(({ id }) => id === 'record')?.no).toContain('Mum');
  });

  it('the game, if it’s hidden somewhere Dad won’t look', () => {
    const took = [...down, 'go:living', 'take:game', 'go:hall'];
    expect(wrongs([...took, 'drop:game'])).toContain('game');
    expect(wrongs([...took, 'go:landing', 'drop:game'])).not.toContain('game');
    // In your hands, it depends where you are.
    expect(wrongs([...took, 'go:landing'])).not.toContain('game');
    expect(wrongs([...took, 'go:living'])).toContain('game');
  });

  it('the tree, when Dad’s out of the way', () => {
    const got = [...down, 'go:kitchen', 'take:string', 'go:hall', 'go:living'];
    expect(options(live(got)).find(({ id }) => id === 'tie')?.no).toContain('perfectly safe');
    expect(wrongs([...got, ...waits(10), 'tie'])).not.toContain('tree');
  });

  it('the meter, before or after it runs out', () => {
    const coin = [...down, 'go:living', ...waits(22), 'coin', 'go:hall'];
    expect(wrongs([...coin, 'meter'])).not.toContain('meter');
    expect(wrongs([...coin, ...waits(28), 'meter'])).not.toContain('meter');
  });

  it('Mrs Pym, but not without a dinner', () => {
    const day = live([...down, 'go:kitchen', ...waits(33)]);
    expect(day.eaten).toBe(true);
    expect(options(day).find(({ id }) => id === 'ask')?.no).toContain('beans');
    const step = live([...down, 'go:path', 'go:pym']);
    expect(options(step).find(({ id }) => id === 'camera')?.no).toBeDefined();
  });
});

describe('daft days', () => {
  const daft = (did: readonly string[]): readonly string[] => photograph(until(live(did), LAST)).daft;
  it('has one for each', () => {
    const living = ['go:landing', 'go:hall', 'go:living'];
    expect(daft([...living, 'chocolate', 'chocolate', 'chocolate'])).toEqual(['green', 'lot']);
    expect(daft(['go:landing', 'go:bathroom', 'take:teeth', 'go:landing', 'go:hall', 'go:living'])).toContain('grin');
    expect(daft(['go:landing'])).toContain('missing');
    expect(daft(['go:landing', 'go:hall', 'go:kitchen', 'go:garden', 'snowman', 'snowman', 'snowman'])).toContain('snowman');
    expect(daft(['go:landing', 'go:hall', 'go:kitchen', 'go:garden', ...waits(32), 'cracker'])).toContain('hat');
    expect(daft(['tell:holly', 'go:landing', 'tell:noel', 'go:hall', 'go:kitchen', 'tell:gran', 'go:hall', 'go:living', 'tell:mum', 'tell:dad'])).toContain('loopy');
  });
});

describe('any day at all', () => {
  /** A small, fair die. */
  const dice = (seed: number) => () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  it('always gets to six, with something to say about everybody', () => {
    const happened = new Set<string>();
    for (let seed = 1; seed <= 300; seed++) {
      const roll = dice(seed);
      let day = MORNING;
      while (day.t < LAST) {
        const open = options(day);
        expect(new Set(open.map(({ id }) => id)).size).toBe(open.length);
        for (const one of open) expect(act(day, one.id) === null, one.id).toBe(one.no !== undefined);
        const doors = ROOMS.filter((room) => beside(day.you, room) && !barred(day, room)).map((room) => `go:${room}`);
        const all = [...open.filter(({ no }) => !no).map(({ id }) => id), ...doors, 'wait'];
        const next = act(day, all[Math.floor(roll() * all.length)]!)!;
        expect(next.day.t).toBe(day.t + 1);
        day = next.day;
        for (const one of next.said) {
          expect(one.text).toBeTruthy();
          if (one.happening) happened.add(one.happening);
        }
        expect(held(day).length).toBeLessThanOrEqual(2);
        for (const who of PEOPLE) {
          if (!where(who, day)) continue;
          expect(doing(who, day), who).toBeTruthy();
          expect(talk(who, day), who).toBeTruthy();
        }
      }
      photograph(day);
    }
    expect(happened.size).toBeGreaterThan(HAPPENINGS.length * 0.8);
  });
});

describe('the words', () => {
  it('finds the way between any two rooms', () => {
    for (const from of ROOMS) for (const to of ROOMS) {
      const path = way(from, to);
      expect(path.at(-1) ?? from).toBe(to);
      path.forEach((room, i) => expect(beside(path[i - 1] ?? from, room)).toBe(true));
    }
  });
  it('has something for every morning, room and mistake', () => {
    for (let count = 1; count < 30; count++) expect(morning(count)).toBeTruthy();
    expect(Object.values(PLACES)).toHaveLength(ROOMS.length);
    expect(Object.keys(WENT_WRONG)).toHaveLength(WRONGS.length);
    expect(new Set(Object.values(DAFT_ONES).map(({ name }) => name)).size).toBe(8);
  });
});
