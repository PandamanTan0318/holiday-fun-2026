import type { Gift } from './gifts';

export type Pen = CanvasRenderingContext2D;

/** Few inks, like a cheap and cheerful print. */
export const INK = {
  navy: '#17195c',
  blue: '#2f4fd8',
  sky: '#8fb4ff',
  red: '#ff4f38',
  yellow: '#ffb91f',
  mint: '#7fdcbf',
  green: '#14936f',
  pink: '#ffa9b8',
  white: '#fffdf6',
  rust: '#b5452f',
} as const;

const SKINS = ['#ffd0ae', '#8a4b33', '#e8a273', '#c57a50'] as const;
const HAIRS = [INK.navy, INK.rust, INK.yellow, INK.navy, INK.red] as const;
const pick = <T>(list: readonly T[], n: number): T => list[n % list.length]!;

export type Kind = Gift | 'cow' | 'pigeon' | 'gosling' | 'panda' | 'walrus' | 'love' | 'hat' | 'visitor';

interface Sprite {
  /** Room it needs, in scene units: to each side, above its feet and below them. */
  readonly side: number;
  readonly up: number;
  readonly down: number;
  /** How many versions there are, in different colours. */
  readonly looks: number;
  /** Feet at the origin, facing right. `step` is 0 or 1 for the two poses, and 2 or 3 for a bird on the wing. */
  paint(pen: Pen, look: number, step: number): void;
}

const paths = new Map<string, Path2D>();
function shape(d: string): Path2D {
  let path = paths.get(d);
  if (!path) paths.set(d, (path = new Path2D(d)));
  return path;
}

export function fill(pen: Pen, colour: string, d: string): void {
  pen.fillStyle = colour;
  pen.fill(shape(d));
}
export function line(pen: Pen, colour: string, wide: number, d: string): void {
  pen.strokeStyle = colour;
  pen.lineWidth = wide;
  pen.lineCap = pen.lineJoin = 'round';
  pen.stroke(shape(d));
}
export function oval(pen: Pen, colour: string, x: number, y: number, rx: number, ry = rx, turn = 0): void {
  pen.fillStyle = colour;
  pen.beginPath();
  pen.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  pen.fill();
}

function partridge(pen: Pen): void {
  line(pen, INK.red, 1.8, 'M-2-4v4M3-4v4');
  fill(pen, INK.rust, 'M-15-9q-2-3 3-5 4-8 13-8l3-6q8-3 10 4 0 5-3 7 1 13-10 14-10 1-16-6z');
  fill(pen, INK.white, 'M7-25q5 1 6 5-1 5-4 6-5-4-2-11z');
  line(pen, INK.white, 1.6, 'M-7-15q3 4 2 8M-1-17q3 5 2 10');
  fill(pen, INK.red, 'M13-24l6 3-6 2z');
  oval(pen, INK.navy, 9.5, -23, 1.5);
}

function pearTree(pen: Pen): void {
  fill(pen, INK.red, 'M-13-17h26l-4 17H-9z');
  fill(pen, INK.navy, 'M-15-20h30v5h-30z');
  fill(pen, INK.rust, 'M-3-52h6v33h-6z');
  fill(pen, INK.green, 'M-27-50q-9-10 1-18-3-13 10-15 5-11 17-8 13-3 17 9 12 4 8 15 8 10-2 18-6 9-16 5-9 6-17 1-12 3-18-7z');
  fill(pen, INK.mint, 'M-21-66q-1-10 9-12-5 5-9 12zM4-85q9 0 11 8-5-5-11-8zM15-62q6-2 7-8 3 7-7 8z');
  for (const [x, y] of [[-15, -57], [2, -68], [16, -55], [-3, -50]] as const) {
    fill(pen, INK.yellow, `M${x} ${y - 5}q3 3 3 6 3 6-3 6t-3-6q0-3 3-6z`);
    line(pen, INK.navy, 1.2, `M${x} ${y - 5}v-3`);
  }
}

function dove(pen: Pen, _look: number, step: number): void {
  line(pen, INK.red, 1.5, 'M-1-3v3M3-3v3');
  fill(pen, INK.white, 'M-19-10q9-1 13-4 6-5 11-3 2-6 7-6 6 1 5 7-1 3-3 4 0 9-9 10-10 0-14-6z');
  fill(pen, INK.sky, step ? 'M-9-11q5-16 13-15-3 8-1 14-5 5-12 1z' : 'M-11-9q8-6 15-2-3 7-15 2z');
  line(pen, INK.navy, 1.5, 'M8-14q3 2 6 0');
  fill(pen, INK.yellow, 'M17-19l5 2-5 2z');
  oval(pen, INK.navy, 13, -19, 1.3);
}

