import { drawBackdrop } from './backdrop';
import { drawCat, type Pose } from './cat';
import type { Hall } from './halls';
import { BLUE, DARK, GOLD, ICE, INK, PAPER, RED, STEEL, STONE, WOOD, cut, disc, flat, line, shape, type Pen } from './ink';
import { drawPerson } from './people';
import { PICTURES } from './pictures';
import type { Happening, Romp } from './romp';
import { CAT, FLOOR, GRAVITY, LEAP, STEP, TALL, WIDE } from './size';
import { KINDS, kind, type Made } from './things';

/** Units to a metre. The room is 1200 by 900 of them. */
export const UNIT = 100;
const FACE = "Rakkas, 'Cooper Black', serif";

const PIECES: Record<Made, readonly string[]> = {
  china: [PAPER, PAPER, '#dfe7ea', BLUE],
  glass: [ICE, '#fff', '#a9d5df'],
  wood: [WOOD, DARK, '#c98a4b'],
  metal: [STEEL, GOLD, INK],
  food: [GOLD, RED, PAPER, DARK],
  paper: [PAPER, RED, GOLD],
  soft: [RED, GOLD, PAPER],
  stone: [STONE, PAPER, '#b8b0a0'],
};
interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  turn: number;
  spin: number;
  readonly size: number;
  readonly colour: string;
  readonly round: boolean;
  /** Lying about on the floor. */
  still: boolean;
  /** Seconds left. Rubble stays. */
  life: number;
}
interface Word {
  text: string;
  readonly x: number;
  y: number;
  size: number;
  readonly colour: string;
  life: number;
  /** Pounds, for a bill that’s still going up. */
  sum?: number;
}
export interface Aim {
  readonly vx: number;
  readonly vy: number;
}
/** Somebody in the doorway. */
export interface Caught {
  readonly shout: string;
  since: number;
}

const RUBBLE = 240;

/** Draws a romp, and all the mess that’s only for show. */
export class Stage {
  private readonly pen: Pen;
  private readonly wall = document.createElement('canvas');
  private bits: Bit[] = [];
  private words: Word[] = [];
  private shake = 0;
  private way = 1;
  private puffed = 0;
  private landed = 0;
  private time = 0;
  private hall: Hall | null = null;
  /** No shaking, for people who’d rather not. */
  calm = false;

  constructor(readonly canvas: HTMLCanvasElement) {
    this.pen = canvas.getContext('2d')!;
  }
  open(hall: Hall): void {
    this.hall = hall;
    this.bits = [];
    this.words = [];
    this.shake = this.puffed = 0;
    this.way = 1;
    this.paper();
  }
  private paper(): void {
    if (!this.hall || this.canvas.width === 0) return;
    this.wall.width = this.canvas.width;
    this.wall.height = this.canvas.height;
    const pen = this.wall.getContext('2d')!;
    pen.scale(this.canvas.width / (WIDE * UNIT), this.canvas.height / (TALL * UNIT));
    drawBackdrop(pen, this.hall);
  }
  /** Matches the picture to the size it’s shown at. */
  fit(): void {
    const { width, height } = this.canvas.getBoundingClientRect();
    const sharp = Math.min(2, devicePixelRatio || 1);
    const w = Math.max(1, Math.round(width * sharp));
    const h = Math.max(1, Math.round(height * sharp));
    if (w === this.canvas.width && h === this.canvas.height) return;
    this.canvas.width = w;
    this.canvas.height = h;
    this.paper();
  }
  say(text: string, x: number, y: number, size: number, colour: string = PAPER): void {
    if (this.words.length > 14) this.words.shift();
    // Words that would sit on top of each other go up a line.
    let at = Math.max(70, y);
    for (const word of this.words) if (Math.abs(word.x - x) < 130 && Math.abs(word.y - at) < size * 0.8) at = word.y - size * 0.85;
    this.words.push({ text, x: Math.min(1120, Math.max(80, x)), y: Math.max(50, at), size, colour, life: 1.3 });
  }

