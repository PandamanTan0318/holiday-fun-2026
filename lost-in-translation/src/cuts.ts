import type { Word } from './tongue';
import { BLUE, box, BROWN, cut, flower, GREEN, GREY, INK, LEAF, leaf, ORANGE, PINK, PLUM, put, RED, round, scallops, SHADE, SKY, TAN, teeth, WHITE, YELLOW, type Art, type Cut } from './paper';

/** Everything stands on 0,0 and goes up from there. A grown-up is about 150 tall. */

export interface Look {
  readonly coat: string;
  readonly hem: string;
  readonly bloom: string;
  readonly skin: string;
  readonly hair?: string;
  readonly hat?: 'scarf' | 'fur' | 'cap' | 'top' | 'cook' | 'santa' | 'plait';
  readonly hatted?: string;
  readonly beard?: string;
  readonly glasses?: boolean;
}
export type Pose = 'down' | 'up' | 'point' | 'out' | 'ears';
const SKINS = ['#f3c9a3', '#cf9160', '#8f5a38'] as const;

export const LOOKS = {
  child: { coat: YELLOW, hem: RED, bloom: PINK, skin: SKINS[1], hat: 'plait', hatted: GREEN, hair: INK },
  baker: { coat: WHITE, hem: ORANGE, bloom: RED, skin: SKINS[2], hat: 'cook', hatted: WHITE, hair: INK },
  customer: { coat: PINK, hem: YELLOW, bloom: WHITE, skin: SKINS[0], hat: 'scarf', hatted: GREEN },
  puller: { coat: RED, hem: WHITE, bloom: YELLOW, skin: SKINS[1], hat: 'fur', hatted: BROWN },
  puller2: { coat: PLUM, hem: ORANGE, bloom: PINK, skin: SKINS[0], hat: 'scarf', hatted: RED },
  sledger: { coat: GREEN, hem: YELLOW, bloom: ORANGE, skin: SKINS[2], hat: 'cap', hatted: RED, hair: INK },
  slider: { coat: ORANGE, hem: BLUE, bloom: WHITE, skin: SKINS[0], hat: 'fur', hatted: BLUE },
  legs: { coat: PINK, hem: INK, bloom: YELLOW, skin: SKINS[2], hat: 'fur', hatted: WHITE },
  legs2: { coat: BLUE, hem: RED, bloom: WHITE, skin: SKINS[1], hat: 'cap', hatted: YELLOW, hair: BROWN },
  keeper: { coat: RED, hem: INK, bloom: YELLOW, skin: SKINS[2], hat: 'fur', hatted: INK },
  cold: { coat: SKY, hem: PLUM, bloom: WHITE, skin: SKINS[0], hat: 'scarf', hatted: PLUM },
  conductor: { coat: INK, hem: WHITE, bloom: RED, skin: SKINS[1], hat: 'top', hatted: INK, hair: GREY },
  singer: { coat: ORANGE, hem: WHITE, bloom: BLUE, skin: SKINS[0], hat: 'scarf', hatted: BLUE },
  singer2: { coat: PINK, hem: LEAF, bloom: YELLOW, skin: SKINS[2], hat: 'plait', hatted: WHITE, hair: INK },
  singer3: { coat: YELLOW, hem: PLUM, bloom: RED, skin: SKINS[1], hat: 'cap', hatted: PLUM, hair: BROWN },
  sleepless: { coat: WHITE, hem: SKY, bloom: SKY, skin: SKINS[0], hair: GREY, beard: GREY },
  parent: { coat: GREEN, hem: PINK, bloom: YELLOW, skin: SKINS[2], hat: 'scarf', hatted: ORANGE },
  small: { coat: WHITE, hem: PINK, bloom: RED, skin: SKINS[2], hat: 'plait', hatted: PINK, hair: INK },
  cook: { coat: BLUE, hem: YELLOW, bloom: WHITE, skin: SKINS[0], hat: 'cook', hatted: WHITE, hair: ORANGE },
  torch: { coat: ORANGE, hem: RED, bloom: YELLOW, skin: SKINS[1], hat: 'cap', hatted: GREEN, hair: INK },
  first: { coat: RED, hem: WHITE, bloom: WHITE, skin: SKINS[0], hat: 'santa', hatted: RED, beard: WHITE },
  third: { coat: BROWN, hem: TAN, bloom: TAN, skin: SKINS[0], hair: TAN, glasses: true, beard: TAN },
} satisfies Record<string, Look>;
export type Who = keyof typeof LOOKS;

