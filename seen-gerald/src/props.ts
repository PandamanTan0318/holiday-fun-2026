import { box, INK, PAINT, rod, round, shape, SHADE, SNOW, stroke, type Pen } from './ink';
import { star } from './people';
import { BOOTH, CAROUSEL, COUNTER, HIGH, onIce, RINK, STAGE, STALL_SIGNS, STREET, TREE, WIDE, type Prop } from './places';
import { randomFrom } from './looks';
import type { Loot } from './lost';

const DISPLAY = 'Ranchers, "Arial Narrow", sans-serif';
const TAU = Math.PI * 2;

function write(pen: Pen, text: string, x: number, y: number, size: number, wide: number, colour: string = INK): void {
  pen.font = `${size}px ${DISPLAY}`;
  pen.fillStyle = colour;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.fillText(text, x, y, wide);
}

/** Lights, in the market's own units, for `view.ts` to switch on. */
export interface Lamp {
  readonly x: number;
  readonly y: number;
  readonly reach: number;
}
export const lampsOf = ({ kind, x, y, variant, wide, high }: Prop): Lamp[] => {
  switch (kind) {
    case 'stall': return [{ x, y: y - 74, reach: 190 }];
    case 'booth': return [{ x, y: y - 74, reach: 260 }];
    case 'lamp': return [{ x, y: y - 122, reach: 210 }];
    case 'house': return variant % 3 === 1 ? [{ x, y: y - 40, reach: 120 }] : [{ x: x + (variant % 2 ? -34 : 30), y: y - 135, reach: 100 }, { x, y: y - 40, reach: 130 }];
    case 'hall': return [{ x, y: y - high * 0.86, reach: 90 }, { x: x - wide / 2, y: y - 50, reach: 160 }, { x: x + wide / 2, y: y - 50, reach: 160 }];
    case 'great-tree': return [{ x, y: y - 130, reach: 330 }, { x, y: y - 330, reach: 250 }, { x, y: y - 520, reach: 200 }];
    case 'grotto': return [{ x, y: y - 60, reach: 230 }];
    case 'carousel-pole': return [{ x, y: y - 130, reach: 380 }];
    case 'brazier': return [{ x, y: y - 34, reach: 170 }];
    default: return [];
  }
};

/** Strings of bulbs, as points with a colour, that shine at night. */
export interface Bulb {
  readonly x: number;
  readonly y: number;
  readonly colour: string;
}
const BULB_COLOURS = [PAINT.yellow, PAINT.red, '#6fd08c', '#74b8f2', PAINT.pink] as const;
export function bulbsOf({ kind, x, y, wide, high }: Prop): Bulb[] {
  const bulbs: Bulb[] = [];
  const string = (x0: number, y0: number, x1: number, y1: number, sag: number, count: number): void => {
    for (let i = 0; i <= count; i++) {
      const part = i / count;
      bulbs.push({ x: x + x0 + (x1 - x0) * part, y: y + y0 + (y1 - y0) * part + Math.sin(part * Math.PI) * sag, colour: BULB_COLOURS[i % BULB_COLOURS.length]! });
    }
  };
  if (kind === 'stall') string(-88, -106, 88, -106, 7, 11);
  if (kind === 'booth') string(-114, -122, 114, -122, 9, 15);
  if (kind === 'great-tree') for (const [top, half, sag] of [[-105, 152, 34], [-190, 128, 32], [-275, 100, 28], [-352, 76, 24], [-428, 50, 18]] as const) string(-half, top, half, top, sag, Math.round(half / 8));
  if (kind === 'carousel-roof') string(-wide + 12, -high + 112, wide - 12, -high + 112, 26, 24);
  if (kind === 'grotto') string(-116, -112, 116, -112, -46, 13);
  return bulbs;
}

/** Room around a thing's foot: to each side, above and below. */
export function roomFor({ kind, wide, high }: Prop): { side: number; up: number; down: number } {
  const down = kind === 'stage' ? STAGE.ry + 34 : kind === 'carousel-floor' ? 100 : 14;
  return { side: wide + 26, up: high + 48, down };
}

export function drawProp(pen: Pen, prop: Prop): void {
  drawBare(pen, prop);
  for (const { x, y, colour } of bulbsOf(prop)) round(pen, x - prop.x, y - prop.y, 2.6, 3.2, colour, 1);
}

function drawBare(pen: Pen, { kind, variant, wide, high }: Prop): void {
  switch (kind) {
    case 'house': return house(pen, wide, high, variant);
    case 'hall': return hall(pen, wide, high);
    case 'stall': return stall(pen, variant);
    case 'booth': return booth(pen);
    case 'great-tree': return greatTree(pen);
    case 'stage': return stage(pen);
    case 'grotto': return grotto(pen);
    case 'lamp': return lamp(pen);
    case 'fir': return fir(pen, high);
    case 'snowman': return snowman(pen, variant);
    case 'fence': return fence(pen, wide);
    case 'donkey': return donkey(pen);
    case 'llama': return llama(pen);
    case 'sheep': return sheep(pen, variant);
    case 'carousel-floor': return carouselFloor(pen);
    case 'carousel-pole': return carouselPole(pen);
    case 'carousel-roof': return carouselRoof(pen, wide, high);
    case 'wall': return snowWall(pen, wide);
    case 'brazier': return brazier(pen);
    case 'bench': return bench(pen);
    case 'parcels': return parcels(pen, variant);
  }
}