  /** A pile of glasses is one bill, not fifteen. */
  private charge(price: number, dear: boolean, x: number, y: number): void {
    const bill = dear ? undefined : this.words.find((word) => word.sum !== undefined && word.life > 0.95 && Math.hypot(word.x - x, word.y - y) < 260);
    const sum = price + (bill?.sum ?? 0);
    const size = dear ? 74 : 34 + Math.min(26, Math.log10(sum + 1) * 7);
    const text = `£${sum.toLocaleString('en-GB')}`;
    if (bill) {
      Object.assign(bill, { sum, size, text, life: 1.15 });
      return;
    }
    this.say(text, x, y, size, dear ? GOLD : PAPER);
    if (!dear) this.words[this.words.length - 1]!.sum = sum;
  }

  /** Shows what just happened. */
  hear(happening: Happening): void {
    const x = happening.x * UNIT;
    const y = happening.y * UNIT;
    switch (happening.type) {
      case 'smash': {
        const { w, h, made } = kind(happening.id);
        const many = Math.min(22, 6 + Math.round(w * h * 14));
        this.burst(made, many, x, y, w * UNIT, h * UNIT, happening.vx * 50, happening.vy * 50);
        this.jolt(Math.min(16, w * h * 6));
        break;
      }
      case 'spoil': {
        const { price, dear, id } = happening.spoil;
        this.charge(price, !!dear, x, y - 30);
        if (KINDS[id].w * KINDS[id].h > 1) this.jolt(8);
        break;
      }
      case 'knock':
        if (happening.hard > 9) this.jolt(5);
        break;
      case 'land':
        this.landed = 0.16;
        this.puffOf(x, y + 22, 4);
        break;
      case 'puff':
        this.puffed = 0.42;
        this.jolt(9);
        break;
      case 'cloth':
        this.burst('soft', 5, x, y, 200, 40, 0, -100);
        break;
      case 'snap':
        this.burst('metal', 4, x, y - kind(happening.id).h * 50, 20, 10, 0, 0);
        break;
      default:
    }
  }
  private jolt(hard: number): void {
    if (!this.calm) this.shake = Math.max(this.shake, hard);
  }
  private burst(made: Made, many: number, x: number, y: number, w: number, h: number, vx: number, vy: number): void {
    const inks = PIECES[made];
    for (let i = 0; i < many; i++) {
      const across = Math.random() - 0.5;
      const down = Math.random() - 0.5;
      this.bits.push({
        x: x + across * w,
        y: y + down * h,
        vx: vx * 0.5 + across * 620,
        vy: vy * 0.3 + down * 420 - 260 * Math.random(),
        turn: Math.random() * 6,
        spin: (Math.random() - 0.5) * 16,
        size: 6 + Math.random() * (made === 'glass' || made === 'china' ? 10 : 13),
        colour: inks[Math.floor(Math.random() * inks.length)]!,
        round: made === 'food' && i % 2 === 0,
        still: false,
        life: Infinity,
      });
    }
    if (this.bits.length > RUBBLE) this.bits.splice(0, this.bits.length - RUBBLE);
  }
  private puffOf(x: number, y: number, many: number): void {
    for (let i = 0; i < many; i++) this.bits.push({ x, y, vx: (Math.random() - 0.5) * 260, vy: -60 * Math.random(), turn: 0, spin: 0, size: 5 + Math.random() * 5, colour: '#ffffffb0', round: true, still: false, life: 0.35 });
  }

  advance(seconds: number): void {
    this.time += seconds;
    this.shake = Math.max(0, this.shake - seconds * 45);
    this.puffed = Math.max(0, this.puffed - seconds);
    this.landed = Math.max(0, this.landed - seconds);
    const floor = FLOOR * UNIT;
    for (const bit of this.bits) {
      bit.life -= seconds;
      if (bit.still) continue;
      bit.vy += GRAVITY * UNIT * 0.75 * seconds;
      bit.x += bit.vx * seconds;
      bit.y += bit.vy * seconds;
      bit.turn += bit.spin * seconds;
      if (bit.x < 8 || bit.x > 1192) {
        bit.vx *= -0.4;
        bit.x = Math.min(1192, Math.max(8, bit.x));
      }
      if (bit.y > floor - 3 && bit.vy > 0) {
        bit.y = floor - 3 + (bit.size % 1) * 24;
        if (bit.vy < 220) bit.still = true;
        bit.vy *= -0.32;
        bit.vx *= 0.55;
        bit.spin *= 0.4;
      }
    }
    this.bits = this.bits.filter((bit) => bit.life > 0);
    for (const word of this.words) {
      word.life -= seconds;
      word.y -= seconds * 46;
    }
    this.words = this.words.filter((word) => word.life > 0);
  }

