/** What’s printed on the cloths, as a screen printer would have it: flat inks, with the dark one a shade out of line. */
export type Pen = CanvasRenderingContext2D;

export const INKS = {
  red: '#d43d2a', mustard: '#eda81f', teal: '#1f7f86', olive: '#8a9430', pink: '#f2a3ad', navy: '#26345a', sky: '#a9d3d6',
  white: '#fffaf0', brown: '#8a5230', dark: '#3a2419', soot: '#2b2524',
} as const;
type Ink = keyof typeof INKS;
/** An ink and a shape, with a width if it’s a line. */
type Shape = readonly [ink: Ink, path: string, line?: number];

const disc = (x: number, y: number, r: number, tall = r): string => `M${x - r} ${y}a${r} ${tall} 0 1 0 ${2 * r} 0a${r} ${tall} 0 1 0 ${-2 * r} 0z`;
const star = (r: number, inner: number, points: number): string =>
  `M${Array.from({ length: points * 2 }, (_, i) => {
    const far = i % 2 ? inner : r;
    const angle = (i / points) * Math.PI - Math.PI / 2;
    return `${(Math.cos(angle) * far).toFixed(1)} ${(Math.sin(angle) * far).toFixed(1)}`;
  }).join('L')}z`;

const face = (skin: Ink): Shape[] => [[skin, disc(0, 4, 25, 28)], ['dark', `${disc(-9, 0, 2.6)}${disc(9, 0, 2.6)}`]];
const antlers = 'M-10 -14Q-22 -22 -20 -40M-17 -26Q-30 -26 -33 -36M10 -14Q22 -22 20 -40M17 -26Q30 -26 33 -36';
const deer = (nose: Ink, size: number): Shape[] => [
  ['mustard', antlers, 5], ['brown', 'M-12 -10Q-32 -16 -36 -4Q-24 4 -13 0zM12 -10Q32 -16 36 -4Q24 4 13 0z'],
  ['brown', 'M-17 -10Q0 -24 17 -10Q18 10 12 28Q8 42 0 42Q-8 42 -12 28Q-18 10 -17 -10z'],
  ['white', `${disc(-8, 0, 5.4)}${disc(8, 0, 5.4)}`], ['dark', `${disc(-7, 1, 2.6)}${disc(7, 1, 2.6)}`], [nose, disc(0, 30, size, size * 0.86)],
];

