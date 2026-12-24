/** The carol, as [note, beats]. Notes are semitones above the G it starts on. */
export type Note = readonly [number, number];

const LOOKED: readonly Note[] = [[0, 1], [0, 1], [0, 1], [2, 1], [0, 1], [0, 1], [-5, 2]];
const STEPHEN: readonly Note[] = [[-3, 1], [-5, 1], [-3, 1], [-1, 1], [0, 2], [0, 2]];
const BRIGHTLY: readonly Note[] = [[7, 1], [5, 1], [4, 1], [2, 1], [4, 1], [2, 1], [0, 2]];
const POOR: readonly Note[] = [[-5, 1], [-5, 1], [-3, 1], [-1, 1], [0, 1], [0, 1], [2, 2]];
const FUEL: readonly Note[] = [[7, 1], [5, 1], [4, 1], [2, 1], [0, 2], [5, 2], [0, 4]];

export const LINE: readonly Note[] = [...LOOKED, ...STEPHEN];
export const CAROL: readonly Note[] = [...LINE, ...LINE, ...BRIGHTLY, ...STEPHEN, ...POOR, ...FUEL];
export const hertz = (semitones: number): number => 392 * 2 ** (semitones / 12);
