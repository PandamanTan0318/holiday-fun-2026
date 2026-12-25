import { describe, expect, it } from 'vitest';
import { close, deskNote, due, EMPTY, finished, leave, readFile, unlocked } from '../../ministry-of-resolutions/src/store';

const mine = { year: 2027, name: 'A Clerk', line: 'I will drink it while it’s hot.', granted: true, kept: null };

describe('the file', () => {
  it('starts empty, whatever it finds', () => {
    for (const text of [null, '', 'null', '[]', '7', '{"best":4,"stamped":[],"open":{"shift":9},"mine":{}}', '{']) expect(readFile(text)).toEqual(EMPTY);
  });

  it('comes back as it was saved', () => {
    const file = { best: { 0: 7, 1: 5 }, stamped: { doreen: 'granted', marathon: 2 }, open: { 0: ['granted'], 2: [7, 'granted'] }, mine, overtime: 12 } as const;
    expect(readFile(JSON.stringify(file))).toEqual(file);
  });

  it('leaves out what can’t be right', () => {
    const file = readFile(JSON.stringify({ best: { 0: 99, 1: -1, 2: 3 }, stamped: { nobody: 1, doreen: 12, enid: 3 }, open: { 0: [77], 1: 'x', 4: [1] }, overtime: -3 }));
    expect(file.best).toEqual({ 2: 3 });
    expect(file.stamped).toEqual({ enid: 3 });
    expect(file.open).toEqual({});
    expect(file.overtime).toBe(0);
  });

  it('opens the days one at a time, and keeps the best', () => {
    let file = EMPTY;
    expect([unlocked(file, 0), unlocked(file, 1)]).toEqual([true, false]);
    file = close(close(file, 0, 6), 0, 4);
    expect(file.best[0]).toBe(6);
    expect(unlocked(file, 1)).toBe(true);
    for (const shift of [1, 2, 3, 4]) file = close(file, shift, 1);
    expect(finished(file)).toBe(true);
  });

  it('leaves one day open without shutting another', () => {
    let file = leave(leave(EMPTY, 0, ['granted']), 2, [7]);
    expect(file.open).toEqual({ 0: ['granted'], 2: [7] });
    file = close(file, 0, 5);
    expect(file.open).toEqual({ 2: [7] });
  });

  it('asks about a resolution once its year’s over', () => {
    expect(due(mine, new Date(2027, 11, 25))).toBe(false);
    expect(due(mine, new Date(2027, 11, 26))).toBe(true);
    expect(due(mine, new Date(2029, 5, 1))).toBe(true);
    expect(due({ ...mine, kept: false }, new Date(2028, 5, 1))).toBe(false);
  });

  it('has something to say on the home page', () => {
    expect(deskNote(null)).toBeNull();
    expect(deskNote(JSON.stringify({ open: { 0: ['granted'] } }))).toBe('There’s still a queue at your window');
    expect(deskNote(JSON.stringify({ best: { 0: 7 } }))).toBe('1 of 5 days stamped');
    // Never what it says.
    expect(deskNote(JSON.stringify({ best: { 0: 1, 1: 1, 2: 1, 3: 1, 4: 1 }, mine }))).toBe('Your own resolution’s on file');
  });
});