const FRONTS = ['#f0b48a', '#f4d58a', '#9cc7c4', '#e88f7d', '#c9b8dc', '#a9cf9f', '#f3c3c5'] as const;
const ROOFS = ['#a4473d', '#5d6a8c', '#7b4f3c', '#3f7a72'] as const;

function house(pen: Pen, half: number, high: number, variant: number): void {
  const front = FRONTS[variant % FRONTS.length]!;
  const roof = ROOFS[variant % ROOFS.length]!;
  const eaves = -high + 74;
  box(pen, -half, eaves, half * 2, -eaves, front, 2);
  if (variant % 3 === 0) {
    // Stepped, as in Bruges.
    let steps = `M${-half} ${eaves}`;
    for (let i = 0; i < 5; i++) steps += `V${eaves - (i + 1) * 15}H${-half + ((i + 1) * half * 0.82) / 5}`;
    steps += `H${half * 0.18}`;
    for (let i = 4; i >= 0; i--) steps += `H${half - ((i + 1) * half * 0.82) / 5}V${eaves - i * 15}H${half - (i * half * 0.82) / 5}`;
    shape(pen, `${steps}Z`, front, 2);
    for (let i = 0; i < 5; i++) for (const side of [-1, 1]) shape(pen, `M${side * (half - (i * half * 0.82) / 5)} ${eaves - (i + 1) * 15}h${(-side * half * 0.82) / 5}v-5h${(side * half * 0.82) / 5}z`, '#fff', 1.2);
    round(pen, 0, eaves - 32, 11, 11, '#3e4f7a');
  } else {
    shape(pen, `M${-half - 8} ${eaves + 4}L${-half * 0.35} ${-high}H${half * 0.35}L${half + 8} ${eaves + 4}Z`, roof, 2);
    for (let row = 1; row < 5; row++) {
      const at = -high + row * 15.6;
      const reach = half * (0.35 + 0.65 * (row / 5));
      for (let x = -reach + 8; x < reach - 6; x += 14) stroke(pen, `M${(x + (row % 2) * 7).toFixed(1)} ${at}q4 4 8 0`, 'rgb(38 48 77 / 45%)', 1.2);
    }
    shape(pen, `M${-half * 0.35 - 6} ${-high + 9}Q${-half * 0.3} ${-high - 9} 0 ${-high - 7}T${half * 0.35 + 6} ${-high + 9}Q${half * 0.2} ${-high + 16} ${half * 0.12} ${-high + 7}T${-half * 0.12} ${-high + 11}T${-half * 0.35 - 6} ${-high + 9}Z`, '#fff');
    const chimney = variant % 2 ? half * 0.52 : -half * 0.62;
    box(pen, chimney, -high + 2, 18, 34, '#b8705a');
    box(pen, chimney - 3, -high - 4, 24, 8, '#fff');
  }
  if (variant === 4) {
    // A cat, who has nothing to do with any of this.
    shape(pen, `M-8 ${-high - 6}q-4-14 2-18l-1-8 5 4h4l5-4-1 8q6 6 4 18z`, INK, 0);
    stroke(pen, `M9 ${-high - 8}q12 2 9 13`, INK, 3);
  }
  // Windows. The one with somebody in it is open.
  const open = variant % 3 !== 1;
  const middle = variant % 2 ? -34 : 30;
  for (const at of [-half + 20, -half + 58, half - 82, half - 44]) window(pen, at, eaves + 14, variant);
  for (const at of [-half + 16, half - 40]) if (Math.abs(at + 12 - middle) > (open ? 52 : 34)) window(pen, at, -160, variant);
  if (open) {
    box(pen, middle - 19, -168, 38, 50, '#ffd98a', 2);
    for (const side of [-1, 1]) box(pen, middle + side * 28 - 9, -168, 18, 50, roof);
    box(pen, middle - 24, -118, 48, 6, '#fff');
  } else window(pen, middle - 12, -160, variant);
  // The shop.
  const [a, b] = [PAINT[(['red', 'green', 'blue', 'purple'] as const)[variant % 4]!], '#fff7e6'];
  box(pen, -half + 14, -78, half * 2 - 68, 60, '#ffe2a0');
  for (let i = 0; i < 5; i++) {
    const at = -half + 30 + i * ((half * 2 - 98) / 4);
    if (variant % 3 === 0) round(pen, at, -30, 8, 9, PAINT[(['orange', 'yellow', 'pink'] as const)[i % 3]!], 1.2);
    else if (variant % 3 === 1) box(pen, at - 7, -20 - 16 - (i % 2) * 12, 14, 16 + (i % 2) * 12, PAINT[(['red', 'blue', 'green'] as const)[i % 3]!], 1.2);
    else shape(pen, `M${at - 8}-20l8-26 8 26z`, PAINT[(['green', 'yellow', 'red'] as const)[i % 3]!], 1.2);
  }
  box(pen, -half + 14, -20, half * 2 - 68, 20, roof);
  box(pen, half - 44, -64, 30, 64, a, 2);
  round(pen, half - 29, -40, 8, 8, null, 5);
  pen.strokeStyle = '#3d9464';
  pen.lineWidth = 3;
  pen.stroke();
  round(pen, half - 20, -28, 1.6, 1.6, PAINT.yellow, 0.8);
  awning(pen, -half + 8, half - 48, -86, 22, a, b);
}

