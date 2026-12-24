import type { Course, Day } from './dishes';
import { HIGH, WIDE } from './ground';
import { at, chance, COBALT, flat, GLAZE, GOLD, MID, oval, PALE, path, type Pen, trace, WASH } from './ink';

/** Where the day’s present goes in the sky, and how big. */
const SPOTS: Readonly<Record<Day, readonly [x: number, y: number, scale: number]>> = {
  partridge: [196, 92, 1.5],
  doves: [80, 52, 1.2],
  hens: [308, 70, 1.15],
  calling: [250, 36, 0.62],
  rings: [262, 46, 1.05],
  geese: [92, 84, 1.25],
  swans: [262, 72, 1.25],
  maids: [246, 84, 1.45],
  ladies: [250, 34, 0.8],
  lords: [226, 160, 0.01],
  pipers: [90, 70, 1.35],
  drummers: [66, 132, 1.05],
};

interface Bird {
  readonly neck?: number;
  readonly fat?: number;
  readonly crest?: boolean;
  readonly tail?: number;
  readonly open?: boolean;
  readonly swim?: boolean;
}
function bird(pen: Pen, x: number, y: number, scale: number, { neck = 0, fat = 1, crest = false, tail = 1, open = false, swim = false }: Bird, flip = false): void {
  at(pen, x, y, scale, 0, () => {
    pen.lineWidth = 0.9;
    if (!swim) for (const dx of [-2, 2]) trace(pen, MID, 0.9, dx, 6, dx, 12, dx + 2.4, 12);
    path(pen, `M-9 0 L${-16 - tail * 5} ${-3 - tail * 2} L${-15 - tail * 4} 2 L-8 5z`, WASH, MID);
    oval(pen, 0, 0, 11, 7.5 * fat, PALE, MID, -0.12);
    path(pen, 'M-7 -2 Q0 -5 5 1 Q-2 6 -9 3z', WASH, MID);
    for (let i = 0; i < 3; i++) path(pen, `M${-6 + i * 3} 1 q1.500 2.500 3 0`, null, MID);
    const [hx, hy] = [9 + neck * 0.25, -7 - neck];
    if (neck) path(pen, `M6 -3 Q${13 + neck * 0.3} ${-6} ${hx - 3} ${hy} L${hx + 2} ${hy} Q${15 + neck * 0.4} -4 9 2z`, PALE, MID);
    oval(pen, hx, hy, 4, 3.7, PALE, MID);
    if (open) path(pen, `M${hx + 3.4} ${hy - 1.500} l5 -3 l-2.500 3.500 l3.500 2.500 l-6 -1z`, MID);
    else path(pen, `M${hx + 3.4} ${hy - 1.200} l4.500 1.500 l-4.500 1.200z`, MID);
    oval(pen, hx + 1, hy - 0.8, 0.7, 0.7, COBALT);
    if (crest) path(pen, `M${hx - 2} ${hy - 3} q0 -4 1.500 -2 q0.500 -4 2 -1.500 q1 -2.500 2 0.500 l-1 3z`, WASH, MID);
  }, flip);
}
interface Person {
  readonly skirt?: boolean;
  readonly turn?: number;
  readonly holds?: 'pipe' | 'drum' | 'pail';
}
function person(pen: Pen, x: number, y: number, scale: number, { skirt = false, turn = 0, holds }: Person, flip = false): void {
  at(pen, x, y, scale, turn, () => {
    pen.lineWidth = 0.9;
    if (skirt) {
      path(pen, 'M-2 -17 Q-9 -8 -11 0 q3 2 5.500 0 q3 2 5.500 0 q3 2 5.500 0 q3 2 5.500 0 Q9 -8 2 -17z', PALE, MID);
      for (const dx of [-5, 0, 5]) path(pen, `M${dx * 0.3} -14 Q${dx} -8 ${dx * 1.2} -1`, null, WASH);
    } else {
      trace(pen, MID, 2, -2, -10, -3, 0, -5, 0);
      trace(pen, MID, 2, 2, -10, 3, 0, 5, 0);
      path(pen, 'M-4 -20 L-5 -8 h10 L4 -20z', PALE, MID);
      for (let i = 0; i < 3; i++) trace(pen, WASH, 0.8, -4, -18 + i * 3.4, 4, -18 + i * 3.4);
    }
    path(pen, 'M-3 -22 L-3.500 -15 h7 L3 -22z', WASH, MID);
    oval(pen, 0, -26, 3.4, 3.7, PALE, MID);
    if (skirt) path(pen, 'M-3.600 -26 Q-4 -31 0 -31 Q4 -31 3.600 -27 Q0 -30 -3.600 -26z M-2 -31 a2 2 0 1 1 4 0z', WASH, MID);
    else path(pen, 'M-4 -28 h8 l-0.800 -6 h-6.400z', WASH, MID);
    if (holds === 'pipe') {
      trace(pen, MID, 1.6, 2.6, -24, 11, -17);
      trace(pen, WASH, 1.5, -3, -20, 3, -16, 7, -20);
    } else if (holds === 'drum') {
      path(pen, 'M-1 -17 h11 v8 h-11z', PALE, MID);
      path(pen, 'M-1 -16 l3 6 l3 -6 l3 6 l2 -6', null, WASH);
      trace(pen, MID, 1.1, -2, -20, 4, -18);
      trace(pen, MID, 1.1, 3, -21, 8, -24);
    } else if (holds === 'pail') {
      trace(pen, WASH, 1.5, 3, -20, 8, -13);
      path(pen, 'M4.500 -12 h7 l-1 6 h-5z', PALE, MID);
    } else {
      trace(pen, WASH, 1.6, -3, -20, -9, -25);
      trace(pen, WASH, 1.6, 3, -20, 9, -26);
    }
  }, flip);
}