export const MOTIFS: Readonly<Record<string, { readonly name: string; readonly many: string; readonly shapes: readonly Shape[] }>> = {
  r: { name: 'robin', many: 'robins', shapes: [
    ['brown', 'M-34 14Q-30 -34 6 -34Q34 -32 32 2Q30 30 0 32Q-14 32 -20 24L-42 34z'], ['red', 'M4 -26Q34 -28 31 4Q28 28 6 30Q-10 14 4 -26z'],
    ['mustard', 'M30 -18L44 -12L30 -7z'], ['dark', `${disc(17, -17, 3.2)}M-2 32h4v12h-4zM10 31h4v13h-4z`], ['dark', 'M-22 6Q-10 18 4 6', 3.4],
  ] },
  g: { name: 'gravy stain', many: 'gravy stains', shapes: [
    ['brown', 'M-30 -6Q-44 -14 -36 -24Q-26 -30 -18 -20Q-12 -26 -8 -40Q0 -48 6 -38Q8 -24 18 -24Q32 -36 38 -26Q42 -16 28 -8Q26 2 40 8Q48 18 38 22Q26 22 20 20Q14 26 16 38Q12 48 4 40Q2 26 -8 24Q-20 36 -30 32Q-38 24 -28 14Q-22 6 -30 -6z'],
    ['brown', `${disc(-40, 4, 4)}${disc(34, 38, 5)}${disc(20, -42, 3.4)}${disc(-26, -40, 3)}`], ['mustard', 'M-14 -8Q-6 -16 4 -14M-16 0L-16 1', 4],
  ] },
  s: { name: 'ship', many: 'ships', shapes: [
    ['white', 'M-6 -38V10H-34Q-28 -22 -6 -38zM2 -30Q30 -16 32 10H2z'], ['red', 'M-40 16H40Q34 38 18 38H-20Q-36 36 -40 16z'],
    ['dark', 'M-2 -42V16', 4], ['mustard', 'M0 -44L20 -39L0 -33z'], ['navy', 'M-42 44Q-32 36 -21 44T0 44T21 44T42 44', 4],
  ] },
  '*': { name: 'star', many: 'stars', shapes: [['mustard', star(40, 15, 8)], ['white', star(19, 8, 8)]] },
  u: { name: 'sun', many: 'suns', shapes: [
    ['mustard', star(44, 29, 12)], ['red', disc(0, 0, 25)], ['white', `${disc(-9, -4, 4)}${disc(9, -4, 4)}`], ['white', 'M-12 7Q0 19 12 7', 4],
  ] },
  m: { name: 'moon', many: 'moons', shapes: [
    ['white', 'M8 -42A42 42 0 1 0 34 26A34 34 0 1 1 8 -42z'], ['navy', disc(-18, -4, 3.4)], ['navy', 'M-14 16Q-6 22 0 17', 3.4],
  ] },
  o: { name: 'Aunt Olive', many: 'Aunt Olives', shapes: [
    ['mustard', disc(0, -34, 11)], ['mustard', disc(0, -4, 31, 29)], ...face('pink'), ['mustard', 'M-26 0Q-22 -26 0 -24Q22 -26 26 0Q14 -14 0 -14Q-14 -14 -26 0z'],
    ['olive', 'M-34 46Q-28 28 0 30Q28 28 34 46z'], ['dark', `${disc(-10, 0, 8)}${disc(10, 0, 8)}M-2 0H2M-18 -2L-25 -5M18 -2L25 -5`, 2.8], ['red', 'M-7 17Q0 23 7 17Q0 14 -7 17z'],
  ] },
  i: { name: 'Uncle Ivor', many: 'Uncle Ivors', shapes: [
    ...face('pink'), ['navy', 'M-34 46Q-28 28 0 30Q28 28 34 46z'], ['red', 'M-12 32L0 37L12 32V44L0 39L-12 44z'],
    ['dark', 'M-33 -15H33V-9H-33zM-23 -15Q-23 -42 0 -42Q23 -42 23 -15z'], ['brown', 'M0 11Q-9 6 -20 15Q-10 21 0 16Q10 21 20 15Q9 6 0 11z'],
  ] },
  a: { name: 'Mother', many: 'Mothers', shapes: [
    ['white', disc(0, 0, 31, 30)], ...face('pink'), ['red', 'M-34 46Q-28 28 0 30Q28 28 34 46z'], ['teal', 'M-36 -14Q0 -28 36 -14L22 -20Q18 -40 -4 -38Q-20 -36 -22 -20z'],
    ['mustard', 'M12 -28Q22 -48 32 -42Q30 -30 14 -24z'], ['dark', 'M-16 -8L-4 -4M16 -8L4 -4M-7 20Q0 14 7 20', 3.2], ['white', `${disc(-12, 33, 3.6)}${disc(-4, 35, 3.6)}${disc(4, 35, 3.6)}${disc(12, 33, 3.6)}`],
  ] },
  h: { name: 'sprig of holly', many: 'sprigs of holly', shapes: [
    ['olive', 'M-2 6Q-10 2 -12 -8Q-20 -4 -26 -12Q-32 -8 -42 -14Q-40 -2 -46 6Q-36 6 -32 16Q-24 10 -18 18Q-12 8 -2 6z'],
    ['olive', 'M2 6Q10 2 12 -8Q20 -4 26 -12Q32 -8 42 -14Q40 -2 46 6Q36 6 32 16Q24 10 18 18Q12 8 2 6z'], ['dark', 'M-4 5L-38 -5M4 5L38 -5', 2.6], ['red', `${disc(0, 24, 9)}${disc(-10, 9, 9)}${disc(10, 9, 9)}`],
  ] },
  p: { name: 'pudding', many: 'puddings', shapes: [
    ['brown', disc(0, 6, 34, 33)], ['white', 'M-33 0Q-32 -30 0 -30Q32 -30 33 0Q28 14 21 4Q15 -2 11 10Q5 20 -1 7Q-7 -2 -13 9Q-20 18 -24 5Q-29 0 -33 0z'], ['red', `${disc(-5, -35, 5.6)}${disc(6, -35, 5.6)}`],
    ['olive', 'M-9 -34Q-24 -48 -32 -36Q-22 -28 -9 -34zM9 -34Q24 -48 32 -36Q22 -28 9 -34z'], ['dark', `${disc(-16, 24, 3)}${disc(4, 28, 3)}${disc(19, 20, 3)}`],
  ] },
  b: { name: 'jug of brandy butter', many: 'jugs of brandy butter', shapes: [
    ['teal', 'M22 -14Q46 -16 42 8Q38 24 20 24', 6], ['teal', 'M-24 -22H26L22 34Q0 42 -20 34z'], ['teal', 'M-24 -22L-40 -30L-22 -6z'], ['mustard', 'M-26 -24Q-14 -44 0 -32Q18 -42 28 -24Q0 -14 -26 -24z'], ['white', `${disc(-8, 8, 6)}${disc(10, 8, 6)}${disc(1, 23, 6)}`],
  ] },
  e: { name: 'mouse', many: 'mice', shapes: [
    ['pink', 'M-26 26Q-48 32 -42 8Q-38 -8 -46 -16', 4], ['navy', 'M-32 28Q-32 -8 2 -8Q26 -8 42 22Q38 30 26 30H-28z'], ['navy', disc(4, -14, 14)], ['pink', disc(4, -14, 8)], ['white', disc(22, 8, 3.6)], ['red', disc(42, 22, 4)], ['dark', 'M34 22L46 14M34 25L47 28', 2],
  ] },
  k: { name: 'piece of cheese', many: 'pieces of cheese', shapes: [
    ['mustard', 'M-42 4L30 -30Q44 -20 42 4V30H-42z'], ['white', 'M-42 4L30 -30Q44 -20 42 4z'], ['brown', `${disc(-20, 18, 7)}${disc(6, 14, 5)}${disc(26, 20, 7)}`],
  ] },
  c: { name: 'cat', many: 'cats', shapes: [
    ['soot', 'M-32 -36L-12 -24Q0 -28 12 -24L32 -36Q38 -8 32 10Q24 36 0 36Q-24 36 -32 10Q-38 -8 -32 -36z'], ['mustard', `${disc(-14, -2, 8, 9)}${disc(14, -2, 8, 9)}`],
    ['soot', 'M-16 -10h4v17h-4zM12 -10h4v17h-4z'], ['pink', 'M-6 12H6L0 19z'], ['white', 'M0 19V24M-10 27Q-4 30 0 24Q4 30 10 27M-18 18L-42 12M-18 23L-41 27M18 18L42 12M18 23L41 27', 2.4],
  ] },
  n: { name: 'goose', many: 'geese', shapes: [
    ['white', 'M8 6Q4 -14 8 -30Q14 -44 26 -40Q34 -36 32 -28Q22 -26 23 -10Q34 12 22 26Q6 38 -16 30Q-36 22 -44 -2Q-20 8 8 6z'], ['mustard', 'M31 -36L46 -30L31 -26z'], ['dark', disc(25, -33, 2.8)], ['red', 'M7 -16Q16 -12 23 -16V-10Q15 -5 7 -9z'],
    ['mustard', 'M-6 32V42H4M12 31V42H22', 4], ['navy', 'M-24 10Q-8 22 8 14', 3],
  ] },
  j: { name: 'egg', many: 'eggs', shapes: [
    ['mustard', 'M-38 20Q0 36 38 20Q30 42 0 42Q-30 42 -38 20z'], ['white', 'M0 -36Q24 -22 24 6Q22 28 0 28Q-22 28 -24 6Q-24 -22 0 -36z'], ['pink', 'M-23 0Q-12 8 0 0T23 0V9Q12 16 0 9T-23 9z'], ['brown', 'M-34 26Q-8 34 14 29M-22 35Q6 40 30 30', 3],
  ] },
  d: { name: 'reindeer', many: 'reindeer', shapes: deer('dark', 6.5) },
  q: { name: 'reindeer with a red nose', many: 'reindeer with red noses', shapes: deer('red', 12) },
  f: { name: 'patch of soot', many: 'patches of soot', shapes: [
    ['soot', 'M-34 -8Q-30 -32 -8 -28Q8 -42 24 -26Q42 -20 36 2Q42 22 20 26Q6 40 -12 30Q-36 32 -32 12Q-42 2 -34 -8z'], ['soot', `${disc(-40, -30, 4)}${disc(41, 34, 5)}${disc(-36, 38, 3)}`],
  ] },
  w: { name: 'window', many: 'windows', shapes: [
    ['white', 'M-34 -36H34V34H-34z'], ['teal', 'M-28 -30H28V28H-28z'], ['mustard', 'M-28 -30Q-6 -26 -10 -4Q-14 10 -28 12zM28 -30Q6 -26 10 -4Q14 10 28 12z'], ['white', 'M0 -30V28M-28 0H28', 4], ['red', 'M-40 34H40V42H-40z'],
  ] },
  t: { name: 'tree', many: 'trees', shapes: [
    ['brown', 'M-6 28H6V42H-6z'], ['olive', 'M0 -36L18 -10H10L26 10H16L34 32H-34L-16 10H-26L-10 -10H-18z'], ['mustard', 'M0 -47L4 -37L14 -37L6 -31L9 -21L0 -27L-9 -21L-6 -31L-14 -37L-4 -37z'], ['red', `${disc(-10, 4, 4.4)}${disc(9, 0, 4.4)}${disc(-16, 25, 4.4)}${disc(2, 20, 4.4)}${disc(19, 25, 4.4)}`],
  ] },
  l: { name: 'heart', many: 'hearts', shapes: [['red', 'M0 38Q-42 8 -36 -16Q-28 -38 -8 -28Q-2 -24 0 -16Q2 -24 8 -28Q28 -38 36 -16Q42 8 0 38z'], ['white', 'M-22 -12Q-18 -20 -10 -18M0 22L0 -2M-10 8H10', 4]] },
  x: { name: 'snowman', many: 'snowmen', shapes: [
    ['white', `${disc(0, 20, 24, 22)}${disc(0, -12, 16)}`], ['navy', 'M-18 -24H18V-20H-18zM-11 -24V-42H11V-24z'], ['red', 'M-15 0Q0 8 15 0V7Q8 11 12 20H4L3 10Q-10 11 -15 7z'], ['dark', `${disc(-6, -14, 2.4)}${disc(5, -14, 2.4)}${disc(0, 18, 2.6)}${disc(0, 29, 2.6)}`], ['mustard', 'M0 -11L15 -7L0 -5z'],
  ] },
};

/** How far out the dark screen was, in hundredths of a square. */
const SLIP = 1.6;
/** Prints a motif into a square whose middle is at the pen’s origin and whose side’s 100. */
export function stamp(pen: Pen, letter: string): void {
  const motif = MOTIFS[letter];
  if (!motif) return;
  pen.lineCap = pen.lineJoin = 'round';
  for (const [ink, path, line] of motif.shapes) {
    const shape = new Path2D(path);
    const out = ink === 'dark' ? SLIP : 0;
    pen.translate(out, -out);
    if (line) {
      pen.strokeStyle = INKS[ink];
      pen.lineWidth = line;
      pen.stroke(shape);
    } else {
      pen.fillStyle = INKS[ink];
      pen.fill(shape);
    }
    pen.translate(-out, out);
  }
}