function window(pen: Pen, x: number, y: number, variant: number): void {
  box(pen, x, y, 24, 32, variant % 2 ? '#ffe2a0' : '#4c5f8d');
  stroke(pen, `M${x + 12} ${y}v32M${x} ${y + 15}h24`, '#fff7e6', 1.8);
  box(pen, x, y, 24, 32, null);
  shape(pen, `M${x - 3} ${y + 32}q15-7 30 0v4h-30z`, '#fff', 1.2);
}

function awning(pen: Pen, left: number, right: number, top: number, high: number, a: string, b: string): void {
  const count = Math.max(4, Math.round((right - left) / 20));
  const step = (right - left) / count;
  for (let i = 0; i < count; i++) {
    const x = left + i * step;
    shape(pen, `M${x.toFixed(1)} ${top}h${step.toFixed(1)}v${high}q${(-step / 2).toFixed(1)} 11 ${(-step).toFixed(1)} 0z`, i % 2 ? b : a, 1.3);
  }
}

function hall(pen: Pen, half: number, high: number): void {
  box(pen, -half, -220, half * 2, 220, '#f6e3bd', 2);
  shape(pen, `M${-half - 8}-218L${-half + 40}-276H${half - 40}L${half + 8}-218Z`, '#3f7a72', 2);
  shape(pen, `M${-half + 36}-272Q${-half + 90}-290 -60-280H60Q${half - 90}-290 ${half - 36}-272Q100-262 60-270H-60Q-100-262 ${-half + 36}-272Z`, '#fff');
  box(pen, -48, -high + 56, 96, high - 56, '#f6e3bd', 2);
  shape(pen, `M-56 ${-high + 58}L0 ${-high - 4}L56 ${-high + 58}Z`, '#3f7a72', 2);
  shape(pen, `M-24 ${-high + 24}L0 ${-high - 6}L24 ${-high + 24}Q12 ${-high + 16} 0 ${-high + 26}T-24 ${-high + 24}Z`, '#fff');
  round(pen, 0, -high + 92, 28, 28, '#fff', 2.4);
  for (let i = 0; i < 12; i++) round(pen, Math.sin((i / 12) * TAU) * 22, -high + 92 + Math.cos((i / 12) * TAU) * 22, 1.5, 1.5, INK, 0);
  stroke(pen, `M0 ${-high + 92}v-17M0 ${-high + 92}l11 6`, INK, 2.6);
  for (let i = 0; i < 4; i++) for (const side of [-1, 1]) for (const y of [-196, -140]) {
    const x = side * (74 + i * 34);
    shape(pen, `M${x - 10} ${y + 36}v-24q0-12 10-12t10 12v24z`, (i + y) % 3 ? '#ffe2a0' : '#4c5f8d');
    stroke(pen, `M${x} ${y}v36`, '#fff7e6', 1.6);
  }
  for (let i = 0; i < 4; i++) for (const side of [-1, 1]) shape(pen, `M${side * (74 + i * 34) - 13} 0v-52q0-16 13-16t13 16v52z`, '#d6b98a');
  shape(pen, 'M-28 0v-72q0-28 28-28t28 28v72z', '#8a5a34', 2);
  stroke(pen, 'M0-100v100', INK, 2);
  for (const side of [-1, 1]) round(pen, side * 14, -46, 7, 7, '#3d9464', 1.2);
  box(pen, -86, -128, 172, 20, '#e2432f');
  write(pen, 'Merry Christmas, and mind the ice', 0, -117.5, 13, 164, '#fff');
}

const TRIMS = [['red', 'white'], ['green', 'white'], ['blue', 'yellow'], ['purple', 'pink'], ['orange', 'white'], ['pink', 'white']] as const;

/** A counter with room behind it for somebody. */
function cabin(pen: Pen, half: number, sign: string, trims: readonly [string, string], inside: string): void {
  box(pen, -half + 8, -124, half * 2 - 16, 80, inside, 2);
  for (let i = 0; i < 2; i++) stroke(pen, `M${-half + 12} ${-104 + i * 26}h${half * 2 - 24}`, 'rgb(38 48 77 / 25%)', 2);
  for (const side of [-1, 1]) box(pen, side * (half - 6) - 4, -130, 8, 130, '#b98250', 1.6);
  box(pen, -half, -COUNTER, half * 2, COUNTER, '#c98f58', 2);
  for (let x = -half + 16; x < half; x += 16) stroke(pen, `M${x} ${-COUNTER + 8}V-2`, 'rgb(38 48 77 / 30%)', 1.3);
  box(pen, -half - 5, -COUNTER - 6, half * 2 + 10, 9, '#e6b57c', 1.6);
  awning(pen, -half - 6, half + 6, -146, 26, trims[0], trims[1]);
  shape(pen, `M${-half - 10}-143Q${-half - 8}-160 ${-half + 20}-157Q0-166 ${half - 24}-157Q${half + 10}-160 ${half + 10}-143Q${half - 10}-136 ${half - 30}-142T0-140T${-half + 30}-142T${-half - 10}-143Z`, '#fff');
  box(pen, -half + 22, -COUNTER + 11, half * 2 - 44, 24, '#fff7e6', 1.6);
  write(pen, sign, 0, -COUNTER + 23.5, 17, half * 2 - 54);
}