const ARMS: Record<Pose, readonly [number, number, number, number]> = { down: [-38, -34, 38, -34], up: [-46, -118, 46, -118], point: [-38, -34, 64, -98], out: [-58, -66, 58, -66], ears: [-24, -112, 24, -112] };
export function person(who: Who, pose: Pose = 'down'): Art[] {
  const { coat, hem, bloom, skin, hat, hatted = INK, hair, beard, glasses }: Look = LOOKS[who];
  const [lx, ly, rx, ry] = ARMS[pose];
  const art: Art[] = [];
  if (hat === 'plait') art.push(cut(hair!, leaf(-14, -112, -30, -62, 9), leaf(14, -112, 30, -62, 9)), cut(hatted, round(-29, -64, 5), round(29, -64, 5)));
  art.push(cut(INK, round(-13, -3, 12, 7), round(13, -3, 12, 7)));
  art.push(cut(coat, 'M-40 -8Q-34 -60 -17 -92Q0 -100 17 -92Q34 -60 40 -8Q0 2 -40 -8z'));
  art.push(cut(hem, scallops(-37, -22, 74, 6, 5, 3)), cut(bloom, [-30, -15, 0, 15, 30].map((x) => round(x, -10, 3)).join('')));
  art.push(...flower(0, -52, 15, bloom, hem, 8));
  art.push(cut(hem, leaf(-10, -36, -26, -30, 5), leaf(10, -36, 26, -30, 5), leaf(-10, -68, -20, -80, 4), leaf(10, -68, 20, -80, 4)));
  // Head, then whatever’s on it.
  art.push(cut(skin, round(0, -112, 19, 20)));
  if (hair && hat !== 'plait') art.push(cut(hair, 'M-20 -112Q-22 -136 0 -135Q22 -136 20 -112Q14 -124 0 -124Q-14 -124 -20 -112z'));
  if (hat === 'plait') art.push(cut(hair!, 'M-20 -110Q-22 -136 0 -135Q22 -136 20 -110Q12 -126 0 -127Q-12 -126 -20 -110z'), cut(hatted, scallops(-19, -128, 38, 5, -5, 4)));
  if (hat === 'scarf') art.push(cut(hatted, 'M-24 -96Q-28 -140 0 -140Q28 -140 24 -96Q16 -90 0 -90Q-16 -90 -24 -96zM-15 -109Q-15 -94 0 -93Q15 -94 15 -109Q14 -128 0 -128Q-14 -128 -15 -109z'), cut(bloom, round(-19, -120, 3), round(19, -120, 3), round(0, -134, 3), round(-12, -131, 2.5), round(12, -131, 2.5)), cut(skin, 'M-15 -109Q-15 -94 0 -93Q15 -94 15 -109Q14 -128 0 -128Q-14 -128 -15 -109z'));
  if (hat === 'fur') art.push(cut(hatted, 'M-22 -124Q-20 -148 0 -148Q20 -148 22 -124z'), cut(bloom, teeth(-24, -124, 48, 9, 6, 6)));
  if (hat === 'cap') art.push(cut(hatted, 'M-20 -122Q-18 -146 4 -144Q22 -142 20 -122z', 'M10 -126h22q-2 8 -22 6z'), cut(bloom, round(2, -145, 4)));
  if (hat === 'top') art.push(cut(hatted, box(-15, -164, 30, 38), round(0, -126, 27, 5)), cut(bloom, box(-15, -136, 30, 7)));
  if (hat === 'cook') art.push(cut(SHADE, box(-17, -142, 34, 16)), cut(hatted, round(-14, -148, 13), round(14, -148, 13), round(0, -156, 15)));
  if (hat === 'santa') art.push(cut(hatted, 'M-20 -124Q-14 -158 26 -156Q16 -146 20 -124z'), cut(WHITE, round(28, -154, 7), scallops(-23, -122, 46, 6, -5, 6)));
  if (beard) art.push(cut(beard, who === 'first' ? 'M-19 -112Q-24 -76 0 -66Q24 -76 19 -112Q10 -100 0 -101Q-10 -100 -19 -112z' : 'M-18 -108Q-16 -86 0 -82Q16 -86 18 -108Q10 -97 0 -98Q-10 -97 -18 -108z'));
  art.push(cut(INK, round(-7, -113, 2.2), round(7, -113, 2.2)), cut('#e2574c', round(-12, -105, 3.5, 2.5), round(12, -105, 3.5, 2.5)), cut(who === 'cold' ? INK : '#a62a1d', leaf(-5, -101, 5, -101, -5)));
  if (glasses) art.push(cut(INK, `${round(-8, -113, 7)}M-2 -113a6 6 0 1 1 -12 0a6 6 0 1 1 12 0z`, `${round(8, -113, 7)}M14 -113a6 6 0 1 1 -12 0a6 6 0 1 1 12 0z`), cut(WHITE, round(-8, -113, 5), round(8, -113, 5)), cut(INK, round(-8, -113, 2), round(8, -113, 2)));
  art.push(cut(coat, leaf(-18, -84, lx, ly, 12), leaf(18, -84, rx, ry, 12)), cut(hem, leaf(-18, -84, lx, ly, 3), leaf(18, -84, rx, ry, 3)), cut(skin, round(lx, ly, 6.5), round(rx, ry, 6.5)));
  return art;
}

