import type { Berth, Goods, Point } from './chart';
import { behind, type Flag, type Ship } from './harbour';
import { INK, PAPER, type Pen } from './paper';
import { RIGS, type Kind } from './watches';

export const COLOURS: Readonly<Record<Goods, string>> = { holly: '#2f8f4e', berry: '#d6362f', star: '#f0ab1d', frost: '#3b7fd1' };
export const colourOf = (flag: Flag): string => (flag === 'home' ? '#8d5bb0' : flag === 'none' ? '#fffaf0' : COLOURS[flag]);

function star(pen: Pen, points: number, out: number, inner: number): void {
  pen.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const far = i % 2 ? inner : out;
    pen.lineTo(Math.sin((i * Math.PI) / points) * far, -Math.cos((i * Math.PI) / points) * far);
  }
  pen.closePath();
}
/** What’s on the flag, so that it isn’t only a colour. */
export function emblem(pen: Pen, flag: Flag, x: number, y: number, size: number, colour = '#fff'): void {
  pen.save();
  pen.translate(x, y);
  pen.fillStyle = pen.strokeStyle = colour;
  pen.lineWidth = size * 0.26;
  pen.lineCap = 'round';
  if (flag === 'star') {
    star(pen, 5, size, size * 0.45);
    pen.fill();
  } else if (flag === 'berry') {
    for (const [bx, by] of [[-0.5, 0.35], [0.5, 0.35], [0, -0.45]] as const) {
      pen.beginPath();
      pen.arc(bx * size, by * size, size * 0.44, 0, 7);
      pen.fill();
    }
  } else if (flag === 'holly') {
    pen.beginPath();
    pen.moveTo(0, -size);
    for (const [a, b, c, d] of [[0.15, -0.55, 0.7, -0.6], [0.35, -0.1, 0.72, 0.2], [0.3, 0.4, 0, 1], [-0.3, 0.4, -0.72, 0.2], [-0.35, -0.1, -0.7, -0.6], [-0.15, -0.55, 0, -1]] as const) pen.quadraticCurveTo(a * size, b * size, c * size, d * size);
    pen.fill();
  } else if (flag === 'frost') {
    pen.beginPath();
    for (let i = 0; i < 3; i++) {
      const [dx, dy] = [Math.sin((i * Math.PI) / 3) * size, Math.cos((i * Math.PI) / 3) * size];
      pen.moveTo(-dx, -dy);
      pen.lineTo(dx, dy);
    }
    pen.stroke();
  } else if (flag === 'home') {
    pen.beginPath();
    pen.moveTo(-size * 0.8, size * 0.1);
    pen.lineTo(size * 0.7, size * 0.1);
    pen.moveTo(size * 0.15, -size * 0.55);
    pen.lineTo(size * 0.8, size * 0.1);
    pen.lineTo(size * 0.15, size * 0.75);
    pen.stroke();
  }
  pen.restore();
}

function shape(pen: Pen, colour: string, ...points: readonly Point[]): void {
  pen.beginPath();
  points.forEach(([x, y]) => pen.lineTo(x, y));
  pen.closePath();
  pen.fillStyle = colour;
  pen.fill();
  pen.stroke();
}
function hull(pen: Pen, colour: string, wide: number, deep: number): void {
  pen.beginPath();
  pen.moveTo(-wide, -deep);
  pen.quadraticCurveTo(-wide * 0.9, 0, -wide * 0.55, 0);
  pen.lineTo(wide * 0.6, 0);
  pen.quadraticCurveTo(wide * 0.95, -deep * 0.3, wide * 1.12, -deep * 1.15);
  pen.lineTo(wide * 0.8, -deep * 0.85);
  pen.closePath();
  pen.fillStyle = colour;
  pen.fill();
  pen.stroke();
}
/** A sail with the wind in it. */
function sail(pen: Pen, colour: string, x: number, top: number, bottom: number, wide: number): void {
  pen.beginPath();
  pen.moveTo(x - wide * 0.45, top);
  pen.lineTo(x + wide * 0.4, top);
  pen.quadraticCurveTo(x + wide * 0.85, (top + bottom) / 2, x + wide * 0.55, bottom);
  pen.lineTo(x - wide * 0.55, bottom);
  pen.quadraticCurveTo(x - wide * 0.15, (top + bottom) / 2, x - wide * 0.45, top);
  pen.fillStyle = colour;
  pen.fill();
  pen.stroke();
}

