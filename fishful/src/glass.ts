/** Everything's made of coloured glass, with lead round it, in metres. */
import { AMBER, BLUE, BROWN, CREAM, GOLD, GREEN, INK, RED, ROSE, SILVER, SKY, TEAL, VIOLET, type Look, type Note } from './fish';

export type Pen = CanvasRenderingContext2D;
type Spot = readonly [x: number, y: number];
export const LEAD = '#0d1017';
export const ROPE = '#a8742c';
/** The five notes, low to high. */
export const NOTES: readonly string[] = ['#d3322f', '#ef8a24', '#3f9d4e', '#2f6fd0', '#8d5bd6'];

const hash = (a: number, b = 0): number => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const parts = new Map<string, readonly [number, number, number]>();
const split = (colour: string): readonly [number, number, number] => {
  let known = parts.get(colour);
  if (known) return known;
  known = (colour.startsWith('#') ? [1, 3, 5].map((at) => parseInt(colour.slice(at, at + 2), 16)) : colour.slice(4, -1).split(',').map(Number)) as unknown as [number, number, number];
  // Only the ones that keep coming back.
  if (colour.startsWith('#')) parts.set(colour, known);
  return known;
};
/** `much` of the way from one colour to the other. */
export function mix(from: string, to: string, much: number): string {
  const [a, b] = [split(from), split(to)];
  return `rgb(${a.map((each, i) => Math.round(each + (b[i]! - each) * much)).join(',')})`;
}
const light = (colour: string, much: number): string => mix(colour, much > 0 ? '#ffffff' : '#000000', Math.abs(much));

/** One piece of glass. */
export function pane(pen: Pen, spots: readonly Spot[], colour: string, lead = 0.06): void {
  pen.beginPath();
  for (const [x, y] of spots) pen.lineTo(x, y);
  pen.closePath();
  pen.fillStyle = colour;
  pen.fill();
  if (!lead) return;
  pen.lineWidth = lead;
  pen.lineJoin = 'round';
  pen.strokeStyle = LEAD;
  pen.stroke();
}
export function roundPane(pen: Pen, x: number, y: number, size: number, colour: string, lead = 0.06): void {
  pen.beginPath();
  pen.arc(x, y, size, 0, Math.PI * 2);
  pen.fillStyle = colour;
  pen.fill();
  if (!lead) return;
  pen.lineWidth = lead;
  pen.strokeStyle = LEAD;
  pen.stroke();
}
export function wire(pen: Pen, spots: readonly Spot[], colour = LEAD, wide = 0.05): void {
  pen.beginPath();
  for (const [x, y] of spots) pen.lineTo(x, y);
  pen.strokeStyle = colour;
  pen.lineWidth = wide;
  pen.lineJoin = pen.lineCap = 'round';
  pen.stroke();
}

