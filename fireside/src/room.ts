import { drawPanda } from '../../src/render/panda';
import { hourOf, outsideAt, rgb } from './sky';
import { drawSnowball } from '../../src/render/snowball';
import { FINDS } from './finds';
import { at, clamp, fill, glow, line, noise, oval, type Pen } from './shape';

/**
 * The room, in units where 0, 0 is the middle of the hearth on the floor line.
 * Up is negative. A wide screen shows about 1600 by 900 of it.
 */
export const EDGE = 790;
export const MANTEL = -352;
export const OPENING = { half: 160, top: -262 } as const;
export const GLASS = { x: -592, y: -335, w: 224, h: 250 } as const;
export const TREE = { x: 560, y: 52, tall: 560 } as const;
export const CLOCK = { x: 132, y: MANTEL } as const;
export const PORTRAIT = { x: 0, y: -508, w: 178, h: 132 } as const;
export const PLATE = { x: -352, y: -46 } as const;
export const JAR = { x: 236, y: 30 } as const;
export const STOCKINGS = [-292, -228, 228, 292] as const;
/** The stocking with somebody in it. */
export const KITTEN_AT = 2;

const NEEDLES = ['#173f33', '#1f5542', '#2f7355'] as const;
export const BULBS = ['#ffd66e', '#ff6f59', '#8fd6e8', '#f7a6c0'] as const;

function box(pen: Pen, colour: string | CanvasGradient, x: number, y: number, w: number, h: number, r = 0): void {
  pen.fillStyle = colour;
  pen.beginPath();
  pen.roundRect(x, y, w, h, r);
  pen.fill();
}

/** Everything that never moves, between `left`, `top`, `right` and `bottom`. */
export function paintRoom(pen: Pen, left: number, top: number, right: number, bottom: number): void {
  paintWall(pen, left, top, right);
  paintFloor(pen, left, right, bottom);
  paintWindow(pen);
  paintChimney(pen, top);
  paintBeams(pen, left, top, right);
  paintRug(pen);
  paintTree(pen);
  paintArmchair(pen);
  paintTable(pen);
  paintBasket(pen);
  paintMantel(pen);
}

function paintWall(pen: Pen, left: number, top: number, right: number): void {
  box(pen, '#2f6a5d', left, top, right - left, -top);
  // Wallpaper: a trellis of small stars.
  const step = 58;
  pen.fillStyle = '#3f7d6d';
  for (let row = 0; row * step < -top; row++) {
    for (let x = Math.floor(left / step) * step; x < right; x += step) {
      const cx = x + (row % 2 ? step / 2 : 0);
      const cy = -190 - row * step * 0.6;
      pen.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = i % 2 ? 1.8 : 6.5;
        pen.lineTo(cx + Math.cos((i * Math.PI) / 4) * r, cy + Math.sin((i * Math.PI) / 4) * r);
      }
      pen.fill();
    }
  }
  // Panelling below.
  box(pen, '#e0c9a6', left, -168, right - left, 168);
  for (let x = Math.floor(left / 120) * 120; x < right; x += 120) {
    box(pen, '#c9ad87', x + 14, -140, 92, 104, 3);
    box(pen, '#e9d5b5', x + 18, -135, 84, 96, 2);
  }
  box(pen, '#f0dcbb', left, -178, right - left, 13);
  box(pen, '#b7976f', left, -165, right - left, 3);
  box(pen, '#f0dcbb', left, -20, right - left, 20);
  box(pen, '#b7976f', left, -22, right - left, 2);
}

function paintFloor(pen: Pen, left: number, right: number, bottom: number): void {
  box(pen, '#a8683f', left, 0, right - left, bottom);
  pen.save();
  pen.beginPath();
  pen.rect(left, 0, right - left, bottom);
  pen.clip();
  // Boards run towards a point far behind the fire.
  const spread = (x: number, y: number): number => x * (1 + y / 520);
  for (let i = -30; i < 30; i++) {
    const x = i * 46;
    pen.fillStyle = ['#b17145', '#9f6139', '#aa6b41', '#96593a'][Math.floor(noise(i + 70) * 4)]!;
    pen.beginPath();
    pen.moveTo(x, 0);
    pen.lineTo(x + 46, 0);
    pen.lineTo(spread(x + 46, bottom), bottom);
    pen.lineTo(spread(x, bottom), bottom);
    pen.fill();
    pen.strokeStyle = '#7c452b';
    pen.lineWidth = 1.6;
    pen.beginPath();
    pen.moveTo(x, 0);
    pen.lineTo(spread(x, bottom), bottom);
    for (let y = 30 + noise(i) * 90; y < bottom; y += 120 + noise(i * 7 + y) * 90) {
      pen.moveTo(spread(x, y), y);
      pen.lineTo(spread(x + 46, y), y);
    }
    pen.stroke();
  }
  pen.restore();
  const under = pen.createLinearGradient(0, 0, 0, 24);
  under.addColorStop(0, 'rgb(60 24 24 / 0.5)');
  under.addColorStop(1, 'rgb(60 24 24 / 0)');
  box(pen, under, left, 0, right - left, 24);
}

/** A braided rug, one coil of rag at a time. */
function paintRug(pen: Pen): void {
  const coils = ['#8f2f36', '#e9d2a4', '#c9782f', '#2f6b62', '#e9d2a4', '#8f2f36', '#d99a3c', '#2b4c63', '#e9d2a4', '#a63d3a'];
  oval(pen, 'rgb(50 20 24 / 0.4)', 0, 164, 462, 124);
  coils.forEach((colour, i) => {
    const size = 1 - i / coils.length;
    const rx = 455 * size;
    const ry = 118 * size;
    oval(pen, colour, 0, 158, rx, ry);
    pen.strokeStyle = 'rgb(50 20 24 / 0.32)';
    pen.lineWidth = 2;
    pen.beginPath();
    const turns = Math.max(10, Math.round(rx / 5.5));
    for (let k = 0; k < turns; k++) {
      const a = (k / turns) * Math.PI * 2;
      const b = a + 0.05 + 3 / (rx + 20);
      pen.moveTo(Math.cos(a) * rx, 158 + Math.sin(a) * ry);
      pen.lineTo(Math.cos(b) * (rx - 45.5), 158 + Math.sin(b) * (ry - 11.8));
    }
    pen.stroke();
  });
}

