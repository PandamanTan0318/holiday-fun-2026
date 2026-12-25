import { describe, expect, it } from 'vitest';
import { ANOTHER, ITEMS, PEOPLE, SALES, type Sale } from '../../going-gold/src/lots';
import { pickLots, raise, Room, type Lot, type News } from '../../going-gold/src/room';
import { THINGS } from '../../going-gold/src/things';
import { seededRandom } from '../helpers/random';
import { attend } from './pilot';

const lot = (id: string, worth: number): Lot => ({ ...ITEMS.find((item) => item.id === id)!, worth });
const small = (lots: readonly Lot[], room: Sale['room'] = [['ormerod', 40]]): Room => new Room({ ...SALES[0]!, room }, () => 0.5, lots);
/** Let it run until something happens that’s wanted, or it’s sold. */
function until(room: Room, kind: News['kind'], seconds = 90): News | undefined {
  for (let t = 0; t < seconds * 20; t++) {
    const found = room.advance(0.05).find((news) => news.kind === kind || news.kind === 'sold');
    if (found) return found;
  }
  return undefined;
}

describe('the catalogue', () => {
  it('has a picture of everything', () => {
    expect(new Set(ITEMS.map(({ id }) => id)).size).toBe(ITEMS.length);
    for (const id of [...ITEMS.map((item) => item.id), ...[...SALES, ANOTHER].map(({ goal }) => goal.id)]) expect(THINGS[id], id).toBeDefined();
    for (const { low, high } of ITEMS) expect(low).toBeLessThan(high);
  });
  it('never sells the same thing twice in one sale', () => {
    for (let n = 0; n < 60; n++) for (const sale of [...SALES, ANOTHER]) {
      const lots = pickLots(sale, seededRandom(n));
      expect(lots).toHaveLength(sale.lots);
      expect(new Set(lots.map(({ id }) => id)).size).toBe(sale.lots);
      for (const { worth, low, high } of lots) expect(worth >= 1 && worth <= high * 1.6 + 1 && worth >= low * 0.4 - 1).toBe(true);
    }
  });
});

describe('the bidding', () => {
  it('goes up a bit at a time', () => expect([raise(4), raise(19), raise(20), raise(48), raise(50)]).toEqual([5, 20, 22, 50, 55]));
  it('lets you in, but not to bid against yourself', () => {
    const room = small([lot('jug', 10)]);
    room.open();
    expect(room.bid()).toEqual({ kind: 'bid', who: 'you', price: 2 });
    expect(room.bid()).toBeNull();
    expect(room.canBid).toBe(false);
  });
  it('gives you what it was worth, and takes what you said', () => {
    const room = small([lot('jug', 10)], []);
    room.open();
    room.bid();
    expect([until(room, 'call')?.kind, until(room, 'call')?.kind, until(room, 'call')?.kind]).toEqual(['call', 'call', 'sold']);
    expect([room.purse, room.made, room.won]).toEqual([36 - 2 + 10, 8, false]);
    expect(room.over).toBe(false);
  });
  it('takes it off their knees when they win', () => {
    const room = small([lot('jug', 10)]);
    room.open();
    const news = until(room, 'sold') as Extract<News, { kind: 'sold' }>;
    expect(news.who).toBe('ormerod');
    expect(room.rivals[0]!.purse).toBe(40 - news.price);
  });
  it('stops them short, and they show it first', () => {
    const room = small([lot('dinner', 26)]);
    room.open();
    const seen: string[] = [];
    for (let t = 0; t < 2400 && room.selling; t++) {
      for (const news of room.advance(0.05)) seen.push(news.kind);
      if (room.holder === 'ormerod') room.bid();
    }
    expect(seen.indexOf('tell')).toBeGreaterThan(-1);
    expect(seen.indexOf('out')).toBeGreaterThan(seen.indexOf('tell'));
    expect(room.made).toBeGreaterThan(0);
  });
  it('never lets anybody pay what they haven’t got', () => {
    for (let n = 0; n < 40; n++) for (const sale of SALES) {
      const room = attend(sale, seededRandom(n), 'careful');
      expect(room.purse).toBeGreaterThanOrEqual(0);
      for (const { purse } of room.rivals) expect(purse).toBeGreaterThanOrEqual(0);
    }
  });
  it('says no when you can’t afford it', () => {
    const room = new Room({ ...SALES[0]!, purse: 1, room: [] }, () => 0.5, [lot('dinner', 20)]);
    room.open();
    expect(room.asking).toBeGreaterThan(1);
    expect(room.bid()).toBeNull();
  });
  it('sends the keenest one off to move a cart, but not for the last lot', () => {
    const room = small([lot('dinner', 26)], [['ormerod', 40], ['grype', 60]]);
    room.open();
    expect(room.callAway()).toEqual({ kind: 'away', who: 'ormerod' });
    until(room, 'sold');
    room.open();
    expect(room.rivals[0]!.away).toBe(false);
    expect(room.isLast).toBe(true);
    expect(room.callAway()).toBeNull();
  });
});

describe('each sale', () => {
  it.each([...SALES, ANOTHER].map((sale) => [sale.id, sale] as const))('%s is worth paying attention in', (_, sale) => {
    const wins = (how: 'only' | 'careful') => Array.from({ length: 120 }, (__, n) => attend(sale, seededRandom(n * 13 + 5), how)).filter(({ won }) => won).length / 120;
    const [only, careful] = [wins('only'), wins('careful')];
    expect(careful).toBeGreaterThan(0.45);
    expect(careful).toBeGreaterThan(only + 0.1);
    for (const [who] of sale.room) expect(PEOPLE[who]).toBeDefined();
  });
});
