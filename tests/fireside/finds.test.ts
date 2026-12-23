import { describe, expect, it } from 'vitest';
import { CAPTIONS } from '../../fireside/src/captions';
import { Finds, FINDS } from '../../fireside/src/finds';

describe('finds', () => {
  it('counts each thing once', () => {
    const finds = new Finds();
    expect(finds.add('yarn')).toBe(true);
    expect(finds.add('yarn')).toBe(false);
    expect(finds.count).toBe(1);
    expect(finds.has('yarn')).toBe(true);
    expect(finds.complete).toBe(false);
  });

  it('comes back the same from storage, and ignores what it does not know', () => {
    const finds = new Finds();
    finds.add('clock');
    finds.add('fig');
    expect(new Finds(finds.toString()).toString()).toBe('clock fig');
    expect(new Finds('fig fig dragon <b>').toString()).toBe('fig');
  });

  it('is complete with everything, and can start over', () => {
    const finds = new Finds();
    for (const find of FINDS) finds.add(find);
    expect(finds.complete).toBe(true);
    finds.clear();
    expect(finds.count).toBe(0);
    expect(finds.toString()).toBe('');
  });

  it('has something to say about each of them', () => {
    for (const find of FINDS) expect(CAPTIONS[find].length).toBeGreaterThan(1);
  });
});
