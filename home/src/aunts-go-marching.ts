import { AUNTS, type AuntId } from '../../aunts-go-marching/src/aunts';
import { drawAunt, drawHide, drawKiss } from '../../aunts-go-marching/src/figures';
import { SIZE, type Pen, type Scene } from './scene';

const MARCH: readonly AuntId[] = ['mabel', 'edna', 'gertrude', 'dot'];
const GAP = 118;

/** Aunts on the march across squared paper, and somebody in a box who is not here. */
export class AuntsGoMarching implements Scene {
  private time = 0;
  private gone = 0;
  private kisses = 0;
  /** Seconds that the last kiss is still in the air. */
  private smack = 0;
  private readonly kept = new Map<string, HTMLCanvasElement>();
  private size = 0;

  ground(): number {
    return 372;
  }

  advance(seconds: number, lively: boolean): void {
    this.time += seconds;
    this.gone += seconds * (lively ? 74 : 26);
    this.smack = Math.max(0, this.smack - seconds);
  }

  jolt(): void {
    this.kisses = (this.kisses + 1) % 9;
    this.smack = 0.9;
  }

  /** Colouring-in is slow, so each picture is kept. */
  private put(pen: Pen, name: string, x: number, y: number, big: number, scale: number, draw: (pen: Pen) => void): void {
    if (scale !== this.size) {
      this.kept.clear();
      this.size = scale;
    }
    let picture = this.kept.get(name);
    if (!picture) {
      picture = document.createElement('canvas');
      picture.width = Math.ceil(184 * big * scale);
      picture.height = Math.ceil(186 * big * scale);
      const inner = picture.getContext('2d')!;
      inner.scale(big * scale, big * scale);
      inner.translate(92, 152);
      draw(inner);
      this.kept.set(name, picture);
    }
    pen.drawImage(picture, x - 92 * big, y - 152 * big, 184 * big, 186 * big);
  }

  draw(pen: Pen, scale: number): void {
    pen.fillStyle = '#fdfeff';
    pen.fillRect(0, 0, SIZE, SIZE);
    pen.strokeStyle = '#bcd6f2';
    pen.lineWidth = 1.5;
    pen.beginPath();
    for (let at = 10; at < SIZE; at += 28) {
      pen.moveTo(at, 0);
      pen.lineTo(at, SIZE);
      pen.moveTo(0, at);
      pen.lineTo(SIZE, at);
    }
    pen.stroke();
    for (const [i, y, colour] of [[0, 214, '#ff9d8a'], [1, 340, '#ffc46b']] as const) {
      pen.fillStyle = colour;
      pen.fillRect(0, y - 26, SIZE, 44);
      pen.strokeStyle = '#26305e';
      pen.lineWidth = 3.5;
      pen.strokeRect(-9, y - 26, SIZE + 18, 44);
      const count = MARCH.length;
      for (let n = 0; n < count; n++) {
        const far = (this.gone * (i ? 1.15 : 1) + n * GAP + i * 60) % (count * GAP);
        const x = i ? SIZE + 26 - far : far - 26;
        const kind = MARCH[(n + i * 2) % count]!;
        const step = Math.floor(far / 13) % 2;
        this.put(pen, `${kind} ${step}`, x, y + 2 - Math.abs(Math.sin(far / 8)) * 4, 0.8, scale, (inner) => drawAunt(inner, AUNTS[kind].look, step));
      }
    }
    this.put(pen, `me ${this.kisses}`, 210, 108, 0.86, scale, (inner) => drawHide(inner, this.kisses));
    if (this.smack > 0) {
      pen.globalAlpha = Math.min(1, this.smack * 2);
      drawKiss(pen, 262, 60 - (0.9 - this.smack) * 26, 2.4, 0.3);
      pen.globalAlpha = 1;
    }
  }
}
