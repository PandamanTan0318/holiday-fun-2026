import type { Look } from './looks';

export type Pen = CanvasRenderingContext2D;
export type Pose = 'stand' | 'sit' | 'rug';
export interface Face {
  /** 1 is a grin and -1 is a scowl. */
  readonly mood: number;
  /** 0 is shut. */
  readonly eyes: number;
  /** Which way they’re looking, from -1 to 1. */
  readonly look: number;
}

const TAU = Math.PI * 2;
/** Lighter above 0, and darker below. */
export function shade(colour: string, by: number): string {
  const n = parseInt(colour.slice(1), 16);
  const to = by > 0 ? 255 : 0;
  const mix = [n >> 16, (n >> 8) & 255, n & 255].map((part) => Math.round(part + (to - part) * Math.abs(by)));
  return `#${mix.map((part) => part.toString(16).padStart(2, '0')).join('')}`;
}
function blob(pen: Pen, x: number, y: number, rx: number, ry = rx, turn = 0): void {
  pen.beginPath();
  pen.ellipse(x, y, rx, ry, turn, 0, TAU);
  pen.fill();
}
function stroke(pen: Pen, colour: string, wide: number, ...dots: readonly (readonly [number, number])[]): void {
  pen.strokeStyle = colour;
  pen.lineWidth = wide;
  pen.lineCap = pen.lineJoin = 'round';
  pen.beginPath();
  dots.forEach(([x, y], i) => (i ? pen.lineTo(x, y) : pen.moveTo(x, y)));
  pen.stroke();
}
function curve(pen: Pen, colour: string, wide: number, x0: number, y0: number, cx: number, cy: number, x1: number, y1: number): void {
  pen.strokeStyle = colour;
  pen.lineWidth = wide;
  pen.lineCap = 'round';
  pen.beginPath();
  pen.moveTo(x0, y0);
  pen.quadraticCurveTo(cx, cy, x1, y1);
  pen.stroke();
}

/** How big somebody is, next to a grown up. */
export const sizeAt = (age: number): number => (age < 3 ? 0.62 : age < 9 ? 0.74 : age < 14 ? 0.86 : age > 78 ? 0.94 : 1);

function pattern(pen: Pen, look: Look, left: number, top: number, wide: number, high: number): void {
  pen.fillStyle = pen.strokeStyle = look.second;
  const { pattern: kind } = look;
  if (kind === 'stripes') for (let y = top + 7; y < top + high; y += 13) pen.fillRect(left, y, wide, 5);
  if (kind === 'checks') {
    pen.globalAlpha *= 0.55;
    for (let y = top + 5; y < top + high; y += 14) pen.fillRect(left, y, wide, 4);
    for (let x = left + 5; x < left + wide; x += 14) pen.fillRect(x, top, 4, high);
    pen.globalAlpha /= 0.55;
  }
  if (kind === 'dots') for (let y = top + 7, n = 0; y < top + high; y += 11, n++) for (let x = left + (n % 2 ? 4 : 10); x < left + wide; x += 13) blob(pen, x, y, 2.3);
  if (kind === 'flowers') for (let y = top + 9, n = 0; y < top + high + 6; y += 15, n++) for (let x = left + (n % 2 ? 3 : 12); x < left + wide; x += 19) {
    for (let p = 0; p < 5; p++) blob(pen, x + Math.cos((p / 5) * TAU) * 3.4, y + Math.sin((p / 5) * TAU) * 3.4, 2.4);
    pen.fillStyle = look.colour;
    blob(pen, x, y, 1.7);
    pen.fillStyle = look.second;
  }
  if (kind === 'fairisle') {
    pen.fillRect(left, top + 20, wide, 2.5);
    pen.fillRect(left, top + 40, wide, 2.5);
    for (let x = left; x < left + wide; x += 10) {
      pen.beginPath();
      pen.moveTo(x, top + 31);
      pen.lineTo(x + 5, top + 25);
      pen.lineTo(x + 10, top + 31);
      pen.lineTo(x + 5, top + 37);
      pen.fill();
    }
  }
}

