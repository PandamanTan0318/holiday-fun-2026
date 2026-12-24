import { describe, expect, it } from 'vitest';
import { house } from '../../elephant-in-the-room/src/parties';
import { Party, YOU, type Move } from '../../elephant-in-the-room/src/party';
import { bringHome, invitations, NOTHING, read, resume } from '../../elephant-in-the-room/src/store';

describe('what is saved', () => {
  it.each([null, '', 'nonsense', '[]', '4', '{"shelf":7,"been":-1,"won":"all","unfinished":3}'])('starts afresh from %j', (text) => {
    expect(read(text)).toEqual(NOTHING);
  });

  it('keeps what makes sense', () => {
    const saved = read('{"shelf":["cat","sofa","cat"],"been":2,"won":[1,1,5,"x"],"unfinished":{"party":9,"seed":1,"moves":[]}}');
    expect(saved).toEqual({ shelf: ['cat'], been: 2, won: [1], unfinished: null });
  });

  it('survives being written and read, and shows the next invitation', () => {
    const saved = { shelf: ['pie', 'elephant'], been: 7, won: [0, 6], unfinished: null };
    expect(read(JSON.stringify(saved))).toEqual(saved);
    expect(invitations(saved)).toBe(8);
    expect(invitations(NOTHING)).toBe(6);
  });
});

describe('a party somebody slipped out of', () => {
  it('is just as it was left', () => {
    for (let seed = 0; seed < 50; seed++) {
      const party = new Party(house(4), seed);
      const moves: Move[] = [];
      for (let i = 0; i < 6 && party.stage !== 'over'; ) {
        if (party.actor !== YOU) {
          party.play(party.guestMove());
          continue;
        }
        const move: Move = party.stage === 'say' ? { do: 'say', how: 'rave' } : party.stage === 'last' ? { do: 'keep' } : { do: 'open', thing: party.things.findIndex(({ where }) => where === 'heap') };
        party.play(move);
        moves.push(move);
        i++;
      }
      while (party.stage !== 'over' && party.actor !== YOU) party.play(party.guestMove());
      const back = resume({ party: 4, seed, moves });
      if (party.stage === 'over') expect(back).toBeNull();
      else expect([back?.stage, back?.things, back?.seats]).toEqual([party.stage, party.things, party.seats]);
    }
  });

  it('is forgotten if it can’t have happened', () => {
    expect(resume({ party: 0, seed: 1, moves: [{ do: 'keep' }] })).toBeNull();
    expect(resume({ party: 0, seed: 1, moves: [{ do: 'open', thing: 99 }] })).toBeNull();
    expect(resume({ party: 0, seed: 1, moves: [{ do: 'open', thing: '1' as unknown as number }] })).toBeNull();
    expect(read(JSON.stringify({ ...NOTHING, unfinished: { party: 0, seed: 1, moves: ['x', null] } })).unfinished).toBeNull();
  });
});

it('brings home what you ended up with', () => {
  const party = new Party(house(0), 2);
  while (party.stage !== 'over') {
    party.play(party.actor !== YOU ? party.guestMove() : party.stage === 'say' ? { do: 'say', how: 'nothing' } : party.stage === 'last' ? { do: 'keep' } : { do: 'open', thing: party.things.findIndex(({ where }) => where === 'heap') });
  }
  const saved = bringHome(NOTHING, 0, party);
  expect(saved.shelf).toEqual([party.things[party.seats[YOU]!.holding!]!.gift.id]);
  expect(saved.been).toBe(1);
  expect(saved.won).toEqual(party.won ? [0] : []);
});
