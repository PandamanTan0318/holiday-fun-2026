import { describe, expect, it } from 'vitest';
import { CARDS, type Spirit } from '../../more-of-gravy/src/cards';
import { CALLS, choose, haunting, knock, startNight, stopAt, thank, type Night } from '../../more-of-gravy/src/night';
import { EMPTY, join, mornings, readBook, readNight, record } from '../../more-of-gravy/src/store';
import { STRANGER_IDS, STRANGERS } from '../../more-of-gravy/src/strangers';
import { playNight } from './player';

const SPIRITS: readonly Spirit[] = ['past', 'present', 'yet'];

describe('a night', () => {
  it('can be won with every spirit, and lost, by somebody sensible', () => {
    for (const spirit of SPIRITS) {
      let won = 0;
      for (let seed = 0; seed < 40; seed++) {
        const night = playNight(spirit, 0, seed * 7919 + 13);
        if (night.stage.at !== 'morning') continue;
        won++;
        expect(new Set(night.thawed).size).toBe(CALLS);
        expect(night.thawed.at(-1)).toBe('marley');
      }
      expect(won, spirit).toBeGreaterThan(16);
      expect(won, spirit).toBeLessThan(40);
    }
  });

  it('gets harder when it is colder', () => {
    const wins = (cold: number): number => Array.from({ length: 40 }, (_, seed) => playNight('past', cold, seed * 31 + 5)).filter(({ stage }) => stage.at === 'morning').length;
    expect(wins(5)).toBeLessThan(wins(0));
    expect(wins(5)).toBeGreaterThan(0);
  });

  it('can be put away and carried on from every step', () => {
    for (const spirit of SPIRITS)
      playNight(spirit, 3, 99, (night) => {
        expect(readNight(JSON.stringify(night))).toEqual(night);
      });
  });

  it('never loses a card during a visit', () => {
    const night = startNight('yet', 0, 5);
    if (night.stage.at === 'doors') knock(night, night.stage.doors[0]!);
    const haunt = haunting(night)!;
    for (let i = 0; i < 6 && !haunt.visit.over; i++) {
      const card = haunt.visit.hand.find((held) => haunt.canPlay(held) && CARDS[held.id].suit === 'marley');
      if (card) haunt.play(card.key);
      const { pile, hand, discard } = haunt.visit;
      const mine = [...pile, ...hand, ...discard].filter(({ id }) => CARDS[id].suit !== 'nuisance');
      expect(mine.map(({ key }) => key).sort((a, b) => a - b)).toEqual(night.deck.map(({ key }) => key));
      haunt.endTurn();
    }
  });

  it('does nothing out of turn', () => {
    const night = startNight('past', 0, 1);
    const before = JSON.stringify(night);
    expect(knock(night, 'marley') || thank(night, 0) || stopAt(night, 'lamp') || choose(night, 0)).toBe(false);
    expect(JSON.stringify(night)).toBe(before);
  });
});

it.each(STRANGER_IDS)('meeting %s gives what it says', (id) => {
  for (const choice of [0, 1]) {
    const night: Night = { ...startNight('past', 0, 3), candle: 30, stage: { at: 'stranger', id } };
    const { length } = night.deck;
    expect(choose(night, choice)).toBe(true);
    const { gives } = STRANGERS[id].choices[choice]!;
    expect(night.candle).toBe(30 + (gives.longer ?? 0) - (gives.burn ?? 0) + (gives.relight ?? 0));
    expect(night.deck).toHaveLength(length + (gives.card ? 1 : 0) - (gives.lose ?? 0));
    expect(night.deck.filter(({ better }) => better)).toHaveLength(gives.practise ?? 0);
    expect(night.keepsakes).toHaveLength(gives.keepsake ? 2 : 1);
  }
});

describe('what is saved', () => {
  it.each(['', 'nonsense', '{}', '[]', '3', '{"dice":1}'])('is nothing in %j', (text) => {
    expect(readNight(text)).toBeNull();
    expect(readBook(text)).toEqual(EMPTY);
  });

  it('is thrown away when it is damaged', () => {
    const night = startNight('past', 0, 1);
    if (night.stage.at === 'doors') knock(night, night.stage.doors[0]!);
    const spoil = (change: (night: Night) => void): Night | null => {
      const copy = structuredClone(night);
      change(copy);
      return readNight(JSON.stringify(copy));
    };
    expect(spoil(() => undefined)).toEqual(night);
    expect(spoil((n) => (n.visit!.move = -1))).toBeNull();
    expect(spoil((n) => (n.visit!.hauntings = { carols: 'x' as unknown as number }))).toBeNull();
    expect(spoil((n) => (n.visit = null))).toBeNull();
    expect(spoil((n) => (n.candle = 0))).toBeNull();
    expect(spoil((n) => (n.thawed = ['suet']))).toBeNull();
    expect(spoil((n) => (n.deck = []))).toBeNull();
  });

  it('counts mornings and opens colder nights', () => {
    const night: Night = { ...startNight('yet', 2, 1), thawed: ['pinch', 'marley'], stage: { at: 'morning' } };
    const book = record({ ...EMPTY, cold: 2 }, night);
    expect(book).toMatchObject({ thawed: ['pinch', 'marley'], cold: 3 });
    expect(mornings(book)).toBe(1);
    expect(readBook(JSON.stringify(book))).toEqual(book);
    expect(join(book, EMPTY)).toEqual(book);
  });
});
