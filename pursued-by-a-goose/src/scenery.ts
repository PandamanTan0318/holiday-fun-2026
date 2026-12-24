import type { SetName } from './cast';
import { FLOOR } from './cast';
import { CHIMNEY } from './plays';
import { GLASS, type Part } from './puppets';
import { circle, diamond, limb, oval, row, star } from './shapes';

/** One sheet of scenery. The further it is from the screen, the paler its shadow. */
export interface Sheet extends Pick<Part, 'card' | 'holes' | 'glass' | 'over'> {
  /** 1 is right against the screen. */
  readonly near: number;
}
export interface Set {
  readonly behind: readonly Sheet[];
  /** In front of the puppets. */
  readonly before: readonly Sheet[];
  readonly fire?: { readonly x: number; readonly y: number };
}

const box = (x: number, y: number, wide: number, tall: number): string => `M${x} ${y}h${wide}v${tall}h${-wide}z`;
const ground = (y = FLOOR - 1): string => `M-10 ${y}L810 ${y}L810 480L-10 480z`;

/** A pine with a trunk, `x` in the middle of its foot. */
function pine(x: number, y: number, tall: number): string {
  const wide = tall * 0.42;
  const tiers = [0, 1, 2, 3].map((i) => {
    const top = y - tall + i * tall * 0.2;
    const half = (wide * (i + 1.4)) / 5.4;
    const low = top + tall * 0.32;
    return `M${x} ${top}L${x + half} ${low}Q${x + half * 0.5} ${low - 5} ${x} ${low + 2}Q${x - half * 0.5} ${low - 5} ${x - half} ${low}z`;
  });
  return `${tiers.join('')}${box(x - 4, y - tall * 0.12, 8, tall * 0.12 + 4)}`;
}

/** A house front with a pointed roof and a chimney. */
const house = (x: number, y: number, wide: number, tall: number): string =>
  `M${x} ${y}V${y - tall}L${x - 8} ${y - tall + 2}L${x + wide / 2} ${y - tall - wide * 0.62}L${x + wide + 8} ${y - tall + 2}L${x + wide} ${y - tall}V${y}z${box(x + wide * 0.7, y - tall - wide * 0.55, wide * 0.13, wide * 0.4)}`;

const pane = (x: number, y: number, wide: number, tall: number): string => {
  const [w, t] = [(wide - 3) / 2, (tall - 3) / 2];
  return box(x, y, w, t) + box(x + w + 3, y, w, t) + box(x, y + t + 3, w, t) + box(x + w + 3, y + t + 3, w, t);
};

const arch = (x: number, y: number, wide: number, tall: number): string => `M${x} ${y}V${y - tall + wide / 2}A${wide / 2} ${wide / 2} 0 0 1 ${x + wide} ${y - tall + wide / 2}V${y}z`;

function bare(x: number, y: number, size: number, way: number): string {
  const at = (dx: number, dy: number): [number, number] => [x + dx * size * way, y - dy * size];
  return [
    limb([at(0, 0), at(3, 60), at(-2, 120), at(8, 170)], 17 * size, 3 * size),
    limb([at(1, 78), at(-34, 118), at(-40, 156)], 8 * size, 2 * size),
    limb([at(-20, 102), at(-52, 116), at(-74, 112)], 5 * size, 1.5 * size),
    limb([at(-1, 104), at(34, 140), at(66, 146), at(90, 164)], 8 * size, 1.8 * size),
    limb([at(30, 137), at(38, 168), at(34, 190)], 5 * size, 1.5 * size),
    limb([at(56, 144), at(80, 134), at(100, 138)], 4 * size, 1.4 * size),
  ].join('');
}

/** It is here that the Christmas tree stands, and grows. */
export const TREE_AT = { x: 640, y: FLOOR } as const;
export const TREE: Sheet = {
  near: 0.62,
  card: `${pine(0, 0, 250)}M-26 -2L26 -2L20 8L-20 8z`,
  holes: `${star(0, -252, 0.1)}${row(3, [-14, -186], [14, -180], (x, y) => circle(x, y, 1.8))}${row(5, [-28, -132], [28, -126], (x, y) => circle(x, y, 2))}${row(7, [-42, -82], [42, -74], (x, y) => circle(x, y, 2.2))}`,
  glass: [
    [star(0, -254, 17), GLASS.yellow],
    [circle(-10, -160, 5.5) + circle(24, -104, 6.5) + circle(-32, -54, 7), GLASS.red],
    [circle(14, -150, 5) + circle(-20, -108, 6) + circle(8, -56, 7), GLASS.blue],
    [circle(2, -118, 6) + circle(38, -52, 6.5), GLASS.pink],
  ],
};

