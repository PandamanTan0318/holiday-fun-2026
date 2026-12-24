import type { Kind, Mark } from './flock';

/** Everything that walks about, drawn as if by a monk who had once had a sheep described to them. */
export type Pen = CanvasRenderingContext2D;

export const INK = '#33231a';
export const VELLUM = '#efe3c8';
export const CREAM = '#fdf8ea';
export const ULTRAMARINE = '#23408e';
export const VERMILION = '#c63d22';
export const VERDIGRIS = '#3f7f6a';
export const GOLD = '#dfae37';
export const ROSE = '#dd9a92';
export const WOOD = '#8a5a34';
export const TAU = Math.PI * 2;

export const outline = (pen: Pen, fill: string, width = 1.7): void => {
  pen.fillStyle = fill;
  pen.fill();
  pen.lineWidth = width;
  pen.strokeStyle = INK;
  pen.stroke();
};

/** A cloud-edged ellipse, which is what wool is, and snow, and most trees. */
export function puff(pen: Pen, x: number, y: number, rx: number, ry: number, bumps: number, turn = 0): void {
  pen.beginPath();
  for (let i = 0; i <= bumps; i++) {
    const angle = turn + (i / bumps) * TAU;
    const px = x + Math.cos(angle) * rx;
    const py = y + Math.sin(angle) * ry;
    if (i === 0) pen.moveTo(px, py);
    else {
      const before = angle - TAU / bumps / 2;
      pen.quadraticCurveTo(x + Math.cos(before) * rx * 1.38, y + Math.sin(before) * ry * 1.38, px, py);
    }
  }
  pen.closePath();
}

export interface Look {
  readonly kind: Kind;
  readonly mark: Mark | null;
  /** 1 to the right, -1 to the left. */
  readonly face: 1 | -1;
  readonly walked: number;
  readonly fear: number;
  readonly moving: boolean;
  readonly eating: boolean;
  readonly ice?: boolean;
  readonly cover?: number;
  readonly angry?: boolean;
  readonly dizzy?: boolean;
  readonly singing?: boolean;
  readonly time: number;
}

function legs(pen: Pen, colour: string, walked: number, moving: boolean, ice: boolean, xs: readonly number[]): void {
  pen.lineCap = 'round';
  xs.forEach((x, i) => {
    const swing = ice ? (i < xs.length / 2 ? -8 : 8) : moving ? Math.sin(walked / 7 + (i % 2) * Math.PI + (i > 1 ? 0.6 : 0)) * 5 : 0;
    const lift = moving && !ice ? Math.max(0, Math.cos(walked / 7 + (i % 2) * Math.PI)) * 2.5 : 0;
    pen.beginPath();
    pen.moveTo(x, -13);
    pen.lineTo(x + swing, -lift);
    pen.lineWidth = 4.4;
    pen.strokeStyle = INK;
    pen.stroke();
    pen.lineWidth = 1.7;
    pen.strokeStyle = colour;
    pen.stroke();
  });
}

function eye(pen: Pen, x: number, y: number, fear: number, angry = false): void {
  pen.beginPath();
  pen.ellipse(x, y, 2.9 + fear, 2.2 + fear * 1.6, 0, 0, TAU);
  pen.fillStyle = '#fff';
  pen.fill();
  pen.lineWidth = 0.9;
  pen.strokeStyle = INK;
  pen.stroke();
  pen.beginPath();
  pen.arc(x + 0.7, y + 0.2, 1.25, 0, TAU);
  pen.fillStyle = INK;
  pen.fill();
  pen.beginPath();
  if (angry) {
    pen.moveTo(x - 4, y - 5);
    pen.lineTo(x + 4, y - 2);
  } else {
    pen.moveTo(x - 3.5, y - 3.4 - fear);
    pen.quadraticCurveTo(x, y - 5.5 - fear * 2.5, x + 3.5, y - 4 - fear * 2.4);
  }
  pen.lineWidth = 1.1;
  pen.stroke();
}