function paintChimney(pen: Pen, top: number): void {
  const { half, top: arch } = OPENING;
  box(pen, 'rgb(20 30 34 / 0.16)', 282, top, 20, -top);
  box(pen, '#cfa98a', -290, top, 580, -top);
  // Whitewashed brick, laid by hand.
  for (let row = 0; row * 23 < -top; row++) {
    for (let k = -7; k < 7; k++) {
      const x = k * 48 + (row % 2 ? 24 : 0);
      const from = Math.max(-290, x);
      const to = Math.min(290, x + 45);
      if (to - from < 4) continue;
      const n = noise(row * 31 + k * 7);
      box(pen, ['#e8c9a8', '#dfbb99', '#efd4b5', '#d9b08c'][Math.floor(n * 4)]!, from, -(row + 1) * 23 + 1.5, to - from, 20, 3);
    }
  }
  // An arch of red brick round the fire.
  const mouth = (grow: number): void => {
    pen.beginPath();
    pen.moveTo(-half - grow, 0);
    pen.lineTo(-half - grow, arch + 74);
    pen.bezierCurveTo(-half - grow, arch + 12 - grow, -84, arch - grow, 0, arch - grow);
    pen.bezierCurveTo(84, arch - grow, half + grow, arch + 12 - grow, half + grow, arch + 74);
    pen.lineTo(half + grow, 0);
    pen.closePath();
  };
  mouth(31);
  pen.fillStyle = '#7b3427';
  pen.fill();
  pen.save();
  mouth(29);
  pen.clip();
  for (let i = 0; i < 9; i++) {
    for (const side of [-1, 1]) {
      box(pen, noise(i + side) > 0.5 ? '#b4553a' : '#a34a34', side < 0 ? -half - 29 : half + 1, -20 - i * 21, 28, 18, 2);
    }
  }
  for (let i = -8; i <= 8; i++) {
    const a = -Math.PI / 2 + i * 0.165;
    at(pen, Math.cos(a) * 164, arch + 92 + Math.sin(a) * 106, () => {
      box(pen, noise(i + 60) > 0.5 ? '#b4553a' : '#a34a34', -11.5, -17, 23, 31, 2);
    }, i * 0.135);
  }
  pen.restore();
  mouth(0);
  pen.fillStyle = '#1f0f14';
  pen.fill();
  pen.save();
  pen.clip();
  for (let row = 0; row < 14; row++) {
    for (let k = -5; k < 5; k++) {
      box(pen, noise(row * 13 + k) > 0.5 ? '#4b1f1c' : '#3f1a1a', k * 40 + (row % 2 ? 20 : 0), -(row + 1) * 20 + 1, 37, 17, 2);
    }
  }
  const soot = pen.createLinearGradient(0, arch, 0, 0);
  soot.addColorStop(0, 'rgb(16 6 12 / 0.96)');
  soot.addColorStop(0.55, 'rgb(40 10 12 / 0.5)');
  soot.addColorStop(1, 'rgb(190 60 20 / 0.45)');
  pen.fillStyle = soot;
  pen.fillRect(-half, arch, half * 2, -arch);
  pen.restore();

  // The hearth stone.
  fill(pen, '#8d7c78', 'M-316 -4H316L334 30H-334Z');
  box(pen, '#6f605f', -334, 30, 668, 13, 3);
  line(pen, '#74656a', 2, 'M-180 -2L-190 28M10 -2L11 28M170 -2L180 28');
}

function paintBeams(pen: Pen, left: number, top: number, right: number): void {
  if (top > -720) return;
  // Screens held upright see the ceiling.
  const y = -760;
  box(pen, '#4d2a1c', left, top, right - left, y - top);
  for (let x = Math.ceil(left / 150) * 150; x < right; x += 150) box(pen, '#6b3d27', x - 20, top, 40, y - top + 16, 4);
  box(pen, '#7d4a2e', left, y - 8, right - left, 26);
  box(pen, '#5a3120', left, y + 14, right - left, 5);
}

function paintMantel(pen: Pen): void {
  for (const side of [-1, 1]) {
    at(pen, side * 262, -316, () => fill(pen, '#6d3f28', 'M-15 0H15V18Q12 42 -11 48Q-15 30 -15 0Z'), 0, side, 1);
  }
  box(pen, 'rgb(40 14 18 / 0.4)', -290, -316, 580, 14);
  const oak = pen.createLinearGradient(0, MANTEL, 0, -314);
  oak.addColorStop(0, '#b9784a');
  oak.addColorStop(0.25, '#94582f');
  oak.addColorStop(1, '#6d3d25');
  box(pen, oak, -332, MANTEL, 664, 38, 5);
  line(pen, '#7c4527', 1.6, 'M-310 -336Q-200 -342 -90 -335T140 -337T315 -334M-300 -326Q-120 -330 40 -325T300 -327');

  // Candles in brass, at the far end from the cat.
  for (const [x, tall] of CANDLES) {
    box(pen, '#c9963f', x - 13, MANTEL - 6, 26, 6, 3);
    box(pen, '#e9bf6a', x - 4, MANTEL - 16, 8, 12, 2);
    box(pen, '#f6ead2', x - 6, MANTEL - 14 - tall, 12, tall, 3);
  }
  paintGarland(pen);
}

