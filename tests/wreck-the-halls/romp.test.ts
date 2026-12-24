import { describe, expect, it } from 'vitest';
import { bestPounce, causeOf, itemise, NOTES, SONG } from '../../wreck-the-halls/src/claim';
import { HALLS, PAWS, pawsFor, type Hall } from '../../wreck-the-halls/src/halls';
import { Romp, worthOf, type Put } from '../../wreck-the-halls/src/romp';
import { FLOOR, POUNCES, STEP, TALL, WIDE } from '../../wreck-the-halls/src/size';
import { BLANK, claim, lodging, open, readFile } from '../../wreck-the-halls/src/store';
import { KINDS, kind, type ThingId } from '../../wreck-the-halls/src/things';
import { EVENINGS, type Move } from './evenings';

function play(hall: Hall, moves: readonly Move[]): Romp {
  const romp = new Romp(hall.room, hall.cat);
  let next = 0;
  let since = 0;
  for (let step = 0; step < 9000 && !romp.over; step++) {
    if (romp.ready) {
      const [vx, vy] = moves[next++] ?? [0, -5];
      romp.pounce(vx, vy);
      since = 0;
    } else if (romp.puffable && moves[next - 1]?.[2] === since) romp.puff();
    romp.step();
    since++;
  }
  return romp;
}
const wait = (romp: Romp, seconds: number): void => {
  for (let i = 0; i < seconds / STEP; i++) romp.step();
};
const room = (...things: [ThingId, number, number][]): Put[] => things.map(([id, x, y]) => ({ id, x, y }));

describe.each(HALLS.map((hall) => [hall.id, hall] as const))('the hall called %s', (id, hall) => {
  it('stays put until somebody pounces', () => {
    const romp = new Romp(hall.room, hall.cat);
    for (const { body } of romp.things) body.setAwake(true);
    wait(romp, 3);
    for (const { body, x, y, kind: about } of romp.things) {
      if (about.floats) continue;
      expect(Math.hypot(body.getPosition().x - x, body.getPosition().y - (y - about.h / 2)), `how far the ${about.name[0]} moved`).toBeLessThan(0.1);
    }
    expect(romp.ruin).toBe(0);
  });
  it('fits in the room, with one thing not to touch at most', () => {
    for (const { id, x, y } of hall.room) {
      expect(x - kind(id).w / 2, id).toBeGreaterThan(-0.12);
      expect(x + kind(id).w / 2, id).toBeLessThan(WIDE + 0.12);
      expect(y, id).toBeLessThanOrEqual(FLOOR);
      expect(y - kind(id).h, id).toBeGreaterThan(0);
    }
    expect(hall.room.filter(({ dear }) => dear)).toHaveLength(id === 'last' ? 0 : 1);
  });
  it('can be wrecked for three paws in nine pounces', () => {
    const romp = play(hall, EVENINGS[id]!);
    expect(romp.over).toBe(true);
    expect(pawsFor(romp.ruin, romp.worth)).toBe(3);
    expect(romp.ruin).toBe(romp.log.reduce((sum, { price }) => sum + price, 0));
    expect(romp.ruin).toBeLessThanOrEqual(romp.worth);
  });
  it('always lets her go again, and always ends', () => {
    // Mad pounces in every direction.
    for (let go = 0; go < 6; go++) {
      const romp = play(hall, Array.from({ length: POUNCES }, (_, i): Move => {
        const angle = ((go * 7 + i * 11) % 24) * (Math.PI / 12);
        return [Math.cos(angle) * 16, Math.sin(angle) * 16, i % 2 ? 9 + go * 5 : 0];
      }));
      expect(romp.over).toBe(true);
      expect(romp.time).toBeLessThan(60);
      const { x, y } = romp.cat.getPosition();
      expect(x > 0 && x < WIDE && y > 0 && y < TALL).toBe(true);
    }
  });
});

describe('a romp', () => {
  it('does the same damage for the same pounces', () => {
    const [one, two] = [play(HALLS[0]!, EVENINGS.front!), play(HALLS[0]!, EVENINGS.front!)];
    expect(two.log).toEqual(one.log);
  });
  it('gives nine pounces, one at a time', () => {
    const romp = new Romp([], [6, FLOOR]);
    expect(romp.puff()).toBe(false);
    expect(romp.pounce(3, -9)).toBe(true);
    expect(romp.pounce(3, -9)).toBe(false);
    expect(romp.puff()).toBe(true);
    expect(romp.puff()).toBe(false);
    wait(romp, 5);
    expect(romp.ready || romp.over).toBe(true);
  });
  it('breaks china that falls off a table, and not a table', () => {
    const romp = new Romp(room(['console', 8, FLOOR], ['vase', 8.9, FLOOR - 1.1]), [5, FLOOR]);
    romp.pounce(14, -7);
    wait(romp, 3);
    expect(romp.log.map(({ id }) => id)).toContain('vase');
    expect(romp.things.some(({ id }) => id === 'console')).toBe(true);
  });
  it('brings a chandelier down', () => {
    const romp = new Romp(room(['chandelier', 6, 5]), [6, FLOOR]);
    romp.pounce(0, -16);
    wait(romp, 2);
    expect(romp.log).toMatchObject([{ id: 'chandelier', how: 'fell', pounce: 1 }]);
  });
  it('takes the cloth, and the cakes, with her', () => {
    const romp = new Romp(room(['trestle', 6, FLOOR], ['sponge', 5, FLOOR - 1.2], ['sponge', 7.4, FLOOR - 1.2]), [2, FLOOR]);
    romp.pounce(16, -2);
    wait(romp, 3);
    expect(romp.things.find(({ id }) => id === 'trestle')!.bare).toBe(true);
    expect(romp.log.some(({ id }) => id === 'sponge')).toBe(true);
  });
  it('counts one bounce a pounce, and doesn’t go on for ever', () => {
    const romp = new Romp(room(['trampoline', 6, FLOOR]), [6, FLOOR - 0.4]);
    romp.pounce(0, -9);
    wait(romp, 4.2);
    expect(romp.bounces).toBe(1);
    expect(romp.ready).toBe(true);
  });
  it('is over as soon as there’s nothing left', () => {
    const romp = new Romp(room(['glass', 7, FLOOR]), [5, FLOOR]);
    romp.pounce(14, -2);
    wait(romp, 3);
    expect(romp.over).toBe(true);
    expect(romp.pounces).toBe(1);
  });
});

