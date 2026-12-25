/** Haver Brae, in a few flat colours, like a railway poster. */
import { heightAt, stretchAt, under, type Street } from './street';
import { gustAt, knee, sheepAt, type Gift, type Walker } from './walk';

export const INK = '#16202f';
const SNOW = '#eee6d6';
const SHADE = '#a9b4c6';
const WARM = '#ffc457';
const COAT = '#121929';
const RED = '#c8402f';

export interface Loose {
  readonly gift: Gift;
  x: number;
  y: number;
  vx: number;
  vy: number;
  turn: number;
}
export interface Puff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  left: number;
  readonly colour: string;
  readonly size: number;
}
export interface Scene {
  readonly walker: Walker;
  /** Which house, from 0, or null for the long way home. */
  readonly house: number | null;
  readonly tint: string;
  readonly loose: readonly Loose[];
  readonly puffs: readonly Puff[];
  /** How far the door's open, from 0 to 1. */
  readonly open: number;
  readonly last: boolean;
  /** Seconds, for things that sway. */
  readonly time: number;
  readonly still: boolean;
  /** Cats on their way, and when they were woken. */
  readonly cats: ReadonlyMap<object, number>;
}

const SKIES = [
  ['#3d3a66', '#6d4f7d', '#c77b74', '#f0b27a'],
  ['#1b2c4b', '#2c4767', '#4c6b80', '#8f9a9a'],
  ['#131b36', '#202f55', '#354a72', '#5a6f8f'],
] as const;
const mix = (a: string, b: string, part: number): string => {
  const [x, y] = [parseInt(a.slice(1), 16), parseInt(b.slice(1), 16)];
  return `rgb(${[16, 8, 0].map((by) => Math.round(((x >> by) & 255) * (1 - part) + ((y >> by) & 255) * part)).join()})`;
};
/** The same for the same place, every time. */
const luck = (n: number): number => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};

