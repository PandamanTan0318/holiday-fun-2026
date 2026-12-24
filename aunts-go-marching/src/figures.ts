import type { Look } from './aunts';
import { Crayon, INK, type Pen } from './crayon';

const LIPS = '#e0243c';
type Mood = 'march' | 'sit' | 'happy';

/** An aunt, arms out, coming your way. Her feet are at 0, 0 and a tile is 100 across. */
export function drawAunt(pen: Pen, look: Look, step: number, mood: Mood = 'march'): void {
  const { coat, hair, skin, trim, wide: w, tall: h } = look;
  const c = new Crayon(pen, 3 + step);
  const sit = mood === 'sit';
  const hem = sit ? -12 : -20;
  const neck = hem - 46 * h;
  const top = neck - 15;
  const lift = step ? 6 : 0;
  if (sit) {
    c.line([[-10 * w, -14], [-13 * w, 2]], skin, 7).line([[10 * w, -14], [13 * w, 2]], skin, 7);
    c.oval(-14 * w, 4, 9, 5, INK, { line: 0 }).oval(14 * w, 4, 9, 5, INK, { line: 0 });
  } else {
    c.line([[-9 * w, -22], [-9 * w, -4 - lift]], skin, 7).line([[9 * w, -22], [9 * w, -10 + lift]], skin, 7);
    c.oval(-11 * w, -2 - lift, 9, 5, INK, { line: 0 }).oval(11 * w, -8 + lift, 9, 5, INK, { line: 0 });
  }
  // Arms behind the coat, hands wide open.
  const reach = mood === 'march' ? 1 : 0.4;
  for (const side of [-1, 1]) {
    const hand = [side * (15 * w + 20), neck + 12 - 24 * reach + (step ? side * 4 : side * -4)] as const;
    c.line([[side * 12 * w, neck + 11], [side * (13 * w + 11), neck + 16], hand], INK, 15).line([[side * 12 * w, neck + 11], [side * (13 * w + 11), neck + 16], hand], coat, 9.5);
    c.oval(hand[0], hand[1] - 4, 6.5, 6.5, skin, { line: 2.4 });
    if (side < 0) {
      c.line([[hand[0] + 3, hand[1] + 4], [hand[0] - 5, hand[1] + 18]], INK, 2.4);
      c.box(hand[0] - 14, hand[1] + 16, 20, 14, trim, { line: 2.4 });
    }
  }
  if (look.hat !== 'curlers') c.oval(0, top + 1, 19, 18, hair);
  c.shape([[-12 * w, neck + 3], [12 * w, neck + 3], [21 * w, hem - 12], [25 * w, hem], [-25 * w, hem], [-21 * w, hem - 12]], coat, { sharp: true });
  c.line([[0, neck + 8], [0, hem - 3]], INK, 2);
  for (let i = 0; i < 3; i++) c.dot(5, neck + 14 + i * 11 * h, 2.4, trim);
  c.shape([[-13 * w, neck + 1], [0, neck + 9], [13 * w, neck + 1], [9 * w, neck - 4], [-9 * w, neck - 4]], trim, { line: 2.4, sharp: true });
  c.oval(0, top, 15.5, 15.5, skin);
  c.oval(-9, top + 4, 4, 3, '#ff8f8f', { line: 0 }).oval(9, top + 4, 4, 3, '#ff8f8f', { line: 0 });
  if (mood === 'march') {
    c.dot(-5.5, top - 3, 2.3).dot(5.5, top - 3, 2.3);
    c.shape([[-6, top + 7], [-3, top + 4.5], [0, top + 6], [3, top + 4.5], [6, top + 7], [0, top + 12]], LIPS, { line: 0 });
    c.dot(0, top + 8, 5.4, LIPS).line([[-4, top + 8], [4, top + 8]], '#7c0f22', 1.4);
  } else {
    c.line([[-8.5, top - 2], [-5.5, top - 5.5], [-2.5, top - 2]], INK, 2.2).line([[2.5, top - 2], [5.5, top - 5.5], [8.5, top - 2]], INK, 2.2);
    c.line([[-6, top + 6], [0, top + 11], [6, top + 6]], LIPS, 3.6);
  }
  if (look.glasses) {
    pen.strokeStyle = trim === '#fff3d9' ? '#c9a227' : INK;
    pen.lineWidth = 1.9;
    for (const side of [-1, 1]) {
      pen.beginPath();
      pen.arc(side * 6, top - 3, 5.6, 0, Math.PI * 2);
      pen.stroke();
    }
  }
  drawHat(c, look, top);
}