function hen(pen: Pen, look: number, step: number): void {
  const coat = pick([INK.white, INK.rust, INK.yellow], look);
  line(pen, INK.red, 2, step ? 'M-4-6v6M5-6l2 6' : 'M-4-6l-2 6M5-6v6');
  fill(pen, coat, 'M-20-25q5 3 9 3 8-1 11-6l2-9q6-6 13 0 3 5 1 10 4 22-13 23-14 1-19-9-5-7-4-12z');
  fill(pen, look % 3 === 0 ? INK.pink : INK.navy, 'M-12-14q6-8 14-3 0 8-7 8-5 0-7-5z');
  // The neckerchief and the beret, without which nobody would know.
  fill(pen, INK.blue, 'M1-28q8 5 16 0l0 4q-8 5-16 0zM6-24l-2 8 7-6z');
  fill(pen, INK.yellow, 'M16-35l7 3-7 3z');
  fill(pen, INK.red, 'M15-29q4 2 2 6-4 0-4-5z');
  oval(pen, INK.navy, 11, -35, 1.5);
  fill(pen, look % 2 ? INK.navy : INK.red, 'M-3-39q0-7 11-7 11 1 9 6-9-3-20 1z');
  line(pen, look % 2 ? INK.navy : INK.red, 1.8, 'M8-46l1-3');
}

function caller(pen: Pen, look: number, step: number): void {
  line(pen, INK.navy, 1.5, 'M-1-3v3M3-3v3');
  fill(pen, pick([INK.blue, INK.navy], look), 'M-18-5q7-3 9-9 3-10 13-10 10 1 9 10 0 11-9 12-9 1-13-4z');
  fill(pen, INK.sky, 'M-7-8q3-6 10-4-1 7-10 4z');
  fill(pen, INK.yellow, step ? 'M12-20l8-3-5 6 5 2-8 0z' : 'M12-19l8 2-8 3z');
  oval(pen, INK.white, 8, -18, 2.4);
  oval(pen, INK.navy, 8.6, -18, 1.3);
  // The receiver.
  line(pen, INK.red, 3, 'M-1-25q-5 6 0 13');
  oval(pen, INK.red, 1, -25, 3, 2.4);
  oval(pen, INK.red, 1, -12, 3, 2.4);
}

function pigeon(pen: Pen): void {
  line(pen, INK.red, 1.6, 'M-2-3v3M3-3v3');
  fill(pen, '#7c86b8', 'M-18-6q7-2 9-7 5-8 12-7 1-8 7-8 7 1 6 8-1 3-2 4 2 14-11 15-12 1-15-5z');
  fill(pen, INK.green, 'M4-19q6 4 11 1l-1 5q-6 2-11-1z');
  oval(pen, INK.red, 10.5, -23, 1.6);
  fill(pen, INK.navy, 'M16-22l6 3-6 1z');
}

function ring(pen: Pen): void {
  pen.lineWidth = 3.4;
  pen.strokeStyle = INK.yellow;
  pen.beginPath();
  pen.arc(0, 7, 6, 0, Math.PI * 2);
  pen.stroke();
  fill(pen, INK.white, 'M-3.500 14l3.500 6 3.500-6-2-2.500h-3z');
}

function goose(pen: Pen, _look: number, step: number): void {
  if (step < 2) {
    fill(pen, INK.yellow, 'M-23-9q22 6 42 0-2 9-10 10h-22q-8-1-10-10z');
    line(pen, INK.rust, 1.6, 'M-19-5l10 3M-6-3l12-2M8-1l8-5');
    oval(pen, INK.white, -13, -10, 5, 6);
    oval(pen, INK.white, 15, -9, 4.5, 5.5);
  }
  fill(pen, INK.white, 'M-24-20q6 1 10-1 10-6 18-2 3-3 1-11-3-11 6-13 9 0 9 8-1 3-3 4 2 10 0 17-4 11-18 11-19-1-23-13z');
  fill(pen, INK.sky, 'M-13-16q9-7 17-1-6 9-17 1z');
  fill(pen, INK.red, step === 1 ? 'M19-43l10-3-6 6 6 3-10 0z' : 'M19-43l10 3-10 4z');
  oval(pen, INK.navy, 14.500, -41, 1.7);
}