const CANDLES = [[214, 46], [246, 66], [278, 38]] as const;

export function drawCandles(pen: Pen, time: number): void {
  CANDLES.forEach(([x, tall], i) => {
    const y = MANTEL - 14 - tall;
    const lean = Math.sin(time * 2.3 + i * 2) * 1.6 + Math.sin(time * 7.1 + i) * 0.6;
    pen.globalAlpha = 0.6;
    glow(pen, '#ffbe5c', x, y - 9, 46 + Math.sin(time * 5 + i * 3) * 3);
    pen.globalAlpha = 1;
    for (const [s, colour] of [[1, '#ff9a3c'], [0.62, '#fff0b8']] as const) {
      pen.fillStyle = colour;
      pen.beginPath();
      pen.moveTo(x + lean, y - 19 * s);
      pen.quadraticCurveTo(x + 6.5 * s, y - 5, x, y - 1);
      pen.quadraticCurveTo(x - 6.5 * s, y - 5, x + lean, y - 19 * s);
      pen.fill();
    }
  });
}

/** Where the garland hangs at `x` along the mantel. */
function swag(x: number): number {
  const span = 160;
  const t = ((((x + 320) % span) + span) % span) / span;
  return MANTEL + 14 + 17 * (1 - (t * 2 - 1) ** 2);
}

function paintGarland(pen: Pen): void {
  pen.lineCap = 'round';
  NEEDLES.forEach((colour, layer) => {
    pen.strokeStyle = colour;
    pen.lineWidth = 2.6;
    pen.beginPath();
    for (let x = -322, i = 0; x < 322; x += 2.2, i++) {
      const a = noise(i + layer * 991) * Math.PI * 2;
      const long = 7 + noise(i * 3 + layer * 77) * (11 - layer * 2.5);
      const y = swag(x) - layer * 1.6;
      pen.moveTo(x, y);
      pen.lineTo(x + Math.cos(a) * long, y + Math.sin(a) * long * 0.8);
    }
    pen.stroke();
  });
  for (let i = -2; i <= 2; i++) at(pen, i * 160, MANTEL + 15, () => paintBow(pen), 0, 0.72);
}

function paintBow(pen: Pen): void {
  for (const side of [-1, 1]) {
    at(pen, 0, 0, () => {
      fill(pen, '#9c1f33', 'M0 0L7 32L12 26L18 29Z');
      fill(pen, '#d23a47', 'M0 0C10 -16 26 -14 24 0C26 12 10 10 0 0Z');
      fill(pen, '#a82538', 'M10 -1Q16 -7 21 -1Q16 5 10 -1Z');
    }, 0, side, 1);
  }
  box(pen, '#e8525a', -5.5, -6, 11, 12, 4);
}

/** One bulb for everything there is to find. */
export function bulbAt(i: number): { x: number; y: number } {
  // Four swags with three each, which keeps them clear of the bows.
  const x = -320 + Math.floor(i / 3) * 160 + 40 + (i % 3) * 40;
  return { x, y: swag(x) + 6 };
}

export function drawBulbs(pen: Pen, lit: number, time: number, party: boolean, covered: (x: number) => boolean): void {
  FINDS.forEach((_, i) => {
    const { x, y } = bulbAt(i);
    if (covered(x)) return;
    const colour = BULBS[i % BULBS.length]!;
    if (i >= lit) {
      oval(pen, '#56636a', x, y, 5.5, 7);
      oval(pen, 'rgb(255 255 255 / 0.35)', x - 1.8, y - 2.4, 1.5, 2);
      return;
    }
    const beat = party ? 0.5 + 0.5 * Math.sin(time * 4 - i * 1.1) : 0.75 + 0.25 * Math.sin(time * 1.4 + i * 2);
    pen.globalAlpha = 0.45 + 0.5 * beat;
    glow(pen, colour, x, y, 34 + beat * 8);
    pen.globalAlpha = 1;
    oval(pen, colour, x, y, 6.5, 8);
    pen.globalAlpha = 0.5 + 0.5 * beat;
    oval(pen, '#fffbe8', x - 1, y - 1.5, 3, 4);
    pen.globalAlpha = 1;
  });
}

function paintWindow(pen: Pen): void {
  const { x, y, w, h } = GLASS;
  box(pen, '#e9d5b5', x - w / 2 - 20, y - h / 2 - 20, w + 40, h + 40, 4);
  box(pen, '#b7976f', x - w / 2 - 4, y - h / 2 - 4, w + 8, h + 8, 2);
  box(pen, '#f4e3c5', x - w / 2 - 34, y + h / 2 + 14, w + 68, 15, 3);
  // Curtains, tied back.
  for (const side of [-1, 1]) {
    at(pen, x + side * (w / 2 + 6), y - h / 2 - 40, () => {
      fill(pen, '#a63440', 'M-44 0H50V360Q30 372 6 362Q14 250 22 214Q-20 120 -44 0Z');
      line(pen, '#7d2130', 4, 'M-18 6Q4 110 30 206M8 6Q22 110 36 206M34 6V206M30 226Q24 300 22 360M40 226V362');
      fill(pen, '#e9bf6a', 'M12 206Q34 220 52 208V222Q32 234 13 219Z');
    }, 0, side, 1);
  }
  box(pen, '#6d3d25', x - w / 2 - 74, y - h / 2 - 48, w + 148, 11, 5);
  oval(pen, '#e9bf6a', x - w / 2 - 76, y - h / 2 - 42, 10);
  oval(pen, '#e9bf6a', x + w / 2 + 76, y - h / 2 - 42, 10);
}

