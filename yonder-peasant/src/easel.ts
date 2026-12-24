/** A picture made the way a home computer made one: a few colours, dots for the ones in between, and a line at a time. */
export const WIDE = 320;
export const HIGH = 140;

/** The machine's colours. The last four take turns, which is how fires flicker and stars twinkle. */
export const COLOURS = {
  k: '#0d0b1e', n: '#1b2354', b: '#33499e', c: '#6f93d6', s: '#bcd2f2', w: '#f8f6ff', p: '#44285c', m: '#93406f', r: '#c23a3a', o: '#ea7f38', y: '#ffd264',
  h: '#7f4d30', d: '#40262c', t: '#e3ab7d', g: '#2c6a4a', l: '#7fb75c', e: '#63637f', f: '#a4a3bb', 1: '#ffd264', 2: '#ea7f38', 3: '#fff3b8', 4: '#f8f6ff',
} as const;
export type Colour = `${keyof typeof COLOURS}`;
const NAMES = Object.keys(COLOURS) as Colour[];
const INDEX = Object.fromEntries(NAMES.map((name, i) => [name, i])) as Record<string, number>;

/** One colour ("n"), two mixed by dots ("nb5" is half of each), or a different one from place to place. */
export type Ink = string | ((x: number, y: number) => string);
export type Point = readonly [number, number];

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const dot = (ink: string, x: number, y: number): number => (ink.length < 3 ? INDEX[ink[0]!]! : INDEX[ink[BAYER[(y & 3) * 4 + (x & 3)]! < Number(ink.slice(2)) * 1.6 ? 1 : 0]!]!);
/** From one colour to the next down the picture, in dots. */
export const fade = (inks: string, top: number, bottom: number): Ink => (_, y) => {
  const at = Math.max(0, Math.min(0.999, (y - top) / (bottom - top))) * (inks.length - 1);
  const i = Math.floor(at);
  return `${inks[i]}${inks[i + 1]}${Math.round((at - i) * 10)}`;
};

export class Easel {
  readonly dots = new Uint8Array(WIDE * HIGH);
  private readonly steps: (() => void)[] = [];
  private done = 0;

  get finished(): boolean {
    return this.done >= this.steps.length;
  }
  /** Draw the next few shapes. */
  work(many: number): void {
    for (; many > 0 && !this.finished; many--) this.steps[this.done++]!();
  }

  private put(x: number, y: number, ink: Ink): void {
    if (x >= 0 && y >= 0 && x < WIDE && y < HIGH) this.dots[y * WIDE + x] = dot(typeof ink === 'string' ? ink : ink(x, y), x, y);
  }
  rect(x: number, y: number, w: number, h: number, ink: Ink): this {
    return this.poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], ink);
  }
  poly(points: readonly Point[], ink: Ink): this {
    this.steps.push(() => {
      const ys = points.map(([, y]) => y);
      for (let y = Math.max(0, Math.floor(Math.min(...ys))); y < Math.min(HIGH, Math.max(...ys)); y++) {
        const cuts: number[] = [];
        for (let i = 0; i < points.length; i++) {
          const [ax, ay] = points[i]!;
          const [bx, by] = points[(i + 1) % points.length]!;
          if (ay <= y + 0.5 !== by <= y + 0.5) cuts.push(ax + ((y + 0.5 - ay) / (by - ay)) * (bx - ax));
        }
        cuts.sort((a, b) => a - b);
        for (let i = 0; i + 1 < cuts.length; i += 2) for (let x = Math.round(cuts[i]!); x < Math.round(cuts[i + 1]!); x++) this.put(x, y, ink);
      }
    });
    return this;
  }
  /** A smooth shape through these points. */
  blob(points: readonly Point[], ink: Ink): this {
    const n = points.length;
    const out: Point[] = [];
    for (let i = 0; i < n; i++) {
      const [a, b, c, d] = [points[(i + n - 1) % n]!, points[i]!, points[(i + 1) % n]!, points[(i + 2) % n]!];
      for (let j = 0; j < 7; j++) {
        const t = j / 7;
        const on = (k: 0 | 1): number => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3);
        out.push([on(0), on(1)]);
      }
    }
    return this.poly(out, ink);
  }
  oval(x: number, y: number, rx: number, ry: number, ink: Ink): this {
    return this.poly(Array.from({ length: 28 }, (_, i): Point => [x + Math.cos((i / 28) * Math.PI * 2) * rx, y + Math.sin((i / 28) * Math.PI * 2) * ry]), ink);
  }
  line(points: readonly Point[], ink: Ink, thick = 1): this {
    this.steps.push(() => {
      for (let i = 0; i + 1 < points.length; i++) {
        const [ax, ay] = points[i]!;
        const [bx, by] = points[i + 1]!;
        const long = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) * 1.5));
        for (let j = 0; j <= long; j++) {
          const x = Math.round(ax + ((bx - ax) * j) / long - (thick - 1) / 2);
          const y = Math.round(ay + ((by - ay) * j) / long - (thick - 1) / 2);
          for (let u = 0; u < thick; u++) for (let v = 0; v < thick; v++) this.put(x + u, y + v, ink);
        }
      }
    });
    return this;
  }
  /** Lots of single dots. */
  dotted(points: readonly Point[], ink: Ink): this {
    this.steps.push(() => points.forEach(([x, y]) => this.put(Math.round(x), Math.round(y), ink)));
    return this;
  }
  /** Lighten or darken what is there already, by swapping every so many dots for another colour. */
  glow(x: number, y: number, r: number, colour: Colour, strong = 5, squash = 1): this {
    this.steps.push(() => {
      for (let v = Math.max(0, Math.floor(y - r * squash)); v < Math.min(HIGH, y + r * squash); v++)
        for (let u = Math.max(0, Math.floor(x - r)); u < Math.min(WIDE, x + r); u++) {
          const far = Math.hypot(u - x, (v - y) / squash) / r;
          if (far < 1 && BAYER[(v & 3) * 4 + (u & 3)]! < strong * 1.6 * (1 - far)) this.dots[v * WIDE + u] = INDEX[colour]!;
        }
    });
    return this;
  }
}

const rgb = (hex: string): number => {
  const n = parseInt(hex.slice(1), 16);
  return (255 << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16);
};
const FIRE = ['#ffd264', '#ea7f38', '#fff3b8'];
/** Put the dots on the glass, with the taking-turns colours at this moment. */
export function paint(easel: Easel, image: ImageData, beat: number): void {
  const table = NAMES.map((name) => rgb(COLOURS[name]));
  for (let i = 0; i < 3; i++) table[INDEX[String(i + 1)]!] = rgb(FIRE[(i + beat) % 3]!);
  table[INDEX['4']!] = rgb(beat % 5 < 3 ? '#f8f6ff' : '#6f93d6');
  const out = new Uint32Array(image.data.buffer);
  for (let i = 0; i < out.length; i++) out[i] = table[easel.dots[i]!]!;
}
