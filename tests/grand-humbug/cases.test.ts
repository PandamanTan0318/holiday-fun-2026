import { describe, expect, it } from 'vitest';
import { alibi, fits, flaw, groups, openCase, rulesFor, STAY, tipsy } from '../../grand-humbug/src/cases';
import { sayings, type Guest, type Hotel } from '../../grand-humbug/src/clues';

const nights = Array.from({ length: STAY + 21 }, (_, i) => i + 1);

describe.each(nights)('night %i', (night) => {
  const told = openCase(night);
  const suspects = groups(told.guests.length, told.rules.thieves);

  it('has one answer, and a reason why each other one is wrong', () => {
    const answers = suspects.filter((thieves) => fits(told, thieves));
    expect(answers).toEqual([told.thieves]);
    for (const thieves of suspects) expect(flaw(told, thieves) === null).toBe(thieves === answers[0]);
  });

  it('keeps to its rules', () => {
    const { guests, thieves, sleepers, eggnog } = rulesFor(night);
    expect(told.guests).toHaveLength(guests);
    expect(new Set(told.guests.map(({ kind }) => kind)).size).toBe(guests);
    expect(told.thieves).toHaveLength(thieves);
    expect(told.statements.filter((said) => !said)).toHaveLength(sleepers);
    for (const room of told.thieves) expect(told.statements[room]?.holds(told.thieves) ?? false).toBe(false);
    const drinker = tipsy(told, told.thieves);
    expect(drinker !== undefined).toBe(eggnog);
    expect(told.thieves).not.toContain(drinker);
    // With eggnog about, a guest who is wrong need not be a thief.
    if (eggnog) expect(told.statements.some((said) => said?.family === 'trust')).toBe(false);
  });

  it('gives alibis to innocent guests only, until there are none left', () => {
    const cleared: number[] = [];
    for (let room = alibi(told, cleared); room !== undefined; room = alibi(told, cleared)) cleared.push(room);
    expect(cleared).toHaveLength(told.guests.length - told.thieves.length);
    expect(cleared.some((room) => told.thieves.includes(room))).toBe(false);
  });
});

describe('what guests say', () => {
  const guest = (kind: Guest['kind'], hat = false): Guest => ({ kind, wears: { hat, scarf: false, glasses: false } });
  // Owl and fox upstairs, bear and cat in the middle, mouse and walrus downstairs.
  const hotel: Hotel = { columns: 2, guests: [guest('owl'), guest('fox', true), guest('bear'), guest('cat', true), guest('mouse'), guest('walrus')] };
  const whoFits = (count: number, text: string) => {
    const said = sayings(hotel, 2, count, true, []).find((one) => one.text === text);
    if (!said) throw new Error(`Nobody says: ${text}`);
    return groups(6, count).filter((thieves) => said.holds(thieves)).map((thieves) => thieves.join(''));
  };

  it.each([
    ['The thief is wearing a hat.', '1 3'],
    ['The thief isn’t wearing a hat.', '0 2 4 5'],
    ['The thief is upstairs from me.', '0 1'],
    ['The thief is downstairs from me.', '4 5'],
    ['The thief is on my floor.', '2 3'],
    ['The thief is right next door to me.', '3'],
    ['The thief is on the left-hand side.', '0 2 4'],
    ['The thief has feathers.', '0'],
    ['It was the owl or the cat.', '0 3'],
    ['You can trust the owl.', '1 2 3 4 5'],
    ['The owl is lying.', '0'],
  ])('one thief: %s', (text, rooms) => expect(whoFits(1, text).join(' ')).toBe(rooms));

  it.each([
    ['Both thieves are wearing hats.', '13'],
    ['Exactly one thief is wearing a hat.', '01 03 12 14 15 23 34 35'],
    ['The thieves are on the same floor.', '01 23 45'],
    ['No thief is upstairs from me.', '23 24 25 34 35 45'],
    ['At least one of the owl and the fox is a thief.', '01 02 03 04 05 12 13 14 15'],
  ])('two thieves: %s', (text, rooms) => expect(whoFits(2, text).join(' ')).toBe(rooms));
});
