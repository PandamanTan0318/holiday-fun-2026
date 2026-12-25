import { describe, expect, it } from 'vitest';
import type { Ship } from '../../three-ships/src/harbour';
import { cleanSoFar, doneSoFar, EMPTY, merge, readLog } from '../../three-ships/src/store';
import { WATCHES } from '../../three-ships/src/watches';
import { bumped, clock, landed, missed, passing } from '../../three-ships/src/words';

const ship = (kind: Ship['kind'], name: number): Ship => ({ id: name, kind, flag: 'star', x: 0, y: 0, way: 0, line: [], bound: -1, wake: [], grace: 0, arrived: true, name });

describe('the log', () => {
  it('comes back as it was left, up to the first hour missing', () => {
    const log = { done: { four: { clean: true, nears: 2 }, five: { clean: false, nears: 0 } }, best: 12 };
    expect(readLog(JSON.stringify(log))).toEqual(log);
    expect([doneSoFar(log), cleanSoFar(log)]).toEqual([2, 1]);
    expect(readLog(JSON.stringify({ done: { five: log.done.five, eleven: log.done.four } })).done).toEqual({});
    expect(readLog('{"done":{"four":{"clean":1,"nears":-3}},"best":"x"}')).toEqual({ done: { four: { clean: false, nears: 0 } }, best: 0 });
  });
  it.each([null, '', 'null', '[]', '7', '{"done":7}', '{"done":{"four":null}}'])('is empty for %j', (saved) => expect(readLog(saved)).toEqual(EMPTY));
  it('keeps the best of both', () => {
    expect(merge({ done: { four: { clean: true, nears: 0 } }, best: 3 }, { done: { four: { clean: false, nears: 5 }, five: { clean: false, nears: 1 } }, best: 2 })).toEqual({ done: { four: { clean: true, nears: 5 }, five: { clean: false, nears: 1 } }, best: 3 });
  });
});

describe('the words', () => {
  it('have somebody in them', () => {
    for (let n = 0; n < 24; n++) for (const line of [landed(ship('ship', n), n), landed(ship('tug', n), n), missed(ship('ship', n), ship('barge', n + 1), n), missed(ship('swan', 0), ship('skiff', n), n), missed(ship('ship', n), ship('three', 0), n), bumped(ship('ship', n), ship('swan', 0), n)]) {
      expect(line).not.toMatch(/[{}]|undefined/);
      expect(line).toMatch(/^[A-Z]/);
    }
  });
  it('keep to the hour', () => {
    expect(clock(4, 0)).toBe('4.00');
    expect(clock(11, 900)).toBe('11.59');
    expect(clock(12, 200, true)).toBe('1.14');
    expect(passing(0)).toContain('No flags');
    expect(passing(5)).toBe(passing(1));
    for (const watch of WATCHES) expect(watch.letter.length).toBeGreaterThan(0);
  });
});
