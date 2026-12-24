import type { Pen } from './scene';

/** Paints the room around the page's layout: the wall, the shelves and the fire. */

interface Shelf {
  readonly y: number;
}

interface Hearth {
  readonly left: number;
  readonly right: number;
  readonly top: number;
}

interface Bulb {
  readonly x: number;
  readonly y: number;
  readonly colour: string;
  readonly phase: number;
}

const WALL = '#6f1a30';
const PAPER = '#7f2440';
const PAINT = '#e6c9a4';
const PAINT_LIGHT = '#f8e6c8';
const PAINT_SHADE = '#b98e6d';
const NEEDLES = ['#173f33', '#1f5542', '#2b6d50'] as const;
const BULBS = ['#ffd66e', '#ff6f59', '#8fd6e8', '#ffd66e', '#f7a6c0'] as const;
const EDGE = 30;
/** The most pixels that a phone will give one canvas, with some to spare. */
const MOST_PIXELS = 14e6;
const LONGEST = 8000;

export class Room {
  private bulbs: Bulb[] = [];
  private hearth: Hearth | null = null;
  private width = 0;
  private height = 0;

  constructor(
    private readonly room: HTMLElement,
    private readonly wall: HTMLCanvasElement,
    private readonly lights: HTMLCanvasElement,
  ) {}

  /** Paint what stands still. Call again whenever the layout changes. */
  paint(): void {
    const box = this.room.getBoundingClientRect();
    this.width = box.width;
    this.height = box.height;
    const pen = this.fit(this.wall);
    this.fit(this.lights);
    if (!pen) return;

    const stands = [...this.room.querySelectorAll('.globe')].map((globe) => globe.getBoundingClientRect());
    const tags = [...this.room.querySelectorAll('.tag')].map((tag) => tag.getBoundingClientRect());
    // Globes side by side share a shelf.
    const shelves: Shelf[] = [...new Set(stands.map((stand) => Math.round(stand.bottom - box.top)))].map((y) => ({ y }));
    // The lowest shelf is the mantel, unless every globe has a shelf of its own.
    const shared = stands.length > shelves.length;
    const mantel = shelves.at(-1);

    this.paintWall(pen);
    this.bulbs = [];
    this.hearth = null;
    // The fire burns between the two middle tags. An odd number leaves no middle gap.
    const [left, right] = tags.length % 2 || shelves.length > 1 ? [] : tags.slice(tags.length / 2 - 1);
    if (shared && mantel) this.paintSurround(pen, mantel.y);
    if (mantel && left && right) {
      const gap = { left: left.right - box.left + 34, right: right.left - box.left - 34 };
      const wide = Math.min(gap.right - gap.left, 460);
      if (wide > 150) {
        const middle = (gap.left + gap.right) / 2;
        this.hearth = { left: middle - wide / 2, right: middle + wide / 2, top: mantel.y + EDGE + 34 };
        paintHearth(pen, this.hearth, this.height);
      }
    }
    for (const { y } of shelves) {
      // Shared shelves run from wall to wall. Others are only a little wider than a tag.
      const wide = shared ? this.width : Math.min(this.width - 28, 600);
      const from = (this.width - wide) / 2;
      this.paintShelf(pen, from, y, wide, shared && y === mantel?.y);
      for (const stand of stands) {
        if (Math.round(stand.bottom - box.top) !== y) continue;
        const middle = stand.left + stand.width / 2 - box.left;
        pen.fillStyle = 'rgb(90 40 30 / 38%)';
        pen.beginPath();
        pen.ellipse(middle + stand.width * 0.03, y - 1, stand.width * 0.44, 6, 0, 0, Math.PI * 2);
        pen.fill();
      }
      this.hangGarland(pen, from, y + EDGE - 9, wide);
    }
    // Where the last shelf is not full, somebody has been putting things down on it.
    if (shared && mantel) {
      const last = stands.filter((stand) => Math.round(stand.bottom - box.top) === mantel.y);
      const from = Math.min(...last.map(({ left: edge }) => edge)) - box.left;
      const to = Math.max(...last.map(({ right: edge }) => edge)) - box.left;
      const size = Math.min(1, from / 330);
      if (size > 0.55) {
        paintSleeper(pen, from / 2, mantel.y - 5, size);
        paintBooks(pen, (to + this.width) / 2, mantel.y - 5, size);
      }
    }
    for (const tag of tags) paintString(pen, tag.left + tag.width / 2 - box.left, tag.top - box.top);
  }

