import type { Mark } from './days';
import { countOf, DAYS, GIFTS } from './gifts';
import type { Name } from './sprites';
import type { EndingId } from './story';

/** The house in scene units: outside walls, floors, eaves and the top of the roof. */
export const HOUSE = { left: 200, right: 760, ground: 620, upper: 440, attic: 280, peak: 70, middle: 480, water: 686, bottom: 772 } as const;
/** The house across the road. */
export const ACROSS = { left: 880, right: 1030, ground: 560, eaves: 420, peak: 340 } as const;

/** How somebody spends the time. */
export type Habit = 'perch' | 'hang' | 'potter' | 'float' | 'stand' | 'dance' | 'leap' | 'play' | 'fly';

export interface Actor {
  readonly name: Name;
  readonly look: number;
  /** Feet. */
  readonly x: number;
  readonly y: number;
  readonly habit: Habit;
  /** Between 0 and 1, so that they do not all move together. */
  readonly phase: number;
  readonly left: boolean;
  /** The day it came. */
  readonly day: number;
}

type Spot = readonly [x: number, y: number];
/** Takes a share from 0 to 1 along it, and another for how far to the front. */
type Zone = (along: number, near: number) => Spot;

const floor = (from: number, to: number, y: number, deep = 20): Zone => (along, near) => [from + (to - from) * along, y - deep + deep * near];
const sag = (from: Spot, to: Spot, drop: number): Zone => (along) => [from[0] + (to[0] - from[0]) * along, from[1] + (to[1] - from[1]) * along + drop * 4 * along * (1 - along)];

const { left, right, ground, upper, attic, peak, middle, water } = HOUSE;
const EAVE = 30;
/** Along the snow on one side of the roof, clear of the eaves and the top. */
const slope = (side: number, along: number): Spot => {
  const share = 0.06 + 0.86 * along;
  return [middle + side * ((right - left) / 2 + 38) * share, peak - 16 + (attic - peak + 22) * share];
};
/** Hangs from pole to pole, by way of the eaves. */
export const WIRES = [[[60, 236], [left - EAVE + 6, attic + 2], 14], [[right + EAVE - 6, attic + 2], [1090, 250], 26]] as const;
/** The strings that the rings hang on: one in the parlour, one in the bedroom and one on the landing. */
export const STRINGS = [[[408, 462], [634, 462], 22], [[214, 306], [424, 306], 22], [[440, 306], [552, 306], 14]] as const;

const ZONES = {
  attic: floor(336, 624, attic - 2, 14),
  bedroom: floor(232, 408, upper - 2),
  landing: floor(446, 544, upper - 2),
  bathroom: floor(578, 734, upper - 2),
  kitchen: floor(228, 380, ground - 2),
  parlour: floor(420, 620, ground - 2),
  hall: floor(662, 736, ground - 2),
  cellar: (along, near) => [250 + 460 * along, water + 16 + 58 * near],
  lawn: floor(20, 176, ground + 34, 40),
  street: floor(792, 1050, ground + 40, 46),
  bed: floor(238, 340, upper - 44, 5),
  bath: floor(612, 690, upper - 38, 3),
  beam: floor(410, 550, 178, 0),
  cupboard: floor(226, 306, ground - 70, 0),
  mantel: floor(470, 570, ground - 88, 0),
  leftWire: sag(...WIRES[0]),
  rightWire: sag(...WIRES[1]),
  parlourString: sag(...STRINGS[0]),
  bedroomString: sag(...STRINGS[1]),
  landingString: sag(...STRINGS[2]),
  leftRoof: (along) => slope(-1, along),
  rightRoof: (along) => slope(1, along),
  // Round the house across the road, for the night that everybody moves.
  acrossRoof: (along) => {
    const x = ACROSS.left - 8 + (ACROSS.right - ACROSS.left + 16) * along;
    const mid = (ACROSS.left + ACROSS.right) / 2;
    return [x, ACROSS.peak + 4 + (Math.abs(x - mid) / 91) * (ACROSS.eaves - ACROSS.peak)];
  },
  acrossStreet: floor(800, 1180, ground + 40, 76),
  crossing: floor(790, 1180, ground + 46, 40),
} satisfies Record<string, Zone>;
type ZoneName = keyof typeof ZONES;

const PLANS: Record<(typeof GIFTS)[number]['id'], { readonly habit: Habit; readonly zones: readonly ZoneName[] }> = {
  partridge: { habit: 'stand', zones: [] },
  dove: { habit: 'perch', zones: ['beam', 'mantel', 'leftRoof', 'beam', 'cupboard', 'beam', 'rightRoof'] },
  hen: { habit: 'potter', zones: ['kitchen', 'kitchen', 'hall', 'kitchen', 'parlour', 'lawn', 'kitchen', 'street'] },
  caller: { habit: 'perch', zones: ['rightWire', 'leftWire', 'rightWire', 'leftRoof', 'rightWire', 'rightRoof', 'leftWire'] },
  ring: { habit: 'hang', zones: ['parlourString', 'bedroomString', 'landingString', 'parlourString', 'bedroomString'] },
  goose: { habit: 'potter', zones: ['bed', 'lawn', 'bed', 'bedroom', 'street', 'lawn', 'landing', 'street', 'bed'] },
  swan: { habit: 'float', zones: ['cellar', 'cellar', 'bath', 'cellar', 'cellar', 'cellar', 'cellar', 'cellar', 'bath', 'cellar'] },
  maid: { habit: 'stand', zones: ['lawn', 'kitchen', 'street', 'bathroom', 'lawn', 'landing', 'street', 'parlour'] },
  lady: { habit: 'dance', zones: ['parlour', 'attic', 'landing', 'parlour', 'bedroom', 'attic', 'street', 'parlour', 'bathroom'] },
  lord: { habit: 'leap', zones: ['street', 'leftRoof', 'lawn', 'attic', 'rightRoof', 'street', 'bedroom'] },
  piper: { habit: 'play', zones: ['hall', 'landing', 'street', 'bathroom', 'kitchen', 'lawn', 'attic'] },
  drummer: { habit: 'play', zones: ['street', 'street', 'lawn'] },
};

