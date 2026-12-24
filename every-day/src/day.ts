/** One Christmas Day, ten minutes at a time. Everything here is worked out from what you did, so a day can always be lived again. */

export const ROOMS = ['attic', 'ours', 'landing', 'bathroom', 'living', 'hall', 'kitchen', 'pym', 'path', 'garden'] as const;
export type Room = (typeof ROOMS)[number];
export const PEOPLE = ['mum', 'dad', 'gran', 'holly', 'noel', 'clive', 'kev', 'dog', 'pym'] as const;
export type Who = (typeof PEOPLE)[number];
export const THINGS = ['teeth', 'pole', 'string', 'battery', 'game', 'hedgehog', 'record', 'fifty', 'plate'] as const;
export type Thing = (typeof THINGS)[number];

/** Eight in the morning until six at night. */
export const LAST = 60;
/** You have two hands. */
export const HANDS = 2;

export const WRONGS = ['teeth', 'holly', 'turkey', 'present', 'game', 'tree', 'meter', 'pym'] as const;
export type Wrong = (typeof WRONGS)[number];
/** The ones anybody would notice. */
export const NOTICED: readonly Wrong[] = WRONGS.filter((wrong) => wrong !== 'pym');

export interface Day {
  readonly t: number;
  readonly you: Room;
  readonly things: Readonly<Record<Thing, Room | 'you' | 'elsewhere'>>;
  /** Things you’ve had out of their boxes and drawers, and put down. */
  readonly dropped: readonly Thing[];
  /** Noel has posted Gran’s teeth in the manger. */
  readonly posted: boolean;
  readonly teethIn: boolean;
  readonly ladder: boolean;
  readonly bell: boolean;
  /** You answered the door to Kev yourself. */
  readonly kevIn: boolean;
  /** When Holly and Kev met. */
  readonly met: number | null;
  /** When the dog got his present. */
  readonly squeak: number | null;
  readonly eaten: boolean;
  readonly gift: boolean;
  /** What they ended up playing. */
  readonly played: 'game' | 'charades' | null;
  readonly tied: boolean;
  readonly fallen: boolean;
  readonly meter: boolean;
  readonly thanked: boolean;
  readonly coming: boolean;
  readonly up: boolean;
  readonly chocolates: number;
  readonly snowman: number;
  readonly hat: boolean;
  readonly told: readonly Who[];
}

export const MORNING: Day = {
  t: 0,
  you: 'ours',
  things: { teeth: 'bathroom', pole: 'bathroom', string: 'kitchen', battery: 'kitchen', game: 'living', hedgehog: 'living', record: 'attic', fifty: 'elsewhere', plate: 'elsewhere' },
  dropped: [],
  posted: false,
  teethIn: false,
  ladder: false,
  bell: false,
  kevIn: false,
  met: null,
  squeak: null,
  eaten: false,
  gift: false,
  played: null,
  tied: false,
  fallen: false,
  meter: false,
  thanked: false,
  coming: false,
  up: false,
  chocolates: 0,
  snowman: 0,
  hat: false,
  told: [],
};

const NEXT: Readonly<Record<Room, readonly Room[]>> = {
  attic: ['landing'],
  ours: ['landing'],
  landing: ['ours', 'bathroom', 'hall', 'attic'],
  bathroom: ['landing'],
  living: ['hall'],
  hall: ['living', 'kitchen', 'landing', 'path'],
  kitchen: ['hall', 'garden'],
  pym: ['path'],
  path: ['hall', 'pym'],
  garden: ['kitchen'],
};

/** Gran has bolted herself in the bathroom, and won’t come out without her teeth. */
export const bolted = (day: Day): boolean => day.t >= 9 && !day.teethIn;
/** What stops you going from one room to the one beside it. */
export function barred(day: Day, to: Room): 'bolted' | 'hatch' | null {
  if (to === 'bathroom' && bolted(day)) return 'bolted';
  return to === 'attic' && !day.ladder ? 'hatch' : null;
}
/** The rooms to walk through to get there, ending with it. */
export function way(from: Room, to: Room): Room[] {
  const came = new Map<Room, Room>([[from, from]]);
  const queue: Room[] = [from];
  for (const room of queue)
    for (const next of NEXT[room])
      if (!came.has(next)) {
        came.set(next, room);
        queue.push(next);
      }
  const path: Room[] = [];
  for (let at = to; at !== from; at = came.get(at)!) path.unshift(at);
  return path;
}
export const beside = (from: Room, to: Room): boolean => NEXT[from].includes(to);

/** Picks the last entry that has begun. */
const timetable = (t: number, ...entries: readonly (readonly [number, Room | null])[]): Room | null => entries.reduce<Room | null>((at, [from, room]) => (t >= from ? room : at), null);

