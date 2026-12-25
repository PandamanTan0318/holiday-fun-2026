import { blob, BLOCK, cut, gouge, gwen, hollow, INK, PAPER, pudding, shape, star } from '../../coal-outside/src/lino';
import { INKS } from '../../coal-outside/src/finds';
import { COAL, EARTH, FIND, STONE, type Piece } from '../../coal-outside/src/strata';
import { SIZE, type Pen, type Scene } from './scene';

const TILE = 42;
const TOP = 214;
/** What can be seen of the ground, from the grass down: a row for each Christmas. */
const ROWS: readonly (readonly [number, string])[] = [[0, '..c.. .f.c.'], [1, '.c..s c.c.'], [2, 'f..c. .s.c'], [4, '.cs.. c..c'], [9, 'c..c. .f.c']];
const SHAFT = 5;

/** A pit with its side cut away, and somebody going up and down in it. */
export class CoalOutside implements Scene {
  private time = 0;
  private cage = 0;
  private rush = 0;
  private fallen = 9;
  private rock: { readonly canvas: HTMLCanvasElement; readonly scale: number } | null = null;

  ground(x: number): number {
    return TOP - 6 - Math.sin(x / 40) * 3;
  }
  advance(seconds: number, lively: boolean): void {
    this.time += seconds;
    this.rush = Math.max(0, this.rush - seconds);
    this.fallen += seconds;
    this.cage += seconds * (0.32 + (lively ? 0.7 : 0) + this.rush);
  }
  jolt(): void {
    this.rush = 1.4;
    this.fallen = 0;
  }
  draw(pen: Pen, scale: number): void {
    pen.fillStyle = INKS.r;
    pen.fillRect(0, 0, SIZE, TOP + 10);
    pen.fillStyle = '#d5695a';
    for (let i = 0; i < 26; i += 1) {
      const angle = (i * Math.PI) / 13 + 0.06;
      gouge(pen, 120 + Math.cos(angle) * 52, 110 + Math.sin(angle) * 52, 120 + Math.cos(angle) * 420, 110 + Math.sin(angle) * 420, 3.4);
    }
    pen.fillStyle = PAPER;
    blob(pen, 120, 110, 41);
    pen.fillStyle = INK;
    pen.beginPath();
    pen.moveTo(0, SIZE);
    for (let x = 0; x <= SIZE; x += 12) pen.lineTo(x, 180 - Math.sin(x / 74 + 1) * 13);
    pen.lineTo(SIZE, SIZE);
    pen.fill();
    pen.fillStyle = PAPER;
    pen.beginPath();
    pen.moveTo(0, SIZE);
    for (let x = 0; x <= SIZE; x += 12) pen.lineTo(x, this.ground(x));
    pen.lineTo(SIZE, SIZE);
    pen.fill();
    const row = (1 - Math.cos(this.cage)) * 1.75 - 0.98;
    this.pithead(pen, row);
    pen.drawImage(this.cutaway(scale), 0, TOP, SIZE, SIZE - TOP);
    const x = SHAFT * TILE + TILE / 2 - 10;
    const y = TOP + 6 + row * TILE;
    pen.fillStyle = INK;
    pen.fillRect(x - 1, 100, 2.4, y - 100);
    pen.fillRect(x - 20, y, 40, 3);
    pen.fillRect(x - 20, y + 40, 40, 3);
    for (const side of [-20, 17]) pen.fillRect(x + side, y, 3, 42);
    pen.fillStyle = INKS.r;
    shape(pen, [x - 22, y, x + 22, y, x, y - 12]);
    pen.save();
    pen.translate(x, y + 21);
    pen.scale(0.82, 0.82);
    gwen(pen, { x: Math.sin(this.cage) > 0 ? 1 : -1, y: 0 }, 0.02, 0, this.rush > 0 ? 1 : 0, this.rush > 1);
    pen.restore();
    // Shake it, and something comes loose.
    if (this.fallen < 1.1) pudding(pen, x + 62, TOP - 200 + 420 * this.fallen ** 2, 17);
  }
  private pithead(pen: Pen, row: number): void {
    const x = SHAFT * TILE + TILE / 2 - 10;
    pen.strokeStyle = INK;
    pen.lineWidth = 6;
    pen.beginPath();
    for (const [foot, head] of [[-42, -14], [42, 14], [104, 16]] as const) {
      pen.moveTo(x + foot, TOP - 4);
      pen.lineTo(x + head, 92);
    }
    pen.stroke();
    pen.lineWidth = 2.6;
    pen.beginPath();
    for (let i = 0; i < 3; i += 1) {
      const wide = (at: number): number => 14 + (28 * at) / 3;
      const [up, down] = [92 + i * 39, 92 + (i + 1) * 39];
      pen.moveTo(x - wide(i), up);
      pen.lineTo(x + wide(i + 1), down);
      pen.moveTo(x + wide(i), up);
      pen.lineTo(x - wide(i + 1), down);
    }
    pen.stroke();
    pen.save();
    pen.translate(x, 76);
    pen.rotate(row * 1.7);
    pen.fillStyle = PAPER;
    blob(pen, 0, 0, 33);
    pen.lineWidth = 5;
    pen.beginPath();
    pen.arc(0, 0, 28, 0, Math.PI * 2);
    pen.stroke();
    pen.fillStyle = INK;
    for (let i = 0; i < 8; i += 1) {
      pen.rotate(Math.PI / 4);
      gouge(pen, 0, 0, 28, 0, 1.8);
    }
    pen.restore();
    pen.fillStyle = INKS.y;
    star(pen, x, 33, 15, 5, 0.45);
  }
  /** The ground’s the same every time, so it’s only cut once. */
  private cutaway(scale: number): HTMLCanvasElement {
    if (this.rock?.scale === scale) return this.rock.canvas;
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(SIZE * scale));
    canvas.height = Math.max(1, Math.round((SIZE - TOP) * scale));
    const pen = canvas.getContext('2d')!;
    pen.scale(scale, scale);
    pen.fillStyle = INK;
    pen.fillRect(0, 6, SIZE, SIZE);
    ROWS.forEach(([stratum, pieces], y) => {
      for (let x = -1; x < 11; x += 1) {
        pen.save();
        pen.translate(x * TILE - 10, 6 + y * TILE);
        pen.scale(TILE / BLOCK, TILE / BLOCK);
        if (x === SHAFT) hollow(pen, stratum, y === ROWS.length - 1 ? 14 : 10, y);
        else cut(pen, ({ c: COAL, s: STONE, f: FIND } as Record<string, Piece>)[pieces[x] ?? '.'] ?? EARTH, stratum, x + y * 3 + 2);
        pen.restore();
      }
      pen.fillStyle = PAPER;
      if (y > 0) for (let x = 0; x < 10; x += 1) if (x !== SHAFT) gouge(pen, x * TILE - 10, 6 + y * TILE, (x + 1) * TILE - 10, 6 + y * TILE, 2.4, x % 2 ? 2 : -2);
    });
    this.rock = { canvas, scale };
    return canvas;
  }
}
