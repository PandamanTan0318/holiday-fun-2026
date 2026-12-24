export type Pen = CanvasRenderingContext2D;
type Dots = readonly (readonly [number, number])[];

export const INK = '#26305e';

export interface Fill {
  /** Which way the colouring-in goes, in turns. */
  readonly lean?: number;
  /** Width of the outline, or 0 for none. */
  readonly line?: number;
  readonly ink?: string;
  /** Corners stay corners. */
  readonly sharp?: boolean;
}

/** Felt-tips, held by somebody of about eight. The same seed always draws the same picture. */
export class Crayon {
  private dice: number;

  constructor(readonly pen: Pen, seed = 1) {
    this.dice = (seed * 9301 + 49297) >>> 0;
    pen.lineCap = 'round';
    pen.lineJoin = 'round';
  }

  private roll(): number {
    this.dice = (Math.imul(this.dice, 1664525) + 1013904223) >>> 0;
    return this.dice / 2 ** 32;
  }
  private shake(dots: Dots, much: number): [number, number][] {
    return dots.map(([x, y]) => [x + (this.roll() - 0.5) * much, y + (this.roll() - 0.5) * much]);
  }

  private trace(dots: Dots, sharp: boolean, closed: boolean): void {
    const { pen } = this;
    pen.beginPath();
    if (sharp || dots.length < 3) {
      dots.forEach(([x, y], i) => (i ? pen.lineTo(x, y) : pen.moveTo(x, y)));
      if (closed) pen.closePath();
      return;
    }
    const count = dots.length;
    const middle = (i: number): [number, number] => {
      const [ax, ay] = dots[i % count]!;
      const [bx, by] = dots[(i + 1) % count]!;
      return [(ax + bx) / 2, (ay + by) / 2];
    };
    if (closed) {
      pen.moveTo(...middle(count - 1));
      for (let i = 0; i < count; i++) pen.quadraticCurveTo(...dots[i]!, ...middle(i));
      pen.closePath();
    } else {
      pen.moveTo(...dots[0]!);
      for (let i = 1; i < count - 1; i++) pen.quadraticCurveTo(...dots[i]!, ...(i === count - 2 ? dots[count - 1]! : middle(i)));
    }
  }

  /** Something coloured in, not quite up to the edges. */
  shape(dots: Dots, colour: string, { lean = 0.12, line = 3.2, ink = INK, sharp = false }: Fill = {}): this {
    const { pen } = this;
    const edge = this.shake(dots, 2.2);
    pen.save();
    this.trace(edge, sharp, true);
    // White behind, so that the squares of the paper do not show through.
    pen.fillStyle = '#ffffff';
    pen.fill();
    pen.clip();
    const xs = dots.map(([x]) => x);
    const ys = dots.map(([, y]) => y);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
    const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const far = Math.hypot(Math.max(...xs) - cx, Math.max(...ys) - cy) + 4;
    pen.fillStyle = colour;
    pen.globalAlpha = 0.62;
    pen.fillRect(cx - far, cy - far, far * 2, far * 2);
    pen.translate(cx, cy);
    pen.rotate(lean * Math.PI * 2);
    pen.strokeStyle = colour;
    pen.globalAlpha = 0.75;
    pen.lineWidth = 6.2;
    for (let y = -far; y < far; y += 6.4) {
      pen.beginPath();
      pen.moveTo(-far, y + (this.roll() - 0.5) * 3);
      pen.lineTo(far, y + (this.roll() - 0.5) * 3);
      pen.stroke();
    }
    pen.restore();
    if (line) {
      this.trace(edge, sharp, true);
      pen.strokeStyle = ink;
      pen.lineWidth = line;
      pen.stroke();
    }
    return this;
  }

  oval(x: number, y: number, rx: number, ry: number, colour: string, fill: Fill = {}): this {
    const count = rx + ry < 14 ? 7 : 11;
    // A curve through midpoints comes out smaller than its corners.
    const grow = 1 / Math.cos(Math.PI / count);
    return this.shape(Array.from({ length: count }, (_, i) => [x + Math.cos((i / count) * Math.PI * 2) * rx * grow, y + Math.sin((i / count) * Math.PI * 2) * ry * grow] as const), colour, fill);
  }
  box(x: number, y: number, w: number, h: number, colour: string, fill: Fill = {}): this {
    return this.shape([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], colour, { sharp: true, ...fill });
  }
  line(dots: Dots, colour = INK, width = 3.2, sharp = false): this {
    this.trace(this.shake(dots, 1.6), sharp, false);
    this.pen.strokeStyle = colour;
    this.pen.lineWidth = width;
    this.pen.stroke();
    return this;
  }
  dot(x: number, y: number, r: number, colour = INK): this {
    this.pen.fillStyle = colour;
    this.pen.beginPath();
    this.pen.arc(x, y, r, 0, Math.PI * 2);
    this.pen.fill();
    return this;
  }
  words(text: string, x: number, y: number, size: number, colour = INK, turn = 0): this {
    const { pen } = this;
    pen.save();
    pen.translate(x, y);
    pen.rotate(turn);
    pen.fillStyle = colour;
    pen.font = `${size}px "Gochi Hand", "Comic Sans MS", cursive`;
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.fillText(text, 0, 0);
    pen.restore();
    return this;
  }
}
