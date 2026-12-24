/** How sheep are counted in the hills. Every shepherd says that their own valley's is the right one. */
const TO_TWENTY = [
  'Yan', 'Tan', 'Tethera', 'Methera', 'Pip', 'Sethera', 'Lethera', 'Hovera', 'Dovera', 'Dik',
  'Yan-a-dik', 'Tan-a-dik', 'Tethera-dik', 'Methera-dik', 'Bumfit', 'Yan-a-bumfit', 'Tan-a-bumfit', 'Tethera-bumfit', 'Methera-bumfit', 'Jiggit',
];

/** Past twenty they put a stone in their pocket and start again. */
export const yan = (n: number): string => TO_TWENTY[(Math.max(1, Math.floor(n)) - 1) % 20]!;

const NUMERALS = [[10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']] as const;
export function roman(n: number): string {
  let left = Math.max(0, Math.floor(n));
  let written = '';
  for (const [worth, letters] of NUMERALS)
    while (left >= worth) {
      written += letters;
      left -= worth;
    }
  return written;
}
