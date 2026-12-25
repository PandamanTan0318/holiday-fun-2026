import { building, type Sort } from './buildings';
import { COWSHED, DEEP, dice, opensIn, ROCK, SHED, TREE, WIDE, type Plot } from './plan';

export type Pen = CanvasRenderingContext2D;
/** Half a plot across, half a plot down, and how far up a plot’s width is, in units. */
export const TW = 40;
export const TH = 21;
const TZ = 44;
export const SORT_COLOURS: Readonly<Record<Sort, string>> = { homes: '#e4692b', shops: '#e6a52c', green: '#7b8f38', public: '#2f7f79', roads: '#6d6a78' };
const CARD = '#efe2c4';
const SAND = '#e8cf9d';
const CONCRETE = '#cfc6b6';
const BROWN = '#7a4a2a';
const RED = '#c8452d';
const TEAL = '#2f7f79';
const MUSTARD = '#e6a52c';
const LEAF = '#7b8f38';
const DARK = '#4a3a3a';
const GLASS = '#5d8f96';
const LIT = '#ffd978';

type Point = readonly [x: number, y: number, z: number];
const project = ([x, y, z]: Point): readonly [number, number] => [(x - y) * TW, (x + y) * TH - z * TZ];
/** The middle of a plot, on the ground. */
export const centre = (at: number): readonly [number, number] => project([(at % WIDE) + 0.5, Math.floor(at / WIDE) + 0.5, 0]);
export const REACH = { left: -DEEP * TW, right: WIDE * TW, top: -96, bottom: (WIDE + DEEP) * TH + 26 } as const;

const parts = (hex: string): number[] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const known = new Map<string, string>();
export function mix(from: string, to: string, part: number): string {
  const key = `${from}${to}${part.toFixed(2)}`;
  let made = known.get(key);
  if (!made) {
    const [a, b] = [parts(from), parts(to)];
    made = `#${a.map((each, i) => Math.round(each + (b[i]! - each) * part).toString(16).padStart(2, '0')).join('')}`;
    known.set(key, made);
  }
  return made;
}

