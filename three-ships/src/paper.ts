import { height, SIZE, type Point } from './chart';

export type Pen = CanvasRenderingContext2D;
export const INK = '#2b2f55';
export const SEPIA = '#7a5a34';
export const PAPER = '#f6ecd2';

type Colour = readonly [number, number, number];
/** The sea by depth: blue by the shore, and paper where it’s deep. */
const DEPTHS: readonly (readonly [deeper: number, colour: Colour])[] = [[0, [139, 192, 199]], [5, [172, 211, 210]], [11, [203, 225, 214]], [19, [226, 232, 212]], [30, [239, 234, 210]]];
const LANDS: readonly (readonly [higher: number, colour: Colour])[] = [[0, [240, 216, 154]], [16, [233, 203, 134]], [34, [223, 187, 116]], [56, [211, 170, 101]], [80, [198, 152, 88]]];

/** What a place was called, and what it’s called now. */
const PLACES: readonly { readonly at: Point; readonly dry?: string; readonly wet?: string; readonly tilt?: number; readonly size?: number }[] = [
  { at: [655, 88], dry: 'BETHLEHEM', size: 27 },
  { at: [655, 110], dry: 'twinned with Rhyl', size: 13 },
  { at: [722, 250], dry: 'Shepherds’ Fields', size: 15, tilt: 0.1 },
  { at: [560, 288], dry: 'Stable (occupied)', wet: 'Stable Rock', size: 13 },
  { at: [328, 200], dry: 'Inn', size: 19 },
  { at: [180, 408], dry: 'Flocks', wet: 'Flocks (moved)', size: 17 },
  { at: [395, 424], dry: 'Post Office', size: 13 },
  { at: [625, 556], dry: 'Isle Be Home for Christmas', size: 14 },
  { at: [310, 640], dry: 'Mount Pleasantries', size: 14 },
  { at: [500, 706], dry: 'Allotments', wet: 'Allotments (sunk)', size: 13 },
  { at: [85, 668], dry: 'Donkeys', wet: 'Donkey Deep', size: 14 },
  { at: [82, 60], dry: 'Point of No Room', wet: 'Point Taken', size: 14 },
  { at: [160, 560], dry: 'Bus Station', wet: 'Bus Sound', size: 14 },
  { at: [400, 548], dry: 'Lower Road', wet: 'Firth of Forthcoming', tilt: -0.12, size: 17 },
  { at: [530, 440], dry: 'Car Park', wet: 'Sound of Sleigh Bells', tilt: 0.1, size: 17 },
  { at: [240, 310], dry: 'Bowls Club', wet: 'Bay of Pigs in Blankets', tilt: -0.05, size: 15 },
  { at: [440, 330], dry: 'High Street', wet: 'High Seas Street', tilt: 0.16, size: 15 },
  { at: [736, 460], dry: 'Recreation Ground', wet: 'Mulled Water', size: 15 },
  { at: [672, 690], dry: 'Quarry', wet: 'The Deep and Crisp and Even', tilt: -0.14, size: 15 },
  { at: [70, 260], dry: 'Bypass', wet: 'Bight of Turkey', tilt: -1.3, size: 16 },
  { at: [400, 90], dry: 'Sheep', wet: 'Strait and Narrow', tilt: -0.5, size: 13 },
];

const blend = (table: readonly (readonly [number, Colour])[], at: number): Colour => {
  let colour = table[0]![1];
  for (const [from, next] of table) if (at >= from) colour = next;
  return colour;
};

