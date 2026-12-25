import { SIZE, type Pen, type Scene } from './scene';

const LINE = '#2d2a3a';
interface Loose {
  x: number;
  y: number;
  right: number;
  up: number;
  turn: number;
}

/** An office printer, out in the snow, doing its best. */
export class MidPrinter implements Scene {
  /** Halfway through one, for anybody who’d rather nothing moved. */
  private time = 2;
  private jolted = 0;
  private loose: Loose[] = [];

  ground(x: number): number {
    return 336 + Math.sin(x / 65) * 6;
  }
  advance(seconds: number, lively: boolean): void {
    this.time += seconds * (lively ? 1.8 : 0.7);
    this.jolted = Math.max(0, this.jolted - seconds);
    for (const each of this.loose) {
      each.up -= 260 * seconds;
      each.x += each.right * seconds;
      each.y -= each.up * seconds;
      each.turn += each.right * 0.03 * seconds;
    }
    this.loose = this.loose.filter((each) => each.y < SIZE);
  }
  jolt(): void {
    this.jolted = 0.7;
    // Everything comes out at once, which it’s been wanting to do all day.
    this.loose.push(...[-120, -60, -15, 40, 95, 140].map((right, i) => ({ x: SIZE / 2, y: 130, right, up: 150 + ((i * 53) % 90), turn: 0 })));
  }
  draw(pen: Pen): void {
    const sky = pen.createLinearGradient(0, 0, 0, SIZE);
    sky.addColorStop(0, '#1b2742');
    sky.addColorStop(1, '#54678f');
    pen.fillStyle = sky;
    pen.fillRect(0, 0, SIZE, SIZE);
    pen.strokeStyle = LINE;
    pen.lineWidth = 3;
    pen.lineJoin = 'round';
    const box = (x: number, y: number, w: number, h: number, fill: string, round = 4): void => {
      pen.beginPath();
      pen.roundRect(x, y, w, h, round);
      pen.fillStyle = fill;
      pen.fill();
      pen.stroke();
    };
    const sheet = (): void => {
      box(-34, 0, 68, 84, '#fffdf4', 1);
      pen.fillStyle = '#c23b3f';
      pen.beginPath();
      pen.moveTo(0, 36);
      pen.bezierCurveTo(-26, 18, -12, 4, 0, 15);
      pen.bezierCurveTo(12, 4, 26, 18, 0, 36);
      pen.fill();
      pen.fillStyle = '#8d93ab';
      for (const [i, wide] of [40, 34, 44, 26].entries()) pen.fillRect(-wide / 2, 46 + i * 8, wide, 3);
    };
    pen.save();
    pen.translate(SIZE / 2 + Math.sin(this.jolted * 45) * this.jolted * 9, 0);
    // One comes up, has a think, and goes back in.
    const part = this.time % 7;
    const out = part < 2 ? part / 2 : part < 5 ? 1 : part < 6 ? 6 - part : 0;
    const flash = part > 5;
    box(-88, 118, 176, 34, '#8d8169', 6);
    pen.save();
    pen.beginPath();
    pen.rect(-SIZE, 0, SIZE * 2, 148);
    pen.clip();
    pen.translate(0, 146 - out * 74);
    sheet();
    pen.restore();
    box(-100, 146, 200, 20, '#efe6d1', 6);
    box(-108, 164, 216, 174, '#ddd1b7', 8);
    box(108, 184, 24, 140, '#bfb194', 5);
    for (let i = 0; i < 5; i += 1) {
      pen.beginPath();
      pen.moveTo(113, 200 + i * 9);
      pen.lineTo(127, 200 + i * 9);
      pen.stroke();
    }
    box(-98, 174, 196, 34, '#4a4d63', 4);
    box(-90, 180, 104, 22, flash ? '#d6d16b' : '#a9c97a', 2);
    pen.fillStyle = '#24331a';
    pen.font = '700 13px monospace';
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.fillText(flash ? 'FROSTY' : 'READY', -38, 192);
    box(26, 184, 14, 14, '#ddd1b7', 2);
    box(46, 184, 14, 14, '#ddd1b7', 2);
    box(70, 182, 18, 18, '#4fa463', 9);
    box(-98, 214, 116, 72, '#efe6d1');
    box(24, 214, 74, 72, '#efe6d1');
    box(-98, 292, 196, 38, '#efe6d1');
    box(-22, 306, 44, 9, '#bfb194');
    box(-60, 268, 36, 8, '#bfb194');
    // Somebody’s made an effort.
    pen.lineWidth = 2.5;
    pen.strokeStyle = '#e8b93c';
    pen.beginPath();
    for (let i = 0; i <= 40; i += 1) {
      const x = -106 + i * 5.3;
      const y = 166 + Math.sin((i / 40) * Math.PI * 2) ** 2 * 14;
      for (let k = 0; k < 2; k += 1) {
        const turn = i * 1.7 + k * 1.6;
        pen.moveTo(x - Math.cos(turn) * 6, y - Math.sin(turn) * 6);
        pen.lineTo(x + Math.cos(turn) * 6, y + Math.sin(turn) * 6);
      }
    }
    pen.stroke();
    pen.restore();
    pen.lineWidth = 3;
    pen.strokeStyle = LINE;
    for (const each of this.loose) {
      pen.save();
      pen.translate(each.x, each.y);
      pen.rotate(each.turn);
      sheet();
      pen.restore();
    }
    pen.fillStyle = '#eef2fb';
    pen.beginPath();
    pen.moveTo(0, SIZE);
    for (let x = 0; x <= SIZE; x += 10) pen.lineTo(x, this.ground(x) - 10);
    pen.lineTo(SIZE, SIZE);
    pen.fill();
  }
}
