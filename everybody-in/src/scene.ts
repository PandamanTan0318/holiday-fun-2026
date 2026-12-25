import { dog, person, shade, sizeAt, type Face, type Pen, type Pose } from './draw';
import { FAMILY, type Picture, type Row, type Who } from './family';
import { lookOf } from './looks';
import { across, spotsOf, type Places } from './places';

export const WIDE = 520;
export const HIGH = 480;
/** Where the mirror hangs. */
export const MIRROR = { x: 205, y: 12, wide: 110, high: 72 } as const;

/** Where somebody’s feet are, or their seat. */
const LINE: Record<Row, number> = { 0: 352, 1: 330, 2: 464 };
const POSE: Record<Row, Pose> = { 0: 'stand', 1: 'sit', 2: 'rug' };
const HEAD: Record<Row, number> = { 0: 208, 1: 100, 2: 114 };

export function spotAt(picture: Picture, i: number): { readonly x: number; readonly y: number; readonly head: number; readonly row: Row } {
  const spot = spotsOf(picture)[i]!;
  return { x: WIDE / 2 + across(picture, spot) * 100, y: LINE[spot.row], head: LINE[spot.row] - HEAD[spot.row], row: spot.row };
}
const tall = (picture: Picture, row: Row, who: Who): number => (who === 'dog' ? 68 : HEAD[row] * sizeAt(picture.year - FAMILY[who].born));
/** Whoever’s too small to see over the settee gets a box to stand on. */
const box = (picture: Picture, row: Row, who: Who): number => (row ? 0 : Math.max(0, HEAD[0] - (who === 'dog' ? 36 : 18) - tall(picture, row, who)));
export const headOf = (picture: Picture, i: number, who: Who): number => {
  const { y, row } = spotAt(picture, i);
  return y - tall(picture, row, who) - box(picture, row, who);
};

interface Decor {
  readonly wall: string;
  readonly print: string;
  readonly paper: 'sprigs' | 'boxes' | 'circles' | 'stripes' | 'border' | 'plain' | 'feature' | 'panel';
  readonly settee: string;
  readonly floor: string;
  readonly rug: string;
  readonly chain: readonly string[];
}
const DECOR: Readonly<Record<number, Decor>> = {
  1956: { wall: '#cdbf96', print: '#8f9a6a', paper: 'sprigs', settee: '#7a4a3a', floor: '#6b4a34', rug: '#8c3f38', chain: ['#c8443a', '#e2c04a', '#4f8a5a'] },
  1966: { wall: '#e8d9b8', print: '#d9a24a', paper: 'boxes', settee: '#3f7f7a', floor: '#8a6240', rug: '#d9a24a', chain: ['#e0653a', '#4a9aa0', '#e8c04a'] },
  1976: { wall: '#d98a34', print: '#8a4522', paper: 'circles', settee: '#8a5a30', floor: '#a8622e', rug: '#e8c878', chain: ['#e8c04a', '#7a9a3a', '#c8443a'] },
  1986: { wall: '#e6c3b8', print: '#c9908c', paper: 'stripes', settee: '#b89aa8', floor: '#8a7a84', rug: '#6f8a9a', chain: ['#d9493e', '#e8c04a', '#4a9a6a'] },
  1996: { wall: '#ecd9a0', print: '#4f7a5a', paper: 'border', settee: '#4a5f8a', floor: '#a8905f', rug: '#8a3f3a', chain: ['#c8443a', '#3f7a4a', '#e2b84a'] },
  2006: { wall: '#e9e0cf', print: '#8a5a48', paper: 'feature', settee: '#6a4334', floor: '#c79a62', rug: '#e8dcc8', chain: ['#b8c4d0', '#7a9ac0', '#e8eef4'] },
  2016: { wall: '#93a5a6', print: '#7f9293', paper: 'plain', settee: '#4b5358', floor: '#b8946a', rug: '#e8e0d0', chain: ['#e8c04a', '#f0ece2', '#d98a7a'] },
  2026: { wall: '#4f7468', print: '#456759', paper: 'panel', settee: '#d9a08a', floor: '#c49a68', rug: '#efe4cf', chain: ['#f0c04a', '#e88a6a', '#f0ece2'] },
};