/** Swims to the right, with its middle at 0, 0. `mouth` goes from 0, shut, to 1. */
export function drawFish(pen: Pen, look: Look, { time = 0, mouth = 0, flare = 0 }: { time?: number; mouth?: number; flare?: number } = {}): void {
  const { long, tall, hump, back, belly, fin, tail, dorsal, extra } = look;
  const quick = flare ? 17 : 5.5;
  const snout = extra === 'snout';
  const lead = Math.min(0.06, tall * 0.075);
  /** `t` goes from the nose to the tail, and `up` from -1 to 1, underneath. */
  const half = (t: number): number => {
    const fat = t < hump ? Math.sin((Math.PI / 2) * (0.1 + 0.9 * (t / hump))) ** (snout ? 1.15 : 0.62) : tail === 'point' ? 1 - 0.72 * ((t - hump) / (1 - hump)) ** 1.4 : 0.17 + 0.83 * Math.cos((Math.PI / 2) * ((t - hump) / (1 - hump))) ** 1.05;
    return (tall / 2) * fat;
  };
  const spot = (t: number, up: number, out = 0): Spot => {
    const sway = Math.sin(time * quick - t * 4.2) * 0.075 * long * (0.12 + t * t) * (tail === 'point' ? 1.5 : 1);
    return [long * (0.5 - t), half(Math.min(1, t)) * up + Math.sign(up) * out + sway];
  };

  // Fins go on first, so the body's in front of them.
  const flick = Math.sin(time * quick - 4) * 0.1;
  const end = spot(1, 0);
  const [tx, ty] = end;
  const far = tx - tall * (tail === 'point' ? 0.35 : 0.62);
  if (tail === 'point') pane(pen, [spot(0.96, -1), [far, ty + flick], spot(0.96, 1)], fin, lead);
  else {
    const spread = tall * (tail === 'fork' ? 0.52 : 0.44);
    const middle: Spot = [tail === 'fork' ? tx - tall * 0.22 : far - tall * 0.08, ty + flick];
    pane(pen, [[tx + 0.05, ty], [far, ty - spread + flick], middle], fin, lead);
    pane(pen, [[tx + 0.05, ty], [far, ty + spread + flick], middle], light(fin, 0.22), lead);
  }
  const ridge = (from: number, to: number, many: number, high: number, spikes = false): void => {
    for (let i = 0; i < many; i++) {
      const [a, b] = [from + ((to - from) * i) / many, from + ((to - from) * (i + 1)) / many];
      const lean = high * (1 - (i / many) * 0.65);
      if (spikes) pane(pen, [spot(a, -0.9), spot(a + 0.05, -1, lean), spot(b, -0.9)], i % 2 ? light(fin, 0.25) : fin, lead);
      else pane(pen, [spot(a, -0.9), spot(a + 0.05, -1, lean), spot(b + 0.05, -1, high * (1 - ((i + 1) / many) * 0.65)), spot(b, -0.9)], i % 2 ? light(fin, 0.25) : fin, lead);
    }
  };
  if (dorsal === 'sail') ridge(0.32, 0.66, 3, tall * 0.3);
  if (dorsal === 'spikes') ridge(0.26, 0.72, 5, tall * 0.3, true);
  if (dorsal === 'long') ridge(0.24, 0.92, 7, tall * 0.24);
  if (dorsal === 'far') {
    ridge(0.72, 0.9, 2, tall * 0.42);
    pane(pen, [spot(0.72, 0.9), spot(0.82, 1, tall * 0.36), spot(0.9, 0.9)], fin, lead);
  }
  pane(pen, [spot(0.36, 0.85), spot(0.52, 1, tall * 0.26 + flick), spot(0.5, 0.85)], light(fin, 0.12), lead);

  const cuts = [0.2, 0.36, 0.52, 0.68, 0.84, 1];
  for (let i = 0; i < cuts.length - 1; i++) {
    const [a, b] = [cuts[i]!, cuts[i + 1]!];
    const [ma, mb] = [i % 2 ? 0.05 : 0.3, i % 2 ? 0.3 : 0.05];
    pane(pen, [spot(a, -1), spot((a + b) / 2, -1), spot(b, -1), spot(b, mb), spot(a, ma)], back[i % back.length]!, lead);
    pane(pen, [spot(a, ma), spot(b, mb), spot(b, 1), spot((a + b) / 2, 1), spot(a, 1)], belly[i % belly.length]!, lead);
  }
  if (extra === 'plates') for (let i = 0; i < 6; i++) pane(pen, [spot(0.24 + i * 0.1, -1), spot(0.29 + i * 0.1, -1, 0.13), spot(0.34 + i * 0.1, -1)], GOLD, lead);
  // The head, with the jaw dropping to sing.
  const drop = mouth * tall * 0.16;
  const nose = spot(0, 0);
  const cheek = spot(0.2, 0.3);
  pane(pen, [spot(0.2, -1), spot(0.12, -1), spot(0.05, -1), spot(0, -0.6), nose, cheek], extra === 'cowl' ? BROWN : back[back.length - 1]!, lead);
  pane(pen, [cheek, [nose[0] - drop * 0.2, nose[1] + drop], spot(0.05, 1, drop * 0.7), spot(0.12, 1, drop * 0.3), spot(0.2, 1)], belly[belly.length - 1]!, lead);
  if (drop > 0.01) pane(pen, [nose, [nose[0] - drop * 0.2, nose[1] + drop], spot(0.12, 0.2)], '#5a1420', lead);
  const [ex, ey] = spot(snout ? 0.16 : 0.115, -0.38);
  const eye = Math.max(0.05, tall * 0.105);
  roundPane(pen, ex, ey, eye, '#fff8df', lead);
  roundPane(pen, ex + eye * 0.25, ey, eye * 0.42, LEAD, 0);
  if (extra === 'whiskers') for (const lean of [0.1, 0.24]) wire(pen, [spot(0.03, 0.8), [nose[0] + lean * 0.7, nose[1] + tall * 0.38 + lean * 0.3 + flick * 0.3]], GOLD, lead);
  if (extra === 'cowl') {
    pane(pen, [spot(0.24, 1), spot(0.3, -1.1), spot(0.18, -1.35), spot(0.07, -1.2), spot(0.17, -0.72), spot(0.19, 0.4)], light(BROWN, 0.18), lead);
    wire(pen, [spot(0.42, -0.6), spot(0.46, 0.2), spot(0.44, 0.9)], CREAM, 0.07);
  }
  if (extra === 'lamp') {
    const lamp: Spot = [nose[0] + 0.24, nose[1] - tall * 0.62 + Math.sin(time * 2) * 0.05];
    wire(pen, [spot(0.16, -1), [nose[0] - 0.05, lamp[1] - 0.16], lamp], LEAD, 0.06);
    const glow = pen.createRadialGradient(...lamp, 0, ...lamp, 1.1);
    glow.addColorStop(0, 'rgba(255,220,120,.85)');
    glow.addColorStop(1, 'rgba(255,190,80,0)');
    pen.fillStyle = glow;
    pen.fillRect(lamp[0] - 1.2, lamp[1] - 1.2, 2.4, 2.4);
    roundPane(pen, ...lamp, 0.12, GOLD);
    for (const t of [0.02, 0.06, 0.1]) pane(pen, [spot(t, 0.05), spot(t + 0.02, 0.35), spot(t + 0.04, 0.12)], CREAM, 0.02);
  }
}

