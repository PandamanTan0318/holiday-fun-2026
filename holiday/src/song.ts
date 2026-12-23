/** The street as data: a song is a row of houses, one per bar. No DOM here. */

/** Windows from the ground floor up, so also the number of notes in reach. */
export const ROWS = 12;

/** What a window holds: nobody, a singer, or a singer in a party hat. */
export const DARK = 0;
export const LIT = 1;
/** A party hat sings a semitone higher, which gives the notes between rows. */
export const HAT = 2;
export type Cell = typeof DARK | typeof LIT | typeof HAT;

export type Mode = 'major' | 'minor';
export type StepsPerBar = 6 | 8;

/** Chords 0 to 6 are the triads of the scale. */
export const BRIGHT_FIFTH = 7;
export const SHUT = 8;
/** The order that shops change hands in. */
export const CHORD_CYCLE: Record<Mode, readonly number[]> = {
  major: [0, 3, 4, 5, 1, 2, SHUT],
  minor: [0, 3, 4, BRIGHT_FIFTH, 5, 6, 2, SHUT],
};

export const MIN_BARS = 1;
export const MAX_BARS = 32;
export const MIN_TEMPO = 50;
export const MAX_TEMPO = 220;

export interface Song {
  readonly stepsPerBar: StepsPerBar;
  readonly bars: number;
  readonly mode: Mode;
  /** MIDI pitch of the first note of the scale. */
  readonly key: number;
  /** Scale degree of the bottom row. */
  readonly low: number;
  /** Quarter notes a minute. A step is an eighth note. */
  tempo: number;
  /** Index into the list of moods, which sets the sky and the landmark. */
  readonly mood: number;
  /** Column by column, `ROWS` cells each, from the bottom row up. */
  readonly cells: Uint8Array;
  /** One chord per shop: two shops in a bar of 8 steps, one in a bar of 6. */
  readonly chords: Uint8Array;
}

const SCALES: Record<Mode, readonly number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
};

export const mod = (value: number, size: number): number => ((value % size) + size) % size;

export const shopsPerBar = (song: Pick<Song, 'stepsPerBar'>): number => (song.stepsPerBar === 8 ? 2 : 1);

export const stepCount = (song: Pick<Song, 'bars' | 'stepsPerBar'>): number => song.bars * song.stepsPerBar;

export function emptySong(shape: Omit<Song, 'cells' | 'chords'>): Song {
  return {
    ...shape,
    cells: new Uint8Array(stepCount(shape) * ROWS),
    chords: new Uint8Array(shape.bars * shopsPerBar(shape)).fill(SHUT),
  };
}

export function cloneSong(song: Song): Song {
  return { ...song, cells: song.cells.slice(), chords: song.chords.slice() };
}

/** Steps wrap, because the street is a loop. */
export function cellIndex(song: Song, step: number, row: number): number {
  return mod(step, stepCount(song)) * ROWS + row;
}

export function getCell(song: Song, step: number, row: number): Cell {
  return (song.cells[cellIndex(song, step, row)] ?? DARK) as Cell;
}

export function setCell(song: Song, step: number, row: number, cell: Cell): void {
  if (row < 0 || row >= ROWS) return;
  song.cells[cellIndex(song, step, row)] = cell;
}

function degreePitch(song: Song, degree: number): number {
  const scale = SCALES[song.mode];
  return song.key + 12 * Math.floor(degree / 7) + (scale[mod(degree, 7)] ?? 0);
}

export function cellPitch(song: Song, row: number, cell: Cell): number {
  return degreePitch(song, song.low + row) + (cell === HAT ? 1 : 0);
}

const NOTE_NAMES = ['C', 'C sharp', 'D', 'E flat', 'E', 'F', 'F sharp', 'G', 'A flat', 'A', 'B flat', 'B'];
export const pitchName = (pitch: number): string => NOTE_NAMES[mod(pitch, 12)] ?? '';

export interface Voice {
  readonly row: number;
  readonly pitch: number;
}

export function voicesAt(song: Song, step: number): Voice[] {
  const voices: Voice[] = [];
  for (let row = 0; row < ROWS; row++) {
    const cell = getCell(song, step, row);
    if (cell !== DARK) voices.push({ row, pitch: cellPitch(song, row, cell) });
  }
  return voices;
}

/** Steps until somebody else sings, so a singer can hold the note until then. */
export function holdFrom(song: Song, step: number): number {
  for (let length = 1; length < song.stepsPerBar; length++) {
    if (voicesAt(song, step + length).length > 0) return length;
  }
  return song.stepsPerBar;
}

export const stepsPerShop = (song: Song): number => song.stepsPerBar / shopsPerBar(song);

export const shopAt = (song: Song, step: number): number =>
  Math.floor(mod(step, stepCount(song)) / stepsPerShop(song));

/** The pitches a shop hums, bass first. Empty when the shop is shut. */
export function chordPitches(song: Song, chord: number): number[] {
  if (chord >= SHUT) return [];
  const root = chord === BRIGHT_FIFTH ? 4 : chord;
  const pitches = [root, root + 2, root + 4].map((degree) => {
    // Fold every chord into the same octave below the singers.
    const pitch = degreePitch(song, degree);
    return 50 + mod(pitch - 50, 12);
  });
  if (chord === BRIGHT_FIFTH && pitches[1] !== undefined) pitches[1] += 1;
  const bass = 36 + mod(degreePitch(song, root) - 36, 12);
  return [bass, ...pitches];
}

export function nextChord(song: Song, chord: number): number {
  const cycle = CHORD_CYCLE[song.mode];
  return cycle[(cycle.indexOf(chord) + 1) % cycle.length] ?? 0;
}
