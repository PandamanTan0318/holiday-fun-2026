import { M, NATURE } from './matter';
import { mix, poseOf } from './sprites';
import { BRIGHT, HIGH, PATCH, PATCHES_HIGH, PATCHES_WIDE, WIDE, type World } from './world';

type Pen = CanvasRenderingContext2D;
const CELL_SHADOW = 0.3;
/** How dark it is under the lid, for each of red, green and blue. */
const GLOOM = [0.26, 0.29, 0.5] as const;

/** Colours as the bytes of a picture, for writing four at a time. */
const bytes = (ink: number): number => (0xff000000 | ((ink & 255) << 16) | (ink & 0xff00) | (ink >> 16)) >>> 0;
const INKS = NATURE.map(({ inks }) => inks.map(bytes));

function sheet(width: number, height: number): Pen {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext('2d')!;
}

/** Holes in the back of the box, which are stars once the lid is on. */
const HOLES = [[14, 12], [31, 26], [47, 9], [62, 21], [80, 14], [97, 31], [112, 8], [121, 22], [139, 13], [176, 24], [185, 9], [70, 38], [18, 40], [133, 39], [181, 44], [104, 18]] as const;

/** Draws the box: painted card at the back, and everything loose in front of it. */
export class Picture {
  private readonly pen: Pen;
  private readonly front = sheet(WIDE, HIGH);
  private readonly shade = sheet(WIDE, HIGH);
  private readonly glow = sheet(PATCHES_WIDE, PATCHES_HIGH);
  private readonly image = this.front.createImageData(WIDE, HIGH);
  private readonly pixels = new Uint32Array(this.image.data.buffer);
  private readonly shadow = this.shade.createImageData(WIDE, HIGH);
  private readonly shadows = new Uint32Array(this.shadow.data.buffer);
  private readonly lamp = this.glow.createImageData(PATCHES_WIDE, PATCHES_HIGH);
  private readonly light = new Float32Array(PATCHES_WIDE * PATCHES_HIGH * 3);
  private back: Pen | null = null;
  /** From 0 with the lid off to 1 with it on. */
  dark = 0;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.pen = canvas.getContext('2d')!;
  }

  resize(width: number, height: number): void {
    if (this.canvas.width === width && this.canvas.height === height && this.back) return;
    this.canvas.width = width;
    this.canvas.height = height;
    this.back = sheet(width, height);
    this.back.scale(width / WIDE, height / HIGH);
    paintBack(this.back);
  }

  draw(world: World, cursor: { x: number; y: number; radius: number } | null): void {
    if (!this.back) return;
    const { pen } = this;
    const { width, height } = this.canvas;
    const scale = width / WIDE;
    this.fillCells(world);
    for (const being of world.beings) this.stamp(world, being);
    this.fillBits(world);
    for (let i = 0; i < this.pixels.length; i++) this.shadows[i] = this.pixels[i] === 0 ? 0 : 0xff40241a;
    this.front.putImageData(this.image, 0, 0);
    this.shade.putImageData(this.shadow, 0, 0);

    pen.globalCompositeOperation = 'source-over';
    pen.globalAlpha = 1;
    pen.drawImage(this.back.canvas, 0, 0);
    pen.imageSmoothingEnabled = false;
    pen.globalAlpha = CELL_SHADOW;
    pen.drawImage(this.shade.canvas, 1.500 * scale, 1.500 * scale, width, height);
    pen.globalAlpha = 1;
    pen.drawImage(this.front.canvas, 0, 0, width, height);

    this.shine(world);
    pen.imageSmoothingEnabled = true;
    if (this.dark > 0) {
      this.lampLight(this.dark);
      pen.globalCompositeOperation = 'multiply';
      pen.drawImage(this.glow.canvas, 0, 0, width, height);
      this.pinholes(scale);
    }
    this.lampLight(-1);
    pen.globalCompositeOperation = 'lighter';
    pen.globalAlpha = 0.16 + 0.3 * this.dark;
    pen.drawImage(this.glow.canvas, 0, 0, width, height);
    pen.globalAlpha = 1;
    pen.globalCompositeOperation = 'source-over';
    if (cursor) this.ring(cursor, scale);
  }

  private fillCells(world: World): void {
    const { cells, aux, grain } = world;
    for (let i = 0; i < cells.length; i++) {
      const matter = cells[i]!;
      if (matter === M.air) {
        this.pixels[i] = 0;
        continue;
      }
      const inks = INKS[matter]!;
      const shade = grain[i]!;
      const left = aux[i]!;
      if (matter === M.lights) {
        const ink = NATURE[matter]!.inks[shade % inks.length]!;
        this.pixels[i] = bytes(left > 0 ? mix(ink, 0xffffff, left / BRIGHT / 2) : mix(ink, 0x3a2b3d, 0.45));
      } else if (matter === M.trunk && left === 0 && cells[i - 1] === M.needles) {
        // Boughs hang over the trunk, unless it is burning.
        this.pixels[i] = INKS[M.needles]![shade % 4]!;
      } else if (matter === M.fire) this.pixels[i] = inks[left > 18 ? 0 : left > 8 ? 1 : 2]!;
      else if (matter === M.smoke) this.pixels[i] = (inks[shade % inks.length]! & 0xffffff) | (Math.min(110, left * 3) << 24);
      else if (matter === M.steam) this.pixels[i] = (inks[shade % inks.length]! & 0xffffff) | 0x99000000;
      else if (left > 0 && NATURE[matter]!.burns) this.pixels[i] = INKS[M.fire]![(shade + (world.tick >> 3)) % 3]!;
      else if ((matter === M.water || matter === M.cocoa) && i >= WIDE && NATURE[cells[i - WIDE]!]!.kind === 'gas') this.pixels[i] = matter === M.water ? 0xfff6e0a8 : 0xff6d92b9;
      else this.pixels[i] = inks[shade % inks.length]!;
    }
  }

  private stamp(world: World, being: World['beings'][number]): void {
    const { rows, ink, flip } = poseOf(being, world.tick);
    const x0 = Math.round(being.x);
    const y0 = Math.round(being.y) - rows.length + 1;
    rows.forEach((row, dy) => {
      const middle = Math.floor((row.length - 1) / 2);
      for (let c = 0; c < row.length; c++) {
        if (row[c] === '.') continue;
        this.dot(x0 + (flip ? middle - c : c - middle), y0 + dy, bytes(ink(row[c]!)));
      }
    });
    // A note for every singer, one after another.
    if (being.mood === 'sing' && being.species === 'folk') {
      const rise = (world.tick * 0.12 + being.look * 20) % 14;
      const nx = x0 + Math.round(Math.sin(rise * 0.6) * 2);
      const ny = y0 - 2 - Math.round(rise);
      for (const [dx, dy] of [[0, 0], [1, 0], [1, -1], [1, -2], [2, -2]] as const) this.dot(nx + dx, ny + dy, bytes(0xffd23f));
    }
  }

  private fillBits(world: World): void {
    for (const { kind, x, y, ink } of world.bits) {
      const [px, py] = [Math.round(x), Math.round(y)];
      this.dot(px, py, bytes(ink));
      if (kind !== 'spark') this.dot(px + 1, py, bytes(ink));
    }
  }

  private dot(x: number, y: number, colour: number): void {
    if (x >= 0 && x < WIDE && y >= 0 && y < HIGH) this.pixels[y * WIDE + x] = colour;
  }

  /** Add up the light that reaches each patch. */
  private shine(world: World): void {
    const { light } = this;
    light.fill(0);
    const add = (x: number, y: number, ink: number, bright: number): void => {
      const px = Math.floor(x / PATCH);
      const py = Math.floor(y / PATCH);
      for (let dy = -3; dy <= 3; dy++) {
        for (let dx = -3; dx <= 3; dx++) {
          const [qx, qy] = [px + dx, py + dy];
          const far = dx * dx + dy * dy;
          if (far > 10 || qx < 0 || qy < 0 || qx >= PATCHES_WIDE || qy >= PATCHES_HIGH) continue;
          const i = (qy * PATCHES_WIDE + qx) * 3;
          const part = bright / (1 + far * 0.9);
          light[i]! += (((ink >> 16) & 255) / 255) * part;
          light[i + 1]! += (((ink >> 8) & 255) / 255) * part;
          light[i + 2]! += ((ink & 255) / 255) * part;
        }
      }
    };
    // The paper sun does for a moon.
    if (this.dark > 0) add(157, 26, 0xf4ecd8, 0.2 * this.dark);
    const { cells, aux, grain, heat } = world;
    for (let i = 0; i < cells.length; i++) {
      const matter = cells[i]!;
      if (matter === M.star) add(i % WIDE, Math.floor(i / WIDE), 0xffc247, 0.11);
      else if (matter === M.lights) add(i % WIDE, Math.floor(i / WIDE), NATURE[matter]!.inks[grain[i]! % 5]!, 0.025 + (aux[i]! / BRIGHT) * 0.2);
    }
    for (let i = 0; i < heat.length; i++) if (heat[i]! > 0.12) add((i % PATCHES_WIDE) * PATCH, Math.floor(i / PATCHES_WIDE) * PATCH, 0xff7a2e, Math.min(1, heat[i]!) * 0.22);
    for (const { kind, x, y, ink, life } of world.bits) if (kind === 'spark') add(x, y, ink, Math.min(1, life / 30) * 0.09);
  }

  /** Light with the gloom around it to multiply by, or, below zero, only the light. */
  private lampLight(dark: number): void {
    const { data } = this.lamp;
    for (let i = 0; i < PATCHES_WIDE * PATCHES_HIGH; i++) {
      for (let c = 0; c < 3; c++) {
        const lit = this.light[i * 3 + c]!;
        const value = dark < 0 ? lit : 1 - dark + dark * Math.min(1, GLOOM[c]! + lit * 1.2);
        data[i * 4 + c] = Math.min(255, value * 255);
      }
      data[i * 4 + 3] = 255;
    }
    this.glow.putImageData(this.lamp, 0, 0);
  }

  private pinholes(scale: number): void {
    const { pen } = this;
    pen.globalCompositeOperation = 'lighter';
    pen.globalAlpha = 0.5 * this.dark;
    pen.fillStyle = '#f4e6c4';
    pen.beginPath();
    pen.arc(157 * scale, 26 * scale, 11 * scale, 0, Math.PI * 2);
    pen.fill();
    pen.globalCompositeOperation = 'source-over';
    HOLES.forEach(([x, y], i) => {
      if (this.pixels[y * WIDE + x] !== 0) return;
      pen.globalAlpha = this.dark;
      pen.fillStyle = '#fff6d8';
      pen.beginPath();
      pen.arc((x + 0.5) * scale, (y + 0.5) * scale, (i % 3 === 0 ? 0.8 : 0.5) * scale, 0, Math.PI * 2);
      pen.fill();
    });
    pen.globalAlpha = 1;
  }

  private ring({ x, y, radius }: { x: number; y: number; radius: number }, scale: number): void {
    const { pen } = this;
    pen.beginPath();
    pen.arc((x + 0.5) * scale, (y + 0.5) * scale, (radius + 1) * scale, 0, Math.PI * 2);
    pen.lineWidth = Math.max(3, scale * 0.8);
    pen.strokeStyle = 'rgb(43 33 64 / 55%)';
    pen.stroke();
    pen.lineWidth /= 2.4;
    pen.strokeStyle = '#fff';
    pen.stroke();
  }
}