function wallpaper(pen: Pen, { wall, print, paper }: Decor): void {
  pen.fillStyle = wall;
  pen.fillRect(0, 0, WIDE, 350);
  pen.fillStyle = pen.strokeStyle = print;
  if (paper === 'sprigs') for (let y = 14, n = 0; y < 340; y += 26, n++) for (let x = n % 2 ? 10 : 27; x < WIDE; x += 34) {
    for (const turn of [-0.7, 0, 0.7]) {
      pen.beginPath();
      pen.ellipse(x + Math.sin(turn) * 5, y - Math.cos(turn) * 5, 2.1, 5, turn, 0, 7);
      pen.fill();
    }
  }
  if (paper === 'boxes') for (let y = 0, n = 0; y < 350; y += 34, n++) for (let x = 0, m = 0; x < WIDE; x += 34, m++) {
    pen.globalAlpha = (n + m) % 2 ? 0.55 : 0.2;
    pen.beginPath();
    pen.roundRect(x + 4, y + 4, 26, 26, 9);
    pen.fill();
  }
  if (paper === 'circles') for (let y = 0, n = 0; y < 370; y += 44, n++) for (let x = n % 2 ? 0 : 30; x < WIDE + 30; x += 60) {
    for (const [r, colour] of [[27, print], [19, '#f0c060'], [10, print]] as const) {
      pen.fillStyle = colour;
      pen.globalAlpha = 0.8;
      pen.beginPath();
      pen.ellipse(x, y, r, r * 0.86, 0, 0, 7);
      pen.fill();
    }
  }
  if (paper === 'stripes') for (let x = 0; x < WIDE; x += 26) {
    pen.globalAlpha = 0.5;
    pen.fillRect(x, 0, 9, 350);
    pen.fillRect(x + 13, 0, 1.5, 350);
  }
  if (paper === 'border') {
    pen.fillRect(0, 196, WIDE, 22);
    pen.fillStyle = '#e8c878';
    for (let x = 8; x < WIDE; x += 22) {
      pen.beginPath();
      pen.arc(x, 207, 5, 0, 7);
      pen.fill();
    }
    pen.globalAlpha = 0.25;
    pen.fillStyle = '#c0572e';
    pen.fillRect(0, 218, WIDE, 140);
  }
  if (paper === 'feature') {
    pen.globalAlpha = 0.85;
    pen.lineWidth = 3;
    for (let i = 0; i < 7; i++) {
      const x = 20 + i * 82;
      pen.beginPath();
      pen.moveTo(x, 350);
      pen.bezierCurveTo(x + 30, 260, x - 30, 160, x + 10, 40);
      pen.stroke();
      for (let k = 0; k < 5; k++) {
        pen.beginPath();
        pen.ellipse(x + (k % 2 ? 12 : -10), 70 + k * 56, 9, 18, k % 2 ? 0.7 : -0.7, 0, 7);
        pen.fill();
      }
    }
  }
  if (paper === 'panel') for (let x = 14; x < WIDE; x += 126) {
    pen.lineWidth = 3;
    pen.strokeRect(x, 20, 112, 300);
    pen.strokeStyle = shade(wall, 0.12);
    pen.strokeRect(x + 2, 22, 112, 300);
    pen.strokeStyle = print;
  }
  pen.globalAlpha = 1;
}

function tree(pen: Pen, year: number, seconds: number): void {
  const silver = year === 1966 || year === 2006;
  pen.fillStyle = silver ? '#b9c6cc' : '#2f6a48';
  for (const [y, wide] of [[330, 74], [262, 62], [200, 48], [150, 32]] as const) {
    pen.beginPath();
    pen.moveTo(2, y - 96);
    pen.lineTo(2 + wide, y);
    pen.quadraticCurveTo(2, y + 14, 2 - wide, y);
    pen.fill();
    pen.fillStyle = silver ? '#d3dde1' : '#37805a';
  }
  const balls = ['#e2443a', '#f0c04a', '#4a9ac0', '#e88aa8'];
  for (let i = 0; i < 13; i++) {
    const y = 92 + i * 19;
    const reach = 10 + ((i * 19) % 65) * 0.8;
    const x = 4 + Math.abs(Math.sin(i * 2.4)) * reach;
    const lit = Math.sin(seconds * 2.2 + i * 1.7) > 0;
    pen.fillStyle = balls[i % 4]!;
    pen.beginPath();
    pen.arc(x, y, 5, 0, 7);
    pen.fill();
    if (i % 2 && year > 1960) {
      pen.fillStyle = lit ? '#fff2b0' : '#c9a860';
      pen.beginPath();
      pen.arc(x + 12, y + 7, 2.6, 0, 7);
      pen.fill();
    }
  }
}