export function stars(pen: Pen, y: number, time: number): void {
  for (let i = 0; i < 4; i++) {
    const turn = time * 5 + (i / 4) * TAU;
    star(pen, Math.cos(turn) * 16, y + Math.sin(turn) * 5, 4.5, GOLD, 1);
  }
}

export function star(pen: Pen, x: number, y: number, r: number, fill: string, line = 1.4): void {
  pen.beginPath();
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * TAU - Math.PI / 2;
    const long = i % 2 ? r * 0.42 : i % 4 ? r * 0.75 : r;
    pen.lineTo(x + Math.cos(angle) * long, y + Math.sin(angle) * long);
  }
  pen.closePath();
  outline(pen, fill, line);
}

/** Standing on 0, 0. */
export function drawSheep(pen: Pen, look: Look): void {
  const { kind, face, time, fear } = look;
  pen.save();
  const size = kind === 'lamb' ? 0.72 : kind === 'ram' ? 1.28 : kind === 'wolf' ? 1.14 : 1;
  pen.scale(face * size, size);
  pen.lineJoin = 'round';
  const wolf = kind === 'wolf';
  const cover = look.cover ?? 2;
  const wool = kind === 'black' ? '#4a4152' : kind === 'ram' ? '#e9dcc0' : CREAM;
  const skin = wolf ? '#8d8b93' : kind === 'black' ? '#2b2430' : kind === 'ram' ? '#caa87e' : '#ecd6b4';
  const hop = look.moving && !look.ice ? Math.abs(Math.sin(look.walked / 14)) * 2.6 * (0.4 + fear) : 0;

  legs(pen, wolf ? '#8d8b93' : kind === 'black' ? '#4a4152' : '#e2c79f', look.walked, look.moving, look.ice === true, [-11, -6, 7, 12]);
  pen.translate(0, -hop);
  if (wolf) {
    // Nobody ever looks at the tail.
    pen.beginPath();
    pen.moveTo(-14, -20);
    pen.quadraticCurveTo(-34, -26 + Math.sin(time * 5) * 3, -36, -9);
    pen.quadraticCurveTo(-26, -10, -13, -14);
    pen.closePath();
    outline(pen, '#8d8b93');
  }
  if (wolf && cover <= 0) {
    pen.beginPath();
    pen.ellipse(0, -19, 18, 9, 0, 0, TAU);
    outline(pen, '#8d8b93');
    puff(pen, -26, -30, 13, 6, 8);
    outline(pen, wool);
  } else {
    puff(pen, 0, -21, 16.5, 10.5, 11, 0.2);
    outline(pen, wool);
    pen.beginPath();
    for (const [x, y] of [[-9, -24], [-2, -18], [-10, -16], [5, -25], [3, -13]] as const) {
      pen.moveTo(x + 3, y);
      pen.arc(x, y, 3, 0, Math.PI * 1.3);
    }
    pen.lineWidth = 1;
    pen.strokeStyle = kind === 'black' ? '#8a7f94' : '#c9b48d';
    pen.stroke();
  }
  if (look.mark) {
    pen.lineWidth = 3.4;
    pen.strokeStyle = look.mark === 'cross' ? VERMILION : ULTRAMARINE;
    pen.beginPath();
    if (look.mark === 'cross') {
      pen.moveTo(-10, -21);
      pen.lineTo(4, -21);
      pen.moveTo(-3, -28);
      pen.lineTo(-3, -14);
    } else pen.arc(-3, -21, 6, 0, TAU);
    pen.stroke();
  }

  pen.save();
  pen.translate(15, -27);
  if (look.eating) pen.rotate(0.75 + Math.sin(time * 9) * 0.05);
  else pen.rotate(look.singing ? -0.45 : fear > 0.3 ? -0.18 : 0.1);
  // The ear behind.
  pen.beginPath();
  if (wolf && cover < 2) {
    pen.moveTo(-3, -6);
    pen.lineTo(0, -19);
    pen.lineTo(6, -7);
  } else pen.ellipse(-3, -4, 6, 2.7, -0.5 - fear * 0.5, 0, TAU);
  outline(pen, skin, 1.4);
  // A long, rather disappointed face.
  const long = wolf ? 19 : 13;
  pen.beginPath();
  pen.moveTo(-3, -7);
  pen.quadraticCurveTo(6, -10, 10, -3);
  pen.lineTo(long, 4);
  pen.quadraticCurveTo(long + 2, 9, long - 4, 9.5);
  pen.quadraticCurveTo(4, 9, -2, 5);
  pen.closePath();
  outline(pen, skin, 1.5);
  pen.beginPath();
  pen.arc(long - 1, 5, 1.1, 0, TAU);
  pen.fillStyle = INK;
  pen.fill();
  if (look.singing || (fear > 0.55 && !wolf)) {
    pen.beginPath();
    pen.ellipse(long - 5, 8.4, 2.6, 2.2, 0.3, 0, TAU);
    pen.fillStyle = '#6d1f22';
    pen.fill();
  } else if (wolf) {
    pen.beginPath();
    pen.moveTo(4, 7);
    for (let i = 0; i < 5; i++) pen.lineTo(5.5 + i * 2.6, i % 2 ? 7 : 9.6);
    pen.lineWidth = 1.2;
    pen.strokeStyle = '#fff';
    pen.stroke();
  } else {
    pen.beginPath();
    pen.moveTo(long - 1, 7.4);
    pen.quadraticCurveTo(long - 5, 6.2, long - 8, 7.6);
    pen.lineWidth = 1;
    pen.strokeStyle = kind === 'black' ? '#a598ae' : INK;
    pen.stroke();
  }
  eye(pen, 3.6, -2.2, fear * 0.8, look.angry);
  if (!wolf || cover > 1) {
    puff(pen, -2, -8.5, 6.5, 3.6, 7);
    outline(pen, wool, 1.4);
  }
  if (kind === 'ram') {
    pen.beginPath();
    for (let i = 0; i <= 22; i++) {
      const turn = 2.6 - i * 0.36;
      const r = 11.5 - i * 0.42;
      pen.lineTo(-4 + Math.cos(turn) * -r, -4 + Math.sin(turn) * -r);
    }
    pen.lineCap = 'round';
    pen.lineWidth = 6.4;
    pen.strokeStyle = INK;
    pen.stroke();
    pen.lineWidth = 3.6;
    pen.strokeStyle = GOLD;
    pen.stroke();
  }
  pen.restore();
  if (look.dizzy) stars(pen, -46, time);
  pen.restore();
}

