import { describe, expect, it } from 'vitest';
import { CARD_IDS, CARDS, face, type CardId, type Held } from '../../more-of-gravy/src/cards';
import { Haunt, type Haunter } from '../../more-of-gravy/src/haunt';
import type { KeepsakeId } from '../../more-of-gravy/src/keepsakes';
import { MISER_IDS, MISERS, type MiserId } from '../../more-of-gravy/src/misers';
import { describe as say } from '../../more-of-gravy/src/words';

/** A visit with exactly these cards in the hand. */
function visit(who: MiserId, ids: readonly CardId[], keepsakes: KeepsakeId[] = [], better = false): Haunt {
  const night: Haunter = { dice: 7, candle: 40, candleMax: 60, keepsakes, cold: 0, crowned: false };
  const deck: Held[] = Array.from({ length: 12 }, (_, key) => ({ key: key + 100, id: 'hands', better: false }));
  const haunt = Haunt.start(night, who, deck);
  haunt.visit.hand = ids.map((id, key) => ({ key, id, better }));
  haunt.visit.wisps = 20;
  return haunt;
}

describe('a visit', () => {
  it('makes warmth stronger with every bit of Fright', () => {
    const haunt = visit('pinch', ['rattle', 'word']);
    haunt.play(0);
    expect(haunt.visit.fright).toBe(3);
    haunt.play(1);
    expect(haunt.visit.frost).toBe(haunt.visit.frostMax - 8);
  });

  it('lets Doubt soak up Fright, then warmth, but not melting', () => {
    const haunt = visit('pinch', ['rattle', 'word', 'school']);
    haunt.visit.doubt = 5;
    haunt.play(0);
    expect(haunt.visit).toMatchObject({ doubt: 2, fright: 0 });
    haunt.play(1);
    expect(haunt.visit).toMatchObject({ doubt: 0, frost: haunt.visit.frostMax - 3 });
    haunt.play(2);
    haunt.visit.doubt = 50;
    haunt.endTurn();
    expect(haunt.visit).toMatchObject({ homesick: 3, frost: haunt.visit.frostMax - 7 });
  });

  it('ends the turn and puts off their go when they faint', () => {
    const haunt = visit('pinch', ['kerchief', 'rattle', 'word']);
    const { nerve } = haunt.visit;
    const next = haunt.coming;
    haunt.play(0);
    expect(haunt.wouldFaint(haunt.visit.hand[0]!)).toBe(true);
    haunt.play(1);
    expect(haunt.visit).toMatchObject({ turn: 2, fright: 0, doubt: 6, nerve: nerve + 2 });
    expect(haunt.night.candle).toBe(40);
    expect(haunt.coming).toBe(next);
  });

  it('keeps huffs off the candle with Shelter, for one turn', () => {
    const haunt = visit('pinch', ['hands']);
    haunt.play(0);
    haunt.endTurn();
    expect(haunt.night.candle).toBe(38);
    expect(haunt.visit.shelter).toBe(0);
  });

  it('ends when the candle goes out, unless there is a paper crown', () => {
    const haunt = visit('pinch', []);
    haunt.night.candle = 3;
    haunt.endTurn();
    expect(haunt.visit.over).toBe('out');
    const crowned = visit('pinch', [], ['crown']);
    crowned.night.candle = 3;
    crowned.endTurn();
    expect(crowned.visit.over).toBeNull();
    expect(crowned.night.candle).toBe(15);
  });

  it('ends when all the Frost has gone', () => {
    const haunt = visit('pinch', ['word']);
    haunt.visit.frost = 4;
    expect(haunt.play(0).at(-1)?.what).toBe('thawed');
    expect(haunt.visit.over).toBe('thawed');
    expect(haunt.endTurn()).toEqual([]);
  });

  it('keeps hauntings in the room and gives nuisances back', () => {
    const haunt = visit('pinch', ['carols']);
    haunt.play(0);
    expect(haunt.visit.discard).toEqual([]);
    haunt.endTurn();
    expect(haunt.visit.frost).toBe(haunt.visit.frostMax - 3);
    haunt.endTurn();
    expect([...haunt.visit.pile, ...haunt.visit.hand, ...haunt.visit.discard].filter(({ id }) => id === 'bill')).toHaveLength(1);
  });

  it('brings Scrooge halfway through the last visit, once', () => {
    const haunt = visit('marley', ['word', 'word']);
    haunt.visit.frost = haunt.visit.frostMax / 2 + 2;
    expect(haunt.play(0).map(({ what }) => what)).toContain('scrooge');
    expect(haunt.night.candle).toBe(55);
    expect(haunt.play(1).map(({ what }) => what)).not.toContain('scrooge');
  });
});

describe('what misers are like', () => {
  it('Miss Frine corrects every third card', () => {
    const haunt = visit('frine', ['hands', 'hands', 'hands']);
    [0, 1, 2].forEach((key) => haunt.play(key));
    expect(haunt.visit.doubt).toBe(4);
  });
  it('the Professor explains two of a colour', () => {
    const haunt = visit('sneep', ['hands', 'pudding', 'hands', 'hands']);
    [0, 1, 2].forEach((key) => haunt.play(key));
    expect(haunt.visit.doubt).toBe(0);
    haunt.play(3);
    expect(haunt.visit.doubt).toBe(3);
  });
  it('the Colonel misses the first Fright', () => {
    const haunt = visit('colonel', ['rattle', 'rattle']);
    haunt.play(0);
    expect(haunt.visit.fright).toBe(0);
    haunt.play(1);
    expect(haunt.visit.fright).toBe(3);
  });
  it('the brothers stay frightened, and others calm down by half', () => {
    for (const [who, left] of [['twins', 7], ['pinch', 3]] as const) {
      const haunt = visit(who, ['kerchief']);
      haunt.play(0);
      haunt.endTurn();
      expect(haunt.visit.fright).toBe(left);
    }
  });
  it('Mrs Dredge fines cards that cost nothing', () => {
    const haunt = visit('dredge', ['knocker']);
    haunt.play(0);
    expect(haunt.night.candle).toBe(38);
  });
});

describe('cards', () => {
  it.each(CARD_IDS)('%s says what it really does', (id) => {
    for (const better of [false, true]) {
      const haunt = visit('pinch', [id, 'hands', 'hands'], [], better);
      haunt.visit.frost = 500;
      haunt.visit.fright = 4;
      const card = haunt.visit.hand[0]!;
      const text = say(card, haunt);
      const events = haunt.play(0);
      const warm = events.flatMap((event) => (event.what === 'warm' ? [event.n] : []));
      if (id === 'stone') continue;
      const promised = /Warm [^.]*\((\d+) now\)/.exec(text)?.[1] ?? /Warm (\d+)/.exec(text)?.[1];
      expect(warm[0]?.toString()).toBe(promised);
      if (promised && /twice/.test(text)) expect(warm).toHaveLength(2);
    }
  });

  it('get better with practice, all but nuisances', () => {
    for (const id of CARD_IDS) {
      const [plain, better] = [face({ id, better: false }), face({ id, better: true })];
      if (CARDS[id].suit === 'nuisance') expect(better).toEqual(plain);
      else expect(better).not.toEqual(plain);
    }
  });
});

it('gives every miser something to say and something to give', () => {
  for (const id of MISER_IDS) {
    expect(MISERS[id].lines.thaw.length).toBeGreaterThan(10);
    if (id !== 'marley') expect(MISERS[id].gift).toBeDefined();
  }
});
