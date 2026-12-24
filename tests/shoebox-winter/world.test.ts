import { describe, expect, it } from 'vitest';
import type { FindId } from '../../shoebox-winter/src/finds';
import { FINDS, readFinds } from '../../shoebox-winter/src/finds';
import { M, NATURE, TOOLS } from '../../shoebox-winter/src/matter';
import { build, SCENES } from '../../shoebox-winter/src/scenes';
import { pack, unpack } from '../../shoebox-winter/src/store';
import { CROWD, HIGH, WIDE, World } from '../../shoebox-winter/src/world';

const FLOOR = 100;

/** A quiet box with a felt floor. */
function box(seed = 7): World {
  const world = new World(seed);
  world.snowing = false;
  slab(world, 0, FLOOR, WIDE - 1, HIGH - 1, M.felt);
  return world;
}
function slab(world: World, x0: number, y0: number, x1: number, y1: number, matter: number, aux = 0): void {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) world.put(x, y, matter, aux);
}
function run(world: World, ticks: number, until: () => boolean = () => false): void {
  for (let i = 0; i < ticks && !until(); i++) world.step();
}
/** A trough in the floor. */
const pool = (world: World, x0: number, x1: number, deep: number, matter: number): void => slab(world, x0, FLOOR, x1, FLOOR + deep - 1, matter);
const fire = (world: World, x: number): void => slab(world, x, FLOOR - 2, x + 5, FLOOR - 1, M.coal, 1);

/** How somebody might come across each find, and how long it may take. */
const RECIPES: Record<Exclude<FindId, 'dark'>, (world: World) => void> = {
  thaw: (world) => (fire(world, 90), slab(world, 97, FLOOR - 3, 110, FLOOR - 1, M.snow)),
  freeze: (world) => (pool(world, 80, 110, 6, M.water), slab(world, 80, FLOOR, 82, FLOOR + 5, M.ice)),
  cloud: (world) => (fire(world, 90), slab(world, 88, FLOOR - 20, 98, FLOOR - 16, M.water)),
  toast: (world) => (fire(world, 90), slab(world, 97, FLOOR - 2, 100, FLOOR - 1, M.marshmallow)),
  char: (world) => (fire(world, 90), slab(world, 96, FLOOR - 2, 99, FLOOR - 1, M.marshmallow)),
  float: (world) => (pool(world, 80, 110, 6, M.cocoa), slab(world, 90, 60, 94, 62, M.marshmallow)),
  soggy: (world) => (pool(world, 80, 110, 6, M.water), slab(world, 90, FLOOR, 94, FLOOR + 3, M.gingerbread)),
  pop: (world) => (fire(world, 90), slab(world, 97, FLOOR - 1, 100, FLOOR - 1, M.kernel)),
  tree: (world) => world.seed(90, 50),
  lights: (world) => (world.star(50, 50), world.thread(53, 50, 90, 60)),
  fuse: (world) => (world.star(50, 50), world.thread(53, 50, 90, FLOOR - 1), slab(world, 91, FLOOR - 1, 95, FLOOR - 1, M.kernel)),
  rocket: (world) => (fire(world, 90), void world.add('rocket', 97, 80)),
  skate: (world) => (pool(world, 40, 150, 2, M.ice), void world.add('folk', 90, 90)),
  ski: (world) => {
    for (let x = 0; x < 100; x++) {
      const top = 30 + Math.floor(x * 0.7);
      slab(world, x, top, x, FLOOR, M.felt);
      slab(world, x, top - 3, x, top - 1, M.snow);
    }
    for (const x of [10, 20, 30]) world.add('folk', x, 20 + x * 0.6);
  },
  snowman: (world) => (slab(world, 0, FLOOR - 6, WIDE - 1, FLOOR - 1, M.snow), void world.add('folk', 90, FLOOR - 8)),
  puddle: (world) => (fire(world, 90), void world.add('snowman', 99, FLOOR - 1)),
  drink: (world) => (pool(world, 80, 110, 6, M.cocoa), void world.add('folk', 60, FLOOR - 1), void world.add('folk', 120, FLOOR - 1)),
  icecube: (world) => (void world.add('folk', 90, FLOOR - 1), world.pour(90, FLOOR - 4, 6, M.ice)),
  swim: (world) => (pool(world, 60, 130, 12, M.water), void world.add('penguin', 90, 90)),
  slide: (world) => (pool(world, 40, 150, 2, M.ice), void world.add('penguin', 90, 90)),
  fly: (world) => (void world.add('reindeer', 90, FLOOR - 1), slab(world, 60, FLOOR - 1, 65, FLOOR - 1, M.popcorn), slab(world, 120, FLOOR - 1, 125, FLOOR - 1, M.popcorn)),
  sing: (world) => {
    world.star(90, FLOOR - 14);
    slab(world, 70, FLOOR - 8, 71, FLOOR - 1, M.felt);
    slab(world, 110, FLOOR - 8, 111, FLOOR - 1, M.felt);
    for (const x of [80, 90, 100]) world.add('folk', x, FLOOR - 1);
  },
  snowball: (world) => {
    slab(world, 0, FLOOR - 2, WIDE - 1, FLOOR - 1, M.snow);
    for (const x of [60, 80, 100, 120]) world.add('folk', x, FLOOR - 4);
  },
};

