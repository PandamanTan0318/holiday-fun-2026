import { describe, expect, it } from 'vitest';
import { english, fits, read, spell, understand } from '../../lost-in-translation/src/tongue';
import { BLANK, guess, hear, isInked, isOpen, known, pencil, readNotebook } from '../../lost-in-translation/src/store';
import { PAGES } from '../../lost-in-translation/src/notes';

describe('understanding', () => {
  const does = (said: string, pattern: string): boolean => fits(understand(read(said)), pattern);
  it('counts', () => {
    expect(does('nonny nonny', 'nonny nonny')).toBe(true);
    expect(does('nonny', 'nonny nonny')).toBe(false);
    expect(does('nonny nonny nonny', 'nonny+')).toBe(true);
  });
  it('knows a goose from a very big goose', () => {
    expect(does('fa gloria~ in excelsis', 'fa gloria in excelsis')).toBe(false);
    expect(does('fa gloria in excelsis', 'fa gloria~ in excelsis')).toBe(false);
    expect(does('gloria~', 'gloria*')).toBe(true);
  });
  it('knows what’s in what', () => {
    expect(does('excelsis in gloria', 'gloria in excelsis')).toBe(false);
    expect(does('gloria excelsis', 'gloria in excelsis')).toBe(false);
  });
  it('doesn’t mind manners, unless it’s asked to', () => {
    expect(does('hey ding', 'ding')).toBe(true);
    expect(does('nonny', 'hey nonny')).toBe(false);
  });
  it('doesn’t mind being asked twice', () => {
    expect(does('tra pan pan tra pat', 'tra pan+ pat+')).toBe(true);
    expect(does('fa fum fa fum', 'fa fum+')).toBe(true);
  });
  it('drags words out', () => expect(read('gloria~ nonny~').map(spell)).toEqual(['glo-o-o-oria', 'no-o-o-onny']));
});

describe('English', () => {
  it.each([
    ['hey nonny nonny!', 'Look, two goats!'],
    ['nonny. nonny. fa nonny!', 'A goat. A goat. No goat!'],
    ['nonny ho.', 'The goat is stuck.'],
    ['nonny fa ho!', 'The goat is not stuck!'],
    ['ho ho ho!', 'Three stuck!'],
    ['tra pan pan pat', 'Give me two loaves and butter.'],
    ['gloria~ in excelsis!', 'A huge goose in the oven!'],
    ['fa gloria in excelsis', 'No goose in the oven.'],
    ['lullay lullay fa lully', 'The two children are not asleep.'],
    ['fa la la, la la', 'Not two songs, two songs.'],
    ['ding dong', 'Open, shut.'],
    ['fa ho ho. ho.', 'Not two stuck. Stuck.'],
    ['hey excelsis', 'Look, an oven.'],
    ['fa lully! lullay fa lully!', 'Not asleep! The child is not asleep!'],
  ])('%s', (said, means) => expect(english(said)).toBe(means));
});

describe('the notebook', () => {
  const page = PAGES[0]!.map(({ word }) => word);
  const heard = hear(BLANK, page);
  it('goes in ink once a page is right, and then stays put', () => {
    const inked = page.reduce((book, word) => pencil(book, word, word), heard);
    expect(isInked(inked, 0)).toBe(true);
    expect(known(inked)).toEqual(page);
    expect(pencil(inked, page[0]!, null)).toBe(inked);
    expect(pencil(inked, 'pan', page[0]!)).toBe(inked);
  });
  it('only has each word in one place', () => {
    const twice = pencil(pencil(heard, 'nonny', 'hey'), 'fa', 'hey');
    expect(twice.under).toEqual({ fa: 'hey' });
    expect(guess(twice, 'hey')).toBe('fa');
  });
  it.each([null, '', '7', '[]', 'null', '{"places":7,"heard":"x","under":[],"daft":3,"at":99}', '{"places":{"halt":{"found":-4}},"at":3}'])('makes nothing of %j', (text) => expect({ ...readNotebook(text), places: {} }).toEqual(BLANK));
  it('comes back as it was', () => {
    const book = { ...pencil(heard, 'nonny', 'hey'), places: { halt: { found: 1 } }, daft: ['cider' as const], at: 1 };
    expect(readNotebook(JSON.stringify(book))).toEqual(book);
    expect(isOpen(book, 1)).toBe(true);
    expect(isOpen(book, 2)).toBe(false);
  });
});