function stall(pen: Pen, variant: number): void {
  const [a, b] = TRIMS[variant % TRIMS.length]!;
  cabin(pen, 90, STALL_SIGNS[variant]!, [PAINT[a], PAINT[b]], '#6d5a72');
  // The keeper needs the middle, so the goods go to the sides.
  for (const side of [-1, 1]) for (let i = 0; i < 3; i++) goods(pen, variant, side * (44 + i * 15), -COUNTER - 6, i);
  for (let i = 0; i < 5; i++) hanging(pen, variant, -72 + i * 36, -118, i);
}

const BRIGHT = ['red', 'yellow', 'green', 'blue', 'pink', 'orange'] as const;
function goods(pen: Pen, variant: number, x: number, y: number, i: number): void {
  const colour = PAINT[BRIGHT[(variant + i) % BRIGHT.length]!];
  switch (variant % 8) {
    case 0: case 3: case 7: return box(pen, x - 7, y - 9 - (i % 2) * 5, 14, 9 + (i % 2) * 5, colour, 1.2);
    case 1: return rod(pen, `M${x} ${y}v-16`, '#a8452c', 3.5);
    case 2: return round(pen, x, y - 5, 7, 5, '#8a5a34', 1.2);
    case 4: return shape(pen, `M${x - 8} ${y}v-8l14-5v13z`, PAINT.yellow, 1.2);
    case 5: return round(pen, x, y - 6, 6, 6, colour, 1.2);
    case 6:
      box(pen, x - 3, y - 16 + i * 3, 6, 16 - i * 3, '#fff7e6', 1.1);
      return round(pen, x, y - 20 + i * 3, 2, 3, PAINT.orange, 0.8);
  }
}
function hanging(pen: Pen, variant: number, x: number, y: number, i: number): void {
  const colour = PAINT[BRIGHT[(variant * 2 + i) % BRIGHT.length]!];
  if (i === 2) return; // Somebody's head goes here.
  stroke(pen, `M${x} ${y}v8`, INK, 1);
  if (variant === 0 || variant === 15) shape(pen, `M${x - 3} ${y + 8}h7v12h7q3 5-2 6h-12z`, colour, 1.1);
  else if (variant % 4 === 1) round(pen, x, y + 14, 6, 6, colour, 1.2);
  else if (variant % 4 === 2) star(pen, x, y + 15, 7);
  else shape(pen, `M${x - 6} ${y + 20}q1-12 6-12t6 12z`, colour, 1.1);
}

function booth(pen: Pen): void {
  cabin(pen, 114, 'Lost and found', [PAINT.yellow, PAINT.red], '#4c5f8d');
  // What has been handed in so far.
  round(pen, -84, -66, 9, 10, '#b5793f', 1.2);
  round(pen, -84, -80, 7, 6.5, '#b5793f', 1.2);
  shape(pen, 'M58-56v-14q0-6 6-6t6 6v3l6-2v13z', PAINT.red, 1.2);
  shape(pen, 'M84-56l2-18h12l2 18z', INK, 1);
  stroke(pen, 'M80-56h24', INK, 3);
  stroke(pen, 'M-58-56v-22q0-7-6-7', '#8a5a34', 3);
  box(pen, -40, -190, 80, 30, '#fff7e6', 2);
  stroke(pen, 'M-30-160v14M30-160v14', INK, 3);
  write(pen, 'Ask here', 0, -174.5, 20, 72);
}

function greatTree(pen: Pen): void {
  box(pen, -20, -60, 40, 60, '#8a5a34', 2);
  shape(pen, 'M-46 0L-38-34H38L46 0Z', PAINT.red, 2);
  const tiers = [[-34, 188, -190], [-118, 160, -272], [-204, 130, -350], [-284, 102, -424], [-362, 74, -492], [-432, 46, -540]] as const;
  for (const [foot, half, top] of tiers) {
    let edge = `M0 ${top}Q${half * 0.5} ${(top + foot) / 2 + 14} ${half} ${foot}`;
    const count = Math.max(3, Math.round(half / 22));
    for (let i = 0; i < count; i++) edge += `q${-half / count} 15 ${(-half * 2) / count} ${i < count / 2 ? 4 : -4}`;
    edge += `Q${-half * 0.5} ${(top + foot) / 2 + 14} 0 ${top}Z`;
    shape(pen, edge, '#2a7a53', 2);
    // Snow lies on the left of every branch.
    stroke(pen, `M${-half * 0.9} ${foot - 5}Q${-half * 0.55} ${(top + foot) / 2 + 26} ${-half * 0.24} ${top + (foot - top) * 0.38}`, '#fff', 6);
  }
  const random = randomFrom(77);
  for (const [foot, half, top] of tiers) {
    const count = Math.round(half / 16);
    for (let i = 0; i < count; i++) {
      const down = 0.45 + random() * 0.45;
      const x = (random() * 1.5 - 0.6) * half * down;
      round(pen, x, top + (foot - top) * down, 6.5, 6.5, PAINT[BRIGHT[Math.floor(random() * 6)]!], 1.4);
    }
  }
  star(pen, 0, -552, 27);
}