describe('finds', () => {
  it.each(Object.entries(RECIPES))('%s can be found', (id, set) => {
    const late: number[] = [];
    for (const seed of [1, 2, 3]) {
      const world = box(seed);
      set(world);
      run(world, 60 * 90, () => world.finds.includes(id as FindId));
      if (!world.finds.includes(id as FindId)) late.push(seed);
    }
    expect(late).toEqual([]);
  });

  it('are read back in order, without anything else', () => {
    expect(readFinds('pop nonsense thaw pop')).toEqual(['thaw', 'pop']);
    expect(readFinds(null)).toEqual([]);
    expect(FINDS).toHaveLength(24);
  });
});

describe('the box', () => {
  it('keeps every handful of snow when it is cold and still', () => {
    const world = box();
    slab(world, 80, 40, 90, 50, M.snow);
    run(world, 600);
    expect(world.count(M.snow)).toBe(121);
    // In a heap, not a tower.
    expect(world.at(85, FLOOR - 12)).toBe(M.air);
  });

  it('levels out water', () => {
    const world = box();
    pool(world, 80, 119, 10, M.air);
    slab(world, 80, 60, 89, 79, M.water);
    run(world, 900);
    expect(world.count(M.water)).toBe(200);
    for (let x = 80; x < 120; x++) expect([world.at(x, FLOOR + 5), world.at(x, FLOOR + 3)]).toEqual([M.water, M.air]);
  });

  it('burns coal for ever, until it is put out', () => {
    const world = box();
    fire(world, 90);
    run(world, 3000);
    expect(world.heatAt(92, FLOOR - 1)).toBeGreaterThan(0.5);
    for (let i = 0; i < 8; i++) {
      world.pour(92, FLOOR - 8, 6, M.water);
      run(world, 20);
    }
    run(world, 900);
    expect(world.heatAt(92, FLOOR - 1)).toBe(0);
  });

  it('burns wood to nothing', () => {
    const world = box();
    slab(world, 90, FLOOR - 4, 96, FLOOR - 1, M.log);
    world.pour(93, FLOOR - 3, 4, M.fire);
    run(world, 60 * 60);
    expect(world.count(M.log)).toBe(0);
    expect(world.count(M.fire)).toBe(0);
  });

  it('stops snowing before it fills up', () => {
    const world = box();
    world.snowing = true;
    run(world, 60 * 60 * 4);
    expect(world.count(M.snow)).toBeLessThan(WIDE * HIGH * 0.08);
  });

  it('puts everything back down after a shake', () => {
    const world = box();
    slab(world, 80, FLOOR - 5, 110, FLOOR - 1, M.snow);
    world.add('folk', 60, FLOOR - 1);
    world.shake();
    run(world, 30);
    expect(world.at(95, FLOOR - 1)).toBe(M.air);
    run(world, 900);
    expect(world.count(M.snow)).toBe(155);
    expect(world.upended).toBe(false);
  });

  it('lets a pop out of the deepest heap', () => {
    const world = box();
    slab(world, 80, FLOOR - 20, 99, FLOOR - 1, M.kernel);
    for (const [x, high] of [[79, 22], [100, 22]] as const) slab(world, x, FLOOR - high, x, FLOOR - 1, M.felt);
    world.heat.fill(1);
    run(world, 2400, () => (world.heat.fill(1), world.count(M.kernel) === 0 && world.bits.length === 0));
    expect(world.count(M.popcorn)).toBe(400);
  });

  it('holds water behind a line of lights, however it slopes', () => {
    const world = box();
    world.thread(60, 60, 90, 90);
    world.thread(90, 90, 120, 60);
    slab(world, 85, 70, 95, 76, M.water);
    run(world, 600);
    for (let y = 95; y < FLOOR; y++) for (let x = 0; x < WIDE; x++) expect(world.at(x, y)).toBe(M.air);
  });

  it('does not toast mallows on cocoa alone', () => {
    const world = box();
    slab(world, 60, FLOOR, 130, HIGH - 2, M.cocoa);
    slab(world, 90, FLOOR - 1, 100, FLOOR - 1, M.marshmallow);
    run(world, 1800);
    expect(world.count(M.toasted)).toBe(0);
  });

  it('keeps everybody in when it is solid to the top', () => {
    const world = box();
    slab(world, 80, 0, 100, FLOOR - 1, M.ice);
    for (const species of ['rocket', 'snowman'] as const) world.add(species, 90, 10);
    run(world, 200);
    for (const { y } of world.beings) expect(y).toBeGreaterThan(3);
  });

  it('does not let a reindeer fly through a thin wall', () => {
    const world = box();
    slab(world, 120, 0, 121, FLOOR - 1, M.felt);
    const reindeer = world.add('reindeer', 90, 50)!;
    reindeer.flying = 1000;
    run(world, 900, () => reindeer.x > 118);
    expect(reindeer.x).toBeLessThan(118);
  });

  it('lets a reindeer turn round at the side', () => {
    const world = box();
    const reindeer = world.add('reindeer', 187, FLOOR - 1)!;
    reindeer.flying = 600;
    run(world, 300);
    expect(reindeer.x).toBeLessThan(170);
  });

  it('takes out what is under the scissors, folk and all', () => {
    const world = box();
    world.add('folk', 60, FLOOR - 1);
    world.add('folk', 90, FLOOR - 1);
    world.pour(60, FLOOR - 3, 4, M.air);
    expect(world.beings.map(({ x }) => x)).toEqual([90]);
    expect(world.at(60, FLOOR)).toBe(M.air);
  });

  it('only takes so many', () => {
    const world = box();
    for (let i = 0; i < CROWD; i++) expect(world.add('folk', 4 * i + 4, 50)).not.toBeNull();
    expect(world.add('folk', 50, 50)).toBeNull();
  });

  it('lets folk out of the ice when it melts', () => {
    const world = box();
    const folk = world.add('folk', 90, FLOOR - 1)!;
    world.pour(90, FLOOR - 4, 6, M.ice);
    run(world, 60);
    expect(folk.frozen).toBe(true);
    // On a step, or the meltwater puts it out.
    slab(world, 94, FLOOR - 3, 99, FLOOR - 1, M.felt);
    slab(world, 94, FLOOR - 5, 99, FLOOR - 4, M.coal, 1);
    run(world, 60 * 120, () => !folk.frozen);
    expect(folk.frozen).toBe(false);
  });

  it('digs folk out of the snow', () => {
    const world = box();
    const folk = world.add('folk', 90, FLOOR - 1)!;
    slab(world, 70, 60, 110, FLOOR - 1, M.snow);
    run(world, 300);
    expect(world.firm(Math.round(folk.x), Math.round(folk.y))).toBe(false);
    expect(folk.y).toBeLessThan(85);
  });
});

