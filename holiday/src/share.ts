import { emptySong, HAT, MAX_BARS, MAX_TEMPO, MIN_BARS, MIN_TEMPO, SHUT, type Song } from './song';

const VERSION = 1;
const HEADER = 7;
const MOODS = 8;

/**
 * Pack a street into a short string for a link. A header, then two chords to a
 * byte, then four windows to a byte.
 */
export function encodeSong(song: Song): string {
  const chordBytes = Math.ceil(song.chords.length / 2);
  const bytes = new Uint8Array(HEADER + chordBytes + Math.ceil(song.cells.length / 4));
  bytes.set([
    VERSION,
    song.bars,
    (song.stepsPerBar === 8 ? 1 : 0) | (song.mode === 'minor' ? 2 : 0),
    song.key,
    song.low + 64,
    song.tempo,
    song.mood,
  ]);
  song.chords.forEach((chord, i) => {
    bytes[HEADER + (i >> 1)]! |= chord << ((i & 1) * 4);
  });
  song.cells.forEach((cell, i) => {
    bytes[HEADER + chordBytes + (i >> 2)]! |= cell << ((i & 3) * 2);
  });
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

/** Unpack a link. Anything that is not a whole, valid street gives null. */
export function decodeSong(text: string): Song | null {
  let bytes: Uint8Array;
  try {
    bytes = Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (char) => char.charCodeAt(0));
  } catch {
    return null;
  }
  if (bytes.length < HEADER) return null;
  const [version, bars, flags, key, low, tempo, mood] = bytes as unknown as [number, number, number, number, number, number, number];
  const valid =
    version === VERSION && bars >= MIN_BARS && bars <= MAX_BARS && flags <= 3 && key >= 48 && key <= 84 &&
    low >= 64 - 7 && low <= 64 + 7 && tempo >= MIN_TEMPO && tempo <= MAX_TEMPO && mood < MOODS;
  if (!valid) return null;

  const song = emptySong({
    bars, key, tempo, mood,
    stepsPerBar: flags & 1 ? 8 : 6,
    mode: flags & 2 ? 'minor' : 'major',
    low: low - 64,
  });
  const chordBytes = Math.ceil(song.chords.length / 2);
  if (bytes.length !== HEADER + chordBytes + Math.ceil(song.cells.length / 4)) return null;
  for (let i = 0; i < song.chords.length; i++) {
    song.chords[i] = ((bytes[HEADER + (i >> 1)] ?? 0) >> ((i & 1) * 4)) & 15;
  }
  for (let i = 0; i < song.cells.length; i++) {
    song.cells[i] = ((bytes[HEADER + chordBytes + (i >> 2)] ?? 0) >> ((i & 3) * 2)) & 3;
  }
  if (song.chords.some((chord) => chord > SHUT) || song.cells.some((cell) => cell > HAT)) return null;
  return song;
}
