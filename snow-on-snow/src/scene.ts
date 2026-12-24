import { CREW } from './crew';
import { drawFlake, makeFlake, type Flake } from './flake';
import { HELPERS } from './helpers';
import { arc, blob, chance, cut, GOLD, INK, line, PALE, RED, type Pen } from './ink';
import { LANDMARKS } from './landmarks';
import { SIGHTS } from './sights';

const EARTH = 6_371_000;
/** Further up than this, things go round the world and not over it. */
const FAR = 2e7;
/** Below this much snow the view comes no closer. */
const NEAREST = 0.05;

export interface Showing {
  /** Metres. */
  readonly depth: number;
  readonly owned: readonly number[];
  /** Flakes a second. */
  readonly falling: number;
  readonly gust: boolean;
  readonly flurry: boolean;
  /** Seconds. */
  readonly time: number;
  /** No swaying, and less in the air. */
  readonly still: boolean;
}
interface Falling {
  x: number;
  y: number;
  /** 0 is far away. */
  near: number;
  seed: number;
}
/** A snowflake somebody made by hand, on its way down. */
interface Made {
  readonly flake: Flake;
  x: number;
  y: number;
  turn: number;
  age: number;
  readonly words: string;
}

const smooth = (from: number, to: number, x: number): number => {
  const t = Math.max(0, Math.min(1, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
const mix = (a: string, b: string, t: number): string => {
  const part = (hex: string, at: number) => parseInt(hex.slice(at, at + 2), 16);
  return `rgb(${[1, 3, 5].map((at) => Math.round(part(a, at) + (part(b, at) - part(a, at)) * t)).join(' ')})`;
};
/** Bands of sky from the top down, by power of ten of the height you’re looking from. */
const SKIES: readonly (readonly [power: number, bands: readonly string[]])[] = [
  [0, ['#2f5f8a', '#4a80a8', '#74a6c2', '#a9cbd6', '#f0cdb4']],
  [2.2, ['#23507c', '#396f9c', '#5f97b9', '#94bfd0', '#d9d9cf']],
  [4, ['#142b56', '#1d4272', '#2f6493', '#5b93b5', '#a3c9d8']],
  [5.4, ['#0c1636', '#0f1d44', '#142a5a', '#1f4478', '#3b719c']],
  [7, ['#0a122c', '#0b1533', '#0d193b', '#101e45', '#142650']],
  [14.5, ['#0a122c', '#0b1533', '#0d193b', '#101e45', '#142650']],
  [17, ['#2a1230', '#3b1830', '#54212f', '#743029', '#9a4a28']],
];
export function skyAt(metres: number): string[] {
  const power = Math.log10(Math.max(1, metres));
  const next = SKIES.findIndex(([at]) => at > power);
  if (next === -1) return [...SKIES[SKIES.length - 1]![1]];
  const [from, below] = SKIES[Math.max(0, next - 1)]!;
  const [to, above] = SKIES[next]!;
  const share = next === 0 ? 0 : (power - from) / (to - from);
  return below.map((band, i) => mix(band, above[i]!, share));
}

/** Where things are on the screen when the snow is so deep. */
export interface Frame {
  readonly w: number;
  readonly h: number;
  /** Pixels to a metre. */
  readonly scale: number;
  /** Where the ground is, in the middle. */
  readonly ground: number;
  readonly mid: number;
}
export function frame(w: number, h: number, depth: number): Frame {
  // From far enough away it’s a ball, so it’s moved up to be seen whole.
  const ball = smooth(6.4, 7.8, Math.log10(Math.max(1, depth)));
  const rise = h * (0.42 - 0.21 * ball);
  return { w, h, scale: rise / Math.max(depth, NEAREST), ground: h * (0.9 - 0.22 * ball), mid: w / 2 };
}
/** Height on the screen of something `metres` up, at `x`. The world is round. */
export function surface(f: Frame, metres: number, x: number): number {
  const r = (EARTH + metres) * f.scale;
  const dx = x - f.mid;
  const top = f.ground - metres * f.scale;
  if (r > f.w * 40) return top + (dx * dx) / (2 * r);
  const inside = r * r - dx * dx;
  return inside <= 0 ? top + r : top + r - Math.sqrt(inside);
}

/** 100 high, with its feet at 0. */
function robinShape(pen: Pen, nod: number): void {
  line(pen, INK, 4, -7, 0, -7, -18);
  line(pen, INK, 4, 9, 0, 9, -18);
  line(pen, INK, 4, -14, 0, -2, 0);
  line(pen, INK, 4, 3, 0, 17, 0);
  cut(pen, '#5d4a3c', 22, -34, 62, -58, 56, -40, 30, -20);
  blob(pen, '#7c6350', 4, -44, 34, 31);
  blob(pen, PALE, -4, -30, 23, 17);
  blob(pen, '#7c6350', -8, -70 + nod, 24);
  blob(pen, RED, -15, -55 + nod * 0.7, 21, 22);
  blob(pen, '#5d4a3c', 18, -44, 17, 13, 0.5);
  cut(pen, GOLD, -30, -76 + nod, -30, -66 + nod, -45, -70 + nod);
  blob(pen, INK, -17, -76 + nod, 4.2);
  blob(pen, PALE, -18.4, -77.4 + nod, 1.4);
}
/** A robin with nothing on, `size` high. */
export function drawRobin(pen: Pen, x: number, y: number, size: number, nod: number): void {
  pen.save();
  pen.translate(x, y);
  pen.scale(size / 100, size / 100);
  robinShape(pen, nod);
  pen.restore();
}

export class Scene {
  private readonly pen: Pen;
  private flakes: Falling[] = [];
  private made: Made[] = [];
  private hop = 0;
  private w = 0;
  private h = 0;
  /** Where the feet of the robin are. */
  perch = { x: 0, y: 0, size: 0 };
  /** The bottom of the cloud. */
  cloud = 0;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.pen = canvas.getContext('2d')!;
  }

  /** Makes a flake at a place on the screen, with a few words over it. */
  make(x: number, y: number, seed: number, words: string): void {
    if (this.made.length > 24) this.made.shift();
    this.made.push({ flake: makeFlake(seed), x, y, turn: seed, age: 0, words });
    this.hop = 1;
  }
  cheer(): void {
    this.hop = 1.6;
  }

  draw(showing: Showing, seconds: number): void {
    const { pen, canvas } = this;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    if (this.w !== w || this.h !== h) {
      this.w = w;
      this.h = h;
      this.flakes = [];
    }
    pen.setTransform(dpr, 0, 0, dpr, 0, 0);
    const f = frame(w, h, showing.depth);
    this.sky(f, showing);
    this.sights(f, showing, false);
    this.snow(f, showing);
    this.sights(f, showing, true);
    this.robin(f, showing, seconds);
    this.air(f, showing, seconds);
    this.crew(f, showing);
  }

  private sky(f: Frame, { depth, time, still }: Showing): void {
    const { pen } = this;
    // What’s seen from up here, not what’s underfoot.
    const height = depth * 1.6;
    const bands = skyAt(height);
    bands.forEach((band, i) => {
      pen.fillStyle = band;
      const top = (i / bands.length) * f.h * 0.95;
      pen.beginPath();
      pen.moveTo(0, f.h);
      for (let step = 0; step <= 24; step++) pen.lineTo((step / 24) * f.w, i === 0 ? 0 : top + Math.sin(step * 0.55 + i * 2.1) * f.h * 0.014 + chance(step + i * 50) * f.h * 0.012);
      pen.lineTo(f.w, f.h);
      pen.fill();
    });
    const stars = smooth(3.6, 5.6, Math.log10(Math.max(1, height)));
    if (stars > 0) {
      for (let i = 0; i < 90; i++) {
        const twinkle = still ? 1 : 0.65 + 0.35 * Math.sin(time * 1.5 + i);
        pen.globalAlpha = stars * twinkle;
        const x = chance(i) * f.w;
        const y = chance(i + 200) * f.h;
        const r = 0.8 + chance(i + 400) * 1.5;
        cut(pen, PALE, x, y - r * 2, x + r * 0.6, y, x, y + r * 2, x - r * 0.6, y);
      }
      pen.globalAlpha = 1;
    }
  }

  /** Furthest first. `lit` is only for windows, once the snow is over them. */
  private sights(f: Frame, { depth, time, still }: Showing, lit: boolean): void {
    const { pen } = this;
    const wide = Math.max(0.62, Math.min(1.35, f.w / f.h));
    const t = still ? 0 : time;
    for (let i = LANDMARKS.length - 1; i >= 0; i--) {
      const { id, metres } = LANDMARKS[i]!;
      const sight = SIGHTS[id];
      if (!sight) continue;
      const big = metres * f.scale;
      const size = big * (sight.size ?? 1);
      if (size < 3 || big > f.h * 6) continue;
      // Out in space they’re all the way round, just touching the snow when it’s got that far.
      const far = (EARTH + metres) * f.scale + size / 2;
      // Whatever’s far too big to take in yet waits off to the side.
      const x = metres > FAR ? f.mid + Math.sin(sight.x * 2.3) * far : f.mid + sight.x * big * wide * (1 + smooth(0.9, 1.7, big / f.h) * 1.3);
      const y = metres > FAR ? f.ground + EARTH * f.scale - Math.cos(sight.x * 2.3) * far + size / 2 : sight.size ? surface(f, metres, f.mid) : surface(f, 0, x);
      if (x + size * 5 < 0 || x - size * 5 > f.w || y - size * 1.4 > f.h || y < -size * 2) continue;
      const buried = metres > FAR && depth > metres;
      if (lit && !buried && (!sight.lit || depth < metres * 0.1)) continue;
      pen.save();
      pen.globalAlpha = buried ? (lit ? 0.45 : 0) : lit ? 0.75 : 1;
      pen.translate(x, y);
      pen.scale(size, size);
      if (lit && !buried) sight.lit!(pen, t);
      else {
        sight.draw(pen, t);
        sight.lit?.(pen, t);
      }
      pen.restore();
    }
  }

  /** Everything from `metres` down to the bottom of the screen. */
  private under(f: Frame, metres: number, rough: number): void {
    const { pen } = this;
    const r = (EARTH + metres) * f.scale;
    pen.beginPath();
    if (r < f.w * 0.75) {
      const y = f.ground - metres * f.scale + r;
      for (let i = 0; i < 90; i++) {
        const angle = (i / 90) * Math.PI * 2;
        const seed = Math.log10(metres + 1) * 9;
        const far = r + (Math.sin(angle * 5 + seed) + Math.sin(angle * 11 + seed * 2) * 0.7) * Math.min(rough, r * 0.02);
        pen.lineTo(f.mid + Math.sin(angle) * far, y - Math.cos(angle) * far);
      }
    } else {
      const bump = Math.min(rough, metres * f.scale * 0.2);
      const seed = Math.log10(metres + 1e-9) * 9;
      pen.moveTo(-10, f.h + 10);
      for (let i = 0; i <= 48; i++) {
        const x = (i / 48) * (f.w + 20) - 10;
        pen.lineTo(x, surface(f, metres, x) + (Math.sin(i * 0.4 + seed) + Math.sin(i * 0.93 + seed * 1.7) * 0.6) * bump);
      }
      pen.lineTo(f.w + 10, f.h + 10);
    }
    pen.closePath();
  }

  private snow(f: Frame, { depth }: Showing): void {
    const { pen } = this;
    if (depth > 0) {
      this.under(f, depth, 3);
      const space = smooth(5, 7.5, Math.log10(Math.max(1, depth)));
      pen.fillStyle = `rgb(238 246 249 / ${0.77 + space * 0.18})`;
      pen.fill();
      // The layers it came down in. They shrink into the distance as more goes on top.
      const top = Math.floor(Math.log(depth) / Math.log(1.45));
      for (let n = top; n > top - 14; n--) {
        const height = 1.45 ** n;
        if (height * f.scale < 1.5) break;
        this.under(f, height, 3.5);
        pen.fillStyle = n % 2 ? '#7fb0c92e' : '#ffffff40';
        pen.fill();
        pen.strokeStyle = '#2c5a8638';
        pen.lineWidth = 1.6;
        pen.stroke();
      }
      this.under(f, depth, 3);
      pen.strokeStyle = '#ffffff';
      pen.lineWidth = 5;
      pen.stroke();
    }
    // The ground, or the whole world once that’s smaller than the snow.
    const r = EARTH * f.scale;
    if (r < f.w * 0.75) {
      const y = f.ground + r;
      const size = Math.max(r, 5);
      blob(pen, '#3f7fd0', f.mid, y, size);
      if (size > 9) {
        blob(pen, '#3c9a6c', f.mid - size * 0.3, y - size * 0.25, size * 0.38, size * 0.28);
        blob(pen, '#3c9a6c', f.mid + size * 0.4, y + size * 0.3, size * 0.25, size * 0.32);
      }
    } else {
      this.under(f, 0, 0);
      pen.fillStyle = '#3a2a3d';
      pen.fill();
      for (let i = 0; i < 26; i++) {
        const x = chance(i + 700) * f.w;
        const y = surface(f, 0, x) + 8 + chance(i + 800) * f.h * 0.09;
        line(pen, '#5b4458', 2.5, x, y, x + 8 + chance(i) * 14, y + 1);
      }
    }
  }

  /** It’s the same robin all the way up. */
  private robin(f: Frame, { depth, time, still }: Showing, seconds: number): void {
    const { pen } = this;
    const big = Math.max(Math.min(f.h * 0.115, 54), Math.min(f.h * 0.24, 0.14 * f.scale));
    // Not up into the cloud.
    const size = Math.min(big, Math.max(34, (surface(f, depth, f.mid) - this.cloud) * 0.86));
    const x = f.mid + Math.min(f.w * 0.17, f.h * 0.3) * (1 - smooth(6.4, 7.8, Math.log10(Math.max(1, depth))) * 0.75);
    this.hop = Math.max(0, this.hop - seconds * 4);
    const lift = still ? 0 : Math.sin(Math.min(1, this.hop) * Math.PI) * size * 0.3;
    const y = surface(f, depth, x) + 2 - lift;
    this.perch = { x, y: y + lift, size };
    const u = size / 100;
    const nod = still ? 0 : Math.max(0, Math.sin(time * 1.1) - 0.8) * 20;
    pen.save();
    pen.translate(x, y);
    pen.scale(u, u);
    robinShape(pen, nod);
    if (depth > 1000) {
      const flap = still ? 0 : Math.sin(time * 5) * 5;
      line(pen, '#2c5a86', 11, -26, -48 + nod, -2, -44, 14, -52);
      line(pen, '#2c5a86', 10, 14, -50, 36, -64 + flap);
    }
    if (depth > 38_000) {
      line(pen, PALE, 1.6, 26, -44, 40, -110);
      blob(pen, RED, 42, -132 + (still ? 0 : Math.sin(time * 1.4) * 4), 19, 23);
    }
    if (depth > 300_000) {
      blob(pen, '#d9f0fa40', -12, -70 + nod, 37);
      arc(pen, PALE, 4, -12, -70 + nod, 37);
      arc(pen, '#ffffff', 5, -12, -70 + nod, 29, 0.55, 0.68);
    }
    pen.restore();
  }

  private air(f: Frame, showing: Showing, seconds: number): void {
    const { pen } = this;
    const { falling, gust, flurry, still, time, depth } = showing;
    const wanted = falling <= 0 ? 0 : Math.round(Math.min(still ? 30 : 190, 10 + Math.log10(1 + falling) * 13) * Math.min(1, (f.w * f.h) / 380_000 + 0.25));
    while (this.flakes.length < wanted) this.flakes.push({ x: Math.random() * f.w, y: Math.random() * f.h * 0.6, near: Math.random(), seed: Math.random() * 99 });
    this.flakes.length = Math.min(this.flakes.length, wanted);
    const wind = gust ? 420 : 16;
    pen.lineCap = 'round';
    for (const flake of this.flakes) {
      if (!still) {
        flake.x += (wind * (0.4 + flake.near) + Math.sin(time * 1.2 + flake.seed) * 14) * seconds;
        flake.y += (40 + flake.near * 90) * (gust ? 1.8 : flurry ? 1.5 : 1) * seconds;
      }
      if (flake.x > f.w + 10) flake.x -= f.w + 20;
      if (flake.y > surface(f, depth, flake.x) || flake.y > f.h) {
        flake.y = this.cloud * (0.4 + Math.random() * 0.6);
        flake.x = Math.random() * f.w;
      }
      const r = 1.3 + flake.near * 2.6;
      if (gust) line(pen, '#ffffffcc', r * 0.8, flake.x - r * 4, flake.y - r * 1.4, flake.x, flake.y);
      else if (flurry && flake.near > 0.4) drawFlake(pen, makeFlake(Math.floor(flake.seed)), flake.x, flake.y, r * 2.6, time + flake.seed, '#fff', 0.18);
      else blob(pen, '#ffffffe6', flake.x, flake.y, r);
    }
    this.made = this.made.filter((one) => one.y < surface(f, depth, one.x) + 4 && one.age < 6);
    for (const one of this.made) {
      one.age += seconds;
      one.y += (60 + one.age * 60) * seconds;
      if (!still) one.x += Math.sin(one.age * 3 + one.turn) * 26 * seconds;
      drawFlake(pen, one.flake, one.x, one.y, 17, still ? 0 : one.turn + one.age, INK, 0.24);
      drawFlake(pen, one.flake, one.x, one.y, 17, still ? 0 : one.turn + one.age, '#fff', 0.12);
      if (one.age < 1.1) {
        pen.globalAlpha = Math.min(1, (1.1 - one.age) * 2.5);
        pen.font = '18px Rowdies, sans-serif';
        pen.textAlign = 'center';
        pen.lineJoin = 'round';
        pen.lineWidth = 5;
        pen.strokeStyle = INK;
        const x = Math.max(40, Math.min(f.w - 40, one.x));
        pen.strokeText(one.words, x, one.y - 26 - one.age * 90);
        pen.fillStyle = '#fff';
        pen.fillText(one.words, x, one.y - 26 - one.age * 90);
        pen.globalAlpha = 1;
      }
    }
  }

  /** The cloud, and whoever’s on it. */
  private crew(f: Frame, { owned, time, still, gust }: Showing): void {
    const { pen } = this;
    const here = HELPERS.filter((_, kind) => owned[kind]! > 0);
    const room = f.w * 0.94;
    const size = Math.min(f.h * 0.15, 66, room / Math.max(5, here.length));
    const base = Math.max(f.h * 0.13, 62) + size;
    this.cloud = base + size * 0.3;
    const t = still ? 0.3 : time * (gust ? 1.8 : 1);
    const half = Math.max(size * 2.2, (here.length * size) / 2 + size * 0.35);
    const lumps = Math.max(5, Math.round((half * 2) / 46));
    for (const [dy, colour] of [[7, '#8db6ca'], [0, '#dcebf2']] as const) {
      for (let i = 0; i <= lumps; i++) {
        const x = f.mid - half + (i / lumps) * half * 2;
        const r = size * (0.27 + chance(i + 3) * 0.13) * (i === 0 || i === lumps ? 0.75 : 1);
        blob(pen, colour, x, base + dy + size * 0.06 + Math.sin(t * 0.8 + i) * 1.5, r * 1.25, r);
      }
    }
    here.forEach((helper, i) => {
      pen.save();
      pen.translate(f.mid + (i - (here.length - 1) / 2) * size, base + 2);
      pen.scale(size / 104, size / 104);
      CREW[helper.id]!(pen, t + i * 0.7);
      pen.restore();
    });
  }
}
