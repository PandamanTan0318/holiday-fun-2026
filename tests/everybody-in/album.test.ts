import { describe, expect, it } from 'vitest';
import { PICTURES, type Who } from '../../everybody-in/src/family';
import { put, solve } from '../../everybody-in/src/places';
import { CALM, Eyes, GENTLE } from '../../everybody-in/src/shutter';
import { goodSoFar, isGood, readAlbum, takenSoFar, type Taken } from '../../everybody-in/src/store';
import { captionOf, list } from '../../everybody-in/src/words';
import { seededRandom } from '../helpers/random';

const [first, second] = [PICTURES[0]!, PICTURES[1]!];
const good: Taken = { places: solve(first)[0]!, shut: [] };

describe('blinking', () => {
  it.each([CALM, GENTLE])('leaves a moment to press in, over and over (%d)', (rest) => {
    for (let seed = 0; seed < 20; seed++) {
      const people = PICTURES[5]!.people.map(({ who }) => who);
      const eyes = new Eyes(people, seededRandom(seed), rest);
      eyes.shut(30);
      const moments = eyes.calm.filter(({ to }) => to < 30);
      expect(moments.length).toBeGreaterThan(5);
      for (const { from, to } of moments) {
        expect(to - from).toBeGreaterThanOrEqual(rest * 0.89);
        for (let at = from + 0.001; at < to; at += 0.05) expect(eyes.shut(at)).toEqual([]);
      }
      // Pressing at any old time shouldn’t do.
      let shut = 0;
      for (let at = 0.5; at < 30; at += 0.05) if (eyes.shut(at).length) shut++;
      expect(shut / 590).toBeGreaterThan(rest === CALM ? 0.4 : 0.25);
    }
  });
});

describe('the album', () => {
  it('knows a good one', () => {
    expect(isGood(first, good)).toBe(true);
    expect(isGood(first, { ...good, shut: ['dad'] })).toBe(false);
    expect(isGood(first, { ...good, places: put(good.places, 'nan', 4) })).toBe(false);
  });

  it('writes under them what happened', () => {
    expect(captionOf(first, good)).toBe(first.caption);
    expect(captionOf(first, { ...good, shut: ['nan'] })).toBe(`${first.caption} Nan blinked.`);
    const places = solve(second)[0]!;
    expect(captionOf(second, { places: put(places, 'ron', places.indexOf('vic')), shut: [] })).toMatch(/^New Year’s Eve, 1966\. .*(isn’t|aren’t) happy\.$/);
    expect(list(['dog', 'ron'])).toBe('the dog and Ron');
    expect(list(['mum', 'dad', 'ron', 'vic', 'nan'])).toBe('Mum, Dad, Ron and 2 more');
  });

  it('comes back as it was left, up to the first page that makes no sense', () => {
    const album = { 1956: good, 1966: { places: solve(second)[0]!, shut: ['gary'] as Who[] } };
    expect(readAlbum(JSON.stringify(album))).toEqual(album);
    expect(takenSoFar(readAlbum(JSON.stringify(album)))).toBe(2);
    expect(goodSoFar(album)).toBe(1);
    expect(readAlbum(JSON.stringify({ ...album, 1956: { places: ['nan'], shut: [] } }))).toEqual({});
    expect(readAlbum(JSON.stringify({ 1956: { places: good.places, shut: ['nobody', 'nan'] } }))[1956]!.shut).toEqual(['nan']);
    expect(readAlbum(JSON.stringify({ 1956: { places: ['nan', 'nan', 'mum', 'dad', 'ron'], shut: [] } }))).toEqual({});
  });

  it('won’t have the last one without you in it', () => {
    const last = PICTURES[PICTURES.length - 1]!;
    const album = Object.fromEntries(PICTURES.map((picture) => [picture.year, { places: solve(picture)[0]!, shut: [] }]));
    expect(takenSoFar(readAlbum(JSON.stringify(album)))).toBe(7);
    const places = album[last.year]!.places;
    album[last.year] = { places: put(places, 'jean', places.indexOf(null)), shut: [] };
    expect(goodSoFar(readAlbum(JSON.stringify(album)))).toBe(8);
  });

  it.each([null, '', 'null', '[]', '3', '{"1956":null}', '{"1956":{"places":7}}'])('is empty for %j', (saved) => expect(readAlbum(saved)).toEqual({}));
});
