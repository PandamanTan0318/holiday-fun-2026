import {
  BRIGHT_FIFTH as V, cellPitch, chordPitches, cloneSong, DARK, emptySong, getCell, HAT, LIT, mod, ROWS, setCell, shopAt, stepCount,
  stepsPerShop, type Mode, type Song, type StepsPerBar,
} from './song';

/**
 * The songbook. Every tune here is traditional or long out of copyright.
 *
 * A tune is written as `degree:steps`, bar by bar. Degree 0 is the keynote, `#`
 * raises a note by a semitone, `r` is a rest, and a step is an eighth note. The
 * street loops, so a tune's opening upbeat sits at the end of its last bar.
 */
interface Page {
  readonly title: string;
  readonly origin: string;
  readonly stepsPerBar: StepsPerBar;
  readonly mode: Mode;
  readonly key: number;
  readonly low: number;
  readonly tempo: number;
  readonly mood: number;
  readonly tune: string;
  readonly chords: readonly number[];
  /** Steps of upbeat at the very end, where the sleigh starts. */
  readonly upbeat?: number;
}

const repeat = (part: string, times: number): string => Array<string>(times).fill(part).join('|');

const DECK_LINE = '4:3 3:1 2:2 1:2|0:2 1:2 2:2 0:2|1:1 2:1 3:1 1:1 2:3 1:1|0:2 -1:2 0:4';
const REST_LINE = '0:2 4:2 4:2 3:2|2:2 1:2 0:2 -1:2|0:2 1:2 2:2 3:2';
const MAOZ_LINE = '0:2 -3:2 0:2 3:2|2:2 1:2 0:4|4:2 5:2 1:2 3:2|2:2 1:2 0:4';
const BELL = '2:2 1:1 2:1 0:2';