  /** The lights and the fire. */
  draw(time: number): void {
    const pen = this.lights.getContext('2d');
    if (!pen) return;
    // Only what is on the screen, however long the page has grown.
    const from = -this.room.getBoundingClientRect().top - 40;
    const to = from + innerHeight + 80;
    pen.clearRect(0, from, this.width, to - from);
    if (this.hearth) drawFire(pen, this.hearth, this.height, time);
    for (const bulb of this.bulbs) {
      if (bulb.y < from || bulb.y > to) continue;
      const glow = 0.62 + 0.38 * Math.sin(time * 1.4 + bulb.phase);
      pen.fillStyle = bulb.colour;
      pen.globalAlpha = 0.24 * glow;
      disc(pen, bulb.x, bulb.y, 13);
      pen.globalAlpha = 0.55 + 0.45 * glow;
      disc(pen, bulb.x, bulb.y, 4.6);
      pen.fillStyle = '#fffbe8';
      pen.globalAlpha = 0.85 * glow;
      disc(pen, bulb.x - 1.2, bulb.y - 1.4, 1.7);
    }
    pen.globalAlpha = 1;
  }

  private fit(canvas: HTMLCanvasElement): Pen | null {
    const ratio = Math.min(devicePixelRatio || 1, 2, LONGEST / this.height, Math.sqrt(MOST_PIXELS / (this.width * this.height)));
    canvas.width = Math.round(this.width * ratio);
    canvas.height = Math.round(this.height * ratio);
    const pen = canvas.getContext('2d');
    pen?.scale(ratio, ratio);
    return pen;
  }

  private paintWall(pen: Pen): void {
    const { width, height } = this;
    pen.fillStyle = WALL;
    pen.fillRect(0, 0, width, height);
    // Sprigs of holly in a half-drop repeat, a shade lighter than the wall.
    const step = 92;
    for (let column = 0; column * step < width + step; column++) {
      for (let row = 0; row * step < height + step; row++) {
        pen.save();
        pen.translate(column * step, row * step + (column % 2 ? step / 2 : 0));
        paintSprig(pen);
        pen.restore();
      }
    }
    const lamp = pen.createRadialGradient(width / 2, height * 0.3, 0, width / 2, height * 0.3, Math.max(width, height) * 0.72);
    lamp.addColorStop(0, 'rgb(255 150 90 / 26%)');
    lamp.addColorStop(0.5, 'rgb(150 30 50 / 4%)');
    lamp.addColorStop(1, 'rgb(40 4 26 / 58%)');
    pen.fillStyle = lamp;
    pen.fillRect(0, 0, width, height);
  }

  /** The painted front of the fireplace, under the mantel. */
  private paintSurround(pen: Pen, y: number): void {
    const paint = pen.createLinearGradient(0, y, 0, this.height);
    paint.addColorStop(0, '#c79c78');
    paint.addColorStop(0.45, '#d9b48e');
    paint.addColorStop(1, '#c99f7b');
    pen.fillStyle = paint;
    pen.fillRect(0, y, this.width, this.height - y);
    const dark = pen.createLinearGradient(0, 0, this.width, 0);
    dark.addColorStop(0, 'rgb(70 16 34 / 55%)');
    dark.addColorStop(0.3, 'rgb(70 16 34 / 0%)');
    dark.addColorStop(0.7, 'rgb(70 16 34 / 0%)');
    dark.addColorStop(1, 'rgb(70 16 34 / 55%)');
    pen.fillStyle = dark;
    pen.fillRect(0, y, this.width, this.height - y);
  }

  private paintShelf(pen: Pen, inset: number, y: number, wide: number, mantel: boolean): void {
    if (!mantel) {
      pen.fillStyle = 'rgb(40 4 20 / 35%)';
      pen.fillRect(inset + 6, y + EDGE, wide - 12, 12);
    }
    // The top catches the light, and the globes stand a little way back on it.
    pen.fillStyle = PAINT_LIGHT;
    pen.fillRect(inset, y - 7, wide, 15);
    pen.fillStyle = PAINT;
    pen.fillRect(inset, y + 8, wide, EDGE - 8);
    pen.fillStyle = PAINT_SHADE;
    pen.fillRect(inset, y + 17, wide, 2);
    pen.fillRect(inset, y + EDGE - 3, wide, 3);
  }

