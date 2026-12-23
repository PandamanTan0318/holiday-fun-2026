import { describe, expect, it } from 'vitest';
import {
  BRIGHT_FIFTH, cellPitch, chordPitches, DARK, emptySong, getCell, HAT, holdFrom, LIT, nextChord, ROWS, setCell, SHUT, shopAt,
  stepCount, voicesAt, type Song,
} from '../../holiday/src/song';

const street = (over: Partial<Song> = {}): Song =>
  emptySong({ bars: 2, stepsPerBar: 8, mode: 'major', key: 60, low: 0, tempo: 120, mood: 0, ...over });

describe('the street', () => {
  it('starts dark and shut', () => {
    const song = street();
    expect(song.cells.every((cell) => cell === DARK)).toBe(true);
    expect([...song.chords]).toEqual([SHUT, SHUT, SHUT, SHUT]);
  });

  it('is a loop, so steps past either end wrap round', () => {
    const song = street();
    setCell(song, 17, 3, LIT);
    expect(getCell(song, 1, 3)).toBe(LIT);
    expect(getCell(song, -15, 3)).toBe(LIT);
  });

  it('ignores rows above and below the houses', () => {
    const song = street();
    setCell(song, 0, ROWS, LIT);
    setCell(song, 1, -1, LIT);
    expect(song.cells.some((cell) => cell !== DARK)).toBe(false);
  });

  it('climbs the scale one row at a time, and party hats add a semitone', () => {
    const pitches = Array.from({ length: 8 }, (_, row) => cellPitch(street(), row, LIT));
    expect(pitches).toEqual([60, 62, 64, 65, 67, 69, 71, 72]);
    expect(cellPitch(street(), 3, HAT)).toBe(66);
    expect(cellPitch(street({ low: -1 }), 0, LIT)).toBe(59);
    expect(cellPitch(street({ mode: 'minor' }), 2, LIT)).toBe(63);
  });

  it('holds a note until the next singer, for a bar at most', () => {
    const song = street();
    setCell(song, 0, 1, LIT);
    setCell(song, 3, 5, LIT);
    expect(holdFrom(song, 0)).toBe(3);
    expect(holdFrom(song, 3)).toBe(8);
    expect(voicesAt(song, 3)).toEqual([{ row: 5, pitch: 69 }]);
  });
});

describe('the shops', () => {
  it('take half a bar of four beats, or a whole bar of three', () => {
    expect([0, 3, 4, 8, 16].map((step) => shopAt(street(), step))).toEqual([0, 0, 1, 2, 0]);
    expect([0, 5, 6].map((step) => shopAt(street({ stepsPerBar: 6 }), step))).toEqual([0, 0, 1]);
    expect(stepCount(street({ stepsPerBar: 6 }))).toBe(12);
  });

  it('hum the notes of their chord under a bass note', () => {
    const names = (song: Song, chord: number): number[] => chordPitches(song, chord).map((pitch) => pitch % 12);
    expect(names(street(), 0)).toEqual([0, 0, 4, 7]);
    expect(names(street(), 4)).toEqual([7, 7, 11, 2]);
    // The fifth of a minor key borrows its bright third from the major.
    expect(names(street({ mode: 'minor' }), 4)).toEqual([7, 7, 10, 2]);
    expect(names(street({ mode: 'minor' }), BRIGHT_FIFTH)).toEqual([7, 7, 11, 2]);
    expect(chordPitches(street(), SHUT)).toEqual([]);
  });

  it.each(['major', 'minor'] as const)('change hands in a circle in %s', (mode) => {
    const song = street({ mode });
    const seen = new Set<number>();
    let chord = 0;
    do {
      seen.add(chord);
      chord = nextChord(song, chord);
    } while (!seen.has(chord));
    expect(chord).toBe(0);
    expect(seen.has(SHUT)).toBe(true);
  });
});
