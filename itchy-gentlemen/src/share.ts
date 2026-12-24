import { cousin, looksOf, type Gent } from './gents';
import { chart, type Stitch } from './knit';
import { WOOLS, type Trio } from './wools';

/** A pattern somebody made up. */
export interface Draft {
  readonly side: number;
  readonly stitches: readonly Stitch[];
  readonly wools: Trio;
  readonly name: string;
}
export const SIDES = [8, 10, 12] as const;
export const LONGEST = 24;
export const blank = (side: number, name = '', wools: Trio = [10, 0, 1]): Draft => ({ side, stitches: Array<Stitch>(side * side).fill(0), wools, name });
export const tidy = (name: string): string => [...name.replace(/\s+/g, ' ').trim()].slice(0, LONGEST).join('');

/** Two stitches to a letter. */
const LETTERS = 'abcdefghi';
export function write({ side, stitches, wools, name }: Draft): string {
  let text = '';
  for (let i = 0; i < stitches.length; i += 2) text += LETTERS[stitches[i]! * 3 + stitches[i + 1]!];
  const called = encodeURIComponent(tidy(name)).replaceAll('.', '%2E');
  // Nothing ends in a full stop, which gets left off links in messages.
  return `1.${side}.${wools.map((one) => one.toString(36)).join('')}.${text}${called && `.${called}`}`;
}
export function read(text: string): Draft | null {
  const parts = /^1\.(8|10|12)\.([0-9a-z]{3})\.([a-i]+)(?:\.([^.]*))?$/.exec(text);
  if (!parts) return null;
  const side = Number(parts[1]);
  const wools = [...parts[2]!].map((one) => parseInt(one, 36));
  const stitches = [...parts[3]!].flatMap((one): Stitch[] => [Math.floor(LETTERS.indexOf(one) / 3) as Stitch, (LETTERS.indexOf(one) % 3) as Stitch]);
  if (stitches.length !== side * side || wools.some((one) => one >= WOOLS.length) || new Set(wools).size < 3) return null;
  try {
    return { side, stitches, wools: wools as unknown as Trio, name: tidy(decodeURIComponent(parts[4] ?? '')) };
  } catch {
    return null;
  }
}

/** Whoever has that name. The same name is always the same person. */
export function wearer({ side, stitches, wools, name }: Draft): Gent {
  let seed = 7;
  for (const letter of name.toLowerCase()) seed = (Math.imul(seed, 31) + letter.codePointAt(0)!) >>> 0;
  // Somebody who only used one wool gets a pattern in one wool, whichever it was.
  const used = new Set(stitches);
  const single = !used.has(1) ? wools[2] : !used.has(2) ? wools[1] : null;
  if (single !== null) {
    stitches = stitches.map((stitch) => (stitch === 0 ? 0 : 1));
    wools = [wools[0], single, single];
  }
  return {
    ...cousin(1), id: 'letter', name: name || 'Somebody cold', picture: 'just what was wanted', pattern: chart(side, stitches), wools, looks: looksOf(seed),
    asks: 'Somebody has made up a pattern specially. They wouldn’t say what it is.', thanks: 'For me? Oh, I’ll itch all the way home.',
  };
}
