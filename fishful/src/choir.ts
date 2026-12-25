/** Adeste Fideles, for however many have turned up. The tune and the words have been out of copyright for a good while. */
import type { Part } from './fish';

interface Beat {
  readonly note: number;
  readonly beats: number;
  /** The chord under it, as its letter, with `m` for minor. */
  readonly chord: string;
}
/** A line of the words, and what it's sung to: note, beats, chord. */
const line = (words: string, sung: string): { words: string; notes: Beat[] } => ({
  words,
  notes: sung.split(' ').map((each) => {
    const [note, beats, chord] = each.split('/');
    return { note: Number(note), beats: Number(beats), chord: chord! };
  }),
});
export const VERSE = [
  line('O come, all ye faithful,', '67/1/G 67/2/G 62/1/G 67/1/G 69/2/D 62/2/D'),
  line('Joyful and triumphant,', '71/1/G 69/1/D 71/1/G 72/1/C 71/2/G 69/1/D'),
  line('O come ye, O come ye to Bethlehem.', '67/1/G 67/2/Em 66/1/D 64/1/A 66/1/D 67/1/Em 69/1/D 71/1/G 66/2/D 64/1.5/A 62/.5/D 62/3/D'),
  line('Come and behold him,', '74/2/G 72/1/Am 71/1/G 72/2/Am 71/2/G'),
  line('Born the king of angels:', '69/1/D 71/1/G 67/1/Em 69/1/D 66/1.5/D 64/.5/A 62/1/D'),
] as const;
export const REFRAIN = [
  line('O come, let us adore him,', '67/1/G 67/1/G 66/1/D 67/1/G 69/1/D 67/2/G 62/1/G'),
  line('O come, let us adore him,', '71/1/G 71/1/G 69/1/D 71/1/G 72/1/C 71/2/G 69/1/D'),
  line('O come, let us adore him,', '71/1/G 72/1/Am 71/1/G 69/1/D 67/1/Em 66/2/D 67/1/G'),
  line('Christ the Lord.', '72/1/C 71/2/G 69/1.5/D 67/.5/G 67/4/G'),
] as const;

const CHORDS: Readonly<Record<string, readonly number[]>> = { G: [7, 11, 2], D: [2, 6, 9], A: [9, 1, 4], C: [0, 4, 7], Em: [4, 7, 11], Am: [9, 0, 4] };
/** The highest note of the chord that's below `under`. */
function below(chord: string, under: number): number {
  const notes = CHORDS[chord]!;
  let note = under - 1;
  while (!notes.includes(((note % 12) + 12) % 12)) note--;
  return note;
}
export function harmony({ note, chord }: Beat): Record<Part, number> {
  const alto = below(chord, note - 1);
  const tenor = below(chord, alto - 1);
  let bass = 40;
  while (bass % 12 !== CHORDS[chord]![0]) bass++;
  return { soprano: note, alto, tenor, bass: Math.min(bass, tenor) === bass ? bass : bass - 12 };
}
export interface Sung {
  /** In beats from the start. */
  readonly at: number;
  readonly long: number;
  readonly voices: Record<Part, number>;
}
export function arrange(lines: readonly { words: string; notes: readonly Beat[] }[]): { notes: Sung[]; words: { at: number; words: string }[]; long: number } {
  let at = 0;
  const notes: Sung[] = [];
  const words = lines.map((each) => {
    const start = at;
    for (const beat of each.notes) {
      notes.push({ at, long: beat.beats, voices: harmony(beat) });
      at += beat.beats;
    }
    return { at: start, words: each.words };
  });
  return { notes, words, long: at };
}
/** Seconds to a beat. */
export const BEAT = 0.56;
