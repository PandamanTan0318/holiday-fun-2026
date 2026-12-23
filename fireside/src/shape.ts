export type Pen = CanvasRenderingContext2D;

/** A full turn. */
export const TAU = Math.PI * 2;

export const clamp = (value: number, low = 0, high = 1): number => Math.min(high, Math.max(low, value));

/** The same number between 0 and 1 for the same `n`. */
export function noise(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export function oval(pen: Pen, colour: string | CanvasGradient, x: number, y: number, rx: number, ry = rx, turn = 0): void {
  pen.fillStyle = colour;
  pen.beginPath();
  pen.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), turn, 0, TAU);
  pen.fill();
}

const glows = new Map<string, HTMLCanvasElement>();

/** A soft light. `colour` is a hex colour, of which the page has only a few. */
export function glow(pen: Pen, colour: string, x: number, y: number, r: number): void {
  let soft = glows.get(colour);
  if (!soft) {
    soft = document.createElement('canvas');
    soft.width = soft.height = 64;
    const brush = soft.getContext('2d');
    if (brush) {
      const round = brush.createRadialGradient(32, 32, 0, 32, 32, 32);
      for (const [stop, alpha] of [[0, 'e6'], [0.25, '80'], [0.55, '26'], [1, '00']] as const) round.addColorStop(stop, colour + alpha);
      brush.fillStyle = round;
      brush.fillRect(0, 0, 64, 64);
    }
    glows.set(colour, soft);
  }
  pen.drawImage(soft, x - r, y - r, r * 2, r * 2);
}

export function line(pen: Pen, colour: string, width: number, path: string): void {
  pen.strokeStyle = colour;
  pen.lineWidth = width;
  pen.lineCap = 'round';
  pen.lineJoin = 'round';
  pen.stroke(shape(path));
}

const shapes = new Map<string, Path2D>();

/** An SVG path, kept so that it is not read again every frame. */
export function shape(path: string): Path2D {
  let found = shapes.get(path);
  if (!found) {
    // Moving shapes are new each frame, and this page may be left open for days.
    if (shapes.size > 800) shapes.clear();
    shapes.set(path, (found = new Path2D(path)));
  }
  return found;
}

export function fill(pen: Pen, colour: string | CanvasGradient, path: string): void {
  pen.fillStyle = colour;
  pen.fill(shape(path));
}

/** Fire behind a furry back: a warm edge that fades out from `top` to `bottom`. */
export function rim(pen: Pen, path: Path2D, top: number, bottom: number, strength: number): void {
  const warm = pen.createLinearGradient(0, top, 0, bottom);
  warm.addColorStop(0, `rgb(255 205 130 / ${strength})`);
  warm.addColorStop(1, 'rgb(255 150 80 / 0)');
  pen.save();
  pen.clip(path);
  pen.strokeStyle = warm;
  pen.lineWidth = 9;
  pen.stroke(path);
  pen.restore();
}

/** Run `draw` with the pen moved, turned and scaled. */
export function at(pen: Pen, x: number, y: number, draw: () => void, turn = 0, sx = 1, sy = sx): void {
  pen.save();
  pen.translate(x, y);
  if (turn) pen.rotate(turn);
  if (sx !== 1 || sy !== 1) pen.scale(sx, sy);
  draw();
  pen.restore();
}
