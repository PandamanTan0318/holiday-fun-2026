import type { Plan } from './room';

type Pen = CanvasRenderingContext2D;

function sheet(width: number, height: number, sharp: number): [HTMLCanvasElement, Pen] {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * sharp));
  canvas.height = Math.max(1, Math.round(height * sharp));
  const pen = canvas.getContext('2d')!;
  pen.scale(sharp, sharp);
  return [canvas, pen];
}

/** Numbers that jump about but are the same every time. */
const speck = (n: number): number => {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
};

/** A painted board wall, a window frame, and a photograph if there's room. No light on it yet. */
export function paintWall(plan: Plan, sharp: number): HTMLCanvasElement {
  const { width, height, window: pane, shadow } = plan;
  const [canvas, pen] = sheet(width, height, sharp);
  pen.fillStyle = '#8db6ab';
  pen.fillRect(0, 0, width, height);
  const board = Math.max(26, shadow.size * 0.36);
  for (let i = -1; i * board < width; i++) {
    const x = i * board + (width / 2) % board;
    pen.fillStyle = `rgb(${speck(i + 50) < 0.5 ? '255 255 240' : '20 50 50'} / ${0.02 + speck(i + 9) * 0.05})`;
    pen.fillRect(x, 0, board, height);
    // The bead between two boards, with paint gathered in it.
    pen.fillStyle = 'rgb(16 44 46 / 0.42)';
    pen.fillRect(x - 1.2, 0, 1.6, height);
    pen.fillStyle = 'rgb(255 255 235 / 0.3)';
    pen.fillRect(x + 0.6, 0, 1.2, height);
    // Brush marks.
    for (let n = 0; n < 9; n++) {
      pen.fillStyle = `rgb(${n % 2 ? '255 255 245' : '30 66 64'} / 0.035)`;
      const top = speck(i * 13 + n) * height;
      pen.fillRect(x + speck(i * 7 + n * 3) * board, top, 1 + speck(n) * 2, 40 + speck(n + i) * height * 0.5);
    }
  }
  // A rail along the wall behind the table.
  const rail = height - Math.min(70, height * 0.13);
  pen.fillStyle = '#6f978f';
  pen.fillRect(0, rail, width, height);
  pen.fillStyle = 'rgb(255 255 235 / 0.35)';
  pen.fillRect(0, rail, width, 2);
  pen.fillStyle = 'rgb(16 44 46 / 0.4)';
  pen.fillRect(0, rail + 6, width, 2);

  // The window frame.
  const [w, h] = [pane.wide, pane.high];
  const edge = Math.max(7, w * 0.055);
  pen.save();
  pen.translate(pane.x, pane.y);
  pen.fillStyle = 'rgb(16 44 46 / 0.35)';
  pen.fillRect(-w / 2 - edge * 1.4, -h / 2 - edge * 1.2, w + edge * 3.3, h + edge * 3.2);
  pen.fillStyle = '#efe6d2';
  pen.fillRect(-w / 2 - edge * 1.5, -h / 2 - edge * 1.5, w + edge * 3, h + edge * 3);
  pen.fillStyle = 'rgb(80 60 40 / 0.35)';
  pen.fillRect(-w / 2 - 2, -h / 2 - 2, w + 4, h + 4);
  pen.fillStyle = '#efe6d2';
  pen.fillRect(-w / 2 - edge * 2.1, h / 2 + edge * 0.7, w + edge * 4.2, edge * 1.3);
  pen.restore();

  // Mummo and her sister, by a lake.
  const [size, x] = [shadow.size * 0.36, width - Math.max(24, shadow.size * 0.3)];
  if (x - size > shadow.x + shadow.size * 1.75) {
    pen.save();
    pen.translate(x - size / 2, shadow.y - shadow.size * 0.2);
    pen.rotate(0.03);
    pen.fillStyle = 'rgb(16 44 46 / 0.35)';
    pen.fillRect(-size * 0.5 + 3, -size * 0.62 + 5, size, size * 1.24);
    pen.fillStyle = '#7a4a2c';
    pen.fillRect(-size * 0.5, -size * 0.62, size, size * 1.24);
    pen.fillStyle = '#e8ddc2';
    pen.fillRect(-size * 0.42, -size * 0.54, size * 0.84, size * 1.08);
    pen.fillStyle = '#a99a7c';
    pen.fillRect(-size * 0.32, -size * 0.42, size * 0.64, size * 0.76);
    pen.fillStyle = '#c9bd9f';
    pen.fillRect(-size * 0.32, -size * 0.42, size * 0.64, size * 0.32);
    for (const [side, tall] of [[-1, 1], [1, 0.9]] as const) {
      pen.fillStyle = side < 0 ? '#4a4033' : '#5d5140';
      pen.beginPath();
      pen.moveTo(side * size * 0.11 - size * 0.12, size * 0.34);
      pen.lineTo(side * size * 0.1 - size * 0.05, size * (0.1 - tall * 0.12));
      pen.lineTo(side * size * 0.1 + size * 0.05, size * (0.1 - tall * 0.12));
      pen.lineTo(side * size * 0.11 + size * 0.12, size * 0.34);
      pen.fill();
      pen.fillStyle = '#e3d3b4';
      pen.beginPath();
      pen.arc(side * size * 0.1, size * (0.05 - tall * 0.16), size * 0.065, 0, 7);
      pen.fill();
    }
    pen.restore();
  }
  return canvas;
}

