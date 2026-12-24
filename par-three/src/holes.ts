import { at, box, oval, rounded, type Vec } from './geometry';
import type { Goose, Hole } from './hole';

const RIGHT = 0;
const DOWN = Math.PI / 2;
const LEFT = Math.PI;
const UP = -Math.PI / 2;

const NESTS: readonly Goose[] = [42, 57, 72, 87, 102, 117].map((x, i) => {
  const [from, to] = i % 2 ? [82, 18] : [18, 82];
  return { at: at(x, from), to: at(x, to), every: 1.9 + (i % 3) * 0.25, late: i * 0.63, speed: 34 + (i % 3) * 5 };
});

/** Drums in rows, as in a pinball table. */
const KIT: readonly Vec[] = [
  [54, 30], [54, 50], [54, 70],
  [70, 20], [70, 40], [70, 60], [70, 80],
  [86, 30], [86, 50], [86, 70],
  [102, 24], [102, 76],
].map(([x, y]) => at(x!, y!));

export const HOLES: readonly Hole[] = [
  {
    day: 1,
    name: 'The Pear Tree',
    verse: 'A partridge in a pear tree',
    hint: 'Pull back anywhere and let go. The tree isn’t moving, so you’ll have to go round it.',
    par: 3,
    tee: at(24, 50),
    cup: at(136, 50),
    edge: rounded(14, [8, 26], [58, 26], [78, 12], [104, 12], [122, 30], [152, 30], [152, 70], [122, 70], [104, 88], [78, 88], [58, 74], [8, 74]),
    tree: at(88, 50),
  },
  {
    day: 2,
    name: 'Turtle Crossing',
    verse: 'Two turtle doves',
    hint: 'We ordered turtle doves. There’s been a mix-up. Wait for a gap.',
    par: 3,
    tee: at(20, 74),
    cup: at(140, 28),
    edge: rounded(9, [8, 58], [52, 58], [80, 12], [152, 12], [152, 46], [104, 46], [78, 88], [8, 88]),
    turtles: [
      { from: at(58, 59), to: at(78, 78), speed: 9 },
      { from: at(112, 18), to: at(112, 40), speed: 8 },
    ],
  },
  {
    day: 3,
    name: 'Pass the Parcel',
    verse: 'Three French hens',
    hint: 'Stop beside a hen and she’ll pass it on. She can’t abide a ball lying about.',
    par: 3,
    tee: at(22, 24),
    cup: at(140, 40),
    edge: rounded(16, [8, 10], [152, 10], [152, 90], [8, 90]),
    kerbs: [[at(70, 10), at(70, 56)], [at(110, 90), at(110, 40)]],
    drifts: [oval(at(134, 72), 13, 9), oval(at(24, 56), 10, 7)],
    hens: [
      { at: at(48, 78), to: at(87, 66), pace: 3 },
      { at: at(92, 72), to: at(92, 30), pace: 3 },
      { at: at(92, 22), to: at(140, 40), pace: 30 },
    ],
  },
  {
    day: 4,
    name: 'The Exchange',
    verse: 'Four calling birds',
    hint: 'They call in turn, and it blows your ball about. Listen for whose turn it is.',
    par: 3,
    tee: at(18, 50),
    cup: at(142, 50),
    edge: rounded(12, [8, 34], [30, 34], [44, 16], [118, 16], [130, 34], [152, 34], [152, 66], [130, 66], [118, 84], [44, 84], [30, 66], [8, 66]),
    drifts: [oval(at(84, 22), 26, 7), oval(at(76, 78), 26, 7)],
    birds: [
      { at: at(50, 13), facing: DOWN },
      { at: at(72, 87), facing: UP },
      { at: at(94, 13), facing: DOWN },
      { at: at(114, 87), facing: UP },
    ],
  },
  {
    day: 5,
    name: 'Gold Rush',
    verse: 'Five gold rings',
    hint: 'Get it through the first ring, and hold on to your hat.',
    par: 3,
    tee: at(20, 80),
    cup: at(22, 24),
    edge: rounded(0, [8, 10, 10], [128, 10], [152, 34], [152, 66], [128, 90], [8, 90, 10], [8, 56, 6], [112, 56, 6], [112, 44, 6], [8, 44, 6]),
    rings: [
      { at: at(54, 74), facing: RIGHT },
      { at: at(98, 74), facing: RIGHT },
      { at: at(142, 50), facing: UP },
      { at: at(100, 24), facing: LEFT },
      { at: at(62, 24), facing: LEFT },
    ],
  },
  {
    day: 6,
    name: 'Free Range',
    verse: 'Six geese a-laying',
    hint: 'Look both ways before you cross. The eggs won’t.',
    par: 3,
    tee: at(18, 50),
    cup: at(142, 50),
    edge: rounded(10, [8, 32], [26, 32], [34, 14], [126, 14], [134, 32], [152, 32], [152, 68], [134, 68], [126, 86], [34, 86], [26, 68], [8, 68]),
    geese: NESTS,
  },
  {
    day: 7,
    name: 'The Ferry',
    verse: 'Seven swans a-swimming',
    hint: 'Land by a swan and she’ll take you across. There’s a bridge, for the timid.',
    par: 3,
    tee: at(20, 40),
    cup: at(140, 72),
    edge: rounded(20, [8, 10], [152, 10], [152, 90], [8, 90]),
    water: [rounded(12, [52, 5], [110, 5], [110, 95], [52, 95])],
    bridges: [box(48, 77, 114, 85)],
    swans: { lap: oval(at(81, 42), 21, 24, 48), count: 7, speed: 19, stop: 0.08, shore: at(117, 58) },
  },
  {
    day: 8,
    name: 'Spilt Milk',
    verse: 'Eight maids a-milking',
    hint: 'The milk’s frozen, and the cows are on it. Neither has much grip.',
    par: 3,
    tee: at(20, 50),
    cup: at(140, 50),
    edge: rounded(22, [8, 28], [40, 28], [52, 10], [116, 10], [126, 28], [152, 28], [152, 72], [126, 72], [116, 90], [52, 90], [40, 72], [8, 72]),
    ice: [oval(at(84, 50), 40, 34)],
    cows: [at(66, 50), at(80, 36), at(80, 64), at(98, 50), at(100, 28), at(100, 72)],
  },
  {
    day: 9,
    name: 'The Ballroom',
    verse: 'Nine ladies dancing',
    hint: 'The hole is in the middle of the dance. Cutting in is allowed.',
    par: 3,
    tee: at(18, 50),
    cup: at(104, 50),
    edge: rounded(0, [8, 38, 8], ...oval(at(104, 50), 46, 42, 48).slice(26).map(({ x, y }) => [x, y] as const), ...oval(at(104, 50), 46, 42, 48).slice(0, 23).map(({ x, y }) => [x, y] as const), [8, 62, 8]),
    dances: [
      { at: at(104, 50), reach: 32, count: 6, speed: 0.09 },
      { at: at(104, 50), reach: 14, count: 3, speed: -0.14 },
    ],
  },
  {
    day: 10,
    name: 'Leap of Faith',
    verse: 'Ten lords a-leaping',
    hint: 'Go under the lords, and over the water. You’ll want a run-up. Or there’s the plank.',
    par: 3,
    tee: at(16, 50),
    cup: at(142, 50),
    edge: rounded(12, [8, 24], [152, 24], [152, 76], [8, 76]),
    lords: [40, 58].flatMap((x, row) => [32, 41, 50, 59, 68].map((y, i) => ({ at: at(x, y), late: (row ? 4 - i : i) * 0.34 }))),
    ramps: [{ left: 74, right: 88, top: 34, bottom: 64 }],
    water: [box(91, 20, 110, 80)],
    bridges: [box(88, 67, 113, 73)],
  },
  {
    day: 11,
    name: 'Bad Plumbing',
    verse: 'Eleven pipers piping',
    hint: 'What goes in one pipe comes out of another of the same colour. Mostly.',
    par: 3,
    tee: at(20, 50),
    cup: at(138, 26),
    edge: rounded(12, [8, 10], [152, 10], [152, 90], [8, 90]),
    kerbs: [[at(54, 10), at(54, 90)], [at(106, 10), at(106, 90)], [at(54, 50), at(106, 50)], [at(152, 50), at(126, 50)]],
    pipes: [
      { at: at(49, 26), facing: LEFT, to: 4 },
      { at: at(49, 74), facing: LEFT, to: 6 },
      { at: at(49, 50), facing: LEFT, to: 3 },
      { at: at(12, 82), facing: RIGHT, to: 2 },
      { at: at(59, 26), facing: RIGHT, to: 0 },
      { at: at(101, 26), facing: LEFT, to: 9 },
      { at: at(59, 74), facing: RIGHT, to: 1 },
      { at: at(101, 62), facing: LEFT, to: 10 },
      { at: at(101, 82), facing: LEFT, to: 8 },
      { at: at(111, 26), facing: RIGHT, to: 5 },
      { at: at(111, 74), facing: RIGHT, to: 7 },
    ],
  },
  {
    day: 12,
    name: 'The Drum Kit',
    verse: 'Twelve drummers drumming',
    hint: 'Hit it hard. This is no time for finesse.',
    par: 3,
    tee: at(18, 50),
    cup: at(132, 50),
    edge: rounded(16, [8, 34], [34, 34], [44, 8], [128, 8], [152, 28], [152, 72], [128, 92], [44, 92], [34, 66], [8, 66]),
    bowls: [{ at: at(132, 50), reach: 19, pull: 34 }],
    drums: KIT,
  },
  {
    day: 13,
    name: 'The Nineteenth Hole',
    verse: 'And a mug of something hot',
    hint: 'That’s the lot. You’ve earned an easy one.',
    par: 1,
    tee: at(38, 50),
    cup: at(104, 50),
    mouth: 7,
    edge: oval(at(80, 50), 64, 42, 64),
    bowls: [{ at: at(104, 50), reach: 54, pull: 44 }],
  },
];

/** The holes that make a round. The clubhouse is extra. */
export const ROUND = 12;
/** After this many strokes somebody picks the ball up. */
export const LIMIT = 8;
export const PAR = HOLES.slice(0, ROUND).reduce((sum, { par }) => sum + par, 0);
