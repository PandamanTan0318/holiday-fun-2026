import type { Game } from './game';
import type { Point } from './geometry';
import { COLOURS, halo } from './glow';
import { BOARD } from './knots';

/** How big a clip is drawn. */
export const CLIP = 24;
const GAP = 52;

export interface Look {
  /** Seconds, for the twinkle. Stays at 0 when motion is unwelcome. */
  readonly time: number;
  /** The clip in hand or picked with the keys. */
  readonly chosen: number | null;
  /** Seconds since the last wire came free, or null while some are caught. */
  readonly since: number | null;
}

/** The floorboards and rug the knot lies on, painted once for each size. */
export function paintFloor(pen: CanvasRenderingContext2D): void {
  pen.fillStyle = '#241a2e';
  pen.fillRect(0, 0, BOARD, BOARD);
  for (let row = 0; row < 8; row++) {
    pen.fillStyle = row % 2 ? '#2a1f35' : '#271c31';
    pen.fillRect(0, row * 125, BOARD, 123);
    pen.fillStyle = '#1c1425';
    pen.fillRect(((row * 370) % 900) + 40, row * 125, 4, 123);
  }
  pen.fillStyle = '#17324a';
  pen.beginPath();
  pen.roundRect(14, 14, BOARD - 28, BOARD - 28, 40);
  pen.fill();
  pen.strokeStyle = '#2b5273';
  pen.lineWidth = 6;
  pen.setLineDash([22, 16]);
  pen.beginPath();
  pen.roundRect(34, 34, BOARD - 68, BOARD - 68, 26);
  pen.stroke();
  pen.setLineDash([]);
}

export function paintKnot(pen: CanvasRenderingContext2D, game: Game, look: Look): void {
  const { wires, nailed } = game.knot;
  const { wires: caught, knots } = game.tangles;
  const depths = look.since === null ? null : game.depths();
  pen.lineCap = 'round';

  // Caught wires lie underneath, so that the lit ones can be followed over them.
  const order = [...wires.keys()].sort((a, b) => Number(caught[b]) - Number(caught[a]));
  for (const w of order) {
    const [a, b] = wires[w]!;
    const [p, q] = [game.clips[a]!, game.clips[b]!];
    pen.strokeStyle = caught[w] ? '#a3495a' : '#4f8a63';
    pen.lineWidth = 7;
    line(pen, p, q);
  }
  // Every bulb keeps its colour, counted along the wires in turn.
  let bulb = 0;
  wires.forEach(([a, b], w) => {
    const [p, q] = [game.clips[a]!, game.clips[b]!];
    const length = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    const [dx, dy] = [(q.x - p.x) / length, (q.y - p.y) / length];
    const count = Math.max(1, Math.floor((length - CLIP * 2) / GAP));
    // After the last wire is free, a wave of light runs out from the plug.
    const wave = depths ? look.since! * 9 - depths[w]! : null;
    for (let i = 0; i < count; i++) {
      const along = (length * (i + 1)) / (count + 1);
      const side = i % 2 ? 1 : -1;
      const colour = COLOURS[bulb++ % COLOURS.length]!;
      const lit = !caught[w] && (wave === null || wave < 0 || wave > 1);
      const x = p.x + dx * along - dy * side * 12;
      const y = p.y + dy * along + dx * side * 12;
      if (lit) {
        const size = 64 + 12 * Math.sin(look.time * 3 + bulb * 1.7) + (wave !== null && wave > 1 ? 18 : 0);
        pen.drawImage(halo(colour), x - size / 2, y - size / 2, size, size);
      }
      pen.fillStyle = lit ? colour : wave !== null && !caught[w] ? '#ffffff' : '#55505f';
      pen.beginPath();
      pen.ellipse(x, y, 13, 9, Math.atan2(dy, dx) + (Math.PI / 2) * side, 0, Math.PI * 2);
      pen.fill();
      if (lit) {
        pen.fillStyle = 'rgb(255 255 255 / 75%)';
        pen.beginPath();
        pen.arc(x - 3, y - 3, 3, 0, Math.PI * 2);
        pen.fill();
      }
    }
  });

  pen.strokeStyle = 'rgb(255 139 139 / 75%)';
  pen.lineWidth = 4;
  for (const { x, y } of knots) {
    pen.beginPath();
    pen.arc(x, y, 9, 0, Math.PI * 2);
    pen.stroke();
  }

  game.clips.forEach(({ x, y }, i) => {
    const chosen = look.chosen === i;
    pen.fillStyle = 'rgb(0 0 0 / 35%)';
    disc(pen, x + (chosen ? 8 : 3), y + (chosen ? 12 : 5), CLIP);
    pen.fillStyle = nailed[i] ? '#8d96a3' : i === 0 ? '#f4efe4' : '#e0a458';
    disc(pen, x, y, CLIP);
    if (nailed[i]) {
      // A nail head, with its slot.
      pen.fillStyle = '#c9d0da';
      disc(pen, x, y, 13);
      pen.strokeStyle = '#4c5563';
      pen.lineWidth = 5;
      line(pen, { x: x - 8, y: y - 8 }, { x: x + 8, y: y + 8 });
      line(pen, { x: x - 8, y: y + 8 }, { x: x + 8, y: y - 8 });
    } else if (i === 0) {
      // The plug.
      pen.fillStyle = '#3a3440';
      disc(pen, x - 8, y, 5);
      disc(pen, x + 8, y, 5);
    } else {
      pen.fillStyle = '#8a5a2b';
      disc(pen, x, y, 9);
    }
    if (chosen) {
      pen.strokeStyle = '#fff6d8';
      pen.lineWidth = 5;
      pen.beginPath();
      pen.arc(x, y, CLIP + 11, 0, Math.PI * 2);
      pen.stroke();
    }
  });
}

function line(pen: CanvasRenderingContext2D, a: Point, b: Point): void {
  pen.beginPath();
  pen.moveTo(a.x, a.y);
  pen.lineTo(b.x, b.y);
  pen.stroke();
}

function disc(pen: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  pen.beginPath();
  pen.arc(x, y, r, 0, Math.PI * 2);
  pen.fill();
}

/** The cat's paw, reaching in from the bottom corner to where it bats a clip. */
export function paintPaw(pen: CanvasRenderingContext2D, to: Point, reach: number): void {
  const from = { x: to.x < BOARD / 2 ? -80 : BOARD + 80, y: BOARD + 120 };
  const tip = { x: from.x + (to.x - from.x) * reach, y: from.y + (to.y - from.y) * reach };
  pen.strokeStyle = '#d98a3d';
  pen.lineWidth = 86;
  pen.lineCap = 'round';
  line(pen, from, tip);
  pen.fillStyle = '#f3ddb8';
  disc(pen, tip.x, tip.y, 46);
  pen.fillStyle = '#e89aa0';
  disc(pen, tip.x, tip.y + 8, 17);
  for (const dx of [-25, 0, 25]) disc(pen, tip.x + dx, tip.y - 22 - (dx === 0 ? 8 : 0), 9);
}
