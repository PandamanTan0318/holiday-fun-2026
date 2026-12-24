import { Easel, HIGH, WIDE, fade, type Point } from './easel';
import { has, holds, type State } from './world';

/** The same scatter every time. */
function scatter(seed: number, many: number, x: number, y: number, w: number, h: number): Point[] {
  let n = seed;
  const roll = (): number => {
    n = (n * 16807) % 2147483647;
    return n / 2147483647;
  };
  return Array.from({ length: many }, (): Point => [x + roll() * w, y + roll() * h]);
}

// ---------------------------------------------------------------- People. `x` is their middle and `y` is the floor.

interface Pose {
  /** Which way they face: 1 is right. */
  readonly way?: 1 | -1;
  readonly boots?: boolean;
  readonly hat?: boolean;
  readonly crown?: boolean;
}

function king(on: Easel, x: number, y: number, { way = 1, boots = false, hat = false, crown = true }: Pose = {}): void {
  const at = (points: readonly Point[]): Point[] => points.map(([u, v]) => [x + u * way, y + v]);
  if (boots) on.blob(at([[-15, -14], [-3, -14], [-2, -4], [3, 0], [-15, 1]]), 'k').blob(at([[2, -14], [13, -14], [14, -5], [22, 0], [2, 1]]), 'k').line(at([[4, -11], [12, -11]]), 'e');
  else on.blob(at([[-12, -5], [-2, -5], [2, 0], [-13, 1]]), 'm').blob(at([[4, -5], [12, -5], [18, 0], [3, 1]]), 'm').dotted(at([[-3, -4], [13, -4]]), 'y');
  // A dressing gown fit for a king.
  on.blob(at([[-14, -62], [2, -66], [15, -60], [23, -36], [22, -10], [0, -6], [-22, -9], [-24, -34]]), 'r');
  on.blob(at([[-14, -60], [-19, -44], [-23, -26], [-21, -10], [-10, -8], [-13, -34]]), 'rd4');
  on.poly(at([[4, -60], [11, -60], [13, -8], [5, -7]]), 'w').dotted(at([[7, -50], [10, -43], [7, -36], [10, -29], [7, -22], [11, -15]]), 'k');
  on.blob(at([[-23, -13], [0, -9], [23, -13], [22, -6], [0, -3], [-23, -6]]), 'w').dotted(at([[-15, -8], [-6, -6], [16, -8]]), 'k');
  on.line(at([[-21, -32], [4, -29], [22, -33]]), 'y', 2);
  on.blob(at([[-6, -56], [2, -56], [10, -38], [17, -33], [15, -27], [5, -29]]), 'rm3').oval(x + 17 * way, y - 30, 3.4, 3, 't');
  // Mostly beard.
  on.oval(x + 3 * way, y - 72, 11, 11, 't').blob(at([[-9, -74], [-5, -66], [4, -66], [14, -71], [14, -58], [5, -49], [-6, -56]]), 'w').blob(at([[-9, -82], [-10, -70], [-5, -66], [-5, -76]]), 'w');
  on.oval(x + 13 * way, y - 73, 3.4, 2.7, 'to4').rect(way > 0 ? x + 6 : x - 8, y - 78, 2, 3, 'k').line(at([[4, -81], [9, -80]]), 'w');
  on.line(at([[5, -65], [10, -66]]), 'r');
  if (hat) on.poly(at([[-9, -80], [-6, -95], [-1, -87], [4, -98], [8, -87], [14, -93], [14, -79]]), 'l').line(at([[-8, -82], [13, -81]]), 'g');
  else if (crown) on.poly(at([[-10, -80], [-12, -94], [-5, -87], [1, -98], [6, -88], [14, -93], [13, -79]]), 'y').line(at([[-9, -81], [12, -80]]), 'o', 2).dotted(at([[-12, -95], [1, -99], [14, -94], [-4, -83], [2, -83], [8, -83]]), 'r');
}

function page(on: Easel, x: number, y: number, way: 1 | -1 = 1, arms = false): void {
  const at = (points: readonly Point[]): Point[] => points.map(([u, v]) => [x + u * way, y + v]);
  on.rect(x - 5, y - 9, 4, 8, 'y').rect(x + 1, y - 9, 4, 8, 'y').blob(at([[-6, -2], [0, -2], [1, 1], [-7, 1]]), 'd').blob(at([[1, -2], [6, -2], [9, 1], [1, 1]]), 'd');
  on.poly(at([[-6, -25], [6, -25], [10, -7], [-10, -7]]), 'g').line(at([[-8, -14], [8, -14]]), 'y').blob(at([[-7, -26], [0, -23], [8, -26], [6, -21], [-6, -21]]), 'r');
  if (arms) on.line(at([[6, -21], [14, -17]]), 'g', 3).oval(x + 15 * way, y - 16, 2, 2, 't');
  on.oval(x + way, y - 32, 7, 7, 't').blob(at([[-7, -34], [-8, -28], [-4, -28], [-3, -35]]), 'h').rect(way > 0 ? x + 4 : x - 5, y - 33, 1, 2, 'k').oval(x + 8 * way, y - 31, 1.4, 1.2, 'o');
  on.blob(at([[-9, -35], [-6, -42], [4, -42], [9, -35], [0, -36]]), 'g').line(at([[-6, -41], [-15, -47]]), 'r', 2);
}
/** Seen from behind, going away. */
function pageBack(on: Easel, x: number, y: number): void {
  on.rect(x - 5, y - 9, 4, 9, 'y').rect(x + 1, y - 9, 4, 9, 'y').poly([[x - 6, y - 25], [x + 6, y - 25], [x + 10, y - 7], [x - 10, y - 7]], 'g').rect(x - 7, y - 26, 14, 4, 'r').rect(x + 2, y - 23, 3, 9, 'r');
  on.oval(x, y - 32, 7, 7, 'h').blob([[x - 9, y - 34], [x - 6, y - 42], [x + 5, y - 42], [x + 9, y - 34]], 'g').line([[x + 5, y - 41], [x + 13, y - 47]], 'r', 2);
}
function kingBack(on: Easel, x: number, y: number): void {
  on.blob([[x - 14, y - 12], [x - 2, y - 12], [x - 1, y], [x - 16, y + 1]], 'k').blob([[x + 2, y - 12], [x + 14, y - 12], [x + 16, y + 1], [x + 1, y]], 'k');
  on.blob([[x - 15, y - 60], [x, y - 66], [x + 15, y - 60], [x + 25, y - 32], [x + 23, y - 9], [x, y - 5], [x - 23, y - 9], [x - 25, y - 32]], 'r').blob([[x + 6, y - 60], [x + 15, y - 58], [x + 24, y - 32], [x + 22, y - 10], [x + 10, y - 8], [x + 14, y - 32]], 'rd4');
  on.line([[x - 6, y - 44], [x - 8, y - 14]], 'rd4').blob([[x - 23, y - 13], [x, y - 9], [x + 23, y - 13], [x + 22, y - 6], [x, y - 2], [x - 22, y - 6]], 'w').dotted([[x - 14, y - 7], [x - 3, y - 5], [x + 9, y - 6], [x + 17, y - 8]], 'k');
  on.blob([[x - 17, y - 58], [x, y - 53], [x + 17, y - 58], [x + 13, y - 66], [x - 13, y - 66]], 'w').dotted([[x - 9, y - 59], [x, y - 57], [x + 9, y - 60]], 'k');
  on.oval(x, y - 73, 11, 11, 'w').poly([[x - 12, y - 79], [x - 14, y - 93], [x - 6, y - 86], [x, y - 97], [x + 6, y - 86], [x + 14, y - 93], [x + 12, y - 79]], 'y').line([[x - 11, y - 80], [x + 11, y - 80]], 'o', 2);
}