/** One ship from the side, sitting on 0, 0 and facing right. */
export function drawRig(pen: Pen, kind: Kind, flag: Flag, time: number): void {
  const colour = colourOf(flag);
  pen.strokeStyle = INK;
  pen.lineWidth = 1.7;
  pen.lineJoin = pen.lineCap = 'round';
  const flap = Math.sin(time * 7) * 1.5;
  const pennant = (x: number, y: number): void => shape(pen, flag === 'none' ? '#f2c14e' : colour, [x, y], [x - 11, y + 2.5 + flap], [x, y + 6]);
  const mast = (x: number, top: number): void => {
    pen.beginPath();
    pen.moveTo(x, -6);
    pen.lineTo(x, top);
    pen.stroke();
  };
  if (kind === 'swan') {
    pen.fillStyle = '#fff';
    pen.beginPath();
    pen.moveTo(-20, -9);
    pen.quadraticCurveTo(-16, 3, 2, 2);
    pen.quadraticCurveTo(20, 1, 17, -11);
    pen.quadraticCurveTo(8, -8, 4, -15);
    pen.quadraticCurveTo(-8, -20, -20, -9);
    pen.fill();
    pen.stroke();
    pen.beginPath();
    pen.moveTo(12, -7);
    pen.bezierCurveTo(24, -14, 8, -24, 14, -32);
    pen.lineWidth = 8;
    pen.stroke();
    pen.strokeStyle = '#fff';
    pen.lineWidth = 4.8;
    pen.stroke();
    pen.strokeStyle = INK;
    pen.lineWidth = 1.7;
    shape(pen, '#e8842a', [17, -34], [26, -30], [17, -29]);
    // A crown, because it’s that sort of swan.
    shape(pen, '#f2c14e', [9, -37], [8, -45], [11.500, -41], [14, -46], [16.500, -41], [20, -45], [19, -37]);
    return;
  }
  if (kind === 'three') {
    for (const [x, top] of [[-9, -40], [8, -44]] as const) mast(x, top);
    sail(pen, colour, -9, -37, -13, 17);
    sail(pen, colour, 8, -40, -13, 19);
    hull(pen, '#4b3a5e', 22, 12);
    pennant(8, -48);
    return;
  }
  if (kind === 'skiff') {
    mast(-1, -36);
    shape(pen, colour, [1, -35], [18, -9], [1, -9]);
    shape(pen, '#fff6e0', [-3, -30], [-14, -9], [-3, -9]);
    emblem(pen, flag, 6.500, -15, 4.6);
    hull(pen, '#c9824a', 17, 7);
    return;
  }
  if (kind === 'barge') {
    shape(pen, colour, [-24, -10], [-24, -25], [18, -25], [18, -10]);
    emblem(pen, flag, -3, -17.500, 6);
    // Puddings.
    for (const x of [-16, 0]) {
      pen.beginPath();
      pen.arc(x, -26, 8, Math.PI, 0);
      pen.closePath();
      pen.fillStyle = '#6b3f2a';
      pen.fill();
      pen.stroke();
      pen.beginPath();
      pen.arc(x, -29.500, 4.500, Math.PI, 0);
      pen.fillStyle = '#fff6e0';
      pen.fill();
    }
    shape(pen, '#fff6e0', [10, -25], [10, -38], [20, -38], [20, -25]);
    hull(pen, '#7a4a34', 28, 12);
    return;
  }
  if (kind === 'tug') {
    shape(pen, '#fff6e0', [-8, -9], [-8, -22], [7, -22], [7, -9]);
    shape(pen, colour, [-5, -22], [-5, -38], [4, -38], [4, -22]);
    emblem(pen, flag, 0, -15.500, 5, colour === '#fffaf0' ? INK : colour);
    hull(pen, colour, 16, 10);
    return;
  }
  if (kind === 'ferry') {
    shape(pen, '#fff6e0', [-18, -10], [-18, -21], [16, -21], [16, -10]);
    shape(pen, colour, [-13, -21], [-13, -31], [9, -31], [9, -21]);
    emblem(pen, flag, -2, -26, 4.4);
    pen.fillStyle = INK;
    for (let x = -14; x < 14; x += 7) pen.fillRect(x, -17.500, 3.500, 3.500);
    shape(pen, '#e8842a', [-8, -31], [-8, -41], [-1, -41], [-1, -31]);
    hull(pen, colour, 23, 10);
    return;
  }
  mast(0, -45);
  sail(pen, colour, 0, -41, -12, 27);
  emblem(pen, flag, 3, -26, 8);
  hull(pen, '#8a5a34', 20, 11);
  pennant(0, -49);
}

