import { SIZE, type Pen, type Scene } from './scene';

const INK = '#1d1b19';
const RED = '#c5341f';
/** Where the letters are, in squares from the middle of the grid. */
const WORDS: readonly (readonly [word: string, x: number, y: number, down: boolean])[] = [['CROSS', -2, -1, false], ['WORDS', 0, -2, true]];
const CELL = 46;

/** A crossword that’s been left out in the snow, and a pencil that hasn’t finished with it. */
export class CrossWords implements Scene {
  /** All of it done, for anybody who’d rather nothing moved. */
  private time = 9;
  private shaken = 0;

  ground(x: number): number {
    return 344 + Math.sin(x / 70) * 6;
  }
  advance(seconds: number, lively: boolean): void {
    this.time += seconds * (lively ? 1.7 : 0.8);
    this.shaken = Math.max(0, this.shaken - seconds);
  }
  jolt(): void {
    // That’s it. Start again.
    this.shaken = 0.8;
    this.time = 0;
  }
  draw(pen: Pen): void {
    pen.fillStyle = '#ece6d6';
    pen.fillRect(0, 0, SIZE, SIZE);
    // Columns of news, too far away to read.
    pen.strokeStyle = '#1d1b1926';
    pen.lineWidth = 3;
    pen.beginPath();
    for (let column = 0; column < 4; column += 1) {
      for (let y = 30; y < 340; y += 11) {
        pen.moveTo(22 + column * 98, y);
        pen.lineTo(22 + column * 98 + ((y * 7 + column * 13) % 5 === 0 ? 48 : 82), y);
      }
    }
    pen.stroke();
    pen.save();
    pen.translate(SIZE / 2 - 4 + Math.sin(this.shaken * 46) * this.shaken * 9, 200);
    pen.rotate(-0.07);
    pen.fillStyle = '#1d1b1930';
    pen.fillRect(-126, -132, 262, 264);
    pen.fillStyle = '#fffdf6';
    pen.strokeStyle = INK;
    pen.lineWidth = 3;
    pen.fillRect(-132, -138, 262, 264);
    pen.strokeRect(-132, -138, 262, 264);
    const taken = new Map<string, readonly [x: number, y: number, letter: string, order: number]>();
    let order = 0;
    for (const [word, x, y, down] of WORDS) {
      for (const [i, letter] of [...word].entries()) {
        const [cx, cy] = [x + (down ? 0 : i), y + (down ? i : 0)];
        if (!taken.has(`${cx},${cy}`)) taken.set(`${cx},${cy}`, [cx, cy, letter, (order += 1)]);
      }
    }
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    const done = this.time % 14;
    let tip: readonly [number, number] | null = null;
    for (let y = -2; y <= 2; y += 1) {
      for (let x = -2; x <= 2; x += 1) {
        const here = taken.get(`${x},${y}`);
        pen.fillStyle = here ? '#fffdf6' : INK;
        pen.fillRect(x * CELL - CELL / 2, y * CELL - CELL / 2 - 6, CELL, CELL);
        pen.lineWidth = 2.5;
        pen.strokeRect(x * CELL - CELL / 2, y * CELL - CELL / 2 - 6, CELL, CELL);
        if (!here) continue;
        const along = done / 0.55 - here[3];
        if (along <= 0) continue;
        if (along < 1) tip = [x * CELL, y * CELL];
        pen.globalAlpha = Math.min(1, along);
        pen.fillStyle = '#2f3b57';
        pen.font = '700 34px "Comic Sans MS", "Chalkboard SE", "Comic Neue", cursive';
        pen.fillText(here[2], x * CELL, y * CELL - 3);
        pen.globalAlpha = 1;
      }
    }
    // One of them’s got a ring round it.
    pen.strokeStyle = RED;
    pen.lineWidth = 3.5;
    pen.beginPath();
    pen.ellipse(0, CELL - 6, 21, 20, 0.2, 0, Math.PI * 2);
    pen.stroke();
    const [px, py] = tip ?? [104, 74];
    pen.translate(px + 4, py + 8);
    pen.rotate(tip ? 0.7 + Math.sin(this.time * 24) * 0.05 : 1.15);
    pen.strokeStyle = INK;
    pen.lineWidth = 3;
    pen.lineJoin = 'round';
    pen.fillStyle = '#f3dcae';
    pen.beginPath();
    pen.moveTo(0, 0);
    pen.lineTo(24, -10);
    pen.lineTo(24, 10);
    pen.closePath();
    pen.fill();
    pen.stroke();
    pen.fillStyle = RED;
    pen.fillRect(24, -10, 84, 20);
    pen.strokeRect(24, -10, 84, 20);
    pen.fillStyle = '#e9a08f';
    pen.fillRect(108, -10, 16, 20);
    pen.strokeRect(108, -10, 16, 20);
    pen.fillStyle = INK;
    pen.beginPath();
    pen.moveTo(0, 0);
    pen.lineTo(9, -4);
    pen.lineTo(9, 4);
    pen.fill();
    pen.restore();
    pen.fillStyle = '#ffffff';
    pen.beginPath();
    pen.moveTo(0, SIZE);
    for (let x = 0; x <= SIZE; x += 10) pen.lineTo(x, this.ground(x));
    pen.lineTo(SIZE, SIZE);
    pen.fill();
  }
}