/** How long a squeaky hedgehog lasts, in ten minuteses. */
export const SQUEAKS = 6;
export const squeaking = (day: Day): boolean => day.squeak !== null && day.t >= day.squeak && day.t < day.squeak + SQUEAKS;
export const rowing = (day: Day): boolean => day.played === 'game' && day.t >= 48;
export const dark = (day: Day): boolean => day.t >= 52 && !day.meter;

export function where(who: Who, day: Day): Room | null {
  const { t } = day;
  switch (who) {
    case 'mum':
      return timetable(t, [0, 'kitchen'], [6, 'living'], [10, 'kitchen'], [31, 'hall'], [34, 'kitchen'], [40, 'living'], [45, 'kitchen'], [58, 'living']);
    case 'dad':
      return timetable(t, [0, 'living'], [16, 'garden'], [24, 'hall'], [25, 'living'], [35, 'kitchen'], [40, 'living'], ...(rowing(day) ? ([[48, 'garden'], [58, 'living']] as const) : []));
    case 'gran':
      // She’ll come down for a photograph, but not for anything else.
      if (bolted(day)) return t < 58 ? 'bathroom' : 'living';
      return timetable(t, [0, 'kitchen'], [6, 'living'], [8, day.teethIn ? 'living' : 'landing'], [9, 'living'], [35, 'kitchen'], [40, 'living']);
    case 'holly':
      if (day.met !== null && t >= day.met && t < 35) return t < 26 ? 'hall' : 'living';
      return timetable(t, [0, 'ours'], [6, 'living'], [10, 'ours'], [35, 'kitchen'], [40, day.met === null ? 'ours' : 'living'], [58, 'living']);
    case 'noel':
      return timetable(t, [0, 'landing'], [4, 'bathroom'], [5, 'landing'], [6, 'living'], [16, 'kitchen'], [40, 'living'], [45, 'ours'], [58, 'living']);
    case 'clive':
      return timetable(t, [24, 'hall'], [25, 'living'], [35, 'kitchen'], [40, 'living']);
    case 'kev':
      if (t < 17) return null;
      if (day.met !== null) return t < 26 ? 'hall' : null;
      if (day.kevIn) return t < 23 ? 'hall' : null;
      return t < 20 ? 'path' : null;
    case 'dog':
      if (squeaking(day) && t < 58) return 'garden';
      if (t >= 33 && day.eaten) return t < 58 ? 'garden' : 'living';
      return timetable(t, [0, 'kitchen'], [6, 'living'], [10, 'kitchen'], [40, 'living']);
    case 'pym':
      if (!day.coming) return 'pym';
      return timetable(t, [0, 'pym'], [57, 'path'], [58, 'living']);
  }
}
export const here = (day: Day): Who[] => PEOPLE.filter((who) => where(who, day) === day.you);
export const held = (day: Day): Thing[] => THINGS.filter((thing) => day.things[thing] === 'you');
export const move = (day: Day, thing: Thing, to: Room | 'you' | 'elsewhere'): Day => ({ ...day, things: { ...day.things, [thing]: to } });

/** Ten past eight, and so on. */
export function clock(t: number): string {
  const minutes = 8 * 60 + t * 10;
  const hour = Math.floor(minutes / 60);
  return `${((hour + 11) % 12) + 1}:${String(minutes % 60).padStart(2, '0')}`;
}

export const DAFT = ['bed', 'green', 'grin', 'missing', 'snowman', 'loopy', 'hat', 'lot'] as const;
export type Daft = (typeof DAFT)[number];

/** What the photograph at six o’clock comes out like. */
export interface Photo {
  readonly wrong: readonly Wrong[];
  readonly daft: readonly Daft[];
}
export function photograph(day: Day): Photo {
  const wrong: Wrong[] = [];
  if (!day.teethIn) wrong.push('teeth');
  if (day.met === null) wrong.push('holly');
  if (day.eaten) wrong.push('turkey');
  if (!day.gift) wrong.push('present');
  if (day.played !== 'charades') wrong.push('game');
  if (day.fallen) wrong.push('tree');
  if (!day.meter) wrong.push('meter');
  if (!day.coming) wrong.push('pym');
  const daft: Daft[] = [];
  if (!day.up) daft.push('bed');
  else if (day.you !== 'living') daft.push('missing');
  if (day.chocolates >= 3) daft.push('green');
  if (day.things.teeth === 'you') daft.push('grin');
  if (day.snowman >= 3) daft.push('snowman');
  if (day.told.length >= 5) daft.push('loopy');
  if (day.hat) daft.push('hat');
  if (NOTICED.every((one) => wrong.includes(one)) && day.up) daft.push('lot');
  return { wrong, daft };
}
export const absent = (photo: Photo): boolean => photo.daft.includes('missing');
/** Nothing that anybody would notice. */
export const lovely = (photo: Photo): boolean => !absent(photo) && !photo.wrong.some((wrong) => wrong !== 'pym');
export const perfect = (photo: Photo): boolean => lovely(photo) && photo.wrong.length === 0;