export const SONGBOOK: readonly Page[] = [
  {
    title: 'Jingle Bells',
    origin: 'James Lord Pierpont, 1857',
    stepsPerBar: 8, mode: 'major', key: 67, low: -3, tempo: 184, mood: 0,
    tune:
      '2:2 2:2 2:4|2:2 2:2 2:4|2:2 4:2 0:3 1:1|2:8|3:2 3:2 3:3 3:1|3:2 2:2 2:2 2:1 2:1|2:2 1:2 1:2 2:2|1:4 4:4|' +
      '2:2 2:2 2:4|2:2 2:2 2:4|2:2 4:2 0:3 1:1|2:8|3:2 3:2 3:3 3:1|3:2 2:2 2:2 2:1 2:1|4:2 4:2 3:2 1:2|0:8',
    chords: [0, 0, 0, 0, 0, 0, 0, 0, 3, 3, 0, 0, 1, 1, 4, 4, 0, 0, 0, 0, 0, 0, 0, 0, 3, 3, 0, 0, 4, 4, 0, 0],
  },
  {
    title: 'Silent Night',
    origin: 'Franz Xaver Gruber, 1818',
    stepsPerBar: 6, mode: 'major', key: 60, low: 0, tempo: 84, mood: 1,
    tune:
      '4:3 5:1 4:2|2:6|4:3 5:1 4:2|2:6|8:4 8:2|6:6|7:4 7:2|4:6|5:4 5:2|7:3 6:1 5:2|4:3 5:1 4:2|2:6|' +
      '5:4 5:2|7:3 6:1 5:2|4:3 5:1 4:2|2:6|8:4 8:2|10:3 8:1 6:2|7:6|9:6|7:2 4:2 2:2|4:3 3:1 1:2|0:6|r:6',
    chords: [0, 0, 0, 0, 4, 4, 0, 0, 3, 3, 0, 0, 3, 3, 0, 0, 4, 4, 0, 0, 0, 4, 0, 0],
  },
  {
    title: 'Deck the Halls',
    origin: 'Welsh, 16th century',
    stepsPerBar: 8, mode: 'major', key: 65, low: -2, tempo: 176, mood: 2,
    tune:
      `${DECK_LINE}|${DECK_LINE}|1:3 2:1 3:2 1:2|2:3 3:1 4:2 1:2|2:1 3#:1 4:2 5:1 6:1 7:2|6:2 5:2 4:4|` +
      '4:3 3:1 2:2 1:2|0:2 1:2 2:2 0:2|5:1 5:1 5:1 5:1 4:3 3:1|2:2 1:2 0:4',
    chords: [0, 0, 0, 0, 4, 0, 4, 0, 0, 0, 0, 0, 4, 0, 4, 0, 4, 4, 0, 4, 0, 1, 4, 4, 0, 0, 0, 0, 3, 0, 4, 0],
  },
  {
    title: 'We Wish You a Merry Christmas',
    origin: 'English, traditional',
    stepsPerBar: 6, mode: 'major', key: 65, low: -4, tempo: 176, mood: 3, upbeat: 2,
    tune:
      '0:2 0:1 1:1 0:1 -1:1|-2:2 -2:2 -2:2|1:2 1:1 2:1 1:1 0:1|-1:2 -3:2 -3:2|2:2 2:1 3:1 2:1 1:1|0:2 -2:2 -3:1 -3:1|-2:2 1:2 -1:2|0:4 -3:2|' +
      '0:2 0:2 0:2|-1:4 -1:2|0:2 -1:2 -2:2|-3:4 1:2|2:2 1:2 0:2|4:2 -3:2 -3:1 -3:1|-2:2 1:2 -1:2|0:4 -3:2',
    chords: [0, 3, 1, 4, 2, 5, 4, 0, 0, 4, 3, 4, 0, 0, 4, 0],
  },
  {
    title: 'God Rest You Merry, Gentlemen',
    origin: 'English, 17th century',
    stepsPerBar: 8, mode: 'minor', key: 64, low: -2, tempo: 144, mood: 4, upbeat: 2,
    tune:
      `${REST_LINE}|4:6 0:2|${REST_LINE}|4:6 4:2|5:2 3:2 4:2 5:2|6:2 7:2 4:2 3:2|2:2 0:2 1:2 2:2|3:4 2:2 3:2|` +
      '4:4 5:2 4:2|4:2 3:2 2:2 1:2|0:4 2:1 1:1 0:2|3:4 2:2 3:2|4:2 5:2 6:2 7:2|4:2 3:2 2:2 1:2|0:6 0:2',
    chords: [0, 0, 0, 6, 5, 3, V, V, 0, 0, 0, 6, 5, 3, V, V, 3, 3, 6, V, 0, 0, 6, 6, 2, 5, V, V, 0, 0, 6, 6, 2, 6, V, V, 0, 0],
  },
  {
    title: 'Shchedryk (Carol of the Bells)',
    origin: 'Mykola Leontovych, 1916',
    stepsPerBar: 6, mode: 'minor', key: 67, low: -3, tempo: 168, mood: 5,
    tune:
      `${repeat(BELL, 8)}|${repeat('4:2 3:1 4:1 2:2', 4)}|7:1 7:1 7:2 6:1 5:1|4:1 4:1 4:2 3:1 2:1|3:1 3:1 3:2 4:1 3:1|0:1 0:1 0:4|` +
      `${repeat('-3:1 -2#:1 -1#:1 0:1 1:1 2:1|3:1 4:1 3:2 2:2', 2)}|${repeat(BELL, 4)}`,
    chords: [8, 8, 8, 8, 0, 6, 5, 4, 0, 6, 5, 4, 5, 0, 3, 0, V, 3, V, 0, 0, 6, 5, 0],
  },
  {
    title: 'Ma\u2019oz Tzur',
    origin: 'Hanukkah hymn, traditional',
    stepsPerBar: 8, mode: 'major', key: 65, low: -3, tempo: 116, mood: 6,
    tune:
      `${MAOZ_LINE}|${MAOZ_LINE}|4:2 4:2 5:2 6:2|7:4 4:4|7:2 6:2 5:2 4:2|4:1 3:1 2:1 3:1 1:4|` +
      '2:3 3:1 4:4|1:3 2:1 3:4|2:2 1:2 0:2 3:2|2:2 1:2 0:4',
    chords: [0, 3, 4, 0, 0, 1, 4, 0, 0, 3, 4, 0, 0, 1, 4, 0, 0, 4, 0, 0, 5, 0, 0, 4, 0, 0, 4, 4, 0, 3, 4, 0],
  },
  {
    title: 'Auld Lang Syne',
    origin: 'Scottish, 18th century',
    stepsPerBar: 8, mode: 'major', key: 65, low: -4, tempo: 104, mood: 7, upbeat: 2,
    tune:
      '0:3 0:1 0:2 2:2|1:3 0:1 1:2 2:2|0:3 0:1 2:2 4:2|5:6 5:2|4:3 2:1 2:2 0:2|1:3 0:1 1:2 2:2|0:3 -2:1 -2:2 -3:2|0:6 5:2|' +
      '4:3 2:1 2:2 0:2|1:3 0:1 1:2 5:2|4:3 2:1 2:2 4:2|5:6 5:2|4:3 2:1 2:2 0:2|1:3 0:1 1:2 2:2|0:3 -2:1 -2:2 -3:2|0:6 -3:2',
    chords: [0, 0, 4, 4, 0, 0, 3, 3, 0, 0, 4, 4, 3, 4, 0, 0, 0, 0, 4, 4, 0, 0, 3, 3, 0, 0, 4, 4, 3, 4, 0, 0],
  },
];

