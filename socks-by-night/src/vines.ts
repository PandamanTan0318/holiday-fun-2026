import { GOLD, INK, outline, TAU, ULTRAMARINE, VERDIGRIS, VERMILION, type Pen } from './beasts';
import { dice } from './flock';

/** Fill the margins with ivy, as wide as they are. `middle` is how much of the page is spoken for. */
export function paintVines(canvas: HTMLCanvasElement, middle: number): void {
  const dots = Math.min(2, devicePixelRatio || 1);
  const { innerWidth: wide, innerHeight: high } = window;
  canvas.width = Math.round(wide * dots);
  canvas.height = Math.round(high * dots);
  const pen = canvas.getContext('2d')!;
  pen.scale(dots, dots);
  const margin = (wide - middle) / 2;
  if (margin < 44) return;
  for (const side of [-1, 1]) {
    pen.save();
    if (side > 0) {
      pen.translate(wide, 0);
      pen.scale(-1, 1);
    }
    climb(pen, Math.min(margin, 230), high, dice(side + 9));
    pen.restore();
  }
}

function climb(pen: Pen, margin: number, high: number, chance: () => number): void {
  const stem = margin * 0.42;
  const sway = margin * 0.13;
  const at = (y: number): number => stem + Math.sin(y / 74) * sway;
  const bits: (() => void)[] = [];
  const twig = (path: () => void, width: number): void => {
    pen.lineCap = 'round';
    for (const [w, colour] of [[width + 2.4, INK], [width, VERDIGRIS]] as const) {
      pen.beginPath();
      path();
      pen.lineWidth = w;
      pen.strokeStyle = colour;
      pen.stroke();
    }
  };
  for (let y = 130, i = 0; y < high - 20; y += 62, i++) {
    const way = i % 2 ? 1 : -1;
    const x = at(y);
    const reach = (way > 0 ? margin - x - 12 : x - 10) * (0.72 + chance() * 0.24);
    const r = Math.min(30, reach * 0.4);
    const cx = x + way * (reach - r);
    const cy = y - 20;
    twig(() => {
      pen.moveTo(x, y + 12);
      pen.quadraticCurveTo(x + way * reach * 0.4, y + 14, cx + way * r * 0.72, cy + r * 0.72);
      for (let k = 0; k <= 16; k++) {
        const turn = 0.78 - k * 0.42;
        const small = r * (1 - k * 0.05);
        pen.lineTo(cx + way * Math.cos(turn) * small, cy + Math.sin(turn) * small);
      }
    }, 2.6);
    const fill = [VERMILION, ULTRAMARINE, GOLD, VERDIGRIS][i % 4]!;
    bits.push(() => (i % 3 === 2 ? daisy(pen, cx, cy, r * 0.5, fill === GOLD ? VERMILION : fill) : ivy(pen, cx, cy, r * 0.62, chance() * TAU, fill)));
    bits.push(() => ivy(pen, x + way * reach * 0.36, y + 24, 9, 2.4 * way, i % 2 ? GOLD : VERMILION));
    for (let k = 0; k < 3; k++) {
      const turn = chance() * TAU;
      const far = r * 1.35;
      const px = cx + Math.cos(turn) * far;
      const py = cy + Math.sin(turn) * far;
      // Gold, stuck on with gum and rubbed with a dog's tooth. Really.
      if (px > 6 && px < margin - 6)
        bits.push(() => {
          pen.beginPath();
          pen.arc(px, py, 3.4, 0, TAU);
          outline(pen, GOLD, 1.2);
        });
    }
  }
  twig(() => {
    for (let y = 116; y <= high; y += 6) pen.lineTo(at(y), y);
  }, 4.4);
  for (const bit of bits) bit();
}

function ivy(pen: Pen, x: number, y: number, r: number, turn: number, fill: string): void {
  pen.save();
  pen.translate(x, y);
  pen.rotate(turn);
  pen.beginPath();
  for (let i = 0; i < 5; i++) {
    const angle = -Math.PI / 2 + ((i - 2) * TAU) / 6;
    const long = i % 2 ? r * 0.95 : r * 1.15;
    if (i === 0) pen.moveTo(0, r * 0.6);
    pen.quadraticCurveTo(Math.cos(angle - 0.4) * r * 0.5, Math.sin(angle - 0.4) * r * 0.5, Math.cos(angle) * long, Math.sin(angle) * long);
    pen.quadraticCurveTo(Math.cos(angle + 0.3) * r * 0.7, Math.sin(angle + 0.3) * r * 0.7, Math.cos(angle + 0.52) * r * 0.42, Math.sin(angle + 0.52) * r * 0.42);
  }
  pen.lineTo(0, r * 0.6);
  pen.closePath();
  outline(pen, fill, 1.4);
  pen.restore();
}

function daisy(pen: Pen, x: number, y: number, r: number, fill: string): void {
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * TAU;
    pen.beginPath();
    pen.arc(x + Math.cos(angle) * r * 0.75, y + Math.sin(angle) * r * 0.75, r * 0.48, 0, TAU);
    outline(pen, fill, 1.3);
  }
  pen.beginPath();
  pen.arc(x, y, r * 0.5, 0, TAU);
  outline(pen, GOLD, 1.3);
}