/** A note on its way up through the water, with its number on. */
export function drawNote(pen: Pen, note: Note, size: number): void {
  pane(pen, [[0, -size], [size * 0.8, 0], [0, size], [-size * 0.8, 0]], NOTES[note]!, size * 0.16);
  pen.fillStyle = '#fff';
  pen.font = `700 ${size}px Laila, sans-serif`;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.fillText(String(note + 1), 0, size * 0.08);
}

export function drawRelic(pen: Pen, id: string, time = 0): void {
  pen.save();
  pen.rotate(Math.sin(time * 0.8) * 0.12);
  switch (id) {
    case 'board':
      pane(pen, [[-0.4, -0.5], [0, -0.68], [0.4, -0.5], [0.4, 0.5], [-0.4, 0.5]], BROWN);
      pen.fillStyle = CREAM;
      pen.font = '700 .27px Laila, sans-serif';
      pen.textAlign = 'center';
      pen.textBaseline = 'middle';
      ['47', '212', '9'].forEach((number, i) => pen.fillText(number, 0, -0.27 + i * 0.29));
      break;
    case 'plate':
      roundPane(pen, 0, 0, 0.45, GOLD);
      roundPane(pen, 0, 0, 0.28, light(GOLD, 0.35));
      for (const [x, y] of [[-0.1, 0], [0.08, 0.08], [0.02, -0.12], [0.14, -0.06]] as const) roundPane(pen, x, y, 0.07, x > 0.1 ? CREAM : AMBER, 0.025);
      break;
    case 'candles':
      for (const [x, high] of [[-0.25, 0.55], [0, 0.75], [0.25, 0.5]] as const) {
        pane(pen, [[x - 0.08, 0.35], [x - 0.08, 0.35 - high], [x + 0.08, 0.35 - high], [x + 0.08, 0.35]], CREAM);
        wire(pen, [[x, 0.35 - high], [x + 0.03, 0.24 - high]], LEAD, 0.03);
      }
      pane(pen, [[-0.42, 0.35], [0.42, 0.35], [0.3, 0.52], [-0.3, 0.52]], GOLD);
      break;
    case 'cock':
      wire(pen, [[0, 0.6], [0, 0]], GOLD, 0.07);
      wire(pen, [[-0.4, 0.32], [0.4, 0.32]], GOLD, 0.06);
      pane(pen, [[-0.45, -0.4], [-0.15, -0.05], [0.12, -0.12], [0.2, -0.42], [0.42, -0.36], [0.32, 0.02], [0.05, 0.2], [-0.25, 0.12]], GOLD);
      pane(pen, [[0.2, -0.42], [0.27, -0.58], [0.34, -0.44], [0.42, -0.52], [0.42, -0.36]], RED);
      break;
    case 'pipe':
      pane(pen, [[-0.13, -0.75], [0.13, -0.75], [0.13, 0.35], [0, 0.62], [-0.13, 0.35]], SILVER);
      pane(pen, [[-0.09, 0.05], [0.09, 0.05], [0.06, 0.25], [-0.06, 0.25]], INK);
      break;
    default:
      pane(pen, [[-0.12, -0.5], [0.12, -0.5], [0.26, -0.15], [0.3, 0.2], [0.46, 0.38], [-0.46, 0.38], [-0.3, 0.2], [-0.26, -0.15]], GOLD);
      wire(pen, [[-0.31, 0.2], [0.31, 0.2]]);
      roundPane(pen, Math.sin(time * 0.8 - 1) * 0.08, 0.45, 0.1, BROWN);
  }
  pen.restore();
}