function drawHat(c: Crayon, { hat, hair, trim, coat }: Look, y: number): void {
  switch (hat) {
    case 'pudding':
      c.oval(0, y - 15, 17, 10, '#7a4326').shape([[-16, y - 18], [-9, y - 27], [9, y - 27], [16, y - 18], [8, y - 14], [3, y - 19], [-4, y - 13], [-9, y - 18]], '#fffaf0', { line: 2.4 });
      c.oval(-5, y - 28, 6, 3.5, trim, { line: 1.8 }).oval(5, y - 28, 6, 3.5, trim, { line: 1.8 }).dot(0, y - 27, 3, LIPS);
      break;
    case 'feather':
      c.shape([[8, y - 18], [16, y - 44], [34, y - 52], [30, y - 34], [14, y - 16]], '#27a5a0');
      c.oval(0, y - 12, 27, 6, trim).box(-14, y - 28, 28, 15, trim).line([[-13, y - 16], [13, y - 16]], LIPS, 5);
      break;
    case 'flowers':
      c.oval(0, y - 12, 24, 6, '#ffe9a8').oval(0, y - 18, 14, 8, '#ffe9a8');
      for (const [x, up, colour] of [[-12, 15, trim], [0, 20, '#ffffff'], [12, 15, trim], [-6, 24, '#ffd23f'], [7, 25, '#7fb8e6']] as const) c.oval(x, y - up, 6, 6, colour, { line: 2 }).dot(x, y - up, 1.8, '#c9721c');
      break;
    case 'bobble':
      c.shape([[-17, y - 8], [-13, y - 24], [0, y - 30], [13, y - 24], [17, y - 8]], trim).box(-18, y - 13, 36, 8, '#ffffff').oval(0, y - 31, 7, 7, '#ffffff');
      break;
    case 'beret':
      c.oval(4, y - 15, 21, 8.5, LIPS).line([[6, y - 22], [8, y - 29]], INK, 3);
      break;
    case 'scarf':
      c.shape([[-18, y + 4], [-18, y - 12], [0, y - 23], [18, y - 12], [18, y + 4], [12, y - 7], [0, y - 12], [-12, y - 7]], trim);
      for (const [x, up] of [[-10, 12], [0, 17], [10, 12], [-15, 4], [15, 4]] as const) c.dot(x, y - up, 2.3, coat);
      c.shape([[-3, y + 16], [-11, y + 23], [-4, y + 26], [0, y + 18], [4, y + 26], [11, y + 23], [3, y + 16]], trim, { line: 2 });
      break;
    case 'whistle':
      c.shape([[-17, y - 7], [-13, y - 21], [0, y - 25], [13, y - 21], [17, y - 7]], coat).shape([[-6, y - 9], [24, y - 9], [20, y - 4], [-6, y - 5]], coat).line([[-8, y + 16], [0, y + 32], [8, y + 16]], trim, 2.4).oval(1, y + 35, 6, 4.5, '#d8dee9', { line: 2 });
      break;
    case 'crown':
      c.shape([[-16, y - 10], [-19, y - 29], [-9, y - 20], [0, y - 33], [9, y - 20], [19, y - 29], [16, y - 10]], trim, { sharp: true }).dot(0, y - 16, 3, LIPS).dot(-9, y - 14, 2.4, '#2f6fd0').dot(9, y - 14, 2.4, '#2f6fd0');
      break;
    case 'curlers':
      for (const [x, up] of [[-16, 2], [-12, 13], [0, 18], [12, 13], [16, 2]] as const) c.oval(x, y - up, 7.5, 6, hair, { line: 2 }).line([[x - 5, y - up], [x + 5, y - up]], trim, 2.6);
      break;
    case 'veil':
      c.oval(0, y - 14, 21, 6, trim).box(-11, y - 26, 22, 11, trim).oval(10, y - 24, 6, 6, '#ff9ec4', { line: 2 });
      for (let x = -14; x <= 14; x += 7) c.line([[x, y - 10], [x * 0.95, y + 1]], INK, 0.9);
      break;
    case 'none':
      c.oval(0, y - 21, 9, 8, hair);
  }
}

