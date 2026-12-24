import { drawPerson, type Mood } from './people';
import { bare } from './cookie';
import type { ShapeName } from './shapes';

/** The shop is drawn this wide, and as high as there is room for, up from the counter. */
export const WIDE = 720;
const COUNTER = 300;
const HIGH = 336;

type Pen = CanvasRenderingContext2D;

export interface Scene {
  /** Everybody still to be served, the one at the counter first. */
  readonly queue: readonly string[];
  readonly mood: Mood;
  /** 0 as somebody new sets off for the counter, and 1 once they are there. */
  readonly arrival: number;
  /** Who is on the way out, and how far they have got from 0 to 1. */
  readonly leaving: { readonly name: string; readonly mood: Mood; readonly way: number } | null;
  readonly time: number;
  readonly shapes: readonly ShapeName[];
}

const JARS = ['#ff7aa8', '#fff7ec', '#6fcf8a', '#6fb8ff', '#e23b4e', '#a77be0'];

function box(pen: Pen, colour: string, x: number, y: number, w: number, h: number, r = 0): void {
  pen.fillStyle = colour;
  pen.beginPath();
  pen.roundRect(x, y, w, h, r);
  pen.fill();
}
function disc(pen: Pen, colour: string, x: number, y: number, r: number): void {
  pen.fillStyle = colour;
  pen.beginPath();
  pen.arc(x, y, r, 0, Math.PI * 2);
  pen.fill();
}

/** The oven, with whatever is baking lit from behind. */
function oven(pen: Pen, time: number): void {
  box(pen, '#8c3f34', 18, 96, 176, 210, 12);
  for (let row = 0; row < 9; row++) for (let i = 0; i < 5; i++) box(pen, row * 5 + i & 1 ? '#a34c3d' : '#97463a', 22 + i * 36 - (row % 2) * 16, 100 + row * 22, 32, 18, 2);
  box(pen, '#8c3f34', 0, 96, 18, 210);
  pen.fillStyle = '#3a1a14';
  pen.beginPath();
  pen.roundRect(44, 142, 124, 118, [62, 62, 8, 8]);
  pen.fill();
  const heat = pen.createRadialGradient(106, 236, 6, 106, 226, 78);
  heat.addColorStop(0, `rgb(255 214 110 / ${92 + 6 * Math.sin(time * 7)}%)`);
  heat.addColorStop(0.5, 'rgb(242 118 44 / 75%)');
  heat.addColorStop(1, 'rgb(120 30 16 / 0%)');
  pen.fillStyle = heat;
  pen.beginPath();
  pen.roundRect(52, 150, 108, 104, [54, 54, 6, 6]);
  pen.fill();
  pen.fillStyle = '#ffb03a';
  for (let i = 0; i < 5; i++) {
    const [x, high] = [70 + i * 18, 26 + 10 * Math.sin(time * 6 + i * 2)];
    pen.beginPath();
    pen.moveTo(x - 10, 254);
    pen.quadraticCurveTo(x - 6, 254 - high * 0.6, x + Math.sin(time * 5 + i) * 3, 254 - high);
    pen.quadraticCurveTo(x + 8, 254 - high * 0.5, x + 10, 254);
    pen.fill();
  }
  box(pen, '#3a1a14', 50, 204, 112, 5);
}

function snowyWindow(pen: Pen, time: number): void {
  box(pen, '#8a5a33', 566, 92, 134, 138, 8);
  box(pen, '#39568c', 576, 102, 114, 118, 3);
  pen.save();
  pen.beginPath();
  pen.rect(576, 102, 114, 118);
  pen.clip();
  disc(pen, '#6f8bc0', 600, 236, 46);
  disc(pen, '#8ba4d2', 670, 244, 52);
  for (let i = 0; i < 16; i++) disc(pen, '#fff', 576 + ((i * 47 + Math.sin(time + i) * 6) % 114), 102 + ((time * (12 + (i % 4) * 5) + i * 31) % 122), 1.6 + (i % 3) * 0.7);
  pen.restore();
  box(pen, '#8a5a33', 629, 102, 8, 118);
  box(pen, '#8a5a33', 576, 157, 114, 7);
  box(pen, '#fff', 560, 222, 146, 12, 6);
}

