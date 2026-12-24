import { PLACES, type Noise, type Place } from './places';

/** The rules of one night: how long flights take, how the baby bears up, and what counts. Minutes are UTC, from 31 December's midnight. */

const DAY = 24 * 60;
/** The stork stays this long after the stroke. */
export const PARTY = 10;
export const SPEED = 3000;
const EARTH = 6371;

/** The most the baby can take. Any more and it bawls through the party. */
export const FED_UP = 5;
export const FUSS: Readonly<Record<Noise, number>> = { quiet: -2, lively: 1, loud: 2 };
export const CHEERS: Readonly<Record<Noise, number>> = { quiet: 1, lively: 3, loud: 5 };
export const ERRAND = 6;

export interface Present {
  readonly id: string;
  readonly what: string;
  readonly from: string;
  readonly to: string;
  /** What they say about it when it gets there. */
  readonly thanks: string;
}

export const PRESENTS: readonly Present[] = [
  { id: 'noodle', what: 'a very long noodle', from: 'tokyo', to: 'naples', thanks: 'Naples has opinions about the noodle. They’re long too.' },
  { id: 'melon', what: 'a round melon', from: 'manila', to: 'mexicocity', thanks: 'One melon counts as twelve grapes, if you don’t chew.' },
  { id: 'trumpet', what: 'a paper trumpet', from: 'jakarta', to: 'newyork', thanks: 'New York thought it was already loud. New York was wrong.' },
  { id: 'cannon', what: 'a bamboo cannon', from: 'nukualofa', to: 'edinburgh', thanks: 'They’ve put it next to the castle’s one. It’s the better of the two.' },
  { id: 'coal', what: 'a lump of coal', from: 'edinburgh', to: 'nuuk', thanks: 'The coal’s gone on the fire and you’ve gone in front of it.' },
  { id: 'pomegranate', what: 'a pomegranate', from: 'istanbul', to: 'bogota', thanks: 'It’s gone in a suitcase and been run round the block.' },
  { id: 'grapes', what: 'twelve grapes', from: 'madrid', to: 'quito', thanks: 'The widows ate them. They’re grieving.' },
  { id: 'chair', what: 'a chair to jump off', from: 'copenhagen', to: 'buenosaires', thanks: 'They threw it out of a window. They do mean well.' },
  { id: 'waltz', what: 'a waltz, hummed', from: 'vienna', to: 'talca', thanks: 'You hum it between the candles, and a good many people remember it.' },
  { id: 'rocket', what: 'a spare rocket', from: 'sydney', to: 'grytviken', thanks: 'The penguins watched it go up, and then watched where it had been for an hour.' },
  { id: 'bucket', what: 'a bucket of sea', from: 'suva', to: 'thimphu', thanks: 'The monk has never seen the sea. He asks if it’s all like this. You say more or less.' },
  { id: 'ball', what: 'a wishing ball', from: 'singapore', to: 'addis', thanks: 'They wished it was September. It’s on its way.' },
  { id: 'sofa', what: 'a flying sofa', from: 'naples', to: 'stjohns', thanks: 'There are eleven people on it already, and one’s the postman.' },
  { id: 'flowers', what: 'white flowers', from: 'rio', to: 'honolulu', thanks: 'They’ve gone round your neck. It’s a long neck. It took all of them.' },
  { id: 'moonpie', what: 'a corner of MoonPie', from: 'mobile', to: 'alofi', thanks: 'A corner of a twelve-foot MoonPie is pudding for the entire island.' },
  { id: 'pinecone', what: 'a modest pinecone', from: 'flagstaff', to: 'papeete', thanks: 'Nobody’s sure which ear it goes behind.' },
  { id: 'hat', what: 'a knitted hat', from: 'stjohns', to: 'winnipeg', thanks: 'It’s on the snowman. The snowman’s crying, or it’s a warm hat.' },
  { id: 'gong', what: 'the hundred and ninth bong', from: 'tokyo', to: 'vienna', thanks: 'The great bell has been told, and is thinking about it.' },
];

export interface Weather {
  readonly kind: 'storm' | 'wind';
  readonly lat: number;
  readonly lon: number;
  /** Degrees from the middle to the edge. */
  readonly reach: number;
}

export interface Twist {
  readonly name: string;
  readonly says: string;
  readonly speed?: number;
  readonly fuss?: Partial<Record<Noise, number>>;
  readonly cheers?: Partial<Record<Noise, number>>;
  readonly storms?: number;
  readonly winds?: number;
  readonly presents?: number;
}

