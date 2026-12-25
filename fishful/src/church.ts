/** Inside St Swithin's, at the bottom of the lake. */
import { FISH, PARTS, type Part } from './fish';
import { drawFish, drawRelic, drawVicar, drawWindow, field, mix, pane, ROPE, wire, type Pen } from './glass';

export interface Singing {
  readonly choir: readonly string[];
  readonly relics: readonly string[];
  readonly time: number;
  /** Beats since they started. */
  readonly beat: number;
  /** How wide each part's mouths are, from 0 to 1. */
  readonly mouths: Readonly<Record<Part, number>>;
}
export function drawInside(pen: Pen, width: number, height: number, low: number, { choir, relics, time, beat, mouths }: Singing): void {
  /** What's left above the words. */
  const floor = height - low;
  const unit = Math.max(22, Math.min(width, floor) / 13);
  pen.save();
  pen.translate(width / 2, 0);
  pen.scale(unit, unit);
  const across = width / 2 / unit;
  field(pen, across, 0, height / unit, time * 0.5, (x, y) => mix('#3b3f86', '#17163a', Math.min(1, Math.abs(x) / across * 0.7 + (y * unit) / height * 0.4)));
  pen.restore();

  const upright = height > width;
  const size = upright ? Math.min(width * 0.3, floor * 0.15) : Math.min(width * 0.17, floor * 0.3);
  const top = size * 1.08 + (upright ? 62 : 14);
  const at = (x: number, y: number, scale: number, draw: () => void) => {
    pen.save();
    pen.translate(x, y);
    pen.scale(scale, scale);
    draw();
    pen.restore();
  };
  // Pointed arch round the window, then the light it lets in.
  const glow = pen.createRadialGradient(width / 2, top, 0, width / 2, top, size * 3.4);
  const loud = PARTS.map((part) => mouths[part]);
  glow.addColorStop(0, `rgba(255,226,150,${0.22 + Math.max(...loud) * 0.3})`);
  glow.addColorStop(1, 'rgba(255,226,150,0)');
  pen.fillStyle = glow;
  pen.fillRect(0, 0, width, height);
  at(width / 2, top, size, () => drawWindow(pen, loud, time));

  const [vicarX, vicarY, vicarSize] = upright ? [width / 2, floor - unit * 1.5, unit * 1.25] : [width / 2, floor - unit * 1.75, unit * 1.45];
  const rows = upright ? [PARTS.slice(0, 1), PARTS.slice(1, 2), PARTS.slice(2, 3), PARTS.slice(3)] : [PARTS.slice(0, 2), PARTS.slice(2)];
  const first = top + size + unit * 0.35;
  const last = upright ? vicarY - vicarSize * 1.05 : floor - unit * 0.3;
  const cellHigh = (last - first) / rows.length;
  const gap = upright ? 0 : unit * 3;
  const cellWide = (width - gap - 24) / (upright ? 4 : 8);
  rows.forEach((parts, row) => parts.forEach((part, side) => {
    const y = first + cellHigh * (row + 0.5);
    const x0 = 12 + side * (cellWide * 4 + gap);
    // The pew.
    for (let i = 0; i < 4; i++) {
      const x = x0 + i * cellWide;
      pane(pen, [[x, y + cellHigh * 0.26], [x + cellWide, y + cellHigh * 0.26], [x + cellWide, y + cellHigh * 0.44], [x, y + cellHigh * 0.44]], (i + row) % 2 ? '#7a4a2c' : '#8f5a35', 3);
    }
    FISH.filter((each) => each.part === part).forEach((fish, i) => {
      if (!choir.includes(fish.id)) return;
      const { long, tall } = fish.look;
      const scale = Math.min((cellWide * 0.8) / (long + 0.6), (cellHigh * 0.62) / (tall * 1.35), unit * 1.5);
      const facing = upright ? (i < 2 ? 1 : -1) : side ? -1 : 1;
      pen.save();
      pen.translate(x0 + (i + 0.5) * cellWide, y + Math.sin(beat * Math.PI * 0.5 + i) * cellHigh * 0.025);
      pen.scale(scale * facing, scale);
      pen.rotate(-0.12 * mouths[part]);
      drawFish(pen, fish.look, { time: time + i, mouth: mouths[part] });
      pen.restore();
    });
  }));
  at(vicarX, vicarY, vicarSize, () => drawVicar(pen, beat / 2));

  const has = (id: string, x: number, y: number, scale: number, turn = 0) => {
    if (relics.includes(id)) at(x, y, scale, () => drawRelic(pen, id, turn));
  };
  // On the walls, either side of the window: next to each other, or one above the other where it's narrow.
  const hang = (side: -1 | 1, second: boolean): [number, number] => (upright ? [width / 2 + side * (width / 2 - unit), top + unit * (second ? 1.1 : -0.7)] : [width / 2 + side * (size * 1.45 + unit * (second ? 1.7 : 0.3)), top - unit * 0.2]);
  has('board', ...hang(-1, false), unit * 1.1);
  has('cock', ...hang(-1, true), unit);
  has('pipe', ...hang(1, false), unit);
  const [bellX, bellY] = hang(1, true);
  if (relics.includes('bell')) wire(pen, [[bellX, upright ? bellY - unit * 0.9 : 0], [bellX, bellY - unit * 0.45]], ROPE, 3);
  has('bell', bellX, bellY, unit, time * 3);
  has('candles', vicarX - unit * (upright ? 1.7 : 1.12), floor - unit * 0.5, unit * 0.8);
  has('plate', vicarX + unit * (upright ? 1.7 : 1.12), floor - unit * 0.4, unit * 0.65);
}