const FLAKES = Array.from({ length: 70 }, (_, i) => ({ x: noise(i), y: noise(i + 200), size: 0.8 + noise(i + 400) * 1.9 }));

/** The night behind the glass, which has its own light. `roll` and `sleigh` go from 0 to 1 as something passes. */
export function drawOutside(pen: Pen, time: number, roll: number, sleigh: number, now: Date): void {
  const { x, y, w, h } = GLASS;
  pen.save();
  pen.translate(x - w / 2, y - h / 2);
  pen.beginPath();
  pen.rect(0, 0, w, h);
  pen.clip();
  const { top, bottom, light } = outsideAt(hourOf(now));
  const sky = pen.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, top);
  sky.addColorStop(1, bottom);
  pen.fillStyle = sky;
  pen.fillRect(0, 0, w, h);
  for (let i = 0; i < 16; i++) {
    pen.globalAlpha = (0.5 + 0.5 * Math.sin(time * 1.3 + i * 2)) * Math.max(0, 1 - light * 1.6);
    oval(pen, '#fff', noise(i + 9) * w, noise(i + 90) * h * 0.5, 1.2);
  }
  pen.globalAlpha = 0.6;
  glow(pen, '#fff4d6', 166, 58, 78);
  pen.globalAlpha = 1;
  oval(pen, '#fff4d6', 166, 58, 25);
  // The moon by night. By day the sun hangs there instead, without the marks.
  pen.globalAlpha = 1 - light;
  oval(pen, '#ead9b4', 158, 52, 5);
  oval(pen, '#ead9b4', 173, 66, 7);
  pen.globalAlpha = 1;
  if (sleigh > 0) at(pen, -50 + sleigh * (w + 100), 70 - Math.sin(sleigh * Math.PI) * 26, () => drawSleigh(pen), -0.12 + sleigh * 0.24);

  fill(pen, rgb([139, 169, 214], [196, 214, 238], light), `M0 178Q50 140 110 168T224 150V250H0Z`);
  for (const [tx, ty, s] of [[26, 176, 1], [56, 184, 0.75], [196, 172, 0.9]] as const) {
    at(pen, tx, ty, () => fill(pen, rgb([36, 80, 106], [58, 120, 120], light), 'M0 -52L14 -28H8L19 -10H10L24 8H-24L-10 -10H-19L-8 -28H-14Z'), 0, s);
  }
  fill(pen, rgb([227, 237, 251], [250, 252, 255], light), `M0 192Q90 176 224 214V250H0Z`);
  if (roll > 0) {
    const bx = -30 + roll * (w + 60);
    const by = 176 + roll * 22 - Math.abs(Math.sin(roll * 11)) * 7;
    at(pen, bx, by, () => {
      drawSnowball(pen, 26, roll * 11, 0);
      pen.rotate(roll * 11);
      drawPanda(pen, 18, { pose: 'tucked', joy: 1, time });
    });
  }
  for (const flake of FLAKES) {
    const fx = (flake.x * w + Math.sin(time * 0.6 + flake.y * 20) * 9 + time * 4 * flake.size) % w;
    oval(pen, 'rgb(255 255 255 / 0.85)', fx, (flake.y * h + time * 15 * flake.size) % h, flake.size);
  }
  // Snow in the corners of the panes, and the bars between them.
  fill(pen, '#f4f8ff', 'M0 250V232Q30 242 60 243Q90 238 112 246Q150 234 170 243Q200 240 224 230V250Z');
  box(pen, '#b98f86', w / 2 - 5, 0, 10, h);
  box(pen, '#b98f86', 0, h * 0.44, w, 9);
  fill(pen, 'rgb(255 236 200 / 0.12)', 'M14 100L70 10H92L30 100Z');
  pen.restore();
}

function drawSleigh(pen: Pen): void {
  const ink = '#0e1a3d';
  fill(pen, ink, 'M-34 0Q-36 -14 -26 -12L-22 -6H-8L-4 -12Q0 0 -8 4H-28Z');
  oval(pen, ink, -17, -11, 5, 7);
  oval(pen, ink, -15, -19, 3.4);
  line(pen, ink, 1.4, 'M-34 8H-6Q0 8 0 3M-6 -3L42 -4');
  for (const x of [14, 34]) {
    oval(pen, ink, x, -4, 7, 3.4, -0.1);
    line(pen, ink, 1.6, `M${x + 6} -6l5 -5l4 1M${x + 10} -12l-1 -6M${x + 10} -12l4 -5M${x - 5} -2l-5 7M${x + 4} -2l6 6`);
  }
}

function paintTree(pen: Pen): void {
  const { x, y, tall } = TREE;
  oval(pen, 'rgb(40 14 20 / 0.45)', x, y + 6, 185, 26);
  box(pen, '#6b3d27', x - 15, y - 60, 30, 48);
  box(pen, '#a63440', x - 40, y - 26, 80, 34, 6);
  box(pen, '#e9bf6a', x - 44, y - 30, 88, 11, 4);
  const tiers = 7;
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1);
    const foot = y - 48 - t * (tall - 150);
    const half = 178 - t * 138;
    const rise = 118 - t * 18;
    pen.fillStyle = '#143a31';
    treeTier(pen, x, foot + 9, half + 4, rise, i);
    pen.fillStyle = i % 2 ? '#246150' : '#205748';
    treeTier(pen, x, foot, half, rise, i);
    pen.strokeStyle = '#3b8267';
    pen.lineWidth = 2;
    pen.lineCap = 'round';
    pen.beginPath();
    for (let k = 0; k < 26 - i * 2; k++) {
      const u = noise(i * 50 + k) * 2 - 1;
      const v = noise(i * 70 + k + 9);
      const px = x + u * half * (0.25 + v * 0.65);
      const py = foot - rise * (1 - v) * 0.8 - 8;
      pen.moveTo(px, py);
      pen.lineTo(px + u * 9, py + 9);
    }
    pen.stroke();
  }
  BAUBLES.forEach(([bx, by, r], i) => {
    const colour = ['#c0303a', '#e9bf6a', '#dfe7f2', '#8c4a7f'][i % 4]!;
    line(pen, '#143a31', 1.5, `M${x + bx} ${y + by - r - 5}v5`);
    oval(pen, colour, x + bx, y + by, r);
    oval(pen, 'rgb(255 255 255 / 0.55)', x + bx - r * 0.35, y + by - r * 0.35, r * 0.26);
  });
  // Presents.
  paintPresent(pen, x - 128, y + 34, 84, 58, '#3a6f8f', '#f1dfbd');
  paintPresent(pen, x - 46, y + 44, 62, 40, '#d99a3c', '#8f2230');
  paintPresent(pen, x + 82, y + 38, 74, 74, '#8f2f5a', '#e9bf6a');
}

