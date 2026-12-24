import { Fuse, moment, PLAIN, ROUND, SHELLS, STILL, type Star } from './fireworks';
import type { Pen } from './scene';

/** Paints New Year's Eve behind the links in `#new-year`: the roofs, the stars and a firework for each link. */

interface Firework {
  readonly link: HTMLElement;
  readonly stars: readonly Star[];
  readonly fuse: Fuse;
}

interface House {
  readonly x: number;
  readonly wide: number;
  readonly tall: number;
  readonly kind: number;
}

const MOST_PIXELS = 14e6;
const CREAM = '#fff1d8';

/** The same every time, so that nothing jumps when the window changes size. */
function scatter(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

export class Sky {
  private readonly fireworks: readonly Firework[];
  private readonly glows = new Map<string, HTMLCanvasElement>();
  private width = 0;
  private height = 0;
  private ratio = 1;
  private seen = false;

  constructor(
    private readonly place: HTMLElement,
    private readonly back: HTMLCanvasElement,
    private readonly front: HTMLCanvasElement,
  ) {
    this.fireworks = [...place.querySelectorAll<HTMLElement>('li a')].map((link, i) => {
      const fuse = new Fuse(-0.3 - ((i * 2.3) % ROUND));
      const liven = (): void => {
        fuse.lively = link.matches(':hover') || link.matches(':focus-visible');
      };
      for (const event of ['pointerenter', 'pointerleave', 'focus', 'blur']) link.addEventListener(event, liven);
      return { link, stars: SHELLS[link.id] ?? PLAIN, fuse };
    });
  }

  /** What stands still. Call again whenever the layout changes. */
  paint(): void {
    const box = this.place.getBoundingClientRect();
    this.width = box.width;
    this.height = box.height;
    if (!box.width || !box.height) return;
    this.ratio = Math.min(devicePixelRatio || 1, 2, 8000 / box.height, Math.sqrt(MOST_PIXELS / (box.width * box.height)));
    for (const canvas of [this.back, this.front]) {
      canvas.width = Math.round(box.width * this.ratio);
      canvas.height = Math.round(box.height * this.ratio);
    }
    const pen = this.back.getContext('2d');
    if (!pen) return;
    pen.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
    this.paintNight(pen);
    this.paintTown(pen);
    paintEaves(pen, this.width);
  }

  advance(seconds: number): void {
    if (!this.seen) return;
    for (const { fuse } of this.fireworks) fuse.advance(seconds);
  }

  draw(still: boolean): void {
    const box = this.place.getBoundingClientRect();
    this.seen = box.height > 0 && box.bottom > 0 && box.top < innerHeight;
    const pen = this.front.getContext('2d');
    if (!pen || !this.seen) return;
    pen.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
    // Only what is on the screen.
    const from = Math.max(0, -box.top);
    pen.clearRect(0, from - 2, this.width, innerHeight + 4);
    pen.globalCompositeOperation = 'lighter';
    for (const { link, stars, fuse } of this.fireworks) {
      const spot = link.querySelector('.burst')!.getBoundingClientRect();
      if (spot.top > innerHeight + 400 || spot.bottom < -100) continue;
      this.drawFirework(pen, stars, still ? STILL : fuse.time, spot.left + spot.width / 2 - box.left, spot.top + spot.height / 2 - box.top, spot.width / 2);
    }
    pen.globalAlpha = 1;
    pen.globalCompositeOperation = 'source-over';
  }

  private drawFirework(pen: Pen, stars: readonly Star[], time: number, x: number, y: number, radius: number): void {
    const { rise, open, glow, age } = moment(time);
    if (glow <= 0) return;
    if (open === 0) {
      // Up from beneath its own name, so that rockets never cross another burst.
      const from = y + radius * 1.5;
      const at = from + (y - from) * rise;
      const wobble = Math.sin(time * 26) * radius * 0.012;
      const tail = pen.createLinearGradient(0, at, 0, at + radius * 0.6);
      tail.addColorStop(0, 'rgb(255 226 160 / 90%)');
      tail.addColorStop(1, 'rgb(255 140 60 / 0%)');
      pen.globalAlpha = 1 - rise * 0.35;
      pen.fillStyle = tail;
      pen.fillRect(x + wobble - 1.5, at, 3, radius * 0.6);
      this.drawStar(pen, x + wobble, at, 13, CREAM);
      return;
    }
    const flash = Math.max(0, 1 - age / 0.5);
    if (flash > 0) {
      pen.globalAlpha = flash * 0.8;
      this.drawStar(pen, x, y, radius * 1.7, CREAM);
    }
    pen.globalAlpha = glow * 0.16;
    this.drawStar(pen, x, y, radius * 2, stars[0]?.colour ?? CREAM);
    // Hanging in the air, and coming down a little.
    const sag = radius * 0.012 * age * age * (time < 6.8 ? 0.25 : 1);
    const size = Math.max(7, radius * 0.1);
    pen.lineCap = 'round';
    stars.forEach((star, i) => {
      const twinkle = open < 0.98 ? 1 : 0.72 + 0.28 * Math.sin(time * 7 + i * 2.4);
      const sx = x + star.x * radius * open;
      const sy = y + star.y * radius * open + sag;
      if (open < 0.985) {
        // A streak from where it was a moment ago.
        const before = Math.max(0, open - 0.3 * (1 - open) - 0.05);
        pen.globalAlpha = glow * (1 - open) * 0.8;
        pen.strokeStyle = star.colour;
        pen.lineWidth = Math.max(1, size * 0.14);
        pen.beginPath();
        pen.moveTo(x + star.x * radius * before, y + star.y * radius * before);
        pen.lineTo(sx, sy);
        pen.stroke();
      }
      pen.globalAlpha = glow * twinkle;
      this.drawStar(pen, sx, sy, size * star.size, star.colour);
    });
  }

  private drawStar(pen: Pen, x: number, y: number, radius: number, colour: string): void {
    pen.drawImage(this.glow(colour), x - radius, y - radius, radius * 2, radius * 2);
  }

  /** A soft dot, kept so that hundreds of them cost next to nothing. */
  private glow(colour: string): HTMLCanvasElement {
    let dot = this.glows.get(colour);
    if (dot) return dot;
    dot = document.createElement('canvas');
    dot.width = dot.height = 64;
    const pen = dot.getContext('2d');
    if (pen) {
      const light = pen.createRadialGradient(32, 32, 0, 32, 32, 32);
      light.addColorStop(0, '#fff');
      light.addColorStop(0.16, colour);
      light.addColorStop(0.32, `color-mix(in srgb, ${colour} 45%, transparent)`);
      light.addColorStop(1, 'transparent');
      pen.fillStyle = light;
      pen.fillRect(0, 0, 64, 64);
    }
    this.glows.set(colour, dot);
    return dot;
  }

  private paintNight(pen: Pen): void {
    const { width, height } = this;
    const night = pen.createLinearGradient(0, 0, 0, height);
    night.addColorStop(0, '#0a0d2c');
    night.addColorStop(0.55, '#1a1d52');
    night.addColorStop(1, '#4a3a7c');
    pen.fillStyle = night;
    pen.fillRect(0, 0, width, height);
    const chance = scatter(77);
    pen.fillStyle = CREAM;
    for (let i = (width * height) / 9000; i > 0; i--) {
      const x = chance() * width;
      const y = chance() * height;
      pen.globalAlpha = (0.2 + chance() * 0.5) * (1 - (y / height) * 0.7);
      pen.beginPath();
      pen.arc(x, y, 0.6 + chance() * 0.9, 0, Math.PI * 2);
      pen.fill();
    }
    pen.globalAlpha = 1;
  }

  /** Two rows of snowy roofs along the bottom, where somebody is still up. */
  private paintTown(pen: Pen): void {
    const { width, height } = this;
    const unit = Math.min(1, 0.55 + width / 2600);
    for (const row of [
      { wall: '#2b2660', snow: '#8f8cc8', lift: 74, seed: 5, lit: 0.35 },
      { wall: '#161237', snow: '#dfe4fb', lift: 0, seed: 23, lit: 0.55 },
    ]) {
      const chance = scatter(row.seed);
      const houses: House[] = [];
      for (let x = -40 * unit; x < width + 20; ) {
        const house: House = { x, wide: (70 + chance() * 80) * unit, tall: (64 + chance() * 62) * unit, kind: Math.floor(chance() * 4) };
        houses.push(house);
        x += house.wide - 1;
      }
      // Every wall before any roof, so that no house stands on its neighbour's snow.
      for (const house of houses) paintWalls(pen, house, height - row.lift * unit, unit, row.wall, () => chance() < row.lit);
      for (const house of houses) paintRoof(pen, house, height - row.lift * unit, unit, row.snow);
    }
    pen.fillStyle = '#eef1ff';
    pen.beginPath();
    pen.moveTo(0, height);
    pen.lineTo(0, height - 16);
    for (let x = 0; x <= width; x += 60) pen.quadraticCurveTo(x + 30, height - 24 + ((x / 60) % 3) * 4, x + 60, height - 15);
    pen.lineTo(width, height);
    pen.fill();
  }
}

function peakOf({ tall, kind }: House, ground: number, unit: number): number {
  return ground - tall - (kind === 3 ? 74 : 34) * unit;
}

function paintWalls(pen: Pen, house: House, ground: number, unit: number, wall: string, lit: () => boolean): void {
  const { x, wide, tall, kind } = house;
  const eaves = ground - tall;
  const peak = peakOf(house, ground, unit);
  pen.fillStyle = wall;
  pen.fillRect(x, eaves, wide, tall + 80 * unit);
  if (kind === 1) pen.fillRect(x + wide * 0.68, peak - 4 * unit, 11 * unit, 34 * unit);
  pen.beginPath();
  pen.moveTo(x, eaves + 1);
  pen.lineTo(x + wide / 2, peak);
  pen.lineTo(x + wide, eaves + 1);
  pen.fill();
  const pane = 11 * unit;
  const across = Math.max(1, Math.floor(wide / (30 * unit)));
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < across; i++) {
      pen.fillStyle = lit() ? '#ffcf70' : 'rgb(255 255 255 / 7%)';
      pen.fillRect(x + ((i + 0.5) * wide) / across - pane / 2, eaves + (14 + row * 30) * unit, pane, pane * 1.4);
    }
  }
}