function wolf(on: Easel, x: number, y: number, way: 1 | -1, glad: boolean, big = 1): void {
  const at = (points: readonly Point[]): Point[] => points.map(([u, v]) => [x + u * way * big, y + v * big]);
  if (glad) {
    on.blob(at([[-20, -4], [-32, -14], [-33, -24], [-26, -18], [-15, -8]]), 'f').blob(at([[-18, 0], [-20, -14], [-8, -30], [6, -34], [10, -18], [10, 0]]), 'e').blob(at([[4, -30], [12, -20], [12, 0], [4, 0]]), 'f');
    on.blob(at([[0, -44], [14, -46], [30, -36], [28, -32], [14, -30], [2, -30]]), 'e').poly(at([[2, -42], [2, -54], [10, -44]]), 'k').poly(at([[10, -44], [14, -54], [17, -42]]), 'e');
    on.line(at([[14, -33], [30, -36]]), 'h', 3).dotted(at([[29, -38], [30, -38], [29, -37]]), 'k').rect(x + 17 * way * big, y - 41 * big, 2, 2, 'y').blob(at([[17, -30], [22, -31], [21, -23], [18, -23]]), 'r').line(at([[-14, 0], [-2, 0]]), 'k').line(at([[6, 0], [14, 0]]), 'k');
    return;
  }
  on.line(at([[-22, -24], [-20, -10], [-24, 0]]), 'k', 4).line(at([[14, -18], [16, 0]]), 'k', 4).blob(at([[-24, -22], [-38, -34], [-44, -46], [-34, -40], [-20, -30]]), 'f');
  on.blob(at([[-28, -28], [-16, -36], [4, -30], [20, -24], [18, -12], [0, -12], [-18, -14], [-28, -16]]), 'e').line(at([[-12, -20], [-14, -8], [-10, 0]]), 'e', 5).line(at([[8, -16], [6, 0]]), 'e', 5).blob(at([[-24, -28], [-14, -36], [6, -31], [0, -28]]), 'k');
  on.blob(at([[14, -26], [26, -28], [42, -16], [40, -12], [26, -12], [14, -14]]), 'e').poly(at([[18, -26], [18, -37], [25, -28]]), 'k').poly(at([[25, -28], [30, -37], [32, -25]]), 'e').rect(x + 30 * way * big, y - 22 * big, 2, 2, 'y').dotted(at([[41, -17], [42, -17], [41, -16], [42, -16]]), 'k').line(at([[30, -13], [40, -13]]), 'w');
}

/** Curled up, on a cushion or not. */
function cat(on: Easel, x: number, y: number, cushion: boolean): void {
  if (cushion) on.blob([[x - 21, y - 3], [x, y - 7], [x + 21, y - 3], [x + 19, y + 5], [x, y + 6], [x - 19, y + 5]], 'm').line([[x - 17, y + 3], [x, y + 5], [x + 17, y + 3]], 'p');
  on.blob([[x - 12, y - 3], [x - 8, y - 14], [x + 4, y - 16], [x + 15, y - 10], [x + 16, y - 1], [x, y + 1]], 'o');
  for (const [u, v] of [[0, -16], [5, -15], [10, -13]] as const) on.line([[x + u, y + v], [x + u + 2, y + v + 7]], 'h', 2);
  on.blob([[x + 16, y - 4], [x + 8, y + 1], [x - 6, y + 2], [x - 6, y - 1], [x + 6, y - 2]], 'h').oval(x - 5, y, 3, 2, 'w');
  on.poly([[x - 20, y - 8], [x - 20, y - 18], [x - 13, y - 12]], 'h').poly([[x - 12, y - 12], [x - 5, y - 18], [x - 5, y - 8]], 'h').oval(x - 12.5, y - 7, 8, 6.5, 'o').oval(x - 12.5, y - 4, 4, 3, 'w').line([[x - 18, y - 8], [x - 16, y - 7], [x - 14, y - 8]], 'k').line([[x - 11, y - 8], [x - 9, y - 7], [x - 7, y - 8]], 'k').dotted([[x - 13, y - 5], [x - 12, y - 5]], 'r');
}

// ---------------------------------------------------------------- Places

function sky(on: Easel, seed: number, down: number): void {
  on.rect(0, 0, WIDE, down, fade('knnb', 0, down)).dotted(scatter(seed, 46, 0, 0, WIDE, down * 0.7), 'c').dotted(scatter(seed + 9, 16, 0, 0, WIDE, down * 0.6), '4');
}
function moon(on: Easel, x: number, y: number, r = 11): void {
  on.glow(x, y, r * 3.4, 'c', 6).oval(x, y, r, r, 'w').oval(x + 3, y - 2, 2.4, 2, 's').oval(x - 4, y + 3, 1.8, 1.5, 's');
}
function wall(on: Easel, dark: string, light: string, seed: number, down = 104): void {
  on.rect(0, 0, WIDE, down, `${dark}${light}2`);
  for (const [x, y] of scatter(seed, 26, -8, 0, WIDE, down - 8)) {
    const [u, v] = [Math.round(x / 22) * 22 + (Math.round(y / 11) % 2) * 11, Math.round(y / 11) * 11];
    on.rect(u, v, 20, 9, `${dark}${light}4`);
  }
}
function floor(on: Easel, from: number, a: string, b: string): void {
  on.rect(0, from, WIDE, HIGH - from, a);
  for (let i = -6; i <= 6; i++) on.line([[160 + i * 24, from], [160 + i * 62, HIGH]], b);
  for (const y of [from + 1, from + 9, from + 21]) on.line([[0, y], [WIDE, y]], b);
}
function flame(on: Easel, x: number, y: number, size: number): void {
  const at = (k: number, points: readonly Point[]): Point[] => points.map(([u, v]) => [x + u * size * k, y + v * size * k]);
  const shape: Point[] = [[-0.6, 0], [-0.7, -0.6], [-0.25, -1.1], [-0.1, -2], [0.35, -1.2], [0.7, -0.6], [0.5, 0]];
  on.blob(at(1, shape), '2').blob(at(0.68, shape), '1').blob(at(0.36, shape), '3');
}
function candle(on: Easel, x: number, y: number, tall: number): void {
  on.rect(x - 2, y - tall, 5, tall, 'sw5').line([[x + 2, y - tall], [x + 2, y - 1]], 'f').line([[x, y - tall - 2], [x, y - tall]], 'k');
  flame(on, x + 0.5, y - tall - 1, 3.4);
}
function hills(on: Easel, y: number): void {
  on.blob([[-30, 150], [-20, y + 6], [50, y - 8], [130, y + 4], [210, y - 6], [290, y + 5], [350, y - 4], [350, 150]], 'sc4');
}
function pine(on: Easel, x: number, y: number, tall: number, snowy = true): void {
  on.rect(x - 1.5, y - 4, 3, 5, 'd');
  for (let i = 0; i < 4; i++) {
    const top = y - tall + i * tall * 0.2;
    const wide = tall * (0.13 + i * 0.085);
    on.poly([[x, top], [x + wide, top + tall * 0.33], [x - wide, top + tall * 0.33]], i % 2 ? 'gk4' : 'gk2');
    if (snowy) on.poly([[x, top], [x + wide * 0.5, top + tall * 0.16], [x + 1, top + tall * 0.12], [x - wide * 0.55, top + tall * 0.18]], 'w');
  }
}
function prints(on: Easel, points: readonly (readonly [number, number, number])[]): void {
  for (const [x, y, r] of points) on.oval(x, y, r, r * 0.42, 'cb4').oval(x, y + r * 0.1, r * 0.72, r * 0.26, 'oy4').line([[x - 1, y - r * 0.5], [x + 1, y - r * 0.9], [x - 1, y - r * 1.4]], 'w');
}

