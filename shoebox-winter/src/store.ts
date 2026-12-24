import { FLIGHT, type Species } from './beings';
import { burnsFor, M, NATURE } from './matter';
import { CROWD, HIGH, SAPLINGS, WIDE, World } from './world';

/** What the page remembers between visits. */
export const BOX_AS = 'shoebox-winter:box';
/** The box before this one, for changing one's mind. */
export const BEFORE_AS = 'shoebox-winter:before';
/** The visitor's own box, from when one arrives by link until theirs is brought back. */
export const OWN_AS = 'shoebox-winter:own';
/** Set while the open box is one that came by link and nobody here has touched it. */
export const POSTED_AS = 'shoebox-winter:posted';
export const MUTED_AS = 'shoebox-winter:muted';

const ALIGHT = '*';
const SPECIES: readonly Species[] = ['folk', 'penguin', 'reindeer', 'snowman', 'rocket'];

/** The box as text: how many of what, row by row, then who is in it. */
export function pack(world: World): string {
  let cells = '';
  let run = 0;
  let last = '';
  for (let i = 0; i <= world.cells.length; i++) {
    let mark = '';
    if (i < world.cells.length) {
      const matter = world.cells[i]!;
      mark = (world.aux[i]! > 0 && burnsFor(matter) > 0 ? ALIGHT : '') + NATURE[matter]!.letter;
    }
    if (mark !== last && run > 0) {
      cells += (run > 1 ? run : '') + last;
      run = 0;
    }
    last = mark;
    run++;
  }
  const round = (n: number): number => Math.round(n * 1000) / 1000;
  return JSON.stringify({
    cells,
    beings: world.beings.map(({ species, x, y, look, going, flying }) => [SPECIES.indexOf(species), Math.round(x), Math.round(y), round(look), going, flying]),
    saplings: world.saplings.map(({ x, y, size, height }) => [x, y, size, height]),
    snowing: world.snowing,
  });
}

/** A saved box, or null if it is damaged. */
export function unpack(text: string | null, seed: number): World | null {
  let saved: unknown;
  try {
    saved = JSON.parse(text ?? 'null');
  } catch {
    return null;
  }
  if (typeof saved !== 'object' || !saved) return null;
  const { cells, beings, saplings, snowing } = saved as Record<string, unknown>;
  if (typeof cells !== 'string') return null;
  const world = new World(seed);
  let i = 0;
  for (const [, count, alight, letter] of cells.matchAll(/(\d*)(\*?)(\D)/g)) {
    const matter = NATURE.findIndex((nature) => nature.letter === letter);
    const run = count ? Number(count) : 1;
    if (matter < 0 || i + run > world.cells.length) return null;
    for (const end = i + run; i < end; i++) {
      world.cells[i] = matter;
      const burns = burnsFor(matter);
      if (alight && burns > 0) world.aux[i] = burns === Infinity ? 1 : Math.ceil(burns / 2);
      else if (matter === M.fire || matter === M.smoke || matter === M.steam) world.aux[i] = 20;
      if (matter === M.lights) world.grain[i] = Math.floor(((i % WIDE) + Math.floor(i / WIDE)) / 2);
    }
  }
  if (i !== world.cells.length) return null;
  const rows = (list: unknown, length: number): number[][] =>
    (Array.isArray(list) ? (list as unknown[]) : []).filter((row): row is number[] => Array.isArray(row) && row.length === length && row.every((n) => typeof n === 'number' && Number.isFinite(n)));
  for (const [kind, x, y, look, going, flying] of rows(beings, 6).slice(0, CROWD)) {
    const species = SPECIES[kind!];
    const being = species && world.add(species, x!, y!, Math.max(0, Math.min(1, look!)));
    if (!being) return null;
    being.going = Math.max(0, going!);
    if (species === 'reindeer') being.flying = Math.max(0, Math.min(FLIGHT, Math.floor(flying!)));
  }
  for (const [x, y, size, height] of rows(saplings, 4).slice(0, SAPLINGS)) {
    if (world.inside(x!, y!) && Number.isInteger(x) && Number.isInteger(y) && size! <= HIGH / 2 && height! >= 0 && height! < size!) world.saplings.push({ x: x!, y: y!, size: size!, height: height! });
  }
  world.snowing = snowing === true;
  return world;
}