function paintRoof(pen: Pen, house: House, ground: number, unit: number, snow: string): void {
  const { x, wide, tall, kind } = house;
  const peak = peakOf(house, ground, unit);
  const over = 5 * unit;
  pen.strokeStyle = pen.fillStyle = snow;
  pen.lineWidth = 7 * unit;
  pen.lineCap = pen.lineJoin = 'round';
  pen.beginPath();
  pen.moveTo(x - over, ground - tall);
  pen.lineTo(x + wide / 2, peak);
  pen.lineTo(x + wide + over, ground - tall);
  pen.stroke();
  if (kind !== 1) return;
  pen.beginPath();
  pen.roundRect(x + wide * 0.68 - 2 * unit, peak - 9 * unit, 15 * unit, 7 * unit, 3 * unit);
  pen.fill();
}

/** The edge of the house that the globes are in, seen from outside, with icicles. */
function paintEaves(pen: Pen, width: number): void {
  const chance = scatter(9);
  for (let x = 4; x < width; x += 9 + chance() * 16) {
    const long = 10 + chance() ** 2 * 40;
    const ice = pen.createLinearGradient(0, 24, 0, 28 + long);
    ice.addColorStop(0, '#dfe9ff');
    ice.addColorStop(1, 'rgb(150 180 255 / 45%)');
    pen.fillStyle = ice;
    pen.beginPath();
    pen.moveTo(x - 4, 24);
    pen.quadraticCurveTo(x - 1, 30, x, 28 + long);
    pen.quadraticCurveTo(x + 1, 30, x + 4, 24);
    pen.fill();
  }
  pen.fillStyle = '#4b1626';
  pen.fillRect(0, 0, width, 14);
  pen.fillStyle = '#fff';
  pen.beginPath();
  pen.moveTo(0, 10);
  for (let x = 0; x < width; x += 46) pen.quadraticCurveTo(x + 23, 8 - chance() * 7, x + 46, 11);
  pen.lineTo(width + 46, 24);
  for (let x = width + 46; x > -46; x -= 38) pen.quadraticCurveTo(x - 19, 32 + chance() * 7, x - 38, 25);
  pen.fill();
}
