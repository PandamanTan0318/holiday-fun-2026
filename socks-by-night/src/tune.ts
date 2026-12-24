/**
 * Winchester Old, from Este's psalter of 1592, which is what everybody sings these words to.
 * Notes of the scale of F, counted from F, and how many beats each is held for.
 */
export const TUNE: readonly (readonly [number, number])[] = [
  [0, 1], [2, 1.5], [2, 0.5], [1, 1], [0, 1], [3, 1], [3, 1], [2, 1], [1, 1],
  [2, 1], [4, 1], [4, 1], [3.5, 1], [4, 3],
  [2, 1], [5, 1.5], [4, 0.5], [3, 1], [2, 1], [1, 1], [0, 1], [-1, 1],
  [2, 1], [1, 1], [0, 1], [0, 1], [-1, 1], [0, 3],
];

const STEPS = [0, 2, 4, 5, 7, 9, 10] as const;
/** Semitones above F. Seven notes to a scale, E natural below the F it leads to, and B natural at a half. */
export function semitones(note: number): number {
  if (note === 3.5) return 6;
  if (note === -1) return -1;
  const octave = Math.floor(note / 7);
  return STEPS[note - octave * 7]! + octave * 12;
}
/** `octave` 0 is the F below middle C. */
export const hertz = (note: number, octave = 0): number => 174.614 * 2 ** (semitones(note) / 12 + octave);
export const BEAT = 0.52;
export const LONG = TUNE.reduce((sum, [, beats]) => sum + beats, 0) * BEAT;
