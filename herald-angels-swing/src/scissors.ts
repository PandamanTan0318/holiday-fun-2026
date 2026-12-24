/** Coloured paper and a pair of scissors. */
export type Pen = CanvasRenderingContext2D;
export type Point = readonly [x: number, y: number];

export const PAPER = {
  black: '#17141f',
  cream: '#fdf5e3',
  blue: '#1d3fc4',
  night: '#141a52',
  sky: '#4aa8e8',
  sea: '#0f8f9c',
  green: '#138a4e',
  lime: '#9fcf3c',
  yellow: '#ffd21f',
  orange: '#f4632a',
  red: '#d9262e',
  pink: '#f77fb0',
  magenta: '#cf2378',
  violet: '#6a35b5',
  lilac: '#c3a3ec',
  brown: '#6b3a22',
} as const;

/** Joins the dots, rounding every corner as scissors do. */
export function trace(pen: Pen, points: readonly Point[]): void {
  const n = points.length;
  pen.beginPath();
  pen.moveTo(...points[0]!);
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [points[(i + n - 1) % n]!, points[i]!, points[(i + 1) % n]!, points[(i + 2) % n]!];
    pen.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
  }
  pen.closePath();
}
/** The shadow that a piece of paper leaves on the one below, then the paper. The path is already there. */
export function stick(pen: Pen, colour: string, lift = 4): void {
  if (lift) {
    pen.save();
    pen.translate(lift * 0.6, lift);
    pen.fillStyle = '#0b082333';
    pen.fill();
    pen.restore();
  }
  pen.fillStyle = colour;
  pen.fill();
}
export function cut(pen: Pen, colour: string, points: readonly Point[], lift = 4): void {
  trace(pen, points);
  stick(pen, colour, lift);
}
/** Straight cuts. */
export function snip(pen: Pen, colour: string, points: readonly Point[], lift = 4): void {
  pen.beginPath();
  points.forEach((point, i) => (i ? pen.lineTo(...point) : pen.moveTo(...point)));
  pen.closePath();
  stick(pen, colour, lift);
}
export function disc(pen: Pen, colour: string, x: number, y: number, rx: number, ry = rx, lift = 4): void {
  pen.beginPath();
  pen.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  stick(pen, colour, lift);
}
export function line(pen: Pen, colour: string, width: number, points: readonly Point[]): void {
  pen.beginPath();
  points.forEach((point, i) => (i ? pen.lineTo(...point) : pen.moveTo(...point)));
  pen.strokeStyle = colour;
  pen.lineWidth = width;
  pen.lineCap = 'round';
  pen.lineJoin = 'round';
  pen.stroke();
}
/** Seaweed, or a palm leaf, or a wing: a stem with round fingers down both sides. */
export function frond(pen: Pen, colour: string, x: number, y: number, angle: number, long: number, fingers: number, wide = long * 0.32, lift = 4): void {
  const side: Point[] = [];
  for (let i = 0; i < fingers; i++) {
    const along = (i + 0.3) / fingers;
    const reach = wide * Math.sin(Math.PI * (0.18 + along * 0.72));
    const step = long / fingers;
    side.push([along * long, wide * 0.16], [along * long + step * 0.35, reach], [along * long + step * 0.75, reach * 0.94]);
  }
  pen.save();
  pen.translate(x, y);
  pen.rotate(angle);
  cut(pen, colour, [[0, wide * 0.1], ...side, [long * 1.06, 0], ...side.map(([a, b]) => [a, -b] as const).reverse(), [0, -wide * 0.1]], lift);
  pen.restore();
}
export function star(pen: Pen, colour: string, x: number, y: number, size: number, turn = 0, points = 5, lift = 3, waist = 0.45): void {
  const corners = Array.from({ length: points * 2 }, (_, i): Point => {
    const angle = turn - Math.PI / 2 + (i * Math.PI) / points;
    const reach = i % 2 ? size * waist : size;
    return [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach];
  });
  snip(pen, colour, corners, lift);
}
export function cloud(pen: Pen, colour: string, x: number, y: number, wide: number, tall = wide * 0.3): void {
  const [w, h] = [wide / 2, tall / 2];
  cut(pen, colour, [[x - w, y + h * 0.3], [x - w * 0.72, y - h * 0.6], [x - w * 0.42, y - h * 0.45], [x - w * 0.1, y - h * 1.1], [x + w * 0.28, y - h * 0.6], [x + w * 0.66, y - h * 0.8], [x + w, y + h * 0.2], [x + w * 0.62, y + h], [x + w * 0.2, y + h * 0.75], [x - w * 0.3, y + h * 1.05], [x - w * 0.75, y + h * 0.9]]);
}
export function letters(pen: Pen, text: string, x: number, y: number, size: number, colour: string, turn = 0, lift = 4): void {
  pen.save();
  pen.translate(x, y);
  pen.rotate(turn);
  pen.font = `400 ${size}px Slackey, 'Arial Black', sans-serif`;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  if (lift) {
    pen.fillStyle = '#0b082355';
    pen.fillText(text, lift * 0.6, lift);
  }
  pen.fillStyle = colour;
  pen.fillText(text, 0, 0);
  pen.restore();
}

/** 1 when something happens, dying away to 0 over `long`. */
export const fading = (since: number, long: number): number => (since < 0 || since > long ? 0 : 1 - since / long);
export const clamp = (value: number, low = 0, high = 1): number => Math.min(high, Math.max(low, value));
export const mix = (a: number, b: number, much: number): number => a + (b - a) * much;
/** Slow at both ends. */
export const ease = (much: number): number => much * much * (3 - 2 * much);
