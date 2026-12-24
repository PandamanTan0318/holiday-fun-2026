import { PAPER, cut, disc, frond, line, star, type Pen, type Point } from './scissors';

export interface Look {
  readonly robe: string;
  readonly trim: string;
  readonly skin: string;
  readonly hair: string;
  readonly wings: string;
  readonly style: 'bun' | 'curls' | 'bob' | 'flat' | 'none';
}
/** The one in yellow. */
export const YOU: Look = { robe: PAPER.yellow, trim: PAPER.orange, skin: '#b8703f', hair: PAPER.black, wings: PAPER.cream, style: 'curls' };
export const HOST: readonly Look[] = [
  { robe: PAPER.magenta, trim: PAPER.pink, skin: '#f0c19a', hair: PAPER.orange, wings: PAPER.lilac, style: 'bun' },
  { robe: PAPER.green, trim: PAPER.lime, skin: '#7c4a2b', hair: PAPER.black, wings: PAPER.cream, style: 'flat' },
  { robe: PAPER.orange, trim: PAPER.cream, skin: '#e3a877', hair: PAPER.brown, wings: PAPER.sky, style: 'bob' },
  { robe: PAPER.violet, trim: PAPER.lilac, skin: '#5d3420', hair: PAPER.cream, wings: PAPER.pink, style: 'curls' },
  { robe: PAPER.red, trim: PAPER.yellow, skin: '#f6d3b3', hair: PAPER.black, wings: PAPER.cream, style: 'none' },
];

export interface Pose {
  readonly x: number;
  readonly y: number;
  readonly size?: number;
  /** Down by this much, squashing. */
  readonly dip?: number;
  readonly lean?: number;
  /** Hands, from the middle of the feet. */
  readonly left?: Point | null;
  readonly right?: Point | null;
  /** 0 is a smile, up to 1 wide open. */
  readonly mouth?: number;
  readonly cross?: boolean;
  readonly shut?: boolean;
  /** Which way the eyes look, from -1 to 1. */
  readonly glance?: number;
  readonly flap?: number;
  /** Feet, drawn below a shorter robe. */
  readonly feet?: readonly [left: number, right: number];
  /** Drawn between the body and the arms. */
  readonly holding?: (pen: Pen) => void;
  /** Drawn over everything. */
  readonly over?: (pen: Pen) => void;
}

function arm(pen: Pen, look: Look, from: Point, to: Point, bend: number): void {
  const elbow: Point = [(from[0] + to[0]) / 2 + bend, (from[1] + to[1]) / 2 + Math.abs(bend) * 0.7];
  line(pen, '#0b082333', 17, [[from[0] + 2, from[1] + 4], [elbow[0] + 2, elbow[1] + 4], [to[0] + 2, to[1] + 4]]);
  line(pen, look.robe, 17, [from, elbow, to]);
  line(pen, look.trim, 17, [[to[0] * 0.86 + elbow[0] * 0.14, to[1] * 0.86 + elbow[1] * 0.14], to]);
  disc(pen, look.skin, to[0], to[1], 10.5, 10.5, 0);
}