/** The chart, with the sea up to here. It’s drawn once for each hour and kept. */
export function drawPaper(across: number, sea: number, small = false): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = across;
  const pen = canvas.getContext('2d')!;
  const sheet = pen.createImageData(across, across);
  const unit = SIZE / across;
  const { data } = sheet;
  let grain = 11;
  let above = new Float32Array(across + 1);
  let row = new Float32Array(across + 1);
  for (let x = 0; x <= across; x++) above[x] = height(x * unit, 0) - sea;
  for (let y = 0, i = 0; y < across; y++) {
    for (let x = 0; x <= across; x++) row[x] = height(x * unit, (y + 1) * unit) - sea;
    for (let x = 0; x < across; x++, i += 4) {
      const high = above[x]!;
      const steep = Math.hypot(above[x + 1]! - high, row[x]! - high) / unit + 0.0001;
      let [r, g, b] = high > 0 ? blend(LANDS, high) : blend(DEPTHS, -high);
      grain = (grain * 16807) % 2147483647;
      const speck = (grain / 2147483647 - 0.5) * 7;
      // A line along every depth, and a thick one for the shore.
      const line = (at: number, wide: number, dark: number): void => {
        const near = Math.max(0, Math.min(1, wide - Math.abs(high - at) / steep + 0.5)) * dark;
        [r, g, b] = [r + (43 - r) * near, g + (47 - g) * near, b + (85 - b) * near];
      };
      if (high > 0) for (const at of [16, 34, 56, 80]) line(at, 0.35, 0.28);
      else for (const at of [-5, -11, -19, -30]) line(at, 0.3, 0.3);
      if (steep > 0.02) {
        line(0, 1.5, 1);
        line(-1.6, 0.35, 0.5);
        line(-3.1, 0.3, 0.3);
      }
      data[i] = r + speck;
      data[i + 1] = g + speck;
      data[i + 2] = b + speck;
      data[i + 3] = 255;
    }
    [above, row] = [row, above];
  }
  pen.putImageData(sheet, 0, 0);
  pen.scale(across / SIZE, across / SIZE);
  rhumbs(pen, sea);
  if (!small) soundings(pen, sea);
  hills(pen, sea);
  town(pen, 700, 160);
  names(pen, sea, small);
  border(pen);
  return canvas;
}

/** Lines out from the compass, the way they used to. */
function rhumbs(pen: Pen, sea: number): void {
  const [cx, cy] = [474, 610];
  pen.save();
  pen.strokeStyle = INK;
  pen.lineWidth = 0.7;
  pen.globalAlpha = 0.13;
  for (let i = 0; i < 32; i++) {
    pen.beginPath();
    pen.moveTo(cx, cy);
    pen.lineTo(cx + Math.cos((i * Math.PI) / 16) * 1200, cy + Math.sin((i * Math.PI) / 16) * 1200);
    pen.stroke();
  }
  pen.restore();
  if (height(cx, cy) > sea) return;
  pen.save();
  pen.translate(cx, cy);
  pen.globalAlpha = 0.8;
  for (let i = 0; i < 16; i++) {
    const long = i % 4 === 0 ? 34 : i % 2 === 0 ? 24 : 15;
    pen.save();
    pen.rotate((i * Math.PI) / 8);
    for (const side of [-1, 1]) {
      pen.beginPath();
      pen.moveTo(0, -long);
      pen.lineTo(side * long * 0.15, -long * 0.22);
      pen.lineTo(0, 0);
      pen.closePath();
      pen.fillStyle = side > 0 ? (i % 4 === 0 ? '#b8442f' : INK) : PAPER;
      pen.fill();
      pen.strokeStyle = INK;
      pen.lineWidth = 0.7;
      pen.stroke();
    }
    pen.restore();
  }
  pen.restore();
}

function soundings(pen: Pen, sea: number): void {
  pen.save();
  pen.fillStyle = INK;
  pen.globalAlpha = 0.42;
  pen.font = 'italic 11px Caudex, serif';
  pen.textAlign = 'center';
  for (let i = 0; i < 190; i++) {
    const [x, y] = [34 + ((i * 181.7) % 732), 34 + ((i * 127.3 + i * i * 0.7) % 732)];
    const deep = sea - height(x, y);
    if (deep < 4 || PLACES.some(({ at }) => Math.abs(at[0] - x) < 90 && Math.abs(at[1] - y) < 16) || Math.hypot(x - 474, y - 610) < 42) continue;
    pen.fillText(String(Math.round(deep / 2.4)), x, y);
  }
  pen.restore();
}