function gosling(pen: Pen): void {
  line(pen, INK.red, 1.5, 'M-2-3v3M3-3v3');
  fill(pen, INK.yellow, 'M-10-9q4 0 6-2 3-3 6-2-2-9 5-9 7 1 5 8-1 2-2 3 0 8-8 9-10 0-12-7z');
  fill(pen, INK.red, 'M11-19l5 2-5 2z');
  oval(pen, INK.navy, 8, -18, 1.2);
}

function swan(pen: Pen, _look: number, step: number): void {
  fill(pen, INK.white, 'M-30-4q-6-13-4-20 7 8 17 6 14-6 22-1 6-4 0-15-7-16 5-21 12-1 11 10-1 4-4 4-1-5-6-4-4 4 1 12 9 18 2 26-5 6-16 6-20 1-28-3z');
  fill(pen, INK.sky, 'M-22-10q9-9 23-3-9 12-23 3z');
  fill(pen, INK.red, 'M18-51l11 6-10 3z');
  fill(pen, INK.navy, 'M15-52q4 0 5 3l-3 2z');
  if (step < 2) line(pen, INK.white, 1.8, 'M-37 0q10-4 18 0t18 0 18 0 14-1');
}

function cow(pen: Pen, look: number, step: number): void {
  const patch = pick([INK.navy, INK.rust], look);
  line(pen, INK.white, 6, 'M-24-16v13M-14-16v13M12-16v13M21-16v13');
  line(pen, patch, 6, 'M-24-3v0M-14-3v0M12-3v0M21-3v0');
  line(pen, INK.white, 2.5, step ? 'M-29-34q-9 4-5 14' : 'M-29-34q-8 6-9 14');
  fill(pen, INK.white, 'M-30-36q2-5 10-5h38q9 1 9 9v12q-2 8-10 8h-38q-9-1-9-9z');
  fill(pen, patch, 'M-24-41h16q3 12-6 13-11 0-10-13zM2-27q9-6 14 2 0 11-9 10-8-3-5-12z');
  oval(pen, INK.pink, -8, -12, 7, 4);
  fill(pen, INK.white, 'M20-46q2-7 11-7t11 8l-1 13q-3 7-10 7-8 0-10-7z');
  fill(pen, patch, 'M20-47q0-7 9-7 2 9-3 14-6 0-6-7zM21-49l-9-2q2 7 9 7zM41-49l8-3q-1 7-7 8z');
  fill(pen, INK.pink, 'M21-35q10-5 21 0 1 10-10 10-12 0-11-10z');
  line(pen, INK.yellow, 3, 'M25-53l-3-6M37-53l3-6');
  oval(pen, INK.navy, 27, -42, 1.7);
  oval(pen, INK.navy, 37, -42, 1.7);
  oval(pen, INK.navy, 28, -31, 1.2);
  oval(pen, INK.navy, 35, -31, 1.2);
  fill(pen, INK.yellow, 'M27-24h9l2 8h-13z');
}

function face(pen: Pen, look: number, y: number): void {
  oval(pen, pick(SKINS, look), 0, y, 9, 10);
  oval(pen, INK.navy, 1, y - 1, 1.4, 1.7);
  oval(pen, INK.navy, 6, y - 1, 1.4, 1.7);
  line(pen, INK.navy, 1.4, `M1 ${y + 4}q3 2.500 5 0`);
  pen.globalAlpha = 0.5;
  oval(pen, INK.red, -2, y + 3, 2.2, 1.6);
  pen.globalAlpha = 1;
}

function maid(pen: Pen, look: number, step: number): void {
  const skin = pick(SKINS, look + 1);
  line(pen, INK.navy, 4, 'M-5-5v4h3M5-5v4h3');
  fill(pen, pick([INK.blue, INK.green, INK.red], look), 'M-7-46h14l3 14 8 27q-18 6-36 0l8-27z');
  fill(pen, INK.white, 'M-4-46h8l1 13 7 25q-12 4-24 0l7-25z');
  oval(pen, pick(HAIRS, look), -2, -56, 11, 11);
  face(pen, look + 1, -55);
  fill(pen, INK.white, 'M-13-57q-2-13 12-13t12 9q-10-3-15 2-4 4-9 2z');
  line(pen, skin, 4.500, 'M-7-42q-7 8-2 15');
  line(pen, skin, 4.500, step ? 'M7-42q10 4 13 11' : 'M7-42q9 6 11 14');
  const y = step ? -31 : -28;
  const x = step ? 20 : 18;
  line(pen, INK.navy, 1.4, `M${x - 7} ${y + 9}q7-18 14 0`);
  fill(pen, INK.yellow, `M${x - 9} ${y + 8}h18l-3 17h-12z`);
  oval(pen, INK.white, x, y + 8, 9, 3);
}