/** Card and glue. Everything on the model’s made with one of these, standing at a corner of its plot. */
class Kit {
  constructor(
    private readonly pen: Pen,
    private readonly x: number,
    private readonly y: number,
    /** 0 is the middle of the day, and 1 is the middle of the night. */
    private readonly dusk: number,
    private readonly rise = 1,
  ) {}
  private tint(colour: string, shade = 0): string {
    return mix(mix(colour, '#3a2430', shade), '#1b2458', this.dusk * 0.66);
  }
  private face(points: readonly Point[], colour: string): void {
    const { pen } = this;
    pen.beginPath();
    for (const [x, y, z] of points) pen.lineTo(...project([this.x + x, this.y + y, z * this.rise]));
    pen.closePath();
    pen.fillStyle = colour;
    pen.fill();
  }
  flat(x0: number, y0: number, x1: number, y1: number, colour: string, z = 0): this {
    this.face([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], this.tint(colour));
    return this;
  }
  box(x0: number, y0: number, x1: number, y1: number, z0: number, z1: number, colour: string, top = colour): this {
    this.face([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], this.tint(colour, 0.14));
    this.face([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], this.tint(colour, 0.34));
    this.face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], this.tint(top));
    return this;
  }
  /** Windows, on the two sides of a box you can see. They light up. */
  windows(x0: number, y0: number, x1: number, y1: number, z0: number, z1: number, across: number, up: number, colour = GLASS): this {
    const on = mix(colour, LIT, Math.min(1, this.dusk * 1.3));
    const [w, h] = [1 / across, (z1 - z0) / up];
    for (let j = 0; j < up; j += 1) {
      for (let i = 0; i < across; i += 1) {
        const lit = this.dusk < 0.3 || (i * 7 + j * 5 + Math.floor(x0 * 10)) % 4 ? on : this.tint(colour, 0.3);
        const [a, b] = [(i + 0.22) * w, (i + 0.78) * w];
        const [c, d] = [z0 + (j + 0.25) * h, z0 + (j + 0.78) * h];
        this.face([[x0 + a * (x1 - x0), y1, c], [x0 + b * (x1 - x0), y1, c], [x0 + b * (x1 - x0), y1, d], [x0 + a * (x1 - x0), y1, d]], lit);
        this.face([[x1, y0 + a * (y1 - y0), c], [x1, y0 + b * (y1 - y0), c], [x1, y0 + b * (y1 - y0), d], [x1, y0 + a * (y1 - y0), d]], mix(lit, '#3a2430', this.dusk > 0.5 ? 0 : 0.2));
      }
    }
    return this;
  }
  /** A roof with a ridge along it. */
  roof(x0: number, y0: number, x1: number, y1: number, z: number, high: number, colour: string): this {
    const middle = (y0 + y1) / 2;
    this.face([[x0, y0, z], [x1, y0, z], [x1, middle, z + high], [x0, middle, z + high]], this.tint(colour, 0.25));
    this.face([[x0, y1, z], [x1, y1, z], [x1, middle, z + high], [x0, middle, z + high]], this.tint(colour));
    this.face([[x1, y0, z], [x1, y1, z], [x1, middle, z + high]], this.tint(colour, 0.4));
    return this;
  }
  drum(x: number, y: number, round: number, z0: number, z1: number, colour: string, top = colour): this {
    const { pen } = this;
    const [cx, low] = project([this.x + x, this.y + y, z0 * this.rise]);
    const [, high] = project([this.x + x, this.y + y, z1 * this.rise]);
    const [w, h] = [round * TW * 1.41, round * TH * 1.41];
    pen.fillStyle = this.tint(colour, 0.2);
    pen.beginPath();
    pen.ellipse(cx, low, w, h, 0, 0, Math.PI);
    pen.ellipse(cx, high, w, h, 0, Math.PI, 0, true);
    pen.fill();
    pen.beginPath();
    pen.ellipse(cx, high, w, h, 0, 0, 7);
    pen.fillStyle = this.tint(top);
    pen.fill();
    return this;
  }
  dome(x: number, y: number, round: number, z: number, colour: string): this {
    const { pen } = this;
    const [cx, cy] = project([this.x + x, this.y + y, z * this.rise]);
    const [w, h] = [round * TW * 1.41, round * TH * 1.41];
    for (const [fill, dx, part] of [[this.tint(colour, 0.22), 0, 1], [this.tint(colour), -w * 0.18, 0.72]] as const) {
      pen.beginPath();
      pen.ellipse(cx + dx, cy, w * part, w * part, 0, Math.PI, 0);
      if (part === 1) pen.ellipse(cx, cy, w, h, 0, 0, Math.PI);
      pen.fillStyle = fill;
      pen.fill();
    }
    return this;
  }
  tree(x: number, y: number, size = 1, colour = LEAF): this {
    const { pen } = this;
    const [cx, cy] = project([this.x + x, this.y + y, 0]);
    const s = size * this.rise;
    pen.fillStyle = this.tint('#3a2430', 0.2);
    const solid = pen.globalAlpha;
    pen.globalAlpha = solid * 0.25;
    pen.beginPath();
    pen.ellipse(cx + 3 * s, cy, 8 * s, 4 * s, 0, 0, 7);
    pen.fill();
    pen.globalAlpha = solid;
    pen.fillStyle = this.tint(BROWN);
    pen.fillRect(cx - 1.3 * s, cy - 10 * s, 2.6 * s, 10 * s);
    for (const [dx, dy, r, shade] of [[0, -15, 8, 0.24], [-2.4, -17, 5.6, 0]] as const) {
      pen.beginPath();
      pen.arc(cx + dx * s, cy + dy * s, r * s, 0, 7);
      pen.fillStyle = this.tint(colour, shade);
      pen.fill();
    }
    return this;
  }
  /** Somebody, or something, no bigger than a peg. */
  peg(x: number, y: number, colour: string, size = 1, z = 0, head = '#a86f48'): this {
    const { pen } = this;
    const [cx, cy] = project([this.x + x, this.y + y, z * this.rise]);
    pen.fillStyle = this.tint(colour);
    pen.beginPath();
    pen.moveTo(cx - 2.6 * size, cy);
    pen.lineTo(cx - 1.4 * size, cy - 7 * size);
    pen.lineTo(cx + 1.4 * size, cy - 7 * size);
    pen.lineTo(cx + 2.6 * size, cy);
    pen.fill();
    pen.beginPath();
    pen.arc(cx, cy - 8.6 * size, 2.2 * size, 0, 7);
    pen.fillStyle = this.tint(head);
    pen.fill();
    return this;
  }
  beast(x: number, y: number, colour: string, kind: 'sheep' | 'camel' | 'donkey', way = 1): this {
    const { pen } = this;
    const [cx, cy] = project([this.x + x, this.y + y, 0]);
    pen.save();
    pen.translate(cx, cy);
    pen.scale(way, 1);
    pen.fillStyle = this.tint(kind === 'sheep' ? DARK : colour, kind === 'sheep' ? 0 : 0.25);
    const long = kind === 'sheep' ? 3 : 7;
    for (const at of [-3.4, -1.6, 1.4, 3.2]) pen.fillRect(at - 0.6, -long, 1.3, long);
    pen.fillStyle = this.tint(colour);
    pen.beginPath();
    pen.ellipse(0, -long - 1.6, 5.2, kind === 'sheep' ? 3.6 : 2.8, 0, 0, 7);
    if (kind === 'camel') pen.ellipse(-0.6, -long - 4.4, 2.6, 2.6, 0, 0, 7);
    pen.fill();
    pen.lineWidth = 2;
    pen.lineCap = 'round';
    pen.strokeStyle = this.tint(kind === 'sheep' ? DARK : colour);
    pen.beginPath();
    pen.moveTo(4, -long - 2);
    if (kind === 'sheep') pen.lineTo(6.4, -long - 3);
    else pen.quadraticCurveTo(7.4, -long - 2, 7, -long - (kind === 'camel' ? 8 : 6));
    if (kind !== 'sheep') pen.lineTo(9.6, -long - (kind === 'camel' ? 7.6 : 5));
    if (kind === 'donkey') {
      pen.moveTo(7, -long - 6);
      pen.lineTo(6.4, -long - 9.4);
    }
    pen.stroke();
    pen.restore();
    return this;
  }
  sign(x: number, y: number, z: number, words: string, colour: string, ink = '#fff8e6'): this {
    const { pen } = this;
    const [cx, cy] = project([this.x + x, this.y + y, z * this.rise]);
    pen.save();
    pen.transform(1, TH / TW, 0, 1, cx, cy);
    pen.font = '800 7px Archivo, sans-serif';
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    const w = pen.measureText(words).width + 6;
    pen.fillStyle = this.dusk > 0.4 ? colour : this.tint(colour);
    pen.fillRect(-w / 2, -5, w, 10);
    pen.fillStyle = ink;
    pen.fillText(words, 0, 0.6);
    pen.restore();
    return this;
  }
  road(x0: number, y0: number, x1: number, y1: number): this {
    return this.flat(x0, y0, x1, y1, '#8d8791');
  }
}

