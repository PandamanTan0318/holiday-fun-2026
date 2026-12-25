import { describe, expect, it } from 'vitest';
import { HOUSES } from '../../best-foot-forward/src/houses';
import { answered, count, doorsNote, FRESH, readWalked } from '../../best-foot-forward/src/store';

describe('what’s kept', () => {
  it('starts with one door open', () => {
    for (const nothing of [null, '', '{', '7', 'null', '{"doors":4}', '{"open":"x","far":-2}']) expect(readWalked(nothing)).toEqual(FRESH);
  });
  it('comes back as it was', () => {
    const walked = answered(answered({ ...FRESH, far: 41 }, 0, 5), 1, 0);
    expect(readWalked(JSON.stringify(walked))).toEqual(walked);
    expect(walked.open).toBe(3);
  });
  it('never takes a mark away', () => {
    const walked = answered(answered(FRESH, 0, 1), 0, 6);
    expect(walked.doors[0]).toBe(7);
    expect(count(7)).toBe(3);
  });
  it('doesn’t open more doors than there are', () => {
    expect(answered(FRESH, HOUSES.length - 1, 0).open).toBe(HOUSES.length);
    expect(readWalked('{"doors":[9,1.5,"2",3],"open":99}')).toMatchObject({ open: HOUSES.length, doors: [null, null, null, 3, null, null, null, null, null] });
  });
  it('tells the front page how it’s going', () => {
    expect(doorsNote(null)).toBeNull();
    expect(doorsNote(JSON.stringify(answered(FRESH, 0, 0)))).toBe('First over 1 doorstep of 9');
    expect(doorsNote('{"far":212}')).toBe('212 metres of the long way home');
    expect(doorsNote(JSON.stringify({ ...FRESH, doors: HOUSES.map(() => 7) }))).toBe('First over every doorstep on the Brae');
  });
});
