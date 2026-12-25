import { describe, expect, it } from 'vitest';
import { FINDS, LAST } from '../../coal-outside/src/finds';
import { homeFrom, lay, PIES, Pit, place, reachable, SHAFT, TREE, WIDE, type Ground, type News, type Way } from '../../coal-outside/src/pit';
import { crackerCosts, GRADES, kitFrom, NAUGHTY, NEW, nextOrder, pays, TOOLS, weigh, type Order } from '../../coal-outside/src/shop';
import { fresh, readBook, wanted, writeBook } from '../../coal-outside/src/store';
import { DEEP, EARTH, OPEN, STRATA, stratumAt, TOPS, type Piece } from '../../coal-outside/src/strata';
import { PUGH } from '../../coal-outside/src/words';
import { digFor } from './digger';

const LEFT: Way = { x: -1, y: 0 };
const RIGHT: Way = { x: 1, y: 0 };
const DOWN: Way = { x: 0, y: 1 };
/** Plain earth, with whatever’s wanted put in it. */
function plain(things: readonly (readonly [number, number, Piece])[] = [], boars: Ground['boars'] = []): Ground {
  const pieces = new Array<Piece>(DEEP * WIDE).fill(EARTH);
  for (const [x, y, piece] of things) pieces[place(x, y)] = piece;
  return { pieces, finds: new Map(), boars, doors: [] };
}
function run(pit: Pit, way: Way | null, seconds: number): News[] {
  const news: News[] = [];
  for (let t = 0; t < seconds; t += 1 / 60) {
    pit.advance(1 / 60, way);
    news.push(...pit.heard());
  }
  return news;
}
/** One piece of ground, and no further. */
function go(pit: Pit, way: Way): News[] {
  const news: News[] = [];
  pit.advance(1 / 60, way);
  for (let i = 0; i < 400 && pit.going; i += 1) pit.advance(1 / 60, null);
  news.push(...pit.heard());
  return news;
}
const kit = kitFrom(NEW);
const has = (news: readonly News[], is: News['is']): boolean => news.some((one) => one.is === is);

describe('laying a pit', () => {
  it('puts every find in its own Christmas, where it can be got to', () => {
    for (let seed = 0; seed < 40; seed += 1) {
      const ground = lay(seed);
      expect(ground.finds.size).toBe(FINDS.length - 1);
      for (const [spot, id] of ground.finds) expect(stratumAt(Math.floor(spot / WIDE))).toBe(FINDS.find((find) => find.id === id)!.in);
      expect(reachable(ground)).toBe(true);
    }
  });
  it('is the same for the same seed', () => {
    expect(lay(7).pieces.join('')).toBe(lay(7).pieces.join(''));
    expect(lay(7).pieces.join('')).not.toBe(lay(8).pieces.join(''));
  });
  it('has something to say about every stratum', () => {
    expect(PUGH).toHaveLength(STRATA.length);
    STRATA.forEach((_, s) => expect(crackerCosts(s)).toBeGreaterThan(0));
    expect(new Set(FINDS.map(({ id }) => id)).size).toBe(FINDS.length);
  });
});

