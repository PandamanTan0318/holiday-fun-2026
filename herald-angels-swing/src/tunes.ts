/**
 * The carols, all of them old enough to be nobody's. A bar is `pitch length pitch length …`, `-` is a rest,
 * and lengths are in beats. Chords share their bar out evenly.
 */
export interface Bar {
  readonly notes: readonly { readonly at: number; readonly pitch: number; readonly long: number }[];
  readonly chords: readonly { readonly at: number; readonly chord: Chord }[];
}
export interface Chord {
  readonly root: number;
  readonly tones: readonly number[];
}
export interface Tune {
  readonly meter: number;
  readonly bars: readonly Bar[];
}

const STEPS: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
export function pitch(name: string): number {
  const found = /^([a-g])([#b]?)(\d)$/.exec(name);
  if (!found) throw new Error(`No such note: ${name}`);
  return STEPS[found[1]!]! + (found[2] === '#' ? 1 : found[2] === 'b' ? -1 : 0) + 12 * (Number(found[3]) + 1);
}
/** What each kind of chord is made of. Plain ones get a sixth or a seventh, because this is a dance band. */
const KINDS: Record<string, readonly number[]> = { '': [0, 4, 7, 9], m: [0, 3, 7, 10], '7': [0, 4, 7, 10], m6: [0, 3, 7, 9], dim: [0, 3, 6, 9] };
export function chord(name: string): Chord {
  const found = /^([A-G][#b]?)(.*)$/.exec(name);
  const tones = found && KINDS[found[2]!];
  if (!found || !tones) throw new Error(`No such chord: ${name}`);
  return { root: pitch(`${found[1]!.toLowerCase()}2`), tones };
}

/** `unit` is how much of a beat a length of 1 is: a third, for a jig. */
function tune(meter: number, melody: string, chords: string, unit = 1): Tune {
  const under = chords.split('|');
  const bars = melody.split('|').map((text, i) => {
    const words = text.trim().split(/\s+/);
    let at = 0;
    const notes: { at: number; pitch: number; long: number }[] = [];
    for (let w = 0; w < words.length; w += 2) {
      const long = Number(words[w + 1]) * unit;
      if (words[w] !== '-') notes.push({ at, pitch: pitch(words[w]!), long });
      at += long;
    }
    if (Math.abs(at - meter) > 1e-6) throw new Error(`Bar ${i + 1} is ${at} beats long: ${text}`);
    const names = under[i]?.trim().split(/\s+/) ?? [];
    return { notes, chords: names.map((name, n) => ({ at: (n * meter) / names.length, chord: chord(name) })) };
  });
  if (under.length !== bars.length) throw new Error(`${bars.length} bars and ${under.length} of chords`);
  return { meter, bars };
}

const JOYFUL = 'c5 1 c5 1 c5 1 f4 1 | bb4 1 a4 1 a4 1 g4 1 | c5 1 c5 1 c5 1 f4 1 | bb4 1 a4 1 a4 1 g4 1 | d5 1 d5 1 d5 1 c5 1 | bb4 1 a4 1 bb4 2 | g4 1 a4 .5 bb4 .5 c5 1.5 f4 .5 | f4 1 g4 1 a4 2 | d5 1.5 d5 .5 d5 1 c5 1 | bb4 1 a4 1 bb4 2 | g4 1 a4 .5 bb4 .5 c5 1.5 f4 .5 | f4 1 g4 1 f4 2';
const JOYFUL_UNDER = 'F | Bb C7 | F | Bb C7 | Bb F | D7 Gm | C7 F | C7 F | Bb F | D7 Gm | C7 F | C7 F';
/** Felix Mendelssohn, 1840. */
export const HARK = tune(
  4,
  `c4 1 f4 1 f4 1.5 e4 .5 | f4 1 a4 1 a4 1 g4 1 | c5 1 c5 1 c5 1.5 bb4 .5 | a4 1 g4 1 a4 2 | c4 1 f4 1 f4 1.5 e4 .5 | f4 1 a4 1 a4 1 g4 1 | c5 1 g4 1 g4 1.5 e4 .5 | e4 1 d4 1 c4 2 | ${JOYFUL} | ${JOYFUL}`,
  `F C7 | F C7 | F Bb | C7 F | F C7 | F Dm | C G7 | G7 C7 | ${JOYFUL_UNDER} | ${JOYFUL_UNDER}`,
);
/** Welsh, and older than anybody can remember. */
export const DECK = tune(
  4,
  'c5 1.5 bb4 .5 a4 1 g4 1 | f4 1 g4 1 a4 1 f4 1 | g4 .5 a4 .5 bb4 .5 g4 .5 a4 1.5 g4 .5 | f4 1 e4 1 f4 2 | c5 1.5 bb4 .5 a4 1 g4 1 | f4 1 g4 1 a4 1 f4 1 | g4 .5 a4 .5 bb4 .5 g4 .5 a4 1.5 g4 .5 | f4 1 e4 1 f4 2 | g4 1.5 a4 .5 bb4 1 g4 1 | a4 1.5 bb4 .5 c5 1 g4 1 | a4 .5 b4 .5 c5 1 d5 .5 e5 .5 f5 1 | e5 1 d5 1 c5 2 | c5 1.5 bb4 .5 a4 1 g4 1 | f4 1 g4 1 a4 1 f4 1 | d5 .5 d5 .5 d5 .5 d5 .5 c5 1.5 bb4 .5 | a4 1 g4 1 f4 2',
  'F | F Dm | Gm F | C7 F | F | F Dm | Gm F | C7 F | C7 | F C7 | F Dm | G7 C7 | F | F Dm | Bb F | C7 F',
);
/** James Pierpont, 1857. The verse, and then the bit everybody knows. */
export const JINGLE = tune(
  4,
  'd4 1 b4 1 a4 1 g4 1 | d4 3 d4 .5 d4 .5 | d4 1 b4 1 a4 1 g4 1 | e4 3 e4 1 | e4 1 c5 1 b4 1 a4 1 | f#4 4 | d5 1 d5 1 c5 1 a4 1 | b4 4 | d4 1 b4 1 a4 1 g4 1 | d4 4 | d4 1 b4 1 a4 1 g4 1 | e4 3 e4 1 | e4 1 c5 1 b4 1 a4 1 | d5 1 d5 1 d5 1 d5 1 | e5 1 d5 1 c5 1 a4 1 | g4 2 d5 2 | b4 1 b4 1 b4 2 | b4 1 b4 1 b4 2 | b4 1 d5 1 g4 1.5 a4 .5 | b4 4 | c5 1 c5 1 c5 1.5 c5 .5 | c5 1 b4 1 b4 1 b4 .5 b4 .5 | b4 1 a4 1 a4 1 b4 1 | a4 2 d5 2 | b4 1 b4 1 b4 2 | b4 1 b4 1 b4 2 | b4 1 d5 1 g4 1.5 a4 .5 | b4 4 | c5 1 c5 1 c5 1.5 c5 .5 | c5 1 b4 1 b4 1 b4 .5 b4 .5 | d5 1 d5 1 c5 1 a4 1 | g4 4',
  'G | G | G | C | Am | D7 | D7 | G | G | G7 | G | C | Am | D7 | D7 | G D7 | G | G | G Em | G7 | C | G | A7 | D7 | G | G | G Em | G7 | C | G | D7 | G',
);
/** John Henry Hopkins, 1857. */
export const KINGS = tune(
  3,
  'b4 2 a4 1 | g4 2 e4 1 | f#4 1 g4 1 f#4 1 | e4 3 | b4 2 a4 1 | g4 2 e4 1 | f#4 1 g4 1 f#4 1 | e4 3 | g4 2 g4 1 | a4 2 a4 1 | b4 2 b4 1 | d5 1 c5 1 b4 1 | a4 1 b4 1 a4 1 | g4 2 f#4 1 | e4 3 | f#4 3 | g4 2 g4 1 | g4 2 d4 1 | g4 2 e4 1 | g4 3 | g4 2 g4 1 | g4 2 d4 1 | g4 2 e4 1 | g4 3 | g4 2 g4 1 | a4 2 b4 1 | c5 2 b4 1 | a4 2 b4 1 | g4 2 g4 1 | g4 2 d4 1 | g4 2 e4 1 | g4 3',
  'Em | Em | B7 | Em | Em | Em | B7 | Em | G | D7 | G | G | Am | B7 | Em | D7 | G | G | C | G | G | G | C | G | G | D7 | Am | D7 | G | G | C | G',
);
const ADORE = 'd5 2 c5 1 b4 1 | c5 2 b4 2 | a4 1 b4 1 g4 1 a4 1 | f#4 1.5 e4 .5 d4 1 g4 1 | g4 1 f#4 1 g4 1 a4 1 | g4 2 d4 1 b4 1 | b4 1 a4 1 b4 1 c5 1 | b4 2 a4 1 b4 1 | c5 1 b4 1 a4 1 g4 1 | f#4 2 g4 1 c5 1 | b4 2 a4 1.5 g4 .5 | g4 3 - 1';
const ADORE_UNDER = 'G | Am G | D7 G | D7 | G D7 | G | G D7 | G D7 | Am G | D7 C | G D7 | G';
/** John Francis Wade, 1751. */
export const FAITHFUL = tune(
  4,
  `g4 2 d4 1 g4 1 | a4 2 d4 2 | b4 1 a4 1 b4 1 c5 1 | b4 2 a4 1 g4 1 | g4 2 f#4 1 e4 1 | f#4 1 g4 1 a4 1 b4 1 | f#4 2 e4 1.5 d4 .5 | d4 4 | ${ADORE} | ${ADORE}`,
  `G | D7 | G D7 | G D7 | Em A7 | D G | D A7 | D7 | ${ADORE_UNDER} | ${ADORE_UNDER}`,
);
/** English, and a jig: two beats to a bar, three to a beat. */
export const SHIPS = tune(
  2,
  'd4 2 d4 1 e4 2 f#4 1 | a4 2 f#4 1 e4 2 g4 1 | f#4 2 d4 1 d4 2 f#4 1 | e4 2 c#4 1 a3 2 a3 1 | d4 2 d4 1 e4 2 f#4 1 | a4 2 f#4 1 e4 2 g4 1 | f#4 2 d4 1 d4 1 e4 1 f#4 1 | e4 3 d4 2 a3 1',
  'D A7 | D A7 | D Bm | A7 | D A7 | D A7 | D G | A7 D',
  1 / 3,
);
/** Franz Xaver Gruber, 1818. */
export const SILENT = tune(
  3,
  'g4 1.5 a4 .5 g4 1 | e4 3 | g4 1.5 a4 .5 g4 1 | e4 3 | d5 2 d5 1 | b4 3 | c5 2 c5 1 | g4 3 | a4 2 a4 1 | c5 1.5 b4 .5 a4 1 | g4 1.5 a4 .5 g4 1 | e4 3 | a4 2 a4 1 | c5 1.5 b4 .5 a4 1 | g4 1.5 a4 .5 g4 1 | e4 3 | d5 2 d5 1 | f5 1.5 d5 .5 b4 1 | c5 3 | e5 3 | c5 1.5 g4 .5 e4 1 | g4 1.5 f4 .5 d4 1 | c4 3',
  'C | C | C | C | G7 | G7 | C | C | F | F | C | C | F | F | C | C7 | G7 | G7 | C | Am | C | G7 | C',
);
/** Probably Lowell Mason, 1839, who said it was Handel. */
export const JOY = tune(
  4,
  'c5 2 b4 1.5 a4 .5 | g4 3 f4 1 | e4 2 d4 2 | c4 3 g4 1 | a4 3 a4 1 | b4 3 b4 1 | c5 3 c5 1 | c5 1 b4 1 a4 1 g4 1 | g4 1.5 f4 .5 e4 1 c5 1 | c5 1 b4 1 a4 1 g4 1 | g4 1.5 f4 .5 e4 1 e4 1 | e4 1 e4 1 e4 1 e4 .5 f4 .5 | g4 3 f4 .5 e4 .5 | d4 1 d4 1 d4 1 d4 .5 e4 .5 | f4 3 e4 .5 d4 .5 | c4 1 c5 2 a4 1 | g4 1.5 f4 .5 e4 1 f4 1 | e4 2 d4 2 | c4 4',
  'C G7 | C | C G7 | C | F | G7 | C | F C | C | F C | C | C | C | G7 | G7 | C F | C | C G7 | C',
);