/** The back of the box, in cut paper. Units are cells. */
function paintBack(pen: Pen): void {
  pen.fillStyle = '#8fc7d6';
  pen.fillRect(0, 0, WIDE, HIGH);
  const cut = (colour: string, path: string): void => {
    pen.save();
    pen.shadowColor = 'rgb(28 40 74 / 32%)';
    pen.shadowBlur = 10;
    pen.shadowOffsetY = 4;
    pen.fillStyle = colour;
    pen.fill(new Path2D(path));
    pen.restore();
  };
  // Sun on a thread, taped to the lid.
  pen.strokeStyle = '#fdf6e6';
  pen.lineWidth = 0.35;
  for (const [x, y] of [[157, 18], [38, 20], [88, 34]] as const) {
    pen.beginPath();
    pen.moveTo(x, 0);
    pen.lineTo(x, y);
    pen.stroke();
  }
  cut('#ffe2a0', 'M157 15a11 11 0 1 1-.1 0z');
  cut('#fdf6e6', 'M22 30q-1-7 7-7 3-7 11-5 7-3 10 4 8-1 8 8z');
  cut('#fdf6e6', 'M76 41q0-6 6-5 3-5 8-3 6-1 7 4 5 0 5 4z');
  cut('#74b0c6', 'M-4 84 22 52l12 12 22-28 26 34 16-16 28 30 24-36 20 26 26-20v80H-4z');
  cut('#fdf6e6', 'm56 36 10.700 14-5 4-4-4-5 5-5-4z');
  cut('#fdf6e6', 'm150 48 9 12-5 3-4-3-5 4-3-4z');
  cut('#5697b3', 'M-4 98q26-20 52-8t48-8 50 6 50-10v60H-4z');
}