describe('digging', () => {
  it('fills the sack until it’s full', () => {
    const pit = new Pit(plain(Array.from({ length: 6 }, (_, x) => [x, 1, 'c'] as const)), { ...kit, sack: 4 });
    const news = run(pit, LEFT, 6);
    expect(pit.load).toBe(4);
    expect(has(news, 'full')).toBe(true);
    expect(news.filter(({ is }) => is === 'coal')).toHaveLength(4);
  });
  it('can’t get through stone, but a cracker can, and it leaves the coal', () => {
    const pit = new Pit(plain([[7, 1, 's'], [6, 1, 's'], [8, 2, 'c']]), kit);
    pit.lower(0, 1);
    go(pit, LEFT);
    expect(has(go(pit, LEFT), 'thud')).toBe(true);
    expect(pit.x).toBe(8);
    expect(pit.light()).toBe(true);
    expect(pit.light()).toBe(false);
    run(pit, RIGHT, 1.2);
    run(pit, null, 1);
    expect(pit.at(7, 1)).toBe(OPEN);
    expect(pit.at(6, 1)).toBe(OPEN);
    expect(pit.at(8, 2)).toBe('c');
    expect(pit.pies).toBe(PIES);
  });
  it('swaps the cheapest lump for a better one when it’s full', () => {
    const pit = new Pit(plain([[8, TOPS[2]!, EARTH], [7, TOPS[2]!, 'c']]), { ...kit, sack: 2 }, { pieces: plain([[7, TOPS[2]!, 'c']]).pieces, seen: new Uint8Array(DEEP * WIDE), deepest: 2 });
    pit.lower(2, 0);
    pit.sack = [2, 0, 0, 0, 0];
    run(pit, LEFT, 1.2);
    expect(pit.sack).toEqual([1, 1, 0, 0, 0]);
  });
  it('is never cheaper to climb home than to ring', () => {
    const pit = new Pit(plain(), { ...kit, flask: 500 }, { pieces: plain().pieces, seen: new Uint8Array(DEEP * WIDE), deepest: 9 });
    pit.lower(9, 0);
    const wanted = pit.home;
    run(pit, { x: 0, y: -1 }, 30);
    expect(pit.over).toBe('climbed');
    expect(500 - pit.tea).toBeGreaterThan(wanted);
  });
  it('costs tea, and runs out of it', () => {
    const pit = new Pit(plain(), kit);
    expect(pit.tea).toBe(kit.flask);
    run(pit, LEFT, 2);
    expect(pit.tea).toBeLessThan(kit.flask);
    pit.tea = 0.5;
    run(pit, DOWN, 1);
    expect(pit.over).toBe('asleep');
  });
  it('takes the cage home awake only with the tea for it', () => {
    const pit = new Pit(plain(), kit);
    pit.y = 50;
    pit.tea = homeFrom(50);
    expect(pit.ring()).toBe('home');
    pit.tea = homeFrom(50) - 1;
    expect(pit.ring()).toBe('asleep');
    pit.sack = [3, 0, 1, 0, 0];
    expect(pit.spill()).toBe(1);
    expect(pit.sack).toEqual([2, 0, 1, 0, 0]);
  });
  it('cracks a line of ice', () => {
    const pit = new Pit(plain([[7, 1, 'i'], [6, 1, 'i'], [5, 1, 'i']]), kit);
    go(pit, LEFT);
    expect(has(go(pit, LEFT), 'crack')).toBe(true);
    expect(pit.at(5, 1)).toBe(OPEN);
    expect(pit.x).toBe(7);
  });
  it('opens a gallery at each new Christmas, with a shaft to it', () => {
    const pit = new Pit(plain(), { ...kit, flask: 500 });
    run(pit, LEFT, 0.7);
    for (let i = 0; i < 12; i += 1) go(pit, DOWN);
    expect(pit.deepest).toBe(1);
    for (let y = 1; y <= TOPS[1]!; y += 1) expect(pit.at(SHAFT, y)).toBe(OPEN);
    pit.lower(1, 0);
    expect([pit.x, pit.y]).toEqual([SHAFT, TOPS[1]]);
  });
});

describe('what’s down there', () => {
  it('drops a pudding on anybody who digs under it and stays', () => {
    const pit = new Pit(plain([[8, 1, EARTH], [7, 1, 'p']]), kit);
    go(pit, LEFT);
    go(pit, DOWN);
    go(pit, LEFT);
    expect([pit.x, pit.y]).toEqual([7, 2]);
    const news = run(pit, null, 1.5);
    expect(news.some((one) => one.is === 'ouch' && one.by === 'pudding')).toBe(true);
    expect(pit.pies).toBe(PIES - 1);
    expect(pit.at(7, 1)).toBe(OPEN);
  });
  it('lets a pudding land if there’s nobody there', () => {
    const pit = new Pit(plain([[6, 2, 'p']]), kit);
    go(pit, LEFT);
    go(pit, DOWN);
    go(pit, DOWN);
    go(pit, LEFT);
    go(pit, LEFT);
    go(pit, LEFT);
    go(pit, LEFT);
    run(pit, null, 1.5);
    expect(pit.at(6, 2)).toBe(OPEN);
    expect(pit.at(6, 3)).toBe('p');
    expect(pit.pies).toBe(PIES);
  });
  it('smells sprouts before it digs them', () => {
    const pit = new Pit(plain([[6, 1, 'g']]), kit);
    expect(has(go(pit, LEFT), 'smell')).toBe(true);
    go(pit, LEFT);
    expect(pit.pies).toBe(PIES);
    expect(run(pit, LEFT, 0.5).some((one) => one.is === 'ouch' && one.by === 'gas')).toBe(true);
  });
  it('sets a boar on whoever’s in the way', () => {
    const y = TOPS[6]!;
    const pit = new Pit(plain([[4, y, OPEN], [5, y, OPEN], [6, y, OPEN], [7, y, OPEN]], [{ x: 4, y }]), kit, { pieces: plain([[4, y, OPEN], [5, y, OPEN], [6, y, OPEN], [7, y, OPEN]]).pieces, seen: new Uint8Array(DEEP * WIDE), deepest: 6 });
    pit.lower(6, 0);
    const news = run(pit, null, 3);
    expect(has(news, 'charge')).toBe(true);
    expect(news.some((one) => one.is === 'ouch' && one.by === 'boar')).toBe(true);
  });
  it('fines you where Christmas was banned, and never more than there is', () => {
    const pit = new Pit(plain(), kit, { pieces: plain().pieces, seen: new Uint8Array(DEEP * WIDE), deepest: 5 });
    pit.lower(5, 0);
    pit.sack = [2, 0, 1, 0, 0];
    const fined = run(pit, null, 12).find((one) => one.is === 'fined');
    expect(fined).toMatchObject({ lumps: 3 });
    expect(pit.load).toBe(0);
    expect(pit.pies).toBe(PIES);
  });
  it('finds the tree', () => {
    const ground = lay(3);
    const pit = new Pit(ground, kit, { pieces: ground.pieces, seen: new Uint8Array(DEEP * WIDE), deepest: 9 });
    [pit.x, pit.y] = [TREE.x, TREE.y - 3];
    expect(has(run(pit, DOWN, 1), 'tree')).toBe(true);
  });
});