const DEEP: readonly (readonly [number, string])[] = [[0, '#a9e0de'], [6, '#58b8bd'], [14, '#2a8fa5'], [26, '#235f9e'], [40, '#273f86'], [52, '#252a63'], [64, '#1a1a42']];
export function water(depth: number): string {
  const at = DEEP.findIndex(([deep]) => deep > depth);
  if (at <= 0) return at ? DEEP.at(-1)![1] : DEEP[0]![1];
  const [[top, a], [low, b]] = [DEEP[at - 1]!, DEEP[at]!];
  return mix(a, b, (depth - top) / (low - top));
}
const [ACROSS, DOWN] = [1.9, 1.55];
/** Where the leads cross. */
const corner = (row: number, column: number): Spot => [(column + 0.2 + hash(row, column) * 0.6) * ACROSS, (row + 0.2 + hash(column, row + 0.5) * 0.6) * DOWN];

/** Water, or sky, from `top` to `low`. */
export function field(pen: Pen, wide: number, top: number, low: number, time: number, colour: (x: number, y: number) => string): void {
  for (let row = Math.floor(top / DOWN) - 1; row <= Math.ceil(low / DOWN); row++) {
    for (let column = Math.floor(-wide / ACROSS) - 1; column <= Math.ceil(wide / ACROSS); column++) {
      const [a, b, c, d] = [corner(row, column), corner(row, column + 1), corner(row + 1, column + 1), corner(row + 1, column)];
      const luck = hash(row * 3.1, column * 1.7);
      const shade = (more: number) => (hash(row + more, column * 2.3) - 0.5) * 0.3 + Math.sin(time * 0.7 + luck * 40 + more) * 0.045;
      const base = (x: Spot, y: Spot, z: Spot, more: number) => {
        const flat = colour((x[0] + y[0] + z[0]) / 3, (x[1] + y[1] + z[1]) / 3);
        return light(flat, shade(more));
      };
      if (luck < 0.36) {
        pane(pen, [a, b, c], base(a, b, c, 1), 0.045);
        pane(pen, [a, c, d], base(a, c, d, 2), 0.045);
      } else if (luck < 0.6) {
        pane(pen, [a, b, d], base(a, b, d, 3), 0.045);
        pane(pen, [b, c, d], base(b, c, d, 4), 0.045);
      } else pane(pen, [a, b, c, d], base(a, b, c, 5), 0.045);
    }
  }
}
export interface View {
  /** Half as wide and half as tall as what's in sight, in metres. */
  readonly wide: number;
  readonly high: number;
  /** How deep the middle of it is. */
  readonly at: number;
  readonly time: number;
}
/** The night, the ice and all the water, with nobody in it yet. The pen's origin is the hole. */
export function drawLake(pen: Pen, { wide, high, at, time }: View): void {
  const [top, low] = [at - high, at + high];
  field(pen, wide, Math.max(0.4, top), low, time, (x, y) => {
    // Daylight's a lot to say for it, but the lamp by the hole gets down a little way.
    const shaft = Math.max(0, 1 - Math.abs(x) / (0.9 + y * 0.12)) * Math.max(0, 1 - y / 15);
    return shaft > 0.03 ? mix(DEEP[1]![1], '#fff3c0', shaft * 0.8) : water(y);
  });
  if (low > 42) drawChurch(pen, wide);
  if (top < 0) drawAbove(pen, wide, top, time);
  if (low > 67.6) for (let x = -Math.ceil(wide / 2.1) * 2.1 - 2.1; x < wide + 1; x += 2.1) pane(pen, [[x, 68 + hash(x) * 0.5], [x + 2.1, 68 + hash(x + 2.1) * 0.5], [x + 2.1, low + 1], [x, low + 1]], hash(x + 3) < 0.5 ? '#3b3560' : '#463c66');
  if (top < 0.9) {
    for (let x = -Math.ceil(wide) - 1; x < wide + 1; x += 1.3) {
      if (x + 1.3 > -0.6 && x < 0.6) continue;
      const deep = 0.55 + hash(x) * 0.35;
      pane(pen, [[x, -0.12], [x + 1.3, -0.12], [x + 1.3 - hash(x + 5) * 0.4, deep], [x + 0.1, 0.6 + hash(x + 1) * 0.2]], hash(x + 2) < 0.5 ? '#eefaff' : '#cfeaf5');
    }
    // Up to the edges of the hole.
    pane(pen, [[-1.6, -0.12], [-0.5, -0.12], [-0.56, 0.6], [-1.5, 0.7]], '#f7fdff');
    pane(pen, [[0.5, -0.12], [1.9, -0.12], [1.7, 0.75], [0.56, 0.62]], '#e2f4fb');
  }
}
function drawAbove(pen: Pen, wide: number, top: number, time: number): void {
  pen.save();
  pen.beginPath();
  pen.rect(-wide, top, wide * 2, -top - 0.1);
  pen.clip();
  field(pen, wide, top, 0.2, time * 0.3, (x, y) => mix('#2b3a78', '#101638', Math.max(0, Math.min(1, -y / 9 + Math.abs(x) * 0.02))));
  pen.restore();
  const moon = Math.min(wide * 0.6, 5);
  roundPane(pen, moon, -5.1, 0.8, '#fff4c9');
  wire(pen, [[moon - 0.3, -5.8], [moon + 0.1, -5.1], [moon - 0.2, -4.4]]);
  for (let i = 0; i < 12; i++) {
    const x = (i - 6) * 2.3 + hash(i) * 1.2;
    const tall = 1.1 + hash(i + 9) * 1.4;
    if (Math.abs(x) < 1.9) continue;
    pane(pen, [[x - 0.55, -0.15], [x, -tall], [x, -0.15]], '#1f5a45');
    pane(pen, [[x + 0.55, -0.15], [x, -tall], [x, -0.15]], '#2f7a58');
    pane(pen, [[x - 0.2, -tall * 0.68], [x, -tall], [x + 0.2, -tall * 0.68]], '#f1fbff');
  }
  drawAngler(pen, time);
}
/** You, on a bucket. */
function drawAngler(pen: Pen, time: number): void {
  const breath = Math.sin(time * 1.6) * 0.02;
  pane(pen, [[-2.05, -0.1], [-1.98, -0.6], [-1.4, -0.6], [-1.33, -0.1]], SILVER);
  pane(pen, [[-1.75, -0.62], [-1.15, -0.72], [-0.95, -0.14], [-1.25, -0.12], [-1.38, -0.5], [-1.75, -0.45]], INK);
  pane(pen, [[-2, -0.58], [-1.95, -1.3 + breath], [-1.7, -1.5 + breath], [-1.42, -1.3 + breath], [-1.38, -0.58]], RED);
  wire(pen, [[-1.7, -1.5 + breath], [-1.7, -0.58]]);
  roundPane(pen, -1.65, -1.72 + breath, 0.24, '#f0b98c');
  pane(pen, [[-1.92, -1.76 + breath], [-1.86, -2.08 + breath], [-1.6, -2.18 + breath], [-1.4, -1.98 + breath], [-1.38, -1.8 + breath]], GREEN);
  roundPane(pen, -1.68, -2.26 + breath, 0.12, CREAM);
  pane(pen, [[-1.72, -1.28], [-1.05, -1.02], [-1.08, -0.86], [-1.78, -1.02]], light(RED, 0.15));
  wire(pen, [[-1.2, -0.85], [-0.1, -1.95], [0, -1.9]], BROWN, 0.07);
  // A lantern, by the hole.
  pane(pen, [[0.85, -0.12], [0.85, -0.55], [1.2, -0.55], [1.2, -0.12]], GOLD);
  wire(pen, [[0.85, -0.55], [1.02, -0.78], [1.2, -0.55]]);
}
/** St Swithin's. The weathercock came off some time ago. */
function drawChurch(pen: Pen, wide: number): void {
  const x = Math.min(wide * 0.62, 5.4);
  const stone = ['#4d5b8f', '#3f4b80', '#5a68a0'];
  pane(pen, [[x - 1.5, 51], [x, 43.8], [x, 51]], '#43508c');
  pane(pen, [[x + 1.5, 51], [x, 43.8], [x, 51]], '#333f75');
  for (let i = 0; i < 5; i++) pane(pen, [[x - 1.5, 51 + i * 2.8], [x + 1.5, 51 + i * 2.8], [x + 1.5, 53.8 + i * 2.8], [x - 1.5, 53.8 + i * 2.8]], stone[i % 3]!);
  pane(pen, [[x - 0.45, 53.8], [x - 0.45, 52.3], [x, 51.6], [x + 0.45, 52.3], [x + 0.45, 53.8]], '#151838');
  roundPane(pen, x, 56, 0.55, GOLD);
  wire(pen, [[x, 55.65], [x, 56], [x + 0.25, 56.1]]);
  for (let i = 0; i < 6; i++) pane(pen, [[x - 1.5 - i * 2.4, 61.4], [x - 1.5 - i * 2.4, 63.2], [x - 3.9 - i * 2.4, 63.2], [x - 3.9 - i * 2.4, 61.4]], i % 2 ? '#46406f' : '#544c84');
  for (let i = 0; i < 6; i++) pane(pen, [[x - 1.5 - i * 2.4, 63.2], [x - 1.5 - i * 2.4, 68], [x - 3.9 - i * 2.4, 68], [x - 3.9 - i * 2.4, 63.2]], stone[i % 3]!);
  for (let i = 0; i < 6; i++) pane(pen, [[x - 2.2 - i * 2.4, 68], [x - 2.2 - i * 2.4, 65.2], [x - 2.7 - i * 2.4, 64.3], [x - 3.2 - i * 2.4, 65.2], [x - 3.2 - i * 2.4, 68]], [AMBER, TEAL, ROSE][i % 3]!);
}