  /** `lag` is how long it’s been since the last step. */
  draw(romp: Romp, lag: number, aim: Aim | null, caught: Caught | null): void {
    const { pen, canvas } = this;
    const scale = canvas.width / (WIDE * UNIT);
    pen.setTransform(1, 0, 0, 1, 0, 0);
    if (this.wall.width) pen.drawImage(this.wall, 0, 0);
    const rattle = this.shake * scale;
    pen.setTransform(scale, 0, 0, scale, Math.sin(this.time * 71) * rattle, Math.cos(this.time * 83) * rattle * 0.7);

    for (const thing of romp.things) if (thing.chain) this.chain(thing.body.getPosition(), thing.kind.h, thing.x);
    for (const bit of this.bits) if (bit.still) this.bit(bit);
    // Tables behind, so that she can sit under them and still be seen.
    for (const tables of [true, false]) {
      for (const { body, id, n, bare, kind: about } of romp.things) {
        if (!!about.parts?.some((part) => part.legs) !== tables) continue;
        const at = body.getPosition();
        const v = body.getLinearVelocity();
        pen.save();
        pen.translate((at.x + v.x * lag) * UNIT, (at.y + v.y * lag) * UNIT);
        pen.rotate(body.getAngle() + body.getAngularVelocity() * lag);
        PICTURES[id](pen, n, bare);
        pen.restore();
      }
    }
    if (aim) this.aim(romp, aim);
    this.cat(romp, lag, aim, caught);
    for (const bit of this.bits) if (!bit.still) this.bit(bit);
    pen.textAlign = 'center';
    pen.lineJoin = 'round';
    for (const { text, x, y, size, colour, life } of this.words) {
      const grown = size * Math.min(1, (1.3 - life) * 9 + 0.3);
      pen.globalAlpha = Math.min(1, life * 3);
      pen.font = `${grown}px ${FACE}`;
      pen.strokeStyle = INK;
      pen.lineWidth = grown * 0.24;
      pen.strokeText(text, x, y);
      pen.fillStyle = colour;
      pen.fillText(text, x, y);
    }
    pen.globalAlpha = 1;
    if (caught) this.door(romp, caught);
  }

