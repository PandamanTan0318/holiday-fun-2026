import { Crayon, INK, type Pen } from './crayon';
import type { Stuff } from './houses';
import type { Branch, Level, ThingId } from './things';

const WOOD = '#b9773f';

function table(c: Crayon, cloth: string): void {
  c.line([[-28, -20], [-32, 2]], INK, 5).line([[28, -20], [32, 2]], INK, 5);
  c.oval(0, -22, 40, 13, cloth);
}
function pie(c: Crayon, x: number, y: number, size = 1): void {
  c.shape([[-12 * size + x, y - 3 * size], [12 * size + x, y - 3 * size], [8 * size + x, y + 6 * size], [-8 * size + x, y + 6 * size]], '#e0a04a', { sharp: true, line: 2.4 });
  c.oval(x, y - 4 * size, 13 * size, 5 * size, '#f3c06a', { line: 2.4 }).dot(x, y - 4 * size, 2.2 * size, '#7a2f1c');
}
function cat(c: Crayon, x: number, y: number, size: number, colour: string): void {
  const at = (dots: readonly (readonly [number, number])[]) => dots.map(([a, b]) => [x + a * size, y + b * size] as const);
  c.line(at([[20, -8], [38, -12], [36, -34]]), INK, 11 * size).line(at([[20, -8], [38, -12], [36, -34]]), colour, 7 * size);
  c.shape(at([[-20, 2], [-24, -20], [-10, -40], [12, -40], [26, -18], [22, 2]]), colour);
  c.shape(at([[-22, -44], [-24, -72], [-11, -62], [11, -62], [24, -72], [22, -44], [10, -32], [-10, -32]]), colour, { sharp: true });
  c.dot(x - 9 * size, y - 49 * size, 2.8 * size).dot(x + 9 * size, y - 49 * size, 2.8 * size).dot(x, y - 43 * size, 2.4 * size, '#e0506a');
  for (const side of [-1, 1]) for (const dy of [-44, -39]) c.line(at([[side * 13, dy], [side * 30, dy - 2 + (dy + 42)]]), INK, 1.5);
}