function stage(pen: Pen): void {
  const { rx, ry } = STAGE;
  shape(pen, `M${-rx} 0v18a${rx} ${ry} 0 0 0 ${rx * 2} 0v-18z`, '#b5502f', 2);
  round(pen, 0, 0, rx, ry, '#e6b57c', 2);
  for (let i = -3; i <= 3; i++) stroke(pen, `M${i * 44 - 8} ${ry * 0.55 + 18}q4 12 8 0`, '#fff7e6', 2);
}

function grotto(pen: Pen): void {
  shape(pen, 'M-134 0C-150-70-120-150-60-166C-30-200 40-200 66-164C124-150 150-70 134 0Z', '#fff', 2);
  stroke(pen, 'M-104-60q8-50 44-66M92-90q-4-30-30-40', SHADE, 5);
  shape(pen, 'M-54 0v-62q0-46 54-46t54 46v62z', '#6b3345', 2);
  box(pen, -26, -62, 52, 62, '#ffd98a', 1.5);
  shape(pen, 'M-26-20h52v20h-52z', PAINT.red, 1.5);
  for (const side of [-1, 1]) {
    rod(pen, `M${side * 72} 0v-66q0-14 ${side * 11}-14t${side * 11} 14`, '#fff', 8);
    for (let i = 0; i < 6; i++) stroke(pen, `M${side * 72 - 4} ${-4 - i * 11}l8-5`, PAINT.red, 4);
  }
  box(pen, -62, -148, 124, 30, PAINT.red, 2);
  write(pen, 'Santa is IN', 0, -132.5, 22, 112, '#fff');
}

function lamp(pen: Pen): void {
  round(pen, 0, -2, 12, 4, '#fff', 1.2);
  rod(pen, 'M0-4V-108', INK, 3.5);
  stroke(pen, 'M0-98h13', INK, 2.4);
  shape(pen, 'M-8-110L-10-130H10L8-110Z', '#ffe9a8', 1.6);
  shape(pen, 'M-13-130L0-141L13-130Z', INK, 1);
  shape(pen, 'M-12-132Q0-148 12-132Q0-137-12-132Z', '#fff', 1);
}

function fir(pen: Pen, high: number): void {
  const wide = high * 0.4;
  box(pen, -4, -10, 8, 10, '#8a5a34');
  for (const [foot, part, top] of [[-7, 1, -0.5], [-high * 0.3, 0.76, -0.76], [-high * 0.56, 0.5, -1]] as const) {
    shape(pen, `M0 ${high * top}L${wide * part} ${foot}Q${wide * part * 0.5} ${foot + 7} 0 ${foot + 2}T${-wide * part} ${foot}Z`, '#33885f');
  }
  box(pen, -2, -high * 0.36, 20, 12, '#fff7e6', 1.1);
  write(pen, `€${20 + (Math.round(high) % 9) * 3}`, 8, -high * 0.36 + 6.5, 9, 18);
}

function snowman(pen: Pen, variant: number): void {
  round(pen, 0, -20, 25, 20, '#fff', 2);
  round(pen, 0, -48, 18, 16, '#fff', 2);
  round(pen, 0, -71, 13, 12, '#fff', 2);
  stroke(pen, 'M-17-50l-16-13M-27-58l-8 1M17-50l17-9M27-55l3-8', '#7a4a2c', 2.4);
  for (const y of [-53, -44]) round(pen, 0, y, 1.8, 1.8, INK, 0);
  for (const side of [-1, 1]) round(pen, side * 4.5, -74, 1.4, 1.4, INK, 0);
  shape(pen, 'M0-71l13 3-13 2z', PAINT.orange, 1);
  const colour = PAINT[BRIGHT[variant % BRIGHT.length]!];
  switch (variant % 4) {
    case 0: shape(pen, 'M-9-82l-1-17h20l-1 17z', INK); stroke(pen, 'M-15-82h30', INK, 3.5); break;
    case 1: shape(pen, 'M-12-79q0-16 12-16t12 16z', colour); round(pen, 0, -96, 4, 4, '#fff', 1.2); break;
    case 2: shape(pen, 'M-11-80l4-16h14l4 16z', '#9aa9bd'); break;
    case 3: for (const side of [-1, 1]) rod(pen, `M${side * 5}-82q${side * 6}-8 ${side * 3}-18M${side * 9}-91l${side * 7}-4`, '#a8713f', 2.4);
  }
  if (variant % 4 !== 2) rod(pen, 'M-11-60q11 6 22 0M7-58l2 13', colour, 4.5);
  round(pen, 0, -4, 9, 7, PAINT.blue, 1.2);
  write(pen, `${variant + 1}`, 0, -3.5, 10, 14, '#fff');
}