export const DAPPLE = [PINK, YELLOW, BLUE] as const;
export function goat(tint: string = PINK, stuck = false): Art[] {
  return [
    cut(INK, box(-34, -22, 6, 22), box(-22, -22, 6, 22), box(12, -22, 6, 22), box(24, -22, 6, 22)),
    cut(WHITE, 'M-40 -40Q-42 -64 -16 -62H22Q38 -62 34 -36Q34 -18 22 -16H-28Q-40 -20 -40 -40z', leaf(-36, -54, -54, -70, 7)),
    cut(tint, leaf(-26, -40, 0, -40, 9), leaf(24, -40, 0, -40, 9)),
    cut(YELLOW, round(0, -40, 5)),
    cut(tint, scallops(-28, -20, 50, 6, 4, 1)),
    put(
      [
        cut(TAN, 'M-4 -20Q-22 -34 -16 -56Q-6 -36 6 -24z', 'M6 -20Q0 -40 10 -56Q14 -36 14 -24z'),
        cut(WHITE, 'M-10 -20Q4 -30 18 -14Q34 -2 30 8Q20 14 8 6Q-10 2 -10 -20z', leaf(-6, -16, -26, -10, 7)),
        cut(SHADE, leaf(22, 8, 20, 26, 6)),
        cut(INK, round(12, -8, 2.6), round(27, 3, 1.8)),
        ...(stuck ? [cut(RED, leaf(18, 8, 27, 8, 3))] : []),
      ],
      32,
      -62,
      { name: 'nod' },
    ),
  ];
}
export function goose(tint: string = BLUE): Art[] {
  return [
    cut(ORANGE, box(-8, -16, 4, 14), box(8, -16, 4, 14), leaf(-14, -2, 4, -2, 4), leaf(2, -2, 20, -2, 4)),
    cut(WHITE, 'M-48 -52Q-34 -40 -20 -46Q6 -52 14 -66Q22 -84 16 -100Q12 -118 26 -122Q42 -122 40 -104Q34 -92 36 -70Q40 -30 14 -14Q-30 -8 -48 -52z'),
    cut(ORANGE, 'M39 -114L60 -106L38 -101z'),
    cut(INK, round(30, -111, 2.5)),
    cut(tint, leaf(-34, -40, 14, -34, 14)),
    cut(YELLOW, leaf(-24, -38, 6, -35, 5)),
    cut(tint, scallops(18, -78, 19, 3, 4, 2)),
  ];
}
export const reindeer = (): Art[] => [
  cut(BROWN, box(-32, -34, 7, 34), box(-20, -34, 7, 34), box(14, -34, 7, 34), box(26, -34, 7, 34)),
  cut(TAN, 'M-42 -52Q-42 -76 -16 -74H22Q42 -74 38 -48Q36 -28 22 -28H-28Q-42 -32 -42 -52z', 'M20 -56L30 -104L48 -98L38 -50z'),
  cut(RED, 'M24 -76L44 -72L42 -62L22 -66z'),
  cut(YELLOW, round(32, -64, 4)),
  cut(WHITE, leaf(-26, -52, 0, -52, 8), leaf(22, -52, 0, -52, 8)),
  cut(BROWN, leaf(34, -112, 14, -150, 4), leaf(22, -132, 6, -134, 3), leaf(44, -112, 58, -152, 4), leaf(52, -134, 68, -138, 3), leaf(19, -142, 28, -154, 3), leaf(56, -144, 48, -156, 3)),
  cut(TAN, 'M24 -104Q30 -120 48 -114Q66 -106 72 -94Q68 -84 50 -88Q28 -88 24 -104z', leaf(28, -108, 10, -106, 5)),
  cut(INK, round(44, -104, 2.5), round(70, -95, 5)),
];
export const loaf = (tint: string = TAN): Art[] => [cut(tint, 'M-34 0Q-44 -34 0 -36Q44 -34 34 0z'), cut('#f2cf96', leaf(-22, -10, -12, -30, 5), leaf(-5, -8, 5, -32, 5), leaf(12, -10, 22, -30, 5))];
export const butter = (): Art[] => [cut(BLUE, round(0, -3, 34, 5)), cut(YELLOW, box(-22, -26, 44, 22)), cut('#ffe48a', 'M-22 -26L-14 -36H30L22 -26z'), ...flower(0, -15, 8, ORANGE, WHITE, 6)];
export const boot = (tint: string = INK): Art[] => [cut(WHITE, box(-8, -84, 15, 46)), cut(RED, box(-8, -80, 15, 6), box(-8, -66, 15, 6), box(-8, -52, 15, 6)), cut(tint, 'M-12 -44H11V-20Q26 -20 28 -4H-12z'), cut(INK, box(-13, -5, 42, 5)), cut(YELLOW, box(-14, -46, 27, 6))];
/** Somebody’s, upside down. */
export const boots = (tint: string = INK): Art[] => [put([put(boot(tint), 0, 0, { turn: 176 })], -15, -88, { name: 'kick' }), put([put(boot(tint), 0, 0, { turn: 186, way: -1 })], 15, -88, { name: 'kick late' })];
export const drift = (wide = 1): Art[] => [cut(SHADE, `M${-70 * wide} 6Q${-50 * wide} -30 ${-10 * wide} -30Q${50 * wide} -34 ${70 * wide} 6z`), cut(WHITE, `M${-64 * wide} 8Q${-40 * wide} -20 ${-6 * wide} -20Q${46 * wide} -22 ${62 * wide} 8z`)];
export const flames = (): Art[] => [
  put([cut(RED, 'M-26 0Q-38 -34 -14 -50Q-14 -34 -4 -38Q-10 -66 10 -84Q8 -60 22 -48Q36 -28 24 0z'), cut(ORANGE, 'M-17 0Q-24 -24 -8 -34Q-4 -22 4 -30Q4 -46 10 -54Q10 -40 16 -30Q24 -16 16 0z'), cut(YELLOW, leaf(0, 0, 3, -30, 13))], 0, 0, { name: 'flicker' }),
];
export const brazier = (lit: boolean): Art[] => [
  ...(lit ? [put(flames(), 0, -48)] : [put(drift(0.45), 0, -46, { size: 0.9 })]),
  cut(INK, 'M-32 -52H32L22 -20H-22z', leaf(-20, -22, -28, 0, 4), leaf(20, -22, 28, 0, 4)),
  cut(lit ? ORANGE : GREY, leaf(-14, -45, -12, -26, 4), leaf(0, -45, 0, -25, 4), leaf(14, -45, 12, -26, 4)),
];
export const barrel = (): Art[] => [
  cut(BROWN, 'M-34 0Q-46 -36 -34 -72H34Q46 -36 34 0z'),
  cut(TAN, leaf(-18, -4, -18, -68, -7), leaf(0, -4, 0, -68, 5), leaf(18, -4, 18, -68, 7)),
  cut(YELLOW, box(-39, -56, 78, 6), box(-39, -20, 78, 6)),
  cut(RED, round(-12, -80, 9), round(4, -82, 10), round(19, -79, 8)),
  cut(GREEN, leaf(-12, -88, -4, -96, 3), leaf(5, -91, 14, -99, 3)),
];
export const cup = (): Art[] => [cut(GREY, leaf(-8, -52, -4, -80, -6), leaf(6, -52, 12, -84, 6)), cut(RED, 'M-26 -46H26L20 0H-20z', 'M24 -40Q46 -40 42 -22Q38 -8 20 -10V-16Q34 -16 34 -26Q34 -34 24 -32z'), cut(TAN, round(0, -46, 26, 5)), ...flower(0, -22, 12, YELLOW, WHITE, 8)];
export const heap = (many = 7): Art[] => {
  const spots = [[-34, -12], [0, -12], [34, -12], [-18, -32], [17, -32], [0, -51], [54, -9]] as const;
  return spots.slice(0, many).map(([x, y], i) => put([cut(i % 2 ? '#e8c37a' : '#d9ab5c', round(0, 0, 19, 14)), cut(BROWN, round(-6, -3, 1.6), round(5, 4, 1.6), round(8, -4, 1.3))], x, y, { turn: i * 23 }));
};
export const window = (open: boolean, inside: readonly Art[] = [], glow: string = YELLOW): Art[] => [
  cut(INK, box(-46, -104, 92, 104)),
  cut(open ? glow : PLUM, box(-40, -98, 80, 92)),
  ...(open ? inside : []),
  ...(open
    ? [cut(GREEN, 'M-46 -104L-78 -112V6L-46 0z', 'M46 -104L78 -112V6L46 0z'), cut(YELLOW, leaf(-62, -88, -62, -18, 9), leaf(62, -88, 62, -18, 9))]
    : [cut(GREEN, box(-42, -100, 41, 96), box(1, -100, 41, 96)), cut(YELLOW, leaf(-21, -90, -21, -14, 11), leaf(21, -90, 21, -14, 11)), cut(RED, round(-21, -52, 6), round(21, -52, 6)), cut(INK, box(-26, -56, 52, 7))]),
  cut(WHITE, scallops(-54, -106, 108, 7, 6, 8)),
];
export const cat = (asleep: boolean): Art[] =>
  asleep
    ? [cut(ORANGE, 'M-44 0Q-48 -36 -4 -36Q40 -36 40 0z', round(26, -14, 17, 15), 'M14 -24L16 -40L26 -28zM28 -28L40 -38L40 -20z'), cut(RED, leaf(-34, -8, -10, -34, 5), leaf(-18, -6, 2, -34, 5)), cut(INK, leaf(16, -14, 24, -14, 3), leaf(29, -14, 37, -14, 3)), cut(ORANGE, leaf(-42, -3, 24, 0, 6))]
    : [cut(ORANGE, 'M-22 0Q-26 -44 0 -46Q26 -44 22 0z', round(0, -52, 19, 17), 'M-18 -58L-16 -78L-4 -66zM18 -58L16 -78L4 -66z'), cut(INK, round(-7, -54, 2.6), round(7, -54, 2.6), leaf(-4, -46, 4, -46, 3))];