const PRESENTS: Readonly<Record<Day, (pen: Pen) => void>> = {
  partridge: (pen) => {
    pen.lineWidth = 0.9;
    path(pen, 'M-3 40 Q-1 20 -3 6 h6 Q2 20 5 40z', WASH, MID);
    for (const [x, y, r] of [[-16, 2, 13], [16, 1, 13], [0, -13, 16], [-9, -4, 12], [10, -5, 12]] as const) oval(pen, x, y, r, r * 0.8, PALE, MID);
    for (let i = 0; i < 34; i++) {
      const [turn, far] = [chance(i) * 6.3, chance(i + 50) * 22];
      path(pen, `M${Math.cos(turn) * far * 1.1} ${-6 + Math.sin(turn) * far * 0.62} q2 -2.500 4 0 q-2 1.500 -4 0z`, WASH);
    }
    for (const [x, y] of [[-19, 6], [19, 5], [-6, 4], [9, 6]] as const) path(pen, `M${x} ${y - 4} q3 4 2.500 6 q-2.500 3 -5 0 q-0.500 -2 2.500 -6z`, GLAZE, GOLD);
    bird(pen, 0, -21, 0.8, { fat: 1.15, tail: 0.3, crest: true });
  },
  doves: (pen) => {
    trace(pen, WASH, 2, -34, 14, 34, 12);
    bird(pen, -14, 0, 1, { tail: 1.3 });
    bird(pen, 14, -1, 1, { tail: 1.3 }, true);
    path(pen, 'M0 -18 q-6 -7 -8 -1 q0 4 8 8 q8 -4 8 -8 q-2 -6 -8 1z', null, GOLD);
  },
  hens: (pen) => {
    for (const [x, y, flip] of [[-26, 0, false], [2, 6, false], [30, -1, true]] as const) bird(pen, x, y, 1, { fat: 1.3, crest: true, tail: 0.7 }, flip);
  },
  calling: (pen) => {
    trace(pen, WASH, 1.8, -62, 14, 62, 14);
    for (let i = 0; i < 4; i++) {
      bird(pen, -46 + i * 30, 1, 0.95, { open: true, tail: 1.6 });
      for (const far of [4, 7]) path(pen, `M${-25 + i * 30} ${-8 - far / 2} q${far / 2} ${far / 2} 0 ${far}`, null, GOLD);
    }
  },
  rings: (pen) => {
    for (let i = 0; i < 5; i++) {
      pen.lineWidth = 3.4;
      const [x, y] = [-40 + i * 20, i % 2 ? 9 : 0];
      oval(pen, x, y, 11, 11, null, GOLD);
      pen.lineWidth = 0.7;
      oval(pen, x, y, 13, 13, null, COBALT);
      oval(pen, x, y, 9.2, 9.2, null, COBALT);
    }
  },
  geese: (pen) => {
    for (let i = 0; i < 6; i++) {
      const [x, y] = [-50 + (i % 3) * 36 + (i > 2 ? 14 : 0), i > 2 ? 18 : -10];
      oval(pen, x - 9, y + 11, 3, 2.3, GLAZE, GOLD);
      bird(pen, x, y, 0.85, { neck: 9, fat: 1.1, tail: 0.4 }, i % 2 > 0);
    }
  },
  swans: (pen) => {
    for (let i = 0; i < 7; i++) {
      const [x, y] = [-54 + i * 18, Math.sin(i * 1.3) * 7];
      bird(pen, x, y, 0.62, { neck: 15, fat: 0.9, tail: 0.6, swim: true });
      path(pen, `M${x - 9} ${y + 6} q4 2 8 0 q4 -2 9 0`, null, WASH);
    }
  },
  maids: (pen) => {
    pen.lineWidth = 0.9;
    path(pen, 'M-28 0 q-3 -13 5 -14 h26 q8 -1 9 8 l0 18 h-4 l-1 -11 h-20 l-1 11 h-4 l-2 -14z', GLAZE, MID);
    path(pen, 'M8 -13 l8 -7 l4 -2 l1 3 l5 4 l-1 4 l-9 2 l-3 5z', GLAZE, MID);
    for (const [x, y, r] of [[-17, -8, 5], [-4, -6, 4], [4, -10, 3]] as const) oval(pen, x, y, r, r * 0.7, WASH);
    oval(pen, -16, 4, 4, 2.500, PALE, MID);
    for (let i = 0; i < 4; i++) {
      person(pen, 32 + i * 17, 13, 0.85, { skirt: true, holds: 'pail' });
      person(pen, -40 - i * 17, 13, 0.85, { skirt: true, holds: 'pail' }, true);
    }
  },
  ladies: (pen) => {
    for (let i = 0; i < 9; i++) person(pen, -96 + i * 24, 26 - (i % 2) * 5, 0.95, { skirt: true, turn: i % 2 ? 0.14 : -0.14 }, i % 2 > 0);
  },
  // They’re all over the front of it already.
  lords: () => undefined,
  pipers: (pen) => {
    for (let i = 0; i < 11; i++) person(pen, -58 + (i % 6) * 21 + (i > 5 ? 10 : 0), i > 5 ? 22 : -10, 0.8, { holds: 'pipe' });
  },
  drummers: (pen) => {
    for (let i = 0; i < 12; i++) person(pen, -48 + (i % 6) * 19 + (i > 5 ? 8 : 0), i > 5 ? 30 : 2, 0.7, { holds: 'drum' });
  },
};