const DRAW: Readonly<Record<State['at'], (on: Easel, state: State) => void>> = {
  solar(on, state) {
    wall(on, 'd', 'p', 11);
    floor(on, 104, 'hd4', 'd');
    // The window, and all of the night in it.
    on.poly([[118, 98], [118, 36], [126, 18], [145, 7], [164, 18], [172, 36], [172, 98]], 'e').poly([[123, 94], [123, 38], [130, 22], [145, 12], [160, 22], [167, 38], [167, 94]], fade('knb', 10, 80));
    on.dotted(scatter(5, 16, 126, 22, 38, 34), '4').oval(153, 34, 5, 5, 'w').blob([[123, 72], [138, 64], [152, 70], [167, 62], [167, 94], [123, 94]], 'sw5');
    if (!has(state, 'open')) on.line([[139, 80], [139, 84]], 'k', 2).line([[141, 82], [145, 84]], 'h');
    on.poly([[149, 66], [154, 62], [159, 66]], 'k').rect(151, 66, 6, 4, 'k').line([[145, 10], [145, 94]], 'e', 2).line([[123, 46], [167, 46]], 'e', 2);
    on.rect(112, 94, 66, 11, 'f').line([[112, 94], [178, 94]], 's');
    const bare = holds(state, 'cushion') || state.gone.includes('cushion');
    if (!bare) on.blob([[120, 92], [136, 85], [152, 92], [150, 97], [122, 97]], 'm').line([[122, 94], [136, 96], [150, 94]], 'p');
    else if (!holds(state, 'penny') && !state.gone.includes('penny')) on.oval(134, 93, 3, 1.6, 'y');
    // The tapestry, with the dragon.
    on.rect(14, 14, 70, 58, 'm').rect(18, 18, 62, 50, 'gd3').line([[10, 13], [88, 13]], 'y', 3).blob([[26, 58], [34, 40], [48, 36], [58, 26], [66, 30], [58, 38], [56, 52], [42, 60]], 'l').poly([[40, 40], [36, 22], [54, 34]], 'g').dotted([[61, 29], [62, 29]], 'r').rect(70, 48, 4, 12, 'r').oval(72, 45, 2.5, 2.5, 't').rect(70, 41, 5, 2, 'y');
    for (let x = 16; x < 84; x += 5) on.line([[x, 72], [x, 76]], 'y');
    // The fire.
    on.rect(230, 40, 84, 66, 'e').poly([[226, 40], [240, 0], [306, 0], [318, 40]], 'ed4').rect(224, 38, 96, 6, 'f').poly([[244, 106], [244, 66], [254, 54], [290, 54], [300, 66], [300, 106]], 'k').rect(252, 98, 40, 5, 'h');
    flame(on, 264, 99, 11);
    flame(on, 281, 99, 8);
    on.glow(272, 104, 74, 'o', 3, 0.5);
    if (!has(state, 'out')) {
      king(on, 190, 128, { way: -1, boots: has(state, 'bootsOn') });
      page(on, 92, 130, 1);
    } else page(on, 150, 130, -1);
  },

  battlements(on, state) {
    sky(on, 21, 100);
    moon(on, 262, 28, 13);
    on.blob([[-20, 110], [20, 66], [70, 44], [104, 62], [150, 50], [190, 72], [250, 62], [340, 80], [340, 150], [-20, 150]], 'cb4').poly([[52, 54], [70, 42], [84, 53], [74, 51], [68, 56], [62, 50]], 'w');
    hills(on, 82);
    for (let i = 0; i < 12; i++) pine(on, 22 + i * 9, 86 + (i % 3) * 2, 13, false);
    on.poly([[128, 82], [134, 77], [140, 82]], 'w').rect(130, 82, 8, 5, 'd').rect(133, 83, 2, 2, 'y');
    if (!has(state, 'open')) on.line([[160, 92], [160, 95]], 'k', 2);
    on.rect(0, 108, WIDE, 40, 'ep4');
    for (let x = -6; x < WIDE; x += 54) on.rect(x, 90, 34, 20, 'e').blob([[x - 2, 91], [x + 8, 85], [x + 24, 85], [x + 36, 91], [x + 17, 93]], 'w');
    on.blob([[-10, 112], [60, 106], [140, 111], [230, 106], [330, 111], [330, 118], [-10, 118]], 'w');
    on.line([[40, 104], [40, 10]], 'h', 2).poly([[42, 12], [58, 17], [72, 10], [90, 18], [88, 38], [72, 31], [58, 38], [42, 34]], 'r').blob([[56, 30], [54, 22], [62, 18], [70, 20], [72, 28], [64, 26]], 'y').line([[58, 38], [58, 43]], 's').line([[72, 31], [72, 37]], 's').line([[88, 38], [88, 44]], 's');
    for (const [x, long] of [[100, 9], [106, 14], [112, 7], [206, 12], [213, 8]] as const) on.poly([[x - 2, 110], [x + 3, 110], [x, 110 + long]], 's');
    if (!state.gone.includes('boots') && !holds(state, 'boots')) {
      on.blob([[180, 96], [196, 96], [197, 114], [212, 118], [212, 126], [181, 126]], 'd').blob([[214, 94], [230, 94], [231, 113], [247, 117], [247, 126], [214, 126]], 'd').blob([[178, 97], [188, 90], [198, 97]], 'w').blob([[212, 95], [222, 88], [232, 95]], 'w').blob([[196, 117], [204, 113], [213, 119]], 'w').blob([[230, 116], [239, 112], [248, 118]], 'w').line([[181, 104], [196, 104]], 'h', 2).line([[214, 102], [230, 102]], 'h', 2).oval(188, 95, 4, 3.5, 'o');
    }
    page(on, 150, 132, 1);
    if (has(state, 'out')) king(on, 262, 136, { way: -1, boots: true });
  },

  hall(on, state) {
    wall(on, 'd', 'h', 31, 96);
    for (const x of [40, 160, 280]) on.poly([[x - 60, 0], [x, 0], [x, 8], [x - 30, 20], [x - 56, 60], [x - 60, 60]], 'dk4').poly([[x + 60, 0], [x, 0], [x, 8], [x + 30, 20], [x + 56, 60], [x + 60, 60]], 'dk4');
    for (const [x, ink] of [[70, 'r'], [130, 'g'], [190, 'b'], [250, 'm']] as const) on.poly([[x - 11, 6], [x + 11, 6], [x + 11, 40], [x, 50], [x - 11, 40]], ink).oval(x, 23, 5, 5, 'y');
    floor(on, 96, 'hd5', 'd');
    // The table, going on for ever.
    const wobbly = holds(state, 'letters');
    const dip = wobbly ? 5 : 0;
    on.poly([[20, 84], [246, 84 + dip], [262, 94 + dip], [8, 94]], 'h').poly([[8, 94], [262, 94 + dip], [262, 99 + dip], [8, 99]], 'd').rect(24, 99, 6, 26, 'd').rect(240, 99 + dip, 6, 25 - dip, 'd');
    if (!wobbly && !state.gone.includes('letters')) on.poly([[234, 120], [252, 119], [253, 126], [235, 127]], 'w').line([[235, 122], [252, 121]], 'f').line([[235, 124], [252, 123]], 'f');
    for (const [x, ink, hair] of [[44, 'b', 'y'], [98, 'w', 'f'], [146, 'g', 'h'], [204, 'm', 'd']] as const) {
      on.blob([[x - 17, 86], [x - 12, 72], [x, 69], [x + 13, 73], [x + 18, 86]], ink).oval(x + 6, 78, 7.5, 7, 't').blob([[x - 1, 78], [x + 1, 70], [x + 10, 70], [x + 13, 75], [x + 5, 75]], hair).line([[x + 7, 79], [x + 10, 79]], 'k');
    }
    on.poly([[86, 74], [98, 56], [108, 73]], 'w').line([[98, 58], [98, 72]], 'y').line([[92, 67], [104, 67]], 'y');
    on.oval(70, 87, 10, 3, 'f').blob([[62, 86], [66, 79], [76, 80], [79, 86]], 'ho5').oval(124, 88, 8, 2.6, 'f').oval(122, 85, 3, 3, 'r').oval(127, 85, 3, 3, 'l').oval(wobbly ? 236 : 178, 87 + dip, 3, 4, 'l').line([[wobbly ? 236 : 178, 82 + dip], [wobbly ? 237 : 179, 80 + dip]], 'h');
    candle(on, 170, 86, 12);
    candle(on, 26, 86, 9);
    // The minstrel.
    on.poly([[26, 108], [40, 108], [44, 130], [22, 130]], 'p').rect(26, 128, 5, 8, 'y').rect(35, 128, 5, 8, 'r').oval(33, 101, 6.5, 6.5, 't').blob([[24, 98], [30, 91], [42, 95], [42, 98]], 'r').line([[38, 93], [46, 84]], 'y', 2).line([[36, 102], [38, 102]], 'k').oval(34, 118, 8, 6, 'h').line([[40, 116], [56, 106]], 'h', 3).oval(33, 118, 2, 2, 'k');
    // Boleslav, who has a chair to himself.
    on.rect(272, 58, 40, 60, 'd').poly([[270, 60], [292, 46], [314, 60]], 'd').blob([[270, 128], [272, 96], [282, 86], [302, 86], [312, 97], [314, 128]], 'b').oval(290, 80, 9, 9, 't').blob([[281, 80], [283, 70], [295, 68], [301, 76], [298, 88], [297, 78]], 'k').blob([[282, 84], [290, 87], [298, 84], [294, 94], [286, 94]], 'k');
    if (has(state, 'hugging')) {
      on.line([[284, 81], [287, 82]], 'k').line([[291, 82], [294, 81]], 'k').line([[286, 87], [291, 87]], 'r');
      cat(on, 290, 114, true);
      on.line([[274, 104], [282, 116]], 'bn4', 5).line([[312, 104], [303, 116]], 'bn4', 5);
    } else {
      on.line([[283, 77], [288, 79]], 'k', 2).line([[291, 79], [296, 77]], 'k', 2).blob([[284, 122], [281, 108], [287, 100], [287, 94], [297, 94], [297, 100], [303, 108], [300, 122]], 'h').line([[285, 106], [299, 106]], 'o').line([[274, 104], [288, 112], [300, 110]], 'bn4', 5);
    }
    page(on, 118, 134, 1);
    if (has(state, 'out')) king(on, 74, 136, { boots: true });
  },

  kitchen(on, state) {
    wall(on, 'd', 'h', 44, 100);
    floor(on, 100, 'hd3', 'd');
    // The range.
    on.poly([[8, 100], [8, 46], [20, 30], [92, 30], [104, 46], [104, 100]], 'e').poly([[20, 100], [20, 60], [30, 48], [82, 48], [92, 60], [92, 100]], 'k');
    flame(on, 42, 98, 12);
    flame(on, 58, 98, 16);
    flame(on, 74, 98, 11);
    on.blob([[40, 66], [44, 60], [70, 60], [74, 66], [70, 80], [44, 80]], 'ke4').line([[42, 62], [57, 44], [72, 62]], 'e').glow(57, 92, 80, 'o', 4, 0.6);
    for (const [x, long] of [[118, 14], [130, 10], [142, 18], [156, 12]] as const) on.line([[x, 0], [x, long]], 'f').oval(x, long + 6, 5, 6, x % 4 ? 'o' : 'f');
    on.line([[112, 4], [260, 4]], 'f', 2);
    for (const [x, ink] of [[176, 'l'], [186, 'g'], [246, 'r']] as const) on.blob([[x - 4, 6], [x + 4, 6], [x + 6, 22], [x, 27], [x - 6, 22]], ink);
    // One last pie.
    on.rect(196, 58, 100, 4, 'h');
    if (!holds(state, 'pie') && !state.gone.includes('pie')) on.poly([[212, 58], [208, 46], [272, 46], [268, 58]], 'f').blob([[205, 47], [222, 36], [240, 33], [258, 36], [275, 47], [240, 50]], 'yo4').poly([[233, 42], [232, 36], [236, 39], [240, 34], [244, 39], [248, 36], [247, 42]], 'h').line([[240, 32], [238, 26], [242, 22], [239, 17]], 'w');
    // The washing up.
    for (const [x, many] of [[122, 11], [146, 17], [280, 14], [302, 9]] as const) for (let i = 0; i < many; i++) on.oval(x + ((i * 5) % 3) - 1, 118 - i * 3.4, 12, 3.2, i % 2 ? 'w' : 'f');
    // The cook.
    const glad = has(state, 'thanked');
    on.blob([[196, 132], [198, 100], [208, 88], [232, 88], [242, 100], [246, 132]], 'b').blob([[206, 132], [208, 102], [232, 102], [236, 132]], 'w').oval(220, 78, 12, 11, 't').blob([[206, 72], [204, 60], [214, 52], [230, 53], [236, 62], [233, 72], [220, 68]], 'w').oval(212, 82, 3, 2, 'or4').oval(228, 82, 3, 2, 'or4');
    if (glad) on.line([[213, 77], [215, 76], [217, 77]], 'k').line([[223, 77], [225, 76], [227, 77]], 'k').line([[215, 83], [220, 86], [225, 83]], 'r');
    else on.line([[213, 77], [217, 78]], 'k').line([[223, 78], [227, 77]], 'k').line([[216, 86], [220, 84], [224, 86]], 'r').line([[200, 104], [206, 92], [212, 88]], 'b', 4).oval(212, 88, 3, 3, 't');
    page(on, 172, 136, 1);
    if (has(state, 'out')) king(on, 92, 137, { boots: true });
  },

  cellar(on, state) {
    if (!has(state, 'light')) {
      on.rect(0, 0, WIDE, HIGH, 'k').poly([[20, 0], [70, 0], [96, 34], [58, 34]], 'kn4').line([[30, 10], [78, 10]], 'n').line([[44, 22], [88, 22]], 'n').dotted([[206, 92], [210, 92]], 'y');
      return;
    }
    wall(on, 'k', 'p', 51, 108);
    floor(on, 108, 'dk5', 'k');
    on.poly([[0, 0], [54, 0], [54, 12], [40, 12], [40, 26], [26, 26], [26, 40], [12, 40], [12, 54], [0, 54]], 'e');
    on.poly([[0, 46], [40, 14], [160, 2], [280, 14], [320, 46], [320, 0], [0, 0]], 'k');
    // FOR BEST.
    on.oval(210, 72, 66, 50, 'd').oval(206, 72, 60, 48, 'h').oval(206, 72, 52, 41, 'hd3');
    for (const x of [172, 189, 206, 223, 240]) on.line([[x, 72 - Math.sqrt(1 - ((x - 206) / 52) ** 2) * 41], [x, 72 + Math.sqrt(1 - ((x - 206) / 52) ** 2) * 41]], 'd');
    on.poly([[180, 46], [234, 46], [234, 62], [180, 62]], 'y').line([[186, 50], [188, 57], [191, 52], [194, 57], [196, 50]], 'k').line([[201, 50], [201, 57]], 'k').line([[207, 57], [207, 50], [213, 57], [213, 50]], 'k').line([[224, 50], [218, 50], [218, 57], [224, 57]], 'k').line([[218, 53], [222, 53]], 'k').rect(150, 116, 24, 10, 'd').rect(240, 116, 24, 10, 'd');
    on.rect(203, 96, 6, 12, 'f').rect(198, 92, 16, 4, 'f').rect(194, 100, 10, 4, 'f').rect(194, 100, 4, 8, 'f');
    if (!has(state, 'thawed')) for (const [x, long] of [[195, 10], [199, 15], [204, 19], [209, 12], [213, 7]] as const) on.poly([[x - 2, 102], [x + 3, 102], [x, 104 + long]], 'sw5');
    else on.line([[196, 110], [196, 118]], 'r').oval(196, 124, 8, 2, 'r');
    on.oval(276, 127, 7, 5, 'f').oval(282, 123, 4, 3.6, 'f').oval(280, 119, 2.4, 2.4, 'm').line([[269, 129], [258, 131], [252, 127]], 'm').dotted([[284, 122]], 'k').rect(284, 126, 3, 2, 'y');
    page(on, 118, 134, 1, true);
    candle(on, 134, 117, 8);
    on.glow(134, 104, 92, 'o', 4, 0.8);
    if (has(state, 'out')) king(on, 72, 137, { boots: true });
  },

  chapel(on, state) {
    wall(on, 'n', 'e', 61, 104);
    floor(on, 104, 'en4', 'n');
    for (const x of [70, 250]) {
      on.poly([[x - 26, 84], [x - 26, 34], [x - 14, 14], [x, 5], [x + 14, 14], [x + 26, 34], [x + 26, 84]], 'k');
      const inks = ['r', 'b', 'y', 'g', 'm', 'c', 'o', 'b', 'r', 'g', 'y', 'm'];
      for (let i = 0; i < 12; i++) on.rect(x - 22 + (i % 3) * 15, 30 + Math.floor(i / 3) * 13, 13, 11, `${inks[(i + (x > 100 ? 5 : 0)) % 12]}w1`);
      on.poly([[x - 20, 28], [x, 9], [x + 20, 28]], 'cb3').oval(x, 21, 4, 4, 'y');
    }
    // Saint Stephen, with his stones.
    on.rect(136, 100, 48, 20, 'e').rect(132, 96, 56, 5, 'f').poly([[132, 96], [132, 28], [146, 10], [160, 4], [174, 10], [188, 28], [188, 96]], 'nk4');
    on.blob([[146, 96], [148, 58], [153, 46], [167, 46], [172, 58], [174, 96]], 'f').poly([[150, 60], [170, 60], [174, 90], [146, 90]], 'sf4').line([[160, 52], [160, 90]], 'e').oval(160, 36, 12, 12, 'y').oval(160, 38, 7.5, 8, 'f').blob([[152, 36], [153, 29], [167, 29], [168, 36], [160, 33]], 'e').dotted([[157, 38], [163, 38]], 'k').line([[158, 43], [162, 43]], 'e').oval(151, 66, 4, 3.4, 'e').oval(157, 68, 4, 3.4, 'e').rect(142, 105, 36, 9, 'y').line([[146, 109], [174, 109]], 'h', 2);
    if (!has(state, 'light')) {
      candle(on, 196, 100, 16);
      on.glow(197, 80, 66, 'o', 5);
    }
    candle(on, 122, 100, 5);
    on.rect(276, 96, 22, 26, 'h').rect(274, 92, 26, 5, 'd').rect(282, 93, 10, 2, 'k').oval(287, 93, 2.6, 2, 'y').rect(280, 104, 14, 3, 'y');
    page(on, 226, 132, -1);
    if (has(state, 'out')) king(on, 88, 136, { boots: true });
  },

  courtyard(on, state) {
    sky(on, 71, 80);
    moon(on, 60, 22);
    on.rect(0, 40, WIDE, 64, 'ep3');
    for (let x = 0; x < WIDE; x += 26) on.rect(x, 32, 15, 9, 'ep3').rect(x, 31, 15, 2, 'w');
    on.rect(110, 10, 100, 94, 'e').poly([[104, 10], [160, -26], [216, 10]], 'w').poly([[142, 104], [142, 70], [150, 58], [160, 54], [170, 58], [178, 70], [178, 104]], 'd').line([[160, 56], [160, 104]], 'k').rect(120, 26, 11, 18, 'y').rect(189, 26, 11, 18, 'y').line([[125, 26], [125, 44]], 'd').line([[194, 26], [194, 44]], 'd').rect(154, 20, 11, 20, has(state, 'out') ? 'o' : 'y');
    if (!has(state, 'out')) on.oval(159, 33, 3.5, 4, 'k').poly([[156, 30], [156, 26], [159, 28], [162, 26], [162, 30]], 'k');
    // The shed on one side and the gate on the other.
    on.rect(256, 66, 60, 44, 'hd4').poly([[248, 68], [286, 44], [326, 68]], 'w').rect(276, 78, 18, 32, 'k').poly([[14, 106], [14, 74], [24, 60], [40, 60], [50, 74], [50, 106]], 'k');
    for (let x = 18; x < 50; x += 7) on.line([[x, 64], [x, 106]], 'f');
    on.blob([[-20, 150], [-20, 108], [30, 100], [110, 106], [180, 101], [260, 108], [340, 102], [340, 150]], 'w').blob([[-20, 150], [-10, 128], [90, 120], [200, 130], [340, 120], [340, 150]], 'sw4').blob([[-10, 112], [4, 88], [18, 92], [36, 112]], 's');
    if (has(state, 'out')) {
      prints(on, [[172, 111, 5], [186, 117, 6], [174, 124, 7]]);
      king(on, 218, 134, { way: -1, boots: true });
    } else on.oval(222, 118, 15, 13, 'w').oval(222, 119, 14, 11, 'sw6').oval(222, 98, 10, 9.5, 'w').dotted([[218, 96], [225, 96], [221, 113], [221, 119]], 'k').poly([[221, 99], [212, 101], [221, 101]], 'o').poly([[213, 91], [211, 80], [217, 85], [222, 78], [227, 85], [233, 80], [231, 91]], 'y').line([[213, 106], [222, 109], [231, 106]], 'r', 3).line([[228, 107], [231, 117]], 'r', 3);
    page(on, 116, 132, 1);
  },

  woodshed(on, state) {
    on.rect(0, 0, WIDE, 106, 'dk3');
    for (let x = 0; x < WIDE; x += 24) on.line([[x, 0], [x, 106]], 'k', 2).line([[x + 13, 6], [x + 13, 40]], 'h');
    on.rect(210, 14, 74, 92, 'n').rect(210, 14, 74, 60, fade('nb', 14, 76)).dotted(scatter(81, 14, 212, 16, 70, 44), '4').blob([[210, 84], [240, 74], [284, 82], [284, 106], [210, 106]], 'w').line([[210, 14], [284, 14], [284, 106]], 'h', 4).line([[210, 14], [210, 106]], 'h', 4);
    on.rect(0, 106, WIDE, 40, 'hd5').dotted(scatter(82, 120, 0, 108, WIDE, 30), 'yh4');
    const here = !holds(state, 'logs') && !state.gone.includes('logs');
    if (here)
      for (const [row, many] of [[0, 7], [1, 6], [2, 5], [3, 4]] as const)
        for (let i = 0; i < many; i++) on.oval(38 + row * 10 + i * 20, 116 - row * 16, 10, 8.6, 'd').oval(38 + row * 10 + i * 20, 116 - row * 16, 8, 6.8, 't').oval(38 + row * 10 + i * 20, 116 - row * 16, 4.6, 3.8, 'to4').oval(38 + row * 10 + i * 20, 116 - row * 16, 1.6, 1.4, 'h');
    if (!holds(state, 'cat') && !has(state, 'hugging')) cat(on, has(state, 'cushioned') ? 196 : 98, has(state, 'cushioned') ? 124 : 58, has(state, 'cushioned'));
    on.line([[298, 118], [306, 60]], 'h', 3).line([[300, 58], [313, 60]], 'h', 3).blob([[288, 112], [306, 114], [304, 134], [294, 137], [286, 130]], 'f').blob([[299, 56], [301, 46], [308, 43], [315, 48], [319, 56], [308, 58]], 'h').blob([[299, 54], [301, 47], [307, 49], [307, 57]], 'or5').dotted([[304, 47]], 'k').poly([[300, 47], [296, 48], [300, 49]], 'y');
    page(on, 236, 134, -1);
    if (has(state, 'out')) king(on, 270, 137, { way: -1, boots: true });
  },

  gate(on, state) {
    sky(on, 91, 60);
    on.rect(0, 8, WIDE, 110, 'ep4');
    for (const [x, y] of scatter(92, 30, 0, 14, WIDE, 90)) on.rect(Math.round(x / 24) * 24, Math.round(y / 12) * 12, 21, 9, 'ep2');
    for (let x = -4; x < WIDE; x += 32) on.rect(x, 0, 20, 10, 'ep4').rect(x, -1, 20, 3, 'w');
    on.poly([[92, 118], [92, 50], [106, 28], [134, 16], [162, 16], [190, 28], [204, 50], [204, 118]], 'k');
    if (has(state, 'open')) {
      on.poly([[100, 116], [100, 53], [112, 34], [136, 23], [160, 23], [184, 34], [196, 53], [196, 116]], fade('knb', 20, 90)).dotted(scatter(93, 22, 104, 30, 88, 40), '4').blob([[100, 92], [130, 84], [170, 90], [196, 82], [196, 118], [100, 118]], 'w').poly([[92, 118], [92, 50], [78, 44], [78, 122]], 'h').poly([[204, 118], [204, 50], [218, 44], [218, 122]], 'h');
    } else {
      on.poly([[98, 116], [98, 52], [110, 33], [136, 21], [160, 21], [186, 33], [198, 52], [198, 116]], 'h').line([[148, 21], [148, 116]], 'k', 2);
      for (const x of [111, 124, 136, 161, 173, 186]) on.line([[x, 34], [x, 116]], 'd');
      for (const y of [48, 78, 104]) on.line([[98, y], [198, y]], 'e', 3).dotted([[104, y], [118, y], [131, y], [166, y], [180, y], [192, y]], 'w');
      on.rect(120, 88, 56, 7, 'd');
    }
    on.rect(0, 116, WIDE, 30, 'sc3').blob([[-20, 150], [-10, 122], [100, 118], [220, 123], [340, 117], [340, 150]], 'w');
    // The porter.
    const x = has(state, 'open') ? 246 : 182;
    on.blob([[x - 14, 128], [x - 13, 100], [x - 8, 90], [x + 9, 90], [x + 14, 100], [x + 16, 128]], 'b').line([[x, 92], [x, 126]], 'n').rect(x - 12, 126, 10, 5, 'k').rect(x + 3, 126, 10, 5, 'k').oval(x, 82, 9, 9, 't').blob([[x - 11, 78], [x - 8, 68], [x + 8, 68], [x + 11, 78]], 'e').line([[x - 12, 78], [x + 12, 78]], 'f', 2).blob([[x - 14, 86], [x - 5, 83], [x, 85], [x + 5, 83], [x + 14, 86], [x + 5, 89], [x - 5, 89]], 'h').dotted([[x - 4, 81], [x + 4, 81]], 'k').line([[x + 12, 98], [x + 22, 104]], 'b', 4).line([[x + 23, 102], [x + 23, 108]], 'k').rect(x + 18, 108, 11, 13, 'k').rect(x + 20, 110, 7, 9, '1');
    on.glow(x + 23, 114, 44, 'o', 4);
    page(on, has(state, 'open') ? 150 : 116, 134, 1);
    if (has(state, 'out')) king(on, 62, 136, { boots: true });
  },

  deep(on, state) {
    sky(on, 101, 90);
    moon(on, 268, 26);
    hills(on, 70);
    on.blob([[-20, 150], [-20, 60], [30, 46], [90, 62], [128, 96], [136, 150]], 'w').blob([[340, 150], [340, 52], [290, 42], [230, 60], [192, 96], [184, 150]], 'w').blob([[-20, 150], [-20, 92], [40, 84], [100, 104], [124, 150]], 'sw5').blob([[340, 150], [340, 88], [280, 82], [216, 106], [198, 150]], 'sw5');
    on.poly([[128, 94], [192, 94], [212, 150], [108, 150]], 'sc4');
    prints(on, [[153, 100, 4], [166, 105, 5], [151, 112, 7], [168, 121, 9], [148, 133, 12]]);
    kingBack(on, 162, 98);
    if (has(state, 'treading')) pageBack(on, 168, 132);
    else on.oval(70, 108, 7, 7, 'h').blob([[60, 106], [64, 98], [76, 98], [80, 106]], 'g').line([[75, 99], [84, 93]], 'r', 2).blob([[50, 112], [70, 108], [92, 113], [92, 124], [50, 124]], 'sw5');
  },

  crisp(on, state) {
    sky(on, 111, 88);
    moon(on, 46, 24);
    hills(on, 76);
    on.blob([[-20, 150], [-20, 92], [80, 86], [180, 92], [340, 84], [340, 150]], 'w');
    // The crust, with cracks in it.
    for (const [x, y] of scatter(112, 22, 0, 98, WIDE, 38)) on.line([[x, y], [x + 7, y + 2], [x + 12, y - 1], [x + 19, y + 1]], 'c');
    prints(on, [[52, 126, 9], [78, 120, 8]]);
    king(on, 60, 136, { boots: true });
    page(on, 118, 134, 1, has(state, 'wolf'));
    if (has(state, 'wolf')) wolf(on, 176, 134, -1, true, 1.1);
    else {
      on.glow(238, 112, 60, 'c', 3, 0.4);
      wolf(on, 236, 126, -1, false, 1.35);
    }
  },

  even(on, state) {
    on.rect(0, 0, WIDE, 64, fade('nbcs', 0, 64)).dotted(scatter(121, 30, 0, 0, WIDE, 34), '4').rect(0, 62, WIDE, 80, 'w').rect(0, 60, WIDE, 4, 'sw5');
    on.poly([[272, 61], [272, 54], [276, 54], [276, 50], [279, 47], [282, 50], [282, 54], [286, 54], [286, 61]], 'b').dotted([[279, 52], [279, 53], [280, 52], [280, 53]], 'y').glow(279, 53, 10, 'y', 3);
    if (has(state, 'twigs')) for (const [x, y, s] of [[136, 118, 9], [104, 106, 7], [120, 95, 6], [92, 87, 5], [104, 80, 4], [84, 75, 3], [90, 70, 2]] as const) on.line([[x - s, y + s * 0.3], [x + s, y - s * 0.3]], 'h', s > 5 ? 2 : 1).line([[x, y], [x + s * 0.5, y - s * 0.7]], 'h').line([[x - s, y + s * 0.5], [x + s, y]], 's');
    prints(on, [[262, 108, 7], [240, 116, 9]]);
    king(on, 222, 134, { way: -1, boots: true });
    page(on, 172, 134, -1);
    wolf(on, 282, 136, -1, true, 0.8);
  },

  fence(on, state) {
    sky(on, 131, 80);
    on.blob([[-20, 120], [40, 52], [120, 10], [160, -6], [210, 16], [280, 56], [340, 96], [340, 130], [-20, 130]], 'nb5').blob([[104, 20], [134, 4], [160, -8], [204, 14], [190, 24], [176, 16], [162, 28], [146, 16], [128, 28]], 'sw5');
    for (let i = 0; i < 17; i++) pine(on, 4 + i * 20, 100 - (i % 3) * 5, 46 + ((i * 7) % 5) * 5);
    on.blob([[-20, 150], [-20, 102], [100, 96], [220, 101], [340, 95], [340, 150]], 'w');
    for (const y of [88, 98]) on.line([[0, y + 2], [110, y], [220, y + 2], [320, y - 1]], 'h', 3).line([[0, y], [110, y - 2], [220, y], [320, y - 3]], 'w');
    for (let x = 12; x < WIDE; x += 38) on.rect(x, 80, 6, 26, 'h').rect(x + 4, 82, 2, 24, 'd').blob([[x - 2, 81], [x + 3, 76], [x + 8, 81]], 'w');
    if (has(state, 'out')) king(on, 188, 136, { boots: true });
    page(on, 134, 134, 1);
    wolf(on, 82, 136, 1, true, 0.9);
  },

  fountain(on, state) {
    sky(on, 141, 90);
    moon(on, 24, 22, 9);
    for (let i = 0; i < 9; i++) pine(on, 150 + i * 22, 86 - (i % 2) * 5, 50 + ((i * 5) % 4) * 6);
    on.blob([[-20, 150], [-20, 90], [90, 82], [200, 88], [340, 82], [340, 150]], 'w');
    // The hut.
    on.rect(200, 60, 84, 50, 'hd3').line([[200, 70], [284, 70]], 'd').line([[200, 82], [284, 82]], 'd').line([[200, 95], [284, 95]], 'd').rect(262, 16, 13, 26, 'e').blob([[259, 17], [268, 11], [278, 17]], 'w').poly([[188, 64], [214, 28], [272, 28], [298, 64]], 'w').poly([[188, 64], [298, 64], [294, 59], [193, 59]], 's');
    on.rect(234, 74, 20, 36, 'd').rect(236, 76, 16, 34, 'h').dotted([[249, 93], [250, 93], [249, 94]], 'y').oval(244, 84, 5, 5, 'g').oval(244, 84, 2.6, 2.6, 'h').dotted([[241, 81], [247, 86], [244, 89]], 'r').rect(206, 74, 20, 17, 'd').rect(208, 76, 16, 13, has(state, 'fire') ? '1' : 'yo4').oval(216, 83, 3.4, 3.6, 'h').line([[216, 76], [216, 89]], 'd').line([[208, 82], [224, 82]], 'd');
    on.rect(170, 84, 3, 28, 'd').rect(152, 78, 40, 15, has(state, 'sign') ? 'h' : 'sw6');
    if (has(state, 'sign')) for (let i = 0; i < 8; i++) on.line([[156 + i * 4.2, 83], [158 + i * 4.2, 83], [156 + i * 4.2, 88], [158 + i * 4.2, 88]], 'y');
    // Saint Agnes, and the splash.
    on.blob([[24, 118], [30, 102], [110, 102], [116, 118], [100, 126], [40, 126]], 'e').oval(70, 104, 41, 6, 'sc4').rect(63, 74, 14, 32, 'f').oval(70, 74, 18, 4, 'f').blob([[62, 73], [62, 50], [66, 42], [74, 42], [78, 50], [78, 73]], 'sf4').oval(70, 36, 6, 6.6, 'f').blob([[63, 38], [64, 29], [76, 29], [77, 38], [70, 33]], 'e').oval(77, 56, 7, 4.6, 'w').oval(83, 53, 3, 3, 'w').line([[69, 42], [69, 48]], 's');
    for (const [dx, up] of [[-36, 18], [-26, 32], [26, 32], [36, 18]] as const) on.line([[70, 74], [70 + dx * 0.4, 74 - up], [70 + dx * 0.8, 72 - up * 0.5], [70 + dx, 98]], 's', 2);
    page(on, 206, 134, 1);
    if (has(state, 'out')) king(on, 288, 137, { way: -1, boots: true });
    wolf(on, 146, 137, 1, true, 0.75);
  },

  hut(on, state) {
    const warm = has(state, 'fire');
    on.rect(0, 0, WIDE, 104, warm ? 'hd4' : 'dn3');
    for (const y of [20, 42, 64, 86]) on.line([[0, y], [WIDE, y]], 'd', 2);
    for (const x of [58, 160, 262]) on.rect(x, 0, 6, 104, 'd');
    on.rect(0, 0, WIDE, 7, 'd');
    floor(on, 104, warm ? 'hd2' : 'hd5', 'd');
    for (let i = 0; i < 9; i++) on.poly([[8 + i * 35, 8 + Math.sin(i * 0.9) * 3], [22 + i * 35, 8 + Math.sin(i * 0.9 + 0.4) * 3], [15 + i * 35, 20 + Math.sin(i * 0.9) * 3]], ['r', 'y', 'l', 'c'][i % 4]!);
    // His window, and the King's.
    on.rect(84, 28, 48, 40, 'h').rect(88, 32, 40, 32, fade('knb', 30, 66)).blob([[88, 58], [104, 50], [128, 56], [128, 64], [88, 64]], 'w').poly([[104, 52], [104, 44], [108, 44], [108, 39], [111, 36], [114, 39], [114, 44], [118, 44], [118, 53]], 'k');
    if (state.end !== 'dine') on.dotted([[111, 41], [111, 42], [110, 41], [110, 42]], 'y');
    on.line([[108, 32], [108, 36]], 'h').line([[88, 48], [103, 48]], 'h').line([[119, 48], [128, 48]], 'h').rect(100, 88, 16, 4, 'h').line([[102, 92], [100, 104]], 'h', 2).line([[113, 92], [115, 104]], 'h', 2);
    // The hearth.
    on.rect(250, 36, 70, 72, 'e').rect(246, 34, 80, 6, 'f').rect(262, 56, 46, 50, 'k');
    if (warm) {
      on.rect(268, 98, 34, 5, 'h');
      flame(on, 276, 100, 11);
      flame(on, 293, 100, 13);
      flame(on, 285, 101, 17);
      on.glow(284, 98, 130, 'o', 4, 0.7);
    } else for (const x of [272, 280, 289]) on.line([[x, 103], [x + 9, 97]], 'h');
    // The peasant, who's Stephen.
    const him = 214;
    on.blob([[him - 13, 126], [him - 13, 94], [him - 7, 84], [him + 7, 84], [him + 13, 94], [him + 14, 126]], 'g').poly([[him - 4, 84], [him + 4, 84], [him, 92]], 'w').rect(him - 10, 124, 8, 8, 'd').rect(him + 2, 124, 8, 8, 'd').line([[him - 11, 94], [him - 5, 106], [him + 5, 106], [him + 11, 94]], 'gk3', 4).oval(him, 107, 5, 3, 't').oval(him, 74, 9, 9.5, 't').blob([[him - 9, 74], [him - 8, 81], [him, 91], [him + 8, 81], [him + 9, 74], [him, 79]], 'f').dotted([[him - 4, 73], [him + 3, 73], [him - 4, 72], [him + 3, 72]], 'k').line([[him - 3, 80], [him, 82], [him + 3, 80]], 'r').oval(him - 1, 77, 2.4, 2, 'o');
    on.poly([[him - 9, 68], [him - 7, 54], [him - 2, 61], [him + 2, 52], [him + 6, 61], [him + 10, 55], [him + 10, 68]], 'm').line([[him - 9, 68], [him + 9, 68]], 'y');
    king(on, 46, 134, { boots: true, crown: true, hat: state.end === 'dine' });
    // The table comes last, since it's in front.
    on.poly([[82, 104], [186, 104], [196, 114], [72, 114]], 'w').poly([[72, 114], [196, 114], [196, 120], [72, 120]], 's').rect(80, 120, 5, 17, 'd').rect(183, 120, 5, 17, 'd');
    for (let i = 0; i < 5; i++) on.oval(90 + i * 23, 109, 7, 2.2, 'f').poly([[85 + i * 23, 109], [87 + i * 23, 101], [90 + i * 23, 105], [93 + i * 23, 101], [95 + i * 23, 109]], ['r', 'l', 'y', 'c', 'o'][i]!);
    if (has(state, 'pieDown')) on.poly([[108, 110], [104, 99], [156, 99], [152, 110]], 'f').blob([[102, 100], [114, 91], [130, 88], [146, 91], [158, 100], [130, 103]], 'yo4').poly([[125, 95], [124, 90], [128, 93], [130, 88], [133, 93], [136, 90], [135, 95]], 'h').line([[130, 85], [128, 80], [131, 76]], 'w');
    if (has(state, 'wineDown')) on.blob([[164, 111], [162, 99], [167, 93], [167, 88], [175, 88], [175, 93], [180, 99], [178, 111]], 'h').line([[164, 99], [178, 99]], 'o');
    if (has(state, 'orange')) on.oval(96, 106, 4.6, 4.4, 'o').dotted([[95, 103]], 'g');
    page(on, 236, 136, -1);
    if (warm) wolf(on, 286, 137, -1, true, 0.8);
  },
};

