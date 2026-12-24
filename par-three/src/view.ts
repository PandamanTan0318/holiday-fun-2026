import { along, at, between, clamp, gap, inside, mix, oval, TAU, type Vec } from './geometry';
import * as figure from './figures';
import { INK, type Pen } from './figures';
import { HEIGHT, WIDTH, type Hole, type Shape } from './hole';
import { BALL, BIRD, calling, CUP, dancers, eggs, HEN, leap, LORD, PIPE, rampHeight, RING, type World } from './world';

/** What a player's ball is painted with. */
export const BALLS = [
  { name: 'Yellow', body: '#ffc93c', band: '#e2432f' },
  { name: 'Pink', body: '#ff7f9c', band: '#fff4df' },
  { name: 'Blue', body: '#57b9ff', band: '#1d2b4f' },
  { name: 'White', body: '#ffffff', band: '#7b3f6b' },
] as const;

const TARTANS = [INK.red, INK.gold, INK.plum, INK.sky, INK.pink, INK.cream] as const;
/** The time of day, as a wash over the whole poster and the way a shadow falls. */
const HOURS: readonly { readonly wash: readonly [number, number, number]; readonly shadow: readonly [number, number] }[] = [
  { wash: [255, 221, 208], shadow: [-1, 0.42] },
  { wash: [255, 240, 228], shadow: [-0.7, 0.36] },
  { wash: [255, 255, 250], shadow: [-0.35, 0.32] },
  { wash: [255, 255, 255], shadow: [0.3, 0.32] },
  { wash: [255, 243, 214], shadow: [0.6, 0.36] },
  { wash: [255, 222, 184], shadow: [1, 0.4] },
  { wash: [240, 176, 178], shadow: [1.25, 0.42] },
  { wash: [150, 146, 214], shadow: [0.5, 0.34] },
  { wash: [112, 124, 200], shadow: [0.4, 0.34] },
];
const KERB_HIGH = 2.4;
const KERB_WIDE = 1.9;
const FLAG = 17;

export interface Aim {
  readonly angle: number;
  readonly power: number;
}

export interface Look {
  readonly ball: number;
  readonly aim: Aim | null;
  /** No bouncing, waving or confetti. */
  readonly calm: boolean;
  /** Seconds of commentary still to be spoken. */
  readonly talking: number;
}

interface Bit {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  readonly colour: string;
  readonly size: number;
  readonly heavy: number;
}

interface Kerb {
  readonly points: Shape;
  readonly closed: boolean;
}

/** One stripe of a kerb. */
interface Side {
  readonly points: Shape;
  readonly red: boolean;
}

/** Cut a kerb into its stripes. */
function stripes({ points, closed }: Kerb): Side[] {
  const ends = closed ? [...points, points[0]!] : points;
  let length = 0;
  for (let i = 1; i < ends.length; i++) length += gap(ends[i - 1]!, ends[i]!);
  const size = length / Math.max(2, Math.round(length / 7) * 2);
  const cut: Side[] = [];
  let piece = [ends[0]!];
  let left = size;
  for (let i = 1; i < ends.length; i++) {
    let from = ends[i - 1]!;
    const to = ends[i]!;
    while (gap(from, to) > left + 1e-6) {
      from = between(from, to, left / gap(from, to));
      cut.push({ points: [...piece, from], red: cut.length % 2 === 0 });
      piece = [from];
      left = size;
    }
    left -= gap(from, to);
    piece.push(to);
  }
  if (left < size * 0.99) cut.push({ points: piece, red: cut.length % 2 === 0 });
  return cut;
}

