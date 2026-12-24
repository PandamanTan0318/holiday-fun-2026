import { barrel, bed, boot, boots, brazier, butter, cat, cradle, DAPPLE, drift, fence, flames, goat, goose, heap, house, loaf, oven, person, potatoesIn, reindeer, slate, sledge, smokestack, snowman, tree, window } from './cuts';
import { BLUE, box, BROWN, cut, flower, GREEN, GREY, INK, LEAF, leaf, ORANGE, PINK, PLUM, put, RED, round, scallops, SHADE, SKY, TAN, teeth, WHITE, YELLOW, type Art } from './paper';
import type { State } from './places';

export const WIDE = 800;
export const TALL = 560;

/** Something to point at. It stands on x,y, and can be tapped anywhere in a box w by h above that. */
export interface Prop {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly art: readonly Art[];
  /** What it looks like, and not what it’s called. */
  readonly label: string;
}
export interface Scene {
  readonly sky: string;
  readonly back: readonly Art[];
  readonly props: readonly Prop[];
  /** Whatever’s in front of everybody. */
  readonly front?: readonly Art[];
  readonly snowing?: boolean;
}
const prop = (id: string, x: number, y: number, w: number, h: number, label: string, art: readonly Art[], size = 1, way: 1 | -1 = 1): Prop => ({ id, x, y, w, h, label, art: size === 1 && way === 1 ? art : [put(art, 0, 0, { size, way })] });

const hills = (near: string, far: string): Art[] => [
  cut(far, 'M0 330Q120 240 260 310Q420 220 560 290Q690 230 800 300V560H0z'),
  cut(near, 'M0 420Q180 350 400 396Q620 340 800 400V560H0z'),
];
const flowers = (y: number): Art[] => [60, 200, 340, 480, 620, 760].flatMap((x, i) => [...flower(x, y + (i % 2) * 10, 13, SKY, WHITE, 8), cut(SKY, leaf(x - 18, y + (i % 2) * 10, x - 44, y + 4, 5), leaf(x + 18, y + (i % 2) * 10, x + 44, y + 4, 5))]);
/** The one at the top of the village, wherever you see it from. */
const topHouse = (): Art[] => [put(smokestack(), 34, -112, { size: 0.9 }), ...house(PLUM, PINK)];