function shelf(pen: Pen, y: number, shapes: readonly ShapeName[], from: number): void {
  box(pen, 'rgb(120 66 28 / 18%)', 222, y + 8, 320, 8);
  box(pen, '#a06a3d', 216, y, 328, 10, 3);
  for (let i = 0; i < 6; i++) {
    const x = 244 + i * 54;
    if ((i + from) % 2) {
      box(pen, 'rgb(255 255 255 / 75%)', x - 17, y - 42, 34, 42, 6);
      box(pen, JARS[(i + from) % JARS.length]!, x - 14, y - 28, 28, 25, 4);
      box(pen, '#8a5a33', x - 15, y - 49, 30, 9, 3);
    } else pen.drawImage(bare(shapes[(i / 2 + from * 3) % shapes.length | 0]!), x - 24, y - 47, 48, 48);
  }
}

export function paintShop(pen: Pen, width: number, height: number, { queue, mood, arrival, leaving, time, shapes }: Scene): void {
  const scale = Math.max(width / WIDE, height / HIGH);
  // Where the picture is wider than the screen, the counter's customer stays in the middle of it.
  const left = Math.min(0, Math.max(width - WIDE * scale, width / 2 - 340 * scale));
  const top = HIGH - height / scale;
  pen.save();
  pen.translate(left, height - HIGH * scale);
  pen.scale(scale, scale);

  const wall = pen.createLinearGradient(0, top, 0, COUNTER);
  wall.addColorStop(0, '#f6d5a2');
  wall.addColorStop(1, '#fdeacb');
  pen.fillStyle = wall;
  pen.fillRect(0, top, WIDE, HIGH - top);
  pen.fillStyle = 'rgb(226 160 96 / 16%)';
  for (let x = 0; x < WIDE; x += 48) pen.fillRect(x, top, 24, HIGH);
  oven(pen, time);
  snowyWindow(pen, time);
  shelf(pen, 132, shapes, 0);
  shelf(pen, 214, shapes, 1);

  // Those behind, furthest first.
  const easing = 1 - (1 - arrival) ** 3;
  for (let i = Math.min(queue.length, 4) - 1; i >= 0; i--) {
    const place = i + (1 - easing);
    const x = 340 + (place > 0 ? 40 : 0) + place * 88 + (place < 1 ? place * 14 - Math.min(1, place * 9) * 40 : 0);
    const size = 1 - Math.min(place, 3) * 0.12;
    pen.save();
    pen.translate(x, COUNTER + 14 - (arrival < 1 ? Math.abs(Math.sin(arrival * 9 + i)) * 6 : 0));
    pen.scale(size, size);
    drawPerson(pen, queue[i]!, i === 0 ? (arrival < 1 ? 'happy' : mood) : 'waiting', time + i);
    pen.restore();
  }
  if (leaving) {
    pen.save();
    pen.globalAlpha = Math.min(1, (1 - leaving.way) * 3);
    pen.translate(340 - leaving.way ** 1.5 * 330, COUNTER + 14 - Math.abs(Math.sin(leaving.way * 14)) * 7);
    drawPerson(pen, leaving.name, leaving.mood, time);
    pen.restore();
  }

  // The counter, and the awning over it all.
  box(pen, '#a8703f', 0, COUNTER, WIDE, 40);
  box(pen, '#c48a52', 0, COUNTER, WIDE, 9);
  const drop = Math.min(46, (height / scale) * 0.16);
  for (let i = 0; i < 12; i++) {
    pen.fillStyle = i % 2 ? '#fff7ec' : '#ff7aa8';
    pen.beginPath();
    pen.rect(i * 60, top, 60, drop);
    pen.arc(i * 60 + 30, top + drop, 30, 0, Math.PI);
    pen.fill();
  }
  box(pen, 'rgb(74 38 22 / 12%)', 0, top, WIDE, 7);
  pen.restore();
}