/** Shoulders at 0, going down. */
function body(pen: Pen, look: Look, long: number, wide: number): void {
  const { top, colour, second, skin } = look;
  const outline = (): void => {
    pen.beginPath();
    pen.moveTo(-9, -6);
    pen.quadraticCurveTo(-wide * 0.9, -3, -wide, 16);
    pen.quadraticCurveTo(-wide * 0.96, long * 0.6, -wide * (top === 'dress' ? 1.06 : 0.86), long);
    pen.lineTo(wide * (top === 'dress' ? 1.06 : 0.86), long);
    pen.quadraticCurveTo(wide * 0.96, long * 0.6, wide, 16);
    pen.quadraticCurveTo(wide * 0.9, -3, 9, -6);
    pen.closePath();
  };
  pen.save();
  pen.fillStyle = colour;
  outline();
  pen.fill();
  pen.clip();
  if (top !== 'cardigan' && top !== 'suit' && top !== 'hoodie') pattern(pen, look, -wide * 1.1, -6, wide * 2.2, long + 8);
  // A little shade down one side.
  pen.fillStyle = 'rgb(30 12 40 / 0.13)';
  pen.beginPath();
  pen.moveTo(wide * 0.35, -10);
  pen.quadraticCurveTo(wide * 0.62, long * 0.5, wide * 0.42, long + 4);
  pen.lineTo(wide * 1.3, long + 4);
  pen.lineTo(wide * 1.3, -10);
  pen.fill();
  if (top === 'suit' || top === 'cardigan') {
    pen.fillStyle = top === 'suit' ? '#f7f1e6' : second;
    pen.beginPath();
    pen.moveTo(-10, -8);
    pen.lineTo(0, top === 'suit' ? long * 0.62 : long * 0.72);
    pen.lineTo(10, -8);
    pen.fill();
    if (top === 'suit') {
      pen.fillStyle = second;
      pen.beginPath();
      pen.moveTo(-3.5, -3);
      pen.lineTo(3.5, -3);
      pen.lineTo(4, long * 0.4);
      pen.lineTo(0, long * 0.52);
      pen.lineTo(-4, long * 0.4);
      pen.fill();
      stroke(pen, shade(colour, -0.22), 2, [-11, -5], [-14, long * 0.24], [0, long * 0.62], [14, long * 0.24], [11, -5]);
    } else {
      stroke(pen, shade(colour, -0.2), 1.6, [0, long * 0.72], [0, long]);
      pen.fillStyle = shade(colour, 0.55);
      blob(pen, 4, long * 0.82, 1.8);
    }
  }
  pen.restore();
  if (top === 'dress' || top === 'tee') {
    pen.fillStyle = skin;
    pen.beginPath();
    pen.ellipse(0, -7, 11, 11, 0, 0, Math.PI);
    pen.fill();
  } else if (top === 'shirt') {
    pen.fillStyle = shade(colour, 0.25);
    for (const side of [-1, 1]) {
      pen.beginPath();
      pen.moveTo(0, 5);
      pen.lineTo(side * 13, -8);
      pen.lineTo(side * 15, 6);
      pen.fill();
    }
    stroke(pen, shade(colour, -0.2), 1.3, [0, 6], [0, long]);
  } else if (top === 'jumper') {
    pen.fillStyle = shade(colour, -0.14);
    pen.beginPath();
    pen.ellipse(0, -7, 13, 9, 0, 0, Math.PI);
    pen.fill();
  } else if (top === 'hoodie') {
    pen.fillStyle = second;
    blob(pen, 0, -7, 19, 9);
    stroke(pen, '#e8e2d2', 1.6, [-5, 0], [-6, 16]);
    stroke(pen, '#e8e2d2', 1.6, [5, 0], [6, 14]);
  }
}