export interface DogLook {
  readonly face: 1 | -1;
  readonly walked: number;
  readonly speed: number;
  readonly barking: boolean;
  readonly dizzy: boolean;
  readonly time: number;
}

/** Garlick. The only one who does any work. */
export function drawDog(pen: Pen, { face, walked, speed, barking, dizzy, time }: DogLook): void {
  pen.save();
  pen.scale(face, 1);
  pen.lineJoin = 'round';
  const run = Math.min(1, speed / 200);
  if (dizzy) {
    pen.translate(0, -6);
    pen.scale(1, -1);
    pen.translate(0, 26);
  }
  const stride = Math.sin(walked / 16) * run;
  pen.lineCap = 'round';
  for (const [x, way] of [[-14, 1], [-9, -1], [10, -1], [15, 1]] as const) {
    const swing = dizzy ? Math.sin(time * 20 + x) * 4 : stride * 11 * way;
    pen.beginPath();
    pen.moveTo(x, -14);
    pen.quadraticCurveTo(x + swing * 0.2 + (x < 0 ? -3 : 2), -7, x + swing, 0);
    pen.lineWidth = 5.4;
    pen.strokeStyle = INK;
    pen.stroke();
    pen.lineWidth = 2.5;
    pen.strokeStyle = '#fff';
    pen.stroke();
  }
  pen.translate(0, -Math.abs(stride) * 3);
  // The tail, which goes by itself.
  const wag = Math.sin(time * (run > 0.2 ? 6 : 13)) * 4;
  pen.beginPath();
  pen.moveTo(-17, -23);
  pen.quadraticCurveTo(-30, -26 + wag, -31 + wag, -40);
  pen.lineWidth = 6;
  pen.strokeStyle = INK;
  pen.stroke();
  pen.lineWidth = 3;
  pen.strokeStyle = '#fff';
  pen.stroke();
  pen.beginPath();
  pen.moveTo(-18, -27);
  pen.quadraticCurveTo(0, -30, 13, -30);
  pen.quadraticCurveTo(22, -22, 14, -13);
  pen.quadraticCurveTo(8, -12, 0, -17);
  pen.quadraticCurveTo(-8, -18, -14, -12);
  pen.quadraticCurveTo(-23, -16, -18, -27);
  pen.closePath();
  outline(pen, '#fffdf6');
  pen.save();
  pen.clip();
  pen.beginPath();
  pen.ellipse(-9, -27, 11, 7, 0.1, 0, TAU);
  pen.fillStyle = '#2d2733';
  pen.fill();
  pen.restore();
  pen.save();
  pen.translate(16, -31);
  pen.rotate(barking ? -0.35 : run * 0.12);
  pen.beginPath();
  pen.moveTo(-5, 8);
  pen.lineTo(-7, -4);
  pen.quadraticCurveTo(-3, -13, 6, -10);
  pen.lineTo(19, -5);
  pen.quadraticCurveTo(22, -2, 18, 0);
  pen.lineTo(6, barking ? 1 : 3);
  pen.quadraticCurveTo(4, 8, 2, 10);
  pen.closePath();
  outline(pen, '#fffdf6');
  if (barking) {
    pen.beginPath();
    pen.moveTo(6, 1);
    pen.lineTo(17, 7);
    pen.quadraticCurveTo(11, 11, 3, 7);
    pen.closePath();
    outline(pen, VERMILION, 1.3);
  }
  pen.beginPath();
  pen.arc(19.5, -3.8, 2.2, 0, TAU);
  pen.fillStyle = INK;
  pen.fill();
  eye(pen, 5, -4.5, 0.1);
  pen.beginPath();
  pen.moveTo(-5, -9);
  pen.quadraticCurveTo(-13 - run * 6, -7 + stride * 3, -11 - run * 3, 5 - run * 6);
  pen.quadraticCurveTo(-5, 4, 0, -7);
  pen.closePath();
  outline(pen, '#2d2733');
  pen.restore();
  pen.beginPath();
  pen.moveTo(8, -26);
  pen.quadraticCurveTo(14, -20, 21, -22);
  pen.lineWidth = 4.4;
  pen.strokeStyle = VERMILION;
  pen.stroke();
  pen.beginPath();
  pen.arc(16, -18, 2.8, 0, TAU);
  outline(pen, GOLD, 1);
  pen.restore();
  if (dizzy) stars(pen, -44, time);
}