export class Picture {
  private readonly pen: CanvasRenderingContext2D;
  private wide = 1;
  private high = 1;
  scale = 1;
  /** Where the middle of the bottom of the view is. */
  camera = { x: 0, y: 0 };
  private ratio = 1;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.pen = canvas.getContext('2d')!;
    this.fit();
  }
  fit(): void {
    const { canvas } = this;
    this.ratio = Math.min(devicePixelRatio || 1, 2);
    [this.wide, this.high] = [Math.max(1, canvas.clientWidth), Math.max(1, canvas.clientHeight)];
    canvas.width = Math.round(this.wide * this.ratio);
    canvas.height = Math.round(this.high * this.ratio);
    this.rescale();
  }
  /** What a card's covering, at the right and at the bottom. */
  private covered = { right: 0, bottom: 0 };
  cover(right: number, bottom: number, part: number): void {
    this.covered.right += (right - this.covered.right) * part;
    this.covered.bottom += (bottom - this.covered.bottom) * part;
    this.rescale();
  }
  private rescale(): void {
    this.scale = Math.min((this.high - this.covered.bottom - 40) / 425, (this.wide - this.covered.right) / 400);
  }
  /** How many units go across. */
  get across(): number {
    return (this.wide - this.covered.right) / this.scale;
  }
  /** What's at a place on the canvas. */
  place(x: number, y: number): { x: number; y: number } {
    return { x: this.camera.x + (x - this.middle) / this.scale, y: this.camera.y + (this.floor - y) / this.scale };
  }
  private get floor(): number {
    const free = this.high - this.covered.bottom;
    return free * (free > this.wide ? 0.7 : 0.82);
  }
  follow(walker: Walker, dt: number): void {
    const { hip, street } = walker;
    const x = Math.min(hip.x + this.across * 0.13, street.door + 190 - this.across * 0.3);
    const y = Math.min(walker.feet[0].y, walker.feet[1].y, heightAt(street, hip.x) + 60) * 0.5 + heightAt(street, hip.x + 60) * 0.5;
    const part = dt ? 1 - Math.exp(-dt * 4) : 1;
    this.camera.x += (x - this.camera.x) * part;
    this.camera.y += (Math.max(y, heightAt(street, hip.x) - 30) - this.camera.y) * part;
  }
  private get middle(): number {
    return (this.wide - this.covered.right) / 2;
  }
  private sx = (x: number): number => this.middle + (x - this.camera.x) * this.scale;
  private sy = (y: number): number => this.floor - (y - this.camera.y) * this.scale;

  private shape(points: readonly (readonly [number, number])[], colour: string): void {
    const { pen } = this;
    pen.fillStyle = colour;
    pen.beginPath();
    points.forEach(([x, y], i) => (i ? pen.lineTo(x, y) : pen.moveTo(x, y)));
    pen.closePath();
    pen.fill();
  }
  private round(x: number, y: number, r: number, colour: string, squash = 1): void {
    const { pen } = this;
    pen.fillStyle = colour;
    pen.beginPath();
    pen.ellipse(x, y, r, r * squash, 0, 0, Math.PI * 2);
    pen.fill();
  }

  draw(scene: Scene): void {
    const { pen } = this;
    pen.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
    this.sky(scene);
    // From here on, a unit's a unit, and up is up.
    pen.save();
    pen.translate(this.sx(0), this.sy(0));
    pen.scale(this.scale, -this.scale);
    const [left, right] = [this.camera.x - this.middle / this.scale - 20, this.camera.x + (this.wide - this.middle) / this.scale + 20];
    this.doorway(scene);
    this.things(scene, left, right, false);
    this.ground(scene.walker.street, left, right);
    this.things(scene, left, right, true);
    for (const each of scene.loose) this.gift(each.gift, each.x, each.y, each.turn);
    this.person(scene);
    for (const { x, y, colour, size, left: time } of scene.puffs) {
      pen.globalAlpha = Math.min(1, time * 2);
      this.round(x, y, size, colour);
    }
    pen.globalAlpha = 1;
    this.mark(scene);
    pen.restore();
    this.weather(scene);
  }

  private sky({ house, walker, time, still }: Scene): void {
    const { pen, wide, high, camera, scale } = this;
    const late = house === null ? 0.5 + 0.5 * Math.sin(walker.hip.x / 2600) : house / 8;
    const at = late * 2;
    const [a, b] = [SKIES[Math.min(1, Math.floor(at))]!, SKIES[Math.min(2, Math.floor(at) + 1)]!];
    const sky = a.map((colour, i) => mix(colour, b[i]!, at - Math.min(1, Math.floor(at))));
    const horizon = this.floor - 60 * scale;
    // Bands, not a blend. There were only so many inks.
    [0, 0.42, 0.68, 0.86].forEach((from, i) => {
      pen.fillStyle = sky[i]!;
      pen.fillRect(0, horizon * from - 1, wide, high);
    });
    for (let i = 0; i < 46; i++) {
      const [x, y] = [luck(i) * wide, luck(i + 90) * horizon * 0.62];
      pen.globalAlpha = (0.25 + late * 0.6) * (still ? 0.8 : 0.6 + 0.4 * Math.sin(time * 1.4 + i * 2));
      pen.fillStyle = SNOW;
      pen.fillRect(x, y, i % 5 ? 2 : 3, i % 5 ? 2 : 3);
    }
    pen.globalAlpha = 1;
    const moon = Math.min(wide, high) * 0.075;
    this.round(wide * 0.8, horizon * 0.24, moon, '#f7ecd0');
    this.round(wide * 0.8 - moon * 0.42, horizon * 0.24 - moon * 0.12, moon * 0.86, sky[0]!);

    // Hills, and a castle nobody can afford to heat.
    const far = mix('#54607f', '#2a3a5a', late);
    const hill = (drift: number, base: number, tall: number, colour: string, wave: number): void => {
      pen.fillStyle = colour;
      pen.beginPath();
      pen.moveTo(0, high);
      for (let x = 0; x <= wide + 12; x += 12) {
        const u = (x / scale + camera.x * drift) / wave;
        pen.lineTo(x, horizon - (base + tall * (0.5 + 0.5 * Math.sin(u) * Math.cos(u * 0.43 + 1))) * scale);
      }
      pen.lineTo(wide, high);
      pen.fill();
    };
    hill(0.05, 60, 130, far, 170);
    const keep = wide * 0.24 - camera.x * 0.05 * scale;
    const top = horizon - 172 * scale;
    pen.fillStyle = far;
    for (const [x, w, h] of [[-46, 92, 40], [-46, 20, 66], [26, 20, 58], [-12, 26, 78]] as const) {
      pen.fillRect(keep + x * scale, top - h * scale, w * scale, (h + 90) * scale);
      for (let i = 0; i < w - 4; i += 9) pen.fillRect(keep + (x + i) * scale, top - (h + 5) * scale, 5 * scale, 6 * scale);
    }
    pen.fillStyle = WARM;
    pen.fillRect(keep - 2 * scale, top - 56 * scale, 5 * scale, 9 * scale);
    hill(0.1, 30, 70, mix('#454a70', '#22304e', late), 120);

    // The town, a street back, and then the backs of the gardens.
    this.row(0.22, 74, mix('#5b5f88', '#34456b', late), horizon, 1, sky[2]!);
    this.row(0.46, 118, mix('#474d76', '#2a3a5c', late), horizon + 26 * scale, 7, sky[2]!);
  }
  private row(drift: number, size: number, colour: string, base: number, seed: number, frost: string): void {
    const { pen, wide, high, camera, scale } = this;
    const shift = camera.x * drift;
    const first = Math.floor((shift - wide / scale / 2) / size) - 1;
    const last = first + Math.ceil(wide / scale / size) + 3;
    for (let i = first; i <= last; i++) {
      const x = wide / 2 + (i * size - shift) * scale;
      const n = i * 3 + seed;
      const tall = (size * (0.75 + luck(n) * 0.75)) * scale;
      const w = size * scale + 1;
      pen.fillStyle = colour;
      pen.fillRect(x, base - tall, w, high - base + tall);
      const peak = size * 0.34 * scale;
      if (luck(n + 1) < 0.7) {
        this.shape([[x, base - tall + 1], [x + w / 2, base - tall - peak], [x + w, base - tall + 1]], colour);
        pen.strokeStyle = frost;
        pen.lineWidth = 2.4 * scale;
        pen.beginPath();
        pen.moveTo(x, base - tall);
        pen.lineTo(x + w / 2, base - tall - peak);
        pen.lineTo(x + w, base - tall);
        pen.stroke();
      }
      pen.fillStyle = colour;
      pen.fillRect(x + w * 0.16, base - tall - peak * 1.05, w * 0.15, peak);
      for (let row = 0; row < 3; row++) {
        for (let column = 0; column < 2; column++) {
          if (luck(n * 7 + row * 2 + column) > 0.52) continue;
          pen.fillStyle = luck(n * 5 + row + column) < 0.3 ? '#e98f4a' : WARM;
          pen.fillRect(x + w * (0.24 + column * 0.34), base - tall + size * scale * (0.16 + row * 0.27), w * 0.15, size * scale * 0.15);
        }
      }
    }
  }

  private ground(street: Street, left: number, right: number): void {
    const { pen } = this;
    const deep = this.camera.y - 1600;
    for (const each of street.ground) {
      const { x0, x1, high = 0 } = each;
      const [y0, y1] = [each.y0 - high, each.y1 - high];
      const kind = high ? 'snow' : each.kind;
      if (x1 < left || x0 > right) continue;
      const [a, b] = [Math.max(x0, left), Math.min(x1, right)];
      const [ya, yb] = [heightAt({ ground: [each] }, a) - high, heightAt({ ground: [each] }, b) - high];
      if (kind === 'water') {
        pen.fillStyle = '#27506a';
        pen.fillRect(a, deep, b - a, y0 + 26 - deep);
        pen.fillStyle = '#8fc3cf';
        for (let x = Math.ceil(x0 / 17) * 17; x < x1 - 8; x += 17) pen.fillRect(x, y0 + 12 + luck(x) * 10, 9, 1.8);
        continue;
      }
      const body = kind === 'stone' || kind === 'wood' ? '#59627a' : '#b8c0cf';
      this.shape([[a - 0.4, deep], [b + 0.4, deep], [b + 0.4, yb], [a - 0.4, ya]], body);
      const top = kind === 'ice' ? '#9fdcea' : kind === 'wood' ? '#9a6a45' : kind === 'stone' ? '#d9d3c6' : SNOW;
      const thick = kind === 'ice' ? 9 : kind === 'snow' ? 14 : 7;
      this.shape([[a - 0.4, ya - thick], [b + 0.4, yb - thick], [b + 0.4, yb], [a - 0.4, ya]], top);
      if (kind === 'ice') {
        pen.fillStyle = '#f4ffff';
        for (let x = Math.ceil(x0 / 46) * 46; x < x1 - 22; x += 46) this.shape([[x, y0 + ((y1 - y0) * (x - x0)) / (x1 - x0) - 2], [x + 20, y0 + ((y1 - y0) * (x + 20 - x0)) / (x1 - x0) - 2], [x + 14, y0 + ((y1 - y0) * (x + 14 - x0)) / (x1 - x0) - 4.5], [x - 6, y0 + ((y1 - y0) * (x - 6 - x0)) / (x1 - x0) - 4.5]], '#f4ffff');
      }
      if (kind === 'snow') {
        pen.fillStyle = SHADE;
        for (let x = Math.ceil(a / 90) * 90; x < b - 30; x += 90) pen.fillRect(x + luck(x) * 30, heightAt({ ground: [each] }, x) - 30 - luck(x + 1) * 60, 26 + luck(x + 2) * 30, 2.4);
      }
    }
  }

  private things(scene: Scene, left: number, right: number, front: boolean): void {
    const { pen } = this;
    const { street, time: clock } = scene.walker;
    for (const thing of street.things) {
      const at = 'x' in thing ? thing.x : (thing.x0 + thing.x1) / 2;
      const half = 'x' in thing ? 80 : (thing.x1 - thing.x0) / 2 + 120;
      if (at + half < left || at - half > right) continue;
      if (thing.kind === 'cat' && front) {
        const woke = scene.cats.get(thing);
        const y = heightAt(street, at);
        const colour = ['#d98a3d', '#2a2c3a', '#efe6d8', '#8f8a86'][Math.floor(luck(thing.x0) * 4)]!;
        if (woke === undefined) {
          const w = (thing.x1 - thing.x0) / 2 - 8;
          const breath = scene.still ? 0 : Math.sin(scene.time * 2 + at) * 0.8;
          this.round(at - 4, y + 9, w * 0.72, colour, (10 + breath) / (w * 0.72));
          this.round(at + w * 0.52, y + 10, 9, colour);
          this.shape([[at + w * 0.52 - 8, y + 15], [at + w * 0.52 - 5, y + 24], [at + w * 0.52, y + 18]], colour);
          this.shape([[at + w * 0.52 + 8, y + 15], [at + w * 0.52 + 6, y + 24], [at + w * 0.52 + 1, y + 18]], colour);
          pen.strokeStyle = INK;
          pen.lineWidth = 1.3;
          pen.beginPath();
          pen.arc(at + w * 0.52 - 3, y + 11, 2, Math.PI, 0);
          pen.moveTo(at + w * 0.52 + 6, y + 11);
          pen.arc(at + w * 0.52 + 4, y + 11, 2, 0, Math.PI, true);
          pen.stroke();
          pen.strokeStyle = colour;
          pen.lineWidth = 6;
          pen.lineCap = 'round';
          pen.beginPath();
          pen.moveTo(at - w * 0.6, y + 5);
          pen.quadraticCurveTo(at - w * 1.05, y + 2, at - w * 0.95, y + 12);
          pen.stroke();
        } else {
          const gone = scene.time - woke;
          if (gone > 1.6) continue;
          const [x, up] = [at - gone * 420, y + 14 + Math.abs(Math.sin(gone * 9)) * 60 * Math.max(0, 1 - gone)];
          this.round(x, up, 24, colour, 0.42);
          this.round(x - 24, up + 9, 9, colour);
          this.shape([[x - 31, up + 14], [x - 30, up + 24], [x - 23, up + 17]], colour);
          this.shape([[x + 18, up], [x + 44, up + 30], [x + 38, up + 32], [x + 14, up + 6]], colour);
          for (const leg of [-16, -8, 12, 19]) this.shape([[x + leg - 3, up], [x + leg + 3, up], [x + leg + (leg < 0 ? -8 : 10), up - 17]], colour);
        }
      } else if (thing.kind === 'sheep' && front) {
        const { x, way } = sheepAt(thing, clock);
        const y = heightAt(street, x);
        const trot = Math.sin(clock * 11) * 4;
        pen.fillStyle = INK;
        for (const [leg, by] of [[-13, trot], [-7, -trot], [8, trot], [14, -trot]] as const) pen.fillRect(x + leg + by - 2, y, 4, 18);
        for (const [dx, dy, r] of [[-15, 27, 12], [0, 31, 15], [14, 28, 12], [-7, 22, 12], [8, 21, 12]] as const) this.round(x + dx, y + dy, r, '#f6efdf');
        this.round(x + way * 26, y + 31, 8, INK, 1.15);
        this.shape([[x + way * 21, y + 38], [x + way * 12, y + 41], [x + way * 20, y + 33]], INK);
        this.round(x + way * 28, y + 34, 1.7, '#fff');
      } else if (thing.kind === 'lamp' && !front) {
        const y = heightAt(street, thing.x);
        const on = scene.walker.lamp >= thing.x;
        pen.fillStyle = INK;
        pen.fillRect(thing.x - 2.5, y, 5, 190);
        pen.fillRect(thing.x - 8, y, 16, 12);
        if (on) {
          pen.globalAlpha = 0.22;
          this.round(thing.x, y + 206, 60, WARM);
          pen.globalAlpha = 1;
        }
        this.shape([[thing.x - 8, y + 190], [thing.x + 8, y + 190], [thing.x + 13, y + 220], [thing.x - 13, y + 220]], on ? '#ffe3a0' : '#55607a');
        this.shape([[thing.x - 16, y + 219], [thing.x + 16, y + 219], [thing.x, y + 234]], INK);
      } else if ('high' in thing && front) {
        const y = stretchAt(street, thing.x).y0 - thing.high;
        const { x, high } = thing;
        if (thing.kind === 'bin') {
          pen.fillStyle = '#7e8798';
          pen.fillRect(x - 18, y, 36, high - 7);
          pen.fillStyle = '#5d6677';
          for (const dx of [-11, -3, 5, 13]) pen.fillRect(x + dx, y, 2.5, high - 9);
          pen.fillStyle = '#9aa3b3';
          pen.fillRect(x - 21, y + high - 9, 42, 6);
          pen.fillStyle = SNOW;
          pen.fillRect(x - 20, y + high - 4, 40, 4.4);
        } else if (thing.kind === 'gate') {
          pen.fillStyle = '#7a4d33';
          pen.fillRect(x - 7, y, 14, high);
          pen.fillStyle = '#996645';
          pen.fillRect(x - 7, y, 5, high);
          pen.fillStyle = SNOW;
          pen.fillRect(x - 8, y + high - 3, 16, 4);
        } else if (thing.kind === 'sledge') {
          pen.fillStyle = SHADE;
          pen.fillRect(x - 43, y, 86, high - 7);
          pen.strokeStyle = RED;
          pen.lineWidth = 5;
          pen.lineCap = 'round';
          pen.beginPath();
          pen.moveTo(x - 38, y + 3);
          pen.lineTo(x + 34, y + 3);
          pen.quadraticCurveTo(x + 52, y + 4, x + 44, y + high);
          pen.stroke();
          pen.fillStyle = '#b97b4b';
          pen.fillRect(x - 43, y + high - 7, 86, 7);
        } else if (thing.kind === 'wall') {
          pen.fillStyle = '#6b7389';
          pen.fillRect(x - 17, y, 34, high);
          pen.fillStyle = '#8790a5';
          for (let row = 0; row * 11 < high - 8; row++) for (const dx of [-15, 1]) pen.fillRect(x + dx + (row % 2 ? 4 : 0), y + row * 11 + 1.5, 11, 8);
          pen.fillStyle = SNOW;
          pen.fillRect(x - 19, y + high - 6, 38, 6.4);
        } else {
          pen.fillStyle = SHADE;
          pen.fillRect(x - 22, y, 44, high);
          this.round(x, y + 16, 26, SNOW, 0.8);
          this.round(x, y + high - 13, 17, '#fffaf0', 0.85);
          this.shape([[x - 13, y + high - 12], [x - 32, y + high - 15], [x - 13, y + high - 18]], '#e98f4a');
          this.round(x - 7, y + high - 8, 2, INK);
          pen.fillStyle = RED;
          pen.fillRect(x - 17, y + 27, 34, 6);
        }
      }
    }
  }

  private doorway(scene: Scene): void {
    const { pen } = this;
    const { street } = scene.walker;
    const x = street.door;
    if (x - 260 > this.camera.x + (this.wide - this.middle) / this.scale) return;
    const y = heightAt(street, x + 20);
    const { open, last } = scene;
    const lit = !last || open > 0;
    // The house is cut open, so you can see in when there's something to see.
    pen.fillStyle = scene.tint;
    pen.fillRect(x - 8, y - 60, 620, 430);
    pen.fillStyle = mix(scene.tint, '#16202f', 0.28);
    for (let row = 0; row < 13; row++) for (let i = 0; i < 14; i++) if (luck(row * 17 + i) < 0.3) pen.fillRect(x + 6 + i * 44 + (row % 2) * 20, y - 30 + row * 30, 30, 12);
    this.shape([[x - 40, y + 366], [x + 640, y + 366], [x + 570, y + 480], [x + 40, y + 480]], INK);
    this.shape([[x - 44, y + 362], [x + 640, y + 362], [x + 640, y + 376], [x - 38, y + 376]], SNOW);
    const inside = lit ? mix('#6b4a37', '#ffcf7a', 0.25 + open * 0.6) : '#1d2636';
    pen.fillStyle = '#efe6d2';
    pen.fillRect(x + 14, y - 8, 142, 268);
    pen.fillStyle = inside;
    pen.fillRect(x + 24, y - 8, 122, 258);
    if (open > 0) this.hosts(scene, x + 84, y);
    // The door swings in.
    const swing = 122 * (1 - open * 0.86);
    pen.fillStyle = last ? '#2f5d57' : RED;
    pen.fillRect(x + 24, y - 8, swing, 258);
    pen.fillStyle = mix(last ? '#2f5d57' : RED, '#16202f', 0.3);
    if (open < 0.5) for (const [px, py] of [[36, 20], [90, 20], [36, 130], [90, 130]] as const) pen.fillRect(x + 24 + ((px - 24) * swing) / 122, y + py, (44 * swing) / 122, 92);
    this.round(x + 24 + swing * 0.9, y + 116, 5, WARM);
    // A window, and a lantern.
    pen.fillStyle = '#efe6d2';
    pen.fillRect(x + 212, y + 70, 132, 150);
    pen.fillStyle = lit ? WARM : '#26324a';
    pen.fillRect(x + 220, y + 78, 116, 134);
    pen.fillStyle = '#efe6d2';
    pen.fillRect(x + 275, y + 78, 6, 134);
    pen.fillRect(x + 220, y + 142, 116, 6);
    if (lit) {
      pen.globalAlpha = 0.25;
      this.round(x + 2, y + 236, 46, WARM);
      pen.globalAlpha = 1;
    }
    this.shape([[x - 8, y + 220], [x + 8, y + 220], [x + 11, y + 246], [x - 11, y + 246]], lit ? '#ffe3a0' : '#55607a');
    this.shape([[x - 14, y + 245], [x + 14, y + 245], [x, y + 258]], INK);
  }

  /** Whoever's in. At the last house, that's everybody. */
  private hosts(scene: Scene, x: number, y: number): void {
    const { pen } = this;
    const bob = scene.still ? 0 : Math.sin(scene.time * 7);
    const one = (dx: number, tall: number, wide: number, dress: string, hair: string, bun: boolean, n: number): void => {
      const up = y + Math.max(0, bob * (n % 2 ? 3 : -3));
      this.shape([[x + dx - wide, y - 8], [x + dx + wide, y - 8], [x + dx + wide * 0.62, up + tall * 0.68], [x + dx - wide * 0.62, up + tall * 0.68]], dress);
      if (bun) this.round(x + dx, up + tall + 6, 8, hair);
      this.round(x + dx, up + tall * 0.86, 18, hair, 1.05);
      this.round(x + dx - 2, up + tall * 0.83, 14.5, ['#f0c4a0', '#c98d66', '#f3cfb0', '#8a5a3f'][n % 4]!);
      this.round(x + dx - 9, up + tall * 0.86, 1.9, INK);
      this.round(x + dx + 2, up + tall * 0.86, 1.9, INK);
      pen.strokeStyle = INK;
      pen.lineWidth = 2;
      pen.beginPath();
      pen.arc(x + dx - 3.5, up + tall * 0.8, 5, Math.PI, 0);
      pen.stroke();
    };
    const all: [number, number, number, string, string, boolean][] = [
      [0, 128, 34, '#3f6f8f', '#e8e2da', true],
      [-14, 134, 28, '#7d4f8a', '#7a5a48', true],
      [6, 150, 30, '#7c8b45', '#d9d4cc', false],
      [0, 92, 26, '#e0a03c', '#7a3a22', true],
      [4, 158, 32, '#23283a', '#5a4436', false],
      [0, 140, 42, '#6f7f4c', '#b0a79c', false],
      [2, 146, 34, '#28477a', '#f2eee6', false],
      [0, 142, 28, '#b8475a', '#2a2430', true],
    ];
    if (scene.house === null || scene.last) all.forEach((each, i) => i % 3 !== 1 && one(-38 + (i / 7) * 80, each[1], each[2] * 0.7, each[3], each[4], each[5], i));
    else {
      const n = scene.house;
      if (n === 1) one(22, 130, 26, '#4d7f73', '#c9b7a4', true, 2);
      one(...all[n]!, n);
    }
  }

  private gift(gift: Gift, x: number, y: number, turn: number): void {
    const { pen } = this;
    pen.save();
    pen.translate(x, y);
    pen.rotate(turn);
    if (gift === 'coal') {
      this.shape([[-10, 0], [9, 0], [11, 8], [4, 15], [-6, 14], [-12, 7]], '#0d1119');
      this.shape([[-4, 6], [3, 5], [5, 11], [-2, 12]], '#4b566b');
    } else if (gift === 'shortbread') {
      pen.fillStyle = RED;
      pen.fillRect(-11, 0, 22, 12);
      pen.fillStyle = '#2f5d57';
      pen.fillRect(-11, 4, 22, 3);
      pen.fillRect(-3, 0, 3, 12);
      pen.fillStyle = WARM;
      pen.fillRect(-12, 11, 24, 4);
    } else if (gift === 'salt') {
      this.shape([[-7, 0], [7, 0], [5, 15], [-5, 15]], '#f6efdf');
      this.round(0, 16, 5.4, '#9aa3b3', 0.8);
      pen.fillStyle = '#5f86a8';
      pen.fillRect(-6.4, 4, 12.8, 5);
    } else {
      pen.fillStyle = '#2f5d57';
      pen.fillRect(-6, 0, 12, 19);
      this.shape([[-6, 19], [6, 19], [2.6, 25], [-2.6, 25]], '#2f5d57');
      pen.fillRect(-2.6, 24, 5.2, 8);
      pen.fillStyle = WARM;
      pen.fillRect(-6, 5, 12, 8);
      pen.fillStyle = RED;
      pen.fillRect(-3, 31, 6, 3.5);
    }
    pen.restore();
  }

  private person({ walker, time, still }: Scene): void {
    const { pen } = this;
    const { hip, feet, lean, tilt, tray, full, street } = walker;
    const far = walker.feet[0].x > walker.feet[1].x ? 0 : 1;
    const wind = street.things.reduce((sum, thing) => (thing.kind === 'gust' && hip.x > thing.x0 && hip.x < thing.x1 ? gustAt(walker.time) * Math.sign(thing.push) : sum), 0);
    const leg = (which: 0 | 1, colour: string): void => {
      const foot = feet[which];
      const top = { x: hip.x + Math.sin(lean) * 4, y: hip.y + 8 };
      let ankle = { x: foot.x, y: foot.y + 9 };
      if (walker.state === 'fallen') {
        const way = Math.sign(walker.lean);
        const part = Math.min(1, Math.abs(walker.lean) / 1.5);
        ankle = { x: hip.x + (foot.x - hip.x) * (1 - part) + (-way * 118 + (which ? 18 : -18)) * part, y: Math.max(ankle.y, hip.y + 30 + which * 34) * part + ankle.y * (1 - part) };
      }
      const bend = knee(top, ankle);
      pen.strokeStyle = colour;
      pen.lineCap = 'round';
      pen.lineJoin = 'round';
      pen.lineWidth = 15;
      pen.beginPath();
      pen.moveTo(top.x, top.y);
      pen.lineTo(bend.x, bend.y);
      pen.stroke();
      pen.lineWidth = 11.5;
      pen.beginPath();
      pen.moveTo(bend.x, bend.y);
      pen.lineTo(ankle.x, ankle.y + 5);
      pen.stroke();
      // Boots he was told he'd grow into.
      pen.save();
      pen.translate(ankle.x, ankle.y - 9);
      const slope = stretchAt(street, foot.x);
      if (walker.state === 'fallen') pen.rotate(Math.sign(walker.lean) * -0.7);
      else if (foot.down) pen.rotate(Math.atan2(slope.y1 - slope.y0, slope.x1 - slope.x0));
      else pen.rotate(Math.max(-0.5, Math.min(0.35, (foot.x - hip.x) / 260)));
      const boot = colour === COAT ? '#0d1119' : '#141a27';
      pen.fillStyle = boot;
      pen.beginPath();
      pen.moveTo(-9, 0);
      pen.lineTo(24, 0);
      pen.quadraticCurveTo(28, 11, 14, 14);
      pen.lineTo(7, 25);
      pen.lineTo(-8, 25);
      pen.closePath();
      pen.fill();
      pen.fillStyle = '#5b6a86';
      pen.fillRect(10, 8, 9, 2);
      pen.fillStyle = '#6b3f2a';
      pen.fillRect(-9.5, -0.5, 35, 3);
      pen.restore();
    };
    leg(far, '#243049');

    pen.save();
    pen.translate(hip.x, hip.y);
    pen.rotate(-lean);
    // The arm at the back, for balance.
    pen.strokeStyle = '#243049';
    pen.lineWidth = 12;
    pen.lineCap = 'round';
    const flap = still ? 0 : Math.sin(time * 9) * Math.min(1, Math.abs(walker.leaning) + walker.tired * 0.12) * 10;
    pen.beginPath();
    pen.moveTo(-4, 88);
    pen.quadraticCurveTo(-34, 74 + lean * 60, -52, 78 - lean * 70 + flap);
    pen.stroke();
    this.round(-55, 78 - lean * 70 + flap, 6.5, '#f0c4a0');
    pen.restore();
    leg((1 - far) as 0 | 1, COAT);

    pen.save();
    pen.translate(hip.x, hip.y);
    pen.rotate(-lean);
    const belly = full * 24;
    pen.fillStyle = COAT;
    pen.beginPath();
    pen.moveTo(-18, 98);
    pen.quadraticCurveTo(-24, 40, -30 - wind * 14, -26);
    pen.quadraticCurveTo(-4 - wind * 10, -18, 20 + belly * 0.5, -20);
    pen.quadraticCurveTo(24 + belly * 1.7, 30, 17, 96);
    pen.quadraticCurveTo(0, 110, -18, 98);
    pen.fill();
    pen.fillStyle = WARM;
    for (const [bx, by] of [[14 + belly * 0.62, 68], [16 + belly * 0.85, 46], [16 + belly * 0.72, 24]] as const) this.round(bx, by, 2.6, WARM);
    // Head: a long one.
    const skin = '#e9b48c';
    pen.fillStyle = skin;
    pen.fillRect(-7, 98, 15, 16);
    pen.beginPath();
    pen.moveTo(-13, 112);
    pen.quadraticCurveTo(-3, 103, 10, 108);
    pen.lineTo(14, 119);
    pen.lineTo(28, 121);
    pen.quadraticCurveTo(29, 126, 14, 135);
    pen.lineTo(14, 150);
    pen.lineTo(-14, 150);
    pen.closePath();
    pen.fill();
    pen.fillStyle = '#17131a';
    this.shape([[-17, 152], [-17, 116], [-8, 120], [-4, 136], [3, 141], [3, 152]], '#17131a');
    this.shape([[4, 139], [15, 137], [15, 141], [5, 143]], '#17131a');
    const worried = Math.abs(lean) > 0.3 || walker.state === 'fallen';
    this.round(9.5, 132, worried ? 3.4 : 2, worried ? '#fff' : INK);
    if (worried) this.round(10.5, 132, 1.5, INK);
    pen.strokeStyle = '#7c3d2c';
    pen.lineWidth = 2;
    pen.beginPath();
    if (worried) pen.arc(8, 112.5, 3, 0, Math.PI * 2);
    else pen.arc(7, 117, 5, Math.PI * 1.15, Math.PI * 1.9);
    pen.stroke();
    // The hat.
    const lid = walker.state === 'fallen' ? Math.min(60, Math.abs(lean) * 38) : Math.max(0, -walker.hip.vy * 0.02);
    pen.save();
    pen.translate(0, 148 + lid);
    pen.rotate(-0.06);
    pen.fillStyle = INK;
    this.shape([[-15, 2], [15, 2], [18, 46], [-18, 46]], INK);
    pen.fillRect(-25, -1, 50, 6);
    pen.fillStyle = RED;
    pen.fillRect(-15.6, 6, 31.2, 7);
    pen.restore();
    // A scarf, which knows about the wind.
    const blow = still ? 0.3 : 0.35 + wind * 0.65;
    const wave = still ? 0 : Math.sin(time * (3 + wind * 9)) * 6;
    pen.lineWidth = 11;
    for (const [colour, width, dash] of [[RED, 12, []], ['#f2c14e', 12, [2, 9]], ['#2f5d57', 4, []]] as const) {
      pen.strokeStyle = colour;
      pen.lineWidth = width;
      pen.setLineDash([...dash]);
      pen.lineCap = 'butt';
      pen.beginPath();
      pen.moveTo(14, 103);
      pen.quadraticCurveTo(0, 95, -13, 102);
      pen.quadraticCurveTo(-34, 98 + wave, -36 - blow * 52, 60 + blow * 40 - wave);
      pen.stroke();
    }
    pen.setLineDash([]);
    pen.restore();

    // The tray's kept as level as he can.
    const [sx, sy] = [hip.x + Math.sin(lean) * 86 + Math.cos(lean) * 8, hip.y + Math.cos(lean) * 86 - Math.sin(lean) * 8];
    const [hx, hy] = [hip.x + Math.sin(lean) * 62 + Math.cos(lean) * (74 + belly * 0.4), hip.y + Math.cos(lean) * 62 - Math.sin(lean) * 74];
    pen.strokeStyle = '#1a2338';
    pen.lineWidth = 12.5;
    pen.lineCap = 'round';
    pen.beginPath();
    pen.moveTo(sx, sy);
    pen.quadraticCurveTo((sx + hx) / 2 - 2, (sy + hy) / 2 - 22, hx - 6, hy - 9);
    pen.stroke();
    this.round(hx, hy - 6, 7, '#e9b48c');
    pen.save();
    pen.translate(hx, hy);
    pen.rotate(-tilt);
    pen.fillStyle = '#d9b25c';
    pen.fillRect(-54, 0, 108, 4.5);
    pen.fillRect(-56, 0, 4, 8);
    pen.fillRect(52, 0, 4, 8);
    for (const { gift, at, on } of tray) if (on) this.gift(gift, at, 4.5, 0);
    pen.restore();
  }

  /** Where the tray is, for things that come off it. */
  static tray(walker: Walker, at: number): { x: number; y: number } {
    const { hip, lean, full, tilt } = walker;
    const out = 74 + full * 24 * 0.4;
    return { x: hip.x + Math.sin(lean) * 62 + Math.cos(lean) * out + Math.cos(tilt) * at, y: hip.y + Math.cos(lean) * 62 - Math.sin(lean) * out - Math.sin(tilt) * at + 5 };
  }

  /** Where the foot would come down. */
  private mark({ walker, time, still }: Scene): void {
    const { pen } = this;
    if (walker.held === null || walker.state !== 'walking') return;
    const foot = walker.feet[walker.held];
    const ground = under(walker.street, foot.x);
    const cat = walker.street.things.some((thing) => thing.kind === 'cat' && !walker.awake.has(thing) && foot.x + 21 > thing.x0 && foot.x - 9 < thing.x1);
    const bad = cat || ground.kind === 'water';
    const spent = Math.min(1, walker.tired / 4.6);
    pen.strokeStyle = bad ? '#ff5a3d' : '#ffd84a';
    pen.lineWidth = 3.4;
    pen.lineCap = 'round';
    pen.beginPath();
    if (bad) {
      pen.moveTo(foot.x - 2, ground.y + 2);
      pen.lineTo(foot.x + 14, ground.y + 14);
      pen.moveTo(foot.x + 14, ground.y + 2);
      pen.lineTo(foot.x - 2, ground.y + 14);
    } else {
      pen.moveTo(foot.x - 9, ground.y + 1.5);
      pen.lineTo(foot.x + 24, ground.y + 1.5);
    }
    pen.stroke();
    // How long the other leg's got.
    const stand = walker.feet[1 - walker.held]!;
    pen.strokeStyle = spent > 0.6 ? '#ff5a3d' : '#ffd84a';
    pen.globalAlpha = spent > 0.6 && !still ? 0.6 + 0.4 * Math.sin(time * 16) : 0.9;
    pen.lineWidth = 4;
    pen.beginPath();
    pen.arc(stand.x + 6, stand.y - 26, 11, Math.PI / 2, Math.PI / 2 + Math.PI * 2 * (1 - spent));
    pen.stroke();
    pen.globalAlpha = 1;
  }

  private weather({ walker, time, still }: Scene): void {
    const { pen, wide, high } = this;
    const { hip, street } = walker;
    const wind = street.things.reduce((sum, thing) => (thing.kind === 'gust' && hip.x > thing.x0 - 80 && hip.x < thing.x1 ? gustAt(walker.time) * thing.push : sum), 0);
    pen.fillStyle = '#fffaf0';
    if (!still) {
      for (let i = 0; i < 60; i++) {
        const deep = 0.4 + luck(i + 5) * 0.8;
        const x = (luck(i) * wide + time * (14 + wind * 26) * deep - this.camera.x * this.scale * deep * 0.5) % (wide + 20);
        const y = (luck(i + 40) * high + time * 34 * deep) % (high + 10);
        this.round((x + wide + 20) % (wide + 20) - 10, y, 1.5 * deep + 0.6, '#fffaf0');
      }
    }
    if (Math.abs(wind) > 0.3) {
      pen.strokeStyle = '#fffaf0';
      pen.lineCap = 'round';
      for (let i = 0; i < 9; i++) {
        const x = still ? luck(i) * wide : ((luck(i) * wide + time * 900 * Math.sign(wind)) % (wide + 300)) - 150;
        const y = high * (0.15 + luck(i + 3) * 0.55);
        pen.globalAlpha = Math.min(0.55, Math.abs(wind) * 0.09);
        pen.lineWidth = 2.5;
        pen.beginPath();
        pen.moveTo(x, y);
        pen.quadraticCurveTo(x + 70, y - 12, x + 150, y);
        pen.stroke();
      }
      pen.globalAlpha = 1;
    }
  }
}