const SCENES: Record<string, (state: State) => Scene> = {
  halt: ({ found }) => ({
    sky: BLUE,
    snowing: true,
    back: [
      cut(YELLOW, round(120, 90, 38)), cut(ORANGE, round(120, 90, 24)),
      ...hills('#d9eaf3', '#a9d0e8'),
      put(house(RED, YELLOW), 470, 318, { size: 0.62 }), put(house(ORANGE, GREEN), 570, 300, { size: 0.56 }),
      put(tree(), 250, 344, { size: 0.8 }), put(tree(LEAF), 320, 330, { size: 0.55 }), put(tree(), 40, 390, { size: 1.05 }),
      ...flowers(535),
    ],
    props: [
      prop('chimney', 690, 300, 100, 130, 'A house at the top of the village, with a tall chimney', topHouse(), 0.66),
      prop('sky', 330, 214, 130, 80, 'The sky, full of falling flakes', [...flower(-34, -46, 15, WHITE, SKY), ...flower(8, -26, 11, WHITE, SKY), ...flower(36, -56, 13, WHITE, SKY)]),
      prop('snowman', 62, 520, 76, 130, 'A round white figure in a hat', snowman()),
      prop('swept', 176, 506, 110, 70, 'A patch of bare ground, and a broom', [cut(BROWN, round(0, -14, 56, 15)), cut(TAN, leaf(-40, -14, 30, -14, 5)), cut(YELLOW, box(26, -72, 5, 50), teeth(16, -10, 26, 4, 8, 14))]),
      prop('child', 290, 516, 76, 140, 'A child in a yellow coat', person('child', found ? 'up' : 'point'), 0.9),
      prop('goat-1', 420, 502, 104, 90, 'An animal with horns, in the first pen', goat(DAPPLE[0])),
      prop('goat-2', 548, 500, 104, 90, 'An animal with horns, in the second pen', goat(DAPPLE[1])),
      found ? prop('goat-3', 676, 500, 104, 90, 'An animal with horns, in the third pen', goat(DAPPLE[2])) : prop('pen', 660, 500, 90, 84, 'The third pen, with nothing in it', [cut(SHADE, round(0, -12, 44, 9)), cut(TAN, leaf(-20, -14, 6, -10, 3), leaf(-4, -16, 22, -12, 3))]),
      ...(found ? [] : [prop('horns', 752, 508, 88, 104, 'A heap, with a pair of horns behind it', [put([cut(TAN, 'M-18 -30Q-34 -52 -20 -78Q-12 -54 -4 -40z', 'M6 -34Q2 -58 18 -78Q20 -54 18 -36z')], 0, 0, { name: 'nod' }), ...drift(0.62)])]),
    ],
    front: [420, 548, 676].map((x) => put([fence(200)], x, 516, { size: 0.62 })),
  }),

  bakery: ({ open, pan, pat, done }) => ({
    sky: YELLOW,
    back: [
      cut(ORANGE, round(690, 130, 62)), cut(RED, round(690, 130, 40)),
      cut(SHADE, 'M0 330Q200 280 420 320Q640 270 800 330V560H0z'),
      put(tree(), 730, 420, { size: 1.1 }), put(tree(LEAF), 640, 400, { size: 0.7 }),
      cut(WHITE, 'M0 470Q400 440 800 470V560H0z'),
      cut(PINK, box(40, 230, 500, 250)),
      cut(INK, 'M14 236L70 150H510L566 236z'),
      cut(WHITE, 'M0 240L64 140H516L580 240H560L506 160H74L20 240z', scallops(26, 240, 528, 22, 9, 8)),
      cut(YELLOW, [80, 150, 220, 290, 360, 430, 500].map((x) => leaf(x - 24, 200, x + 24, 200, 9)).join('')),
      cut(WHITE, scallops(40, 462, 500, 20, -7, 10)),
      ...flowers(538),
    ],
    props: [
      prop('window-1', 130, 390, 150, 130, 'The first window. A cat’s looking out of it', window(true, [put(cat(false), 0, -6, { size: 0.86 })])),
      prop('window-2', 290, 390, 110, 130, 'The second window. You can’t see in', window(false)),
      prop('door', 440, 484, 110, 170, open ? 'The door, with light coming out of it' : 'The door', [cut(INK, 'M-52 0V-120Q-52 -168 0 -168Q52 -168 52 -120V0z'), ...(open ? [cut(YELLOW, 'M-44 0V-118Q-44 -160 0 -160Q44 -160 44 -118V0z')] : [cut(BLUE, 'M-44 0V-118Q-44 -160 0 -160Q44 -160 44 -118V0z'), ...flower(0, -108, 26, YELLOW, RED, 8), cut(WHITE, leaf(-26, -60, 0, -40, 8), leaf(26, -60, 0, -40, 8)), cut(YELLOW, round(30, -70, 5))])]),
      ...(open
        ? [
            prop('baker', 440, 490, 84, 150, 'Somebody in a tall white hat', person('baker', 'out')),
            prop('loaf', 90, 500, 84, 64, 'Something brown and crusty', [...table(76), put(loaf(), 0, -34, { size: 0.9 })]),
            prop('big', 208, 500, 140, 110, 'Something brown and crusty, and enormous', [...table(136), put(loaf(ORANGE), 0, -34, { size: 1.75 })]),
            prop('butter', 330, 500, 84, 70, 'Something yellow on a dish', [...table(76), put(butter(), 0, -32)]),
          ]
        : []),
      prop('customer', 600, 512, 80, 150, 'Somebody with a basket', [...person('customer', 'out'), put(basket(), 56, -34, { size: 0.8 })]),
      prop('slate', 726, 520, 110, 100, 'Your slate, with a drawing on it', slate([put(loaf(), -22, -36, { size: 0.48 }), put(loaf(), -22, -58, { size: 0.48 }), put(butter(), 22, -42, { size: 0.55 }), ...(done ? [cut(LEAF, 'M-8 -34L4 -24L36 -66L30 -70L4 -36L-4 -42z')] : [])])),
    ],
    front: [...(open && !done && (pan || pat) ? [put([...basket(), ...Array.from({ length: pan! }, (_, i) => put(loaf(), -10 + i * 18, -26, { size: 0.5 })), ...Array.from({ length: pat! }, () => put(butter(), 14, -26, { size: 0.5 }))], 540, 546, { size: 1.1 })] : [])],
  }),

  hill: ({ sledge: free, goat: out, legs }) => ({
    sky: SKY,
    back: [
      cut(WHITE, round(130, 120, 44)), cut(YELLOW, round(130, 120, 30)),
      cut('#a9d0e8', 'M0 300Q160 190 340 260Q560 130 800 250V560H0z'),
      put(tree(), 520, 250, { size: 0.7 }), put(tree(LEAF), 590, 236, { size: 0.55 }), put(tree(), 70, 330, { size: 0.8 }), put(house(ORANGE, BLUE), 690, 262, { size: 0.6 }),
      cut('#d9eaf3', 'M0 360Q220 270 460 350Q640 300 800 340V560H0z'),
      cut(WHITE, 'M150 330Q300 320 420 392L404 398Q290 336 150 344z'),
    ],
    props: [
      prop('slider', 250, 338, 120, 110, 'Somebody going very fast downhill', [put([put(person('slider', 'up'), 0, -16, { size: 0.62 }), put(sledge(), 0, 0, { size: 0.8 })], 0, 0, { turn: 12, name: 'whizz' })]),
      prop('snow', 420, 330, 90, 60, 'A smooth white slope', [cut(WHITE, leaf(-36, -22, 36, -30, 8), leaf(-20, -6, 30, -12, 5))]),
      prop('sledge', 110, 500, 170, 130, free ? 'A sledge going back and forth' : 'Somebody pushing a sledge that won’t move', [put(person('sledger', free ? 'up' : 'out'), -46, 0, { size: 0.88 }), put([put(sledge(), 0, 0)], 42, 0, { name: free ? 'slide' : undefined }), ...(free ? [] : [put(drift(0.6), 66, 8)])]),
      prop('team', 330, 508, 150, 150, 'Two people with a rope', [put(person('puller', 'out'), -36, 0, { size: 0.94 }), put(person('puller2', 'out'), 40, 0, { size: 0.9 }), cut(TAN, 'M-90 -56Q-30 -34 0 -54Q30 -74 96 -48L94 -42Q30 -66 2 -47Q-30 -26 -92 -50z', round(-84, -44, 12), round(94, -38, 11)), cut(BROWN, round(-84, -44, 6), round(94, -38, 5))]),
      prop('legs', 500, 512, 150, 124, legs === 2 ? 'Two people, covered in snow' : `${legs ? 'Two boots' : 'Four boots'} sticking up out of a drift`, [
        ...(legs ? [put(person('legs', 'up'), -44, 4, { size: 0.86 })] : [put(boots(PINK), -40, 0, { size: 0.85 })]),
        ...(legs === 2 ? [put(person('legs2', 'up'), 40, 4, { size: 0.86 })] : [put(boots(BLUE), 38, -2, { size: 0.85 })]),
        put(drift(1), 0, 8),
      ]),
      prop('goat-1', 640, 420, 90, 80, 'An animal with horns, out for a walk', goat(DAPPLE[2]), 0.8),
      prop('goat-2', 706, 516, 150, 96, out ? 'An animal with horns, next to a hedge' : 'An animal with horns, and its head in a hedge', out ? [put(goat(DAPPLE[0]), -34, 0, { way: -1 }), put(hedge(), 46, 0)] : [put([put(goat(DAPPLE[0], true), 0, 0)], -34, 0, { name: 'tug' }), put(hedge(), 40, 0)]),
    ],
    front: flowers(544),
  }),

  square: ({ lit, sung }) => ({
    sky: GREEN,
    snowing: true,
    back: [
      cut(YELLOW, round(90, 90, 34), leaf(150, 60, 170, 80, 6)), cut(GREEN, round(104, 82, 30)),
      ...[[170, 60], [300, 100], [420, 50], [520, 104]].flatMap(([x, y]) => flower(x!, y!, 7, WHITE, YELLOW, 5)),
      cut('#0c5e34', 'M0 330L90 250L190 320L300 230L410 320L520 240L800 330V560H0z'),
      put(house(RED, BLUE), 110, 392, { size: 1.05 }), put(house(ORANGE, PLUM), 270, 388, { size: 1.05 }), put(house(SKY, RED), 420, 392, { size: 0.95 }),
      cut(PINK, box(540, 200, 230, 200)), cut(INK, 'M516 204L570 140H740L794 204z'), cut(WHITE, 'M506 208L564 132H746L804 208H786L738 148H572L524 208z', scallops(530, 208, 250, 12, 8, 6)),
      cut(WHITE, 'M0 396Q400 372 800 396V560H0z'),
      cut(SHADE, [70, 230, 390, 550, 710].map((x) => leaf(x - 60, 470, x + 60, 470, 10)).join('')),
      ...flowers(540),
    ],
    props: [
      prop('window', 655, 344, 170, 130, 'A window, and somebody with a pillow over both ears', window(true, [put(person('sleepless', 'ears'), 0, 34, { size: 0.8 }), cut(WHITE, round(-26, -62, 14, 20), round(26, -62, 14, 20))])),
      prop('fire-1', 54, 504, 78, 134, 'An iron basket, burning', brazier(true)),
      prop('keeper', 134, 508, 76, 150, 'Somebody holding a torch', [...person('keeper', 'point'), put([cut(BROWN, box(-3, -34, 6, 40)), put(flames(), 0, -28, { size: 0.4 })], 62, -100, { turn: 8 })]),
      prop('fire-2', 232, 504, 72, 134, 'An iron basket, burning', brazier(true)),
      prop('conductor', 320, 512, 80, 165, 'Somebody in a top hat, waving a stick', [...person('conductor', sung! >= 2 ? 'up' : 'point'), cut(WHITE, leaf(sung! >= 2 ? 46 : 64, sung! >= 2 ? -118 : -98, 92, -140, 2))]),
      prop('singer', 402, 504, 70, 140, 'Somebody with their mouth open and a sheet of paper', [...person('singer', 'out'), ...sheet()]),
      prop('duet', 494, 504, 108, 140, 'Two people with their mouths open and a sheet of paper each', [put([...person('singer2', 'out'), ...sheet()], -26, 0, { size: 0.94 }), put([...person('singer3', 'out'), ...sheet()], 28, 4, { size: 0.94 })]),
      prop('barrel', 590, 506, 76, 104, 'A steaming barrel with apples in it', barrel()),
      prop('cold', 670, 512, 70, 150, lit ? 'Somebody warming their hands' : 'Somebody shivering', [put(person('cold', lit ? 'out' : 'down'), 0, 0, { name: lit ? undefined : 'shiver' })]),
      prop('fire-3', 750, 504, 78, 134, lit ? 'An iron basket, burning' : 'An iron basket, full of snow', brazier(lit === 1)),
    ],
  }),

  nursery: ({ shut, up }) => ({
    sky: PLUM,
    back: [
      cut('#6f3a9c', Array.from({ length: 27 }, (_, i) => leaf(40 + (i % 9) * 90 + (Math.floor(i / 9) % 2) * 45, 50 + Math.floor(i / 9) * 130, 40 + (i % 9) * 90 + (Math.floor(i / 9) % 2) * 45, 100 + Math.floor(i / 9) * 130, 12)).join('')),
      cut(ORANGE, box(0, 420, 800, 140)), cut(TAN, [440, 480, 520].map((y) => box(0, y, 800, 4)).join('')),
      cut(WHITE, scallops(0, 416, 800, 30, 7, 10)),
      cut(RED, round(480, 512, 330, 34)), cut(YELLOW, round(480, 512, 300, 26)), cut(PINK, round(480, 512, 268, 19)),
    ],
    props: [
      prop('window', 160, 372, 230, 190, shut ? 'A window, with a lot of muffled people behind it' : 'A window, with a lot of people behind it, all with their mouths open', [put(window(!shut, [put(person('singer'), -22, 34, { size: 0.7 }), put(person('singer2'), 20, 40, { size: 0.7 }), put(person('singer3'), 0, 52, { size: 0.72 })], BLUE), 0, 0, { size: 1.45 })]),
      prop('parent', 336, 508, 80, 150, 'A grown-up at the end of a long day', person('parent', up ? 'out' : 'down')),
      prop('child', 500, 478, 210, 170, up ? 'Somebody small, bouncing on a bed' : 'Somebody small in bed, not moving', bed(up! > 0)),
      prop('cradle', 688, 516, 130, 100, up! > 1 ? 'Somebody even smaller in a cradle, eyes open' : 'Somebody even smaller in a cradle, eyes closed', [put(cradle(up! < 2), 0, 0, { name: 'rock' })]),
      prop('cat', 420, 544, 96, 48, 'A cat in a heap', cat(true)),
    ],
  }),

  kitchen: ({ out, dinner }) => ({
    sky: RED,
    back: [
      cut('#c92f24', Array.from({ length: 24 }, (_, i) => round(40 + (i % 8) * 102 + (Math.floor(i / 8) % 2) * 50, 60 + Math.floor(i / 8) * 110, 14)).join('')),
      cut(WHITE, box(0, 176, 330, 10)), cut(TAN, box(0, 186, 330, 6)),
      ...[60, 130, 200, 270].flatMap((x, i) => [cut([BLUE, YELLOW, GREEN, PINK][i]!, round(x, 150, 27)), ...flower(x, 150, 18, WHITE, [YELLOW, RED, YELLOW, WHITE][i]!, 8)]),
      cut(YELLOW, box(0, 430, 800, 130)), cut(WHITE, Array.from({ length: 20 }, (_, i) => `M${i * 40} 430l20 16l-20 16l-20 -16zM${i * 40 + 20} 494l20 16l-20 16l-20 -16z`).join('')),
      cut(INK, scallops(0, 428, 800, 30, 6, 8)),
    ],
    props: [
      prop('recipe', 160, 330, 130, 100, 'A drawing pinned to the wall', [cut(WHITE, box(-56, -96, 112, 92)), cut(YELLOW, round(0, -92, 5)), put(oven(true, potatoesIn()), 0, -10, { size: 0.33 })]),
      prop('stove', 330, 398, 104, 118, 'A small oven, with something crusty in it', [put(oven(true, [put(loaf(), 0, -24, { size: 1.5 })], GREEN), 0, 0, { size: 0.46 })]),
      prop('potatoes', 80, 512, 150, 90, dinner ? 'A few peelings' : 'A heap of something lumpy and brown', dinner ? [cut(TAN, leaf(-40, -6, -10, -4, 6), leaf(0, -4, 34, -8, 6))] : heap(7), 1.15),
      prop('gosling', 210, 516, 90, 132, 'A small bird on a stool', [cut(BROWN, box(-30, -44, 60, 8), leaf(-22, -38, -30, 0, 4), leaf(22, -38, 30, 0, 4)), put(goose(PINK), -4, -42, { size: 0.68 })]),
      prop('cook', 338, 520, 80, 160, 'Somebody in a tall hat, near the end of their patience', person('cook', dinner ? 'up' : 'out')),
      prop('oven', 540, 500, 260, 250, dinner ? 'The big oven, with something lumpy in it' : out ? 'The big oven, with nothing in it' : 'The big oven', oven(true, dinner ? [cut(ORANGE, round(0, -26, 60, 30)), ...potatoesIn()] : []), 1.08),
      out ? prop('goose', 724, 528, 150, 210, 'A very large bird, sulking', goose(BLUE), 1.6, -1) : prop('goose', 540, 486, 150, 170, 'A very large bird, sitting in the big oven', [put(goose(BLUE), -8, 6, { size: 1.24, name: 'nod' })]),
    ],
  }),

  chimney: ({ safe, open, out }) => ({
    sky: '#12204f',
    back: [
      ...[[80, 70], [180, 40], [250, 110], [560, 60], [660, 110], [740, 50]].flatMap(([x, y]) => flower(x!, y!, 8, YELLOW, WHITE, 5)),
      cut(PLUM, box(20, 300, 760, 260)),
      cut(INK, 'M0 306L130 200H670L800 306z'),
      cut(WHITE, 'M-20 312L120 188H352V204H128L10 312zM820 312L680 188H448V204H672L790 312z', scallops(10, 310, 780, 30, 8, 8)),
      cut(ORANGE, box(20, 500, 760, 60)), cut(TAN, box(20, 520, 760, 4), box(20, 542, 760, 4)),
      cut('#6f3a9c', [70, 160, 250, 560, 650, 740].map((x) => leaf(x, 340, x, 390, 12)).join('')),
      cut(RED, box(290, 400, 220, 104)), cut(INK, box(322, 430, 156, 74)), cut(WHITE, scallops(284, 402, 232, 12, 6, 8)),
    ],
    props: [
      prop('chimney', 400, 396, 130, 300, 'The chimney, from the inside', [
        cut(RED, box(-60, -290, 120, 290)), cut(INK, box(-68, -300, 136, 18)), cut(WHITE, scallops(-72, -300, 144, 8, 6, 8)),
        cut('#2a1a1a', box(-42, -280, 84, 280)),
        cut(ORANGE, [0, 1, 2, 3, 4, 5, 6].map((i) => box(i % 2 ? -57 : 45, -260 + i * 38, 12, 8) + box(i % 2 ? 45 : -57, -240 + i * 38, 12, 8)).join('')),
        put(packed(out!), 0, 0, { name: out! < 3 ? 'wriggle' : undefined }),
      ]),
      prop('damper', 400, 414, 120, 44, open ? 'An iron flap, hanging down' : 'An iron flap across the bottom of the chimney', open ? [cut(GREY, box(-46, -14, 8, 40)), cut(YELLOW, round(-42, 30, 5))] : [cut(GREY, box(-48, -14, 96, 12)), cut(YELLOW, round(54, -8, 7))]),
      prop('hearth', 400, 508, 110, 60, 'A grate with logs in it', [cut(BROWN, round(-14, -8, 30, 7), round(14, -14, 30, 7)), cut(TAN, round(42, -14, 5, 6), round(-42, -8, 5, 6)), ...(open ? [cut('#2a2430', 'M-48 0Q-20 -22 6 -4Q30 -16 50 0z')] : [])]),
      prop('torch', 262, 526, 84, 150, safe ? 'Somebody hiding a wet torch' : 'Somebody holding a torch out towards the grate', [...person('torch', safe ? 'down' : 'point'), ...(safe ? [put([cut(GREY, 'M-16 -26H16L12 0H-12z')], 44, 0)] : [put([cut(BROWN, box(-3, -34, 6, 40)), put(flames(), 0, -28, { size: 0.45 })], 62, -98, { turn: 30 })])]),
      prop('baker', 536, 526, 100, 150, 'Somebody in a tall white hat, with something yellow on dishes', [...person('baker', 'out'), ...(out! < 3 ? [put(butter(), 58, -58, { size: 0.6 }), put(butter(), -58, -58, { size: 0.6 }), ...(out! < 1 ? [put(butter(), 58, -78, { size: 0.6 })] : [])].slice(0, 3 - out!) : [])]),
      prop('child', 616, 528, 66, 134, 'The child in the yellow coat', person('child', 'up'), 0.86),
      ...(out! > 0 ? [prop('first', 170, 530, 88, 166, 'A large man in red, covered in soot', person('first', 'out'), 1.08)] : []),
      ...(out! > 1 ? [prop('second', 80, 532, 110, 150, 'An animal with antlers, covered in soot', reindeer())] : []),
      ...(out! > 2 ? [prop('third', 706, 530, 80, 150, 'Somebody in glasses with a notebook', [...person('third', 'out'), put([cut(BLUE, box(-14, -20, 28, 36)), cut(WHITE, box(-8, -12, 16, 4), box(-8, -4, 16, 4))], 58, -66)])] : []),
    ],
  }),
};
function table(wide: number): Art[] {
  return [cut(BROWN, box(-wide / 2 + 6, -30, 7, 30), box(wide / 2 - 13, -30, 7, 30)), cut(WHITE, box(-wide / 2, -38, wide, 8), scallops(-wide / 2, -28, wide, Math.round(wide / 20), 6, 4))];
}
function basket(): Art[] {
  return [cut(TAN, 'M-32 -26H36L28 0H-24z'), cut(BROWN, 'M-28 -26Q2 -76 32 -26H26Q2 -66 -22 -26z', leaf(-24, -14, 30, -14, 4))];
}
function hedge(): Art[] {
  return [cut(GREEN, 'M-26 0Q-38 -60 -10 -84Q10 -96 22 -74Q40 -40 30 0z'), cut(LEAF, leaf(-14, -14, -8, -36, 6), leaf(8, -30, 16, -54, 6), leaf(-8, -52, 2, -74, 6), leaf(14, -6, 20, -24, 5)), cut(RED, round(-2, -24, 4), round(6, -62, 4), round(-14, -60, 4)), cut(WHITE, scallops(-20, -78, 40, 4, 7, 6))];
}
function sheet(): Art[] {
  return [cut(WHITE, box(-20, -78, 40, 26)), cut(INK, box(-14, -72, 28, 2), box(-14, -66, 28, 2), box(-14, -60, 18, 2))];
}
/** Whoever’s still in the chimney. You can see the soles of their boots, once you look. */
function packed(out: number): Art[] {
  return [
    ...(out > 2 ? [put(boot(), -8, -30, { turn: 24 })] : []),
    ...(out < 3 ? [cut(BROWN, box(-38, -262, 76, 60)), cut(TAN, round(-16, -250, 11), round(16, -250, 11)), cut(INK, round(-16, -250, 7), round(16, -250, 7))] : []),
    ...(out < 2 ? [cut(TAN, box(-38, -200, 76, 62)), cut(BROWN, leaf(-30, -196, -12, -226, 5), leaf(30, -196, 12, -226, 5)), cut(WHITE, round(0, -166, 16, 12))] : []),
    ...(out < 1 ? [cut(RED, 'M-40 -136H40V-46Q20 -30 0 -30Q-20 -30 -40 -46z'), cut(WHITE, box(-40, -66, 80, 10)), cut(INK, round(-18, -26, 17, 12), round(18, -26, 17, 12))] : []),
  ];
}

export const scene = (id: string, state: State): Scene => SCENES[id]!(state);
/** Everybody in the village, for the end. */
export const crowd = (): Art[] => [
  put(tree(), 60, 300, { size: 1.3 }), put(tree(LEAF), 750, 300, { size: 1.2 }),
  ...(['customer', 'puller', 'sledger', 'keeper', 'conductor', 'singer2', 'parent'] as const).map((who, i) => put(person(who, i % 2 ? 'up' : 'out'), 150 + i * 84, 268, { size: 0.9 })),
  put(goose(BLUE), 60, 318, { size: 1.15 }),
  ...(['baker', 'child', 'first', 'third', 'cook'] as const).map((who, i) => put(person(who, i === 1 ? 'up' : 'out'), 170 + i * 104, 316, { size: who === 'child' ? 0.8 : 1 })),
  put(reindeer(), 690, 318), put(goat(PINK), 742, 324, { size: 0.8, way: -1 }),
];