export function drawBitsy(pen: Pen, step: number): void {
  const c = new Crayon(pen, 11 + step);
  for (const [x, up] of [[-15, 0], [-7, 1], [7, 0], [15, 1]] as const) c.line([[x, -14], [x + (up === step ? 5 : -5), -1]], INK, 4);
  c.line([[-20, -26], [-30, -36 - step * 5]], INK, 7).line([[-20, -26], [-30, -36 - step * 5]], '#ffffff', 3);
  c.shape([[-24, -30], [-12, -36], [8, -35], [22, -28], [22, -14], [8, -9], [-12, -9], [-24, -14]], '#f1ece2');
  c.shape([[8, -44], [20, -52], [34, -46], [38, -34], [28, -25], [12, -27]], '#f1ece2');
  c.oval(12, -40, 6, 10, '#d9a066').dot(26, -42, 2.6).dot(37, -37, 4);
  c.shape([[28, -30], [35, -31], [35, -18 - step * 3], [29, -19 - step * 3]], '#ff7d9c', { line: 2 });
  c.oval(14, -54, 7, 5, '#e2453b', { line: 2 }).oval(26, -55, 7, 5, '#e2453b', { line: 2 });
}

/** Lipstick. */
export function drawKiss(pen: Pen, x: number, y: number, size: number, turn: number, colour = LIPS): void {
  pen.save();
  pen.translate(x, y);
  pen.rotate(turn);
  pen.scale(size, size);
  pen.fillStyle = colour;
  pen.globalAlpha *= 0.85;
  pen.beginPath();
  pen.moveTo(-10, 0);
  pen.quadraticCurveTo(-5, -8, 0, -4);
  pen.quadraticCurveTo(5, -8, 10, 0);
  pen.quadraticCurveTo(0, -1.6, -10, 0);
  pen.moveTo(-9, 1.8);
  pen.quadraticCurveTo(0, 0.6, 9, 1.8);
  pen.quadraticCurveTo(0, 11, -9, 1.8);
  pen.fill();
  pen.restore();
}

const KISSED: readonly (readonly [number, number, number])[] = [[-13, 6, -0.3], [13, 3, 0.4], [-1, -17, 0.1], [11, -13, 0.6], [-13, -9, -0.6], [2, 21, 0], [-19, -1, 0.9], [20, -6, -0.7], [-7, 16, 0.5], [12, 15, -0.4]];

/** Your own face, with what has been done to it so far. */
export function drawFace(pen: Pen, kisses: number, step = 0): void {
  const c = new Crayon(pen, 21 + step);
  c.oval(-25, 0, 6, 8, '#f3c49a').oval(25, 0, 6, 8, '#f3c49a');
  c.oval(0, 0, 25, 26, '#f3c49a');
  c.shape([[-27, -4], [-26, -25], [-12, -34], [-2, -30], [6, -37], [12, -30], [25, -26], [27, -4], [18, -15], [8, -11], [-2, -17], [-12, -11], [-20, -15]], '#5b3a22');
  const worried = kisses >= 5;
  c.oval(-9, -2, 6, worried ? 8 : 6.5, '#ffffff', { line: 2.4 }).oval(9, -2, 6, worried ? 8 : 6.5, '#ffffff', { line: 2.4 });
  c.dot(-8, -1, 2.8).dot(8, -1, 2.8);
  c.line(worried ? [[-8, 15], [-4, 11], [0, 14], [4, 11], [8, 15]] : [[-7, 12], [0, 14], [7, 11]], INK, 2.8);
  for (const [x, y, turn] of KISSED.slice(0, kisses)) drawKiss(pen, x, y, 0.72, turn);
}

/** The box you are hiding in. */
export function drawHide(pen: Pen, kisses: number, step = 0): void {
  pen.save();
  pen.translate(0, -48);
  pen.scale(0.82, 0.82);
  drawFace(pen, kisses, step);
  pen.restore();
  const c = new Crayon(pen, 31);
  c.shape([[-40, -34], [-52, -26], [-44, -20], [-38, -26]], '#c99763', { sharp: true }).shape([[40, -34], [52, -26], [44, -20], [38, -26]], '#c99763', { sharp: true });
  c.box(-39, -34, 78, 40, '#d9a870', { lean: 0.02 });
  c.words('NOT', 0, -21, 17).words('HERE', 0, -6, 17);
}

/** Somebody's new cousin. Nobody walks past one of these. */
export function drawBaby(pen: Pen, step = 0): void {
  const c = new Crayon(pen, 51 + step);
  c.shape([[-26, -4], [-30, -34], [-14, -54], [14, -54], [30, -34], [26, -4], [0, 6]], '#ffe27a').line([[-24, -20], [0, -8], [24, -24]], INK, 2.4);
  c.oval(0, -38, 19, 18, '#f3c49a').oval(-11, -32, 4, 3, '#ff8f8f', { line: 0 }).oval(11, -32, 4, 3, '#ff8f8f', { line: 0 });
  c.dot(-7, -40, 2.8).dot(7, -40, 2.8).oval(0, -30, 5, step ? 4 : 5.5, '#e0243c', { line: 2 }).line([[0, -56], [-3, -64], [4, -66], [3, -60]], INK, 2.4);
}