function hairBehind(pen: Pen, { hair, hairColour }: Look): void {
  pen.fillStyle = shade(hairColour, -0.16);
  switch (hair) {
    case 'long':
      pen.beginPath();
      pen.roundRect(-29, -22, 58, 62, [28, 28, 10, 10]);
      pen.fill();
      break;
    case 'bob':
      pen.beginPath();
      pen.roundRect(-31, -26, 62, 48, [30, 30, 12, 12]);
      pen.fill();
      break;
    case 'curls':
      for (let i = 0; i < 13; i++) {
        const a = Math.PI * (0.88 + (i / 12) * 1.24);
        blob(pen, Math.cos(a) * 29, Math.sin(a) * 28 - 2, 12);
      }
      break;
    case 'backcombed':
      pen.beginPath();
      for (let i = 0; i <= 34; i++) {
        const a = Math.PI * (0.78 + (i / 34) * 1.44);
        const r = i % 2 ? 50 : 35;
        pen.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.94 - 2);
      }
      pen.fill();
      break;
    case 'tail':
      for (const side of [-1, 1]) blob(pen, side * 33, 6, 9, 16, side * -0.4);
      break;
    case 'shaggy':
      pen.beginPath();
      pen.roundRect(-30, -24, 60, 44, [28, 28, 14, 14]);
      pen.fill();
      break;
    case 'bun':
      blob(pen, 0, -33, 13, 11);
      break;
    case 'topknot':
      blob(pen, 0, -38, 11, 10);
      break;
    case 'beehive':
      pen.beginPath();
      pen.roundRect(-28, -58, 56, 72, [28, 28, 12, 12]);
      pen.fill();
      break;
    default:
  }
}

function hairFront(pen: Pen, { hair, hairColour }: Look): void {
  pen.fillStyle = hairColour;
  const cap = (low: number, part: number, brow = -13): void => {
    pen.beginPath();
    pen.moveTo(-26, low);
    pen.bezierCurveTo(-31, -40, 31, -40, 26, low);
    pen.quadraticCurveTo(24, brow, part + 5, brow - 4);
    pen.quadraticCurveTo(-18, brow - 2, -26, low);
    pen.fill();
  };
  switch (hair) {
    case 'side': cap(-2, -12); stroke(pen, shade(hairColour, -0.2), 1.4, [-11, -29], [-8, -19]); break;
    case 'crop': cap(-5, 0, -17); break;
    case 'quiff':
      cap(-3, 4);
      pen.beginPath();
      pen.moveTo(-22, -20);
      pen.bezierCurveTo(-26, -50, 20, -52, 25, -28);
      pen.bezierCurveTo(12, -34, 0, -20, -22, -20);
      pen.fill();
      break;
    case 'bald':
      for (const side of [-1, 1]) blob(pen, side * 25, -3, 5, 10);
      pen.fillStyle = 'rgb(255 255 255 / 0.28)';
      blob(pen, -8, -22, 8, 4, -0.4);
      break;
    case 'bun': cap(-4, 0, -16); break;
    case 'beehive':
      cap(0, 8, -13);
      stroke(pen, shade(hairColour, 0.25), 2.2, [-15, -40], [0, -47], [15, -41]);
      break;
    case 'perm':
      for (let i = 0; i < 11; i++) {
        const a = Math.PI * (0.98 + (i / 10) * 1.04);
        blob(pen, Math.cos(a) * 25, Math.sin(a) * 26 - 2, 9);
      }
      for (const x of [-13, 0, 13]) blob(pen, x, -21, 8);
      break;
    case 'curls':
      for (const x of [-17, -6, 6, 17]) blob(pen, x, -21 - (17 - Math.abs(x)) * 0.25, 8.5);
      break;
    case 'bob':
    case 'long':
    case 'tail':
      cap(4, hair === 'bob' ? 9 : -2, -14);
      break;
    case 'bowl':
      pen.beginPath();
      pen.moveTo(-28, 0);
      pen.bezierCurveTo(-33, -42, 33, -42, 28, 0);
      pen.lineTo(23, -9);
      pen.lineTo(-23, -9);
      pen.fill();
      break;
    case 'shaggy':
      cap(6, 0, -12);
      for (const x of [-18, -7, 5, 16]) {
        pen.beginPath();
        pen.moveTo(x - 7, -20);
        pen.lineTo(x + 1, -8);
        pen.lineTo(x + 7, -20);
        pen.fill();
      }
      break;
    case 'spikes':
      cap(-4, 0, -17);
      pen.beginPath();
      pen.moveTo(-25, -14);
      for (let i = 0; i < 6; i++) {
        pen.lineTo(-25 + i * 10, -48 - (i % 2) * 7);
        pen.lineTo(-18 + i * 9, -26);
      }
      pen.lineTo(25, -14);
      pen.fill();
      break;
    case 'topknot': cap(-4, 0, -17); break;
    case 'backcombed':
      pen.beginPath();
      pen.moveTo(-27, 6);
      pen.bezierCurveTo(-34, -42, 34, -42, 27, 0);
      pen.quadraticCurveTo(18, -20, 6, -20);
      pen.quadraticCurveTo(-18, -14, -14, 6);
      pen.fill();
      break;
    case 'tuft':
      for (const [x, tip] of [[-5, -10], [1, 2], [7, 12]] as const) curve(pen, hairColour, 4.5, x, -26, x, -36, tip, -38);
      break;
  }
}

