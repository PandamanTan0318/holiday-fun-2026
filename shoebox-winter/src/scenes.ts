import { M } from './matter';
import { HIGH, WIDE, World } from './world';

export type SceneId = 'valley' | 'piste' | 'works' | 'eve' | 'empty';

interface Scene {
  readonly id: SceneId;
  readonly name: string;
  readonly about: string;
  readonly build: (world: World) => void;
}

/** Felt from here down, along a line through these points, with snow on it. */
function ground(world: World, points: readonly (readonly [number, number])[], snow: number): (x: number) => number {
  const top = (x: number): number => {
    let i = 1;
    while (i < points.length - 1 && points[i]![0] < x) i++;
    const [x0, y0] = points[i - 1]!;
    const [x1, y1] = points[i]!;
    const part = Math.max(0, Math.min(1, (x - x0) / (x1 - x0)));
    return Math.round(y0 + (y1 - y0) * (1 - Math.cos(part * Math.PI)) * 0.5);
  };
  for (let x = 0; x < WIDE; x++) {
    for (let y = top(x); y < HIGH; y++) world.put(x, y, M.felt);
    for (let up = 1; up <= snow; up++) world.put(x, top(x) - up, M.snow);
  }
  return (x) => top(x) - snow - 1;
}

function fill(world: World, x0: number, y0: number, x1: number, y1: number, matter: number, aux = 0): void {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) world.put(x, y, matter, aux);
}

/** A string of lights that sags. */
function swag(world: World, x0: number, y0: number, x1: number, y1: number, sag: number): void {
  let [x, y] = [x0, y0];
  for (let s = 1; s <= 12; s++) {
    const part = s / 12;
    const nx = Math.round(x0 + (x1 - x0) * part);
    const ny = Math.round(y0 + (y1 - y0) * part + sag * 4 * part * (1 - part));
    world.thread(x, y, nx, ny);
    [x, y] = [nx, ny];
  }
}

/** A gingerbread house, standing on `y`, with a way in at each side. */
function house(world: World, x: number, y: number): void {
  fill(world, x, y - 13, x + 27, y - 12, M.gingerbread);
  fill(world, x, y - 13, x + 1, y - 7, M.gingerbread);
  fill(world, x + 26, y - 13, x + 27, y - 7, M.gingerbread);
  for (let row = 0; row < 12; row++) {
    fill(world, x - 3 + row, y - 14 - row, x + 30 - row, y - 14 - row, M.gingerbread);
    world.put(x - 3 + row, y - 15 - row, M.ice);
    world.put(x + 30 - row, y - 15 - row, M.ice);
  }
  // Doorposts, which folk can walk past.
  for (const post of [x, x + 26]) fill(world, post, y - 6, post + 1, y, M.trunk);
  fill(world, x + 11, y - 21, x + 16, y - 17, M.ice);
}

function valley(world: World): void {
  const top = ground(world, [[0, 46], [14, 48], [74, 103], [112, 106], [191, 100]], 5);
  // The pond.
  fill(world, 112, 99, 141, 110, M.air);
  fill(world, 112, 101, 141, 110, M.water);
  house(world, 152, top(166));
  world.raise(104, top(104) + 2, 31);
  swag(world, 106, top(104) - 31, 149, top(166) - 14, 7);
  // In a grate, clear of the snow, or the thaw would put it out.
  fill(world, 77, top(78) - 4, 84, top(78) + 3, M.felt);
  fill(world, 78, top(78) - 4, 83, top(78) - 3, M.coal);
  for (const x of [12, 24, 62, 92, 170]) world.add('folk', x, top(x));
}

function piste(world: World): void {
  ground(world, [[0, 122], [191, 122]], 3);
  const run = (x0: number, y0: number, x1: number, y1: number, lip: number): void => {
    const way = Math.sign(x1 - x0);
    for (let x = x0; x !== x1; x += way) {
      const part = (x - x0) / (x1 - x0);
      const y = Math.round(y0 + (y1 - y0) * part - (part > 0.88 ? ((part - 0.88) / 0.12) * lip : 0));
      fill(world, x, y, x, y + 2, M.felt);
      fill(world, x, y - 3, x, y - 1, M.snow);
    }
  };
  run(0, 24, 138, 50, 4);
  run(191, 58, 60, 84, 4);
  run(0, 90, 120, 114, 5);
  for (const [x, y] of [[4, 19], [16, 21], [30, 24], [186, 53]] as const) world.add('folk', x, y);
  world.add('penguin', 44, 26);
  world.add('penguin', 176, 55);
  world.seed(168, 110);
  world.seed(152, 100);
}

function works(world: World): void {
  ground(world, [[0, 120], [191, 120]], 0);
  // A mug big enough for everybody.
  fill(world, 18, 116, 81, 119, M.felt);
  for (const x of [18, 78]) fill(world, x, 84, x + 3, 119, M.felt);
  fill(world, 22, 87, 77, 115, M.cocoa);
  fill(world, 30, 80, 60, 83, M.marshmallow);
  // Steps up to the rim.
  for (let step = 0; step < 12; step++) fill(world, 82 + step * 3, 84 + step * 3, 84 + step * 3, 119, M.gingerbread);
  // The corn, on a shelf over the coals.
  fill(world, 138, 92, 139, 97, M.felt);
  fill(world, 171, 92, 172, 97, M.felt);
  fill(world, 138, 98, 172, 99, M.felt);
  fill(world, 142, 92, 168, 97, M.kernel);
  fill(world, 148, 117, 162, 119, M.coal);
  swag(world, 23, 40, 100, 34, 14);
  swag(world, 100, 34, 150, 91, 6);
  for (const x of [100, 110, 122, 130]) world.add('folk', x, 90);
  world.add('reindeer', 182, 118);
}

function eve(world: World): void {
  const top = ground(world, [[0, 104], [60, 112], [130, 112], [191, 104]], 4);
  fill(world, 60, 68, 130, 70, M.log);
  for (const x of [62, 128]) fill(world, x, 71, x + 1, top(x), M.trunk);
  for (let n = 0; n < 7; n++) world.add('rocket', 67 + n * 9, 67);
  swag(world, 58, 67, 132, 67, 0);
  swag(world, 58, 67, 22, top(22) - 6, 8);
  world.raise(168, top(168) + 1, 38);
  for (const x of [20, 30, 42, 146, 156, 182]) world.add('folk', x, top(x));
  world.add('penguin', 96, top(96));
}

export const SCENES: readonly Scene[] = [
  { id: 'valley', name: 'The valley', about: 'A hill, a pond, a house, a cold fire and a tree without a star.', build: valley },
  { id: 'piste', name: 'The black run', about: 'Three slopes, one way down.', build: piste },
  { id: 'works', name: 'The cocoa works', about: 'A mug, some mallows, and corn over cold coals. The lights are missing a star.', build: works },
  { id: 'eve', name: 'New Year’s Eve', about: 'Seven rockets on one string of lights. No star, yet.', build: eve },
  { id: 'empty', name: 'An empty box', about: 'Just the felt.', build: (world) => void ground(world, [[0, 122], [191, 122]], 0) },
];

export function build(id: SceneId, seed: number): World {
  const world = new World(seed);
  world.snowing = id === 'valley' || id === 'piste';
  SCENES.find((scene) => scene.id === id)!.build(world);
  return world;
}