describe('the top', () => {
  const order = (kind: number, wants: number, got = 0): Order => ({ who: 0, kind, wants, got });
  it('fills the list first, and sells the rest', () => {
    const { orders, done, sold, paid } = weigh([7, 2, 0, 0, 0], [order(0, 4), order(1, 3), order(0, 1)]);
    expect(done).toHaveLength(2);
    expect(orders).toEqual([order(1, 3, 2)]);
    expect(sold).toBe(7 * 2 + 2 * 5);
    expect(paid).toBe(pays(order(0, 4)) + pays(order(0, 1)));
  });
  it('never names the same person twice at once, or asks for what can’t be got yet', () => {
    const about: Order[] = [];
    for (let i = 0; i < 200; i += 1) {
      const next = nextOrder(5, i, i % STRATA.length, about);
      expect(about.map(({ who }) => who)).not.toContain(next.who);
      expect(next.kind).toBeLessThanOrEqual(STRATA[i % STRATA.length]!.coal);
      expect(NAUGHTY[next.who]).toBeDefined();
      about.push(next);
      if (about.length > 2) about.shift();
    }
  });
  it('gets better and dearer', () => {
    for (const tool of TOOLS) GRADES[tool].slice(1).forEach((grade, i) => {
      expect(grade.does).toBeGreaterThan(GRADES[tool][i]!.does);
      expect(grade.costs).toBeGreaterThan(GRADES[tool][i]!.costs);
    });
  });
});

describe('what’s kept', () => {
  it('comes back the same', () => {
    const ground = lay(11);
    const seen = new Uint8Array(DEEP * WIDE).map((_, i) => (i % 3 === 0 ? 1 : 0));
    const spot = [...ground.finds.keys()][0]!;
    const book = { ...fresh(11), pieces: ground.pieces, seen, deepest: 3, money: 40, crackers: 2, orders: [nextOrder(11, 1, 3, [])], named: 1, trips: 4, heap: 30, found: ['tape', LAST], marks: [spot], ended: true, best: 4, stop: 2, sack: [1, 2, 0, 0, 0], coins: 9 };
    expect(readBook(writeBook(book))).toEqual(book);
  });
  it.each([null, '', '[]', '7', '{"seed":"x"}', 'null'])('starts again from %j', (text) => expect(readBook(text)).toBeNull());
  it('puts up with nonsense', () => {
    const book = readBook(JSON.stringify({ seed: 1, pieces: 'zz', seen: 4, deepest: 99, levels: { drill: 70 }, money: -4, orders: [null, { who: 999 }], found: ['tape', 'tape', 'gold'], marks: ['x'], sack: [1], stop: 8 }))!;
    expect(book).toMatchObject({ pieces: null, deepest: 0, money: 0, orders: [], found: ['tape'], marks: [], sack: null, stop: 0 });
    expect(book.levels.drill).toBe(GRADES.drill.length - 1);
  });
  it('knows what’s left for a map to mark', () => {
    const book = fresh(4);
    expect(wanted(book, 0)).toHaveLength(4);
    expect(wanted({ ...book, found: ['tape'], marks: [wanted({ ...book, found: ['tape'] }, 0)[0]!] }, 0)).toHaveLength(2);
  });
});

describe('a whole pit', () => {
  it.each([1, 2, 3, 4, 5, 6])('can be dug to the bottom, seed %i, in a sensible number of trips', (seed) => {
    const { reachedTree, trips, finds } = digFor(seed);
    expect(reachedTree).toBe(true);
    expect(trips.length).toBeGreaterThan(9);
    expect(trips.length).toBeLessThan(45);
    expect(new Set(finds).size).toBe(finds.length);
  });
});
