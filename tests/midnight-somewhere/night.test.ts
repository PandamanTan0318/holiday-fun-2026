import { describe, expect, it } from 'vitest';
import { bestTrip } from '../../midnight-somewhere/src/best';
import { sunAt } from '../../midnight-somewhere/src/globe';
import { LAND } from '../../midnight-somewhere/src/land';
import { arrive, choices, ERRAND, FED_UP, FIRST_YEAR, flight, follow, midnight, nightOf, PRESENTS, spare, START, type Trip } from '../../midnight-somewhere/src/night';
import { partyText, placeOf, PLACES } from '../../midnight-somewhere/src/places';
import { emblem, postcard } from '../../midnight-somewhere/src/postcards';

const at = (id: string): number => PLACES.findIndex((place) => place.id === id);
const YEARS = Array.from({ length: 12 }, (_, i) => FIRST_YEAR + i);

describe('the places', () => {
  it('are in the order midnight gets to them, with nothing twice', () => {
    for (let i = 1; i < PLACES.length; i++) expect(midnight(PLACES[i]!), PLACES[i]!.name).toBeGreaterThanOrEqual(midnight(PLACES[i - 1]!));
    expect(new Set(PLACES.map(({ id }) => id)).size).toBe(PLACES.length);
  });

  it('keep the time that their real time zones keep', () => {
    for (const { zone, ahead, name } of PLACES) {
      if (!zone) continue;
      const parts = new Intl.DateTimeFormat('en-GB', { timeZone: zone, year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date(Date.UTC(2026, 11, 31, 24, -ahead)));
      const get = (type: string): number => Number(parts.find((part) => part.type === type)!.value);
      expect([get('day'), get('month'), get('year'), get('hour'), get('minute')], name).toEqual([1, 1, 2027, 0, 0]);
    }
  });

  it('each have a party and a picture of it', () => {
    for (const place of PLACES) {
      expect(place.party.length, place.name).toBeLessThan(260);
      expect(emblem(place, 2027).length, place.name).toBeGreaterThan(60);
      expect(postcard(place, 2027), place.name).not.toMatch(/NaN|undefined|YEAR/);
    }
  });

  it('know what year it is where the calendar’s different', () => {
    expect(partyText(placeOf('kathmandu')!, 2027)).toContain('2083');
    expect(partyText(placeOf('addis')!, 2027)).toContain('2019');
    expect(partyText(placeOf('tehran')!, 2028)).toContain('1406');
  });
});

describe('a flight', () => {
  const clear = nightOf(FIRST_YEAR);
  it('takes longer the further it is, and the same both ways', () => {
    const [suva, sydney, rio] = ['suva', 'sydney', 'rio'].map((id) => placeOf(id)!);
    expect(flight(clear, suva!, sydney!)).toBeGreaterThan(50);
    expect(flight(clear, suva!, sydney!)).toBe(flight(clear, sydney!, suva!));
    expect(flight(clear, suva!, rio!)).toBeGreaterThan(flight(clear, suva!, sydney!) * 3);
  });

  it('is slower through a storm, and quicker on a warm wind', () => {
    const [from, to] = [placeOf('suva')!, placeOf('sydney')!];
    const over = { lat: -27, lon: 165, reach: 40 };
    const plain = flight(clear, from, to);
    expect(flight({ ...clear, weather: [{ kind: 'storm', ...over }] }, from, to)).toBeGreaterThan(plain * 1.9);
    expect(flight({ ...clear, weather: [{ kind: 'wind', ...over }] }, from, to)).toBeLessThan(plain * 0.6);
  });

  it('can only go where it’ll be in time', () => {
    const trip = arrive(clear, START, at('suva')).trip;
    for (const next of choices(clear, trip)) expect(spare(clear, placeOf('suva')!, PLACES[next]!)).toBeGreaterThanOrEqual(0);
    expect(choices(clear, trip)).not.toContain(at('auckland'));
    expect(choices(clear, trip)).not.toContain(at('suva'));
    expect(choices(clear, START)).toHaveLength(PLACES.length);
  });
});

describe('the baby', () => {
  const night = nightOf(FIRST_YEAR);
  const trip = (fuss: number, stop: string): Trip => ({ ...START, fuss, stops: [at(stop)] });
  it('gets fussed by noise and settled by quiet and naps', () => {
    expect(arrive(night, trip(2, 'suva'), at('sydney')).trip.fuss).toBe(3);
    expect(arrive(night, trip(4, 'suva'), at('honiara')).trip.fuss).toBe(1);
    expect(arrive(night, trip(0, 'suva'), at('honiara')).trip.fuss).toBe(0);
  });

  it('bawls when it’s had too much, and then feels better', () => {
    const stop = arrive(night, { ...START, fuss: FED_UP }, at('sydney'));
    expect(stop).toMatchObject({ bawled: true, cheers: 0 });
    expect(stop.trip.fuss).toBe(2);
  });

  it('carries presents from door to door', () => {
    const picked = arrive(night, START, at('naples'));
    expect(picked.got?.id).toBe('sofa');
    const given = arrive(night, picked.trip, at('stjohns'));
    expect(given.gave?.id).toBe('sofa');
    expect(given.cheers).toBe(3 + ERRAND);
    expect(given.trip.held).toBe(0);
    expect(arrive(night, START, at('stjohns')).gave).toBeNull();
  });
});

describe('a night', () => {
  it('is the same every time for the same year, and not for the next', () => {
    for (const year of YEARS) expect(nightOf(year)).toEqual(nightOf(year));
    expect(new Set(YEARS.slice(1, 9).map((year) => nightOf(year).twist.name)).size).toBe(8);
  });

  it('has presents that go forwards in time', () => {
    for (const { from, to, id } of PRESENTS) expect(midnight(placeOf(to)!), id).toBeGreaterThan(midnight(placeOf(from)!));
  });

  it('can be done well: many midnights, and at least one errand', () => {
    for (const year of YEARS) {
      const night = nightOf(year);
      const best = bestTrip(night);
      expect(best.stops.length, `${year}`).toBeGreaterThan(14);
      expect(best.given, `${year}`).toBeGreaterThan(0);
      // The best way round has to be one that can be flown.
      expect(follow(night, best.stops)).toEqual(best);
    }
    expect(bestTrip(nightOf(FIRST_YEAR)).given).toBe(0b111);
  });

  it('is never beaten by a stork who just guesses', () => {
    const night = nightOf(FIRST_YEAR + 1);
    const best = bestTrip(night).cheers;
    for (let n = 0; n < 300; n++) {
      let trip = START;
      for (let step = 0; ; step++) {
        const open = choices(night, trip);
        if (!open.length) break;
        trip = arrive(night, trip, open[(n * 7 + step * 3) % Math.min(open.length, 5)]!).trip;
      }
      expect(trip.cheers).toBeLessThanOrEqual(best);
    }
  });

  it('won’t follow a way round that can’t be done', () => {
    const night = nightOf(FIRST_YEAR);
    expect(follow(night, [at('sydney'), at('auckland')])).toBeNull();
    expect(follow(night, [at('kiritimati'), at('chatham')])).toBeNull();
    expect(follow(night, [])).toEqual(START);
  });
});

it('puts the sun on the other side of the world from midnight', () => {
  expect(sunAt(720)).toBe(0);
  expect(Math.abs(sunAt(0))).toBe(180);
  expect(sunAt(1080)).toBe(-90);
});

it('draws land where there is some', () => {
  expect(LAND.length).toBeGreaterThan(100);
  for (const [lon, lat] of LAND.flat()) {
    expect(Math.abs(lon)).toBeLessThanOrEqual(180);
    expect(Math.abs(lat)).toBeLessThanOrEqual(90);
  }
});