  /** Swags of fir along the shelf, with lights in them. */
  private hangGarland(pen: Pen, left: number, y: number, wide: number): void {
    pen.save();
    pen.translate(left, 0);
    // An odd number, which keeps the bows clear of the tags' strings.
    const swags = Math.max(1, Math.round(wide / 480)) * 2 + 1;
    const span = wide / swags;
    const drop = Math.min(30, span * 0.13);
    const at = (x: number): number => y + drop * (1 - ((((x % span) + span) % span) / span * 2 - 1) ** 2);
    pen.lineCap = 'round';
    for (let layer = 0; layer < NEEDLES.length; layer++) {
      pen.strokeStyle = NEEDLES[layer]!;
      pen.lineWidth = 2.4;
      pen.beginPath();
      for (let x = -6, i = 0; x < wide + 6; x += 2.6, i++) {
        const turn = noise(i + layer * 991) * Math.PI * 2;
        const long = 8 + noise(i * 3 + layer * 77) * (12 - layer * 3);
        const top = at(x) - layer * 1.5;
        pen.moveTo(x, top);
        pen.lineTo(x + Math.cos(turn) * long, top + Math.sin(turn) * long * 0.8);
      }
      pen.stroke();
    }
    for (let x = 16, i = 0; x < wide; x += 38, i++) {
      if (Math.abs(x - Math.round(x / span) * span) < 26) continue; // Behind a bow.
      this.bulbs.push({ x: left + x, y: at(x) + (noise(i + 5) - 0.4) * 9, colour: BULBS[i % BULBS.length]!, phase: noise(i) * 6.28 });
    }
    // A bow where each swag is tied up.
    for (let i = 0; i <= swags; i++) paintBow(pen, i * span, y);
    pen.restore();
  }
}

function disc(pen: Pen, x: number, y: number, r: number): void {
  pen.beginPath();
  pen.arc(x, y, r, 0, Math.PI * 2);
  pen.fill();
}

function noise(n: number): number {
  const s = Math.sin(n * 91.7 + 47.3) * 24634.6345;
  return s - Math.floor(s);
}

function paintSprig(pen: Pen): void {
  pen.fillStyle = PAPER;
  for (const side of [-1, 1]) {
    pen.save();
    pen.rotate(side * 0.85);
    pen.beginPath();
    pen.moveTo(0, -4);
    pen.quadraticCurveTo(5, -9, 9, -10);
    pen.quadraticCurveTo(8, -16, 10, -20);
    pen.quadraticCurveTo(5, -23, 0, -33);
    pen.quadraticCurveTo(-5, -23, -10, -20);
    pen.quadraticCurveTo(-8, -16, -9, -10);
    pen.quadraticCurveTo(-5, -9, 0, -4);
    pen.fill();
    pen.restore();
  }
  pen.fillStyle = '#93304c';
  for (const [x, y] of [[-4, 2], [4, 2], [0, 8]] as const) disc(pen, x, y, 3.6);
}

function paintBow(pen: Pen, x: number, y: number): void {
  pen.save();
  pen.translate(x, y);
  for (const side of [-1, 1]) {
    pen.fillStyle = '#9c1f33';
    pen.beginPath();
    pen.moveTo(0, 0);
    pen.lineTo(side * 7, 32);
    pen.lineTo(side * 12, 26);
    pen.lineTo(side * 18, 29);
    pen.closePath();
    pen.fill();
    pen.fillStyle = '#d23a47';
    pen.beginPath();
    pen.moveTo(0, 0);
    pen.bezierCurveTo(side * 10, -16, side * 26, -14, side * 24, 0);
    pen.bezierCurveTo(side * 26, 12, side * 10, 10, 0, 0);
    pen.fill();
    pen.fillStyle = '#a82538';
    pen.beginPath();
    pen.ellipse(side * 15, -1, 5, 4, side * 0.3, 0, Math.PI * 2);
    pen.fill();
  }
  pen.fillStyle = '#e8525a';
  pen.beginPath();
  pen.roundRect(-5.5, -6, 11, 12, 4);
  pen.fill();
  pen.restore();
}