/** A head about 54 across, with its middle at 0. */
function head(pen: Pen, look: Look, { mood, eyes, look: gaze }: Face): void {
  const { age, skin, glasses, beard, hat, hatColour = '#e9b93a', dangly, hairColour, dark } = look;
  const baby = age < 3;
  hairBehind(pen, look);
  pen.fillStyle = shade(skin, -0.12);
  for (const side of [-1, 1]) blob(pen, side * 26, 1, 5, 7);
  if (dangly) {
    pen.fillStyle = dangly;
    for (const side of [-1, 1]) blob(pen, side * 27, 11, 3.2, 4);
  }
  pen.fillStyle = skin;
  pen.beginPath();
  pen.moveTo(-26, -6);
  pen.bezierCurveTo(-27, -38, 27, -38, 26, -6);
  pen.bezierCurveTo(26, 14, 14, 28, 0, 28);
  pen.bezierCurveTo(-14, 28, -26, 14, -26, -6);
  pen.fill();
  // Cheeks.
  pen.fillStyle = dark ? 'rgb(160 60 100 / 0.12)' : 'rgb(214 74 60 / 0.24)';
  for (const side of [-1, 1]) blob(pen, side * 16, 9, baby ? 7.5 : 6, baby ? 6 : 4.5);
  const line = shade(skin, -0.36);
  if (age > 58) {
    for (const side of [-1, 1]) {
      curve(pen, line, 1.1, side * 21, -4, side * 24, -1, side * 22, 3);
      curve(pen, line, 1.2, side * 9, 9, side * 14, 13, side * 12, 18);
    }
    if (age > 74) curve(pen, line, 1.1, -8, -16, 0, -18, 8, -16);
  }
  if (beard === 'beard' || beard === 'stubble') {
    pen.fillStyle = beard === 'beard' ? hairColour : `${hairColour}55`;
    pen.beginPath();
    pen.moveTo(-26, -2);
    pen.bezierCurveTo(-28, 22, -14, 34, 0, 34);
    pen.bezierCurveTo(14, 34, 28, 22, 26, -2);
    pen.quadraticCurveTo(20, 8, 10, 8);
    pen.lineTo(-10, 8);
    pen.quadraticCurveTo(-20, 8, -26, -2);
    pen.fill();
  }
  // Eyes.
  const ink = '#2b1d1a';
  for (const side of [-1, 1]) {
    const x = side * 10;
    if (dark) {
      pen.fillStyle = 'rgb(30 20 40 / 0.55)';
      blob(pen, x, -4, 7.5, 6);
    }
    if (eyes > 0.25) {
      pen.fillStyle = '#ffffff';
      blob(pen, x, -3, 4.7, 4.9 * eyes);
      pen.fillStyle = ink;
      blob(pen, x + gaze * 1.9, -3, 3.1, Math.min(3.5, 5 * eyes));
      pen.fillStyle = '#ffffff';
      blob(pen, x + gaze * 1.9 + 1, -4.3, 0.9);
    } else curve(pen, ink, 2, x - 5, -3, x, 0.5, x + 5, -3);
    // Brows go down in the middle when they’re cross.
    if (!baby) stroke(pen, age > 70 ? shade(hairColour, -0.2) : shade(hairColour, -0.1), 2.6, [x - side * 5, -12 - Math.min(0, mood) * 4 - Math.max(0, mood) * 1.5], [x + side * 5, -12 + Math.min(0, mood) * 1.5]);
  }
  if (glasses) {
    pen.strokeStyle = glasses;
    pen.lineWidth = 2;
    for (const side of [-1, 1]) {
      pen.beginPath();
      pen.ellipse(side * 10.5, -3, 8.5, 8, 0, 0, TAU);
      pen.stroke();
    }
    stroke(pen, glasses, 2, [-2.5, -4], [2.5, -4]);
  }
  curve(pen, line, 2, -1, 1, -4, 8, 2, 8);
  // Mouth.
  const mouth = dark ? '#5a1f3a' : '#a5413a';
  if (mood > 0.4) {
    const wide = 9 + mood * 2;
    pen.fillStyle = '#7a2626';
    pen.beginPath();
    pen.moveTo(-wide, 13);
    pen.quadraticCurveTo(0, 13 + mood * 14, wide, 13);
    pen.quadraticCurveTo(0, 16, -wide, 13);
    pen.fill();
    if (!baby) {
      pen.fillStyle = '#ffffff';
      pen.beginPath();
      pen.moveTo(-wide + 2, 13.5);
      pen.quadraticCurveTo(0, 21, wide - 2, 13.5);
      pen.quadraticCurveTo(0, 16, -wide + 2, 13.5);
      pen.fill();
    }
  } else curve(pen, mouth, 2.4, -7, 16 - mood * 2, 0, 16 + mood * 6, 7, 16 - mood * 2);
  if (beard === 'moustache') {
    pen.fillStyle = hairColour;
    pen.beginPath();
    pen.moveTo(0, 9);
    pen.bezierCurveTo(8, 6, 14, 10, 15, 15);
    pen.bezierCurveTo(8, 13, 4, 14, 0, 13);
    pen.bezierCurveTo(-4, 14, -8, 13, -15, 15);
    pen.bezierCurveTo(-14, 10, -8, 6, 0, 9);
    pen.fill();
  }
  hairFront(pen, look);
  if (hat === 'paper') {
    pen.fillStyle = hatColour;
    pen.beginPath();
    pen.moveTo(-27, -18);
    for (let i = 0; i < 5; i++) {
      pen.lineTo(-27 + i * 10.8 + 2, -43);
      pen.lineTo(-27 + i * 10.8 + 10.8, i === 4 ? -18 : -31);
    }
    pen.quadraticCurveTo(0, -27, -27, -18);
    pen.fill();
    pen.fillStyle = 'rgb(255 255 255 / 0.22)';
    pen.fillRect(-16, -38, 4, 14);
  }
  if (hat === 'cap') {
    pen.fillStyle = hatColour;
    pen.beginPath();
    pen.moveTo(-29, -15);
    pen.bezierCurveTo(-32, -44, 26, -46, 30, -20);
    pen.quadraticCurveTo(10, -24, -29, -15);
    pen.fill();
    pen.fillStyle = shade(hatColour, -0.25);
    pen.beginPath();
    pen.moveTo(-30, -14);
    pen.quadraticCurveTo(0, -28, 28, -20);
    pen.quadraticCurveTo(0, -14, -34, -8);
    pen.fill();
  }
  if (hat === 'cone') {
    pen.fillStyle = hatColour;
    pen.beginPath();
    pen.moveTo(-15, -26);
    pen.lineTo(3, -66);
    pen.lineTo(17, -26);
    pen.quadraticCurveTo(0, -20, -15, -26);
    pen.fill();
    pen.fillStyle = '#ffe08a';
    blob(pen, 3, -66, 5);
    for (const [x, y] of [[-3, -34], [6, -41], [2, -52]] as const) blob(pen, x, y, 2.4);
  }
}