describe('the boxes to start from', () => {
  it.each(SCENES.map(({ id }) => id))('%s runs for a good while with everybody still inside', (id) => {
    const world = build(id, 3);
    const folk = world.beings.filter(({ species }) => species !== 'rocket').length;
    for (let i = 0; i < 60 * 100; i++) {
      world.step();
      world.finds.length = world.noises.length = 0;
    }
    expect(world.beings.filter(({ species }) => species !== 'snowman' && species !== 'rocket')).toHaveLength(folk);
    for (const { x, y } of world.beings) expect(world.inside(Math.round(x), Math.round(y))).toBe(true);
  });

  it('gives nothing away before anybody touches it', () => {
    const world = build('valley', 5);
    run(world, 60 * 20);
    expect(world.finds.filter((id) => !['ski', 'snowball', 'snowman'].includes(id))).toEqual([]);
  });

  it('keeps the first fire going in the snow', () => {
    for (const seed of [1, 2, 3]) {
      const world = build('valley', seed);
      run(world, 60);
      for (let i = 0; i < 30; i++) {
        world.pour(80, 98, 4, M.fire);
        world.step();
      }
      run(world, 60 * 60);
      expect(world.heatAt(80, 98), `seed ${seed}`).toBeGreaterThan(0.3);
    }
  });

  it('launches all seven rockets once the string has a star', () => {
    const world = build('eve', 5);
    run(world, 120);
    expect(world.beings.filter(({ species }) => species === 'rocket')).toHaveLength(7);
    world.star(134, 66);
    run(world, 900);
    expect(world.beings.filter(({ species }) => species === 'rocket')).toHaveLength(0);
    expect(world.finds).toContain('fuse');
  });
});

