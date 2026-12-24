import { describe, expect, it } from 'vitest';
import { STORY } from '../../stop-sending-birds/src/days';
import { cowsBy, DAYS, delivery, totalBy } from '../../stop-sending-birds/src/gifts';
import { dayOf, readEndings, readPlace, START, writePlace } from '../../stop-sending-birds/src/store';
import { ENDINGS, marksOf, openEndings, REPLIES } from '../../stop-sending-birds/src/story';

describe('the gifts', () => {
  it('add up as they do in the song', () => {
    expect([1, 2, 3, 12].map(totalBy)).toEqual([1, 4, 10, 364]);
    expect(cowsBy(7)).toBe(0);
    expect(cowsBy(12)).toBe(40);
  });

  it('are listed the way the song tells them', () => {
    expect(delivery(1)).toBe('A partridge in a pear tree');
    expect(delivery(3)).toBe('Three French hens, two turtle doves and a partridge in a pear tree');
  });
});

describe('the story', () => {
  it('has three replies every day but the last', () => {
    expect(STORY.map((day) => day.replies.length)).toEqual([...Array<number>(REPLIES).fill(3), 0]);
    expect(STORY).toHaveLength(DAYS);
  });

  it('offers at least two endings whatever you reply, and every ending somewhere', () => {
    const offered = new Set<string>();
    const counts = new Set<number>();
    for (let n = 0; n < 3 ** REPLIES; n++) {
      const sent = Array.from({ length: REPLIES }, (_, i) => Math.floor(n / 3 ** i) % 3);
      const open = openEndings(sent);
      counts.add(open.length);
      for (const { id } of open) offered.add(id);
    }
    expect(Math.min(...counts)).toBe(2);
    expect(offered.size).toBe(ENDINGS.length);
  });

  it('remembers what replies leave behind', () => {
    expect(marksOf([0, 0, 2])).toEqual(['gerald', 'nest', 'bistro']);
    expect(marksOf([])).toEqual([]);
  });
});

describe('the saved place', () => {
  const whole = Array<number>(REPLIES).fill(0);

  it('comes back as it was', () => {
    for (const place of [START, { sent: [0, 2], evening: true, ending: null }, { sent: whole, evening: false, ending: 'yes' as const }]) {
      expect(readPlace(writePlace(place))).toEqual(place);
    }
  });

  it('knows which day it is', () => {
    expect(dayOf(START)).toBe(1);
    expect(dayOf({ sent: [1], evening: true, ending: null })).toBe(1);
    expect(dayOf({ sent: whole, evening: false, ending: null })).toBe(12);
  });

  it.each([null, '', '3', '[]', '{}', '{"sent":[3]}', '{"sent":[0.5]}', '{"sent":["0"]}', '{"sent":[-1]}', JSON.stringify({ sent: [...whole, 0] })])('starts again for %j', (text) => {
    expect(readPlace(text)).toEqual(START);
  });

  it('ignores an ending that was not earned, and an evening before the first letter', () => {
    expect(readPlace(JSON.stringify({ sent: whole, ending: 'walruses' })).ending).toBeNull();
    expect(readPlace(JSON.stringify({ sent: [0], ending: 'yes' })).ending).toBeNull();
    expect(readPlace('{"sent":[],"evening":true}')).toEqual(START);
  });

  it('reads the endings, leaving out what it does not know', () => {
    expect(readEndings('["deeds","yes","deeds","nonsense",4]')).toEqual(['yes', 'deeds']);
    for (const text of [null, '', '{}', '7']) expect(readEndings(text)).toEqual([]);
  });
});