function lady(pen: Pen, look: number, step: number): void {
  const skin = pick(SKINS, look);
  const gown = pick([INK.red, INK.yellow, INK.mint, INK.pink, INK.blue], look);
  line(pen, skin, 4.500, step ? 'M-6-44q-14-4-17-22M6-44q12 2 20-6' : 'M-6-44q-12 2-20-6M6-44q14-4 17-22');
  fill(pen, gown, step ? 'M-6-47h12l2 14q14 12 17 29-24 8-45 1 1-18 13-30z' : 'M-6-47h12l1 14q12 12 13 30-21 7-45-1 3-17 18-29z');
  line(pen, INK.white, 2, step ? 'M-17-8q16 6 38-1' : 'M-22-9q17 7 38 1');
  line(pen, INK.white, 1.8, 'M-7-34h15');
  oval(pen, pick(HAIRS, look + 2), -2, -58, 11, 11);
  oval(pen, pick(HAIRS, look + 2), -4, -71, 6, 5.500);
  face(pen, look, -56);
  fill(pen, pick(HAIRS, look + 2), 'M-9-58q0-11 10-10 8 1 8 7-10-2-18 3z');
}

function lord(pen: Pen, look: number, step: number): void {
  const skin = pick(SKINS, look + 2);
  const hose = pick([INK.white, INK.yellow, INK.mint], look);
  if (step) line(pen, hose, 6, 'M-4-28q-10 4-22-2M4-28q10 6 20 0');
  else line(pen, hose, 6, 'M-4-26l-3 22M4-26l4 22');
  if (step) line(pen, INK.navy, 5.500, 'M-27-31l-3-4M25-29l4-4');
  else line(pen, INK.navy, 5.500, 'M-7-3h5M8-3h5');
  line(pen, skin, 4.500, step ? 'M-7-44q-10-6-13-17M7-44q10-6 13-17' : 'M-7-44q-10 6-4 14M7-44q10 6 4 14');
  fill(pen, INK.red, step ? 'M-8-48h16l6 26q-10 5-22 2-13 3-24 9 6-24 24-37z' : 'M-8-48h16l7 28q-14 5-32 1 2-19 9-29z');
  fill(pen, INK.white, 'M-10-49q10-4 20 0l2 7q-12 4-24 0z');
  for (const x of [-6, 0, 6]) oval(pen, INK.navy, x, -45, 1, 1.700);
  oval(pen, pick(HAIRS, look), -2, -59, 10.500, 10);
  face(pen, look + 2, -58);
  line(pen, pick(HAIRS, look), 2.4, 'M-1-54q4-3 9 0');
  fill(pen, INK.yellow, 'M-10-64l-1-12 6 5 5-7 5 7 6-5-1 12q-10-3-20 0z');
}

function piper(pen: Pen, look: number, step: number): void {
  const skin = pick(SKINS, look + 3);
  const coat = pick([INK.green, INK.yellow, INK.blue], look);
  line(pen, INK.navy, 5, step ? 'M-4-24l-4 20h4M4-24l2 17 4 0' : 'M-4-24l-2 21h5M4-24l3 21h4');
  fill(pen, coat, 'M-9-47h18l4 27q-13 4-26 0z');
  line(pen, INK.navy, 2.600, 'M-12-30q12 4 24 0');
  oval(pen, pick(HAIRS, look + 1), -2, -57, 10.500, 10);
  face(pen, look + 3, -56);
  fill(pen, coat, 'M-13-61q3-12 15-11 9 2 9 10-13-4-24 1z');
  fill(pen, INK.white, 'M-8-68q-12-2-13-13 12 2 15 12z');
  const dip = step ? 4 : 0;
  line(pen, INK.white, 3.4, `M6-51L31 ${-44 + dip}`);
  line(pen, INK.navy, 1.200, `M15-48.500v0M20-47v0M25 ${-46 + dip / 2}v0`);
  line(pen, skin, 4.500, `M-7-43q8 10 22-4M8-43q8 5 14 ${-2 + dip}`);
}