/** Little strokes down the slopes. */
function hills(pen: Pen, sea: number): void {
  pen.save();
  pen.strokeStyle = SEPIA;
  pen.lineWidth = 0.9;
  pen.globalAlpha = 0.5;
  pen.beginPath();
  for (let y = 14; y < SIZE; y += 13) for (let x = 14 + ((y / 13) % 2) * 6; x < SIZE; x += 13) {
    const high = height(x, y);
    if (high - sea < 7) continue;
    const [dx, dy] = [height(x + 4, y) - height(x - 4, y), height(x, y + 4) - height(x, y - 4)];
    const steep = Math.hypot(dx, dy);
    if (steep < 1.6) continue;
    const long = Math.min(10, steep * 1.6);
    pen.moveTo(x, y);
    pen.lineTo(x - (dx / steep) * long, y - (dy / steep) * long);
  }
  pen.stroke();
  pen.restore();
}

function town(pen: Pen, x: number, y: number): void {
  pen.save();
  pen.translate(x, y);
  pen.lineWidth = 1.3;
  pen.strokeStyle = INK;
  for (const [hx, hy, wide, tall, roof] of [[-62, 2, 18, 13, 1], [-40, -4, 15, 19, 0], [-20, 4, 22, 14, 1], [6, -4, 14, 26, 0], [24, 3, 20, 14, 1], [46, -2, 16, 18, 0], [-50, 20, 20, 13, 0], [-26, 22, 16, 15, 1], [-4, 20, 20, 13, 0], [20, 22, 18, 14, 1], [42, 18, 18, 14, 0]] as const) {
    pen.fillStyle = '#fbf3dc';
    pen.fillRect(hx, hy - tall, wide, tall);
    pen.strokeRect(hx, hy - tall, wide, tall);
    pen.beginPath();
    if (roof) {
      pen.moveTo(hx - 2, hy - tall);
      pen.lineTo(hx + wide / 2, hy - tall - 9);
      pen.lineTo(hx + wide + 2, hy - tall);
    } else pen.arc(hx + wide / 2, hy - tall, wide / 2.6, Math.PI, 0);
    pen.closePath();
    pen.fillStyle = roof ? '#c4654a' : '#e9c46a';
    pen.fill();
    pen.stroke();
    pen.fillStyle = INK;
    pen.fillRect(hx + wide / 2 - 2, hy - 7, 4, 7);
  }
  pen.restore();
}

function names(pen: Pen, sea: number, small: boolean): void {
  pen.save();
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.lineJoin = 'round';
  for (const { at, dry, wet, tilt = 0, size: usual = 15 } of PLACES) {
    const size = usual * (small ? 1.35 : 1);
    const land = height(...at) > sea;
    const text = land ? dry : wet;
    // On a phone there’s only room for the big ones.
    if (!text || (small && usual < 14)) continue;
    pen.save();
    pen.font = land ? `700 ${size}px Caudex, serif` : `italic ${size}px Caudex, serif`;
    // Keep it all on the chart.
    const half = (pen.measureText(text).width / 2) * Math.cos(tilt) + 16;
    pen.translate(Math.min(SIZE - half, Math.max(half, at[0])), at[1]);
    pen.rotate(tilt);
    pen.strokeStyle = land ? 'rgb(240 216 154 / 0.85)' : 'rgb(232 234 214 / 0.75)';
    pen.lineWidth = 4;
    pen.strokeText(text, 0, 0);
    pen.fillStyle = land ? '#4b3418' : '#2f5f7a';
    pen.fillText(text, 0, 0);
    pen.restore();
  }
  pen.restore();
}

function border(pen: Pen): void {
  pen.strokeStyle = INK;
  pen.lineWidth = 2;
  pen.strokeRect(1, 1, SIZE - 2, SIZE - 2);
  pen.lineWidth = 0.8;
  pen.strokeRect(9, 9, SIZE - 18, SIZE - 18);
  pen.fillStyle = INK;
  for (let at = 0; at < SIZE; at += 50) {
    pen.fillRect(at, 2, 25, 6);
    pen.fillRect(at + 25, SIZE - 8, 25, 6);
    pen.fillRect(2, at, 6, 25);
    pen.fillRect(SIZE - 8, at + 25, 6, 25);
  }
}
