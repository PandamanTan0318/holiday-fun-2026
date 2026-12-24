import { Being } from '../../shoebox-winter/src/beings';
import { poseOf } from '../../shoebox-winter/src/sprites';
import { SIZE, type Pen, type Scene } from './scene';

const GROUND = 346;
/** The inside of the box. */
const BOX = { x: 76, y: 150, wide: 268, high: 176 } as const;
/** Side of a square of snow, or of a skier. */
const DOT = 5;
const COLUMNS = Math.ceil(BOX.wide / DOT);
const BULBS = ['#ff5a4d', '#ffc93c', '#4fc3f7', '#7bdc6a', '#ff8ad1'] as const;
const FLAKES = 26;

/** Top of the snow in the box, in dots up from the bottom. */
const slope = (column: number): number => {
  const part = Math.min(1, column / (COLUMNS * 0.62));
  return Math.round(5 + 15 * (1 + Math.cos(part * Math.PI)) * 0.5);
};

/** A shoebox on its side, with a hill in it and somebody on their way down. */
export class ShoeboxWinter implements Scene {
  private time = 0;
  private run = 0;
  private open = 0;
  private hop = 0;
  private readonly skiers = [0.2, 0.62].map((look) => {
    const skier = new Being('folk', 0, 0, look);
    skier.facing = 1;
    skier.vx = 1;
    skier.grounded = true;
    return skier;
  });

  ground(): number {
    return GROUND + 8;
  }

  advance(seconds: number, lively: boolean): void {
    this.time += seconds;
    this.open += ((lively ? 1 : 0) - this.open) * (1 - Math.exp(-6 * seconds));
    this.run += seconds * (0.16 + 0.24 * this.open);
    this.hop = Math.max(0, this.hop - seconds * 1.300);
  }

  jolt(): void {
    this.hop = 1;
  }

  draw(pen: Pen): void {
    pen.fillStyle = '#f4b9c1';
    pen.fillRect(0, 0, SIZE, SIZE);
    path(pen, '#f8cdd2', 'M0 0h250L150 420H0z');
    path(pen, '#e79aa6', `M0 ${GROUND - 26}h420v120H0z`);

    // The box, seen from its open side.
    pen.fillStyle = '#8f5f34';
    pen.fillRect(BOX.x - 14, BOX.y - 14, BOX.wide + 28, BOX.high + 40);
    pen.fillStyle = '#b9814c';
    pen.fillRect(BOX.x - 14, BOX.y - 14, BOX.wide + 28, BOX.high + 28);
    pen.save();
    pen.beginPath();
    pen.rect(BOX.x, BOX.y, BOX.wide, BOX.high);
    pen.clip();
    pen.translate(BOX.x, BOX.y);
    this.drawInside(pen);
    pen.restore();

    // The lid, which lifts for a better look.
    pen.save();
    pen.translate(BOX.x + BOX.wide + 20, BOX.y - 8);
    pen.rotate(0.03 + 0.17 * this.open + 0.1 * Math.abs(Math.sin(this.time * 24)) * this.hop);
    pen.fillStyle = '#d99b5f';
    pen.fillRect(-BOX.wide - 40, -30, BOX.wide + 40, 30);
    pen.fillStyle = '#8f5f34';
    pen.fillRect(-BOX.wide - 40, -5, BOX.wide + 40, 5);
    pen.restore();
  }

  private drawInside(pen: Pen): void {
    pen.fillStyle = '#8fc7d6';
    pen.fillRect(0, 0, BOX.wide, BOX.high);
    path(pen, '#5697b3', 'M60 176 128 74l40 48 36-40 80 94z');
    pen.fillStyle = '#ffe2a0';
    pen.beginPath();
    pen.arc(132, 40, 19, 0, Math.PI * 2);
    pen.fill();

    const dot = (colour: string, column: number, up: number): void => {
      pen.fillStyle = colour;
      pen.fillRect(column * DOT, BOX.high - (up + 1) * DOT, DOT + 0.4, DOT + 0.4);
    };
    // Everything loose goes up with a shake, and comes down again.
    const lift = Math.sin(this.hop * Math.PI);
    for (let column = 0; column < COLUMNS; column++) {
      const top = slope(column);
      pen.fillStyle = '#3f7a5a';
      pen.fillRect(column * DOT, BOX.high - (top - 2) * DOT, DOT + 0.4, BOX.high);
      const loose = Math.round(lift * (6 + ((column * 7) % 11)));
      for (let up = 0; up < 3; up++) dot(up === 1 ? '#e9f1fa' : '#ffffff', column, top - 2 + up + loose * (1 + up * 0.4));
    }
    this.drawTree(pen, dot);
    for (let i = 0; i < FLAKES; i++) {
      const fall = (this.time * (2.4 + (i % 4) * 0.5) + i * 7.3) % 36;
      dot('#ffffff', (i * 17 + Math.round(Math.sin(fall * 0.4 + i))) % COLUMNS, Math.round(36 - fall));
    }
    this.skiers.forEach((skier, i) => {
      const column = Math.round(((this.run + i * 0.5) % 1) * (COLUMNS + 10)) - 5;
      const { rows, ink } = poseOf(skier, 0);
      const foot = slope(Math.max(0, column)) + 1 + Math.round(lift * 9);
      rows.forEach((row, y) => [...row].forEach((letter, x) => {
        if (letter !== '.') dot(`#${ink(letter).toString(16).padStart(6, '0')}`, column + x - 2, foot + rows.length - 1 - y);
      }));
    });
  }

  private drawTree(pen: Pen, dot: (colour: string, column: number, up: number) => void): void {
    const [middle, foot] = [42, slope(42)];
    for (let up = 0; up < 15; up++) {
      const reach = up < 1 ? 0 : Math.floor((15 - up) * 0.2 + ((15 - up) % 5) * 0.6);
      for (let dx = -reach; dx <= reach; dx++) dot((dx + up) % 3 === 0 ? '#2b8159' : '#1f6b4a', middle + dx, foot + up);
    }
    pen.globalAlpha = 0.35 + 0.3 * this.open;
    pen.fillStyle = '#ffe48a';
    pen.beginPath();
    pen.arc((middle + 0.5) * DOT, BOX.high - (foot + 16) * DOT, 17, 0, Math.PI * 2);
    pen.fill();
    pen.globalAlpha = 1;
    for (const [dx, up] of [[0, 16], [-1, 15], [0, 15], [1, 15], [0, 14]] as const) dot('#ffd23f', middle + dx, foot + up);
    // A pulse runs along the string, quicker when somebody is looking.
    for (let i = 1; i < 34; i++) {
      const lit = (this.time * (9 + 10 * this.open) - i + 340) % 11 < 3;
      const up = foot + 14 - Math.round(Math.sin((i / 34) * Math.PI) * 5) + Math.round(i * 0.2);
      dot(lit ? '#fffbe0' : BULBS[i % BULBS.length]!, middle - i - 1, up);
    }
  }
}

function path(pen: Pen, colour: string, shape: string): void {
  pen.fillStyle = colour;
  pen.fill(new Path2D(shape));
}
