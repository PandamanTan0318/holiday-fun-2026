import type { Cradle, Kind, Mark } from './flock';

export interface Point {
  readonly x: number;
  readonly y: number;
}
/** From one place to another: x, y, x, y. */
export type Segment = readonly [number, number, number, number];

export type Speaker = 'angel' | 'coll' | 'gib' | 'daw' | 'mak';
export type Line = readonly [Speaker, string];

export interface Fold {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly gate: 'top' | 'bottom' | 'left' | 'right';
  /** How wide the gate is. */
  readonly wide?: number;
  /** Only sheep with this painted on them. */
  readonly mark?: Mark;
  readonly stable?: boolean;
}

export interface Page {
  readonly title: string;
  /** The one thing to know, said until it isn't needed. */
  readonly tip: string;
  readonly dog: Point;
  readonly flock: readonly (Point & { readonly kind?: Kind; readonly mark?: Mark; readonly asleep?: boolean })[];
  readonly folds: readonly Fold[];
  readonly walls?: readonly Segment[];
  /** Fences that a ram can go through. */
  readonly hurdles?: readonly Segment[];
  readonly water?: readonly (readonly Point[])[];
  /** Middles of bridges. Every bridge here goes from left to right. */
  readonly bridges?: readonly Point[];
  readonly ice?: readonly (Point & { readonly rx: number; readonly ry: number })[];
  readonly trees?: readonly (Point & { readonly r: number })[];
  readonly houses?: readonly (Point & { readonly w: number; readonly h: number })[];
  readonly cradles?: readonly Cradle[];
  /** Ways through that a frightened sheep will notice. `out` is nought where it goes both ways. */
  readonly gaps?: readonly (Point & { readonly out: Point })[];
  readonly dark?: boolean;
  readonly sock?: Point;
  /** Seconds until the washing water has gone cold. */
  readonly warm: number;
  readonly before: readonly Line[];
  readonly after: readonly Line[];
}

type One = Page['flock'][number];
/** Sheep standing about together, never two in one place. */
function bunch(x: number, y: number, count: number, more: Partial<One> = {}): One[] {
  return Array.from({ length: count }, (_, i) => {
    const turn = i * 2.4;
    const far = 40 * Math.sqrt(i);
    return { ...more, x: Math.round(x + Math.cos(turn) * far), y: Math.round(y + Math.sin(turn) * far) };
  });
}
const NO_WAY: Point = { x: 0, y: 0 };
const through = (x: number, y: number) => ({ x, y, out: NO_WAY });