export const SETS: Readonly<Record<SetName, Set>> = {
  kitchen: {
    fire: { x: 690, y: FLOOR - 14 },
    behind: [
      {
        near: 0.36,
        card: `${box(-10, -10, 820, 36)}${box(60, 20, 20, 402)}${box(-10, 402, 820, 80)}`,
        holes: row(9, [30, 12], [770, 12], (x, y) => diamond(x, y, 12, 6)),
      },
      {
        near: 0.62,
        card: `${box(112, 106, 150, 180)}M100 288h174v10h-174zM96 92h182l-10 -16h-162z`,
        glass: [[box(122, 116, 60, 74) + box(192, 116, 60, 74) + box(122, 200, 60, 76) + box(192, 200, 60, 76), GLASS.blue]],
        over: `${box(122, 262, 130, 15)}M122 262q30 -16 62 -3q34 -12 68 3z${star(152, 146, 8, 6, 0.3)}${star(222, 160, 10, 6, 0.3)}${star(212, 226, 7, 6, 0.3)}`,
      },
      {
        near: 0.55,
        card: `${box(336, 158, 210, 8)}${box(352, 166, 5, 18)}${box(525, 166, 5, 18)}M352 158v-34h28v34zM392 158q-6 -40 18 -44q24 4 18 44zM444 158v-50h15v50zM441 108h21v-8h-21zM474 158l4 -28h40l4 28zM478 128q20 -24 40 0zM496 112a4 4 0 1 0 8 0a4 4 0 1 0 -8 0zM366 168v30M372 24v44${limb([[430, 20], [430, 56]], 2)}M414 58q16 -14 32 0l6 30q-22 12 -44 0z${limb([[470, 20], [470, 44]], 2)}M458 46h24l-4 40q-8 8 -16 0z${limb([[390, 20], [390, 50]], 2)}M382 50q-6 40 8 46q14 -6 8 -46z`,
        holes: `${star(366, 140, 7, 4, 0.4)}${row(3, [402, 142], [418, 142], (x, y) => circle(x, y, 2.4))}${circle(430, 74, 4)}${row(4, [484, 148], [512, 148], (x, y) => circle(x, y, 2.6))}`,
        glass: [[box(447, 116, 9, 34), GLASS.green]],
      },
      {
        near: 0.74,
        card: `M592 ${FLOOR}V218H572V198H810V${FLOOR}zM612 200V-10H810V200z`,
        holes: `${row(6, [606, 208], [776, 208], (x, y) => diamond(x, y, 8, 4))}${arch(634, FLOOR, 112, 138)}${row(4, [640, 40], [770, 40], (x, y) => box(x, y, 24, 8))}${row(4, [624, 66], [754, 66], (x, y) => box(x, y, 24, 8))}${row(4, [640, 92], [770, 92], (x, y) => box(x, y, 24, 8))}`,
        glass: [['M604 226h20v26l12 10q-2 12 -14 9l-18 -9z', GLASS.red], ['M756 226h20v26l12 10q-2 12 -14 9l-18 -9z', GLASS.green]],
        over: `M604 226h20v7h-20zM756 226h20v7h-20zM640 198v-16q6 -8 12 0v16zM728 198l3 -34h-6l9 -10l9 10h-6l3 34zM680 198q-14 -30 10 -36q24 6 10 36z`,
      },
      { near: 1, card: `${limb([[646, 418], [740, 408]], 11, 9)}${limb([[648, 409], [738, 419]], 11, 9)}` },
    ],
    before: [{ near: 1, card: ground() + 'M628 420v-20h4v14h116v-14h4v20z' }],
  },

  street: {
    behind: [
      { near: 0.2, card: 'M-10 330Q90 250 210 300Q330 220 470 290Q600 210 810 290V480H-10z' },
      {
        near: 0.4,
        card: `M-10 360Q200 300 420 345Q620 300 810 350V480H-10z${house(300, 345, 46, 34)}${house(362, 344, 34, 26)}${house(484, 342, 42, 30)}M412 344V256L424 206L436 256V344z${pine(276, 345, 60)}${pine(556, 336, 66)}${pine(586, 338, 50)}`,
        glass: [[box(310, 322, 9, 11) + box(327, 322, 9, 11) + box(373, 326, 10, 10) + box(494, 322, 9, 11) + box(510, 322, 9, 11) + circle(424, 268, 5) + arch(419, 342, 10, 18), GLASS.yellow]],
      },
      {
        near: 0.68,
        card: `${house(-24, FLOOR, 130, 150)}${house(116, FLOOR, 88, 104)}${house(690, FLOOR, 130, 170)}M106 420V366h10v54z`,
        glass: [
          [pane(14, 292, 34, 40) + pane(62, 292, 30, 40) + pane(136, 340, 24, 32) + pane(712, 276, 36, 42), GLASS.yellow],
          [pane(712, 342, 36, 42) + circle(40, 236, 11), GLASS.orange],
          [arch(62, FLOOR, 28, 58) + arch(168, FLOOR, 24, 50), GLASS.red],
          [arch(766, FLOOR, 30, 62), GLASS.green],
        ],
        holes: `${star(160, 288, 8, 6, 0.3)}${row(6, [-10, 266], [96, 266], (x, y) => diamond(x, y, 4, 6))}${row(6, [700, 246], [800, 246], (x, y) => diamond(x, y, 4, 6))}`,
        over: `${circle(76, 388, 6)}${circle(781, 384, 7)}`,
      },
    ],
    before: [{ near: 1, card: `M-10 ${FLOOR}Q100 408 220 ${FLOOR}T470 ${FLOOR}T810 414V480H-10z${box(676, 250, 6, 172)}M664 250l5 -34h20l5 34zM662 214h34l-17 -14z`, glass: [['M671 246l3 -26h10l3 26z', GLASS.yellow]] }],
  },

  ballroom: {
    behind: [
      {
        near: 0.26,
        card: `${box(-10, -10, 820, 440)}`,
        holes: [90, 250, 410].map((x) => arch(x, 372, 104, 290)).join(''),
      },
      {
        near: 0.5,
        card: `${[90, 250, 410].map((x) => box(x + 49, 82, 6, 292) + box(x, 176, 104, 5) + box(x, 268, 104, 5)).join('')}M60 372h486v10h-486z`,
        glass: [90, 250, 410].map((x, i) => [star(x + 52, 134, 24, 8, 0.6), [GLASS.red, GLASS.yellow, GLASS.blue][i]!] as const),
        over: [90, 250, 410].map((x) => star(x + 52, 134, 9, 8, 0.5)).join(''),
      },
      {
        near: 0.62,
        card: `${[36, 212, 372, 536].map((x) => `M${x - 14} 420V404h4V64h-6V48h32V64h-6V404h4V420z`).join('')}M-10 -10H810V34Q770 70 730 34Q690 70 650 34Q610 70 570 34Q530 70 490 34Q450 70 410 34Q370 70 330 34Q290 70 250 34Q210 70 170 34Q130 70 90 34Q50 70 10 34L-10 40z`,
        holes: `${[36, 212, 372, 536].map((x) => row(2, [x - 3, 82], [x + 3, 82], (at) => box(at - 1, 82, 2, 306))).join('')}${row(10, [50, 34], [770, 34], (x, y) => star(x, y, 7, 6, 0.4))}`,
      },
      {
        near: 0.95,
        card: `${circle(716, 126, 36)}M700 90l16 -28l16 28zM696 158h40l-20 34z`,
        glass: [[circle(716, 126, 28), GLASS.yellow]],
        over: `${limb([[716, 128], [715, 105]], 3)}${limb([[716, 128], [718, 111]], 4)}${circle(716, 126, 3.4)}${row(2, [716, 102], [716, 150], (x, y) => circle(x, y, 1.6))}${row(2, [692, 126], [740, 126], (x, y) => circle(x, y, 1.6))}`,
      },
    ],
    before: [{ near: 1, card: ground(), holes: row(17, [20, 440], [780, 440], (x, y) => diamond(x, y, 16, 7)) }],
  },

  roof: {
    behind: [
      { near: 0.2, card: `M-10 480V350h40v-24l24 -20l24 20v24h50v-60l30 -90l30 90v60h60v-30l30 -26l30 26v30h110v-46h40v46h60v-70l34 -30l34 30v70h120v-40l34 -28l34 28v40h60v130z` },
      {
        near: 0.42,
        card: `M-10 480V384L60 330L130 384H200L262 338L324 384H420L486 332L552 384H640L712 326L784 384H810V480z${box(84, 326, 16, 40)}${box(286, 336, 14, 34)}${box(740, 322, 18, 42)}`,
        glass: [[pane(48, 362, 22, 24) + pane(252, 364, 20, 22) + pane(476, 360, 20, 24) + pane(700, 358, 22, 26), GLASS.yellow]],
      },
      { near: 0.9, card: `${limb([[92, 424], [92, 250]], 5, 3)}M52 262h80v4h-80zM74 250q2 -26 20 -24q4 -14 14 -12l8 4l-7 4q0 22 -18 28zM48 257l-12 7l12 7zM130 264l14 -8v16z`, holes: circle(103, 219, 1.6) },
    ],
    before: [
      {
        near: 1,
        card: ground(),
        holes: `${row(23, [10, 436], [790, 436], (x, y) => `M${x - 12} ${y - 6}Q${x} ${y + 12} ${x + 12} ${y - 6}L${x + 10} ${y - 6}Q${x} ${y + 8} ${x - 10} ${y - 6}z`)}${row(22, [28, 452], [772, 452], (x, y) => `M${x - 12} ${y - 6}Q${x} ${y + 12} ${x + 12} ${y - 6}L${x + 10} ${y - 6}Q${x} ${y + 8} ${x - 10} ${y - 6}z`)}`,
      },
      {
        near: 1,
        card: `M${CHIMNEY.x - 52} 422V${CHIMNEY.top + 26}h-8v-22h120v22h-8V422z`,
        holes: [0, 1, 2, 3, 4].map((i) => row(3, [CHIMNEY.x - 32 + (i % 2) * 12, CHIMNEY.top + 46 + i * 21], [CHIMNEY.x + 20 + (i % 2) * 12, CHIMNEY.top + 46 + i * 21], (x, y) => box(x - 9, y, 18, 6))).join(''),
      },
    ],
  },

  pond: {
    behind: [
      { near: 0.2, card: `M-10 340Q130 280 300 322Q520 262 810 318V480H-10z${row(9, [330, 316], [560, 296], (x, y) => pine(x, y + 8, 46 + ((x * 7) % 22)))}` },
      {
        near: 0.44,
        card: `M-10 372Q240 330 480 366Q660 340 810 362V480H-10z${house(96, 362, 92, 52)}${box(188, 334, 60, 28)}M184 336l34 -20l34 20z`,
        glass: [[pane(112, 322, 20, 24) + pane(152, 322, 20, 24), GLASS.orange], [box(130, 288, 16, 14), GLASS.yellow]],
      },
      { near: 0.72, card: `${bare(718, FLOOR, 1.35, -1)}${bare(24, FLOOR, 1.1, 1)}${row(9, [90, 0], [330, 0], (x) => `M${x - 4} 420V376l4 -6l4 6V420z`)}${box(86, 384, 248, 5)}${box(86, 402, 248, 5)}`, glass: [['M622 230l7 -8l7 8v14h-14z', GLASS.yellow]] },
    ],
    before: [
      {
        near: 1,
        card: `M-10 414Q90 ${FLOOR} 180 ${FLOOR}H640Q730 ${FLOOR} 810 412V480H-10z${[52, 62, 74, 742, 752, 766].map((x, i) => limb([[x, 424], [x + 3, 380 - (i % 3) * 12]], 2.4, 1.4) + oval(x + 3, 372 - (i % 3) * 12, 3.6, 11)).join('')}`,
        holes: `${oval(400, 443, 190, 13)}`,
        over: `${limb([[260, 440], [330, 446], [420, 438]], 1.6)}${limb([[400, 450], [480, 444], [540, 448]], 1.6)}`,
      },
    ],
  },
};