const FENCE = (wide: number): string => {
  let d = box(-wide / 2, -44, wide, 6) + box(-wide / 2, -22, wide, 6);
  const many = Math.round(wide / 22);
  for (let i = 0; i <= many; i++) {
    const x = -wide / 2 + (i * wide) / many;
    d += `M${x - 4} 0V-52L${x} -60L${x + 4} -52V0z`;
  }
  return d;
};
export const fence = (wide: number, tint: string = RED): Cut => cut(tint, FENCE(wide));
export const tree = (tint: string = GREEN): Art[] => [
  cut(BROWN, box(-6, -20, 12, 20)),
  cut(tint, teeth(-52, -24, 104, 9, 12, 2), 'M-52 -26L0 -96L52 -26z', 'M-40 -66L0 -132L40 -66z', teeth(-40, -64, 80, 7, 10, 2), 'M-28 -106L0 -168L28 -106z', teeth(-28, -104, 56, 5, 9, 2)),
  cut(WHITE, leaf(-30, -42, 0, -58, 4), leaf(30, -42, 0, -58, 4), leaf(-22, -80, 0, -94, 4), leaf(22, -80, 0, -94, 4), leaf(-13, -120, 0, -132, 3), leaf(13, -120, 0, -132, 3)),
];
export const house = (wall: string, trim: string, lit = true): Art[] => [
  cut(wall, box(-60, -80, 120, 80)),
  cut(INK, 'M-74 -76L0 -138L74 -76z'),
  cut(WHITE, 'M-80 -74L0 -146L80 -74L66 -74L0 -130L-66 -74z', scallops(-66, -80, 132, 8, 5, 4)),
  ...flower(0, -98, 13, trim, WHITE, 8),
  cut(trim, box(-12, -42, 24, 42)),
  cut(lit ? YELLOW : INK, box(-46, -52, 22, 24), box(24, -52, 22, 24)),
  cut(wall, box(-36, -52, 2, 24), box(34, -52, 2, 24), box(-46, -41, 22, 2), box(24, -41, 22, 2)),
];
export const smokestack = (): Art[] => [cut(RED, box(-16, -60, 32, 60)), cut(INK, box(-20, -66, 40, 10)), cut(WHITE, scallops(-22, -66, 44, 4, 5, 5)), cut(ORANGE, box(-12, -44, 10, 5), box(2, -32, 10, 5), box(-12, -20, 10, 5))];
export const snowman = (): Art[] => [cut(WHITE, round(0, -30, 34, 31), round(0, -80, 23)), cut(INK, round(-7, -84, 2.6), round(7, -84, 2.6), box(-14, -126, 28, 26), box(-22, -102, 44, 5)), cut(ORANGE, leaf(0, -78, 22, -74, 4)), cut(RED, scallops(-20, -62, 40, 5, 4, 5)), cut(BLUE, round(0, -42, 3), round(0, -28, 3), round(0, -14, 3))];
export const sledge = (): Art[] => [cut(RED, box(-50, -26, 96, 9)), cut(BROWN, 'M-56 -4H50Q70 -6 62 -28Q56 -36 50 -28Q58 -12 44 -11H-56z', box(-36, -20, 7, 12), box(26, -20, 7, 12)), cut(YELLOW, leaf(-40, -21, 0, -21, 4), leaf(0, -21, 40, -21, 4))];
export const oven = (open: boolean, inside: readonly Art[] = [], tint: string = BLUE): Art[] => [
  cut(tint, 'M-120 0V-190Q-120 -230 -80 -230H80Q120 -230 120 -190V0z'),
  cut(WHITE, scallops(-112, -206, 224, 12, 7, 6)),
  ...flower(-94, -120, 17, YELLOW, RED), ...flower(94, -120, 17, YELLOW, RED), ...flower(-94, -60, 17, PINK, WHITE), ...flower(94, -60, 17, PINK, WHITE),
  cut(INK, 'M-72 -20V-110Q-72 -172 0 -172Q72 -172 72 -110V-20z'),
  ...(open ? [...inside, cut(GREY, 'M-78 -20H78L92 -4H-92z')] : [cut(GREY, 'M-64 -26V-108Q-64 -164 0 -164Q64 -164 64 -108V-26z'), cut(INK, box(-26, -96, 52, 8)), ...flower(0, -130, 14, tint, WHITE)]),
];
export const potatoesIn = (): Art[] => [put(heap(6), 0, -24)];
export const cradle = (asleep: boolean): Art[] => [
  cut(SKINS[1], round(24, -62, 17)),
  cut(PINK, 'M4 -60Q6 -84 26 -82Q46 -80 42 -58Q34 -72 24 -72Q12 -72 4 -60z'),
  cut(INK, ...(asleep ? [leaf(14, -62, 22, -62, -3), leaf(27, -62, 35, -62, -3)] : [round(18, -63, 2.6), round(31, -63, 2.6)])),
  cut('#a62a1d', asleep ? round(25, -54, 2) : round(25, -53, 5)),
  cut(WHITE, 'M-52 -52Q-20 -72 12 -50L10 -40H-52z'),
  cut(BLUE, 'M-62 -58Q-52 -14 -40 -12H40Q52 -14 60 -58Q30 -42 0 -42Q-32 -42 -62 -58z'),
  cut(YELLOW, leaf(-34, -28, 0, -28, 7), leaf(34, -28, 0, -28, 7)),
  cut(RED, round(0, -28, 6)),
  cut(BROWN, 'M-60 -10Q0 14 60 -10L52 -14Q0 4 -52 -14z'),
];
export const bed = (up: boolean): Art[] => [
  cut(RED, box(-104, -112, 10, 112), box(94, -70, 10, 70), box(-104, -36, 208, 14)),
  cut(YELLOW, round(-99, -114, 9), round(99, -72, 9)),
  cut(WHITE, 'M-92 -58Q-60 -74 -40 -54V-36H-92z'),
  ...(up ? [put(person('small', 'up'), -14, -34, { size: 0.72, name: 'bounce' })] : [cut(LOOKS.small.hair, round(-62, -62, 17)), cut(SKINS[2], round(-60, -58, 14)), cut(INK, leaf(-68, -58, -62, -58, -3), leaf(-57, -58, -51, -58, -3))]),
  cut(PLUM, 'M-46 -58Q20 -78 92 -52V-30H-46z'),
  cut(PINK, scallops(-46, -30, 138, 8, 6, 3)),
  cut(YELLOW, leaf(-24, -46, 10, -50, 6), leaf(50, -46, 14, -50, 6)),
];
export const slate = (inside: readonly Art[]): Art[] => [cut(BROWN, box(-52, -88, 104, 80)), cut(INK, box(-45, -81, 90, 66)), ...inside];
export const hand = (): Art[] => [cut(BLUE, box(-46, -44, 26, 34)), cut(WHITE, scallops(-24, -44, 6, 1, 0, 0), box(-22, -46, 8, 38)), cut(SKINS[1], 'M-14 -42Q0 -52 12 -42H44Q50 -38 44 -32H14L16 -12Q0 -4 -14 -12z')];
const note = (tint: string): Art[] => [cut(tint, round(-12, -10, 12, 9), box(-4, -62, 5, 52), 'M-4 -62Q26 -60 24 -34Q16 -48 -4 -46z')];