export const SOCKS: readonly (readonly [string, string])[] = [
  [VERMILION, CREAM], [ULTRAMARINE, GOLD], [VERDIGRIS, CREAM], ['#4a4152', ROSE], [GOLD, VERMILION], [ROSE, ULTRAMARINE],
  [CREAM, VERMILION], ['#7a4a86', GOLD], ['#7fb2c4', VERMILION], [VERMILION, VERDIGRIS], [ULTRAMARINE, CREAM], [GOLD, ULTRAMARINE],
];

export function drawSock(pen: Pen, which: number): void {
  const [main, trim] = SOCKS[which % SOCKS.length]!;
  const shape = (): void => {
    pen.beginPath();
    pen.moveTo(-6, -22);
    pen.lineTo(6, -22);
    pen.lineTo(6, -5);
    pen.quadraticCurveTo(18, -4, 17, 3);
    pen.quadraticCurveTo(16, 7, 8, 6);
    pen.lineTo(-2, 5);
    pen.quadraticCurveTo(-8, 3, -6, -6);
    pen.closePath();
  };
  shape();
  outline(pen, main);
  pen.save();
  pen.clip();
  pen.fillStyle = trim;
  for (const y of [-22, -13, -6]) pen.fillRect(-8, y, 16, 4);
  pen.fillRect(11, -6, 9, 16);
  pen.restore();
  shape();
  pen.stroke();
}
