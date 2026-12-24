import { describe, expect, it } from 'vitest';
import { GIFTS, isElephant, isFood, SHELF, TAGS } from '../../elephant-in-the-room/src/gifts';
import { CAST } from '../../elephant-in-the-room/src/guests';
import { house, HOUSES } from '../../elephant-in-the-room/src/parties';
import { hearts, mood, Party, YOU, type Happening, type Move } from '../../elephant-in-the-room/src/party';
import { chance } from '../../elephant-in-the-room/src/random';
import { thing } from '../../elephant-in-the-room/src/things';

/** Every move the player could make. */
function choices(party: Party): Move[] {
  const all: Move[] = [
    ...party.things.flatMap((_, i): Move[] => [{ do: 'open', thing: i }, { do: 'take', thing: i }, { do: 'feel', thing: i }]),
    { do: 'say', how: 'rave' }, { do: 'say', how: 'polite' }, { do: 'say', how: 'nothing' }, { do: 'keep' },
  ];
  return all.filter((move) => party.can(move));
}

function playOut(party: Party, decide: (moves: Move[]) => Move, each: (happening: Happening) => void = () => undefined): void {
  for (let i = 0; party.stage !== 'over'; i++) {
    if (i > 400) throw new Error('The party never ends');
    party.play(party.actor === YOU ? decide(choices(party)) : party.guestMove()).forEach(each);
  }
}

describe('the presents', () => {
  it('are all different, drawn, and spread over the tags', () => {
    expect(new Set(SHELF.map(({ id }) => id)).size).toBe(42);
    for (const { id, tags } of SHELF) {
      expect(thing(id)).toContain('<svg');
      expect(new Set(tags).size).toBe(tags.length);
    }
    for (const tag of TAGS) expect(GIFTS.filter(({ tags }) => tags.includes(tag)).length, tag).toBeGreaterThanOrEqual(9);
  });

  it('are loved by exactly one guest for each tag', () => {
    expect(Object.values(CAST).map(({ loves }) => loves).sort()).toEqual([...TAGS].sort());
  });
});

describe('a party', () => {
  it.each(Array.from({ length: 24 }, (_, i) => i))('number %i always ends with everybody holding one thing', (number) => {
    for (let seed = 0; seed < 60; seed++) {
      const roll = chance(seed * 97 + number);
      const party = new Party(house(number), seed);
      expect(party.things.filter(({ gift }) => isElephant(gift))).toHaveLength(party.house.elephants);
      expect(party.things.filter(({ gift }) => isFood(gift))).toHaveLength(party.house.food);
      playOut(party, (moves) => {
        expect(moves.length).toBeGreaterThan(0);
        return moves[Math.floor(roll() * moves.length)]!;
      });
      const held = party.seats.map(({ holding }) => holding);
      expect(held).not.toContain(null);
      expect(new Set(held).size).toBe(held.length);
      expect(party.things.every(({ where }, i) => (where === 'held') === held.includes(i))).toBe(true);
      // Nobody sits with an elephant while there is food about.
      const gifts = held.map((i) => party.things[i!]!.gift);
      expect(gifts.some(isElephant) && gifts.some(isFood)).toBe(false);
      expect(party.won).toBe(party.result[YOU] === Math.max(...party.result));
    }
  });

  it('goes the same way for the same seed and moves', () => {
    const log = (): string => {
      const out: Happening[] = [];
      playOut(new Party(HOUSES[5]!, 1234), (moves) => moves[0]!, (happening) => out.push(happening));
      return JSON.stringify(out);
    };
    expect(log()).toBe(log());
  });

  it('starts and ends with the player', () => {
    const party = new Party(HOUSES[0]!, 5);
    expect(party.actor).toBe(YOU);
    const turns: Happening[] = [];
    playOut(party, (moves) => moves.find((move) => move.do === 'keep') ?? moves.find((move) => move.do === 'say') ?? moves.find((move) => move.do === 'open')!, (happening) => happening.what === 'turn' && turns.push(happening));
    expect(turns.at(-1)).toEqual({ what: 'turn', seat: YOU, why: 'last' });
  });

  it('never lets a present go straight back, or a safe one go at all', () => {
    for (let seed = 0; seed < 200; seed++) {
      const party = new Party(HOUSES[1]!, seed);
      const roll = chance(seed);
      let taken = new Set<number>();
      playOut(party, (moves) => moves[Math.floor(roll() * moves.length)]!, (happening) => {
        if (happening.what === 'take') {
          expect(taken.has(happening.thing)).toBe(false);
          taken.add(happening.thing);
        }
        if (happening.what === 'open' || happening.what === 'eat') taken = new Set();
      });
      for (const { taken: times } of party.things) expect(times).toBeLessThanOrEqual(2);
    }
  });

  it('passes to the left only at Nana Joan’s, and nobody loses anything', () => {
    let passes = 0;
    const party = new Party(HOUSES[3]!, 8);
    playOut(party, (moves) => moves.at(-1)!, (happening) => {
      if (happening.what !== 'pass') return;
      passes++;
      const held = happening.held.filter((thing) => thing !== null);
      expect(new Set(held).size).toBe(held.length);
    });
    expect(passes).toBe(2);
  });

  it('refuses what is not allowed', () => {
    const party = new Party(HOUSES[0]!, 3);
    expect(() => party.play({ do: 'keep' })).toThrow();
    expect(() => party.play({ do: 'take', thing: 0 })).toThrow();
    party.play({ do: 'feel', thing: 0 });
    expect(party.can({ do: 'feel', thing: 1 })).toBe(false);
  });
});