function treeTier(pen: Pen, x: number, foot: number, half: number, rise: number, seed: number): void {
  pen.beginPath();
  pen.moveTo(x, foot - rise);
  const tips = 7;
  pen.quadraticCurveTo(x + half * 0.42, foot - rise * 0.32, x + half, foot);
  for (let i = 1; i <= tips; i++) {
    const to = x + half - (2 * half * i) / tips;
    const from = x + half - (2 * half * (i - 1)) / tips;
    pen.quadraticCurveTo((from + to) / 2, foot + 20 * (1 - Math.abs(i - 4) / 6) - 24, to, foot + (i === tips ? 0 : noise(seed * 9 + i) * 9));
  }
  pen.quadraticCurveTo(x - half * 0.42, foot - rise * 0.32, x, foot - rise);
  pen.fill();
}

const BAUBLES = Array.from({ length: 19 }, (_, i) => {
  const up = 0.05 + 0.82 * ((i + 0.5) / 19);
  const reach = (1 - up) * 158;
  return [Math.sin(i * 2.4) * reach * 0.86, -58 - up * (TREE.tall - 90), 8 + noise(i) * 4] as const;
});

const FAIRY = Array.from({ length: 62 }, (_, i) => {
  // One long string, wound round the tree from top to bottom.
  const t = (i + 0.5) / 62;
  const reach = 14 + t * 152;
  const a = i * 0.52 + t * 3;
  return { x: TREE.x + Math.sin(a) * reach, y: TREE.y - 50 - (1 - t) * (TREE.tall - 104) + Math.cos(a) * 9, front: Math.cos(a) > -0.55 };
});

/** Ways for the tree to be lit. A click moves on to the next. */
export const LIGHT_SHOWS = [
  { name: 'candlelight', colours: ['#ffdc8a'] },
  { name: 'sweet shop', colours: ['#ff6f59', '#ffd66e', '#8fd6e8', '#f7a6c0', '#a6e08a'] },
  { name: 'candy cane', colours: ['#ff5d5d', '#fff3e4'] },
  { name: 'northern lights', colours: ['#7fe8c3', '#8fb8ff', '#c9a2ff'] },
] as const;

export function drawTreeLights(pen: Pen, time: number, show: number, excite: number): void {
  const { colours } = LIGHT_SHOWS[show % LIGHT_SHOWS.length]!;
  FAIRY.forEach((light, i) => {
    if (!light.front) return;
    const beat = 0.5 + 0.5 * Math.sin(time * (1.1 + excite * 7) - i * (0.7 + excite * 0.2));
    const colour = colours[i % colours.length]!;
    pen.globalAlpha = 0.35 + 0.45 * beat;
    glow(pen, colour, light.x, light.y, 24 + excite * 12);
    pen.globalAlpha = 0.6 + 0.4 * beat;
    oval(pen, colour, light.x, light.y, 4);
    oval(pen, '#fffdf0', light.x, light.y, 1.9);
  });
  const { x } = TREE;
  const y = TREE.y - TREE.tall - 6;
  pen.globalAlpha = 0.6 + 0.15 * Math.sin(time * 2);
  glow(pen, '#ffd66e', x, y, 88 + excite * 30);
  pen.globalAlpha = 1;
  at(pen, x, y, () => {
    fill(pen, '#ffd66e', 'M0 -29L8 -9L28 -8L12 5L18 25L0 13L-18 25L-12 5L-28 -8L-8 -9Z');
    fill(pen, '#fff3c4', 'M0 -29L0 13L-18 25L-12 5L-28 -8L-8 -9Z');
  }, Math.sin(time * 0.8) * 0.05 + excite * Math.sin(time * 14) * 0.12);
}

function paintPresent(pen: Pen, x: number, y: number, w: number, h: number, paper: string, ribbon: string): void {
  oval(pen, 'rgb(40 14 20 / 0.4)', x + w * 0.05, y, w * 0.6, 7);
  box(pen, paper, x - w / 2, y - h, w, h, 3);
  box(pen, 'rgb(255 255 255 / 0.14)', x - w / 2 - 3, y - h - 3, w + 6, h * 0.24, 3);
  box(pen, ribbon, x - 5, y - h - 3, 10, h + 3);
  for (const side of [-1, 1]) at(pen, x, y - h - 3, () => fill(pen, ribbon, 'M0 0C4 -18 26 -20 25 -6C24 4 10 2 0 0Z'), 0, side, 1);
}