describe('the prices', () => {
  it('count what’s inside things too', () => expect(worthOf(room(['tree', 5, FLOOR]))).toBe(KINDS.tree.price + 5 * KINDS.bauble.price));
  it('put something in the way of everything that costs anything', () => {
    for (const [id, about] of Object.entries(KINDS) as [ThingId, ReturnType<typeof kind>][]) if (about.price > 0) expect(!!(about.tough ?? about.tips ?? about.hung), id).toBe(true);
  });
  it('are worth paws', () => {
    expect(pawsFor(0, 100)).toBe(0);
    expect(PAWS.map((share) => pawsFor(share * 100, 100))).toEqual([1, 2, 3]);
  });
});

describe('the extras', () => {
  const evening = (id: string) => play(HALLS.find((hall) => hall.id === id)!, EVENINGS[id]!).report();
  it('can’t be had for nothing', () => {
    for (const { room, cat, mischief } of HALLS) {
      const report = new Romp(room, cat).report();
      for (const one of mischief) expect(one.done(report), one.text).toBe(false);
    }
  });
  it('notice the thing they asked you not to touch', () => expect(HALLS[0]!.mischief[0]!.done(evening('front'))).toBe(true));
});

describe('the claim form', () => {
  const spoil = (id: ThingId, pounce = 1, dear = false) => ({ id, dear, price: kind(id).price, how: 'broke' as const, pounce });
  it('lists the dearest first, and what they asked about before that', () => {
    expect(itemise([spoil('plate'), spoil('plate'), spoil('clock'), spoil('vase', 1, true)])).toEqual([
      { text: 'One vase, the one we mentioned', price: 45, dear: true },
      { text: 'One grandfather clock', price: 400, dear: false },
      { text: 'Two plates', price: 24, dear: false },
    ]);
  });
  it('puts the small stuff together, and still adds up', () => {
    const log = (['plate', 'plate', 'clock', 'vase', 'lamp', 'frame', 'tree'] as const).map((id) => spoil(id));
    const lines = itemise(log, 4);
    expect(lines).toHaveLength(4);
    expect(lines[3]!.text).toBe('Four other things');
    expect(lines.reduce((sum, { price }) => sum + price, 0)).toBe(log.reduce((sum, { price }) => sum + price, 0));
  });
  it('knows the best pounce', () => expect(bestPounce({ ...new Romp([], [6, FLOOR]).report(), pounces: 3, log: [spoil('plate', 1), spoil('clock', 3)] })).toEqual({ pounce: 3, ruin: 400 }));
  it('has a different excuse every time', () => expect(new Set([0, 1, 2, 3].map((n) => causeOf(HALLS[1]!, n))).size).toBe(4));
  it('has a note for every la', () => expect([SONG.length, NOTES.length]).toEqual([POUNCES, POUNCES]));
});

describe('the saved claims', () => {
  const front = HALLS[0]!;
  it('keep the best of everything', () => {
    const file = claim(claim(BLANK, front, 2, 600, ['plates']), front, 1, 400, ['dear', 'nonsense']);
    expect(file).toEqual({ halls: { front: { paws: 2, ruin: 600, mischief: ['dear', 'plates'] } }, total: 1000, claims: 2 });
    expect(readFile(JSON.stringify(file))).toEqual(file);
  });
  it('open the next hall once somebody’s had enough', () => {
    expect([open(BLANK, 0), open(BLANK, 1)]).toEqual([true, false]);
    expect(open(claim(BLANK, front, 0, 5, []), 1)).toBe(false);
    const file = claim(BLANK, front, 1, 500, []);
    expect([open(file, 1), open(file, 2), lodging(file)]).toEqual([true, false, 1]);
  });
  it.each([null, '', '{', '7', 'null', '[]', '{"halls":7}', '{"halls":{"front":3},"total":-1,"claims":"x"}'])('survive %j', (text) => expect(readFile(text)).toEqual(BLANK));
});