function cloud(pen: Pen, x: number, y: number, scale: number): void {
  at(pen, x, y, scale, 0, () => {
    pen.lineWidth = 0.9;
    path(pen, 'M-24 6 q-8 -1 -5 -7 q4 -5 9 -2 q3 -9 12 -7 q6 1 7 6 q6 -5 12 -1 q4 4 1 7 q8 0 7 4z', GLAZE, WASH);
    path(pen, 'M-12 1 q4 -5 8 0 q0 3 -3 3 M6 2 q4 -4 7 0', null, WASH);
  });
}
function willow(pen: Pen, x: number, y: number, scale: number): void {
  at(pen, x, y, scale, 0, () => {
    path(pen, 'M-3 0 Q2 -22 -3 -46 L2 -46 Q8 -22 5 0z', WASH, MID);
    for (let i = 0; i < 17; i++) {
      const lean = (i - 8) * 4.4;
      const long = 26 + chance(i) * 22;
      pen.lineWidth = 0.7;
      path(pen, `M0 -46 Q${lean * 0.7} -62 ${lean} ${-46 + long * 0.4} L${lean * 1.06} ${-46 + long}`, null, WASH);
      for (let d = 6; d < long; d += 5) oval(pen, lean * 1.04 + (d % 2 ? 1.2 : -1.2), -46 + d, 0.8, 2, WASH, null, 0.3);
    }
  });
}
function manor(pen: Pen, x: number, y: number, scale: number): void {
  at(pen, x, y, scale, 0, () => {
    pen.lineWidth = 0.7;
    path(pen, 'M-44 0 v-20 h26 v-7 h36 v7 h26 v20z', PALE, WASH);
    flat(pen, PALE, WASH, -18, -27, 0, -37, 18, -27);
    for (let i = 0; i < 11; i++) for (const dy of [-8, -16]) if (Math.abs(i - 5) > 0) flat(pen, GLAZE, WASH, -41 + i * 7.6, dy, -37 + i * 7.6, dy, -37 + i * 7.6, dy + 5, -41 + i * 7.6, dy + 5);
    for (const dx of [-38, -26, 26, 38]) flat(pen, PALE, WASH, dx - 2, -20, dx - 2, -27, dx + 2, -27, dx + 2, -20);
  });
}