function arm(pen: Pen, look: Look, from: readonly [number, number], elbow: readonly [number, number], hand: readonly [number, number]): void {
  const sleeve = look.top === 'tee' ? look.skin : shade(look.colour, -0.1);
  stroke(pen, sleeve, 13, from, elbow, hand);
  if (look.top === 'tee') stroke(pen, look.colour, 14, from, [from[0] + (elbow[0] - from[0]) * 0.4, from[1] + (elbow[1] - from[1]) * 0.4]);
  pen.fillStyle = look.skin;
  blob(pen, hand[0], hand[1], 6.5);
}

/** Somebody 100 wide or so. Where they stand, or sit, is 0, 0. */
export function person(pen: Pen, look: Look, pose: Pose, face: Face): void {
  const size = sizeAt(look.age);
  const baby = look.age < 3;
  pen.save();
  pen.scale(size, size);
  const wide = baby ? 24 : 31;
  const shoes = '#33262a';
  if (pose === 'stand') {
    for (const side of [-1, 1]) stroke(pen, look.legs, 19, [side * 11, -95], [side * 12, -8]);
    pen.translate(0, -172);
    for (const side of [-1, 1]) arm(pen, look, [side * (wide - 5), 14], [side * (wide + 5), 46], [side * (wide - 2), 78]);
    body(pen, look, 92, wide);
    pen.fillStyle = shade(look.skin, -0.14);
    pen.fillRect(-9, -20, 18, 17);
    pen.translate(0, -36);
  } else if (pose === 'sit') {
    pen.fillStyle = shoes;
    if (!baby) {
      for (const side of [-1, 1]) {
        stroke(pen, look.legs, 21, [side * 13, 0], [side * 15, 14], [side * 15, 56]);
        pen.fillStyle = shoes;
        blob(pen, side * 17, 66, 12, 7);
      }
    } else for (const side of [-1, 1]) {
      stroke(pen, look.legs, 15, [side * 10, 2], [side * 16, 16]);
      pen.fillStyle = shoes;
      blob(pen, side * 18, 22, 7);
    }
    pen.translate(0, baby ? -46 : -64);
    body(pen, look, baby ? 50 : 70, wide);
    for (const side of [-1, 1]) arm(pen, look, [side * (wide - 5), 14], [side * (wide + 5), 42], [side * 12, baby ? 44 : 64]);
    pen.fillStyle = shade(look.skin, -0.14);
    pen.fillRect(-9, -20, 18, 17);
    pen.translate(0, -36);
  } else {
    if (baby) for (const side of [-1, 1]) {
      stroke(pen, look.legs, 16, [side * 10, -9], [side * 30, -5]);
      pen.fillStyle = shoes;
      blob(pen, side * 37, -7, 6, 8);
    } else {
      stroke(pen, shade(look.legs, -0.12), 20, [12, -14], [40, -14], [-6, -6]);
      stroke(pen, look.legs, 20, [-12, -14], [-40, -14], [8, -5]);
      pen.fillStyle = shoes;
      blob(pen, 14, -4, 12, 6.5);
      blob(pen, -20, -3, 11, 6);
    }
    pen.translate(0, baby ? -56 : -78);
    body(pen, look, baby ? 50 : 68, wide);
    for (const side of [-1, 1]) arm(pen, look, [side * (wide - 5), 14], [side * (wide + 7), 40], [side * (baby ? 20 : 24), baby ? 46 : 60]);
    pen.fillStyle = shade(look.skin, -0.14);
    pen.fillRect(-9, -20, 18, 17);
    pen.translate(0, -36);
  }
  if (baby) pen.scale(1.12, 1.08);
  head(pen, look, face);
  pen.restore();
}

