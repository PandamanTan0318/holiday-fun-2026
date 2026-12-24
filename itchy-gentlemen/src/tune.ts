/**
 * God Rest You Merry, Gentlemen, as it was sung in London. Notes are steps of the scale of E minor
 * and how many eighths they last, with a bar line between bars.
 */
const START = '0:2 4:2 4:2 3:2|2:2 1:2 0:2 -1:2|0:2 1:2 2:2 3:2';
const TUNE =
  `0:2|${START}|4:6 0:2|${START}|4:6 4:2|5:2 3:2 4:2 5:2|6:2 7:2 4:2 3:2|2:2 0:2 1:2 2:2|3:4 2:2 3:2|` +
  '4:4 5:2 4:2|4:2 3:2 2:2 1:2|0:4 2:1 1:1 0:2|3:4 2:2 3:2|4:2 5:2 6:2 7:2|4:2 3:2 2:2 1:2|0:8';
/** A chord every half bar, by its step of the scale. V has a sharp in it. */
const V = 9;
const CHORDS = [0, 0, 0, 6, 5, 3, V, V, 0, 0, 0, 6, 5, 3, V, V, 3, 3, 6, V, 0, 0, 6, 6, 2, 5, V, V, 0, 0, 6, 6, 2, 6, V, V, 0, 0];
const SCALE = [0, 2, 3, 5, 7, 8, 10];
const E4 = 64;
const pitch = (step: number): number => E4 + SCALE[((step % 7) + 7) % 7]! + 12 * Math.floor(step / 7);

/** What the four parts sing, as MIDI notes, and when, in eighths. */
export interface Note {
  readonly at: number;
  readonly long: number;
  readonly parts: readonly [tune: number, bass: number, tenor: number, alto: number];
}

function tones(chord: number): number[] {
  return chord === V ? [71, 63, 66] : [chord, chord + 2, chord + 4].map(pitch);
}
export const NOTES: readonly Note[] = (() => {
  const made: Note[] = [];
  let at = 0;
  for (const note of TUNE.split(/[| ]/)) {
    const [step, long] = note.split(':').map(Number) as [number, number];
    // The first note comes before the first bar.
    const names = tones(at < 2 ? 0 : CHORDS[Math.floor((at - 2) / 4)]!);
    const under = Array.from({ length: 30 }, (_, i) => pitch(step) - 3 - i).filter((one) => names.some((name) => (name - one) % 12 === 0));
    let bass = names[0]!;
    while (bass > 52) bass -= 12;
    made.push({ at, long, parts: [pitch(step), bass, under[1]!, under[0]!] });
    at += long;
  }
  return made;
})();
export const LONG = NOTES.at(-1)!.at + NOTES.at(-1)!.long;
/** Seconds to an eighth. */
export const BEAT = 0.21;
export const hertz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

/** The words, and the eighth each line starts on. */
export const WORDS: readonly (readonly [at: number, words: string])[] = [
  [0, 'God rest ye itchy gentlemen, let nothing ye dismay.'],
  [32, 'The moths have had your jumpers and they ate them all today.'],
  [64, 'But Nan has wool and needles and she’s knitting right away.'],
  [94, 'O tidings of comfort and wool, comfort and wool!'],
  [122, 'O tidings of comfort and wool!'],
];
export const wordsAt = (at: number): string => WORDS.reduce((said, [from, words]) => (from <= at ? words : said), '');