/** Build a song from its page. Throws if the page does not add up. */
export function readPage(page: Page): Song {
  const bars = page.tune.split('|');
  const { stepsPerBar, mode, key, low, tempo, mood } = page;
  const song = emptySong({ bars: bars.length, stepsPerBar, mode, key, low, tempo, mood });
  bars.forEach((bar, index) => {
    let step = index * stepsPerBar;
    for (const token of bar.split(' ')) {
      const match = /^(?:r|(-?\d+)(#?)):(\d+)$/.exec(token);
      if (!match) throw new Error(`${page.title}: cannot read "${token}"`);
      const [, degree, sharp, length] = match;
      if (degree !== undefined) {
        const row = Number(degree) - low;
        if (row < 0 || row >= ROWS) throw new Error(`${page.title}: ${token} is off the houses`);
        setCell(song, step, row, sharp ? HAT : LIT);
      }
      step += Number(length);
    }
    if (step !== (index + 1) * stepsPerBar) throw new Error(`${page.title}: bar ${index + 1} is the wrong length`);
  });
  if (page.chords.length !== song.chords.length) throw new Error(`${page.title}: wrong number of chords`);
  song.chords.set(page.chords);
  return song;
}

/** Where the sleigh sets off: on the upbeat, if the tune has one. */
export function firstStep(page: Page): number {
  const bars = page.tune.split('|').length;
  return page.upbeat ? stepCount({ bars, stepsPerBar: page.stepsPerBar }) - page.upbeat : 0;
}

/**
 * Fill in a second singer under the tune, once for each open shop, on the
 * nearest note of its chord that leaves room below the tune.
 */
export function arrange(tune: Song): Song {
  const song = cloneSong(tune);
  for (let step = 0; step < stepCount(tune); step += stepsPerShop(tune)) {
    const chord = chordPitches(tune, tune.chords[shopAt(tune, step)] ?? 0).map((pitch) => mod(pitch, 12));
    const sung = [...Array(ROWS).keys()].filter((row) => getCell(tune, step, row) !== DARK);
    const lowest = sung[0];
    if (lowest === undefined) continue;
    for (let row = lowest - 2; row >= Math.max(0, lowest - 5); row--) {
      if (!chord.includes(mod(cellPitch(tune, row, LIT), 12))) continue;
      setCell(song, step, row, LIT);
      break;
    }
  }
  return song;
}