const DRAWN: Readonly<Record<string, (kit: Kit) => void>> = {
  terrace: (kit) => {
    kit.flat(0.06, 0.06, 0.94, 0.94, '#a9a856');
    for (const [y, colour] of [[0.14, RED], [0.56, MUSTARD]] as const) {
      kit.box(0.1, y, 0.9, y + 0.28, 0, 0.34, CARD).windows(0.1, y, 0.9, y + 0.28, 0.04, 0.32, 4, 2).roof(0.1, y, 0.9, y + 0.28, 0.34, 0.16, colour);
      for (const x of [0.22, 0.48, 0.74]) kit.box(x, y + 0.1, x + 0.06, y + 0.16, 0.42, 0.58, BROWN);
    }
  },
  tower: (kit) => {
    kit.flat(0.06, 0.06, 0.94, 0.94, '#b8b56a').tree(0.12, 0.12, 0.7);
    for (const z of [0, 0.5, 1]) kit.box(0.22, 0.22, 0.78, 0.78, z, z + 0.45, CONCRETE).windows(0.22, 0.22, 0.78, 0.78, z + 0.02, z + 0.44, 4, 3).box(0.2, 0.2, 0.8, 0.8, z + 0.45, z + 0.5, '#e4692b', z ? CONCRETE : '#e4692b');
    kit.box(0.4, 0.4, 0.6, 0.6, 1.5, 1.62, BROWN).tree(0.12, 0.88, 0.7).tree(0.88, 0.12, 0.7);
  },
  bungalow: (kit) => {
    kit.flat(0.06, 0.06, 0.94, 0.94, '#a9b45c');
    for (const [x, y] of [[0.1, 0.12], [0.56, 0.12], [0.1, 0.58], [0.56, 0.58]] as const) kit.box(x, y, x + 0.32, y + 0.26, 0, 0.17, CARD).windows(x, y, x + 0.32, y + 0.26, 0.02, 0.17, 2, 1).roof(x - 0.02, y - 0.02, x + 0.34, y + 0.28, 0.17, 0.13, '#b4552f');
    kit.tree(0.5, 0.5, 0.5);
  },
  inn: (kit) => {
    kit.flat(0.06, 0.06, 0.94, 0.94, SAND).box(0.14, 0.14, 0.86, 0.6, 0, 0.62, '#f2e8d2').windows(0.14, 0.14, 0.86, 0.6, 0.1, 0.6, 5, 2).box(0.14, 0.6, 0.86, 0.72, 0, 0.18, BROWN).roof(0.11, 0.11, 0.89, 0.63, 0.62, 0.2, '#5f7a72');
    kit.sign(0.5, 0.74, 0.27, 'FULL', RED).peg(0.3, 0.86, TEAL).peg(0.72, 0.88, RED);
  },
  market: (kit) => {
    kit.flat(0.06, 0.06, 0.94, 0.94, '#dcc08a');
    for (const [x, y, colour] of [[0.12, 0.12, RED], [0.56, 0.12, TEAL], [0.12, 0.54, MUSTARD], [0.56, 0.54, '#e4692b']] as const) {
      kit.box(x + 0.02, y + 0.04, x + 0.3, y + 0.24, 0, 0.12, BROWN, '#d9a35c');
      kit.roof(x, y, x + 0.34, y + 0.28, 0.24, 0.1, colour).roof(x + 0.1, y, x + 0.22, y + 0.28, 0.245, 0.1, '#fff4da');
    }
    kit.peg(0.5, 0.5, TEAL).peg(0.5, 0.9, RED).peg(0.9, 0.5, BROWN);
  },
  bakery: (kit) => {
    kit.flat(0.06, 0.06, 0.94, 0.94, SAND).box(0.16, 0.16, 0.84, 0.78, 0, 0.42, '#f0c98a').windows(0.16, 0.16, 0.84, 0.78, 0.08, 0.36, 3, 1).box(0.16, 0.78, 0.84, 0.9, 0.26, 0.3, RED, '#fff4da');
    kit.dome(0.36, 0.42, 0.17, 0.42, '#d98f4e').box(0.64, 0.26, 0.76, 0.38, 0.42, 0.82, BROWN).sign(0.5, 0.92, 0.28, 'BREAD', BROWN);
  },
  fishbar: (kit) => {
    kit.flat(0.06, 0.06, 0.94, 0.94, '#c9c2b4').box(0.14, 0.18, 0.86, 0.76, 0, 0.4, '#e9f0ea').windows(0.14, 0.18, 0.86, 0.76, 0.06, 0.34, 2, 1).box(0.11, 0.15, 0.89, 0.79, 0.4, 0.46, TEAL).box(0.36, 0.44, 0.4, 0.48, 0.46, 0.7, DARK).box(0.62, 0.44, 0.66, 0.48, 0.46, 0.7, DARK);
    kit.sign(0.5, 0.5, 0.78, 'FISH', TEAL).peg(0.7, 0.9, RED);
  },
  school: (kit) => {
    kit.flat(0.06, 0.06, 0.94, 0.94, '#8d8791').flat(0.12, 0.62, 0.5, 0.9, '#a9b45c').box(0.12, 0.12, 0.88, 0.38, 0, 0.42, '#d58a5a').windows(0.12, 0.12, 0.88, 0.38, 0.06, 0.4, 6, 2).box(0.1, 0.1, 0.9, 0.4, 0.42, 0.46, CARD).box(0.6, 0.38, 0.88, 0.66, 0, 0.28, MUSTARD).windows(0.6, 0.38, 0.88, 0.66, 0.05, 0.25, 3, 1);
    kit.box(0.24, 0.2, 0.34, 0.3, 0.46, 0.68, CARD).peg(0.22, 0.74, RED, 0.7).peg(0.34, 0.8, TEAL, 0.7).peg(0.44, 0.7, MUSTARD, 0.7);
  },
  library: (kit) => {
    kit.flat(0.06, 0.06, 0.94, 0.94, SAND).box(0.12, 0.12, 0.88, 0.88, 0, 0.06, CONCRETE).box(0.18, 0.18, 0.82, 0.78, 0.06, 0.5, TEAL).windows(0.18, 0.18, 0.82, 0.78, 0.08, 0.46, 5, 1, '#9cc2b8').box(0.13, 0.13, 0.87, 0.85, 0.5, 0.6, CONCRETE);
    for (const x of [0.18, 0.38, 0.58, 0.78]) kit.box(x, 0.8, x + 0.05, 0.85, 0.06, 0.5, CARD);
  },
  baths: (kit) => {
    kit.flat(0.06, 0.06, 0.94, 0.94, '#e3d9c6').box(0.1, 0.1, 0.9, 0.34, 0, 0.36, '#dfe8e4').windows(0.1, 0.1, 0.9, 0.34, 0.05, 0.32, 6, 1).box(0.08, 0.08, 0.92, 0.36, 0.36, 0.41, TEAL).flat(0.16, 0.46, 0.84, 0.86, '#fff8e6').flat(0.2, 0.5, 0.8, 0.82, '#54aeb0');
    for (const y of [0.6, 0.71]) kit.flat(0.2, y, 0.8, y + 0.012, '#fff8e6');
    kit.peg(0.5, 0.66, '#54aeb0', 0.8).peg(0.88, 0.6, RED, 0.8);
  },
  census: (kit) => {
    kit.flat(0.06, 0.06, 0.94, 0.94, SAND).box(0.14, 0.14, 0.72, 0.72, 0, 0.72, '#b9aea0').windows(0.14, 0.14, 0.72, 0.72, 0.1, 0.7, 5, 4).box(0.11, 0.11, 0.75, 0.75, 0.72, 0.78, BROWN).sign(0.44, 0.76, 0.86, 'QUEUE', DARK);
    [TEAL, RED, MUSTARD, BROWN, LEAF, RED, TEAL].forEach((colour, i) => kit.peg(0.16 + i * 0.12, 0.86, colour, 0.85));
    kit.peg(0.88, 0.7, MUSTARD, 0.85).peg(0.88, 0.56, BROWN, 0.85).peg(0.88, 0.42, RED, 0.85);
  },
  statue: (kit) => {
    kit.flat(0.06, 0.06, 0.94, 0.94, '#d9c79c').flat(0.2, 0.2, 0.8, 0.8, '#b8b56a').box(0.36, 0.36, 0.64, 0.64, 0, 0.36, CONCRETE).box(0.33, 0.33, 0.67, 0.67, 0.36, 0.42, CONCRETE).peg(0.5, 0.5, '#5f8f7e', 2.7, 0.42, '#74a592').drum(0.5, 0.5, 0.05, 1.12, 1.18, MUSTARD).tree(0.16, 0.16, 0.55).tree(0.84, 0.84, 0.55);
  },
  busstation: (kit) => {
    kit.flat(0.04, 0.04, 0.96, 0.96, '#8d8791');
    for (const y of [0.24, 0.62]) {
      for (const x of [0.16, 0.8]) kit.box(x, y + 0.08, x + 0.04, y + 0.12, 0, 0.34, DARK);
      kit.box(0.08, y, 0.92, y + 0.2, 0.34, 0.4, MUSTARD).peg(0.34, y + 0.18, RED, 0.8).peg(0.52, y + 0.18, TEAL, 0.8);
    }
    kit.sign(0.5, 0.94, 0.16, 'SOON', TEAL);
  },
  multistorey: (kit) => {
    kit.flat(0.04, 0.04, 0.96, 0.96, '#8d8791');
    for (let i = 0; i < 4; i += 1) kit.box(0.14, 0.14, 0.86, 0.86, i * 0.24, i * 0.24 + 0.08, DARK).box(0.12, 0.12, 0.88, 0.88, i * 0.24 + 0.12, i * 0.24 + 0.24, CONCRETE);
    kit.sign(0.5, 0.9, 0.18, 'P', TEAL).beast(0.93, 0.6, '#9a8574', 'donkey', -1);
  },
  camels: (kit) => {
    kit.flat(0.04, 0.04, 0.96, 0.96, '#d8bd86');
    for (const x of [0.32, 0.6]) kit.flat(x, 0.1, x + 0.02, 0.6, '#fff8e6');
    kit.box(0.66, 0.68, 0.88, 0.88, 0, 0.26, RED).windows(0.66, 0.68, 0.88, 0.88, 0.08, 0.24, 1, 1);
    kit.beast(0.2, 0.32, '#c98f4e', 'camel').beast(0.48, 0.34, '#b67a3d', 'camel').beast(0.76, 0.32, '#d6a164', 'camel').beast(0.34, 0.74, '#c98f4e', 'camel', -1);
  },
  roundabout: (kit) => {
    kit.flat(0, 0, 1, 1, '#8d8791').drum(0.5, 0.5, 0.31, 0, 0.05, '#fff8e6').drum(0.5, 0.5, 0.27, 0.05, 0.09, LEAF, '#93a548').tree(0.5, 0.5, 0.9);
    for (const [x, y] of [[0.5, 0.05], [0.5, 0.9], [0.05, 0.5], [0.9, 0.5]] as const) kit.flat(x, y, x + 0.05, y + 0.05, '#fff8e6');
    kit.beast(0.86, 0.68, '#9a8574', 'donkey', -1);
  },
  olives: (kit) => {
    kit.flat(0.04, 0.04, 0.96, 0.96, '#b6b660');
    for (const [x, y] of [[0.2, 0.18], [0.54, 0.16], [0.82, 0.24], [0.2, 0.52], [0.8, 0.56]] as const) kit.tree(x, y, 0.95, '#8c9a5b');
    kit.box(0.4, 0.62, 0.62, 0.68, 0.06, 0.1, BROWN).tree(0.22, 0.86, 0.95, '#8c9a5b').tree(0.66, 0.88, 0.95, '#8c9a5b');
  },
  allotments: (kit) => {
    kit.flat(0.04, 0.04, 0.96, 0.96, '#b6a35a');
    for (let i = 0; i < 4; i += 1) {
      kit.box(0.1, 0.1 + i * 0.21, 0.62, 0.22 + i * 0.21, 0, 0.04, BROWN);
      for (let j = 0; j < 5; j += 1) kit.drum(0.16 + j * 0.1, 0.16 + i * 0.21, 0.035, 0.04, 0.1, i % 2 ? LEAF : '#a0b14a');
    }
    kit.box(0.7, 0.14, 0.9, 0.36, 0, 0.22, '#9b6a3f').roof(0.68, 0.12, 0.92, 0.38, 0.22, 0.09, DARK).peg(0.78, 0.7, RED).drum(0.62, 0.86, 0.06, 0.02, 0.12, '#7fa03c');
  },
  sheep: (kit) => {
    kit.flat(0.04, 0.04, 0.96, 0.96, '#9fb052');
    for (const [x0, y0, x1, y1] of [[0.04, 0.04, 0.96, 0.07], [0.04, 0.04, 0.07, 0.96]] as const) kit.box(x0, y0, x1, y1, 0, 0.1, '#c7b48c');
    for (const [x, y, way] of [[0.3, 0.26, 1], [0.66, 0.3, -1], [0.44, 0.52, 1], [0.76, 0.66, 1], [0.24, 0.74, -1]] as const) kit.beast(x, y, '#fff8e6', 'sheep', way);
    kit.peg(0.56, 0.8, TEAL);
    kit.box(0.04, 0.93, 0.96, 0.96, 0, 0.1, '#c7b48c').box(0.93, 0.04, 0.96, 0.96, 0, 0.1, '#c7b48c');
  },
  [COWSHED]: (kit) => {
    kit.flat(0.06, 0.06, 0.94, 0.94, '#cdb06f').box(0.24, 0.26, 0.76, 0.34, 0, 0.36, '#8b5e38').box(0.24, 0.26, 0.3, 0.72, 0, 0.36, '#8b5e38').flat(0.3, 0.34, 0.76, 0.72, '#e3c069');
    kit.box(0.44, 0.5, 0.6, 0.58, 0, 0.08, '#6d4426', '#f0d27c').beast(0.4, 0.42, '#8a5a3a', 'donkey').box(0.71, 0.68, 0.76, 0.73, 0, 0.36, '#6d4426').roof(0.18, 0.2, 0.82, 0.78, 0.36, 0.2, '#c79f4f');
  },
  [TREE]: (kit) => {
    kit.tree(0.34, 0.36, 1.2, '#8c9a5b').tree(0.68, 0.56, 1.5, '#7f8f4c').tree(0.32, 0.74, 1, '#8c9a5b');
  },
  [ROCK]: (kit) => {
    kit.box(0.24, 0.22, 0.7, 0.62, 0, 0.26, '#c9ad7c').box(0.42, 0.44, 0.86, 0.82, 0, 0.18, '#d6bd8d').box(0.16, 0.6, 0.36, 0.8, 0, 0.1, '#c9ad7c');
  },
};
export const DRAWABLE = Object.keys(DRAWN);