function fence(pen: Pen, half: number): void {
  for (const y of [-24, -12]) rod(pen, `M${-half} ${y}H${half}`, '#c98f58', 4);
  for (let x = -half; x <= half; x += half / 4) {
    box(pen, x - 4, -32, 8, 32, '#b98250');
    shape(pen, `M${x - 6}-31q6-8 12 0z`, '#fff', 1.1);
  }
}

function donkey(pen: Pen): void {
  const coat = '#8f93a6';
  for (const x of [-26, -16, 12, 22]) rod(pen, `M${x}-26V-2`, coat, 5);
  shape(pen, 'M-32-44C-34-20 26-18 28-34L30-50Q-4-52-32-44Z', coat);
  shape(pen, 'M14-42L28-66Q38-72 44-62L52-50Q50-42 42-46L34-50L26-30Z', coat);
  shape(pen, 'M28-64l-7-19q7 1 11 16zM34-67l1-19q7 5 4 19z', coat, 1.3);
  round(pen, 48, -48, 5, 4.5, '#e4e2e6', 1.2);
  round(pen, 38, -58, 1.5, 1.8, INK, 0);
  stroke(pen, 'M-32-42q-8 8-6 18', INK, 2);
  stroke(pen, 'M17-46l9-17', INK, 3);
}
function llama(pen: Pen): void {
  const wool = '#f6e8cf';
  for (const x of [-18, -9, 8, 16]) rod(pen, `M${x}-28V-2`, wool, 5);
  shape(pen, 'M-28-46Q-30-28-18-24Q-2-18 14-24Q24-26 22-44L20-78Q14-86 6-78L4-52Q-16-58-28-46Z', wool);
  shape(pen, 'M4-78Q6-92 16-90Q28-88 30-80Q30-74 22-74Q8-68 4-78Z', wool);
  shape(pen, 'M7-88l-1-13q6 1 7 12zM14-90l3-12q4 4 2 13z', wool, 1.2);
  round(pen, 17, -82, 1.5, 1.8, INK, 0);
  rod(pen, 'M4-58q9 5 18 0', PAINT.red, 4);
  stroke(pen, 'M23-77q3 1 5-1', INK, 1.2);
}
function sheep(pen: Pen, variant: number): void {
  const side = variant % 2 ? -1 : 1;
  stroke(pen, 'M-8-10v9M-3-10v9M5-10v9M10-10v9', INK, 2.6);
  shape(pen, 'M-16-12q-8-4-3-11 0-9 10-8 6-6 12 0 10-2 11 7 6 8-3 12-6 6-12 2-8 5-15-2z', '#fff');
  round(pen, side * 18, -20, 7, 6, INK, 1);
  stroke(pen, `M${side * 13}-24l${side * -5} 3`, INK, 3);
  round(pen, side * 20, -20, 1.2, 1.2, '#fff', 0);
}

function carouselFloor(pen: Pen): void {
  shape(pen, 'M-196 0v20a196 66 0 0 0 392 0v-20z', PAINT.red, 2);
  round(pen, 0, 0, 196, 66, '#f3cf90', 2);
  for (let i = 0; i < 12; i++) {
    const turn = (i / 12) * TAU;
    stroke(pen, `M${Math.cos(turn) * 60} ${Math.sin(turn) * 20}L${Math.cos(turn) * 190} ${Math.sin(turn) * 63}`, '#d9a95f', 2);
  }
  for (let i = 1; i < 10; i++) {
    const turn = (i / 10) * Math.PI;
    star(pen, Math.cos(turn) * 192, Math.sin(turn) * 65 + 10, 7);
  }
}
function carouselPole(pen: Pen): void {
  shape(pen, 'M-34 4V-250H34V4Q0 16-34 4Z', '#fff7e6', 2);
  for (let i = 0; i < 3; i++) {
    shape(pen, `M-22 ${-24 - i * 76}q0-44 22-44t22 44z`, [PAINT.blue, PAINT.pink, PAINT.green][i]!);
    star(pen, 0, -42 - i * 76, 9);
  }
}
function carouselRoof(pen: Pen, half: number, high: number): void {
  // Its foot is at the front of the floor, and it hangs above.
  const eaves = -high + 100;
  const count = 10;
  for (let i = 0; i < count; i++) {
    const [a, b] = [Math.cos(Math.PI - (i / count) * Math.PI), Math.cos(Math.PI - ((i + 1) / count) * Math.PI)];
    const [ay, by] = [Math.sin((i / count) * Math.PI) * 34, Math.sin(((i + 1) / count) * Math.PI) * 34];
    const colour = i % 2 ? '#fff7e6' : PAINT.red;
    shape(pen, `M0 ${-high + 6}Q${a * half * 0.42} ${eaves - 44} ${a * half} ${eaves + ay}L${b * half} ${eaves + by}Q${b * half * 0.42} ${eaves - 44} 0 ${-high + 6}Z`, colour, 1.6);
    shape(pen, `M${a * half} ${eaves + ay}v20Q${((a + b) / 2) * half} ${eaves + (ay + by) / 2 + 38} ${b * half} ${eaves + by + 20}v-20Z`, i % 2 ? PAINT.red : '#fff7e6', 1.6);
  }
  shape(pen, `M-60 ${-high + 46}Q-20 ${-high - 6} 0 ${-high - 4}T66 ${-high + 50}Q40 ${-high + 44} 24 ${-high + 54}T-20 ${-high + 50}T-60 ${-high + 46}Z`, '#fff', 1.5);
  star(pen, 0, -high - 12, 15);
}

