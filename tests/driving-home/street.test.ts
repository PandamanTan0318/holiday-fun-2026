import { describe, expect, it } from 'vitest';
import { fits, grumbles, packings, settle, squares, type Packed } from '../../driving-home/src/boot';
import { about, advice, moan, sentence, thingSign } from '../../driving-home/src/signs';
import { ALONE, DONE_AS, FRESH, HAPPY, packingNote, readDone, seenOff, strangerOff, waiting } from '../../driving-home/src/store';
import { JOBS, stranger, today, type Job } from '../../driving-home/src/street';
import { IDS } from '../../driving-home/src/things';

/** Packs it as it says, a thing at a time, as the hand does. */
function works({ boot, things, answer }: Job): void {
  expect([...answer].map(({ id }) => id).sort()).toEqual([...things].sort());
  let packed: Packed[] = [];
  for (const each of answer) {
    expect(fits(boot, packed, each), each.id).toBe(true);
    packed = settle(boot, [...packed, each]);
    expect(packed.at(-1), each.id).toEqual(each);
  }
  expect(grumbles(boot, packed)).toEqual([]);
}
describe('Larch Close', () => {
  it.each(JOBS.map((job) => [job.door, job] as const))('%s can be packed', (_, job) => works(job));
  it('has at least four ways to do each, and something to work out after the first', () => {
    for (const { door, boot, things } of JOBS) {
      let ways = 0;
      const all = packings(boot, things, 400_000);
      while (ways < 4 && !all.next().done) ways++;
      expect(ways, door).toBe(4);
      const room = boot.join('').replace(/#/g, '').length - things.reduce((sum, id) => sum + squares(id, 0).length, 0);
      expect(room, door).toBeLessThanOrEqual(2);
    }
  });
});
describe('the stranger', () => {
  it('can be packed, every day for a year', () => {
    for (let day = 20800; day < 21165; day++) works(stranger(day));
  });
  it('is the same all day, and somebody else tomorrow', () => {
    expect(stranger(20812)).toEqual(stranger(20812));
    expect(stranger(20812).things).not.toEqual(stranger(20813).things);
    expect(today(new Date(2026, 11, 25, 0, 1))).toBe(today(new Date(2026, 11, 25, 23, 59)));
    expect(today(new Date(2026, 11, 26, 0, 1))).toBe(today(new Date(2026, 11, 25, 23, 59)) + 1);
  });
});
describe('the signs', () => {
  it('has one for everything', () => {
    for (const id of IDS) {
      expect(thingSign(id, 1)).toContain('rotate(90)');
      expect(thingSign(id, 0)).not.toMatch(/undefined|NaN/);
    }
  });
  it('says things in sentences', () => {
    expect(sentence('secret')).toBe('Mum’s surprise');
    expect(sentence('sprout')).toBe('the sprout');
    expect(sentence('bike')).toBe('the bike');
    expect(moan({ id: 'cat', rule: 'apart', other: 'dog' })).toBe('The cat is next to the sausage dog.');
    expect(moan({ id: 'balloon', rule: 'apart', other: 'cactus' })).toBe('The balloons are next to the Christmas cactus.');
    expect(sentence('plant')).toBe('Granny’s fern');
    expect(advice('sheep').map(({ words }) => words)).toEqual(['Next to the shepherd']);
    expect(about('pudding')).toBe('something to eat, hot');
  });
});
describe('what’s remembered', () => {
  it('starts with nobody seen off', () => {
    for (const text of [null, '', 'x', '3', '{}', '{"jobs":7,"day":-1}', '{"jobs":[9,"a",1.5]}']) expect(readDone(text)).toEqual(FRESH);
    expect(DONE_AS).toBe('driving-home:done');
  });
  it('only ever gets better', () => {
    let done = seenOff(FRESH, 0, HAPPY);
    expect(waiting(done)).toBe(1);
    done = seenOff(done, 0, ALONE);
    expect(done.jobs[0]).toBe(HAPPY | ALONE);
    expect(readDone(JSON.stringify(done))).toEqual(done);
    expect(waiting({ ...FRESH, jobs: JOBS.map(() => 0) })).toBe(JOBS.length);
  });
  it('counts each stranger once', () => {
    const once = strangerOff(FRESH, 20812);
    expect(strangerOff(once, 20812)).toEqual(once);
    expect(strangerOff(once, 20813).strangers).toBe(2);
  });
  it('has a line for the home page', () => {
    const note = (jobs: number, strangers = 0) => packingNote(JSON.stringify({ jobs: JOBS.map((_, i) => (i < jobs ? 1 : null)), day: 1, strangers }));
    expect(packingNote(null)).toBeNull();
    expect(note(0, 1)).toBe('1 stranger seen off');
    expect(note(3, 1)).toBe('3 of 9 boots packed');
    expect(note(9)).toBe('Everybody on the close seen off');
    expect(note(9, 4)).toBe('Everybody on the close seen off, and 4 strangers');
  });
});