function drummer(pen: Pen, look: number, step: number): void {
  const skin = pick(SKINS, look);
  line(pen, INK.white, 6, 'M-4-24v19M5-24v19');
  line(pen, INK.navy, 6, 'M-4-6v3h3M5-6v3h4');
  fill(pen, INK.red, 'M-9-48h18l3 28q-12 3-24 0z');
  line(pen, INK.white, 2.600, 'M-8-46L8-24');
  face(pen, look, -57);
  fill(pen, INK.navy, 'M-10-61l-2-24q12-4 24 0l-1 24q-10-4-21 0z');
  fill(pen, INK.yellow, 'M-11-64q11-4 22 0l0 4q-11-4-22 0zM0-81l5 6-5 6-5-6z');
  oval(pen, INK.red, 0, -90, 4, 5);
  fill(pen, INK.blue, 'M-6-34h26v17h-26z');
  line(pen, INK.white, 1.800, 'M-5-32l6 13 6-13 6 13 6-13');
  fill(pen, INK.yellow, 'M-7-36h28v4h-28zM-7-19h28v4h-28z');
  oval(pen, INK.white, 7, -36, 14, 3.500);
  const [left, right] = step ? ['-1-38', '14-50'] : ['-1-51', '14-38'];
  line(pen, skin, 4.500, 'M-8-44l-4 7M9-44l7 5');
  line(pen, INK.navy, 2, `M-12-39L${left}M17-40L${right}`);
}

/** Brings the post. It is a panda, as it always is round here. */
function panda(pen: Pen, _look: number, step: number): void {
  line(pen, INK.navy, 10, step ? 'M-8-14l-3 9M8-14l2 9' : 'M-8-14v9M8-14v9');
  fill(pen, INK.white, 'M-18-46h36q6 18 0 32-18 8-36 0-6-14 0-32z');
  fill(pen, INK.blue, 'M-18-47h36q7 14 3 25-20 6-42 0-4-11 3-25z');
  line(pen, INK.yellow, 3, 'M-13-46L14-24');
  oval(pen, INK.navy, -17, -82, 7);
  oval(pen, INK.navy, 17, -82, 7);
  oval(pen, INK.white, 0, -66, 22, 19);
  oval(pen, INK.navy, -8, -66, 5.500, 7, 0.4);
  oval(pen, INK.navy, 9, -66, 5.500, 7, -0.4);
  oval(pen, INK.white, -7, -67, 1.800);
  oval(pen, INK.white, 8, -67, 1.800);
  oval(pen, INK.navy, 1, -58, 3, 2);
  line(pen, INK.navy, 1.500, 'M-3-54q4 3 8 0');
  fill(pen, INK.red, 'M-18-78q2-15 18-15t18 15q-18-5-36 0z');
  fill(pen, INK.navy, 'M-20-79q20-7 40 0l0 4q-20-6-40 0z');
  oval(pen, INK.yellow, 0, -85, 3);
  line(pen, INK.navy, 9, step ? 'M-18-42q-10 4-14-4M18-42q10 8 2 15' : 'M-18-42q-8 8-1 15M18-42q8 8 1 15');
  fill(pen, INK.rust, 'M8-34h22v16h-22z');
  line(pen, INK.white, 2, 'M19-34v16M8-26h22');
}

function walrus(pen: Pen, look: number, step: number): void {
  const lean = step ? 0.08 : -0.08;
  pen.save();
  pen.rotate(lean);
  fill(pen, INK.rust, 'M-26 0q-7-34 5-50 7-21 21-21t21 21q12 16 5 50-26 6-52 0z');
  fill(pen, '#d9785a', 'M-15 0q-5-24 0-38 15-8 30 0 5 14 0 38z');
  line(pen, INK.rust, 9, step ? 'M-23-42q-16-8-14-22M23-42q13 6 18-2' : 'M-23-42q-13 6-18-2M23-42q16-8 14-22');
  oval(pen, INK.navy, -8, -59, 2.200);
  oval(pen, INK.navy, 8, -59, 2.200);
  line(pen, INK.white, 5, 'M-6-44v14M6-44v14');
  oval(pen, INK.pink, -7, -48, 9, 7);
  oval(pen, INK.pink, 7, -48, 9, 7);
  oval(pen, INK.navy, 0, -54, 4, 2.800);
  fill(pen, pick([INK.navy, INK.red, INK.blue], look), 'M-15-70h30v4h-30zM-10-90h20v21h-20z');
  fill(pen, INK.yellow, 'M-10-75h20v5h-20z');
  fill(pen, INK.navy, 'M-1-30l-9-5v10zM1-30l9-5v10z');
  pen.restore();
}