describe('a saved box', () => {
  it.each(SCENES.map(({ id }) => id))('%s comes back as it was', (id) => {
    const world = build(id, 9);
    world.seed(50, 40);
    run(world, 500);
    const back = unpack(pack(world), 1)!;
    expect(back.cells).toEqual(world.cells);
    expect(back.beings.map(({ species }) => species)).toEqual(world.beings.map(({ species }) => species));
    expect(back.saplings).toEqual(world.saplings);
    expect(back.snowing).toBe(world.snowing);
    expect(pack(back)).toBe(pack(world));
  });

  it('keeps coal burning', () => {
    const world = box();
    fire(world, 90);
    const back = unpack(pack(world), 1)!;
    run(back, 60);
    expect(back.heatAt(92, FLOOR - 1)).toBeGreaterThan(0.2);
  });

  it.each([null, '', '{}', '[]', '{"cells":"5s"}', '{"cells":"99999999s"}', '{"cells":"24576?"}', '{"cells":3}'])('is not made of %j', (text) => {
    expect(unpack(text, 1)).toBeNull();
  });

  it('leaves out nonsense guests', () => {
    const cells = `${WIDE * HIGH}.`;
    const world = unpack(JSON.stringify({ cells, beings: [[0, 5, 5, 0.5, 0, 0], ['a', 1, 1, 1], [1]], saplings: [[1, 1, 900, 0], [1, 1, 20, -9], 'x'] }), 1)!;
    expect(world.beings).toHaveLength(1);
    expect(world.saplings).toHaveLength(0);
  });
});

it('has a letter of its own for everything', () => {
  expect(new Set(NATURE.map(({ letter }) => letter)).size).toBe(NATURE.length);
  expect(NATURE).toHaveLength(Object.keys(M).length);
  for (const { way, matter } of TOOLS) if (way !== 'place') expect(matter).toBeDefined();
});