/** A carousel horse, with its back at the origin. */
export function drawHorse(pen: Pen, colour: string): void {
  rod(pen, 'M0 30V-140', '#e9bf5a', 3);
  shape(pen, 'M-20 14l-5 13M-14 14l3 14M12 14l10 9M8 14l-3 14', null, 5);
  shape(pen, 'M-24 2C-28 16-14 20 0 18C14 20 22 12 20 2L30-14Q38-10 41-16L32-30L27-36L25-29Q16-26 13-6Q-6 4-24 2Z', '#fff');
  stroke(pen, 'M26-31Q15-26 13-8', colour, 5);
  stroke(pen, 'M-24 4q-12 2-11 16', colour, 5);
  shape(pen, 'M-9-1Q0 4 10-3L12 9Q0 14-10 10Z', colour, 1.2);
  round(pen, 31, -22, 1.4, 1.4, INK, 0);
}

function snowWall(pen: Pen, half: number): void {
  for (let row = 0; row < 3; row++) for (let i = 0; i < 6 - row; i++) {
    const wide = (half * 2) / 6;
    shape(pen, `M${-half + i * wide + (row * wide) / 2} ${-row * 14}v-12q${wide / 2}-6 ${wide} 0v12z`, '#fff', 1.5);
  }
}
function brazier(pen: Pen): void {
  stroke(pen, 'M-10-4L-7-20M10-4L7-20', INK, 3);
  shape(pen, 'M0-20q-16-12-6-24 2 6 5 6-2-14 6-18 0 10 6 14t-1 22z', PAINT.orange, 1.4);
  shape(pen, 'M0-20q-7-6-1-14 7 6 1 14z', PAINT.yellow, 0);
  shape(pen, 'M-17-26H17L12-10Q0-6-12-10Z', '#59607a');
}
function bench(pen: Pen): void {
  stroke(pen, 'M-34-14V-1M34-14V-1', INK, 4);
  box(pen, -42, -34, 84, 8, '#c98f58');
  box(pen, -42, -18, 84, 7, '#c98f58');
  shape(pen, 'M-40-18q20-8 44-3t36 0v4h-80z', '#fff', 1.1);
}
function parcels(pen: Pen, variant: number): void {
  const colours = [...BRIGHT.slice(variant), ...BRIGHT];
  for (const [i, [x, y, wide, high]] of ([[-42, 0, 34, 26], [-6, 0, 44, 20], [-28, -26, 26, 18], [4, -20, 24, 24]] as const).entries()) {
    box(pen, x, y - high, wide, high, PAINT[colours[i]!]);
    box(pen, x + wide / 2 - 2.5, y - high, 5, high, '#fff7e6', 0);
    box(pen, x, y - high, wide, high, null);
    shape(pen, `M${x + wide / 2} ${y - high}q-9-9-9-2t9 2q9-9 9-2t-9 2z`, '#fff7e6', 1.1);
  }
}

/** Gerald, on his way to the right. */
export function drawGerald(pen: Pen, stride: number, loot: Loot | null): void {
  const coat = '#a2592d';
  const step = Math.sin(stride) * 5;
  for (const [x, way] of [[-15, 1], [-11, -1], [11, -1], [15, 1]] as const) rod(pen, `M${x}-8L${(x + step * way).toFixed(1)}-1.5`, coat, 3.2);
  stroke(pen, `M-20-14Q-28-18-27 ${-25 + step * 0.6}`, INK, 5);
  stroke(pen, `M-20-14Q-28-18-27 ${-25 + step * 0.6}`, coat, 2.8);
  shape(pen, 'M-21-15Q-22-6-14-6H14Q22-6 21-16Q0-20-21-15Z', coat);
  round(pen, 21, -20, 7.5, 7, coat);
  shape(pen, 'M23-24Q36-22 37-18Q36-14 24-15Z', coat);
  round(pen, 37, -19, 2, 1.8, INK, 0);
  round(pen, 24, -22, 1.4, 1.6, INK, 0);
  shape(pen, 'M17-26Q10-22 12-12Q17-10 20-18Z', '#7c3f1d', 1.3);
  rod(pen, 'M19-26q-3-6-1-12M17.5-32l-5-3M24-26q3-6 3-11M26-32l5-3', '#e3b26c', 1.8);
  stroke(pen, 'M14-13q3 4 8 1', PAINT.red, 3);
  if (loot === 'sausages') {
    for (let i = 0; i < 4; i++) round(pen, 34 - i * 11, -11 + Math.sin(i * 1.4) * 2 + i * 1.6, 5.5, 2.8, '#c2553a', 1.1);
  } else if (loot === 'glove') shape(pen, 'M33-15h6v4l3-1 1 3-4 3v3h-7q-2-7 1-12z', PAINT.blue, 1.1);
  else if (loot === 'bauble') round(pen, 38, -11, 5, 5, PAINT.yellow, 1.2);
  else if (loot === 'santa-hat') {
    shape(pen, 'M30-16L42-14Q43 0 34 1Q36-6 30-16Z', PAINT.red, 1.2);
    round(pen, 34, 1, 2.6, 2.6, '#fff', 1);
  }
}

