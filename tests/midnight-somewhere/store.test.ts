import { describe, expect, it } from 'vitest';
import { PLACES } from '../../midnight-somewhere/src/places';
import { bestOf, BLANK, file, merge, newest, passportNote, readFlights, readPassport, stamp, writeFlights } from '../../midnight-somewhere/src/store';

const at = (id: string): number => PLACES.findIndex((place) => place.id === id);

describe('the passport', () => {
  it('comes back as it was put away', () => {
    const now = file(stamp(stamp(BLANK, 'noumea'), 'suva'), { year: 2027, stops: [at('suva'), at('noumea')] });
    expect(readPassport(JSON.stringify(now))).toEqual(now);
    expect(now.seen).toEqual(['suva', 'noumea']);
    expect(bestOf(now, 2027)).toBe(6);
    expect(newest(now)).toBe(2028);
  });

  it('shrugs off nonsense', () => {
    for (const text of [null, '', 'null', '7', '[]', '{"seen":4,"nights":3}', '{"nights":{"x":[1],"2027":["noumea","suva"],"2026":["suva"],"1e9":["suva"]}}']) expect(readPassport(text)).toEqual(BLANK);
    expect(readPassport('{"seen":["suva","atlantis","suva"]}').seen).toEqual(['suva']);
  });

  it('keeps the better night, from either of two windows', () => {
    const good = file(BLANK, { year: 2027, stops: [at('suva'), at('noumea')] });
    const poor = file(stamp(BLANK, 'rio'), { year: 2027, stops: [at('rio')] });
    expect(merge(good, poor)).toEqual(merge(poor, good));
    expect(merge(poor, good).nights[2027]).toEqual(['suva', 'noumea']);
    expect(merge(poor, good).seen).toEqual(['rio']);
  });
});

it('remembers flights halfway through, one for each baby', () => {
  const none = readFlights(null);
  expect(none).toEqual({ last: null, flights: {} });
  const one = readFlights(writeFlights(none, { year: 2028, stops: [at('suva'), at('noumea')] }));
  const two = readFlights(writeFlights(one, { year: 2027, stops: [at('rio')] }));
  expect(two).toEqual({ last: 2027, flights: { 2027: [at('rio')], 2028: [at('suva'), at('noumea')] } });
  expect(readFlights(writeFlights(two, { year: 2027, stops: [] }))).toEqual({ last: null, flights: one.flights });
  expect(readFlights('{"last":2027,"flights":{"2027":["noumea","suva"]}}')).toEqual(none);
});

it('has something to say on the home page', () => {
  expect(passportNote(null)).toBeNull();
  expect(passportNote('{"seen":["suva"]}')).toBe(`1 of ${PLACES.length} midnights seen`);
  expect(passportNote(JSON.stringify({ seen: PLACES.map(({ id }) => id) }))).toBe('Every midnight on Earth');
});