export const PAGES: readonly Page[] = [
  {
    title: 'Of the Flock',
    tip: 'You’re the dog. Get behind the sheep, and they’ll go the other way.',
    dog: { x: 130, y: 640 },
    flock: bunch(400, 400, 6),
    folds: [{ x: 940, y: 250, w: 260, h: 290, gate: 'left', wide: 170 }],
    trees: [{ x: 640, y: 130, r: 24 }, { x: 700, y: 690, r: 26 }, { x: 220, y: 170, r: 22 }],
    sock: { x: 560, y: 650 },
    warm: 40,
    before: [['angel', 'Fear not!'], ['coll', 'Nobody was.'], ['angel', 'But I bring good tidings!'], ['daw', 'Do you bring soap?']],
    after: [['daw', 'Did somebody put the sheep away?'], ['gib', 'Must have been you.']],
  },
  {
    title: 'Of the Gap in the Wall',
    tip: 'Go gently. The faster you run at them, the faster they run.',
    dog: { x: 90, y: 120 },
    flock: bunch(300, 330, 9),
    folds: [{ x: 940, y: 530, w: 260, h: 270, gate: 'left', wide: 140 }],
    walls: [[620, 0, 620, 320], [620, 480, 620, 800]],
    gaps: [through(620, 400)],
    trees: [{ x: 180, y: 640, r: 26 }, { x: 860, y: 160, r: 24 }, { x: 1050, y: 230, r: 28 }],
    sock: { x: 1080, y: 90 },
    warm: 60,
    before: [['angel', 'I bring good tidings of great…'], ['coll', 'Is it wool? Wool wants a cool wash.'], ['angel', 'Joy. Of great joy.'], ['gib', 'Never used it. Is it like lavender?']],
    after: [['angel', 'The dog’s listening, at least.'], ['coll', 'That dog? Never does a thing.']],
  },
  {
    title: 'Of the Bridge',
    tip: 'Sheep won’t swim and can’t jump. You can do both.',
    dog: { x: 1110, y: 120 },
    flock: bunch(900, 420, 10),
    folds: [{ x: 0, y: 530, w: 280, h: 270, gate: 'top', wide: 140 }],
    water: [[{ x: 660, y: -20 }, { x: 640, y: 90 }, { x: 600, y: 165 }], [{ x: 600, y: 335 }, { x: 560, y: 470 }, { x: 610, y: 640 }, { x: 590, y: 820 }]],
    bridges: [{ x: 600, y: 250 }],
    gaps: [through(600, 250)],
    trees: [{ x: 250, y: 150, r: 26 }, { x: 760, y: 690, r: 26 }, { x: 1080, y: 640, r: 22 }],
    sock: { x: 690, y: 560 },
    warm: 70,
    before: [['gib', 'Had this sock since Candlemas. It stands up by itself.'], ['angel', 'There’s a child been born.'], ['daw', 'Mine’s got a hole in it.'], ['angel', 'In a manger!'], ['coll', 'That’s no place to keep a sock.']],
    after: [['angel', 'Could one of you just look up?'], ['gib', 'And get soap in my eyes?']],
  },
  {
    title: 'Of the Contrary Sheep',
    tip: 'The black sheep does the opposite. It comes to you, so lead it in. Bark, and it’ll come from further off.',
    dog: { x: 600, y: 700 },
    flock: [...bunch(780, 470, 8), { x: 250, y: 560, kind: 'black' }],
    folds: [{ x: 460, y: 0, w: 280, h: 240, gate: 'bottom', wide: 140 }],
    trees: [{ x: 160, y: 200, r: 28 }, { x: 1010, y: 190, r: 26 }, { x: 420, y: 690, r: 24 }],
    walls: [[0, 380, 300, 380]],
    sock: { x: 120, y: 310 },
    warm: 60,
    before: [['coll', 'One of them does the opposite of whatever you want.'], ['gib', 'That’ll be yours, then.'], ['angel', 'In that case, please don’t listen to me.'], ['daw', 'Right you are.']],
    after: [['angel', 'I really thought that would work.'], ['coll', 'It works on sheep.']],
  },
  {
    title: 'Of the Ice',
    tip: 'Nothing with hooves can stop on ice. Point them the right way before they get there.',
    dog: { x: 90, y: 420 },
    flock: [...bunch(250, 250, 8), ...bunch(230, 590, 2, { kind: 'lamb' })],
    folds: [{ x: 960, y: 260, w: 240, h: 290, gate: 'left', wide: 160 }],
    ice: [{ x: 600, y: 405, rx: 250, ry: 210 }],
    walls: [[600, 0, 600, 200], [600, 610, 600, 800]],
    gaps: [through(600, 405)],
    trees: [{ x: 90, y: 110, r: 24 }, { x: 420, y: 700, r: 24 }, { x: 800, y: 110, r: 28 }],
    sock: { x: 640, y: 300 },
    warm: 65,
    before: [['daw', 'Water’s frozen.'], ['coll', 'That’s the pond, Daw. The tub’s over here.'], ['angel', 'There’s a whole heavenly host behind that cloud, waiting.'], ['gib', 'I hope they’ve got vests on.']],
    after: [['daw', 'I never knew sheep could skate.'], ['coll', 'They can’t. Did you not see?']],
  },
  {
    title: 'Of the Sleepers',
    tip: 'Some of them have been snowed on. Go up to a lump and bark.',
    dog: { x: 1080, y: 690 },
    flock: [
      ...bunch(700, 380, 4), { x: 180, y: 160, asleep: true }, { x: 420, y: 250, asleep: true }, { x: 930, y: 170, asleep: true },
      { x: 1040, y: 440, asleep: true }, { x: 640, y: 690, asleep: true },
    ],
    folds: [{ x: 0, y: 520, w: 290, h: 280, gate: 'right', wide: 140 }],
    trees: [{ x: 560, y: 130, r: 26 }, { x: 870, y: 620, r: 24 }],
    walls: [[760, 0, 760, 200]],
    sock: { x: 1110, y: 90 },
    warm: 95,
    before: [['angel', 'Shall I blow the trumpet?'], ['coll', 'Not with folk asleep.'], ['daw', 'Who’s asleep?'], ['gib', 'Half the sheep. See them lumps?']],
    after: [['angel', 'So she can wake them and I can’t?'], ['gib', 'She’s got a nicer voice.']],
  },
  {
    title: 'Of the Ram',
    tip: 'The ram runs at you, not from you. Stand where you’d like a hole, then don’t.',
    dog: { x: 120, y: 680 },
    flock: [...bunch(260, 260, 7), { x: 520, y: 400, kind: 'ram' }],
    folds: [{ x: 960, y: 250, w: 240, h: 300, gate: 'left', wide: 170 }],
    walls: [[720, 0, 720, 320], [720, 480, 720, 800]],
    hurdles: [[720, 320, 720, 480]],
    gaps: [through(720, 400)],
    trees: [{ x: 440, y: 120, r: 24 }, { x: 470, y: 690, r: 28 }, { x: 860, y: 120, r: 24 }],
    sock: { x: 1090, y: 700 },
    warm: 80,
    before: [['daw', 'The ram’s out.'], ['coll', 'Don’t look at it.'], ['gib', 'Don’t look at anything. That’s always worked for me.'], ['angel', 'Yes. I’ve noticed.']],
    after: [['angel', 'It went straight through the fence!'], ['coll', 'It’ll have wanted the other side.']],
  },
  {
    title: 'Of Two Flocks',
    tip: 'Crosses to the red gate, rings to the blue. The wrong gate won’t have them.',
    dog: { x: 600, y: 720 },
    flock: [
      { x: 540, y: 330, mark: 'cross' }, { x: 600, y: 390, mark: 'ring' }, { x: 660, y: 330, mark: 'cross' }, { x: 560, y: 450, mark: 'ring' }, { x: 640, y: 460, mark: 'cross' },
      { x: 500, y: 390, mark: 'ring' }, { x: 710, y: 400, mark: 'cross' }, { x: 600, y: 270, mark: 'ring' },
    ],
    folds: [{ x: 0, y: 250, w: 230, h: 290, gate: 'right', wide: 170, mark: 'cross' }, { x: 970, y: 250, w: 230, h: 290, gate: 'left', wide: 170, mark: 'ring' }],
    trees: [{ x: 390, y: 110, r: 26 }, { x: 840, y: 690, r: 24 }, { x: 330, y: 690, r: 22 }],
    sock: { x: 1060, y: 120 },
    warm: 100,
    before: [['coll', 'Mine have a red cross on.'], ['gib', 'Mine have a blue ring.'], ['daw', 'Which are mine?'], ['gib', 'You’ve got a sock, Daw.'], ['angel', 'Peace on earth, and goodwill…'], ['coll', 'Not till I’ve got my sheep back.']],
    after: [['angel', 'There. Peace on earth.'], ['gib', 'One of his is looking at me.']],
  },
  {
    title: 'Of the Large Sheep',
    tip: 'One of these isn’t a sheep. Bark at it twice, from close by, before it gets into the fold.',
    dog: { x: 110, y: 110 },
    flock: [...bunch(520, 450, 10), { x: 640, y: 590, kind: 'wolf' }],
    folds: [{ x: 900, y: 0, w: 300, h: 260, gate: 'bottom', wide: 140 }],
    walls: [[330, 0, 330, 180]],
    trees: [{ x: 190, y: 560, r: 28 }, { x: 700, y: 140, r: 24 }, { x: 1080, y: 640, r: 26 }],
    sock: { x: 230, y: 710 },
    warm: 70,
    before: [['gib', 'That’s a big sheep.'], ['daw', 'It’s got big teeth.'], ['coll', 'It’ll want those for the grass.'], ['angel', 'That’s a wolf!'], ['gib', 'Don’t be rude. You’ve only just met.']],
    after: [['angel', 'That was a wolf.'], ['coll', 'Well, nobody’s perfect.']],
  },
  {
    title: 'Of Mak, who has a new baby',
    tip: 'You’re one short, and Mak has three cradles. Bark at them.',
    dog: { x: 600, y: 700 },
    flock: bunch(480, 420, 9),
    folds: [{ x: 0, y: 0, w: 290, h: 270, gate: 'bottom', wide: 140 }],
    houses: [{ x: 780, y: 110, w: 190, h: 90 }],
    cradles: [{ x: 730, y: 290, holds: 'cat' }, { x: 880, y: 330, holds: 'baby' }, { x: 1040, y: 280, holds: 'sheep' }],
    walls: [[640, 0, 640, 230]],
    trees: [{ x: 1000, y: 660, r: 26 }, { x: 200, y: 610, r: 24 }],
    sock: { x: 1060, y: 90 },
    warm: 75,
    before: [['mak', 'I’ve not seen any sheep. Shh. You’ll wake the baby.'], ['daw', 'Mak’s had a baby!'], ['gib', 'Long nose, hasn’t it?'], ['mak', 'That’s from its mother’s side.'], ['angel', 'Funny, I’ve come about a baby.'], ['coll', 'Not now. We’re looking at this one.']],
    after: [['mak', 'Elves must have swapped it.'], ['angel', 'There IS a real baby. Just down the road.'], ['gib', 'We’re not falling for that twice.']],
  },
  {
    title: 'Of the Dark',
    tip: 'You can only see what’s near you. They can see you coming.',
    dog: { x: 600, y: 400 },
    flock: [...bunch(260, 220, 4), ...bunch(960, 200, 3), { x: 1000, y: 620, asleep: true }, { x: 520, y: 180, asleep: true }],
    folds: [{ x: 0, y: 520, w: 290, h: 280, gate: 'right', wide: 150 }],
    walls: [[740, 0, 740, 300], [740, 470, 740, 800]],
    gaps: [through(740, 385)],
    trees: [{ x: 480, y: 330, r: 24 }, { x: 900, y: 480, r: 26 }],
    dark: true,
    sock: { x: 1110, y: 710 },
    warm: 120,
    before: [['daw', 'Who’s put the moon out?'], ['coll', 'Cloud.'], ['gib', 'You there, with the wings. You’re nice and bright. Hold this.'], ['angel', 'I am not a lantern.'], ['gib', 'You are now.']],
    after: [['angel', 'Six thousand years I’ve been a messenger.'], ['daw', 'And now you’re useful.']],
  },
  {
    title: 'Of the Star',
    tip: 'All of them, and all the way. That’s jiggit.',
    dog: { x: 90, y: 400 },
    flock: [
      ...bunch(270, 270, 9), ...bunch(260, 600, 2, { kind: 'lamb' }), { x: 130, y: 700, kind: 'black' }, { x: 420, y: 130, asleep: true }, { x: 400, y: 690, asleep: true },
      { x: 660, y: 640, asleep: true }, ...bunch(680, 200, 4), { x: 760, y: 540, kind: 'ram' }, { x: 460, y: 500, kind: 'wolf' },
    ],
    folds: [{ x: 920, y: 190, w: 280, h: 350, gate: 'left', wide: 180, stable: true }],
    water: [[{ x: 520, y: -20 }, { x: 540, y: 130 }, { x: 540, y: 290 }], [{ x: 540, y: 490 }, { x: 570, y: 620 }, { x: 540, y: 820 }]],
    bridges: [{ x: 540, y: 390 }],
    gaps: [through(540, 390)],
    trees: [{ x: 90, y: 110, r: 26 }, { x: 860, y: 690, r: 28 }, { x: 800, y: 90, r: 24 }],
    sock: { x: 1090, y: 690 },
    warm: 170,
    before: [['coll', 'That’s the last sock.'], ['gib', 'So. What was it you were saying?'], ['angel', 'I… Do you know, it’s gone.'], ['daw', 'Has that star been there all night?'], ['gib', 'Somebody bring the sheep.']],
    after: [['angel', 'That was it! A baby! In a stable!'], ['daw', 'His feet look cold.'], ['coll', 'It’s all right. We’ve got socks.'], ['gib', 'And they’re clean.']],
  },
];