/** What shines by itself: the sky outside. Everywhere else is see-through. */
export function paintGlow(plan: Plan, sharp: number): HTMLCanvasElement {
  const { width, height, window: pane } = plan;
  const [canvas, pen] = sheet(width, height, sharp);
  const [w, h] = [pane.wide, pane.high];
  pen.translate(pane.x - w / 2, pane.y - h / 2);
  pen.beginPath();
  pen.rect(0, 0, w, h);
  pen.clip();
  const sky = pen.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#142350');
  sky.addColorStop(0.62, '#3a62a0');
  sky.addColorStop(0.8, '#7fa3cc');
  pen.fillStyle = sky;
  pen.fillRect(0, 0, w, h);
  pen.fillStyle = '#e9f1ff';
  for (let i = 0; i < 34; i++) {
    pen.globalAlpha = 0.25 + speck(i) * 0.6;
    pen.beginPath();
    pen.arc(speck(i + 40) * w, speck(i + 80) ** 1.6 * h * 0.6, 0.5 + speck(i + 7) * w * 0.0045, 0, 7);
    pen.fill();
  }
  pen.globalAlpha = 1;
  // The lake, and the wood on the other side of it.
  const shore = h * 0.79;
  pen.fillStyle = '#152848';
  for (let i = 0; i < 30; i++) {
    const [x, tall, wide] = [(i / 29) * w, h * (0.06 + speck(i + 3) * 0.09), w * 0.028];
    pen.beginPath();
    pen.moveTo(x - wide, shore + 1);
    pen.lineTo(x, shore - tall);
    pen.lineTo(x + wide, shore + 1);
    pen.fill();
  }
  pen.fillRect(0, shore - h * 0.02, w, h * 0.03);
  const ice = pen.createLinearGradient(0, shore, 0, h);
  ice.addColorStop(0, '#8fb0d6');
  ice.addColorStop(1, '#c3d6ee');
  pen.fillStyle = ice;
  pen.fillRect(0, shore, w, h);
  // The sauna, with its lamp on.
  const [sx, s] = [w * 0.8, w * 0.1];
  pen.fillStyle = '#20222e';
  pen.fillRect(sx - s * 0.7, shore - s * 0.55, s * 1.4, s * 0.8);
  pen.fillStyle = '#ffc25e';
  pen.fillRect(sx - s * 0.2, shore - s * 0.3, s * 0.36, s * 0.32);
  pen.fillStyle = '#dbe8f8';
  pen.beginPath();
  pen.moveTo(sx - s, shore - s * 0.5);
  pen.lineTo(sx, shore - s * 1.15);
  pen.lineTo(sx + s, shore - s * 0.5);
  pen.fill();
  // Snow on the sill, then the bars.
  pen.fillStyle = '#f0f6ff';
  pen.beginPath();
  pen.moveTo(0, h);
  pen.lineTo(0, h * 0.93);
  pen.quadraticCurveTo(w * 0.3, h * 0.88, w * 0.55, h * 0.95);
  pen.quadraticCurveTo(w * 0.8, h * 0.99, w, h * 0.92);
  pen.lineTo(w, h);
  pen.fill();
  pen.globalCompositeOperation = 'destination-out';
  const bar = Math.max(4, w * 0.035);
  pen.fillRect(w / 2 - bar / 2, 0, bar, h);
  pen.fillRect(0, h * 0.42 - bar / 2, w, bar);
  return canvas;
}