/** Everything behind the lords, painted once. */
export function paintSky(pen: Pen, course: Course, number: number): void {
  const wash = pen.createLinearGradient(0, 0, 0, HIGH);
  wash.addColorStop(0, '#dfe8f7');
  wash.addColorStop(0.55, GLAZE);
  pen.fillStyle = wash;
  pen.fillRect(-20, -20, WIDE + 40, HIGH + 40);
  const seed = number * 7.3;
  for (let i = 0; i < 4; i++) cloud(pen, 40 + i * 98 + chance(seed + i) * 46, 18 + chance(seed + i + 9) * 34, 0.6 + chance(seed + i + 4) * 0.5);
  // Far hills, dotted rather than drawn.
  const hillAt = (x: number, deep: number): number => 128 + deep * 24 + Math.sin(x / (46 - deep * 9) + seed + deep * 2) * (15 - deep * 3);
  for (const deep of [0, 1]) {
    if (deep === 1) manor(pen, 70 + chance(seed + 20) * 240, hillAt(190, 0) + 14, 0.8);
    pen.beginPath();
    for (let x = -20; x <= WIDE + 20; x += 6) pen.lineTo(x, hillAt(x, deep));
    pen.lineTo(WIDE + 20, HIGH + 20);
    pen.lineTo(-20, HIGH + 20);
    pen.fillStyle = deep ? '#e2eaf7' : '#ebf0fa';
    pen.fill();
    pen.lineWidth = 0.8;
    pen.strokeStyle = WASH;
    pen.stroke();
    for (let i = 0; i < 260; i++) {
      const x = chance(seed + i * 1.7 + deep * 99) * WIDE;
      const down = chance(i * 2.9 + deep * 31) ** 2 * 26;
      oval(pen, x, hillAt(x, deep) + 2 + down, 0.45, 0.45, WASH);
    }
  }
  willow(pen, chance(seed + 40) > 0.5 ? 366 : 14, hillAt(366, 1) + 22, 1.05);
  const [x, y, scale] = SPOTS[course.id];
  at(pen, x, y, scale, 0, () => PRESENTS[course.id](pen));
}