/** Said over a page that nobody has written on yet. */
const ASIDES: readonly { readonly before: readonly Line[]; readonly after: readonly Line[] }[] = [
  { before: [['daw', 'They’ve got dirty again.'], ['coll', 'That’s feet for you.']], after: [['angel', 'I only came back for my trumpet.']] },
  { before: [['gib', 'Whose are these?'], ['daw', 'They were here when we got here.']], after: [['gib', 'They’re not bad, these.']] },
  { before: [['coll', 'Do you do this every night?'], ['angel', 'No. It was really just the once.']], after: [['coll', 'You could do Thursdays.']] },
  { before: [['angel', 'May I wash something?'], ['gib', 'Now you’re talking.']], after: [['angel', 'I see why you like it.']] },
  { before: [['daw', 'I’ve lost one.'], ['coll', 'A sheep?'], ['daw', 'A sock.']], after: [['coll', 'All the sheep are here, at any rate.']] },
];

/** A page that fills itself in, differently for every number. */
export function blank(seed: number, chance: () => number): Page {
  const pick = <T>(things: readonly T[]): T => things[Math.floor(chance() * things.length)]!;
  const between = (low: number, high: number): number => Math.round(low + chance() * (high - low));
  const flip = chance() < 0.5;
  /** Everything is thought of with the fold on the right, and may be turned round. */
  const x = (n: number): number => (flip ? 1200 - n : n);
  const at = (px: number, py: number): Point => ({ x: x(px), y: py });
  const line = (ax: number, ay: number, bx: number, by: number): Segment => [x(ax), ay, x(bx), by];

  const across = pick(['wall', 'river', 'ice', 'open', 'hurdle'] as const);
  const gap = between(230, 570);
  const middle = between(560, 660);
  const count = between(7, 12);
  const flockY = between(220, 580);
  const ewes = bunch(between(230, 330), flockY, count);
  const extras: One[] = [];
  if (chance() < 0.5) extras.push({ x: 110, y: flockY > 400 ? 170 : 640, kind: 'black' });
  if (chance() < 0.4) extras.push({ x: 440, y: flockY > 400 ? 160 : 650, kind: 'wolf' });
  if (across === 'hurdle' || chance() < 0.3) extras.push({ x: middle - 140, y: across === 'hurdle' ? gap : flockY > 400 ? 90 : 710, kind: 'ram' });
  for (const [sx, sy] of [[440, 90], [760, 710], [770, 90], [90, 400]] as const) if (chance() < 0.4) extras.push({ x: sx, y: sy, asleep: true });
  const foldY = pick([0, 500, between(200, 300)]);
  const cut: Segment[] = [line(middle, 0, middle, gap - 85), line(middle, gap + 85, middle, 800)];
  const trees = [{ ...at(between(850, 1130), foldY > 250 ? 90 : 720), r: between(22, 28) }, { ...at(between(60, 150), flockY > 400 ? 90 : 730), r: between(22, 28) }];
  const flock = [...ewes, ...extras].map((one) => ({ ...one, x: x(one.x) }));
  const { before, after } = pick(ASIDES);
  return {
    title: 'Of a Blank Page',
    tip: `Blank page ${seed}. Nobody has written down how to do this one.`,
    dog: at(between(700, 800), between(300, 500)),
    flock,
    folds: [{ x: flip ? 0 : 950, y: foldY, w: 250, h: 300, gate: flip ? 'right' : 'left', wide: 170 }],
    walls: across === 'wall' || across === 'hurdle' ? cut : across === 'ice' ? [line(middle, 0, middle, 190), line(middle, 610, middle, 800)] : [],
    hurdles: across === 'hurdle' ? [line(middle, gap - 85, middle, gap + 85)] : [],
    water: across === 'river' ? [[at(middle + 50, -20), at(middle - 20, (gap - 100) / 2), at(middle, gap - 100)], [at(middle, gap + 100), at(middle + 30, (900 + gap) / 2), at(middle - 20, 820)]] : [],
    bridges: across === 'river' ? [at(middle, gap)] : [],
    ice: across === 'ice' ? [{ ...at(middle, 400), rx: 220, ry: 200 }] : [],
    gaps: across === 'open' ? [] : [{ ...at(middle, across === 'ice' ? 400 : gap), out: NO_WAY }],
    trees,
    dark: chance() < 0.15,
    warm: 60 + count * 3 + extras.length * 12,
    before,
    after,
  };
}