export interface Front {
  /** How far through the pour, from 0 to 1. */
  readonly pour: number;
  /** Horseshoes left in the box. */
  readonly left: number;
  readonly warmth: number;
  readonly flicker: number;
  readonly seconds: number;
  readonly calm: boolean;
}

const ease = (t: number): number => {
  const at = Math.max(0, Math.min(1, t));
  return at * at * (3 - 2 * at);
};

function horseshoe(pen: Pen, x: number, y: number, size: number, turn: number): void {
  pen.save();
  pen.translate(x, y);
  pen.rotate(turn);
  pen.lineCap = 'butt';
  for (const [colour, wide] of [['#49515b', 0.42], ['#aab3bc', 0.32]] as const) {
    pen.strokeStyle = colour;
    pen.lineWidth = size * wide;
    pen.beginPath();
    pen.arc(0, 0, size * 0.6, Math.PI * 0.78, Math.PI * 2.22);
    pen.stroke();
  }
  pen.restore();
}

/** Everything on the table, in front of the tin. */
export function paintFront(pen: Pen, plan: Plan, { pour, left, warmth, flicker, seconds, calm }: Front): void {
  const { width, height, bucket, candle } = plan;
  pen.clearRect(0, 0, width, height);
  pen.lineJoin = 'round';

  // The molten tin, falling behind the front of the bucket.
  const b = bucket.size;
  const rim = height - b * 0.94;
  const wide = b * 0.92;
  const spoon = { x: bucket.x + b * 1.05, y: rim - b * 0.9 };
  const inn = ease(pour / 0.18);
  const tip = ease((pour - 0.18) / 0.16);
  const away = ease((pour - 0.62) / 0.2);
  const pouring = pour > 0.28 && pour < 0.6;

  // The inside of the bucket, and the water.
  pen.fillStyle = '#5c6f7c';
  pen.beginPath();
  pen.ellipse(bucket.x, rim, wide * 0.8, b * 0.13, 0, 0, 7);
  pen.fill();
  pen.fillStyle = '#16303f';
  pen.beginPath();
  pen.ellipse(bucket.x, rim + b * 0.035, wide * 0.7, b * 0.085, 0, 0, 7);
  pen.fill();
  if (pouring) {
    pen.fillStyle = '#ffdf9a';
    pen.shadowColor = '#ff8a1f';
    pen.shadowBlur = b * 0.18;
    const [from, to] = [spoon.x - b * 0.68, bucket.x + b * 0.12];
    const thick = b * 0.045 * Math.sin(Math.PI * Math.min(1, (pour - 0.28) / 0.32)) + b * 0.012;
    pen.beginPath();
    pen.moveTo(from - thick, spoon.y + b * 0.17);
    pen.quadraticCurveTo(to - thick * 1.4, spoon.y + b * 0.3, to - thick * 0.6, rim + b * 0.05);
    pen.lineTo(to + thick * 0.6, rim + b * 0.05);
    pen.quadraticCurveTo(to + thick * 1.4, spoon.y + b * 0.25, from + thick * 1.6, spoon.y + b * 0.1);
    pen.fill();
    pen.shadowBlur = 0;
  }

  // White enamel with a blue rim.
  const body = pen.createLinearGradient(bucket.x - wide * 0.8, 0, bucket.x + wide * 0.8, 0);
  for (const [at, colour] of [[0, '#7f8fa3'], [0.28, '#d5d6d2'], [0.72, '#ffecd0'], [1, '#c08a58']] as const) body.addColorStop(at, colour);
  pen.fillStyle = body;
  pen.beginPath();
  pen.moveTo(bucket.x - wide * 0.8, rim);
  pen.ellipse(bucket.x, rim, wide * 0.8, b * 0.13, 0, Math.PI, 0, true);
  pen.lineTo(bucket.x + wide * 0.6, height);
  pen.lineTo(bucket.x - wide * 0.6, height);
  pen.fill();
  pen.strokeStyle = '#27518c';
  pen.lineWidth = b * 0.055;
  pen.beginPath();
  pen.ellipse(bucket.x, rim, wide * 0.8, b * 0.13, 0, 0, Math.PI);
  pen.stroke();
  // A chip in the enamel.
  pen.fillStyle = '#2b3038';
  pen.beginPath();
  pen.ellipse(bucket.x + wide * 0.36, rim + b * 0.55, b * 0.045, b * 0.03, 0.5, 0, 7);
  pen.fill();

  // The ladle.
  if (pour > 0 && pour < 0.84) {
    pen.save();
    pen.globalAlpha = calm ? 1 : Math.min(1, inn * 2) * (1 - away);
    pen.translate(spoon.x + (1 - inn + away) * b * 1.5, spoon.y - (1 - inn + away) * b * 0.7);
    pen.rotate(-0.72 * tip * (1 - away));
    pen.strokeStyle = '#2e2a2b';
    pen.lineCap = 'round';
    pen.lineWidth = b * 0.09;
    pen.beginPath();
    pen.moveTo(-b * 0.2, 0);
    pen.lineTo(b * 1.5, -b * 0.34);
    pen.stroke();
    pen.strokeStyle = '#8a5230';
    pen.lineWidth = b * 0.13;
    pen.beginPath();
    pen.moveTo(b * 0.8, -b * 0.2);
    pen.lineTo(b * 1.5, -b * 0.34);
    pen.stroke();
    pen.fillStyle = '#2e2a2b';
    pen.beginPath();
    pen.arc(-b * 0.42, -b * 0.02, b * 0.3, 0, Math.PI);
    pen.fill();
    pen.fillStyle = '#ffd58a';
    pen.shadowColor = '#ff8a1f';
    pen.shadowBlur = b * 0.2;
    pen.beginPath();
    pen.ellipse(-b * 0.42, -b * 0.02, b * 0.27, b * 0.055 * (1 - ease((pour - 0.3) / 0.3)), 0, 0, 7);
    pen.fill();
    pen.restore();
  }

  // Steam.
  if (pour > 0.32 && pour < 1) {
    for (let i = 0; i < (calm ? 5 : 16); i++) {
      const age = calm ? 0.4 : (pour - 0.32 - speck(i) * 0.3) / 0.38;
      if (age <= 0 || age >= 1) continue;
      const size = b * (0.12 + age * 0.42);
      const [x, y] = [bucket.x + (speck(i + 5) - 0.5) * wide * (0.9 + age), rim - age * b * (1 + speck(i + 11) * 1.1)];
      const puff = pen.createRadialGradient(x, y, 0, x, y, size);
      puff.addColorStop(0, `rgb(255 240 220 / ${0.34 * Math.sin(age * Math.PI)})`);
      puff.addColorStop(1, 'rgb(255 240 220 / 0)');
      pen.fillStyle = puff;
      pen.fillRect(x - size, y - size, size * 2, size * 2);
    }
  }

  // The box of tin horseshoes, if there's a place for it.
  const box = { x: width - b * 0.95, size: b * 0.95 };
  if (box.x - box.size > candle.x + b) {
    for (let i = 0; i < Math.min(left, 7); i++) horseshoe(pen, box.x + (i - 3) * b * 0.215, height - b * (0.42 + speck(i + 2) * 0.12), b * 0.2, (speck(i) - 0.5) * 1.6);
    pen.fillStyle = '#a8322c';
    pen.fillRect(box.x - box.size * 0.8, height - b * 0.42, box.size * 1.6, b * 0.42);
    pen.fillStyle = '#c9473b';
    pen.fillRect(box.x - box.size * 0.8, height - b * 0.42, box.size * 1.6, b * 0.06);
    pen.fillStyle = '#f3dfb6';
    pen.font = `${b * 0.2}px "Young Serif", serif`;
    pen.textAlign = 'center';
    pen.fillText('TINAA', box.x, height - b * 0.12);
  }

  // The candle. The flame stands up straight when you're close.
  const c = candle.size;
  const foot = height;
  pen.fillStyle = '#b8863b';
  pen.beginPath();
  pen.ellipse(candle.x, foot, c * 0.42, c * 0.1, 0, Math.PI, 0);
  pen.fill();
  pen.fillStyle = '#8c6127';
  pen.fillRect(candle.x - c * 0.14, foot - c * 0.24, c * 0.28, c * 0.2);
  const wax = pen.createLinearGradient(0, foot - c, 0, foot - c * 0.2);
  wax.addColorStop(0, '#ffd9a0');
  wax.addColorStop(0.35, '#f6ead2');
  wax.addColorStop(1, '#cbbd9f');
  pen.fillStyle = wax;
  pen.beginPath();
  pen.roundRect(candle.x - c * 0.095, foot - c, c * 0.19, c * 0.8, [c * 0.05, c * 0.05, 0, 0]);
  pen.fill();
  const [tall, lean] = [c * (0.36 + warmth * 0.24 + flicker * 0.04 * (1 - warmth)), flicker * c * 0.09 * (1 - warmth * 0.85)];
  const top = foot - c * 1.04;
  const halo = pen.createRadialGradient(candle.x, top - tall * 0.4, 0, candle.x, top - tall * 0.4, c * 1.5);
  halo.addColorStop(0, `rgb(255 190 90 / ${0.42 + warmth * 0.16})`);
  halo.addColorStop(1, 'rgb(255 150 50 / 0)');
  pen.fillStyle = halo;
  pen.fillRect(candle.x - c * 1.5, top - tall * 0.4 - c * 1.5, c * 3, c * 3);
  pen.strokeStyle = '#3a2a1c';
  pen.lineWidth = c * 0.025;
  pen.beginPath();
  pen.moveTo(candle.x, foot - c);
  pen.lineTo(candle.x + lean * 0.1, top - c * 0.03);
  pen.stroke();
  for (const [colour, fat, high] of [['#ff9a2e', 0.1, 1], ['#ffd670', 0.072, 0.78], ['#fffbe6', 0.042, 0.5]] as const) {
    pen.fillStyle = colour;
    pen.beginPath();
    pen.moveTo(candle.x, top + c * 0.03);
    pen.bezierCurveTo(candle.x - c * fat * 1.5, top - tall * 0.2 * high, candle.x - c * fat * 0.5 + lean * 0.5, top - tall * 0.6 * high, candle.x + lean, top - tall * high);
    pen.bezierCurveTo(candle.x + c * fat * 0.5 + lean * 0.5, top - tall * 0.6 * high, candle.x + c * fat * 1.5, top - tall * 0.2 * high, candle.x, top + c * 0.03);
    pen.fill();
  }
  // Now and then, a spark.
  if (!calm) {
    const age = (seconds % 6.5) / 1.1;
    if (age < 1) {
      pen.fillStyle = `rgb(255 200 110 / ${1 - age})`;
      pen.beginPath();
      pen.arc(candle.x + Math.sin(age * 9) * c * 0.06, top - tall - age * c * 0.7, c * 0.012, 0, 7);
      pen.fill();
    }
  }
}