/** Only the head, for the queue. */
export function portrait(pen: Pen, look: Look, face: Face): void {
  pen.save();
  pen.translate(0, 34);
  body(pen, look, 60, 31);
  pen.fillStyle = shade(look.skin, -0.14);
  pen.fillRect(-9, -20, 18, 17);
  pen.translate(0, -36);
  head(pen, look, face);
  pen.restore();
}

/** The dogs. There’s always one, and it’s never the same one. */
const DOGS: Readonly<Record<number, readonly [coat: string, patch: string, collar: string]>> = { 1976: ['#c98a45', '#f4e2c4', '#3a6fb0'], 1986: ['#c98a45', '#efe6da', '#d9493e'], 2016: ['#f0e6d6', '#4a3a34', '#d9493e'], 2026: ['#f0e6d6', '#8a7a70', '#4a8a5a'] };
export function dog(pen: Pen, year: number, { eyes, look }: Face, seconds: number): void {
  const [coat, patch, collar] = DOGS[year] ?? DOGS[2016]!;
  pen.save();
  curve(pen, coat, 9, 22, -12, 46, -16, 42 + Math.sin(seconds * 9) * 7, -40);
  pen.fillStyle = coat;
  blob(pen, 4, -26, 25, 27);
  pen.fillStyle = patch;
  blob(pen, -2, -28, 11, 18);
  for (const x of [-13, 5]) {
    stroke(pen, coat, 11, [x, -26], [x, -5]);
    pen.fillStyle = shade(coat, -0.1);
    blob(pen, x - 2, -3, 8, 5);
  }
  stroke(pen, collar, 6, [-15, -48], [0, -44], [12, -49]);
  pen.translate(-2 + look * 3, -68);
  pen.fillStyle = shade(coat, -0.2);
  blob(pen, -23, -2, 8, 17, 0.3);
  blob(pen, 23, -2, 8, 17, -0.3);
  pen.fillStyle = coat;
  blob(pen, 0, -4, 23, 21);
  pen.fillStyle = patch;
  blob(pen, 10, -8, 9, 10);
  pen.fillStyle = shade(coat, 0.45);
  blob(pen, look * 4, 7, 13, 10);
  pen.fillStyle = '#2b1d1a';
  blob(pen, look * 5, 2, 5, 3.8);
  for (const side of [-1, 1]) {
    if (eyes > 0.25) {
      pen.fillStyle = '#2b1d1a';
      blob(pen, side * 9 + look * 3, -8, 3.2, 3.8 * eyes);
      pen.fillStyle = '#ffffff';
      blob(pen, side * 9 + look * 3 + 1, -9.5, 1.1);
    } else curve(pen, '#2b1d1a', 2, side * 9 - 4, -8, side * 9, -5, side * 9 + 4, -8);
  }
  curve(pen, '#2b1d1a', 1.8, look * 4 - 6, 10, look * 4 - 3, 14, look * 4, 10);
  curve(pen, '#2b1d1a', 1.8, look * 4, 10, look * 4 + 3, 14, look * 4 + 6, 10);
  pen.fillStyle = '#e07a80';
  blob(pen, look * 4, 16, 3.5, 5);
  pen.restore();
}
