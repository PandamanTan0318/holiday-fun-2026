export const WOOLS = [
  { name: 'Porridge', hex: '#efe3c8' },
  { name: 'Pillar box', hex: '#c8332a' },
  { name: 'Mustard', hex: '#e2a52b' },
  { name: 'Bottle green', hex: '#23614a' },
  { name: 'Duck egg', hex: '#8fc4bd' },
  { name: 'Damson', hex: '#6b3358' },
  { name: 'Marmalade', hex: '#e2702a' },
  { name: 'Soot', hex: '#2f2b33' },
  { name: 'Snow', hex: '#fbfaf5' },
  { name: 'Bramley', hex: '#93a83a' },
  { name: 'Navy', hex: '#27406f' },
  { name: 'Conker', hex: '#7c4526' },
] as const;

/** The jumper's own wool, and the two in its picture, by place in the list. */
export type Trio = readonly [base: number, first: number, second: number];

const channels = (hex: string): number[] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export const wool = (which: number): string => WOOLS[which]!.hex;
/** `by` from -1, black, to 1, white. */
export function shade(hex: string, by: number): string {
  const to = by > 0 ? 255 : 0;
  return `#${channels(hex).map((c) => Math.round(c + (to - c) * Math.abs(by)).toString(16).padStart(2, '0')).join('')}`;
}
/** Something that can be read on top. */
export function ink(hex: string): string {
  const [r, g, b] = channels(hex).map((c) => ((c / 255) ** 2.2));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b! > 0.19 ? '#2b1d1a' : '#ffffff';
}