const TWISTS: readonly Twist[] = [
  { name: 'Teething', says: 'The baby’s got a tooth coming. Loud parties upset it more, and quiet ones do more good.', fuss: { loud: 3, quiet: -3 } },
  { name: 'A following wind', says: 'There’s warm air nearly everywhere tonight, if you go and look for it.', winds: 6, storms: 1 },
  { name: 'Foul weather', says: 'There’s one round nearly every corner. The scenic route’s the quick one tonight.', storms: 7, winds: 1 },
  { name: 'Lost property', says: 'Everybody’s left something at somebody else’s house. You’re going that way.', presents: 6 },
  { name: 'A quiet year', says: 'Small parties are the fashion. Quiet places cheer as loudly as lively ones.', cheers: { quiet: 3 } },
  { name: 'New shoes', says: 'You’ve got new shoes on and they pinch. A bit slower tonight.', speed: 0.85 },
  { name: 'The good flask', says: 'Control has filled the good flask with coffee. A bit faster tonight.', speed: 1.2, storms: 4 },
  { name: 'A sleeper', says: 'This one can sleep through a brass band. Hardly anything bothers it.', fuss: { loud: 1 }, cheers: { loud: 4 } },
];

export interface Night {
  /** The baby. */
  readonly year: number;
  readonly twist: Twist;
  readonly presents: readonly Present[];
  readonly weather: readonly Weather[];
}

export const FIRST_YEAR = 2027;
const FIRST_PRESENTS: readonly string[] = ['bucket', 'sofa', 'moonpie'];
const PLAIN: Twist = { name: 'Clear skies', says: 'A clear night, and a baby who doesn’t know any better.', storms: 0, winds: 0, presents: 3 };