/** Something on its own, with its ground middle at a point. */
export function stand(pen: Pen, id: string, x: number, y: number, size: number, dusk = 0, rise = 1): void {
  pen.save();
  pen.translate(x, y);
  pen.scale(size, size);
  pen.translate(0, -TH);
  DRAWN[id]!(new Kit(pen, 0, 0, dusk, rise));
  pen.restore();
}
export function plot(path: Path2D | Pen, at: number, out = 0): void {
  const x = at % WIDE;
  const y = Math.floor(at / WIDE);
  const all = [[x - out, y - out], [x + 1 + out, y - out], [x + 1 + out, y + 1 + out], [x - out, y + 1 + out]] as const;
  all.forEach(([a, b], i) => path[i ? 'lineTo' : 'moveTo'](...project([a, b, 0])));
  path.closePath();
}
export interface Look {
  readonly plan: number;
  readonly dusk: number;
  /** How much of each thing there is yet, from 0 to 1. */
  readonly rise: (at: number) => number;
  /** How solid each thing is, for looking past it. */
  readonly faint?: (at: number) => number;
  /** Under the buildings, over the ground. */
  readonly under?: () => void;
  /** Just in front of whatever’s on a plot. */
  readonly after?: (at: number) => void;
}
/** The whole model, from the back to the front. */
export function model(pen: Pen, plots: readonly Plot[], { plan, dusk, rise, faint, under, after }: Look): void {
  const tint = (colour: string): string => mix(colour, '#1b2458', dusk * 0.66);
  const slab = (z0: number, z1: number, out: number, colour: string): void => {
    const [a, b] = [-out, WIDE + out];
    const face = (points: readonly Point[], fill: string): void => {
      pen.beginPath();
      for (const each of points) pen.lineTo(...project(each));
      pen.closePath();
      pen.fillStyle = fill;
      pen.fill();
    };
    face([[a, b, z0], [b, b, z0], [b, b, z1], [a, b, z1]], tint(mix(colour, '#3a2430', 0.2)));
    face([[b, a, z0], [b, b, z0], [b, b, z1], [b, a, z1]], tint(mix(colour, '#3a2430', 0.4)));
    face([[a, a, z1], [b, a, z1], [b, b, z1], [a, b, z1]], tint(colour));
  };
  slab(-0.42, -0.12, 0.34, '#5b3420');
  slab(-0.12, 0, 0.12, '#ead3a2');
  const roll = dice(5);
  for (let at = 0; at < plots.length; at += 1) {
    const open = opensIn(at) <= plan;
    pen.beginPath();
    plot(pen, at, -0.02);
    pen.fillStyle = tint(open ? ((at + Math.floor(at / WIDE)) % 2 ? '#e2c68d' : '#dfc083') : '#efe0bd');
    pen.fill();
    const [x, y] = centre(at);
    for (let i = 0; i < 3; i += 1) {
      const [dx, dy] = [(roll() - 0.5) * 40, (roll() - 0.5) * 16];
      if (!open) continue;
      pen.fillStyle = tint('#c7a566');
      pen.fillRect(x + dx, y + dy, 3, 1.3);
    }
    if (!open) {
      // Still on paper.
      pen.beginPath();
      plot(pen, at, -0.12);
      pen.setLineDash([4, 4]);
      pen.lineWidth = 1;
      pen.strokeStyle = tint('#c9b184');
      pen.stroke();
      pen.setLineDash([]);
    }
  }
  under?.();
  // Rows that go away from you are the ones that hide each other.
  const order = plots.map((_, at) => at).sort((a, b) => (a % WIDE) + Math.floor(a / WIDE) - (b % WIDE) - Math.floor(b / WIDE));
  for (const at of order) {
    const what = plots[at];
    const up = rise(at);
    if (what && up > 0) {
      pen.save();
      pen.globalAlpha = (faint?.(at) ?? 1) * (opensIn(at) > plan && at !== SHED ? 0.45 : 1);
      DRAWN[what]!(new Kit(pen, at % WIDE, Math.floor(at / WIDE), dusk, up));
      pen.restore();
    }
    after?.(at);
  }
}
export function folk(pen: Pen, x: number, y: number, dusk: number): void {
  // They’ve got a lamp with them, so it’s never quite as dark as it is everywhere else.
  pen.save();
  pen.translate(x, y - TH);
  new Kit(pen, 0, 0, dusk * 0.3).peg(0.36, 0.62, BROWN, 1.5).beast(0.62, 0.5, '#b39c88', 'donkey').peg(0.62, 0.5, '#4f86c6', 1.25, 0.15);
  pen.restore();
}
/** The star, coming down to have a look. */
export function star(pen: Pen, x: number, y: number, size: number, time: number, reach: number): void {
  pen.save();
  pen.translate(x, y);
  const beam = pen.createLinearGradient(0, 0, 0, reach);
  beam.addColorStop(0, '#fff2b8cc');
  beam.addColorStop(1, '#fff2b83c');
  pen.fillStyle = beam;
  pen.beginPath();
  pen.moveTo(-size * 0.3, 0);
  pen.lineTo(size * 0.3, 0);
  pen.lineTo(TW * 0.9, reach);
  pen.ellipse(0, reach, TW * 0.9, TH * 0.9, 0, 0, Math.PI);
  pen.fill();
  pen.fillStyle = '#fff6cf';
  pen.shadowColor = '#ffe28a';
  pen.shadowBlur = size * 2;
  pen.beginPath();
  for (let i = 0; i < 16; i += 1) {
    const out = i % 2 ? 0.28 : i % 4 ? 0.75 : i === 8 ? 2.2 : 1.35;
    const turn = (i / 16) * Math.PI * 2 - Math.PI / 2;
    const r = size * out * (1 + Math.sin(time * 3 + i) * 0.05);
    pen.lineTo(Math.cos(turn) * r, Math.sin(turn) * r);
  }
  pen.closePath();
  pen.fill();
  pen.restore();
}
export const colourOf = (id: string): string => SORT_COLOURS[building(id).sort];
