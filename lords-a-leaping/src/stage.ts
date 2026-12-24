import type { Course } from './dishes';
import { drawCandle, drawDoor, drawLord, drawRoll, drawSack, drawStool, drawTureen } from './figures';
import { HIGH, type Shape, WIDE } from './ground';
import { type Happening, House, type Lord, LORDS, type Mark } from './house';
import { chance, DEEP, GLAZE, GOLD, MID, oval, type Pen, WASH } from './ink';
import { PEERS } from './lords';
import { paintGilt, paintRim, paintSky, paintSoil } from './scenery';

/** How wide the rim of a dish is. */
export const EDGE = 12;
export const ACROSS = WIDE + EDGE * 2;
export const DOWN = HIGH + EDGE * 2;

interface Puff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  readonly life: number;
  readonly size: number;
  readonly fill: string;
}
interface Note {
  readonly x: number;
  readonly y: number;
  readonly words: string;
  age: number;
}

const sheet = (scale: number): Pen => {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(ACROSS * scale);
  canvas.height = Math.ceil(DOWN * scale);
  const pen = canvas.getContext('2d')!;
  pen.setTransform(scale, 0, 0, scale, EDGE * scale, EDGE * scale);
  return pen;
};

/** Draws a sitting. Everything is measured in the same units as the ground. */
export class Stage {
  private readonly pen: Pen;
  private scale = 0;
  private course: Course | null = null;
  private number = 0;
  /** How many of the house’s marks have been drawn already. */
  private drawn = 0;
  private house: House | null = null;
  private sky!: Pen;
  private soil!: Pen;
  private gilt!: Pen;
  private rim!: Pen;
  /** The soft ground that’s left, the gold, and the rolls, as plain shapes. */
  private left!: Pen;
  private gold!: Pen;
  private bread!: Pen;
  private land!: Pen;
  private spare!: Pen;
  private puffs: Puff[] = [];
  private notes: Note[] = [];
  private squash = new Map<string, number>();
  /** Whoever’s being pointed at. */
  target: number | null = null;
  paper = false;
  calm = false;

  constructor(readonly canvas: HTMLCanvasElement) {
    this.pen = canvas.getContext('2d')!;
  }

  serve(course: Course, number: number): void {
    this.course = course;
    this.number = number;
    this.house = null;
    this.puffs = [];
    this.notes = [];
    if (this.scale) this.paint();
  }
  resize(wide: number, ratio: number): void {
    const scale = Math.min(5, Math.max(1, (wide * Math.min(ratio, 3)) / ACROSS));
    if (Math.abs(scale - this.scale) < 0.01) return;
    this.scale = scale;
    this.canvas.width = Math.ceil(ACROSS * scale);
    this.canvas.height = Math.ceil(DOWN * scale);
    this.sky = sheet(scale);
    this.soil = sheet(scale);
    this.gilt = sheet(scale);
    this.rim = sheet(scale);
    this.left = sheet(scale);
    this.gold = sheet(scale);
    this.bread = sheet(scale);
    this.land = sheet(scale);
    this.spare = sheet(scale);
    paintSoil(this.soil);
    paintGilt(this.gilt);
    paintRim(this.rim, EDGE);
    this.house = null;
    if (this.course) this.paint();
  }
  /** From somewhere on the page to somewhere on the dish. */
  where(clientX: number, clientY: number): { x: number; y: number } {
    const { left, top, width, height } = this.canvas.getBoundingClientRect();
    return { x: ((clientX - left) / width) * ACROSS - EDGE, y: ((clientY - top) / height) * DOWN - EDGE };
  }