/** The cat that has every page's cat for a cousin, asleep. */
function paintSleeper(pen: Pen, x: number, y: number, size: number): void {
  pen.save();
  pen.translate(x, y);
  pen.scale(size, size);
  const blob = (colour: string, at: number, up: number, rx: number, ry: number): void => {
    pen.fillStyle = colour;
    pen.beginPath();
    pen.ellipse(at, -up, rx, ry, 0, 0, Math.PI * 2);
    pen.fill();
  };
  blob('rgb(90 40 30 / 38%)', 6, 0, 124, 7);
  pen.fillStyle = '#d98a3d';
  pen.beginPath();
  pen.moveTo(-104, 0);
  pen.bezierCurveTo(-116, -92, 108, -132, 118, 0);
  pen.fill();
  pen.strokeStyle = '#b46a28';
  pen.lineWidth = 9;
  pen.lineCap = pen.lineJoin = 'round';
  for (const at of [-4, 28, 60]) {
    pen.beginPath();
    pen.moveTo(at, -80 + Math.abs(at - 10) * 0.22);
    pen.quadraticCurveTo(at + 12, -62, at + 6, -42);
    pen.stroke();
  }
  pen.strokeStyle = '#e39a4e';
  pen.lineWidth = 21;
  pen.beginPath();
  pen.moveTo(104, -14);
  pen.quadraticCurveTo(50, -4, 2, -13);
  pen.stroke();
  pen.fillStyle = '#e39a4e';
  for (const way of [-1, 1]) {
    pen.beginPath();
    pen.moveTo(-70 + way * 38, -42);
    pen.lineTo(-70 + way * 35, -82);
    pen.lineTo(-70 + way * 6, -64);
    pen.fill();
  }
  blob('#e39a4e', -70, 33, 42, 33);
  blob('#f3ddb8', -70, 20, 22, 14);
  blob('#c9626c', -70, 27, 5, 3.6);
  pen.strokeStyle = '#4a2418';
  pen.lineWidth = 3.6;
  for (const at of [-88, -52]) {
    pen.beginPath();
    pen.arc(at, -39, 8, 0.25, Math.PI - 0.25);
    pen.stroke();
  }
  pen.restore();
}

/** Books somebody means to finish, and a candle on top of them. */
function paintBooks(pen: Pen, x: number, y: number, size: number): void {
  pen.save();
  pen.translate(x, y);
  pen.scale(size, size);
  pen.fillStyle = 'rgb(90 40 30 / 38%)';
  pen.beginPath();
  pen.ellipse(4, 0, 118, 7, 0, 0, Math.PI * 2);
  pen.fill();
  let up = 0;
  for (const [wide, tall, shift, cover, band] of [[212, 32, 0, '#1f5542', '#e9bf6a'], [186, 25, 9, '#34507f', '#f8e6c8'], [196, 29, -6, '#b9503a', '#f7d9a0'], [150, 21, 6, '#d8a13c', '#7a3b21']] as const) {
    up += tall;
    const left = shift - wide / 2;
    pen.fillStyle = cover;
    pen.beginPath();
    pen.roundRect(left, -up, wide, tall, [5, 2, 2, 5]);
    pen.fill();
    pen.fillStyle = '#fbf0d9';
    pen.fillRect(left + wide - 9, -up + 3.5, 10, tall - 7);
    pen.fillStyle = band;
    for (const at of [14, 22, wide - 34]) pen.fillRect(left + at, -up, 3.5, tall);
  }
  pen.fillStyle = '#e2b45c';
  pen.beginPath();
  pen.roundRect(-28, -up - 8, 62, 8, 4);
  pen.fill();
  pen.fillStyle = '#fff6e2';
  pen.beginPath();
  pen.roundRect(-9, -up - 66, 24, 59, 4);
  pen.fill();
  const glow = pen.createRadialGradient(3, -up - 84, 2, 3, -up - 84, 92);
  glow.addColorStop(0, 'rgb(255 214 120 / 62%)');
  glow.addColorStop(1, 'rgb(255 190 90 / 0%)');
  pen.fillStyle = glow;
  pen.fillRect(-92, -up - 180, 190, 190);
  pen.fillStyle = '#ffd66e';
  pen.beginPath();
  pen.moveTo(3, -up - 102);
  pen.quadraticCurveTo(14, -up - 80, 3, -up - 70);
  pen.quadraticCurveTo(-8, -up - 80, 3, -up - 102);
  pen.fill();
  pen.restore();
}