/** A distraction, on a tile 100 across with its feet at 0, 0. */
export function drawThing(pen: Pen, kind: ThingId, level: Level, branch: Branch, step = 0): void {
  const c = new Crayon(pen, 41 + step);
  const last = level === 3;
  switch (kind) {
    case 'pies':
      table(c, '#e2453b');
      if (last && branch === 1) {
        c.box(-26, -58, 52, 32, '#2f9e58').oval(0, -58, 27, 8, '#57c481').words('PIES', 0, -41, 19, '#fff');
        pie(c, 0, -66);
        break;
      }
      c.oval(0, -27, 31, 8, '#ffffff');
      for (const [x, y] of [[-15, -33], [15, -33], [0, -31], ...(level > 1 ? [[-8, -43], [8, -43]] : []), ...(last ? [[0, -53]] : [])] as [number, number][]) pie(c, x, y);
      if (last) c.shape([[-13, -58], [-8, -68], [0, -72], [8, -68], [13, -58], [6, -54], [0, -58], [-6, -54]], '#fff3c9', { line: 2.4 });
      if (level === 2) for (const x of [-16, 0, 16]) c.line([[x, -54], [x + 4, -61], [x - 3, -68], [x + 2, -76]], '#9aa6c8', 2.6);
      break;
    case 'uncle':
      c.line([[-9, -22], [-9, 0]], '#4b5574', 10).line([[9, -22], [9, 0]], '#4b5574', 10);
      c.shape([[-20, -62], [20, -62], [27, -20], [-27, -20]], last && branch === 0 ? '#8fd0c8' : '#7d9a3c', { sharp: true });
      for (const y of [-52, -42, -32]) c.line([[-19, y], [19, y]], '#f7b51d', 3.4);
      c.oval(0, -76, 17, 17, '#f0b98e').oval(-17, -80, 5, 9, '#b9b4ac', { line: 2 }).oval(17, -80, 5, 9, '#b9b4ac', { line: 2 });
      c.dot(-6, -80, 2.4).dot(6, -80, 2.4).oval(0, -72, 5, 4, '#e58f6c', { line: 1.6 });
      c.shape([[-12, -65], [0, -70], [12, -65], [0, step ? -62 : -64]], '#b9b4ac', { line: 2 });
      if (last && branch === 1) c.box(-40, -46, 28, 24, '#fff').shape([[-38, -25], [-30, -38], [-25, -30], [-20, -36], [-14, -25]], '#2f9e58', { line: 1.6, sharp: true });
      else c.shape([[14, -52], [38, -58], [40, -34], [16, -28]], '#fffbe6', { sharp: true }).line([[19, -46], [27, -38], [31, -50], [36, -42]], '#e2453b', 2.6);
      break;
    case 'trifle': {
      const punch = last && branch === 1;
      c.shape([[-14, -4], [14, -4], [6, -13], [6, -22], [-6, -22], [-6, -13]], '#cfe8f5', { sharp: true });
      c.shape([[-34, -60], [34, -60], [24, -26], [10, -19], [-10, -19], [-24, -26]], punch ? '#d6336c' : '#cfe8f5', { sharp: true });
      if (!punch) c.box(-26, -34, 52, 9, '#d6336c', { line: 0 }).box(-29, -45, 58, 10, '#ffd23f', { line: 0 });
      c.shape([[-36, -58], [-28, -72], [-14, -68], [0, -78], [14, -68], [28, -72], [36, -58]], punch ? '#ff8fb0' : '#fffaf0');
      for (const [x, y, colour] of [[-18, -66, '#e2453b'], [-5, -70, '#2f9e58'], [9, -66, '#2f6fd0'], [22, -65, '#e2453b']] as const) c.dot(x, y, 3, colour);
      if (level > 1 && !punch) c.box(28, -46, 15, 40, '#7a3b1d').box(32, -58, 7, 13, '#7a3b1d').box(29, -34, 13, 13, '#fff', { line: 1.6 });
      if (last && !punch) c.box(-43, -40, 14, 36, '#4f7a2c').box(-39, -52, 6, 13, '#4f7a2c');
      if (punch) c.line([[8, -66], [26, -92]], INK, 5);
      break;
    }
    case 'chair': {
      const wide = last && branch === 0 ? 1.28 : 1;
      const colour = last && branch === 1 ? '#8b5bc4' : '#f2853b';
      c.shape([[-28 * wide, -26], [-30 * wide, -68], [-18 * wide, -80], [18 * wide, -80], [30 * wide, -68], [28 * wide, -26]], colour);
      c.box(-28 * wide, -32, 56 * wide, 16, level > 1 ? '#ffd23f' : colour);
      c.box(-40 * wide, -46, 14, 42, colour).box(40 * wide - 14, -46, 14, 42, colour).box(-28 * wide, -18, 56 * wide, 14, colour);
      if (last && branch === 1) c.box(-22, -10, 44, 11, '#b48be0');
      for (const [x, y] of [[-12, -62], [10, -66], [0, -50]] as const) c.dot(x * wide, y, 3, '#fff3d9');
      break;
    }
    case 'album':
      c.line([[-16, 0], [0, -30], [16, 0]], WOOD, 6, true);
      if (last && branch === 1) {
        c.box(-34, -76, 68, 48, INK).box(-28, -71, 56, 38, step ? '#bfe3ff' : '#d8efff', { line: 0 });
        c.shape([[-14, -36], [-6, -58], [2, -36]], '#fff', { sharp: true, line: 2 }).dot(-6, -61, 5, '#f3c49a').box(4, -56, 11, 20, INK, { line: 0 }).dot(9, -61, 5, '#b9794c');
        break;
      }
      c.shape([[0, -30], [-40, -38], [-40, -78], [0, -68]], '#fff8e6', { sharp: true }).shape([[0, -30], [40, -38], [40, -78], [0, -68]], '#fff8e6', { sharp: true });
      c.box(-33, -68, 24, 20, '#7fb8e6', { line: 2 }).dot(-21, -57, 6, '#f3c49a').box(9, -66, 24, 20, last ? '#ff9ec4' : '#ffd23f', { line: 2 }).dot(21, -55, 6, '#f3c49a');
      if (level > 1) c.shape([[-8, -70], [2, -92], [14, -72]], '#e2453b', { line: 2.4 });
      break;
    case 'cat':
      c.oval(0, 0, 38, 9, '#2f6fd0');
      if (last && branch === 0) {
        cat(c, -20, 0, 0.6, '#f2853b');
        cat(c, 20, 0, 0.6, '#9aa0ad');
        cat(c, 0, 4, 0.66, '#fff3d9');
      } else if (last) {
        c.shape([[-34, -4], [-30, -28], [0, -38], [28, -28], [36, -6], [0, 2]], '#f2853b').shape([[-38, -8], [-40, -30], [-30, -25], [-20, -25], [-12, -32], [-12, -10], [-24, -2]], '#f2853b', { sharp: true });
        c.line([[-34, -15], [-31, -12], [-28, -15]], INK, 2.2).line([[-22, -15], [-19, -12], [-16, -15]], INK, 2.2).words('z', 18, -50 - step * 4, 24).words('z', 32, -68 - step * 4, 17);
      } else {
        cat(c, 0, 0, 1, '#f2853b');
        for (const y of [-26, -16]) c.line([[-20, y], [-10, y + 3]], '#a8481a', 3.4);
        if (level === 2) c.words('prrr', 34, -74, 19, '#e2453b', 0.2);
      }
      break;
    case 'gramophone': {
      const horn = last && branch === 1 ? '#8b5bc4' : level > 1 ? '#e2453b' : '#f7b51d';
      c.box(-30, -24, 60, 22, WOOD).oval(-4, -26, 25, 8, INK).oval(-4, -26, 7, 3, '#e2453b', { line: 0 });
      c.line([[20, -26], [24, -46], [12, -56]], INK, 6);
      const big = level > 1 ? 1.15 : 1;
      c.shape([[14, -52], [-14 * big, -84 * big], [6, -98 * big], [30 * big, -92 * big], [38 * big, -70]], horn);
      c.oval(8 * big, -82 * big, 14, 12, '#fff3d9', { line: 2.4 });
      for (let i = 0; i < level; i++) c.words(step ? '♪' : '♫', -26 + i * 6, -56 - i * 17, 24, ['#2f6fd0', '#e2453b', '#2f9e58'][i]);
    }
  }
}

