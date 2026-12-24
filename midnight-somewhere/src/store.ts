import { FIRST_YEAR, follow, nightOf } from './night';
import { PLACES } from './places';

export const PASSPORT_AS = 'midnight-somewhere:passport';
export const FLIGHT_AS = 'midnight-somewhere:flight';
export const SOUND_AS = 'midnight-somewhere:sound';

export interface Passport {
  /** Ids of every place whose midnight has been seen, on any night. */
  readonly seen: readonly string[];
  /** The best night for each baby: the ids of the stops, in order. Everything else can be worked out from them. */
  readonly nights: Readonly<Record<string, readonly string[]>>;
}
export const BLANK: Passport = { seen: [], nights: {} };

export interface Flight {
  readonly year: number;
  readonly stops: readonly number[];
}

const index = (id: unknown): number => PLACES.findIndex((place) => place.id === id);
const parse = (text: string | null): Record<string, unknown> => {
  try {
    const thing: unknown = JSON.parse(text ?? '');
    return typeof thing === 'object' && thing !== null ? (thing as Record<string, unknown>) : {};
  } catch {
    return {};
  }
};
const goodYear = (year: number): boolean => Number.isInteger(year) && year >= FIRST_YEAR && year < 10_000;

/** Stops as numbers, or null if they aren't a night that could have happened. */
function route(year: number, ids: unknown): number[] | null {
  if (!goodYear(year) || !Array.isArray(ids)) return null;
  const stops = ids.map(index);
  return !stops.includes(-1) && follow(nightOf(year), stops) ? stops : null;
}

export function readPassport(text: string | null): Passport {
  const saved = parse(text);
  const seen = Array.isArray(saved.seen) ? PLACES.map(({ id }) => id).filter((id) => (saved.seen as unknown[]).includes(id)) : [];
  const nights: Record<string, string[]> = {};
  if (typeof saved.nights === 'object' && saved.nights !== null) {
    for (const [year, ids] of Object.entries(saved.nights)) {
      const stops = route(Number(year), ids);
      if (stops?.length) nights[Number(year)] = stops.map((at) => PLACES[at]!.id);
    }
  }
  return { seen, nights };
}

/** Nights that were left halfway through, and the one that was flown last. */
export interface Unfinished {
  readonly last: number | null;
  readonly flights: Readonly<Record<string, readonly number[]>>;
}
export function readFlights(text: string | null): Unfinished {
  const saved = parse(text);
  const flights: Record<string, number[]> = {};
  if (typeof saved.flights === 'object' && saved.flights !== null) {
    for (const [year, ids] of Object.entries(saved.flights)) {
      const stops = route(Number(year), ids);
      if (stops?.length) flights[Number(year)] = stops;
    }
  }
  return { last: Number(saved.last) in flights ? Number(saved.last) : null, flights };
}
/** What to save, after flying some more of one of them. No stops means that one's over. */
export function writeFlights(old: Unfinished, { year, stops }: Flight): string {
  const ways: Record<string, readonly number[]> = { ...old.flights, [year]: stops };
  const flights = Object.fromEntries(Object.entries(ways).flatMap(([key, way]) => (way.length ? [[key, way.map((at) => PLACES[at]!.id)]] : [])));
  return JSON.stringify({ last: stops.length ? year : null, flights });
}

const counted = new Map<string, number>();
/** What a night came to. It never changes, so it's only worked out once. */
function cheers(year: number, ids: readonly string[] | undefined): number {
  if (!ids) return 0;
  const key = `${year} ${ids.join()}`;
  const count = counted.get(key) ?? follow(nightOf(year), ids.map(index))?.cheers ?? 0;
  counted.set(key, count);
  return count;
}
export const bestOf = (passport: Passport, year: number): number => cheers(year, passport.nights[year]);

export function stamp(passport: Passport, id: string): Passport {
  return passport.seen.includes(id) ? passport : { ...passport, seen: PLACES.map((place) => place.id).filter((one) => one === id || passport.seen.includes(one)) };
}

/** Put a finished night away, if it's the best one yet. */
export function file(passport: Passport, { year, stops }: Flight): Passport {
  const ids = stops.map((at) => PLACES[at]!.id);
  return cheers(year, ids) > bestOf(passport, year) || !passport.nights[year] ? { ...passport, nights: { ...passport.nights, [year]: ids } } : passport;
}

/** Two windows open at once, and nothing lost from either. */
export function merge(a: Passport, b: Passport): Passport {
  let both = b;
  for (const id of a.seen) both = stamp(both, id);
  for (const [year, ids] of Object.entries(a.nights)) both = file(both, { year: Number(year), stops: ids.map(index) });
  return both;
}

/** The newest baby there is to carry: one more than the last one delivered. */
export function newest(passport: Passport): number {
  let year = FIRST_YEAR;
  while (passport.nights[year]) year++;
  return year;
}

/** What the home page says. */
export function passportNote(text: string | null): string | null {
  const all: unknown = parse(text).seen;
  const seen = Array.isArray(all) ? PLACES.filter(({ id }) => all.includes(id)) : [];
  if (seen.length === 0) return null;
  return seen.length === PLACES.length ? 'Every midnight on Earth' : `${seen.length} of ${PLACES.length} midnights seen`;
}
