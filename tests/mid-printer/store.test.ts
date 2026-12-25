import { describe, expect, it } from 'vitest';
import { LONGEST, NEW, readKept } from '../../mid-printer/src/store';

describe('what’s kept', () => {
  it('comes back as it was', () => {
    const kept = { job: 5, letter: 'Dear Printer, hello.', done: true, fixed: 3, quick: 71 };
    expect(readKept(JSON.stringify(kept))).toEqual(kept);
  });
  it.each([null, '', 'nonsense', '[]', '7', '{"job":"x","letter":4,"done":1,"fixed":-2,"quick":0}'])('starts again from %j', (text) => expect(readKept(text)).toEqual(NEW));
  it('doesn’t go past the end, or on for ever', () => {
    expect(readKept('{"job":99}').job).toBe(8);
    expect(readKept(JSON.stringify({ letter: 'x'.repeat(5000) })).letter).toHaveLength(LONGEST);
  });
});