  private chain(at: { x: number; y: number }, h: number, x: number): void {
    const top = [x * UNIT, 0] as const;
    const lean = Math.atan2(at.x - x, at.y);
    const bottom = [at.x * UNIT - Math.sin(lean) * h * 42, at.y * UNIT - Math.cos(lean) * h * 42] as const;
    line(this.pen, INK, 9, ...top, ...bottom);
    this.pen.setLineDash([9, 9]);
    line(this.pen, GOLD, 4, ...top, ...bottom);
    this.pen.setLineDash([]);
  }
  private bit({ x, y, turn, size, colour, round }: Bit): void {
    const { pen } = this;
    pen.save();
    pen.translate(x, y);
    pen.rotate(turn);
    if (round) disc(pen, colour, 0, 0, size * 0.6, size * 0.45, 0);
    else {
      flat(pen, INK, -size * 1.15, -size * 0.75, size * 1.25, -size * 0.35, -size * 0.1, size * 1.15);
      flat(pen, colour, -size * 0.75, -size * 0.45, size * 0.75, -size * 0.2, -size * 0.05, size * 0.7);
    }
    pen.restore();
  }
  private aim(romp: Romp, { vx, vy }: Aim): void {
    let { x, y } = romp.cat.getPosition();
    let fall = vy;
    for (let i = 1; i <= 36; i++) {
      fall += GRAVITY * STEP;
      x += vx * STEP;
      y += fall * STEP;
      if (x < 0.2 || x > WIDE - 0.2 || y > FLOOR || y < 0.1) break;
      if (i % 4 === 0) disc(this.pen, PAPER, x * UNIT, y * UNIT, 9 - i * 0.13, 9 - i * 0.13, 3.5);
    }
  }
  private cat(romp: Romp, lag: number, aim: Aim | null, caught: Caught | null): void {
    const { pen } = this;
    const at = romp.cat.getPosition();
    const v = romp.cat.getLinearVelocity();
    const speed = Math.hypot(v.x, v.y);
    if (aim && Math.abs(aim.vx) > 0.4) this.way = Math.sign(aim.vx);
    else if (Math.abs(v.x) > 1) this.way = Math.sign(v.x);
    let pose: Pose = 'sit';
    if (caught) pose = 'innocent';
    else if (this.puffed > 0) pose = 'puff';
    else if (aim) pose = 'crouch';
    else if (!romp.ready && speed > 2.5) pose = 'fly';
    pen.save();
    pen.translate((at.x + v.x * lag) * UNIT, (at.y + v.y * lag) * UNIT);
    if (this.landed > 0 && pose === 'sit') {
      pen.translate(0, CAT.h * 50);
      pen.scale(1 + this.landed * 1.4, 1 - this.landed * 2);
      pen.translate(0, -CAT.h * 50);
    }
    drawCat(pen, { pose, way: this.way, angle: Math.atan2(at.y > FLOOR - 0.6 ? Math.min(0, v.y) : v.y, v.x), pull: aim ? Math.min(1, Math.hypot(aim.vx, aim.vy) / LEAP) : 0, time: this.time });
    pen.restore();
  }

  /** The door opens. */
  private door(romp: Romp, caught: Caught): void {
    const { pen } = this;
    const open = Math.min(1, caught.since * 3.2);
    const ease = 1 - (1 - open) ** 3;
    const cat = romp.cat.getPosition();
    // They come in from whichever side she isn’t.
    const left = cat.x > WIDE / 2;
    const side = left ? 1 : -1;
    const edge = left ? 0 : 1200;
    pen.globalAlpha = 0.42 * ease;
    pen.fillStyle = INK;
    pen.beginPath();
    pen.rect(-40, -40, 1280, 980);
    // The light from the doorway falls on her.
    pen.moveTo(edge, 250);
    pen.lineTo(cat.x * UNIT + side * 110, cat.y * UNIT - 130);
    pen.lineTo(cat.x * UNIT + side * 110, cat.y * UNIT + 60);
    pen.lineTo(edge, 860);
    pen.closePath();
    pen.fill('evenodd');
    pen.globalAlpha = 1;
    pen.save();
    pen.translate(edge + side * (-260 + ease * 460), 600);
    drawPerson(pen, this.hall!.id, side, caught.since);
    pen.restore();
    if (caught.since < 0.35) return;
    const pop = Math.min(1, (caught.since - 0.35) * 7);
    const words = wrap(pen, caught.shout, 60, 560);
    const wide = Math.max(...words.map((text) => pen.measureText(text).width)) + 80;
    const tall = words.length * 62 + 54;
    const x = left ? 250 : 950 - wide;
    pen.save();
    pen.translate(edge + side * 330, 400);
    pen.scale(pop, pop);
    pen.translate(-(edge + side * 330), -400);
    shape(pen, PAPER, (pen) => pen.roundRect(x, 385 - tall, wide, tall, 34), 7);
    cut(pen, PAPER, edge + side * 300, 383, edge + side * 290, 440, edge + side * 360, 383);
    line(pen, PAPER, 9, edge + side * 308, 381, edge + side * 352, 381);
    pen.fillStyle = INK;
    pen.textAlign = 'center';
    pen.font = `60px ${FACE}`;
    words.forEach((text, i) => pen.fillText(text, x + wide / 2, 385 - tall + 78 + i * 62));
    pen.restore();
  }
}

function wrap(pen: Pen, text: string, size: number, most: number): string[] {
  pen.font = `${size}px ${FACE}`;
  const lines: string[] = [];
  for (const word of text.split(' ')) {
    const last = lines[lines.length - 1];
    if (last !== undefined && pen.measureText(`${last} ${word}`).width < most) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}