/** Three toes and a pad. */
export function drawPrint(pen: Pen): void {
  round(pen, 0, 1.5, 3.2, 2.4, '#6f86a8', 0);
  for (const x of [-3.2, 0, 3.2]) round(pen, x, -2.6 - (x ? 0 : 1), 1.3, 1.5, '#6f86a8', 0);
}

export function drawPickle(pen: Pen): void {
  stroke(pen, 'M0-13v5', INK, 1);
  box(pen, -2, -10.5, 4, 3, PAINT.yellow, 0.8);
  shape(pen, 'M-3-7Q3-10 4.5-3Q6 5 1 7Q-4 7-5 0Q-5.5-5-3-7Z', '#67b53f', 1.3);
  stroke(pen, 'M-2-4q-1.5 4 0 8M2-1v1M0 3v.5', '#c9f29a', 1.4);
}

/** The ground, the sky behind the roofs, and what has been trodden into the snow. */
export function drawGround(pen: Pen, left: number, top: number, wide: number, high: number): void {
  const sky = pen.createLinearGradient(0, -200, 0, STREET);
  sky.addColorStop(0, '#9fd0e8');
  sky.addColorStop(1, '#dff0f4');
  pen.fillStyle = sky;
  pen.fillRect(left, top, wide, high);
  shape(pen, HILLS, '#c3dcea', 0);
  box(pen, left, STREET - 2, wide, Math.max(0, top + high - STREET + 2), SNOW, 0);
  // Paths that a day's worth of boots have made.
  pen.globalAlpha = 0.55;
  stroke(pen, `M-60 ${STREET + 74}H${WIDE + 60}M-60 712Q500 690 1240 700M1810 806Q2300 800 ${WIDE + 60} 812M-60 1212Q700 1240 1500 1206T${WIDE + 60} 1232M-60 1476Q900 1450 1500 1476T${WIDE + 60} 1466M680 1916Q1700 1900 ${WIDE + 60} 1912M1270 700Q1190 1000 1280 1220T1240 1920M1740 700Q1830 1000 1730 1220T1700 1920M2150 690Q2080 1000 2170 1460`, SHADE, 54);
  pen.globalAlpha = 1;
  const { x, y, rx, ry } = RINK;
  round(pen, x, y + 5, rx + 16, ry + 15, '#dfe8f1', 1.8);
  round(pen, x, y, rx, ry, '#a9dbea', 2);
  pen.save();
  pen.beginPath();
  pen.ellipse(x, y, rx, ry, 0, 0, TAU);
  pen.clip();
  stroke(pen, SCRATCHES, '#d8f1f7', 2);
  pen.restore();
  round(pen, TREE.x, TREE.y - 8, 205, 40, SHADE, 0);
  round(pen, CAROUSEL.x, CAROUSEL.y + 14, 222, 80, SHADE, 0);
  round(pen, BOOTH.x, BOOTH.y, 140, 18, SHADE, 0);
  stroke(pen, TREAD, '#c3d4e5', 2.2);
}
const HILLS = (() => {
  let path = `M-300 ${STREET}V150`;
  for (let x = -300; x <= WIDE + 300; x += 300) path += `Q${x + 150} ${(x / 300) % 2 ? 40 : 110} ${x + 300} 150`;
  return `${path}V${STREET}Z`;
})();
const SCRATCHES = (() => {
  const random = randomFrom(5);
  let path = '';
  for (let i = 0; i < 34; i++) path += `M${RINK.x + (random() * 2 - 1) * RINK.rx} ${RINK.y + (random() * 2 - 1) * RINK.ry}q${20 + random() * 50} ${random() * 26 - 13} ${50 + random() * 90} ${random() * 20 - 10}`;
  return path;
})();
const TREAD = (() => {
  const random = randomFrom(9);
  let path = '';
  for (let i = 0; i < 1500; i++) {
    const [x, y] = [random() * WIDE, STREET + 30 + random() * (HIGH - STREET)];
    if (!onIce({ x, y }, 24)) path += `M${x.toFixed(0)} ${y.toFixed(0)}l${(2 + random() * 3).toFixed(1)} ${(random() * 2 - 1).toFixed(1)}`;
  }
  return path;
})();