export interface Look {
  readonly time: number;
  readonly chosen: boolean;
  readonly worried: boolean;
  /** How much bigger than life, for small screens. */
  readonly big: number;
}
export function drawShip(pen: Pen, ship: Ship, { time, chosen, worried, big }: Look): void {
  const { room, tail } = RIGS[ship.kind];
  const left = Math.cos(ship.way) < 0 ? -1 : 1;
  // Its place on the water, which is what counts if anybody’s near.
  pen.save();
  for (const [i, [x, y]] of [[ship.x, ship.y] as Point, ...tail.map((far) => behind(ship, far))].entries()) {
    pen.beginPath();
    pen.ellipse(x, y, room, room, 0, 0, 7);
    pen.fillStyle = worried ? 'rgb(214 54 47 / 0.32)' : chosen ? 'rgb(255 255 255 / 0.55)' : 'rgb(255 255 255 / 0.26)';
    pen.fill();
    if (chosen || worried) {
      pen.strokeStyle = worried ? '#d6362f' : INK;
      pen.lineWidth = 1.4;
      pen.stroke();
    }
    if (!i && ship.flag !== 'none') {
      // Which way it’s going.
      pen.save();
      pen.translate(x, y);
      pen.rotate(ship.way);
      pen.beginPath();
      pen.moveTo(room + 9, 0);
      pen.lineTo(room + 1, -5);
      pen.lineTo(room + 1, 5);
      pen.closePath();
      pen.fillStyle = INK;
      pen.fill();
      pen.restore();
    }
  }
  pen.restore();
  if (ship.kind === 'tug') {
    const logs = tail.map((far) => behind(ship, far));
    pen.save();
    pen.strokeStyle = INK;
    pen.lineWidth = 1.3;
    pen.beginPath();
    pen.moveTo(ship.x, ship.y);
    for (const [x, y] of logs) pen.lineTo(x, y);
    pen.stroke();
    for (const [x, y] of logs) {
      pen.save();
      pen.translate(x, y + 4);
      pen.lineWidth = 1.6;
      pen.fillStyle = '#8a5a34';
      pen.beginPath();
      pen.roundRect(-14, -11, 28, 11, 5);
      pen.fill();
      pen.stroke();
      pen.beginPath();
      pen.ellipse(11 * left, -5.500, 3.500, 5, 0, 0, 7);
      pen.fillStyle = '#e9c08a';
      pen.fill();
      pen.stroke();
      shape(pen, COLOURS.holly, [-6, -11], [-1, -18], [4, -11]);
      pen.restore();
    }
    pen.restore();
  }
  const spots: readonly Point[] = ship.kind === 'three' ? [...tail.map((far) => behind(ship, far)).reverse(), [ship.x, ship.y]] : [[ship.x, ship.y]];
  spots.forEach(([x, y], i) => {
    pen.save();
    pen.translate(x, y + 9);
    // A bow wave, and a bit of up and down.
    pen.strokeStyle = 'rgb(255 255 255 / 0.9)';
    pen.lineWidth = 2.4;
    pen.beginPath();
    pen.ellipse(0, 1, room * 1.15, 4, 0, 0.1, Math.PI - 0.1);
    pen.stroke();
    if (ship.grace) pen.globalAlpha = 0.55 + Math.sin(time * 18) * 0.3;
    pen.rotate(Math.sin(time * 2.1 + ship.id + i) * 0.05 + (ship.grace ? Math.sin(time * 9) * 0.16 : 0));
    pen.translate(0, Math.sin(time * 2.6 + ship.id * 2 + i) * 1.2);
    pen.scale(left * big, big);
    drawRig(pen, ship.kind, ship.flag, time + ship.id);
    pen.restore();
  });
}

