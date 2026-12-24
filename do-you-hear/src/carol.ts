/**
 * Silent Night (Franz Xaver Gruber, 1818), in B flat, in four parts.
 * A note is semitones above B flat, and how many eighths it lasts.
 */
export type Part = 'treble' | 'alto' | 'tenor' | 'bass';
export interface Sung {
  readonly at: number;
  readonly long: number;
  readonly pitch: number;
}
export const BAR = 6;
export const BARS = 24;
/** Seconds to an eighth. */
export const EIGHTH = 0.3;
const B_FLAT = 58;

const LINES: Record<Part, string> = {
  treble:
    '7:3 9:1 7:2|4:6|7:3 9:1 7:2|4:6|14:4 14:2|11:6|12:4 12:2|7:6|9:4 9:2|12:3 11:1 9:2|7:3 9:1 7:2|4:6|' +
    '9:4 9:2|12:3 11:1 9:2|7:3 9:1 7:2|4:6|14:4 14:2|17:3 14:1 11:2|12:6|16:6|12:2 7:2 4:2|7:3 5:1 2:2|0:6|r:6',
  alto:
    '4:3 5:1 4:2|0:6|4:3 5:1 4:2|0:6|5:4 5:2|5:6|4:4 4:2|4:6|5:4 5:2|9:3 7:1 5:2|4:3 5:1 4:2|0:6|' +
    '5:4 5:2|9:3 7:1 5:2|4:3 5:1 4:2|0:6|5:4 5:2|11:3 11:1 5:2|4:6|7:6|4:4 0:2|5:3 2:1 -1:2|-5:6|r:6',
  tenor:
    '-5:6|-5:6|-5:6|-5:6|-1:6|2:6|0:6|0:6|0:6|0:6|0:6|-5:6|0:6|0:6|0:6|-5:6|-1:6|2:6|0:6|0:6|-5:6|-1:3 -1:1 -7:2|-8:6|r:6',
  bass:
    '-12:6|-12:6|-12:6|-12:6|-5:6|-5:6|-12:6|-12:6|-7:6|-7:6|-12:6|-12:6|-7:6|-7:6|-12:6|-12:6|-5:6|-5:6|-12:6|-12:6|-5:6|-5:6|-12:6|r:6',
};
function sung(line: string): Sung[] {
  let at = 0;
  return line.split(/[ |]/).flatMap((token) => {
    const [pitch, long] = token.split(':') as [string, string];
    const note = { at, long: Number(long), pitch: Number(pitch) };
    at += note.long;
    return pitch === 'r' ? [] : [note];
  });
}
export const PARTS: Record<Part, readonly Sung[]> = { treble: sung(LINES.treble), alto: sung(LINES.alto), tenor: sung(LINES.tenor), bass: sung(LINES.bass) };

/** What is sung, and the bar it starts in. */
export const WORDS: readonly (readonly [number, string])[] = [
  [0, 'Silent night, holy night,'],
  [4, 'All is calm, all is bright,'],
  [8, 'Round yon virgin mother and child,'],
  [12, 'Holy infant so tender and mild,'],
  [16, 'Sleep in heavenly peace,'],
  [20, 'Sleep in heavenly peace.'],
];
export const hertz = (pitch: number): number => 440 * 2 ** ((B_FLAT + pitch - 69) / 12);