function paintArmchair(pen: Pen): void {
  at(pen, -528, 84, () => {
    oval(pen, 'rgb(40 14 20 / 0.45)', 0, 0, 142, 20);
    for (const side of [-1, 1]) line(pen, '#4d2a1c', 13, `M${side * 92} -20L${side * 100} -2`);
    fill(pen, '#8c5b2a', 'M-98 -40C-118 -190 -112 -256 -66 -270Q0 -286 66 -270C112 -256 118 -190 98 -40Z');
    fill(pen, '#d2923d', 'M-84 -60C-98 -190 -92 -240 -56 -252Q0 -264 56 -252C92 -240 98 -190 84 -60Z');
    for (const [x, y] of [[-36, -208], [36, -208], [0, -178], [-36, -148], [36, -148]] as const) {
      oval(pen, '#8c5b2a', x, y, 4);
      line(pen, '#b0752f', 2.4, `M${x - 14} ${y - 10}L${x - 4} ${y - 3}M${x + 14} ${y - 10}L${x + 4} ${y - 3}M${x} ${y + 5}v9`);
    }
    // A blanket somebody will be back for.
    pen.save();
    pen.beginPath();
    pen.moveTo(14, -268);
    pen.quadraticCurveTo(66, -270, 86, -246);
    pen.lineTo(92, -118);
    pen.quadraticCurveTo(56, -106, 18, -116);
    pen.closePath();
    pen.fillStyle = '#f1e2cf';
    pen.fill();
    pen.clip();
    for (let y = -262; y < -100; y += 30) line(pen, y % 60 === -22 ? '#2f6b62' : '#a63440', 9, `M0 ${y}Q50 ${y + 9} 110 ${y}`);
    for (let x = 22; x < 100; x += 24) line(pen, 'rgb(241 226 207 / 0.5)', 5, `M${x} -270V-100`);
    pen.restore();
    line(pen, '#f1e2cf', 3, 'M24 -112v9M36 -109v10M48 -108v10M60 -108v10M72 -111v10M84 -114v9');
    fill(pen, '#e3a44e', 'M-84 -96Q0 -112 84 -96L90 -54H-90Z');
    fill(pen, '#c4822f', 'M-92 -58H92V-16Q0 -10 -92 -16Z');
    for (const side of [-1, 1]) {
      at(pen, side * 104, 0, () => {
        fill(pen, '#b0752f', 'M-24 -14V-112C-28 -140 22 -140 24 -112L20 -14Z');
        oval(pen, '#e3a44e', 0, -114, 23, 19);
        oval(pen, '#b0752f', 0, -114, 10, 8);
      }, 0, side, 1);
    }
  });
}

function paintTable(pen: Pen): void {
  const { x, y } = PLATE;
  oval(pen, 'rgb(40 14 20 / 0.4)', x, 74, 52, 9);
  line(pen, '#5a3120', 9, `M${x} ${y + 12}V46M${x} 40L${x - 34} 70M${x} 40L${x + 34} 70M${x} 44V74`);
  oval(pen, '#5a3120', x, y + 9, 66, 15);
  oval(pen, '#94582f', x, y + 4, 66, 14);
  oval(pen, '#c9ab8b', x - 14, y + 3, 40, 8.5);
  oval(pen, '#fff4e2', x - 14, y, 40, 8.5);
  oval(pen, '#e6d0b3', x - 14, y, 27, 5);
}

/** `left` cookies on the plate, and milk to go with them. */
export function drawCookies(pen: Pen, left: number): void {
  const { x, y } = PLATE;
  const spots = [[-34, -5, -0.2], [6, -5, 0.15], [-14, -13, 0.05]] as const;
  spots.slice(0, left).forEach(([dx, dy, turn], i) => {
    at(pen, x + dx, y + dy, () => drawGingerbread(pen, i), turn, 0.62);
  });
  if (left === 0) for (let i = 0; i < 9; i++) oval(pen, '#a9672f', x - 38 + noise(i) * 48, y - 2 + noise(i + 5) * 4, 1.8);
  const level = 7 + left * 8;
  box(pen, '#fffaf0', x + 33, y + 1 - level, 21, level, 3);
  box(pen, 'rgb(226 240 255 / 0.32)', x + 31, y - 38, 25, 41, 4);
  line(pen, 'rgb(255 255 255 / 0.6)', 2, `M${x + 35} ${y - 32}v26`);
}

function drawGingerbread(pen: Pen, i: number): void {
  fill(pen, '#a9672f', 'M-13 -52A15 15 0 1 1 13 -52L10 -42Q30 -48 33 -39Q34 -30 13 -28L17 -8Q18 6 8 4L0 -8L-8 4Q-18 6 -17 -8L-13 -28Q-34 -30 -33 -39Q-30 -48 -10 -42Z');
  oval(pen, '#fff4e2', -5, -58, 2);
  oval(pen, '#fff4e2', 5, -58, 2);
  line(pen, '#fff4e2', 2, 'M-5 -52Q0 -48 5 -52M-28 -42v8M28 -42v8M-15 -4l8 1M15 -4l-8 1');
  oval(pen, ['#c0303a', '#2f6b57', '#e9bf6a'][i % 3]!, 0, -34, 3);
  oval(pen, ['#c0303a', '#2f6b57', '#e9bf6a'][i % 3]!, 0, -23, 3);
}

function paintBasket(pen: Pen): void {
  at(pen, -240, 34, () => {
    oval(pen, 'rgb(40 14 20 / 0.4)', 0, 0, 50, 8);
    for (const [x, y] of [[-24, -52], [2, -58], [26, -51], [-11, -66], [15, -69]] as const) {
      oval(pen, '#59301f', x, y, 16);
      oval(pen, '#d9a06a', x, y, 13);
      oval(pen, '#b87b48', x, y, 7);
      oval(pen, '#d9a06a', x, y, 4);
    }
    fill(pen, '#b98046', 'M-48 -46H48L40 0H-40Z');
    line(pen, '#8d5a2d', 3, 'M-46 -34H46M-44 -22H44M-42 -10H42');
    line(pen, '#d9a765', 3, 'M-34 -44L-29 -2M-17 -44L-14 -2M0 -44V-2M17 -44L14 -2M34 -44L29 -2');
    box(pen, '#8d5a2d', -52, -51, 104, 9, 4);
  });
}

