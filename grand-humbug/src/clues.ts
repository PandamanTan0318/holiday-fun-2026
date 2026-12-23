import { KINDS, type Kind } from './kinds';

/** What a guest may have put on tonight. */
export const WEARS = ['hat', 'scarf', 'glasses'] as const;
export type Wear = (typeof WEARS)[number];

export interface Guest {
  readonly kind: Kind;
  readonly wears: Readonly<Record<Wear, boolean>>;
}

/** Guests in reading order: the top floor first, left to right. */
export interface Hotel {
  readonly guests: readonly Guest[];
  readonly columns: number;
}

/** The numbers of the rooms that the thieves sleep in, lowest first. */
export type Thieves = readonly number[];

export interface Statement {
  readonly text: string;
  /** Statements of one family are about the same sort of thing. */
  readonly family: string;
  /** Rooms the statement points at. */
  readonly about: readonly number[];
  holds(thieves: Thieves): boolean;
}

const WEARING: Record<Wear, string> = { hat: 'a hat', scarf: 'a scarf', glasses: 'glasses' };
const WEARING_ALL: Record<Wear, string> = { hat: 'hats', scarf: 'scarves', glasses: 'glasses' };

/** Everything the guest in room `me` could say when there are `count` thieves. */
export function sayings(hotel: Hotel, me: number, count: number, lyingMeansThief: boolean, asleep: readonly number[]): Statement[] {
  const { guests, columns } = hotel;
  const rooms = guests.map((_, i) => i);
  const floor = (room: number): number => Math.floor(room / columns);
  const column = (room: number): number => room % columns;
  const floors = Math.ceil(guests.length / columns);
  const nextDoor = (a: number, b: number): boolean => floor(a) === floor(b) && Math.abs(a - b) === 1;
  const said: Statement[] = [];

  /** Between `least` and `most` of the thieves are among `about`. */
  const among = (family: string, about: readonly number[], least: number, most: number, text: string): void => {
    said.push({
      text,
      family,
      about,
      holds: (thieves) => {
        const n = thieves.filter((room) => about.includes(room)).length;
        return n >= least && n <= most;
      },
    });
  };

  const upstairs = rooms.filter((room) => floor(room) < floor(me));
  const downstairs = rooms.filter((room) => floor(room) > floor(me));
  const beside = rooms.filter((room) => nextDoor(room, me));
  const feathered = rooms.filter((room) => KINDS[guests[room]!.kind].feathers);
  const corners = rooms.filter((room) => column(room) % (columns - 1) === 0 && floor(room) % (floors - 1) === 0);
  const places: [string, readonly number[]][] = [
    ['on the top floor', rooms.filter((room) => floor(room) === 0)],
    ['on the bottom floor', rooms.filter((room) => floor(room) === floors - 1)],
    ['on the left-hand side', rooms.filter((room) => column(room) === 0)],
    ['on the right-hand side', rooms.filter((room) => column(room) === columns - 1)],
  ];
  if (columns === 3) places.push(['in the middle column', rooms.filter((room) => column(room) === 1)]);
  const others = rooms.filter((room) => room !== me);
  const name = (room: number): string => `the ${guests[room]!.kind}`;

  if (count === 1) {
    for (const wear of WEARS) {
      const on = rooms.filter((room) => guests[room]!.wears[wear]);
      among(wear, on, 1, 1, `The thief is wearing ${WEARING[wear]}.`);
      among(wear, rooms.filter((room) => !on.includes(room)), 1, 1, `The thief isn’t wearing ${WEARING[wear]}.`);
    }
    const mine = rooms.filter((room) => floor(room) === floor(me));
    among('floor', mine, 1, 1, 'The thief is on my floor.');
    among('floor', mine, 0, 0, 'The thief isn’t on my floor.');
    if (upstairs.length) among('floor', upstairs, 1, 1, 'The thief is upstairs from me.');
    if (downstairs.length) among('floor', downstairs, 1, 1, 'The thief is downstairs from me.');
    among('beside', beside, 1, 1, 'The thief is right next door to me.');
    for (const [where, about] of places) among('place', about, 1, 1, `The thief is ${where}.`);
    if (guests.length > 6) {
      among('corner', corners, 1, 1, 'The thief has a corner room.');
      among('corner', corners, 0, 0, 'The thief doesn’t have a corner room.');
    }
    among('feathers', feathered, 1, 1, 'The thief has feathers.');
  } else {
    const all = count === 2 ? 'Both' : 'All three';
    for (const wear of WEARS) {
      const on = rooms.filter((room) => guests[room]!.wears[wear]);
      among(wear, on, count, count, `${all} thieves are wearing ${WEARING_ALL[wear]}.`);
      among(wear, on, 1, 1, `Exactly one thief is wearing ${WEARING[wear]}.`);
      among(wear, on, 0, 0, `No thief is wearing ${WEARING[wear]}.`);
    }
    if (upstairs.length) {
      among('floor', upstairs, 1, count, 'There’s a thief upstairs from me.');
      among('floor', upstairs, 0, 0, 'No thief is upstairs from me.');
    }
    if (downstairs.length) {
      among('floor', downstairs, 1, count, 'There’s a thief downstairs from me.');
      among('floor', downstairs, 0, 0, 'No thief is downstairs from me.');
    }
    among('beside', beside, 1, count, 'There’s a thief right next door to me.');
    among('beside', beside, 0, 0, 'Nobody next door to me is a thief.');
    for (const [where, about] of places) {
      among('place', about, 1, count, `There’s a thief ${where}.`);
      among('place', about, 0, 0, `There’s no thief ${where}.`);
    }
    if (guests.length > 6) {
      among('corner', corners, 0, 0, 'No thief has a corner room.');
      among('corner', corners, count, count, `${all} thieves have corner rooms.`);
    }
    if (count === 2) {
      said.push(
        { text: 'The thieves are on the same floor.', family: 'together', about: [], holds: ([a, b]) => floor(a!) === floor(b!) },
        { text: 'The thieves are on different floors.', family: 'together', about: [], holds: ([a, b]) => floor(a!) !== floor(b!) },
      );
    } else {
      said.push({
        text: 'The thieves are all on different floors.',
        family: 'together',
        about: [],
        holds: (thieves) => new Set(thieves.map(floor)).size === thieves.length,
      });
    }
  }

  for (const one of others) {
    among('named', [one], 0, 0, `It wasn’t ${name(one)}.`);
    if (lyingMeansThief && !asleep.includes(one)) {
      among('trust', [one], 0, 0, `You can trust ${name(one)}.`);
      among('trust', [one], 1, 1, `${capital(name(one))} is lying.`);
    }
    for (const two of others) {
      if (two <= one) continue;
      among('pair', [one, two], 1, count, count === 1 ? `It was ${name(one)} or ${name(two)}.` : `At least one of ${name(one)} and ${name(two)} is a thief.`);
    }
  }
  return said;
}

export const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);