function lamp(pen: Pen, year: number): void {
  pen.strokeStyle = year < 2000 ? '#6b4a34' : '#3a3a42';
  pen.lineWidth = 6;
  pen.beginPath();
  pen.moveTo(503, 360);
  pen.lineTo(503, 150);
  pen.stroke();
  const glow = pen.createRadialGradient(503, 128, 8, 503, 128, 120);
  glow.addColorStop(0, 'rgb(255 226 150 / 0.55)');
  glow.addColorStop(1, 'rgb(255 226 150 / 0)');
  pen.fillStyle = glow;
  pen.fillRect(380, 8, 140, 240);
  pen.fillStyle = { 1956: '#e8c890', 1966: '#e0653a', 1976: '#7a9a3a', 1986: '#f0dcd4', 1996: '#8a3f3a', 2006: '#f0e6d4', 2016: '#e8c04a', 2026: '#f0dcc0' }[year] ?? '#e8c890';
  pen.beginPath();
  pen.moveTo(480, 96);
  pen.lineTo(526, 96);
  pen.lineTo(540, 152);
  pen.lineTo(464, 152);
  pen.fill();
}

/** You, with whatever you’re taking it with. In the last one there’s only the phone, on its books. */
function reflection(pen: Pen, year: number, inIt: boolean, flash: number): void {
  const { x, y, wide, high } = MIRROR;
  pen.save();
  pen.beginPath();
  pen.roundRect(x, y, wide, high, 10);
  pen.clip();
  pen.fillStyle = '#5b5560';
  pen.fillRect(x, y, wide, high);
  pen.fillStyle = '#6d6670';
  pen.fillRect(x + 8, y + 10, 24, high);
  pen.fillStyle = '#4b4650';
  pen.fillRect(x + 12, y + 14, 16, high);
  pen.translate(x + wide / 2 + 8, y + high + 4);
  if (inIt) {
    for (const [i, colour] of ['#c8443a', '#4a6f9a', '#e8dcc0', '#4a8a5a'].entries()) {
      pen.fillStyle = colour;
      pen.fillRect(-20 + (i % 2) * 3, -10 - i * 8, 38, 8);
    }
    pen.fillStyle = '#1c1c22';
    pen.beginPath();
    pen.roundRect(-8, -64, 17, 29, 3);
    pen.fill();
  } else {
    pen.scale(0.5, 0.5);
    pen.translate(0, year < 1960 ? 86 : 108);
    person(pen, lookOf('jean', year), 'stand', { mood: 1, eyes: 1, look: 0 });
    const head = -208 * sizeAt(year - FAMILY.jean.born);
    // One eye’s behind it.
    pen.fillStyle = lookOf('jean', year).skin;
    for (const side of [-1, 1]) {
      pen.beginPath();
      pen.arc(side * 20, head + 12, 8, 0, 7);
      pen.fill();
    }
    pen.fillStyle = year < 1960 ? '#2c2622' : year < 2000 ? '#33343a' : '#c9ced4';
    if (year === 2016) pen.fillStyle = '#1c1c22';
    const [w, h] = year < 1960 ? [36, 38] : year === 2016 ? [22, 38] : [44, 28];
    pen.beginPath();
    pen.roundRect(-w / 2, head - 8, w, h, 4);
    pen.fill();
    pen.fillStyle = '#8fa4b8';
    pen.beginPath();
    pen.arc(0, head + (year === 2016 ? -1 : 6), year === 2016 ? 3 : 8, 0, 7);
    pen.fill();
  }
  pen.restore();
  if (flash > 0) {
    const light = pen.createRadialGradient(x + wide / 2 + 25, y + 26, 0, x + wide / 2 + 25, y + 26, 26 * flash);
    light.addColorStop(0, `rgb(255 255 245 / ${flash})`);
    light.addColorStop(1, 'rgb(255 255 245 / 0)');
    pen.fillStyle = light;
    pen.fillRect(x, y, wide, high);
  }
  // Its frame never changes, whatever they do to the walls.
  pen.strokeStyle = '#a87a34';
  pen.lineWidth = 7;
  pen.beginPath();
  pen.roundRect(x - 2, y - 2, wide + 4, high + 4, 12);
  pen.stroke();
  pen.strokeStyle = '#e0b860';
  pen.lineWidth = 2;
  pen.beginPath();
  pen.roundRect(x - 3, y - 3, wide + 6, high + 6, 13);
  pen.stroke();
}