export function picture(state: State): Easel {
  const on = new Easel();
  DRAW[state.at](on, state);
  return on;
}
/** Whatever changes the picture changes this. */
export const looks = (state: State): string =>
  [state.at, ...(['told', 'light', 'cushioned', 'hugging', 'thawed', 'thanked', 'bootsOn', 'out', 'open', 'treading', 'wolf', 'twigs', 'sign', 'pieDown', 'wineDown', 'fire', 'orange'] as const).filter((flag) => has(state, flag)), ...['cushion', 'penny', 'boots', 'letters', 'pie', 'logs', 'cat'].filter((id) => holds(state, id)), state.gone.includes('penny') ? 'spent' : '', state.end ?? ''].join(' ');
export const snowing = (state: State): number => ({ battlements: 40, courtyard: 34, gate: 20, deep: 70, crisp: 26, even: 34, fence: 24, fountain: 24 } as Partial<Record<State['at'], number>>)[state.at] ?? 0;

/** What the tape shows while it loads: a king, a window, and somebody out in it. */
export function cover(): Easel {
  const on = new Easel();
  sky(on, 7, 100);
  moon(on, 238, 26, 13);
  on.blob([[-20, 120], [30, 70], [70, 60], [120, 78], [180, 66], [250, 78], [340, 62], [340, 150], [-20, 150]], 'cb4');
  hills(on, 88);
  for (let i = 0; i < 6; i++) pine(on, 214 + i * 19, 96 + (i % 2) * 3, 30 + (i % 3) * 8);
  on.blob([[-20, 150], [100, 112], [200, 104], [340, 110], [340, 150]], 'w');
  // Yonder.
  on.blob([[256, 116], [257, 104], [261, 99], [267, 101], [270, 116]], 'k').oval(265, 97, 4, 4, 'k').line([[254, 100], [276, 94]], 'h', 2).line([[255, 103], [277, 98]], 'h', 2).line([[258, 116], [257, 121]], 'k', 2).line([[267, 116], [269, 121]], 'k', 2).blob([[262, 122], [300, 122], [316, 126], [280, 127]], 'sc4');
  for (const [x, y] of [[236, 121], [224, 124], [212, 126], [200, 130]] as const) on.line([[x, y], [x + 5, y - 1]], 'c', 2);
  // The King, in his window.
  on.rect(0, 0, 124, HIGH, 'dp4');
  for (const [x, y] of scatter(8, 20, 0, 0, 120, HIGH)) on.rect(Math.round(x / 22) * 22, Math.round(y / 11) * 11, 20, 9, 'dp2');
  on.poly([[120, 0], [128, 0], [128, HIGH], [120, HIGH]], 'e').poly([[24, HIGH], [24, 46], [36, 20], [62, 6], [88, 20], [100, 46], [100, HIGH]], 'f').poly([[30, HIGH], [30, 48], [41, 25], [62, 13], [83, 25], [94, 48], [94, HIGH]], 'yo5').glow(62, 90, 60, '1', 5);
  king(on, 58, 146);
  on.poly([[20, 126], [104, 126], [104, 134], [20, 134]], 'f').blob([[18, 127], [40, 120], [80, 121], [106, 127]], 'w');
  return on;
}
