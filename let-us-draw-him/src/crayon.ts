import { random } from './chance';
import { CRAYONS, RUBBER, WIDTHS, type Drawing, type Stroke } from './strokes';

export type Pen = CanvasRenderingContext2D;
const TILE = 192;

export function canvas(width: number, height: number): [HTMLCanvasElement, Pen] {
  const made = document.createElement('canvas');
  made.width = Math.max(1, Math.round(width));
  made.height = Math.max(1, Math.round(height));
  return [made, made.getContext('2d')!];
}

/** Which bits of the paper stand up far enough to catch the wax, 0 to 1 and the same on every edge. */
let tooth: Float32Array | null = null;
function paper(): Float32Array {
  if (tooth) return tooth;
  const chance = random(19);
  const rough = Float32Array.from({ length: TILE * TILE }, () => chance());
  const at = (from: Float32Array, x: number, y: number): number => from[((y + TILE) % TILE) * TILE + ((x + TILE) % TILE)]!;
  tooth = new Float32Array(TILE * TILE);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      let near = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) near += at(rough, x + dx, y + dy) * (dx || dy ? 1 : 2);
      tooth[y * TILE + x] = near / 10;
    }
  }
  return tooth;
}

const waxes = new Map<string, HTMLCanvasElement>();
/** A tile of one crayon, rubbed on lightly or pressed hard. */
function wax(hex: string, much: number): HTMLCanvasElement {
  const key = hex + much;
  const had = waxes.get(key);
  if (had) return had;
  const [tile, pen] = canvas(TILE, TILE);
  const image = pen.createImageData(TILE, TILE);
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  paper().forEach((high, i) => {
    const catches = Math.max(0, Math.min(1, (high - (0.72 - much * 0.52)) * 9));
    const shade = (high - 0.5) * 46;
    image.data[i * 4] = r! + shade;
    image.data[i * 4 + 1] = g! + shade;
    image.data[i * 4 + 2] = b! + shade;
    image.data[i * 4 + 3] = catches * 255;
  });
  pen.putImageData(image, 0, 0);
  waxes.set(key, tile);
  return tile;
}

function trace(pen: Pen, { points }: Stroke, wobble: number, chance: () => number): void {
  const off = (): number => (wobble ? (chance() - 0.5) * wobble : 0);
  pen.beginPath();
  const [x, y] = [points[0]! + off(), points[1]! + off()];
  pen.moveTo(x, y);
  if (points.length < 4) pen.lineTo(x + 0.1, y);
  for (let i = 2; i < points.length; i += 2) pen.lineTo(points[i]! + off(), points[i + 1]! + off());
}

/** One stroke of wax, in sheet units. `take` is which drawing of the same drawing this is: they’re never quite the same twice. */
export function drawStroke(pen: Pen, stroke: Stroke, index: number, take = 0): void {
  const wide = WIDTHS[stroke.width]!;
  const chance = random(index * 31 + take * 977 + 5);
  pen.save();
  pen.lineCap = pen.lineJoin = 'round';
  if (stroke.colour === RUBBER) {
    pen.globalCompositeOperation = 'destination-out';
    pen.lineWidth = wide;
    trace(pen, stroke, 0, chance);
    pen.stroke();
    pen.restore();
    return;
  }
  const { hex } = CRAYONS[stroke.colour]!;
  // The side of a crayon only catches the top of the paper. The point goes right in.
  const [out, middle] = stroke.width === 2 ? [0.52, 0.64] : stroke.width === 1 ? [0.6, 0.84] : [0.68, 0.96];
  for (const [much, width] of [[out, 1], [middle, 0.72]] as const) {
    const pattern = pen.createPattern(wax(hex, much), 'repeat')!;
    pattern.setTransform(new DOMMatrix().translate(((index * 47 + take * 83) % TILE) + chance() * 9, (index * 29 + take * 61) % TILE).scale(1.7));
    pen.strokeStyle = pattern;
    pen.lineWidth = wide * width;
    trace(pen, stroke, take ? 7 : 0, random(index + take * 131));
    pen.stroke();
  }
  pen.restore();
}
export function drawAll(pen: Pen, drawing: Drawing, take = 0): void {
  drawing.forEach((stroke, i) => drawStroke(pen, stroke, i, take));
}
