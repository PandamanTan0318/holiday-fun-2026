import { describe, expect, it } from 'vitest';
import { readCarried, readSet, writeSet } from '../../tinsel-line/src/store';
import { dice, surprise } from '../../tinsel-line/src/surprise';

describe('a saved train set', () => {
  it('reads back what it wrote', () => {
    const text = writeSet({ layout: surprise(dice(4)), wagons: 5, night: true });
    const set = readSet(text)!;
    expect(set.wagons).toBe(5);
    expect(set.night).toBe(true);
    expect(writeSet(set)).toBe(text);
  });

  it.each([null, '', '3d', '3dnonsense', '<b>'])('refuses %j', (text) => expect(readSet(text)).toBeNull());

  it('refuses more wagons than there are', () => {
    const text = writeSet({ layout: surprise(dice(4)), wagons: 3, night: false });
    expect(readSet(`9${text.slice(1)}`)).toBeNull();
  });

  it.each([['12', 12], ['', 0], ['-1', 0], ['1.5', 0], [null, 0]])('counts toys from %j', (text, count) => expect(readCarried(text)).toBe(count));
});