/** Trees are big, so each has a place of its own, in the order that they come. */
const TREES: readonly Spot[] = [[446, 604], [812, 610], [226, 424], [612, 266], [36, 622], [728, 424], [1046, 606], [350, 266], [240, 604], [556, 424], [150, 618], [730, 604]];
const COWS: readonly ZoneName[] = ['lawn', 'street', 'landing', 'kitchen', 'street', 'bathroom', 'lawn', 'parlour', 'street', 'cellar'];

/** Spreads any number of points evenly, the next always in the largest gap. */
const spread = (n: number, by: number): number => (0.5 + n * by) % 1;

class Placer {
  private readonly used = new Map<ZoneName, number>();
  private count = 0;
  readonly actors: Actor[] = [];

  add(name: Name, look: number, habit: Habit, day: number, where: ZoneName | Spot): void {
    let spot: Spot;
    if (typeof where === 'string') {
      const n = this.used.get(where) ?? 0;
      this.used.set(where, n + 1);
      spot = ZONES[where](spread(n, 0.618034), spread(n, 0.7548777));
    } else spot = where;
    const n = this.count++;
    this.actors.push({ name, look, habit, day, x: spot[0], y: spot[1], phase: spread(n, 0.41421), left: n % 5 < 2 });
  }
}

/** Everybody who has come by the end of `day`. Each stays in the same place from then on. */
export function gather(day: number): Actor[] {
  const placer = new Placer();
  for (let today = 1; today <= day; today++) {
    GIFTS.slice(0, today).forEach(({ id }, index) => {
      const { habit, zones } = PLANS[id];
      const before = countOf(index, today - 1);
      for (let n = before; n < before + index + 1; n++) {
        placer.add(id, n, habit, today, id === 'partridge' ? TREES[n]! : zones[n % zones.length]!);
        if (id === 'maid') placer.add('cow', n, 'stand', today, COWS[n % COWS.length]!);
      }
    });
  }
  return placer.actors;
}

/** Birds, by the count in the song. */
export const isBird = (name: Name): boolean => ['partridge', 'dove', 'hen', 'caller', 'goose', 'swan'].includes(name);

/** Who is where once the last letter is answered. */
export function gatherEnding(ending: EndingId): Actor[] {
  const everybody = gather(DAYS);
  const placer = new Placer();
  switch (ending) {
    case 'yes':
      // Everybody makes room.
      placer.add('love', 0, 'stand', DAYS, [858, ground + 48]);
      return [...everybody.filter(({ x, y }) => x < 806 || x > 946 || y < ground), ...placer.actors];
    case 'returned':
      placer.add('bird', 0, 'perch', DAYS, [316, upper - 42]);
      return placer.actors;
    case 'farm':
      for (let n = 0; n < 9; n++) placer.add(n === 5 ? 'love' : 'visitor', n, 'stand', DAYS, [800 + n * 33, ground + 48]);
      return [...everybody.filter(({ x, y }) => x < right + 20 || y < ground - 60), ...placer.actors];
    case 'deeds':
    case 'concert':
      return everybody;
    case 'away': {
      const stay = everybody.filter(({ name }) => !isBird(name));
      const birds = everybody.filter(({ name }) => isBird(name));
      return [...stay, ...birds.map((bird): Actor => ({ ...bird, name: bird.name === 'partridge' ? 'bird' : bird.name, habit: 'fly' }))];
    }
    case 'walruses':
      for (let n = 0; n < 13; n++) placer.add('walrus', n, 'dance', DAYS, ([[300, 422], [400, 432], [500, 424], [630, 432], [700, 422], [290, 604], [450, 600], [530, 612], [600, 602], [700, 612], [420, 270], [540, 270], [840, 640]] as const)[n]!);
      placer.add('panda', 0, 'stand', DAYS, [930, ground + 34]);
      return placer.actors;
    case 'twenty-one':
      for (const { name, look, habit } of everybody) {
        if (name === 'ring') continue;
        const small = name === 'dove' || name === 'caller';
        // The trees and the swans go by hand, so only a few of each fit in the picture.
        if ((name === 'partridge' || name === 'swan') && look % 5) continue;
        placer.add(name, look, habit === 'float' ? 'potter' : habit, DAYS, small ? (look % 3 ? 'acrossRoof' : 'rightWire') : look % 4 ? 'acrossStreet' : 'crossing');
      }
      placer.add('hat', 0, 'stand', DAYS, [936, ground + 50]);
      placer.add('love', 0, 'stand', DAYS, [972, ground + 50]);
      placer.add('partridge', 0, 'stand', DAYS, TREES[0]!);
      return placer.actors;
  }
}

/** Those who are only there because of a reply. */
export function extras(marks: readonly Mark[]): Actor[] {
  const placer = new Placer();
  if (marks.includes('pigeon')) placer.add('pigeon', 0, 'perch', 0, [414, upper - 4]);
  if (marks.includes('gosling')) placer.add('gosling', 0, 'potter', 0, [592, upper - 3]);
  return placer.actors;
}
