import { describe, expect, it } from 'vitest';
import { compose } from '../../holiday/src/compose';
import { MOODS } from '../../holiday/src/moods';
import { decodeSong, encodeSong } from '../../holiday/src/share';
import { DARK, MAX_BARS, MAX_TEMPO, MIN_TEMPO, pitchName, SHUT, stepCount, voicesAt, type Song } from '../../holiday/src/song';
import { arrange, firstStep, readPage, SONGBOOK } from '../../holiday/src/songs';

const steps = (song: Song): number[] => [...Array(stepCount(song)).keys()];
const tuneOf = (song: Song, from = 0, count = 8): string =>
  [...steps(song), ...steps(song)]
    .slice(from)
    .flatMap((step) => voicesAt(song, step).slice(-1))
    .slice(0, count)
    .map(({ pitch }) => pitchName(pitch))
    .join(' ');

describe('the songbook', () => {
  it.each(SONGBOOK)('$title adds up', (page) => {
    // readPage throws on a bar of the wrong length or a note off the houses.
    const song = readPage(page);
    expect(song.bars).toBeLessThanOrEqual(MAX_BARS);
    expect(song.tempo).toBeGreaterThanOrEqual(MIN_TEMPO);
    expect(song.tempo).toBeLessThanOrEqual(MAX_TEMPO);
    expect(MOODS[song.mood]).toBeDefined();
    // A tune is one line, so nobody sings against it before it is arranged.
    expect(Math.max(...steps(song).map((step) => voicesAt(song, step).length))).toBe(1);
    // The sleigh sets off on a note, or on the first bar.
    expect(voicesAt(song, firstStep(page))).toHaveLength(1);
  });

  it.each([
    ['Jingle Bells', 'B B B B B B B D G A B'],
    ['Silent Night', 'G A G E G A G E D D B'],
    ['Deck the Halls', 'C B flat A G F G A F'],
    ['We Wish You a Merry Christmas', 'C F F G F E D D D'],
    ['God Rest You Merry, Gentlemen', 'E E B B A G F sharp E D'],
    ['Shchedryk (Carol of the Bells)', 'B flat A B flat G B flat A B flat G'],
    ['Ma\u2019oz Tzur', 'F C F B flat A G F'],
    ['Auld Lang Syne', 'C F F F A G F G A'],
  ])('%s opens with its own tune', (title, opening) => {
    const page = SONGBOOK.find((entry) => entry.title === title)!;
    const count = opening.replaceAll(' flat', '').replaceAll(' sharp', '').split(' ').length;
    expect(tuneOf(readPage(page), firstStep(page), count)).toBe(opening);
  });

  it('rejects pages that do not add up', () => {
    const page = { ...SONGBOOK[0]!, tune: '0:7', chords: [0, 0] };
    expect(() => readPage(page)).toThrow('wrong length');
    expect(() => readPage({ ...page, tune: 'x:8' })).toThrow('cannot read');
    expect(() => readPage({ ...page, tune: '40:8' })).toThrow('off the houses');
    expect(() => readPage({ ...page, tune: '0:8', chords: [0] })).toThrow('number of chords');
  });

  it.each(SONGBOOK)('$title keeps its tune on top when arranged', (page) => {
    const tune = readPage(page);
    const full = arrange(tune);
    for (const step of steps(tune)) expect(voicesAt(full, step).at(-1)).toEqual(voicesAt(tune, step).at(-1));
    expect(full.cells.filter((cell) => cell !== DARK).length).toBeGreaterThan(tune.cells.filter((cell) => cell !== DARK).length);
  });
});

describe('newly written carols', () => {
  const seeds = [...Array(200).keys()];

  it('are the same for the same seed and differ for others', () => {
    expect(compose(5, 0)).toEqual(compose(5, 0));
    expect(new Set(seeds.map((seed) => encodeSong(compose(seed, 0)))).size).toBe(seeds.length);
  });

  it('come home to the keynote, with every shop open', () => {
    for (const seed of seeds) {
      const song = compose(seed, 1);
      const last = steps(song).flatMap((step) => voicesAt(song, step)).at(-1)!;
      expect((last.pitch - song.key) % 12).toBe(0);
      expect(song.chords.at(-1)).toBe(0);
      expect(song.chords.includes(SHUT)).toBe(false);
    }
  });

  it('never leap further than a fifth inside a phrase', () => {
    for (const seed of seeds) {
      const song = compose(seed, 1);
      const phrase = song.stepsPerBar * 3;
      const rows = steps(song).slice(0, phrase).flatMap((step) => voicesAt(song, step).map(({ row }) => row));
      rows.slice(1).forEach((row, i) => expect(Math.abs(row - rows[i]!)).toBeLessThanOrEqual(4));
    }
  });
});

describe('links', () => {
  it('bring back every carol exactly', () => {
    const songs = [...SONGBOOK.map((page) => arrange(readPage(page))), ...[1, 2, 3].map((seed) => compose(seed, 7))];
    for (const song of songs) {
      const text = encodeSong(song);
      expect(text).toMatch(/^[\w-]+$/);
      expect(decodeSong(text)).toEqual(song);
    }
  });

  it('that are broken are turned away', () => {
    const good = encodeSong(readPage(SONGBOOK[0]!));
    const bytes = (change: (data: number[]) => void): string => {
      const data = [...atob(good.replaceAll('-', '+').replaceAll('_', '/'))].map((char) => char.charCodeAt(0));
      change(data);
      return btoa(String.fromCharCode(...data)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
    };
    expect(decodeSong(bytes(() => undefined))).not.toBeNull();
    const broken = [
      '', '!!!', 'AQ', good.slice(0, -4), `${good}AAAA`,
      bytes((data) => (data[0] = 9)), // another version
      bytes((data) => (data[1] = 0)), // no houses
      bytes((data) => (data[5] = 0)), // no tempo
      bytes((data) => (data[6] = 200)), // no such mood
      bytes((data) => (data[7] = 0xff)), // no such chord
      bytes((data) => (data[data.length - 1] = 0xff)), // no such singer
    ];
    for (const text of broken) expect(decodeSong(text)).toBeNull();
  });
});
