/** “Away in a Manger”, to the tune printed by James R. Murray in 1887. */
export interface Note {
  /** Beats from the start of the line. */
  readonly at: number;
  readonly long: number;
  readonly pitch: number;
}
export interface Line {
  readonly notes: readonly Note[];
  /** One low note for each bar after the first beat. */
  readonly bass: readonly number[];
  /** What it says at the end of the night. */
  readonly words: string;
}
const DOTTED = [1, 1.5, 0.5, 1, 1.5, 0.5, 1, 1, 1, 1, 2] as const;
const line = (pitches: readonly number[], longs: readonly number[], bass: readonly number[], words: string): Line => {
  let at = 0;
  return { bass, words, notes: pitches.map((pitch, i) => {
    const note = { at, long: longs[i]!, pitch };
    at += note.long;
    return note;
  }) };
};
const EVEN = [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2] as const;
export const LINES: readonly Line[] = [
  line([72, 72, 70, 69, 69, 67, 65, 65, 64, 62, 60], DOTTED, [41, 41, 46, 41], 'Away in a mangle, no crib for a bed,'),
  line([60, 60, 62, 60, 60, 67, 64, 62, 60, 65, 69], EVEN, [48, 48, 41, 41], 'The littlest Lowing lays down a small head.'),
  line([72, 72, 70, 69, 69, 67, 65, 65, 64, 62, 60], DOTTED, [41, 41, 46, 41], 'The star on the patchwork looks down all the way,'),
  line([60, 70, 69, 67, 69, 67, 65, 67, 62, 64, 65], [1, 1.5, 0.5, 1, 1.5, 0.5, 1, 1, 1, 1, 2], [48, 41, 48, 41], 'The littlest Lowing, asleep till midday.'),
];
/** Beats in a line. Three to a turn of the handle. */
export const BEATS = 12;
