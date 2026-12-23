import { describe, expect, it } from 'vitest';
import { createBannerQueue } from './banners';

describe('createBannerQueue', () => {
  it('shows banners one after another', () => {
    const queue = createBannerQueue(1000);
    queue.push('A');
    queue.push('B');
    expect(queue.next(0)).toBe('A');
    expect(queue.next(500)).toBeNull();
    expect(queue.next(1000)).toBe('B');
    expect(queue.next(2000)).toBeNull();
  });

  it('skips repeats, limits the wait, and forgets on clear', () => {
    const queue = createBannerQueue(10);
    for (const text of ['A', 'A', 'B', 'C', 'D', 'E']) queue.push(text);
    expect([0, 10, 20, 30, 40].map((t) => queue.next(t))).toEqual(['A', 'B', 'C', 'D', null]);
    queue.push('F');
    queue.clear();
    expect(queue.next(100)).toBeNull();
  });
});