/** Darkness, and the light round the hook. In pixels. */
export function drawGloom(pen: Pen, width: number, height: number, x: number, y: number, size: number, depth: number): void {
  const deep = Math.min(1, Math.max(0, (depth - 8) / 44));
  const glow = pen.createRadialGradient(x, y, 0, x, y, size);
  glow.addColorStop(0, `rgba(255,240,190,${0.16 + deep * 0.12})`);
  glow.addColorStop(0.35, 'rgba(255,240,190,.03)');
  glow.addColorStop(0.55, `rgba(8,8,30,${deep * 0.22})`);
  glow.addColorStop(1, `rgba(5,5,22,${0.16 + deep * 0.62})`);
  pen.fillStyle = glow;
  pen.fillRect(0, 0, width, height);
}
/** The streaks and seeds that hand-made glass has. */
export function grain(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 384;
  const pen = canvas.getContext('2d')!;
  for (let i = 0; i < 900; i++) {
    const [x, y, long] = [hash(i) * 384, hash(i, 1) * 384, 12 + hash(i, 2) * 60];
    pen.strokeStyle = hash(i, 3) < 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.05)';
    pen.lineWidth = 1 + hash(i, 4) * 5;
    pen.beginPath();
    pen.moveTo(x, y);
    pen.quadraticCurveTo(x + 8, y + long / 2, x + (hash(i, 5) - 0.5) * 14, y + long);
    pen.stroke();
  }
  for (let i = 0; i < 90; i++) {
    pen.fillStyle = 'rgba(255,255,255,.16)';
    pen.beginPath();
    pen.arc(hash(i, 7) * 384, hash(i, 8) * 384, 0.6 + hash(i, 9) * 1.3, 0, 7);
    pen.fill();
  }
  return canvas;
}