function coated(pen: Pen, look: number, coat: string, step: number): void {
  line(pen, INK.navy, 5.500, step ? 'M-4-22l-2 18h4M5-22l3 18h4' : 'M-4-22v18h4M5-22v18h4');
  fill(pen, coat, 'M-10-48h20l5 32q-15 4-30 0z');
  line(pen, coat, 6, step ? 'M-9-44q-8 8-9 18M9-44q12 0 16-10' : 'M-9-44q-8 8-9 18M9-44q8 8 9 18');
  oval(pen, pick(HAIRS, look), -2, -59, 11, 11);
  face(pen, look, -57);
}

function love(pen: Pen, _look: number, step: number): void {
  coated(pen, 1, INK.yellow, step);
  fill(pen, INK.red, 'M-11-49q11 6 22 0l0 6q-11 5-22 0zM-9-46l-15 12 5 5 13-11z');
  fill(pen, INK.rust, 'M-11-62q1-13 12-13t11 12q-12-5-23 1z');
}

function hat(pen: Pen, _look: number, step: number): void {
  coated(pen, 2, INK.pink, step);
  fill(pen, INK.green, 'M-19-63q19-7 38 0l-1 3q-18-6-36 0zM-11-64q0-17 12-17t11 17q-12-4-23 0z');
  line(pen, INK.yellow, 3, 'M-11-66q12-4 23 0');
}

function visitor(pen: Pen, look: number, step: number): void {
  coated(pen, look, pick([INK.blue, INK.red, INK.green, INK.pink], look), step);
  fill(pen, pick([INK.yellow, INK.white, INK.red], look), 'M-12-61q2-13 13-13t12 13q-12-4-25 0z');
}

/** A wing over a flying bird, up or down, for a bird this tall. */
export function wing(pen: Pen, tall: number, step: number): void {
  pen.save();
  pen.translate(-2, -tall * 0.36);
  pen.scale(tall / 50, tall / 50);
  const d = step % 2 ? 'M-13 0q-12-20-12-31 26 4 33 28-9 10-21 3z' : 'M-13-3q-14 12-13 21 25 2 33-19-8-8-20-2z';
  fill(pen, INK.sky, d);
  line(pen, INK.white, 2, d);
  pen.restore();
}

/** The tree, with whoever lives in it. */
function partridgeAtHome(pen: Pen, _look: number, step: number): void {
  pearTree(pen);
  pen.save();
  pen.translate(2, step ? -87 : -85);
  partridge(pen);
  pen.restore();
}

export const SPRITES: Record<Kind | 'bird', Sprite> = {
  /** A partridge that has lost its tree. */
  bird: { side: 24, up: 34, down: 3, looks: 1, paint: partridge },
  partridge: { side: 36, up: 120, down: 3, looks: 1, paint: partridgeAtHome },
  dove: { side: 24, up: 30, down: 3, looks: 1, paint: dove },
  hen: { side: 26, up: 52, down: 3, looks: 6, paint: hen },
  caller: { side: 24, up: 30, down: 3, looks: 2, paint: caller },
  ring: { side: 11, up: 3, down: 22, looks: 1, paint: ring },
  goose: { side: 32, up: 50, down: 4, looks: 1, paint: goose },
  swan: { side: 40, up: 60, down: 4, looks: 1, paint: swan },
  maid: { side: 34, up: 74, down: 4, looks: 12, paint: maid },
  lady: { side: 34, up: 80, down: 5, looks: 20, paint: lady },
  lord: { side: 36, up: 82, down: 4, looks: 12, paint: lord },
  piper: { side: 36, up: 84, down: 4, looks: 12, paint: piper },
  drummer: { side: 26, up: 98, down: 4, looks: 4, paint: drummer },
  cow: { side: 52, up: 64, down: 4, looks: 2, paint: cow },
  pigeon: { side: 24, up: 32, down: 3, looks: 1, paint: pigeon },
  gosling: { side: 18, up: 26, down: 3, looks: 1, paint: gosling },
  panda: { side: 40, up: 98, down: 6, looks: 1, paint: panda },
  walrus: { side: 50, up: 98, down: 8, looks: 3, paint: walrus },
  love: { side: 30, up: 80, down: 4, looks: 1, paint: love },
  hat: { side: 30, up: 86, down: 4, looks: 1, paint: hat },
  visitor: { side: 30, up: 80, down: 4, looks: 12, paint: visitor },
};

export type Name = keyof typeof SPRITES;