function room(pen: Pen, picture: Picture, inIt: boolean, seconds: number, flash: number): void {
  const { year } = picture;
  const decor = DECOR[year]!;
  wallpaper(pen, decor);
  reflection(pen, year, inIt, flash);
  // Paper chains, from the corners to the mirror.
  for (const side of [-1, 1]) for (let i = 0; i < 13; i++) {
    const t = i / 12;
    const x = WIDE / 2 + side * (258 - t * 196);
    const y = 8 + Math.sin(t * Math.PI) * 34;
    pen.strokeStyle = decor.chain[i % 3]!;
    pen.lineWidth = 4;
    pen.beginPath();
    pen.ellipse(x, y, 9, 6, side * (0.5 - t) * 1.2, 0, 7);
    pen.stroke();
  }
  // The clock. It’s always about to be.
  pen.fillStyle = '#f7f1e2';
  pen.strokeStyle = shade(decor.settee, -0.2);
  pen.lineWidth = 5;
  pen.beginPath();
  pen.arc(420, 70, 22, 0, 7);
  pen.fill();
  pen.stroke();
  pen.lineWidth = 2.6;
  pen.strokeStyle = '#2b1d1a';
  pen.beginPath();
  pen.moveTo(420 - 1.2, 59);
  pen.lineTo(420, 70);
  pen.lineTo(420 - 7, 55);
  pen.stroke();
  // The floor.
  pen.fillStyle = shade(decor.wall, 0.5);
  pen.fillRect(0, 338, WIDE, 12);
  pen.fillStyle = decor.floor;
  pen.fillRect(0, 350, WIDE, HIGH - 350);
  pen.fillStyle = 'rgb(30 12 20 / 0.12)';
  for (let y = 372; y < HIGH; y += 27) pen.fillRect(0, y, WIDE, 2);
  tree(pen, year, seconds);
  lamp(pen, year);
  pen.fillStyle = decor.rug;
  pen.beginPath();
  pen.ellipse(WIDE / 2, 446, 232, 44, 0, 0, 7);
  pen.fill();
  pen.strokeStyle = shade(decor.rug, -0.18);
  pen.lineWidth = 4;
  pen.beginPath();
  pen.ellipse(WIDE / 2, 446, 214, 37, 0, 0, 7);
  pen.stroke();
}

function settee(pen: Pen, picture: Picture): void {
  const { settee: colour } = DECOR[picture.year]!;
  const count = picture.rows[1];
  const half = count * 50 + 10;
  const middle = WIDE / 2;
  pen.fillStyle = 'rgb(30 12 20 / 0.25)';
  pen.beginPath();
  pen.ellipse(middle, 400, half + 24, 13, 0, 0, 7);
  pen.fill();
  pen.fillStyle = shade(colour, -0.12);
  pen.beginPath();
  pen.roundRect(middle - half, 244, half * 2, 130, [22, 22, 4, 4]);
  pen.fill();
  pen.fillStyle = colour;
  for (let i = 0; i < count; i++) {
    pen.beginPath();
    pen.roundRect(middle - count * 50 + i * 100 + 2, 250, 96, 90, 14);
    pen.fill();
  }
  pen.fillStyle = shade(colour, 0.14);
  for (let i = 0; i < count; i++) {
    pen.beginPath();
    pen.roundRect(middle - count * 50 + i * 100 + 1, 324, 98, 30, 10);
    pen.fill();
  }
  pen.fillStyle = shade(colour, -0.06);
  pen.fillRect(middle - half, 350, half * 2, 40);
  for (const side of [-1, 1]) {
    pen.fillStyle = shade(colour, side < 0 ? 0.06 : -0.1);
    pen.beginPath();
    pen.roundRect(middle + side * (half + 6) - 15, 288, 30, 106, [15, 15, 5, 5]);
    pen.fill();
    pen.fillStyle = '#3a2a24';
    pen.fillRect(middle + side * half - 4, 392, 9, 9);
  }
}

export interface Shot {
  readonly picture: Picture;
  readonly places: Places;
  readonly face: (who: Who) => Face;
  readonly seconds: number;
  readonly flash?: number;
  /** Somebody being carried, who isn’t drawn where they were. */
  readonly carried?: Who | null;
}

export function drawShot(pen: Pen, { picture, places, face, seconds, flash = 0, carried = null }: Shot): void {
  room(pen, picture, places.includes('jean'), seconds, flash);
  for (const row of [0, 1, 2] as const) {
    if (row === 1) settee(pen, picture);
    places.forEach((who, i) => {
      const spot = spotAt(picture, i);
      if (!who || who === carried || spot.row !== row) return;
      pen.save();
      pen.translate(spot.x, spot.y - box(picture, row, who));
      figure(pen, picture.year, who, row, face(who), seconds);
      pen.restore();
    });
  }
}