/** The string and the punched hole that a paper tag hangs by. */
function paintString(pen: Pen, x: number, top: number): void {
  pen.strokeStyle = '#fff1d8';
  pen.lineWidth = 2;
  pen.beginPath();
  pen.moveTo(x - 9, top - 26);
  pen.lineTo(x, top + 4);
  pen.lineTo(x + 9, top - 26);
  pen.stroke();
}

function paintHearth(pen: Pen, hearth: Hearth, height: number): void {
  const { left, right, top } = hearth;
  const wide = right - left;
  const arch = (grow: number): void => {
    pen.beginPath();
    pen.moveTo(left - grow, height);
    pen.lineTo(left - grow, top + 40);
    pen.quadraticCurveTo(left - grow, top - grow, left + 46, top - grow);
    pen.lineTo(right - 46, top - grow);
    pen.quadraticCurveTo(right + grow, top - grow, right + grow, top + 40);
    pen.lineTo(right + grow, height);
    pen.closePath();
  };
  arch(16);
  pen.fillStyle = '#8f5a48';
  pen.fill();
  arch(12);
  pen.fillStyle = PAINT_LIGHT;
  pen.fill();
  arch(0);
  pen.fillStyle = '#26101a';
  pen.fill();
  pen.save();
  pen.clip();
  const warm = pen.createRadialGradient(left + wide / 2, height, 0, left + wide / 2, height, wide * 0.7);
  warm.addColorStop(0, '#c8431f');
  warm.addColorStop(0.5, '#6d1f22');
  warm.addColorStop(1, 'rgb(38 16 26 / 0%)');
  pen.fillStyle = warm;
  pen.fillRect(left, top, wide, height - top);
  pen.restore();
}

/** Three nested layers of flame behind the logs. */
function drawFire(pen: Pen, hearth: Hearth, height: number, time: number): void {
  const { left, right, top } = hearth;
  const middle = (left + right) / 2;
  const wide = Math.min((right - left) * 0.34, 120);
  const tall = Math.min(height - top - 18, wide * 1.5);
  if (tall < 30) return;
  [['#e2562a', 1], ['#f79a35', 0.72], ['#ffdf80', 0.42]].forEach(([colour, size], layer) => {
    const s = size as number;
    pen.fillStyle = colour as string;
    for (let i = -1; i <= 1; i++) {
      const lick = Math.sin(time * (5 + layer) + i * 2.1 + layer) * 0.1 + Math.sin(time * 9.3 + i * 4) * 0.05;
      const h = tall * s * (i === 0 ? 0.95 : 0.66) * (1 + lick);
      const w = wide * s * 0.52;
      const x = middle + i * wide * 0.5 * s;
      const tip = x + lick * wide * 0.7;
      const foot = height - 12;
      pen.beginPath();
      pen.moveTo(tip, foot - h);
      pen.bezierCurveTo(x + w * 0.2, foot - h * 0.6, x + w, foot - h * 0.45, x + w * 0.75, foot);
      pen.lineTo(x - w * 0.75, foot);
      pen.bezierCurveTo(x - w, foot - h * 0.4, x - w * 0.1, foot - h * 0.55, tip, foot - h);
      pen.fill();
    }
  });
  pen.lineCap = 'round';
  for (const [dx, dy, turn] of [[-0.35, 9, 0.1], [0.4, 8, -0.12], [0, 19, 0.03]] as const) {
    pen.save();
    pen.translate(middle + dx * wide, height - dy);
    pen.rotate(turn);
    pen.strokeStyle = '#4a2418';
    pen.lineWidth = 15;
    pen.beginPath();
    pen.moveTo(-wide * 0.55, 0);
    pen.lineTo(wide * 0.55, 0);
    pen.stroke();
    pen.fillStyle = '#d9a06a';
    pen.beginPath();
    pen.ellipse(wide * 0.55 + 3, 0, 4, 6, 0, 0, Math.PI * 2);
    pen.fill();
    pen.restore();
  }
}