/** What the ground is made of, before it’s cut to shape. */
export function paintSoil(pen: Pen): void {
  const wash = pen.createLinearGradient(0, 40, 0, HIGH);
  wash.addColorStop(0, '#4a70c2');
  wash.addColorStop(1, '#233f92');
  pen.fillStyle = wash;
  pen.fillRect(-20, -20, WIDE + 40, HIGH + 40);
  // Engraver’s lines, and flowers in the soil.
  pen.lineWidth = 0.55;
  pen.strokeStyle = 'rgba(21, 38, 100, 0.5)';
  pen.beginPath();
  for (let i = -HIGH; i < WIDE; i += 4) {
    pen.moveTo(i, 0);
    pen.lineTo(i + HIGH, HIGH);
  }
  pen.stroke();
  for (let row = 0; row < 11; row++) {
    for (let i = 0; i < 17; i++) {
      const x = i * 24 + (row % 2) * 12;
      const y = row * 20 + 8;
      pen.globalAlpha = 0.5;
      for (let petal = 0; petal < 5; petal++) {
        const turn = (petal / 5) * Math.PI * 2 + row;
        oval(pen, x + Math.cos(turn) * 2.6, y + Math.sin(turn) * 2.6, 1.7, 1.7, '#8facdf');
      }
      oval(pen, x, y, 1.2, 1.2, '#233f92');
      path(pen, `M${x + 5} ${y + 3} q4 4 9 2`, null, '#8facdf');
      pen.globalAlpha = 1;
    }
  }
}
export function paintGilt(pen: Pen): void {
  pen.fillStyle = GOLD;
  pen.fillRect(-20, -20, WIDE + 40, HIGH + 40);
  pen.lineWidth = 0.8;
  pen.strokeStyle = '#8d5f14';
  for (let y = 0; y < HIGH; y += 9) {
    for (let x = (y / 9) % 2 ? 0 : 9; x < WIDE + 9; x += 18) {
      path(pen, `M${x} ${y - 6} l6 6 l-6 6 l-6 -6z`, '#e9c15f', '#8d5f14');
      oval(pen, x, y, 1.3, 1.3, '#8d5f14');
    }
  }
}

/** The rim of the dish, `edge` wide, outside the picture. */
export function paintRim(pen: Pen, edge: number): void {
  const [w, h] = [WIDE + edge * 2, HIGH + edge * 2];
  pen.save();
  pen.translate(-edge, -edge);
  pen.beginPath();
  pen.roundRect(0.5, 0.5, w - 1, h - 1, 20);
  pen.roundRect(edge, edge, WIDE, HIGH, 7);
  pen.fillStyle = COBALT;
  pen.fill('evenodd');
  pen.clip('evenodd');
  const middle = edge / 2;
  const spot = (x: number, y: number, turn: number, i: number): void => at(pen, x, y, 1, turn, () => {
    if (i % 2) {
      path(pen, 'M-8 0 q2 -4 4 -2.500 q2 -3 4 -1 q2 -2 4 0.500 q2 -1 4 3 q-2 4 -4 3 q-2 2.500 -4 0.500 q-2 2 -4 -1 q-2 1.500 -4 -2.500z', GLAZE);
      trace(pen, COBALT, 0.6, -7, 0, 7, 0);
    } else for (const [dx, dy] of [[-1.7, 1], [1.7, 1], [0, -1.7]] as const) oval(pen, dx, dy, 1.7, 1.7, GLAZE);
  });
  const across = 26;
  for (let i = 0; i < across; i++) {
    const x = 20 + ((w - 40) * (i + 0.5)) / across;
    spot(x, middle, 0, i);
    spot(x, h - middle, 0, i);
  }
  const down = 14;
  for (let i = 0; i < down; i++) {
    const y = 20 + ((h - 40) * (i + 0.5)) / down;
    spot(middle, y, Math.PI / 2, i);
    spot(w - middle, y, Math.PI / 2, i);
  }
  pen.restore();
  pen.save();
  pen.translate(-edge, -edge);
  pen.strokeStyle = GOLD;
  pen.lineWidth = 1.6;
  pen.beginPath();
  pen.roundRect(0.9, 0.9, w - 1.8, h - 1.8, 19.5);
  pen.stroke();
  pen.lineWidth = 1.1;
  pen.beginPath();
  pen.roundRect(edge, edge, WIDE, HIGH, 7);
  pen.stroke();
  pen.restore();
}