/** The biscuit jar on the hearth. `lid` is how far open it is. */
export function drawJar(pen: Pen, lid: number): void {
  at(pen, JAR.x, JAR.y, () => {
    oval(pen, 'rgb(40 14 20 / 0.4)', 0, 0, 36, 6);
    fill(pen, '#dfe9e4', 'M-29 -4Q-36 -34 -26 -54H26Q36 -34 29 -4Q0 3 -29 -4Z');
    for (let i = 0; i < 9; i++) at(pen, -18 + (i % 3) * 18, -10 - Math.floor(i / 3) * 12, () => drawBiscuit(pen), noise(i) * 3, 0.62);
    fill(pen, 'rgb(255 255 255 / 0.4)', 'M-24 -14Q-28 -34 -21 -48L-15 -48Q-20 -30 -17 -12Z');
    box(pen, '#fff1d8', -17, -33, 34, 17, 3);
    // A paw print does for a label.
    oval(pen, '#8f2230', 0, -21.5, 4.6, 3.4);
    for (const [x, y] of [[-6, -26], [-2, -29], [3, -29], [7, -26]] as const) oval(pen, '#8f2230', x, y, 1.7);
    at(pen, 26, -56, () => {
      box(pen, '#b8323c', -56, -7, 60, 9, 4);
      oval(pen, '#e9bf6a', -26, -11, 6);
    }, lid * 0.7);
  });
}

export function drawBiscuit(pen: Pen): void {
  pen.fillStyle = '#d9974f';
  pen.beginPath();
  for (const [x, y] of [[-11, -4], [-11, 4], [11, -4], [11, 4]] as const) {
    pen.moveTo(x + 5.4, y);
    pen.arc(x, y, 5.4, 0, Math.PI * 2);
  }
  pen.fill();
  box(pen, '#d9974f', -11, -4.5, 22, 9);
  line(pen, '#a9672f', 1.4, 'M-5 0h.1M0 1h.1M5 -1h.1');
}

const KNITS = [
  ['#b8323c', '#f6ead2'],
  ['#d99a3c', '#7c3b22'],
  ['#2f6b62', '#f6ead2'],
  ['#3a5a80', '#e9bf6a'],
] as const;

/** A stocking hung from the mantel. `sway` is an angle. */
export function drawStocking(pen: Pen, i: number, sway: number, peek: (pen: Pen) => void): void {
  const [wool, trim] = KNITS[i % KNITS.length]!;
  at(pen, STOCKINGS[i]!, -314, () => {
    line(pen, trim, 3, 'M12 0V9');
    pen.save();
    pen.beginPath();
    pen.rect(-60, -80, 120, 92);
    pen.clip();
    peek(pen);
    pen.restore();
    fill(pen, wool, 'M-17 10H17V62Q18 76 4 84L-18 92C-40 98 -44 72 -28 68Q-16 64 -17 50Z');
    fill(pen, trim, 'M-28 68Q-44 74 -38 88Q-32 96 -22 93Q-30 80 -28 68Z');
    line(pen, trim, 2.6, 'M-15 34L-10 28L-5 34L0 28L5 34L10 28L15 34M-15 46H15');
    box(pen, trim, -21, 3, 42, 16, 5);
  }, sway);
}

/** What the other three stockings hold. */
export function drawToy(pen: Pen, i: number, up: number): void {
  at(pen, 0, 22 - up * 34, () => {
    if (i === 0) at(pen, 0, 0, () => drawBiscuit(pen), 1.3, 1.5);
    else if (i === 1) {
      fill(pen, '#7fb0c4', 'M0 -26C15 -14 13 6 4 16L12 28H-12L-4 16C-13 6 -15 -14 0 -26Z');
      oval(pen, '#2a191d', 4, -13, 2);
      line(pen, '#4e8198', 2, 'M-8 -2Q0 4 8 -2M-7 6Q0 12 7 6');
    } else {
      oval(pen, '#cddc4e', 0, 0, 15);
      line(pen, '#f6f7dd', 2.4, 'M-11 -9Q-2 0 -11 10M11 -9Q2 0 11 10');
    }
  });
}

/** A mantel clock that keeps the real time. `mouse` is how far its lodger is out. */
export function drawClock(pen: Pen, now: Date, mouse: number, time: number): void {
  at(pen, CLOCK.x, CLOCK.y, () => {
    if (mouse > 0.01) at(pen, 4, -72 - mouse * 26, () => drawMouse(pen, time));
    fill(pen, '#6d3421', 'M-50 0V-10H-42V-46C-42 -92 42 -92 42 -46V-10H50V0Z');
    fill(pen, '#8c4a2c', 'M-36 -10V-46C-36 -84 36 -84 36 -46V-10Z');
    oval(pen, '#e9bf6a', 0, -46, 29);
    oval(pen, '#fff6e0', 0, -46, 25);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      oval(pen, '#4a2418', Math.sin(a) * 20.5, -46 - Math.cos(a) * 20.5, i % 3 ? 1.1 : 2);
    }
    const minutes = now.getMinutes() + now.getSeconds() / 60;
    const hours = (now.getHours() % 12) + minutes / 60;
    const hand = (a: number, long: number, width: number): void =>
      at(pen, 0, -46, () => line(pen, '#4a2418', width, `M0 3V${-long}`), a);
    hand((hours / 12) * Math.PI * 2, 12, 3.6);
    hand((minutes / 60) * Math.PI * 2, 18, 2.4);
    oval(pen, '#b8323c', 0, -46, 2.6);
    line(pen, '#e9bf6a', 2.4, 'M-22 -5H22');
  });
}

