/** Fill an ellipse in one call. */
export function ellipse(
  ctx: CanvasRenderingContext2D,
  color: string,
  x: number,
  y: number,
  rx: number,
  ry: number,
  angle = 0,
): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
  ctx.fill();
}

/** Fill a closed polygon given as x, y pairs. */
export function polygon(
  ctx: CanvasRenderingContext2D,
  color: string,
  points: readonly (readonly [number, number])[],
): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fill();
}

/** A five-pointed star centred on x, y. */
export function star(
  ctx: CanvasRenderingContext2D,
  color: string,
  x: number,
  y: number,
  radius: number,
  angle = 0,
): void {
  const points: [number, number][] = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? radius : radius * 0.45;
    const a = angle - Math.PI / 2 + (i * Math.PI) / 5;
    points.push([x + Math.cos(a) * r, y + Math.sin(a) * r]);
  }
  polygon(ctx, color, points);
}

/** A repeatable pseudo-random number from 0 to 1 for scenery item `n`. */
export function hash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}