/** What’s in the notebook, drawn on a square 120 across. */
export function drawing(word: Word): Art[] {
  const child = put(person('small'), 0, 52, { size: 0.68 });
  const zed = (x: number, y: number, s: number): Cut => cut(PLUM, `M${x} ${y}h${s}v${s * 0.25}l${-s * 0.6} ${s * 0.5}h${s * 0.6}v${s * 0.25}h${-s}v${-s * 0.25}l${s * 0.6} ${-s * 0.5}h${-s * 0.6}z`);
  switch (word) {
    case 'nowell':
      return [cut(BLUE, box(-52, -52, 104, 104)), ...[[-30, -30, 11], [6, -36, 8], [34, -20, 11], [-10, -8, 10], [22, 8, 8], [-36, 10, 8]].flatMap(([x, y, r]) => flower(x!, y!, r!, WHITE, WHITE)), cut(WHITE, 'M-52 26Q-20 12 8 28Q30 38 52 24V52H-52z')];
    case 'hey':
      return [cut(YELLOW, 'M6 -8L52 -40V24z'), put(hand(), -4, 22, { size: 1.1 })];
    case 'nonny':
      return [put(goat(PINK), -8, 46)];
    case 'fa':
      return [cut(GREY, 'M-34 -12H34L26 34H-26z', round(0, -12, 34, 8)), cut(INK, round(0, -12, 28, 5)), cut(RED, 'M-50 -44L-40 -52L50 42L40 50z', 'M50 -44L40 -52L-50 42L-40 50z')];
    case 'ding':
      return [put(window(true), 0, 48, { size: 0.72 })];
    case 'dong':
      return [put(window(false), 0, 48, { size: 0.86 })];
    case 'pan':
      return [put(loaf(), 0, 24, { size: 1.35 })];
    case 'pat':
      return [put(butter(), 0, 24, { size: 1.35 })];
    case 'tra':
      return [put(hand(), -14, 40, { size: 0.95 }), put(hand(), 14, 14, { size: 0.95, way: -1 }), ...flower(2, -30, 20, PINK, YELLOW, 8)];
    case 'ho':
      return [put(boots(), 0, 40, { size: 0.95 }), put(drift(0.75), 0, 46)];
    case 'la':
      return [put(note(PINK), -20, 38), put(note(BLUE), 24, 12, { size: 0.9 })];
    case 'fum':
      return [put(flames(), 0, 44, { size: 1.05 })];
    case 'wassail':
      return [put(cup(), -6, 44, { size: 1.1 })];
    case 'lully':
      return [put(cat(true), 0, 46, { size: 1.1 }), zed(8, -22, 14), zed(26, -46, 20)];
    case 'lullay':
      return [child];
    case 'gloria':
      return [put(goose(), -4, 52, { size: 0.86 })];
    case 'hosanna':
      return [put(heap(6), 0, 36)];
    case 'in':
      return [cut(TAN, 'M-44 -4H44L36 48H-36z'), cut(BROWN, box(-48, -10, 96, 10)), cut(RED, 'M-7 -52H7V-32H20L0 -8L-20 -32H-7z')];
    default:
      return [put(oven(true, [cut(ORANGE, leaf(-50, -26, 50, -26, 22))]), 0, 52, { size: 0.45 })];
  }
}
