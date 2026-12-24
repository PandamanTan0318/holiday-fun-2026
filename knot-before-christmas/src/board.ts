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
  // The rug: a knitted border round a quiet middle, so that the wires stay easy to follow.
  pen.fillStyle = '#0e2234';
  pen.fillRect(8, 20, BOARD - 16, BOARD - 32);
  pen.fillStyle = '#b9a98c';
  for (let y = 28; y < BOARD - 24; y += 15) {
    pen.fillRect(2, y, 14, 5);
    pen.fillRect(BOARD - 16, y, 14, 5);
  }
  pen.fillStyle = '#7d2c3b';
  pen.fillRect(14, 14, BOARD - 28, BOARD - 28);
  pen.fillStyle = '#17324a';
  pen.fillRect(62, 62, BOARD - 124, BOARD - 124);
  for (let side = 0; side < 4; side++) {
    pen.save();
    pen.translate(BOARD / 2, BOARD / 2);
    pen.rotate((side * Math.PI) / 2);
    pen.translate(-BOARD / 2, -BOARD / 2);
    for (let i = 0; i < 22; i++) {
      const x = 50 + i * 42.9;
      pen.fillStyle = i % 2 ? '#c9a24a' : '#d8c9a8';
      pen.beginPath();
      pen.moveTo(x, 26);
      pen.lineTo(x + 13, 39);
      pen.lineTo(x, 52);
      pen.lineTo(x - 13, 39);
      pen.fill();
    }
    pen.fillStyle = '#2b5273';
    for (let x = 90; x < BOARD - 80; x += 20) pen.fillRect(x, 72, 10, 6);
    pen.restore();
  }
  // Knitted snowflakes, only just there.
  pen.fillStyle = '#1d3d58';
  for (let row = 0; row < 5; row++) {
    for (let i = 0; i < 5; i++) {
      const [x, y] = [180 + i * 160, 180 + row * 160];
      for (let step = -4; step <= 4; step++) {
        const at = step * 9;
        pen.fillRect(x + at - 4, y - 4, 7, 7);
        pen.fillRect(x - 4, y + at - 4, 7, 7);
        if (Math.abs(step) < 3) {
          pen.fillRect(x + at - 4, y + at - 4, 7, 7);
          pen.fillRect(x + at - 4, y - at - 4, 7, 7);
        }
      }
    }
  }
}

/** Where the cat has settled, which is in the way of nothing much. */
export const CAT: Point = { x: 902, y: 916 };

/** The cat, asleep in the corner until somebody moves a wire. `watching` is what she has her eye on. */
export function paintCat(pen: CanvasRenderingContext2D, time: number, watching: Point | null): void {
  const breath = Math.sin(time * 1.6) * 2;
  pen.save();
  pen.translate(CAT.x, CAT.y);
  pen.lineCap = pen.lineJoin = 'round';
  pen.fillStyle = 'rgb(0 0 0 / 30%)';
  pen.beginPath();
  pen.ellipse(4, 22, 80, 42, 0, 0, Math.PI * 2);
  pen.fill();
  const fur = '#d98a3d';
  const stripe = '#b46a28';
  pen.fillStyle = fur;
  pen.beginPath();
  pen.ellipse(8, 6 - breath / 2, 70, 46 + breath, 0, 0, Math.PI * 2);
  pen.fill();
  pen.strokeStyle = stripe;
  pen.lineWidth = 8;
  for (const x of [14, 34, 54]) {
    pen.beginPath();
    pen.moveTo(x, -34 + (x - 14) * 0.25);
    pen.quadraticCurveTo(x + 9, -18, x + 4, -4);
    pen.stroke();
  }
  // Her tail, round in front, with a tip that flicks when there is something to see.
  pen.strokeStyle = fur;
  pen.lineWidth = 20;
  pen.beginPath();
  pen.moveTo(70, 18);
  pen.quadraticCurveTo(48, 56, -8, 46 - (watching ? Math.abs(Math.sin(time * 6)) * 12 : 0));
  pen.stroke();

  const far = watching ? Math.hypot(watching.x - CAT.x, watching.y - CAT.y) || 1 : 1;
  const [lookX, lookY] = watching ? [(watching.x - CAT.x) / far, (watching.y - CAT.y) / far] : [0, 0];
  pen.translate(-44 + lookX * 4, (watching ? -26 : 8) + lookY * 4 + breath / 2);
  pen.fillStyle = fur;
  for (const way of [-1, 1]) {
    pen.beginPath();
    pen.moveTo(way * 34, -8);
    pen.lineTo(way * 32, -44);
    pen.lineTo(way * 6, -28);
    pen.fill();
  }
  pen.beginPath();
  pen.ellipse(0, 0, 38, 32, 0, 0, Math.PI * 2);
  pen.fill();
  pen.fillStyle = '#f3ddb8';
  pen.beginPath();
  pen.ellipse(0, 13, 19, 13, 0, 0, Math.PI * 2);
  pen.fill();
  pen.lineWidth = 5;
  pen.strokeStyle = stripe;
  for (const x of [-9, 0, 9]) {
    pen.beginPath();
    pen.moveTo(x, -29);
    pen.lineTo(x * 0.8, -19);
    pen.stroke();
  }
  for (const x of [-15, 15]) {
    if (watching) {
      pen.fillStyle = '#e6f08a';
      disc(pen, x, -3, 9);
      pen.fillStyle = '#1c1410';
      disc(pen, x + lookX * 4, -3 + lookY * 4, 5.5);
    } else {
      pen.strokeStyle = '#3a1f10';
      pen.lineWidth = 4;
      pen.beginPath();
      pen.arc(x, -4, 7, 0.2, Math.PI - 0.2);
      pen.stroke();
    }
  }
  pen.fillStyle = '#e07f86';
  disc(pen, 0, 7, 4.5);
  pen.strokeStyle = 'rgb(255 246 224 / 75%)';
  pen.lineWidth = 2;
  for (const way of [-1, 1]) for (const tilt of [-5, 3]) {
    pen.beginPath();
    pen.moveTo(way * 16, 11);
    pen.lineTo(way * 48, 11 + tilt);
    pen.stroke();
  }
  pen.restore();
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

/** The cat's paw, reaching from where she lies to where it bats a clip. */
export function paintPaw(pen: CanvasRenderingContext2D, to: Point, reach: number): void {
  const from = { x: CAT.x - 20, y: CAT.y + 16 };
  const tip = { x: from.x + (to.x - from.x) * reach, y: from.y + (to.y - from.y) * reach };
  pen.strokeStyle = '#d98a3d';
  pen.lineWidth = 60;
  pen.lineCap = 'round';
  line(pen, from, tip);
  pen.fillStyle = '#f3ddb8';
  disc(pen, tip.x, tip.y, 46);
  pen.fillStyle = '#e89aa0';
  disc(pen, tip.x, tip.y + 8, 17);
  for (const dx of [-25, 0, 25]) disc(pen, tip.x + dx, tip.y - 22 - (dx === 0 ? 8 : 0), 9);
}
