/** Ding Dong Merrily on High, a dance from 1588: semitones from the D above middle C, and eighths. */
export const VERSE: readonly (readonly [note: number, long: number])[] = [
  [0, 2], [0, 2], [2, 1], [0, 1], [-1, 1], [-3, 1], [-5, 6], [-5, 2], [-3, 2], [0, 2], [0, 2], [-1, 2], [0, 4], [0, 4],
];
/** The long Gloria, one note for each thing hit in the belfry. */
export const GLORIA: readonly (readonly [note: number, long: number])[] = [
  [7, 3], [5, 1], [4, 1], [5, 1], [7, 1], [4, 1],
  [5, 3], [4, 1], [2, 1], [4, 1], [5, 1], [2, 1],
  [4, 3], [2, 1], [0, 1], [2, 1], [4, 1], [0, 1],
  [2, 3], [0, 1], [-1, 1], [0, 1], [2, 1], [-1, 1],
  [0, 3], [-1, 1], [-3, 1], [-1, 1], [0, 1], [-3, 1],
  [-1, 3], [-3, 1], [-5, 2], [-5, 2], [-3, 2], [0, 2], [0, 2], [-1, 2], [0, 4], [0, 4],
];
/** What the three bells ring their way through, a note at a time. */
export const ROUND: readonly number[] = [...VERSE, ...VERSE, ...GLORIA].map(([note]) => note);