function drawMouse(pen: Pen, time: number): void {
  const twitch = Math.sin(time * 12) * 0.8;
  oval(pen, '#a89a94', 0, 22, 14, 18);
  for (const side of [-1, 1]) {
    oval(pen, '#a89a94', side * 11, -10, 9);
    oval(pen, '#e8a9a0', side * 11, -10, 5.5);
  }
  oval(pen, '#b8aaa3', 0, 2, 13, 11.5);
  oval(pen, '#2a191d', -5, -1, 2);
  oval(pen, '#2a191d', 5, -1, 2);
  oval(pen, '#e07f7f', 0, 5 + twitch * 0.4, 2.6, 2);
  line(pen, '#f3e8df', 1, `M-5 6L-17 ${4 + twitch}M-5 8L-16 ${10 + twitch}M5 6L17 ${4 - twitch}M5 8L16 ${10 - twitch}`);
  // A nightcap, naturally.
  fill(pen, '#b8323c', 'M-11 -7Q0 -30 17 -20Q10 -16 10 -6Q0 -12 -11 -7Z');
  oval(pen, '#fff4e2', 18, -19, 4);
}

/** The portrait over the mantel. With `away`, its sitter has climbed down. */
export function drawPortrait(pen: Pen, time: number, joy: number, away: boolean): void {
  const { x, y, w, h } = PORTRAIT;
  at(pen, x, y, () => {
    box(pen, 'rgb(40 14 18 / 0.35)', -w / 2 - 10, -h / 2 - 6, w + 24, h + 24, 4);
    box(pen, '#a9742f', -w / 2 - 14, -h / 2 - 14, w + 28, h + 28, 5);
    box(pen, '#e9bf6a', -w / 2 - 9, -h / 2 - 9, w + 18, h + 18, 4);
    box(pen, '#a9742f', -w / 2 - 3, -h / 2 - 3, w + 6, h + 6, 2);
    pen.save();
    pen.beginPath();
    pen.rect(-w / 2, -h / 2, w, h);
    pen.clip();
    const sky = pen.createLinearGradient(0, -h / 2, 0, h / 2);
    sky.addColorStop(0, '#5f86a8');
    sky.addColorStop(1, '#f0c9a0');
    pen.fillStyle = sky;
    pen.fillRect(-w / 2, -h / 2, w, h);
    fill(pen, '#8d8fb8', 'M-95 40L-52 -34L-24 6L14 -44L62 20L95 -8V70H-95Z');
    fill(pen, '#fbf4ea', 'M-52 -34L-64 -13L-54 -18L-47 -11L-40 -17ZM14 -44L0 -26L10 -29L18 -21L29 -25Z');
    fill(pen, '#f2ece6', 'M-95 40Q-30 22 95 44V70H-95Z');
    if (away) {
      // Paw prints lead out of the picture.
      for (let i = 0; i < 5; i++) oval(pen, '#b9bdd2', -4 + i * 17, 44 + (i % 2) * 8, 4.5, 3);
    } else {
      at(pen, 0, 26, () => drawPanda(pen, 40, { pose: 'tucked', joy, time }));
    }
    pen.restore();
  });
}

/** The panda, off duty. 0, 0 is on the floor. */
export function drawGuest(pen: Pen, time: number, arrive: number): void {
  const breath = Math.sin(time * 1.4) * 0.02;
  const hop = Math.abs(Math.sin(arrive * Math.PI * 4)) * 24 * (1 - arrive);
  at(pen, (1 - arrive) * 150, -68 - hop, () => {
    // Asleep, but smiling, and awake for the walk over.
    drawPanda(pen, 58, { pose: 'tucked', joy: arrive < 1 ? 0.5 : 0.82, time });
  }, Math.sin(time * 0.7) * 0.03 * clamp(arrive), 1, 1 + breath);
}

export function drawYarn(pen: Pen, x: number, y: number, turn: number, r: number, home: number): void {
  // The loose end stays where the ball began.
  const mid = (home - 60 + x) / 2;
  line(pen, '#e07a5f', 2.6, `M${home - 74} ${y + r - 4}Q${mid} ${y + r + 13} ${x} ${y + r - 1}`);
  oval(pen, 'rgb(40 14 20 / 0.4)', x, y + r, r * 1.05, 5);
  oval(pen, '#d8654c', x, y, r);
  at(pen, x, y, () => {
    line(pen, '#f0957c', 2.4, 'M-17 -8Q0 -20 17 -8M-20 0Q0 -12 20 0M-18 8Q0 -3 18 8M-8 -18Q-14 0 -6 19M0 -20Q-5 0 4 20');
    line(pen, '#b04a37', 2, 'M8 -18Q4 0 12 16M-12 15Q0 5 13 14');
  }, turn);
}

/** Boots in the chimney. `down` is how far they have come, from 0 to 1. */
export function drawBoots(pen: Pen, down: number, time: number): void {
  pen.save();
  pen.beginPath();
  pen.rect(-OPENING.half, OPENING.top + 4, OPENING.half * 2, 260);
  pen.clip();
  for (const side of [-1, 1]) {
    at(pen, side * 21, OPENING.top - 80 + down * 104, () => {
      fill(pen, '#c0303a', 'M-14 -60H14V22H-14Z');
      box(pen, '#fff4e2', -18, 16, 36, 14, 6);
      fill(pen, '#251a22', 'M-13 28H13V58Q30 60 30 72H-13Z');
    }, side * 0.05 + Math.sin(time * 13 + side) * 0.22 * down, side, 1);
  }
  pen.restore();
}