describe('hearts', () => {
  const seat = new Party(HOUSES[1]!, 1).seats[YOU]!;
  const gift = (id: string) => SHELF.find((one) => one.id === id)!;
  const like = { ...seat, loves: ['old', 'cosy'], dislikes: 'noisy' } as const;

  it('count what somebody loves and what they can’t stand', () => {
    expect(hearts(like, gift('quilt'))).toBe(5);
    expect(hearts(like, gift('map'))).toBe(3);
    expect(hearts(like, gift('canoe'))).toBe(1);
    expect(hearts(like, gift('drums'))).toBe(0);
    expect(mood(like, gift('quilt'))).toBe('wow');
    expect(mood(like, gift('drums'))).toBe('ugh');
  });

  it('are none for an elephant, unless it’s all you ever wanted', () => {
    expect(hearts(like, gift('elephant'))).toBe(0);
    expect(hearts({ ...like, wantsElephant: true }, gift('elephant'))).toBe(5);
  });
});

describe('the guests', () => {
  /** How often anybody takes the player’s first present before it is their go again. */
  const tempted = (how: 'rave' | 'polite'): number => {
    let count = 0;
    for (let seed = 0; seed < 300; seed++) {
      const party = new Party(HOUSES[1]!, seed);
      party.play({ do: 'open', thing: 0 });
      party.play({ do: 'say', how });
      while (party.actor !== YOU) count += party.play(party.guestMove()).filter((happening) => happening.what === 'take' && happening.thing === 0).length;
    }
    return count;
  };

  it('want what you rave about, and not what you’re polite about', () => {
    expect(tempted('rave')).toBeGreaterThan(tempted('polite') * 1.5);
  });

  it('never include a grandad who takes things', () => {
    for (let seed = 0; seed < 100; seed++) {
      const party = new Party(HOUSES[0]!, seed);
      playOut(party, (moves) => moves[0]!, (happening) => {
        if (happening.what === 'take') expect(party.seats[happening.seat]!.guest).not.toBe('ted');
      });
    }
  });

  it('can be beaten by somebody sensible, but not every time', () => {
    for (const number of [0, 2, 5]) {
      let won = 0;
      for (let seed = 0; seed < 300; seed++) {
        const party = new Party(HOUSES[number]!, seed);
        const you = party.seats[YOU]!;
        const worth = (move: Move): number => {
          if (move.do === 'take') return hearts(you, party.things[move.thing]!.gift) + 0.1;
          if (move.do === 'keep') return hearts(you, party.things[you.holding!]!.gift) + 0.2;
          return move.do === 'open' ? 2.5 : move.do === 'say' ? 1 : -1;
        };
        playOut(party, (moves) => [...moves].sort((a, b) => worth(b) - worth(a))[0]!);
        won += party.won ? 1 : 0;
      }
      expect(won / 300, HOUSES[number]!.name).toBeGreaterThan(0.15);
      expect(won / 300, HOUSES[number]!.name).toBeLessThan(0.8);
    }
  });
});