/** Numbers from 0 to 1 that are the same every time for the same year. */
function dice(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const nights = new Map<number, Night>();
export function nightOf(year: number): Night {
  const known = nights.get(year) ?? roll(year);
  nights.set(year, known);
  return known;
}

function roll(year: number): Night {
  const next = dice(year * 7919);
  for (let i = 0; i < 4; i++) next();
  const first = year === FIRST_YEAR;
  // Every twist comes round before any of them comes back.
  const twist = first ? PLAIN : TWISTS[(((year - FIRST_YEAR - 1) * 3) % TWISTS.length + TWISTS.length) % TWISTS.length]!;
  const weather: Weather[] = [];
  const blow = (kind: Weather['kind'], count: number): void => {
    for (let tries = 0, made = 0; made < count && tries < 200; tries++) {
      const spot = { kind, lat: next() * 100 - 42, lon: next() * 360 - 180, reach: 9 + next() * 7 };
      if (weather.some((other) => apart(other, spot) < (other.reach + spot.reach) * 0.9)) continue;
      weather.push(spot);
      made++;
    }
  };
  blow('storm', twist.storms ?? 3);
  blow('wind', twist.winds ?? 3);
  const bag = [...PRESENTS];
  // The first night's are ones that a good stork can carry all of.
  const presents = first ? PRESENTS.filter(({ id }) => FIRST_PRESENTS.includes(id)) : [];
  while (presents.length < (twist.presents ?? 4)) {
    const [one] = bag.splice(Math.floor(next() * bag.length), 1);
    // One present to a door, so that a card never has two to explain.
    if (one && !presents.some(({ from, to }) => from === one.from || to === one.to)) presents.push(one);
  }
  return { year, twist, presents, weather };
}

/** When it's midnight there, in minutes. */
export const midnight = (place: Place): number => DAY - place.ahead;

const rad = Math.PI / 180;
type Spot = { readonly lat: number; readonly lon: number };
export type Point = readonly [number, number, number];
export const point = ({ lat, lon }: Spot): Point => [Math.cos(lat * rad) * Math.cos(lon * rad), Math.cos(lat * rad) * Math.sin(lon * rad), Math.sin(lat * rad)];
const dot = (a: Point, b: Point): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Degrees between two places. */
export const apart = (a: Spot, b: Spot): number => Math.acos(Math.max(-1, Math.min(1, dot(point(a), point(b))))) / rad;

/** A place part of the way along the shortest path. */
export function along(a: Point, b: Point, part: number): Point {
  const angle = Math.acos(Math.max(-1, Math.min(1, dot(a, b))));
  if (angle < 1e-6) return a;
  const [p, q] = [Math.sin((1 - part) * angle) / Math.sin(angle), Math.sin(part * angle) / Math.sin(angle)];
  return [a[0] * p + b[0] * q, a[1] * p + b[1] * q, a[2] * p + b[2] * q];
}

const LEGS = 40;
/** Minutes in the air. Storms take twice as long to cross, and a warm wind half. */
export function flight(night: Night, from: Place, to: Place): number {
  const [a, b] = [point(from), point(to)];
  const middles = night.weather.map((spot) => ({ kind: spot.kind, at: point(spot), edge: Math.cos(spot.reach * rad) }));
  let slow = 0;
  for (let i = 0; i < LEGS; i++) {
    const here = along(a, b, (i + 0.5) / LEGS);
    const inside = middles.find(({ at, edge }) => dot(at, here) > edge);
    slow += !inside ? 1 : inside.kind === 'storm' ? 2 : 0.5;
  }
  const km = apart(from, to) * rad * EARTH;
  return Math.ceil(((km * slow) / LEGS / (SPEED * (night.twist.speed ?? 1))) * 60);
}

export interface Trip {
  /** Where the stork has been, in order. */
  readonly stops: readonly number[];
  readonly fuss: number;
  readonly cheers: number;
  /** Presents that have been picked up, and those dropped off, a bit for each. */
  readonly held: number;
  readonly given: number;
}
export const START: Trip = { stops: [], fuss: 0, cheers: 0, held: 0, given: 0 };

export interface Stop {
  readonly trip: Trip;
  readonly bawled: boolean;
  /** Hours asleep on the way. */
  readonly nap: number;
  readonly got: Present | null;
  readonly gave: Present | null;
  readonly cheers: number;
}

export const fussOf = (night: Night, noise: Noise): number => night.twist.fuss?.[noise] ?? FUSS[noise];
export const cheersOf = (night: Night, noise: Noise): number => night.twist.cheers?.[noise] ?? CHEERS[noise];

export const here = (trip: Trip): Place | null => PLACES[trip.stops.at(-1) ?? -1] ?? null;
/** When the stork can set off. */
export const leaves = (place: Place): number => midnight(place) + PARTY;
/** Minutes to spare, or fewer than none if it can't be done. */
export function spare(night: Night, from: Place, to: Place): number {
  return midnight(to) - leaves(from) - flight(night, from, to);
}

/** See midnight in at a place. Whether it can be reached is for the caller. */
export function arrive(night: Night, trip: Trip, at: number): Stop {
  const place = PLACES[at]!;
  const from = here(trip);
  const nap = from ? Math.floor((midnight(place) - midnight(from)) / 60) : 0;
  const rested = Math.max(0, trip.fuss - nap);
  const after = Math.max(0, rested + fussOf(night, place.noise));
  const bawled = after > FED_UP;
  let { held, given } = trip;
  let got: Present | null = null;
  let gave: Present | null = null;
  night.presents.forEach((present, i) => {
    if (present.from === place.id) {
      held |= 1 << i;
      got = present;
    }
    if (present.to === place.id && held & (1 << i)) {
      given |= 1 << i;
      held &= ~(1 << i);
      gave = present;
    }
  });
  const cheers = (bawled ? 0 : cheersOf(night, place.noise)) + (gave ? ERRAND : 0);
  // A good cry does clear the air.
  return { trip: { stops: [...trip.stops, at], fuss: bawled ? 2 : after, cheers: trip.cheers + cheers, held, given }, bawled, nap, got, gave, cheers };
}

/** Whether the stork could be there by midnight. From the depot it can start anywhere. */
function reaches(night: Night, from: Place | null, to: Place): boolean {
  return !from || (midnight(to) > midnight(from) && spare(night, from, to) >= 0);
}

/** Everywhere the stork could be by midnight, soonest first. */
export function choices(night: Night, trip: Trip): number[] {
  const from = here(trip);
  return PLACES.flatMap((place, i) => (reaches(night, from, place) ? [i] : []));
}

/** Play a list of stops from the start. Null if any of them can't be done. */
export function follow(night: Night, stops: readonly number[]): Trip | null {
  let trip = START;
  for (const at of stops) {
    const to = PLACES[at];
    if (!to || !reaches(night, here(trip), to)) return null;
    trip = arrive(night, trip, at).trip;
  }
  return trip;
}