/** An angel, about 230 tall, standing at `x`, `y`. */
export function angel(pen: Pen, look: Look, pose: Pose): void {
  const { x, y, size = 1, dip = 0, lean = 0, left = [-58, -78], right = [58, -78], mouth = 0, glance = 0, flap = 0, feet } = pose;
  pen.save();
  pen.translate(x, y);
  pen.scale(size, size);
  if (feet)
    for (const [side, up] of [[-1, feet[0]], [1, feet[1]]] as const) {
      line(pen, look.skin, 11, [[side * 17, -44], [side * 19 + up * 8, -8 - up * 30]]);
      cut(pen, PAPER.black, [[side * 19 + up * 8 - 11, -14 - up * 30], [side * 19 + up * 8 + 8, -13 - up * 30], [side * 19 + up * 8 + 24, -3 - up * 30], [side * 19 + up * 8 + 20, 2 - up * 30], [side * 19 + up * 8 - 11, 2 - up * 30]], 2);
    }
  pen.rotate(lean);
  pen.translate(0, dip);
  const up = 1 - dip / 170;
  pen.scale(1 + dip / 260, up);

  for (const side of [-1, 1]) {
    pen.save();
    pen.scale(side, 1);
    frond(pen, look.wings, 12, -104, -0.62 - flap * 0.5, 104, 4, 36);
    pen.restore();
  }
  const hem = feet ? -34 : 0;
  cut(pen, look.robe, [[-20, -138], [0, -143], [20, -138], [33, -96], [44, -52 + hem * 0.3], [55, hem - 5], [38, hem], [19, hem - 7], [0, hem + 1], [-19, hem - 7], [-38, hem], [-55, hem - 5], [-44, -52 + hem * 0.3], [-33, -96]]);
  star(pen, look.trim, -14, -66 + hem * 0.3, 8, 0.2, 5, 0);
  star(pen, look.trim, 17, -42 + hem * 0.4, 7, 0.7, 5, 0);
  star(pen, look.trim, 12, -94, 6, 0, 5, 0);
  pose.holding?.(pen);

  // The head.
  if (look.style === 'bob') cut(pen, look.hair, [[-38, -178], [-22, -209], [6, -212], [32, -198], [40, -170], [36, -142], [20, -146], [-20, -146], [-37, -140]]);
  if (look.style === 'curls') for (const [cx, cy, r] of [[-31, -176, 15], [-24, -196, 16], [-4, -206, 17], [18, -201, 16], [31, -182, 15]] as const) disc(pen, look.hair, cx, cy, r, r, 3);
  if (look.style === 'bun') disc(pen, look.hair, 3, -214, 15, 14);
  disc(pen, look.skin, 0, -170, 31, 33);
  if (look.style === 'bun' || look.style === 'bob') cut(pen, look.hair, [[-32, -172], [-28, -198], [-4, -207], [22, -200], [33, -174], [18, -188], [-2, -190], [-18, -184]], 0);
  if (look.style === 'flat') cut(pen, look.hair, [[-33, -176], [-32, -205], [-8, -212], [28, -208], [33, -178], [24, -190], [-20, -190]], 0);
  if (look.style === 'curls') cut(pen, look.hair, [[-30, -180], [-20, -200], [4, -204], [24, -196], [30, -181], [14, -190], [-8, -188]], 0);

  const gx = glance * 5;
  if (pose.shut) for (const ex of [-12, 12]) line(pen, PAPER.black, 3.4, [[ex - 6, -170], [ex, -167], [ex + 6, -170]]);
  else
    for (const ex of [-12, 12]) {
      disc(pen, PAPER.cream, ex, -171, 7.5, 8.5, 0);
      disc(pen, PAPER.black, ex + gx * 0.7, -170, 4.4, 5.2, 0);
    }
  if (pose.cross) {
    line(pen, PAPER.black, 3.6, [[-20, -184], [-7, -180]]);
    line(pen, PAPER.black, 3.6, [[20, -184], [7, -180]]);
  }
  disc(pen, '#e2453a55', -21, -158, 6, 5, 0);
  disc(pen, '#e2453a55', 21, -158, 6, 5, 0);
  if (mouth > 0.05) disc(pen, '#5c1022', gx, -151, 6 + mouth * 5, 2 + mouth * 9, 0);
  else {
    pen.beginPath();
    pen.arc(gx, pose.cross ? -145 : -158, 9, pose.cross ? 1.2 * Math.PI : 0.2 * Math.PI, pose.cross ? 1.8 * Math.PI : 0.8 * Math.PI);
    pen.strokeStyle = PAPER.black;
    pen.lineWidth = 3.2;
    pen.lineCap = 'round';
    pen.stroke();
  }
  // The halo.
  pen.beginPath();
  pen.ellipse(0, look.style === 'bun' ? -238 : -224, 27, 8, -0.08, 0, Math.PI * 2);
  pen.lineWidth = 7;
  pen.strokeStyle = '#0b082333';
  pen.stroke();
  pen.lineWidth = 6;
  pen.strokeStyle = look.robe === PAPER.yellow ? PAPER.cream : PAPER.yellow;
  pen.stroke();

  if (left) arm(pen, look, [-24, -124], left, -13);
  if (right) arm(pen, look, [24, -124], right, 13);
  pose.over?.(pen);
  pen.restore();
}

/** The front row of the stalls, from behind. */
export function sheep(pen: Pen, x: number, y: number, size: number, clapping: number, nod: number): void {
  pen.save();
  pen.translate(x, y + nod);
  pen.scale(size, size);
  for (const side of [-1, 1]) {
    const reach = 58 - clapping * 50;
    line(pen, PAPER.black, 13, [[side * 56, -14], [side * (reach + 16), -76], [side * reach, -112]]);
  }
  cut(pen, PAPER.cream, [[-78, 190], [-72, 0], [-54, -34], [-30, -46], [0, -52], [30, -46], [54, -34], [72, 0], [78, 190]]);
  for (const side of [-1, 1]) cut(pen, PAPER.black, [[side * 26, -78], [side * 50, -76], [side * 60, -58], [side * 48, -52], [side * 28, -62]], 2);
  cut(pen, PAPER.cream, [[-30, -46], [-37, -66], [-24, -86], [0, -94], [24, -86], [37, -66], [30, -46], [0, -38]]);
  pen.restore();
}