  private paint(): void {
    this.wipe(this.sky);
    paintSky(this.sky, this.course!, this.number);
  }
  private wipe(pen: Pen): void {
    pen.save();
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, pen.canvas.width, pen.canvas.height);
    pen.restore();
  }
  private shape(pen: Pen, { points }: Shape): void {
    pen.beginPath();
    // Out past the rim, so that no edge shows there.
    for (const [x, y] of points) pen.lineTo(x <= 0 ? -EDGE : x >= WIDE ? WIDE + EDGE : x, y >= HIGH ? HIGH + EDGE : y);
    pen.closePath();
    pen.fill();
    // Pieces that touch are one piece.
    pen.lineWidth = 0.4;
    pen.strokeStyle = '#000';
    pen.stroke();
  }
  /** The dish as it comes from the kitchen. */
  private lay(): void {
    for (const pen of [this.left, this.gold, this.bread, this.land]) this.wipe(pen);
    for (const shape of this.course!.shapes) {
      for (const [pen, kind] of [[this.left, 'soft'], [this.gold, 'gilt']] as const) {
        pen.globalCompositeOperation = shape.kind === kind ? 'source-over' : 'destination-out';
        pen.fillStyle = '#000';
        this.shape(pen, shape);
        pen.globalCompositeOperation = 'source-over';
      }
    }
    this.drawn = 0;
  }
  private copy(to: Pen, from: Pen, dx = 0, dy = 0): void {
    to.drawImage(from.canvas, dx - EDGE, dy - EDGE, from.canvas.width / this.scale, from.canvas.height / this.scale);
  }
  /** Puts snow, soil and an outline on whatever’s left, inside a box. */
  private dress(left: number, top: number, right: number, bottom: number): void {
    const box = (pen: Pen): void => {
      pen.save();
      pen.beginPath();
      pen.rect(left, top, right - left, bottom - top);
      pen.clip();
    };
    const { land, spare } = this;
    box(land);
    land.clearRect(left, top, right - left, bottom - top);
    for (const [shape, fill, snow] of [[this.gold, this.gilt, false], [this.left, this.soil, true]] as const) {
      box(spare);
      const cut = (fill: Pen | string, down: number): void => {
        spare.globalCompositeOperation = 'source-over';
        spare.clearRect(left, top, right - left, bottom - top);
        this.copy(spare, shape);
        if (down) {
          spare.globalCompositeOperation = 'destination-out';
          this.copy(spare, shape, 0, down);
        }
        spare.globalCompositeOperation = 'source-in';
        if (typeof fill === 'string') {
          spare.fillStyle = fill;
          spare.fillRect(left, top, right - left, bottom - top);
        } else this.copy(spare, fill);
      };
      cut(DEEP, 0);
      for (let i = 0; i < 8; i++) this.copy(land, spare, Math.cos((i * Math.PI) / 4) * 0.75, Math.sin((i * Math.PI) / 4) * 0.75);
      cut(fill, 0);
      this.copy(land, spare);
      if (snow) {
        cut(DEEP, 4.6);
        this.copy(land, spare);
        cut('#b9cdee', 3.9);
        this.copy(land, spare);
        cut(GLAZE, 2.9);
        this.copy(land, spare);
      } else {
        cut('#f7e0a0', 1.4);
        this.copy(land, spare);
      }
      spare.restore();
    }
    land.restore();
  }
  private mark(mark: Mark): void {
    if (mark.kind === 'roll') {
      drawRoll(this.bread, mark.x, mark.y);
      return;
    }
    const { left, top, right, bottom, circle } = mark;
    for (const pen of [this.left, this.bread]) {
      pen.globalCompositeOperation = 'destination-out';
      pen.beginPath();
      if (circle) pen.arc((left + right) / 2, (top + bottom) / 2, (right - left) / 2, 0, Math.PI * 2);
      else pen.rect(left, top, right - left, bottom - top);
      pen.fill();
      pen.globalCompositeOperation = 'source-over';
    }
  }
  /** Catches up with what’s been dug and what’s been laid. */
  private keepUp(house: House): void {
    if (house !== this.house) {
      this.house = house;
      this.lay();
      for (const mark of house.marks) this.mark(mark);
      this.dress(-EDGE, -EDGE, WIDE + EDGE, HIGH + EDGE);
      this.drawn = house.marks.length;
      return;
    }
    let box: [number, number, number, number] | null = null;
    for (; this.drawn < house.marks.length; this.drawn++) {
      const mark = house.marks[this.drawn]!;
      this.mark(mark);
      if (mark.kind === 'cut') box = [Math.min(mark.left, box?.[0] ?? WIDE), Math.min(mark.top, box?.[1] ?? HIGH), Math.max(mark.right, box?.[2] ?? 0), Math.max(mark.bottom, box?.[3] ?? 0)];
    }
    if (box) this.dress(Math.floor(box[0]) - 7, Math.floor(box[1]) - 7, Math.ceil(box[2]) + 7, Math.ceil(box[3]) + 7);
  }

  private burst(x: number, y: number, many: number, fill: string, size: number, push: number): void {
    if (this.calm) many = Math.min(many, 3);
    for (let i = 0; i < many && this.puffs.length < 260; i++) {
      const turn = Math.random() * Math.PI * 2;
      const far = (0.3 + Math.random() * 0.7) * push;
      this.puffs.push({ x, y, vx: Math.cos(turn) * far, vy: Math.sin(turn) * far - push * 0.5, age: 0, life: 0.4 + Math.random() * 0.5, size: size * (0.6 + Math.random() * 0.8), fill });
    }
  }
  hear({ what, lord }: Happening, house: House): void {
    const { x, y, way } = house.lords[lord]!;
    const say = (words: string): void => {
      this.notes.push({ x, y: y - 20, words, age: 0 });
      if (this.notes.length > 8) this.notes.shift();
    };
    if (what === 'knock' || what === 'dig') this.burst(x + way * 6, y - 6, 5, chance(house.tick) > 0.5 ? MID : GLAZE, 1.3, 34);
    else if (what === 'clang') {
      this.burst(x + way * 6, y - 8, 7, GOLD, 0.9, 50);
      say('CLANG');
    } else if (what === 'boing') this.squash.set('stool', 1);
    else if (what === 'wool') {
      this.squash.set('sack', 1);
      this.burst(x, y - 5, 8, GLAZE, 1.5, 36);
    } else if (what === 'home') this.burst(x, y - 14, 9, GOLD, 1, 46);
    else if (what === 'snuff') say('Tsss');
    else if (what === 'splash') this.burst(x, y, 8, WASH, 1.2, 44);
    else if (what === 'fell' || what === 'wet' || what === 'singed' || what === 'over') {
      this.burst(x, Math.min(y, HIGH) - 6, 12, what === 'wet' ? WASH : GLAZE, 2.2, 38);
      say({ fell: 'Well!', wet: 'Glug', singed: 'Ow', over: 'Oh' }[what]);
    }
  }

  draw(house: House, seconds: number, time: number): void {
    if (!this.scale || !this.course) return;
    this.keepUp(house);
    const { pen, scale } = this;
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, this.canvas.width, this.canvas.height);
    pen.setTransform(scale, 0, 0, scale, EDGE * scale, EDGE * scale);
    pen.save();
    pen.beginPath();
    pen.roundRect(-EDGE, -EDGE, ACROSS, DOWN, 20);
    pen.clip();
    this.copy(pen, this.sky);
    this.copy(pen, this.bread);
    for (const pool of this.course.pools ?? []) this.water(pool.left, pool.right, pool.top, pool.bottom, time, 1);
    this.copy(pen, this.land);
    drawDoor(pen, this.course.door.x, this.course.door.y, time, house.home === LORDS);
    for (const [name, left] of this.squash) this.squash.set(name, Math.max(0, left - seconds * 4));
    for (const { x, y } of house.sacks) drawSack(pen, x, y, (this.squash.get('sack') ?? 0) * 2.5);
    for (const { x, y } of house.stools) drawStool(pen, x, y, (this.squash.get('stool') ?? 0) * 2);
    for (const { x, y, lit } of house.candles) drawCandle(pen, x, y, lit, time);
    for (const lord of house.lords) this.lord(lord, time);
    // Water goes over whoever’s in it.
    for (const pool of this.course.pools ?? []) this.water(pool.left, pool.right, pool.top + 3, pool.bottom, time, 0.55);
    const { tureen } = this.course;
    const next = 50 + house.lords.filter(({ state }) => state !== 'waiting').length * 42;
    const soon = house.lords[LORDS - 1]!.state === 'waiting' ? Math.max(0, 1 - Math.abs(house.tick - next + 6) / 14) : 0;
    // Never so high that the lid’s off the dish.
    drawTureen(pen, tureen.x, Math.max(30, tureen.y), soon);
    this.aim(house, time);
    this.loose(seconds);
    pen.restore();
    this.copy(pen, this.rim);
  }
  private lord(lord: Lord, time: number): void {
    const { state, x, y, way } = lord;
    if (state === 'waiting' || state === 'home' || state === 'gone') return;
    drawLord(this.pen, lord.id, x, y, { state, way, time, falling: lord.vy > 0, robes: lord.robes, bath: lord.bath, rod: lord.rod, paper: this.paper });
  }
  private water(left: number, right: number, top: number, bottom: number, time: number, thick: number): void {
    const { pen } = this;
    pen.save();
    pen.globalAlpha = thick;
    pen.beginPath();
    pen.rect(left, top - 3, right - left, bottom - top + 3);
    pen.clip();
    pen.beginPath();
    const wave = (x: number, row: number): number => top + row * 6 + Math.sin(x / 5 + (this.calm ? 0 : time * 1.6) + row * 2) * 0.9;
    pen.moveTo(left, bottom);
    for (let x = left; x <= right; x += 2) pen.lineTo(x, wave(x, 0));
    pen.lineTo(right, bottom);
    pen.fillStyle = '#8fb3e6';
    pen.fill();
    pen.lineWidth = 0.8;
    pen.strokeStyle = GLAZE;
    for (let row = 0; top + row * 6 < bottom; row++) {
      pen.beginPath();
      for (let x = left; x <= right; x += 2) pen.lineTo(x, wave(x, row));
      pen.globalAlpha = thick * (row ? 0.5 : 1);
      pen.stroke();
    }
    pen.restore();
  }
  /** A ring round whoever’s next to be honoured, with their name on. */
  private aim(house: House, time: number): void {
    const lord = this.target === null ? undefined : house.lords[this.target];
    if (!lord || lord.state === 'waiting' || lord.state === 'home' || lord.state === 'gone') return;
    const { pen } = this;
    pen.lineWidth = 1.3;
    pen.setLineDash([3, 2]);
    pen.lineDashOffset = this.calm ? 0 : -time * 8;
    oval(pen, lord.x, lord.y - 8, 12, 13, null, GOLD);
    pen.setLineDash([]);
    this.words(PEERS[lord.id]!.name, lord.x, lord.y - 26, 1);
  }
  private words(words: string, x: number, y: number, alpha: number): void {
    const { pen } = this;
    pen.save();
    pen.globalAlpha = alpha;
    // Small dishes need bigger writing.
    const size = Math.max(6.5, 12 / (this.canvas.getBoundingClientRect().width / ACROSS || 1));
    pen.font = `700 ${size}px 'Libre Caslon Text', Georgia, serif`;
    pen.textAlign = 'center';
    const wide = pen.measureText(words).width / 2 + 3;
    const middle = Math.min(WIDE - wide - 1, Math.max(wide + 1, x));
    const line = Math.max(size + 1, y);
    pen.beginPath();
    pen.roundRect(middle - wide, line - size, wide * 2, size * 1.42, 2);
    pen.fillStyle = GLAZE;
    pen.fill();
    pen.lineWidth = 0.6;
    pen.strokeStyle = DEEP;
    pen.stroke();
    pen.fillStyle = DEEP;
    pen.fillText(words, middle, line + size * 0.1);
    pen.restore();
  }
  private loose(seconds: number): void {
    const { pen } = this;
    for (const puff of this.puffs) {
      puff.age += seconds;
      puff.x += puff.vx * seconds;
      puff.y += puff.vy * seconds;
      puff.vy += 90 * seconds;
      pen.globalAlpha = Math.max(0, 1 - puff.age / puff.life);
      pen.lineWidth = 0.4;
      oval(pen, puff.x, puff.y, puff.size, puff.size, puff.fill, DEEP);
    }
    pen.globalAlpha = 1;
    this.puffs = this.puffs.filter(({ age, life }) => age < life);
    for (const note of this.notes) {
      note.age += seconds;
      this.words(note.words, note.x, note.y - note.age * 9, Math.min(1, Math.max(0, 2.4 - note.age * 1.6)));
    }
    this.notes = this.notes.filter(({ age }) => age < 1.5);
  }

  /** Something small and blue for the menu of dishes. */
  static miniature(canvas: HTMLCanvasElement, course: Course, number: number): void {
    const scale = canvas.width / WIDE;
    const pen = canvas.getContext('2d')!;
    pen.setTransform(scale, 0, 0, scale, 0, 0);
    paintSky(pen, course, number);
    for (const { points, kind } of course.shapes) {
      if (kind === 'hole') continue;
      pen.beginPath();
      for (const [x, y] of points) pen.lineTo(x, y);
      pen.fillStyle = kind === 'gilt' ? GOLD : '#3d60b4';
      pen.fill();
    }
    for (const { left, right, top, bottom } of course.pools ?? []) {
      pen.fillStyle = '#8fb3e6';
      pen.fillRect(left, top, right - left, bottom - top);
    }
    drawDoor(pen, course.door.x, course.door.y, 0, false);
  }
}