function scatter(seed: number): () => number {
  let state = seed * 7919 + 17;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

export class View {
  readonly pen: Pen;
  private readonly ground = document.createElement('canvas');
  private hole: Hole | null = null;
  private dots = 1;
  /** Screen pixels to a unit of the course, and where its corner is. */
  private unit = 1;
  private left = 0;
  private top = 0;
  /** On upright screens the tee is at the bottom. */
  upright = false;
  private sides: Side[] = [];
  private gallery: { at: Vec; kind: number }[] = [];
  private bits: Bit[] = [];
  /** Fireworks still to go off, and in how many seconds. */
  private rockets: { at: Vec; wait: number; colours: readonly string[] }[] = [];
  private words: { text: string; at: Vec; age: number; size: number }[] = [];
  private trail: Vec[] = [];
  private sway = 0;
  private joy = 0;
  private time = 0;
  private shadow: Vec = at(0.3, 0.3);
  /** Boxes on the canvas with words over them, where nobody may stand. */
  private kept: readonly DOMRect[] = [];
  private wash = 'rgb(255 255 255)';
  private night = 0;

  constructor(readonly canvas: HTMLCanvasElement) {
    this.pen = canvas.getContext('2d')!;
  }

  /** Fit the course into `frame`, with snow over all of the canvas. */
  fit(frame: { readonly x: number; readonly y: number; readonly width: number; readonly height: number }, dots: number, kept: readonly DOMRect[] = []): void {
    this.kept = kept;
    const { width, height } = this.canvas.getBoundingClientRect();
    this.dots = dots;
    this.canvas.width = this.ground.width = Math.max(1, Math.round(width * dots));
    this.canvas.height = this.ground.height = Math.max(1, Math.round(height * dots));
    this.upright = frame.height > frame.width;
    const [wide, high] = this.upright ? [HEIGHT, WIDTH] : [WIDTH, HEIGHT];
    // Room for the kerb below and for what stands along the top.
    this.unit = Math.max(0.5, Math.min(frame.width / (wide - 8), frame.height / (high - 6))) * dots;
    this.left = (frame.x + frame.width / 2) * dots - (wide / 2) * this.unit;
    this.top = (frame.y + frame.height / 2) * dots - (high / 2 - 1) * this.unit;
    if (this.hole) this.prepare();
  }

  show(hole: Hole): void {
    this.hole = hole;
    this.bits = [];
    this.rockets = [];
    this.words = [];
    this.trail = [];
    this.sway = this.joy = 0;
    this.prepare();
  }

  /** Only the woods, with room in the middle for something else. */
  backdrop(dots: number): void {
    const { width, height } = this.canvas.getBoundingClientRect();
    this.hole = null;
    const small = Math.min(width, height) < 600;
    this.fit({ x: 0, y: 0, width: small ? 460 : 1000, height: small ? 290 : 625 }, dots);
    this.shadow = at(-1, 0.42);
    const middle = this.canvas.width / 2 / this.unit;
    const wide = Math.min(middle * 0.78, 74);
    this.paintSnow(scatter(3));
    const low = (this.canvas.height / this.unit) * 1.2;
    const [x, y] = [this.left / this.unit, this.top / this.unit];
    this.plant(this.ground.getContext('2d')!, { edge: oval(at(middle - x, -y), wide, low), day: 0 }, scatter(3));
    this.pen.setTransform(1, 0, 0, 1, 0, 0);
    this.pen.drawImage(this.ground, 0, 0);
    this.wash = 'rgb(255 226 214)';
    this.pen.globalCompositeOperation = 'multiply';
    this.pen.fillStyle = this.wash;
    this.pen.fillRect(0, 0, this.canvas.width, this.canvas.height);
    this.pen.globalCompositeOperation = 'source-over';
  }

  // --- Where things are ---

  /** From the course to the canvas. */
  private project({ x, y }: Vec, z = 0): Vec {
    return this.upright
      ? at(this.left + y * this.unit, this.top + (WIDTH - x - z) * this.unit)
      : at(this.left + x * this.unit, this.top + (y - z) * this.unit);
  }

  /** From a direction on the course to one on the screen. */
  private turned({ x, y }: Vec): Vec {
    return this.upright ? at(y, -x) : at(x, y);
  }

  /** From a direction on the screen to one on the course. */
  bearing(dx: number, dy: number): Vec {
    return this.upright ? at(-dy, dx) : at(dx, dy);
  }

  /** CSS pixels to a unit. */
  get scale(): number {
    return this.unit / this.dots;
  }

  /** Where a place on the course is on the page, in CSS pixels. */
  onPage(point: Vec): Vec {
    const { x, y } = this.project(point);
    const box = this.canvas.getBoundingClientRect();
    return at(x / this.dots + box.left, y / this.dots + box.top);
  }

  /** Draw on the ground, in the units of the course. */
  private flat(pen: Pen, z = 0): void {
    const u = this.unit;
    if (this.upright) pen.setTransform(0, -u, u, 0, this.left, this.top + (WIDTH - z) * u);
    else pen.setTransform(u, 0, 0, u, this.left, this.top - z * u);
  }

  /** Draw somebody standing at a place. */
  private stand(pen: Pen, point: Vec, z = 0, size = 1): void {
    const { x, y } = this.project(point, z);
    pen.setTransform(this.unit * size, 0, 0, this.unit * size, x, y);
  }

  // --- What does not move ---

  private prepare(): void {
    const hole = this.hole!;
    const hour = ((Math.min(hole.day, 12) - 1) / 11) * (HOURS.length - 1);
    const a = HOURS[Math.floor(hour)]!;
    const b = HOURS[Math.min(HOURS.length - 1, Math.floor(hour) + 1)]!;
    const t = hour % 1;
    this.shadow = at(mix(a.shadow[0], b.shadow[0], t), mix(a.shadow[1], b.shadow[1], t));
    this.wash = `rgb(${a.wash.map((value, i) => Math.round(mix(value, b.wash[i]!, t))).join(' ')})`;
    this.night = clamp((hour - 6) / 2, 0, 1);

    const kerbs: Kerb[] = [{ points: hole.edge, closed: true }, ...(hole.kerbs ?? []).map((points) => ({ points, closed: false }))];
    this.sides = kerbs.flatMap(stripes);
    this.paintGround(hole);
  }

  private trace(pen: Pen, shape: Shape, closed = true): void {
    pen.beginPath();
    for (const { x, y } of shape) pen.lineTo(x, y);
    if (closed) pen.closePath();
  }

  private fill(pen: Pen, colour: string, shape: Shape): void {
    pen.fillStyle = colour;
    this.trace(pen, shape);
    pen.fill();
  }

  private paintGround(hole: Hole): void {
    const pen = this.ground.getContext('2d')!;
    const random = scatter(hole.day);
    this.paintSnow(random);
    this.paintGreen(pen, hole, random);
    this.plant(pen, hole, random);
  }

  private paintSnow(random: () => number): void {
    const pen = this.ground.getContext('2d')!;
    const { width, height } = this.ground;
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.fillStyle = '#f3f3f1';
    pen.fillRect(0, 0, width, height);
    // Long soft drifts, laid like cut paper.
    const u = this.unit;
    for (let i = 0; i < 9; i++) {
      const y = height * ((i + 0.3) / 8) + (random() - 0.5) * 30 * u;
      const rise = (5 + random() * 9) * u;
      const middle = random() * width;
      pen.fillStyle = i % 2 ? '#e3e9f1' : '#fbfaf6';
      pen.beginPath();
      pen.moveTo(-10, y + rise);
      pen.bezierCurveTo(middle * 0.5, y - rise, middle, y - rise, width * 0.6, y + rise * 0.6);
      pen.bezierCurveTo(width * 0.8, y + rise * 1.5, width, y - rise * 0.4, width + 10, y + rise * 0.3);
      pen.lineTo(width + 10, y + rise * 1.6);
      pen.quadraticCurveTo(width * 0.5, y + rise * 3, -10, y + rise * 1.8);
      pen.fill();
    }
    pen.fillStyle = 'rgb(120 140 180 / 22%)';
    for (let i = 0; i < 320; i++) pen.fillRect(random() * width, random() * height, 0.45 * u, 0.3 * u);
  }

  private paintGreen(pen: Pen, hole: Hole, random: () => number): void {
    const u = this.unit;
    // The kerb's shadow, on the snow and then again on the green.
    const kerbShadow = (): void => {
      pen.strokeStyle = 'rgb(46 62 120 / 26%)';
      pen.lineWidth = KERB_WIDE;
      pen.lineJoin = 'round';
      pen.lineCap = 'butt';
      pen.beginPath();
      for (const kerb of [hole.edge, ...(hole.kerbs ?? [])]) {
        kerb.forEach(({ x, y }, i) => (i ? pen.lineTo(x, y) : pen.moveTo(x, y)));
        if (kerb === hole.edge) pen.closePath();
      }
      // One pass for all of it, so that it does not get darker where it overlaps.
      for (let z = 0; z <= 1; z += 0.5) {
        pen.save();
        const { x, y } = this.shadow;
        const m = pen.getTransform();
        pen.setTransform(m.a, m.b, m.c, m.d, m.e + x * KERB_HIGH * z * 1.5 * u, m.f + y * KERB_HIGH * z * 1.5 * u);
        pen.globalAlpha = 0.6;
        pen.stroke();
        pen.restore();
      }
    };
    this.flat(pen);
    kerbShadow();
    this.fill(pen, '#3c9c7c', hole.edge);
    pen.save();
    this.trace(pen, hole.edge);
    pen.clip();
    pen.strokeStyle = '#47aa88';
    pen.lineWidth = 6;
    for (let x = -100; x < 280; x += 12) {
      pen.beginPath();
      pen.moveTo(x, 0);
      pen.lineTo(x + 40, 100);
      pen.stroke();
    }
    pen.fillStyle = 'rgb(255 255 255 / 9%)';
    for (let i = 0; i < 700; i++) pen.fillRect(random() * WIDTH, random() * HEIGHT, 0.5, 0.22);
    pen.fillStyle = 'rgb(10 60 60 / 12%)';
    for (let i = 0; i < 700; i++) pen.fillRect(random() * WIDTH, random() * HEIGHT, 0.5, 0.22);

    for (const { at: middle, reach } of hole.bowls ?? []) {
      for (let i = 0; i < 5; i++) {
        pen.fillStyle = i % 2 ? 'rgb(12 70 70 / 16%)' : 'rgb(12 70 70 / 11%)';
        pen.beginPath();
        pen.arc(middle.x, middle.y, reach * (1 - i / 5), 0, TAU);
        pen.fill();
      }
      pen.strokeStyle = 'rgb(255 255 255 / 34%)';
      pen.lineWidth = 0.4;
      pen.setLineDash([1.6, 1.8]);
      for (let i = 0; i < 5; i++) {
        pen.beginPath();
        pen.arc(middle.x, middle.y, reach * (1 - i / 5), 0, TAU);
        pen.stroke();
      }
      pen.setLineDash([]);
    }
    for (const shape of hole.drifts ?? []) {
      this.fill(pen, 'rgb(20 70 90 / 22%)', shape.map(({ x, y }) => at(x + 0.6, y + 0.9)));
      this.fill(pen, '#dfe7f1', shape);
      const middle = shape.reduce((sum, { x, y }) => at(sum.x + x / shape.length, sum.y + y / shape.length), at(0, 0));
      this.fill(pen, '#fbfaf6', shape.map(({ x, y }) => at(middle.x + (x - middle.x) * 0.84 - 0.4, middle.y + (y - middle.y) * 0.78 - 0.5)));
    }
    for (const shape of hole.ice ?? []) {
      this.fill(pen, '#ffffff', shape);
      pen.save();
      this.trace(pen, shape);
      pen.clip();
      pen.strokeStyle = '#dcecff';
      for (let i = 0; i < 16; i++) {
        const x = random() * WIDTH;
        const y = random() * HEIGHT;
        pen.lineWidth = 0.6 + random() * 1.6;
        pen.beginPath();
        pen.moveTo(x, y);
        pen.lineTo(x + 14 + random() * 14, y - 12 - random() * 12);
        pen.stroke();
      }
      pen.strokeStyle = 'rgb(90 120 175 / 55%)';
      pen.lineWidth = 0.25;
      for (let i = 0; i < 7; i++) {
        let spot = at(random() * WIDTH, random() * HEIGHT);
        let angle = random() * TAU;
        pen.beginPath();
        pen.moveTo(spot.x, spot.y);
        for (let j = 0; j < 5; j++) {
          angle += (random() - 0.5) * 1.4;
          spot = along(spot, angle, 3 + random() * 5);
          pen.lineTo(spot.x, spot.y);
        }
        pen.stroke();
      }
      pen.restore();
      this.trace(pen, shape);
      pen.strokeStyle = '#a9cdf5';
      pen.lineWidth = 1;
      pen.stroke();
    }
    for (const shape of hole.water ?? []) {
      this.fill(pen, '#1b5a73', shape);
      pen.save();
      this.trace(pen, shape);
      pen.clip();
      this.flat(pen, -1.3);
      this.fill(pen, '#2f8fa8', shape);
      pen.restore();
      this.flat(pen);
      this.trace(pen, shape);
      pen.strokeStyle = '#eaf3f4';
      pen.lineWidth = 0.9;
      pen.stroke();
    }
    for (const shape of hole.bridges ?? []) {
      const [left, right] = [Math.min(...shape.map(({ x }) => x)), Math.max(...shape.map(({ x }) => x))];
      const [top, bottom] = [Math.min(...shape.map(({ y }) => y)), Math.max(...shape.map(({ y }) => y))];
      this.fill(pen, 'rgb(10 40 70 / 35%)', shape.map(({ x, y }) => at(x + 0.8, y + 1.4)));
      for (let x = left; x < right - 0.5; x += 3) {
        pen.fillStyle = Math.round((x - left) / 3) % 2 ? '#c08a5c' : '#b07a4e';
        pen.fillRect(x, top, 2.7, bottom - top);
      }
      pen.fillStyle = '#8a5a3c';
      pen.fillRect(left, top, right - left, 0.7);
      pen.fillRect(left, bottom - 0.7, right - left, 0.7);
    }
    // Where the kerb keeps the light off the green.
    kerbShadow();
    pen.restore();

    this.flat(pen);
    for (const { left, right, top, bottom } of hole.ramps ?? []) {
      const lifted = (x: number, y: number, z: number): Vec => this.project(at(x, y), z);
      const face = (colour: string, ...points: Vec[]): void => {
        pen.setTransform(1, 0, 0, 1, 0, 0);
        this.fill(pen, colour, points);
      };
      face('rgb(20 60 80 / 30%)', lifted(left, top + 1, 0), lifted(right + 2.5, top + 1, 0), lifted(right + 2.5, bottom + 1.5, 0), lifted(left, bottom + 1.5, 0));
      face('#a82a2b', lifted(left, bottom, 0), lifted(right, bottom, 5), lifted(right, bottom, 0));
      face('#a82a2b', lifted(right, top, 0), lifted(right, bottom, 0), lifted(right, bottom, 5), lifted(right, top, 5));
      face('#f4b633', lifted(left, top, 0), lifted(right, top, 5), lifted(right, bottom, 5), lifted(left, bottom, 0));
      const middle = (top + bottom) / 2;
      const slope = (right - left) / 5;
      for (let i = 0; i < 3; i++) {
        const x = left + 1 + i * 4;
        const rise = (from: number): number => (from - left) / slope;
        const reach = (bottom - top) * 0.32;
        face('#fff4df', lifted(x, middle - reach, rise(x)), lifted(x + 3.4, middle, rise(x + 3.4)), lifted(x, middle + reach, rise(x)), lifted(x + 1.6, middle + reach, rise(x + 1.6)), lifted(x + 5, middle, rise(x + 5)), lifted(x + 1.6, middle - reach, rise(x + 1.6)));
      }
    }

    // The mat to play from.
    this.flat(pen);
    pen.fillStyle = '#1f5f55';
    pen.beginPath();
    pen.roundRect(hole.tee.x - 4.5, hole.tee.y - 5, 9, 10, 1.4);
    pen.fill();
    pen.strokeStyle = 'rgb(255 244 223 / 60%)';
    pen.lineWidth = 0.35;
    pen.beginPath();
    pen.roundRect(hole.tee.x - 3.8, hole.tee.y - 4.3, 7.6, 8.6, 1);
    pen.stroke();

    if (hole.mouth) {
      this.stand(pen, hole.cup);
      figure.mugBack(pen, hole.mouth);
    } else {
      pen.fillStyle = '#fff4df';
      pen.beginPath();
      pen.arc(hole.cup.x, hole.cup.y, CUP + 0.7, 0, TAU);
      pen.fill();
      pen.fillStyle = '#12243f';
      pen.beginPath();
      pen.arc(hole.cup.x, hole.cup.y, CUP, 0, TAU);
      pen.fill();
      this.stand(pen, hole.cup);
      pen.fillStyle = '#2b4568';
      pen.beginPath();
      pen.ellipse(0, 0.4, CUP * 0.94, CUP * 0.9, 0, 0, TAU);
      pen.fill();
      pen.fillStyle = '#0b1730';
      pen.beginPath();
      pen.ellipse(0, 1, CUP * 0.86, CUP * 0.66, 0, 0, TAU);
      pen.fill();
    }
    for (const side of [...this.sides].sort((a, b) => this.foot(a) - this.foot(b))) this.paintSide(pen, side);
  }

  /** How far down the screen a piece of kerb stands. */
  private foot({ points }: Side): number {
    return Math.max(...points.map((point) => this.project(point).y));
  }

  private paintSide(pen: Pen, { points, red }: Side): void {
    pen.lineCap = 'butt';
    pen.lineJoin = 'round';
    pen.lineWidth = KERB_WIDE;
    for (const [z, colour] of [[0, red ? '#a82a2b' : '#c7b8b4'], [KERB_HIGH / 3, red ? '#a82a2b' : '#c7b8b4'], [KERB_HIGH / 1.5, red ? '#a82a2b' : '#c7b8b4'], [KERB_HIGH, red ? '#e2432f' : '#fff4df']] as const) {
      this.flat(pen, z);
      pen.strokeStyle = colour;
      this.trace(pen, points, false);
      pen.stroke();
    }
  }

  /** Trees and the gallery, wherever they do not hide the green. */
  private plant(pen: Pen, hole: Pick<Hole, 'edge' | 'day' | 'birds'>, random: () => number): void {
    const { width, height } = this.ground;
    const clear = (spot: Vec, tall: number, wide: number, margin: number): boolean => {
      for (const [dx, dy] of [[0, 0], [-wide, 0], [wide, 0], [0, -tall], [0, -tall / 2], [-wide / 2, -tall / 2], [wide / 2, -tall / 2]] as const) {
        const turn = this.bearing(dx, dy);
        const point = at(spot.x + turn.x, spot.y + turn.y);
        if (inside(point, hole.edge)) return false;
      }
      const { x, y } = this.project(spot);
      const [reach, up] = [wide * this.unit, tall * this.unit];
      if (this.kept.some((box) => x + reach > box.left * this.dots && x - reach < box.right * this.dots && y > box.top * this.dots && y - up < box.bottom * this.dots)) return false;
      return hole.edge.every((corner) => gap(corner, spot) > margin);
    };
    const unproject = (x: number, y: number): Vec => (this.upright ? at(WIDTH - (y - this.top) / this.unit, (x - this.left) / this.unit) : at((x - this.left) / this.unit, (y - this.top) / this.unit));

    this.gallery = [];
    const maids = hole.day === 8;
    for (let i = 0; i < 700 && this.gallery.length < (maids ? 8 : 15); i++) {
      const spot = at(random() * 176 - 8, random() * 116 - 8);
      const screen = this.project(spot);
      if (screen.x < 3 * this.unit || screen.x > width - 3 * this.unit || screen.y > height - this.unit || screen.y < 10 * this.unit) continue;
      if (!clear(spot, 11, 3, 5) || hole.edge.every((corner) => gap(corner, spot) > (maids ? 14 : 11))) continue;
      if (hole.birds?.some((bird) => gap(bird.at, spot) < 9)) continue;
      if (this.gallery.some((other) => gap(other.at, spot) < (maids ? 13 : 4.4))) continue;
      this.gallery.push({ at: spot, kind: Math.floor(random() * 60) });
    }
    this.gallery.sort((a, b) => this.project(a.at).y - this.project(b.at).y);

    const trees: { spot: Vec; size: number; kind: number }[] = [];
    const wanted = clamp(((width * height) / this.unit ** 2) / 520, 8, 60);
    for (let i = 0; i < 900 && trees.length < wanted; i++) {
      const spot = unproject(random() * width, random() * (height + 6 * this.unit));
      const size = 0.75 + random() * 0.65;
      if (!clear(spot, 15 * size, 5 * size, 9)) continue;
      if (this.gallery.some((one) => gap(one.at, spot) < 8) || trees.some((tree) => gap(tree.spot, spot) < 6) || hole.birds?.some((bird) => gap(bird.at, spot) < 12)) continue;
      trees.push({ spot, size, kind: Math.floor(random() * 9) });
    }
    trees.sort((a, b) => this.project(a.spot).y - this.project(b.spot).y);
    for (const { spot, size } of trees) this.shade(pen, spot, 3.4 * size, 13 * size);
    for (const { spot, size, kind } of trees) {
      this.stand(pen, spot);
      figure.pine(pen, size, kind);
    }
  }

  /** The shadow of something `wide` and `tall`. */
  private shade(pen: Pen, point: Vec, wide: number, tall: number, z = 0): void {
    const { x, y } = this.shadow;
    const length = Math.hypot(x, y) * tall;
    this.stand(pen, point);
    pen.translate(x * z, y * z);
    pen.rotate(Math.atan2(y, x));
    pen.fillStyle = 'rgb(38 56 112 / 24%)';
    pen.beginPath();
    pen.ellipse(length / 2, 0, length / 2 + wide * 0.8, wide * 0.72, 0, 0, TAU);
    pen.fill();
  }

  // --- What does ---

  /** Bits of paper, snow or water thrown up at a place. */
  burst(point: Vec, count: number, colours: readonly string[], force = 26, z = 1, heavy = 1): void {
    if (this.bits.length > 500) return;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * TAU;
      const speed = Math.random() * force;
      this.bits.push({ ...point, z, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, vz: force * (0.7 + Math.random() * 0.9), life: 1 + Math.random() * 0.8, colour: colours[i % colours.length]!, size: 0.5 + Math.random() * 0.7, heavy });
    }
  }

  /** Fireworks over the course, one after another. */
  salute(colours: readonly string[]): void {
    for (let i = 0; i < 9; i++) {
      this.rockets.push({
        at: at(WIDTH * (0.12 + ((i * 0.38) % 0.76)), HEIGHT * (0.25 + Math.random() * 0.6)),
        wait: 0.25 + i * 0.27,
        // Two colours each, so that they can be told apart.
        colours: [colours[i % colours.length]!, colours[(i + 1) % colours.length]!],
      });
    }
  }

  /** A ball of sparks, high up. */
  private explode(point: Vec, colours: readonly string[]): void {
    for (let i = 0; i < 44; i++) {
      const angle = (i / 44) * TAU * 5;
      const lift = 1 - (2 * (i + 0.5)) / 44;
      const flat = Math.sqrt(1 - lift * lift) * 26;
      this.bits.push({ ...point, z: 26, vx: Math.cos(angle) * flat, vy: Math.sin(angle) * flat, vz: 8 + lift * 26, life: 0.9 + Math.random() * 0.5, colour: colours[i % 2]!, size: 1.3, heavy: 0.35 });
    }
  }

  say(text: string, point: Vec, size = 5): void {
    this.words.push({ text, at: point, age: 0, size });
    if (this.words.length > 6) this.words.shift();
  }

  shake(): void {
    this.sway = 1;
  }

  cheer(): void {
    this.joy = 1;
  }

  advance(seconds: number, world: World, calm: boolean): void {
    this.time += calm ? 0 : seconds;
    this.sway *= Math.exp(-2.2 * seconds);
    this.joy = Math.max(0, this.joy - seconds / 3.2);
    for (const rocket of this.rockets) {
      rocket.wait -= seconds;
      if (rocket.wait <= 0) this.explode(rocket.at, rocket.colours);
    }
    this.rockets = this.rockets.filter(({ wait }) => wait > 0);
    for (const bit of this.bits) {
      bit.life -= seconds;
      bit.vz -= 70 * bit.heavy * seconds;
      const slower = Math.exp(-1.2 * seconds);
      bit.vx *= slower;
      bit.vy *= slower;
      bit.x += bit.vx * seconds;
      bit.y += bit.vy * seconds;
      bit.z = Math.max(0, bit.z + bit.vz * seconds);
    }
    this.bits = this.bits.filter((bit) => bit.life > 0);
    for (const word of this.words) word.age += seconds;
    this.words = this.words.filter((word) => word.age < 1.3);
    if (world.lie === 'rolling' && world.speed > 30) {
      this.trail.push(this.project(world.ball, world.z));
      if (this.trail.length > 14) this.trail.shift();
    } else {
      this.trail.shift();
    }
  }

  draw(world: World, look: Look): void {
    const { pen, time } = this;
    const { hole, ball } = world;
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.drawImage(this.ground, 0, 0);

    const standing: { y: number; x: number; draw: () => void }[] = [];
    /** Somebody standing at a place, after everybody further up the screen. */
    const put = (point: Vec, z: number, draw: () => void, nearer = 0): void => {
      const { x, y } = this.project(point);
      standing.push({
        x,
        y: y + nearer * this.unit,
        draw: () => {
          this.stand(pen, point, z);
          draw();
        },
      });
    };
    const across = (direction: Vec): number => this.turned(direction).x;

    this.ripple(pen, hole);
    this.sound(pen, world);

    for (const { at: spot, kind } of this.gallery) {
      const hop = look.calm ? 0 : this.joy * Math.abs(Math.sin(time * 9 + kind));
      this.shade(pen, spot, 1.8, 7);
      put(spot, hop * 3, () => (hole.day === 8 ? figure.maid(pen, kind, this.joy) : figure.watcher(pen, kind, this.joy)));
    }

    if (hole.tree) {
      const tree = hole.tree;
      this.shade(pen, tree, 6, 21);
      put(tree, 0, () => figure.pearTree(pen, Math.sin(time * 16) * this.sway, world.pears));
    }
    hole.turtles?.forEach(({ from, to }, i) => {
      const { way, hiding } = world.turtles[i]!;
      const spot = world.turtle(i);
      const facing = across(at((to.x - from.x) * way, (to.y - from.y) * way)) || way;
      this.shade(pen, spot, 4.4, 4);
      put(spot, 0, () => {
        pen.translate(0, 1.8);
        figure.turtle(pen, facing, world.turtles[i]!.along * 0.9, clamp(hiding * 3, 0, 1));
      });
    });
    hole.hens?.forEach(({ at: spot, to }, i) => {
      const { wind, hop } = world.hens[i]!;
      this.flat(pen);
      pen.strokeStyle = 'rgb(255 244 223 / 55%)';
      pen.lineWidth = 0.45;
      pen.setLineDash([1.6, 1.6]);
      pen.beginPath();
      pen.arc(spot.x, spot.y, HEN.reach, 0, TAU);
      pen.stroke();
      pen.setLineDash([]);
      const angle = Math.atan2(to.y - spot.y, to.x - spot.x);
      pen.fillStyle = 'rgb(255 244 223 / 80%)';
      const tip = along(spot, angle, HEN.reach + 3);
      this.trace(pen, [tip, along(along(spot, angle, HEN.reach + 0.6), angle + Math.PI / 2, 1.6), along(along(spot, angle, HEN.reach + 0.6), angle - Math.PI / 2, 1.6)]);
      pen.fill();
      this.shade(pen, spot, 2.4, 8);
      put(spot, 0, () => {
        pen.translate(0, 1.4);
        figure.hen(pen, across(at(to.x - spot.x, to.y - spot.y)) || 1, wind / HEN.windUp, hop / 0.45, look.calm ? 0 : time + i);
      });
    });
    const call = hole.birds ? calling(hole.birds.length, world.time) : -1;
    hole.birds?.forEach(({ at: spot, facing }, i) => {
      this.shade(pen, spot, 1.6, 13);
      put(spot, 0, () => figure.caller(pen, across(along(at(0, 0), facing, 1)) || (i % 2 ? -1 : 1), i === call ? 1 : 0, i));
    });
    hole.rings?.forEach((ring, i) => this.placeRing(ring, clamp(1 - (world.time - world.rings[i]!) / 0.7, 0, 1), world.rings[i]! >= 0, standing));
    hole.geese?.forEach((goose, i) => {
      const down = goose.to.y > goose.at.y ? 1 : -1;
      const nest = at(goose.at.x, goose.at.y - down * 5);
      const laying = 1 - Math.min(1, ((world.time + goose.late) % goose.every) / 0.5);
      put(nest, 0, () => figure.goose(pen, across(at(0, down)) || (i % 2 ? -1 : 1), laying));
      // The burrow they roll into.
      this.flat(pen);
      pen.fillStyle = 'rgb(12 36 63 / 75%)';
      pen.beginPath();
      pen.ellipse(goose.to.x, goose.to.y + down * 0.6, 3.4, 2.2, 0, 0, TAU);
      pen.fill();
      for (const { at: spot, rolled } of eggs(goose, world.time)) {
        this.shade(pen, spot, 1.8, 3);
        const way = this.turned(at(0, down));
        put(spot, 0, () => figure.egg(pen, (rolled / 2.3) * (way.x || down), i));
      }
    });
    if (hole.swans) {
      for (let i = 0; i < hole.swans.count; i++) {
        const spot = world.swanAt(i);
        const next = world.swanAt(i, world.time + 0.2);
        this.stand(pen, spot);
        pen.fillStyle = 'rgb(16 70 100 / 35%)';
        pen.beginPath();
        pen.ellipse(0.4, 0.6, 6.4, 2.6, 0, 0, TAU);
        pen.fill();
        put(spot, 0, () => figure.swan(pen, across(at(next.x - spot.x, next.y - spot.y)), look.calm ? 0 : time + i, i === 0));
      }
    }
    for (const thing of world.loose) {
      this.shade(pen, thing, thing.kind === 'cow' ? 5 : 1.2, thing.kind === 'cow' ? 7 : 2, thing.z);
      put(thing, thing.z, () => {
        if (thing.kind === 'pear') {
          pen.rotate(thing.spin);
          figure.pear(pen);
          return;
        }
        pen.translate(0, 3);
        figure.cow(pen, thing.spin + (thing.x > hole.cup.x - 45 ? 0.3 : 2.9), clamp(Math.hypot(thing.vx, thing.vy) / 22, 0, 1), look.calm ? 0 : world.time);
      });
    }
    let guest = 0;
    for (const dance of hole.dances ?? []) {
      this.flat(pen);
      pen.strokeStyle = 'rgb(255 244 223 / 35%)';
      pen.lineWidth = 0.5;
      pen.beginPath();
      pen.arc(dance.at.x, dance.at.y, dance.reach, 0, TAU);
      pen.stroke();
      for (const spot of dancers(dance, world.time)) {
        const kind = guest++;
        this.shade(pen, spot, 3.6, 11);
        put(spot, 0, () => {
          pen.translate(0, 1.6);
          figure.lady(pen, world.time * 3.4 * Math.sign(dance.speed) + kind, kind);
        });
      }
    }
    hole.lords?.forEach(({ at: spot, late }, i) => {
      const high = leap(late, world.time);
      const into = (world.time + late) % LORD.every;
      const ready = into > LORD.every - 0.35 ? 1 - (LORD.every - into) / 0.35 : high === 0 && into < LORD.leap + 0.2 ? 0.6 : 0;
      this.stand(pen, spot);
      pen.fillStyle = `rgb(20 40 90 / ${high > LORD.clear ? 18 : 34}%)`;
      pen.beginPath();
      pen.ellipse(0, 0, 4.4 - high * 0.09, 2.4 - high * 0.05, 0, 0, TAU);
      pen.fill();
      put(spot, high, () => figure.lord(pen, high / LORD.height, ready, i));
    });
    hole.pipes?.forEach((_, i) => this.placePipe(hole, i, world, standing));
    hole.drums?.forEach((drum, i) => {
      this.shade(pen, drum, 6, 5);
      const hit = clamp(1 - (world.time - world.drums[i]!) / 0.45, 0, 1);
      put(drum, 0, () => figure.drum(pen, hit, look.calm ? 0 : world.time, i));
    });

    this.placeFlag(world, look, put);
    this.placeBall(world, look, put);
    for (const bit of this.bits) {
      put(bit, bit.z, () => {
        pen.globalAlpha = clamp(bit.life * 2, 0, 1);
        pen.fillStyle = bit.colour;
        pen.rotate(bit.life * 7);
        pen.fillRect(-bit.size / 2, -bit.size / 2, bit.size, bit.size * 0.7);
        pen.globalAlpha = 1;
      });
    }

    // The kerbs are in the picture already. Only those in front of somebody go over them again.
    const near = 9 * this.unit;
    for (const side of this.sides) {
      const y = this.foot(side);
      const [from, to] = [this.project(side.points[0]!).x, this.project(side.points.at(-1)!).x].sort((a, b) => a - b);
      if (!standing.some((one) => one.y < y && one.y > y - near && one.x > from! - near && one.x < to! + near)) continue;
      standing.push({ x: NaN, y, draw: () => this.paintSide(pen, side) });
    }
    standing.sort((a, b) => a.y - b.y);
    for (const one of standing) one.draw();

    if (look.aim) this.drawAim(ball, look.aim, look.ball);
    this.light(world);
    this.speak();
  }

  private ripple(pen: Pen, hole: Hole): void {
    for (const shape of hole.water ?? []) {
      pen.save();
      this.flat(pen);
      this.trace(pen, shape);
      for (const bridge of hole.bridges ?? []) {
        const [a, b] = [bridge[0]!, bridge[2]!];
        pen.rect(a.x, a.y, b.x - a.x, b.y - a.y);
      }
      pen.clip('evenodd');
      const [left, right] = [Math.min(...shape.map(({ x }) => x)), Math.max(...shape.map(({ x }) => x))];
      pen.strokeStyle = 'rgb(214 240 244 / 50%)';
      pen.lineWidth = 0.5;
      pen.lineCap = 'round';
      for (let i = 0; i < 15; i++) {
        const spot = at(left + ((i * 37) % 100) * 0.01 * (right - left), 12 + ((i * 53) % 78));
        const { x, y } = this.project(spot);
        const wide = 2 + Math.sin(this.time * 1.4 + i) * 1.2;
        pen.setTransform(this.unit, 0, 0, this.unit, x, y);
        pen.beginPath();
        pen.moveTo(-wide, 0);
        pen.quadraticCurveTo(-wide / 2, -0.8, 0, 0);
        pen.quadraticCurveTo(wide / 2, 0.8, wide, 0);
        pen.stroke();
      }
      pen.restore();
    }
  }

  /** The call of the bird whose turn it is, to be seen as well as heard. */
  private sound(pen: Pen, world: World): void {
    const { birds } = world.hole;
    if (!birds) return;
    const bird = birds[calling(birds.length, world.time)];
    if (!bird) return;
    const into = ((world.time / BIRD.turn) % 1) / BIRD.breath;
    pen.save();
    this.flat(pen);
    this.trace(pen, world.hole.edge);
    pen.clip();
    pen.fillStyle = 'rgb(255 244 223 / 13%)';
    pen.beginPath();
    pen.moveTo(bird.at.x, bird.at.y);
    pen.arc(bird.at.x, bird.at.y, BIRD.reach, bird.facing - BIRD.spread, bird.facing + BIRD.spread);
    pen.fill();
    pen.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const reach = ((i / 6 + into * 0.7) % 1) * BIRD.reach;
      pen.strokeStyle = `rgb(255 244 223 / ${Math.round(75 * (1 - reach / BIRD.reach))}%)`;
      pen.lineWidth = 1.1;
      pen.beginPath();
      pen.arc(bird.at.x, bird.at.y, reach, bird.facing - BIRD.spread * 0.9, bird.facing + BIRD.spread * 0.9);
      pen.stroke();
    }
    pen.restore();
  }

  /** The lower half of a ring is in front of the ball, and the upper half behind it. */
  private placeRing(ring: { readonly at: Vec; readonly facing: number }, glow: number, done: boolean, standing: { y: number; x: number; draw: () => void }[]): void {
    const { pen } = this;
    const side = this.turned(at(-Math.sin(ring.facing), Math.cos(ring.facing)));
    const { x, y } = this.project(ring.at);
    const reach = RING.half * this.unit;
    const wide = reach * (0.4 + 0.6 * Math.abs(side.x));
    const tall = reach * 1.12;
    this.shade(pen, ring.at, RING.half * 0.7, 6);
    for (const front of [false, true]) {
      standing.push({
        x,
        y: y + (front ? 0.62 : -0.5) * reach,
        draw: () => {
          pen.setTransform(1, 0, 0, 1, 0, 0);
          pen.lineCap = 'round';
          for (const [colour, thick, shift] of [[INK.amber, 2.1, 0.3], [done ? '#ffe08a' : INK.gold, 1.6, 0], ['#fff4df', 0.45 + glow, -0.35]] as const) {
            pen.strokeStyle = colour;
            pen.lineWidth = thick * this.unit * (1 + glow * 0.35);
            pen.beginPath();
            pen.ellipse(x + shift * this.unit, y - reach * 0.6, wide, tall, 0, front ? 0 : Math.PI, front ? Math.PI : TAU);
            pen.stroke();
          }
        },
      });
    }
  }

  private placePipe(hole: Hole, which: number, world: World, standing: { y: number; x: number; draw: () => void }[]): void {
    const { pen } = this;
    const pipe = hole.pipes![which]!;
    const colour = TARTANS[Math.min(which, pipe.to) === which ? this.pairOf(hole, which) : this.pairOf(hole, pipe.to)]!;
    const back = this.turned(at(-Math.cos(pipe.facing), -Math.sin(pipe.facing)));
    const side = at(-back.y, back.x);
    const mouth = this.project(pipe.at);
    const towards = back.y <= 0.3;
    const slices = 9;
    // Seen from the side its mouth is narrow, and from the front it is round.
    const wide = PIPE * (0.42 + 0.58 * Math.abs(side.x)) * this.unit;
    const tall = PIPE * 1.02 * this.unit;
    const slice = (i: number, size = 1): void => {
      pen.beginPath();
      pen.ellipse(mouth.x + (back.x * i * 5 * this.unit) / slices, mouth.y - tall * 0.55 + (back.y * i * 5 * this.unit) / slices, wide * size, tall * size, 0, 0, TAU);
    };
    const behind = along(pipe.at, pipe.facing, -8);
    const { x, y } = this.project(behind);
    standing.push({
      x,
      y: y - (towards ? 0.1 : -5) * this.unit,
      draw: () => {
        this.stand(pen, behind);
        const puff = world.lie === 'piped' ? 1 : 0;
        figure.piper(pen, colour, puff);
      },
    });
    standing.push({
      x: mouth.x,
      y: mouth.y + PIPE * 0.9 * this.unit * Math.abs(side.y),
      draw: () => {
        pen.setTransform(1, 0, 0, 1, 0, 0);
        const order = Array.from({ length: slices }, (_, i) => (towards ? slices - 1 - i : i));
        for (const i of order) {
          slice(i);
          pen.fillStyle = i < 2 ? INK.cream : i === 5 ? INK.navy : colour;
          pen.fill();
        }
        if (!towards) return;
        slice(0, 0.74);
        pen.fillStyle = '#0b1730';
        pen.fill();
      },
    });
  }

  private pairOf(hole: Hole, which: number): number {
    return hole.pipes!.filter(({ to }, i) => i < which && to >= i).length;
  }

  private placeFlag(world: World, look: Look, put: (point: Vec, z: number, draw: () => void, nearer?: number) => void): void {
    const { pen, time } = this;
    const { hole, ball } = world;
    const foot = hole.mouth ? at(hole.cup.x + hole.mouth + 3, hole.cup.y - 5) : hole.cup;
    const away = gap(ball, hole.cup);
    const wave = look.calm ? 0 : Math.sin(time * 3.2) * 0.8;
    this.shade(pen, foot, 0.4, FLAG);
    put(
      foot,
      0,
      () => {
        pen.globalAlpha = away < 13 && !world.done ? 0.62 : 1;
        pen.strokeStyle = INK.cream;
        pen.lineWidth = 0.75;
        pen.lineCap = 'butt';
        pen.beginPath();
        pen.moveTo(0, 0.4);
        pen.lineTo(0, -FLAG);
        pen.stroke();
        pen.fillStyle = INK.red;
        pen.beginPath();
        pen.moveTo(0, -FLAG + 1.2);
        pen.quadraticCurveTo(4, -FLAG + 0.4 + wave, 9.5, -FLAG + 4 + wave);
        pen.quadraticCurveTo(4, -FLAG + 6.4 + wave * 0.6, 0, -FLAG + 7.4);
        pen.fill();
        pen.fillStyle = INK.cream;
        pen.font = '700 4.4px "Josefin Sans", Futura, sans-serif';
        pen.textAlign = 'center';
        pen.textBaseline = 'middle';
        pen.fillText(hole.day > 12 ? '19' : String(hole.day), 3.4, -FLAG + 4.7 + wave * 0.4);
        pen.globalAlpha = 1;
        const cheering = this.joy > 0 && !look.calm;
        pen.translate(0, -FLAG - (cheering ? Math.abs(Math.sin(time * 10)) * 2.2 : 0));
        pen.scale(1.15, 1.15);
        const talk = look.talking > 0 && !look.calm ? Math.abs(Math.sin(time * 15)) : 0;
        figure.partridge(pen, this.project(ball).x - this.project(foot).x < 0 ? -1 : 1, cheering ? Math.abs(Math.sin(time * 18)) : 0, talk);
      },
      -0.2,
    );
  }

  private placeBall(world: World, look: Look, put: (point: Vec, z: number, draw: () => void, nearer?: number) => void): void {
    const { pen } = this;
    const { ball, lie, rolled } = world;
    if (lie === 'piped' || lie === 'lost' || (lie === 'sunk' && world.since > 0.3)) return;
    const paint = BALLS[look.ball % BALLS.length]!;
    if (this.trail.length > 1 && !look.calm) {
      pen.setTransform(1, 0, 0, 1, 0, 0);
      pen.lineCap = 'round';
      pen.strokeStyle = paint.body;
      this.trail.forEach((spot, i) => {
        const last = this.trail[i - 1];
        if (!last || gap(last, spot) > 9 * this.unit) return;
        pen.globalAlpha = (i / this.trail.length) * 0.45;
        pen.lineWidth = (i / this.trail.length) * BALL * 1.7 * this.unit;
        pen.beginPath();
        pen.moveTo(last.x, last.y);
        pen.lineTo(spot.x, spot.y);
        pen.stroke();
      });
      pen.globalAlpha = 1;
    }
    const ramp = world.hole.ramps?.reduce((high, one) => Math.max(high, rampHeight(one, ball)), 0) ?? 0;
    const high = lie === 'riding' ? 5.4 : lie === 'afloat' ? -0.8 : world.z || ramp;
    if (lie !== 'afloat' && lie !== 'sunk') this.shade(pen, ball, BALL * 0.95, 1.6, high);
    const sink = lie === 'sunk' ? world.since / 0.3 : 0;
    put(
      ball,
      high - sink * 2.4,
      () => {
        const size = BALL * (1 - sink * 0.45);
        pen.translate(0, -BALL * 0.55);
        pen.save();
        pen.fillStyle = paint.body;
        pen.beginPath();
        pen.arc(0, 0, size, 0, TAU);
        pen.fill();
        pen.clip();
        const turn = this.turned(at(rolled.x / BALL, rolled.y / BALL));
        pen.fillStyle = paint.band;
        for (const [a, b] of [[0, 0], [2.1, 1.2], [4.2, 4.6], [1.1, 3.4], [3.3, 2.2]] as const) {
          const [u, v] = [turn.x + a, turn.y + b];
          if (Math.cos(u) * Math.cos(v) < 0) continue;
          pen.beginPath();
          pen.arc(Math.sin(u) * size, Math.sin(v) * size, size * 0.34, 0, TAU);
          pen.fill();
        }
        pen.fillStyle = 'rgb(30 30 80 / 20%)';
        pen.beginPath();
        pen.rect(-3, -3, 6, 6);
        pen.arc(-size * 0.25, -size * 0.3, size * 1.02, 0, TAU, true);
        pen.fill();
        pen.fillStyle = 'rgb(255 255 255 / 85%)';
        pen.beginPath();
        pen.arc(-size * 0.4, -size * 0.45, size * 0.22, 0, TAU);
        pen.fill();
        pen.restore();
        pen.strokeStyle = INK.navy;
        pen.lineWidth = 0.32;
        pen.beginPath();
        pen.arc(0, 0, size, 0, TAU);
        pen.stroke();
      },
      lie === 'riding' ? 3 : 0.4,
    );
  }

  private drawAim(ball: Vec, { angle, power }: Aim, which: number): void {
    const { pen } = this;
    const from = this.project(ball);
    const way = this.turned(at(Math.cos(angle), Math.sin(angle)));
    pen.setTransform(1, 0, 0, 1, 0, 0);
    const u = this.unit;
    const heat = power < 0.4 ? INK.cream : power < 0.75 ? INK.gold : INK.red;
    // The putter, drawn back.
    const pull = (4 + power * 13) * u;
    pen.lineCap = 'round';
    pen.strokeStyle = 'rgb(29 43 79 / 45%)';
    pen.lineWidth = 0.7 * u;
    pen.beginPath();
    pen.moveTo(from.x - way.x * 3 * u, from.y - way.y * 3 * u);
    pen.lineTo(from.x - way.x * pull, from.y - way.y * pull);
    pen.stroke();
    pen.strokeStyle = INK.navy;
    pen.lineWidth = 2 * u;
    pen.beginPath();
    pen.moveTo(from.x - way.x * pull - way.y * 3.2 * u, from.y - way.y * pull + way.x * 3.2 * u);
    pen.lineTo(from.x - way.x * pull + way.y * 3.2 * u, from.y - way.y * pull - way.x * 3.2 * u);
    pen.stroke();
    pen.strokeStyle = BALLS[which % BALLS.length]!.body;
    pen.lineWidth = 0.7 * u;
    pen.stroke();

    const dots = Math.round(4 + power * 13);
    for (let i = 0; i < dots; i++) {
      const reach = (4.4 + i * 3.4) * u;
      pen.beginPath();
      pen.arc(from.x + way.x * reach, from.y + way.y * reach, (0.95 - (i / dots) * 0.45) * u, 0, TAU);
      pen.fillStyle = heat;
      pen.fill();
      pen.strokeStyle = 'rgb(29 43 79 / 70%)';
      pen.lineWidth = 0.22 * u;
      pen.stroke();
    }
  }

  /** The hour, washed over everything, and lamps once it is dark. */
  private light(world: World): void {
    const { pen, canvas } = this;
    pen.setTransform(1, 0, 0, 1, 0, 0);
    if (this.wash !== 'rgb(255 255 255)') {
      pen.globalCompositeOperation = 'multiply';
      pen.fillStyle = this.wash;
      pen.fillRect(0, 0, canvas.width, canvas.height);
    }
    if (this.night > 0) {
      pen.globalCompositeOperation = 'lighter';
      const { hole, ball } = world;
      const glow = (point: Vec, reach: number, strength: number): void => {
        const { x, y } = this.project(point, 3);
        const light = pen.createRadialGradient(x, y, 0, x, y, reach * this.unit);
        light.addColorStop(0, `rgb(255 190 90 / ${strength * this.night})`);
        light.addColorStop(1, 'rgb(255 150 60 / 0)');
        pen.fillStyle = light;
        pen.fillRect(x - reach * this.unit, y - reach * this.unit, reach * 2 * this.unit, reach * 2 * this.unit);
      };
      glow(hole.cup, 34, 0.42);
      if (world.lie !== 'piped') glow(ball, 13, 0.3);
      glow(hole.tee, 24, 0.24);
      hole.drums?.forEach((drum, i) => {
        const hit = clamp(1 - (world.time - world.drums[i]!) / 0.6, 0, 1);
        if (hit > 0) glow(drum, 24, hit * 0.6);
      });
    }
    pen.globalCompositeOperation = 'source-over';
  }

  private speak(): void {
    const { pen } = this;
    for (const { text, at: point, age, size } of this.words) {
      const { x, y } = this.project(point, 9 + age * 6);
      const grow = Math.min(1, age * 9) * size * this.unit;
      pen.setTransform(1, 0, 0, 1, 0, 0);
      pen.font = `400 ${grow}px Yesteryear, cursive`;
      pen.textAlign = 'center';
      pen.textBaseline = 'alphabetic';
      const half = pen.measureText(text).width / 2;
      pen.globalAlpha = clamp((1.3 - age) * 3, 0, 1);
      pen.lineJoin = 'round';
      pen.lineWidth = grow * 0.24;
      pen.strokeStyle = INK.navy;
      const where = clamp(x, half + 4, Math.max(half + 4, this.canvas.width - half - 4));
      pen.strokeText(text, where, y);
      pen.fillStyle = INK.cream;
      pen.fillText(text, where, y);
      pen.globalAlpha = 1;
    }
  }
}
