import { describe, expect, it } from 'vitest';
import { pandaNote, streetVisit } from '../../home/src/visits';
import { encodeSong } from '../../holiday/src/share';
import { readPage, SONGBOOK } from '../../holiday/src/songs';

const saved = (key: string, value: string) => (asked: string) => (asked === key ? value : null);

describe('the panda tag', () => {
  it('reads the score that the game saves', () => {
    expect(pandaNote(saved('snowball-panda:best', '12345'))).toBe('Your best: 12,345');
  });

  it.each(['0', '', 'NaN', '-4', '<b>'])('says nothing for %j', (value) => {
    expect(pandaNote(saved('snowball-panda:best', value))).toBeNull();
  });
});

describe('the street tag', () => {
  const page = SONGBOOK[6]!;
  const song = encodeSong(readPage(page));

  it('names a carol from the songbook, with its weather', () => {
    expect(streetVisit(saved('singing-street:song', `6 ${song}`))).toEqual({ note: `Last carol: ${page.title}`, mood: page.mood });
  });

  it('greets a carol of the player\u2019s own', () => {
    expect(streetVisit(saved('singing-street:song', `own ${song}`))?.note).toBe('Your own carol is waiting');
  });

  it.each(['', '6', '6 nonsense'])('says nothing for %j', (value) => {
    expect(streetVisit(saved('singing-street:song', value))).toBeNull();
  });
});