export function drawBerth(pen: Pen, { goods, foot, end }: Berth, calling: boolean, time: number): void {
  const [dx, dy] = [end[0] - foot[0], end[1] - foot[1]];
  const long = Math.hypot(dx, dy);
  const colour = COLOURS[goods];
  pen.save();
  pen.translate(...foot);
  pen.rotate(Math.atan2(dy, dx));
  pen.strokeStyle = INK;
  pen.lineWidth = 1.6;
  pen.fillStyle = '#c99a63';
  pen.beginPath();
  pen.rect(-4, -8, long - 14, 16);
  pen.fill();
  pen.stroke();
  pen.lineWidth = 0.8;
  for (let x = 3; x < long - 20; x += 7) {
    pen.beginPath();
    pen.moveTo(x, -8);
    pen.lineTo(x, 8);
    pen.stroke();
  }
  pen.restore();
  pen.save();
  pen.translate(...end);
  pen.beginPath();
  pen.arc(0, 0, 22 + (calling ? 3 + Math.sin(time * 6) * 3 : 0), 0, 7);
  pen.fillStyle = `${colour}${calling ? '66' : '33'}`;
  pen.fill();
  pen.setLineDash([5, 4]);
  pen.strokeStyle = colour;
  pen.lineWidth = calling ? 4 : 2.6;
  pen.stroke();
  pen.restore();
  // Its flag, on the shore.
  // To one side, if the jetty goes up behind it.
  const [fx, fy] = [foot[0] - (dx / long) * 10 + (dy < -Math.abs(dx) ? 18 : 0), foot[1] - (dy / long) * 10];
  pen.save();
  pen.translate(fx, fy);
  pen.strokeStyle = INK;
  pen.lineWidth = 2;
  pen.beginPath();
  pen.moveTo(0, 4);
  pen.lineTo(0, -44);
  pen.stroke();
  pen.lineWidth = 1.6;
  pen.fillStyle = colour;
  const wave = Math.sin(time * 3 + fx) * 2;
  pen.beginPath();
  pen.moveTo(0, -44);
  pen.quadraticCurveTo(16, -48 + wave, 32, -44);
  pen.lineTo(32, -20);
  pen.quadraticCurveTo(16, -24 + wave, 0, -20);
  pen.closePath();
  pen.fill();
  pen.stroke();
  emblem(pen, goods, 16, -33 + wave / 2, 8);
  pen.restore();
}

/** A pencil line, in the ship’s own colour, crawling the way it’s going. */
export function drawLine(pen: Pen, from: Point, line: readonly Point[], flag: Flag, sure: boolean, time: number): void {
  if (!line.length) return;
  pen.save();
  pen.lineJoin = pen.lineCap = 'round';
  const trace = (): void => {
    pen.beginPath();
    pen.moveTo(...from);
    for (const [x, y] of line) pen.lineTo(x, y);
    pen.stroke();
  };
  pen.strokeStyle = PAPER;
  pen.lineWidth = 6;
  pen.globalAlpha = 0.6;
  trace();
  pen.globalAlpha = 1;
  pen.strokeStyle = colourOf(flag);
  pen.lineWidth = 3.4;
  pen.setLineDash(sure ? [11, 6] : [3, 7]);
  pen.lineDashOffset = -time * 14;
  trace();
  if (!sure) {
    const [x, y] = line[line.length - 1]!;
    pen.setLineDash([]);
    pen.beginPath();
    pen.arc(x, y, 5, 0, 7);
    pen.fillStyle = PAPER;
    pen.fill();
    pen.stroke();
  }
  pen.restore();
}