/** The big window at the end of the church, lit up by how much is being sung. Round 0, 0, and 1 in size. */
export function drawWindow(pen: Pen, loud: readonly number[], time: number): void {
  const colours = [RED, GOLD, BLUE, GREEN, VIOLET, AMBER, TEAL, ROSE];
  for (let ring = 3; ring > 0; ring--) {
    const many = [0, 8, 16, 16][ring]!;
    const [near, far] = [[0, 0.16, 0.42, 0.7][ring]!, [0, 0.42, 0.7, 1][ring]!];
    for (let i = 0; i < many; i++) {
      const [a, b] = [(i / many) * Math.PI * 2, ((i + 1) / many) * Math.PI * 2];
      const lit = loud[i % loud.length] ?? 0;
      const colour = mix(colours[(i * (ring === 2 ? 3 : 1) + ring) % 8]!, lit > 0.5 ? '#ffffff' : '#0d1030', lit > 0.5 ? (lit - 0.5) * 0.7 : 0.62 - lit * 1.2 + Math.sin(time + i) * 0.04);
      const bulge = ring === 3 ? 1.06 : 1;
      pane(pen, [[Math.cos(a) * near, Math.sin(a) * near], [Math.cos(a) * far, Math.sin(a) * far], [Math.cos((a + b) / 2) * far * bulge, Math.sin((a + b) / 2) * far * bulge], [Math.cos(b) * far, Math.sin(b) * far], [Math.cos(b) * near, Math.sin(b) * near]], colour, 0.025);
    }
  }
  roundPane(pen, 0, 0, 0.16, mix('#6a5a20', '#fff3c0', Math.max(...loud, 0.1)), 0.025);
}
/** The vicar, dressed for it, with her arms at `beat`. */
export function drawVicar(pen: Pen, beat: number): void {
  const swing = Math.sin(beat * Math.PI) * 0.35;
  pane(pen, [[-0.5, 1.2], [-0.32, -0.1], [0.32, -0.1], [0.5, 1.2]], INK);
  pane(pen, [[-0.34, 0.75], [-0.3, -0.12], [0.3, -0.12], [0.34, 0.75]], CREAM);
  pane(pen, [[-0.12, 0.6], [-0.1, -0.1], [0, -0.1], [0, 0.6]], GOLD);
  for (const side of [-1, 1]) {
    const hand: Spot = [side * (0.72 - swing * 0.3), -0.45 - swing * side * 0.4];
    pane(pen, [[side * 0.28, -0.08], [side * 0.3, 0.2], [side * 0.62, hand[1] + 0.32], hand], CREAM);
    roundPane(pen, ...hand, 0.09, '#f0b98c');
    if (side === 1) wire(pen, [hand, [hand[0] + 0.12, hand[1] - 0.42]], CREAM, 0.05);
  }
  roundPane(pen, 0, -0.42, 0.36, '#c98a3a');
  roundPane(pen, 0, -0.42, 0.23, SKY);
  roundPane(pen, 0, -0.4, 0.15, '#c98f6a', 0.03);
  wire(pen, [[-0.36, -0.12], [0.36, -0.12]], GOLD, 0.09);
  pane(pen, [[-0.08, -0.76], [-0.08, -0.92], [0.08, -0.92], [0.08, -0.76]], GOLD);
}

/** Somebody, or something, in a frame of their own. */
export function portrait(canvas: HTMLCanvasElement, wide: number, high: number, colours: readonly [string, string], across: number, draw: (pen: Pen) => void): void {
  const sharp = Math.min(2, devicePixelRatio || 1);
  [canvas.width, canvas.height] = [Math.round(wide * sharp), Math.round(high * sharp)];
  const pen = canvas.getContext('2d')!;
  const scale = canvas.width / across;
  pen.translate(canvas.width / 2, canvas.height / 2);
  pen.scale(scale, scale);
  const tall = canvas.height / scale / 2;
  field(pen, across / 2, -tall, tall, 0, (_, y) => mix(...colours, (y + tall) / tall / 2));
  draw(pen);
}