/** What flies through the air. */
export function drawShot(pen: Pen, kind: ThingId): void {
  const c = new Crayon(pen, 61);
  if (kind === 'pies') pie(c, 0, 0, 1.1);
  else if (kind === 'trifle') c.shape([[-16, 2], [-10, -12], [4, -15], [16, -4], [12, 10], [-6, 13]], '#fffaf0').dot(-4, -4, 3.4, '#e2453b').dot(6, 2, 3.4, '#d6336c').dot(2, -8, 2.4, '#2f9e58');
  else if (kind === 'album') c.box(-13, -11, 26, 22, '#fff').box(-9, -8, 18, 13, '#7fb8e6', { line: 0 }).dot(0, -1, 4.5, '#f3c49a');
  else cat(c, 0, 18, 0.55, '#f2853b');
}

export function drawStuff(pen: Pen, what: Stuff): void {
  const c = new Crayon(pen, 71);
  switch (what) {
    case 'tree':
      c.box(-6, -14, 12, 14, WOOD);
      for (const [y, w] of [[-12, 38], [-38, 30], [-64, 21]] as const) c.shape([[-w, y], [0, y - 42], [w, y]], '#2f9e58', { sharp: true });
      c.dot(-14, -20, 4.5, '#e2453b').dot(12, -26, 4.5, '#f7b51d').dot(2, -46, 4.5, '#2f6fd0').dot(-5, -70, 4.5, '#e2453b').words('★', 0, -108, 34, '#f0a500');
      break;
    case 'table':
      table(c, '#9fc6ff');
      c.box(-10, -40, 14, 16, '#fff').oval(18, -28, 9, 6, '#f2853b');
      break;
    case 'plant':
      for (const [x, y] of [[-26, -52], [-12, -70], [8, -72], [26, -54]] as const) c.shape([[0, -24], [x - 7, y + 14], [x, y], [x + 8, y + 12]], '#57b86b');
      c.shape([[-18, -28], [18, -28], [13, 0], [-13, 0]], '#d9693b', { sharp: true });
      break;
    case 'piano':
      c.box(-42, -66, 84, 62, '#5a3a28').box(-42, -36, 84, 12, '#ffffff');
      for (let x = -34; x < 40; x += 11) c.box(x, -36, 4.5, 7, INK, { line: 0 });
      c.box(-16, -60, 30, 18, '#fff', { line: 2 });
      break;
    case 'bed':
      c.box(-40, -46, 80, 40, '#7fb8e6').box(-40, -64, 14, 62, WOOD).oval(-14, -46, 14, 8, '#fff').box(28, -46, 12, 44, WOOD);
      break;
    case 'bath':
      c.shape([[-42, -36], [42, -36], [34, -6], [-34, -6]], '#ffffff', { sharp: true }).words('🦆', 6, -46, 24);
      for (const [x, y, r] of [[-26, -40, 9], [-12, -44, 10], [26, -40, 9]] as const) c.oval(x, y, r, r, '#d8efff', { line: 2 });
      break;
    case 'sink':
      c.box(-38, -40, 76, 36, '#cbd3e3').box(-26, -46, 52, 10, '#ffffff').line([[0, -46], [0, -66], [14, -66], [14, -56]], INK, 5, true);
      break;
    case 'snowman':
      c.oval(0, -20, 26, 21, '#f3f8ff').oval(0, -56, 18, 17, '#f3f8ff').box(-13, -90, 26, 18, INK).box(-21, -74, 42, 5, INK).dot(-6, -60, 2.6).dot(6, -60, 2.6).shape([[0, -55], [22, -51], [0, -49]], '#f2853b', { sharp: true, line: 2 }).dot(0, -26, 3).dot(0, -15, 3);
      break;
    case 'pond':
      c.oval(0, -22, 44, 22, '#9fd4f5').line([[-22, -26], [-6, -20], [12, -28]], '#ffffff', 3).words('KEEP OFF', 0, -14, 15);
      break;
    case 'boxes':
      c.box(-36, -34, 44, 34, '#d9a870').box(10, -26, 28, 26, '#c99763').box(-24, -62, 38, 28, '#e2c08d').words('XMAS', -5, -48, 14);
      break;
    case 'telly':
      c.line([[-12, -70], [0, -56], [14, -74]], INK, 3, true).box(-38, -58, 76, 48, WOOD).box(-31, -52, 48, 36, '#bfe3ff').dot(27, -42, 4).dot(27, -28, 4).line([[-24, -10], [-28, 0]], INK, 4).line([[24, -10], [28, 0]], INK, 4);
      break;
    case 'clock':
      c.box(-17, -84, 34, 84, WOOD).shape([[-22, -82], [0, -104], [22, -82]], WOOD, { sharp: true }).oval(0, -66, 13, 13, '#fff').line([[0, -74], [0, -66], [7, -62]], INK, 2.6, true).line([[0, -44], [0, -24]], INK, 2.4).dot(0, -21, 6, '#f7b51d');
      break;
    case 'cake':
      table(c, '#ffffff');
      c.box(-24, -48, 48, 22, '#ffb3cd').box(-15, -66, 30, 18, '#fff3d9').dot(0, -71, 5, '#e2453b').line([[-24, -40], [-12, -34], [0, -40], [12, -34], [24, -40]], '#fff', 4);
  }
}