export function figure(pen: Pen, year: number, who: Who, row: Row, face: Face, seconds: number): void {
  if (who === 'dog') {
    if (row === 1) pen.translate(0, 2);
    dog(pen, year, face, seconds);
  } else person(pen, lookOf(who, year), POSE[row], face);
}

const clamp = (value: number): number => (value < 0 ? 0 : value > 255 ? 255 : value);

/** What each camera does to it. */
export function develop(pen: Pen, year: number): void {
  const { width, height } = pen.canvas;
  const sheet = pen.getImageData(0, 0, width, height);
  const { data } = sheet;
  let grain = 7;
  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    let [r, g, b] = [data[i]!, data[i + 1]!, data[i + 2]!];
    const [x, y] = [(p % width) / width - 0.5, Math.floor(p / width) / height - 0.5];
    const edge = x * x + y * y;
    grain = (grain * 16807) % 2147483647;
    const speck = grain / 2147483647 - 0.5;
    if (year === 1956) {
      const grey = (r * 0.36 + g * 0.5 + b * 0.14 - 128) * 1.08 + 134 - edge * 110 + speck * 22;
      [r, g, b] = [grey + 7, grey + 1, grey - 9];
    } else if (year === 1966) [r, g, b] = [r * 0.82 + 48 - edge * 30, g * 0.78 + 42 - edge * 50, b * 0.66 + 48 - edge * 60];
    else if (year === 1976) [r, g, b] = [r * 0.92 + 34 - edge * 40, g * 0.8 + 22 - edge * 60, b * 0.56 + 26 - edge * 50];
    else if (year === 1986) {
      const lift = 1.24 - edge * 1.5;
      [r, g, b] = [(r - 110) * 1.16 + 122, (g - 110) * 1.14 + 114, (b - 110) * 1.1 + 112];
      [r, g, b] = [r * lift, g * lift, b * lift];
    } else if (year === 1996) [r, g, b] = [r * 0.98 + 10 - edge * 90 + speck * 14, g * 0.98 + 6 - edge * 90 + speck * 14, b * 0.86 + 10 - edge * 80 + speck * 14];
    else if (year === 2006) {
      const noise = speck * 26;
      [r, g, b] = [r * 0.96 + noise, g * 0.98 + noise * 0.6, b * 1.02 + 8 + noise];
    } else if (year === 2016) {
      const grey = (r + g + b) / 3;
      [r, g, b] = [(r - grey) * 0.86 + grey * 0.92 + 22, (g - grey) * 0.86 + grey * 0.9 + 18, (b - grey) * 0.8 + grey * 0.86 + 34];
      const dim = 1 - edge * 0.7;
      [r, g, b] = [r * dim, g * dim, b * dim];
    }
    data[i] = clamp(r);
    data[i + 1] = clamp(g);
    data[i + 2] = clamp(b);
  }
  pen.putImageData(sheet, 0, 0);
}

/** A finished photograph, `sharp` pixels to the unit. */
export function photograph(picture: Picture, places: Places, shut: readonly Who[], moods: (who: Who) => number, sharp = 2): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [WIDE * sharp, HIGH * sharp];
  const pen = canvas.getContext('2d', { willReadFrequently: true })!;
  pen.scale(sharp, sharp);
  const { year } = picture;
  drawShot(pen, { picture, places, seconds: 1, flash: year >= 1966 && year < 2010 ? 0.9 : 0, face: (who) => ({ mood: moods(who), eyes: shut.includes(who) ? 0 : 1, look: 0 }) });
  if (year === 1986) {
    // Red eye.
    pen.globalCompositeOperation = 'lighter';
    places.forEach((who, i) => {
      if (!who || who === 'dog' || shut.includes(who)) return;
      const size = sizeAt(year - FAMILY[who].born);
      for (const side of [-1, 1]) {
        pen.fillStyle = '#d02018';
        pen.beginPath();
        pen.arc(spotAt(picture, i).x + side * 10 * size, headOf(picture, i, who) - 3 * size, 2.7 * size, 0, 7);
        pen.fill();
      }
    });
    pen.globalCompositeOperation = 'source-over';
  }
  develop(pen, year);
  if (year === 1996 || year === 2006) {
    pen.font = `600 ${year === 1996 ? 21 : 17}px "Courier New", monospace`;
    pen.textAlign = 'right';
    pen.fillStyle = year === 1996 ? '#ff8a2a' : '#f7d020';
    pen.shadowColor = year === 1996 ? '#ff5a10' : '#000';
    pen.shadowBlur = 5;
    pen.fillText(year === 1996 ? '31 12 ’96' : '31/12/2006 23:55', WIDE - 14, HIGH - 14);
  }
  return canvas;
}
