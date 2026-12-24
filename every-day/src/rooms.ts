import { dark, squeaking, type Day, type Room, type Thing } from './day';
import { thing, type Pen } from './dolls';

export interface Box {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}
/** The doll’s house is this big, before it’s made to fit. */
export const WIDE = 960;
export const HIGH = 910;
const COLUMN = [30, 332, 634] as const;
const cell = (column: 0 | 1 | 2, y: number, h: number): Box => ({ x: COLUMN[column], y, w: 296, h });
export const BOXES: Readonly<Record<Room, Box>> = {
  attic: { x: 30, y: 34, w: 898, h: 172 },
  ours: cell(0, 214, 212),
  landing: cell(1, 214, 212),
  bathroom: cell(2, 214, 212),
  living: cell(0, 434, 220),
  hall: cell(1, 434, 220),
  kitchen: cell(2, 434, 220),
  pym: cell(0, 692, 206),
  path: cell(1, 692, 206),
  garden: cell(2, 692, 206),
};
/** How far the floor is from the bottom of the room. */
export const FLOOR = 14;

const rect = (pen: Pen, colour: string, x: number, y: number, w: number, h: number, r = 0): void => {
  pen.fillStyle = colour;
  pen.beginPath();
  pen.roundRect(x, y, w, h, r);
  pen.fill();
};
const disc = (pen: Pen, colour: string, x: number, y: number, r: number): void => {
  pen.fillStyle = colour;
  pen.beginPath();
  pen.arc(x, y, r, 0, Math.PI * 2);
  pen.fill();
};
const line = (pen: Pen, colour: string, width: number, ...points: readonly (readonly [number, number])[]): void => {
  pen.strokeStyle = colour;
  pen.lineWidth = width;
  pen.beginPath();
  for (const [x, y] of points) pen.lineTo(x, y);
  pen.stroke();
};

/** Living room wallpaper: circles in circles, in every brown there was. */
export function circles(pen: Pen, w: number, h: number, step: number): void {
  rect(pen, '#e5963a', 0, 0, w, h);
  for (let row = 0; row * step < h + step; row++)
    for (let column = 0; column * step < w + step; column++) {
      const x = column * step + (row % 2 ? step / 2 : 0);
      const y = row * step;
      for (const [r, colour] of [[0.46, '#8a3b16'], [0.36, '#f3c35a'], [0.25, '#c9551c'], [0.12, '#f9e3b0']] as const) disc(pen, colour, x, y, r * step);
    }
}
function flowers(pen: Pen, w: number, h: number): void {
  rect(pen, '#c95f8d', 0, 0, w, h);
  for (let row = 0; row < 5; row++)
    for (let column = 0; column < 5; column++) {
      const x = column * 42 + (row % 2 ? 21 : 0);
      const y = row * 46 + 12;
      for (let i = 0; i < 6; i++) disc(pen, row % 2 ? '#f6b13c' : '#f8d5dc', x + Math.cos(i * 1.047) * 9, y + Math.sin(i * 1.047) * 9, 6.4);
      disc(pen, '#8e2f6c', x, y, 5.5);
    }
}
function rockets(pen: Pen, x: number, w: number, h: number): void {
  rect(pen, '#24548c', x, 0, w, h);
  for (let row = 0; row < 5; row++)
    for (let column = 0; column < 4; column++) {
      const at = x + 18 + column * 40 + (row % 2 ? 18 : 0);
      if (at > x + w - 8) continue;
      const y = 14 + row * 44;
      if ((row + column) % 2) {
        pen.fillStyle = '#f3efe0';
        pen.beginPath();
        pen.ellipse(at, y, 5.5, 12, 0.5, 0, Math.PI * 2);
        pen.fill();
        disc(pen, '#e23d28', at - 6, y + 11, 4);
      } else {
        disc(pen, '#f2b62f', at, y, 7);
        pen.strokeStyle = '#f3efe0';
        pen.lineWidth = 2;
        pen.beginPath();
        pen.ellipse(at, y, 13, 4, -0.4, 0, Math.PI * 2);
        pen.stroke();
      }
    }
}
const boards = (pen: Pen, w: number, h: number, colour: string): void => {
  rect(pen, colour, 0, h - FLOOR, w, FLOOR);
  rect(pen, '#00000030', 0, h - FLOOR, w, 3);
};
function bed(pen: Pen, x: number, floor: number, cover: string, spot: string): void {
  rect(pen, '#7a4a26', x, floor - 62, 8, 62, 3);
  rect(pen, '#7a4a26', x + 104, floor - 42, 8, 42, 3);
  rect(pen, '#fbf3df', x + 6, floor - 40, 100, 20, 6);
  rect(pen, cover, x + 34, floor - 42, 74, 30, 7);
  for (let i = 0; i < 4; i++) disc(pen, spot, x + 46 + i * 17, floor - 28 + (i % 2) * 6, 4.5);
  rect(pen, '#ffffff', x + 9, floor - 50, 28, 14, 6);
}
function box(pen: Pen, x: number, floor: number, w: number, h: number, words: readonly string[]): void {
  rect(pen, '#bd8a52', x, floor - h, w, h, 2);
  rect(pen, '#a47340', x, floor - h, w, 9, 2);
  rect(pen, '#d9b684', x + w / 2 - 6, floor - h, 12, h);
  pen.fillStyle = '#3a1c10';
  pen.font = '400 14px Schoolbell, cursive';
  pen.textAlign = 'center';
  words.forEach((word, i) => {
    rect(pen, '#fdf2d6', x + 6, floor - h + 16 + i * 17, w - 12, 17);
    pen.fillStyle = '#3a1c10';
    pen.fillText(word, x + w / 2, floor - h + 29 + i * 17);
  });
}

/** Everything in a room that never changes. */
export function backdrop(pen: Pen, room: Room, w: number, h: number): void {
  const floor = h - FLOOR;
  switch (room) {
    case 'attic':
      rect(pen, '#7b4f2c', 0, 0, w, h);
      for (let y = 0; y < h; y += 24) rect(pen, '#6b4224', 0, y, w, 4);
      for (let x = 100; x < w; x += 140) rect(pen, '#5a351b', x, 0, 14, h);
      rect(pen, '#8d5d35', 0, floor, w, FLOOR);
      // The water tank, which sings.
      rect(pen, '#8a959c', 150, floor - 66, 96, 66, 5);
      rect(pen, '#6f7b83', 144, floor - 72, 108, 11, 3);
      line(pen, '#c0772f', 6, [246, floor - 20], [288, floor - 20], [288, floor]);
      box(pen, 560, floor, 92, 62, ['THE PALAIS', '1955']);
      box(pen, 664, floor, 80, 50, ['XMAS', '(BROKEN)']);
      box(pen, 664 + 86, floor, 62, 42, ['NOT MICE']);
      rect(pen, '#c23a24', 316, floor - 34, 66, 34, 5);
      rect(pen, '#8d2818', 316, floor - 22, 66, 4);
      break;
    case 'ours':
      pen.save();
      pen.beginPath();
      pen.rect(0, 0, w / 2, h);
      pen.clip();
      flowers(pen, w / 2, h);
      pen.restore();
      pen.save();
      pen.beginPath();
      pen.rect(w / 2, 0, w / 2, h);
      pen.clip();
      rockets(pen, w / 2, w / 2, h);
      pen.restore();
      boards(pen, w, h, '#a4632f');
      // The line nobody may cross.
      line(pen, '#fff6e0', 4, [w / 2, 0], [w / 2, h]);
      bed(pen, 12, floor, '#5a2a78', '#f6b13c');
      bed(pen, 172, floor, '#e23d28', '#ffd23c');
      rect(pen, '#fff6e0', 22, 60, 44, 56, 2);
      disc(pen, '#d99a6a', 44, 84, 13);
      disc(pen, '#3a1c14', 44, 76, 13);
      break;
    case 'landing':
      rect(pen, '#c9a24a', 0, 0, w, h);
      for (let x = 0; x < w; x += 26) {
        rect(pen, '#8a5a20', x, 0, 9, h);
        rect(pen, '#e6cb7e', x + 12, 0, 4, h);
      }
      boards(pen, w, h, '#7c3b1b');
      for (const [x, colour] of [[14, '#f1e6cc'], [w - 78, '#f1e6cc']] as const) {
        rect(pen, '#6b3d1c', x - 5, floor - 141, 74, 141, 2);
        rect(pen, colour, x, floor - 136, 64, 136);
        rect(pen, '#d9c9a4', x + 10, floor - 124, 44, 46, 3);
        rect(pen, '#d9c9a4', x + 10, floor - 66, 44, 52, 3);
        disc(pen, '#c08a2e', x < 90 ? x + 56 : x + 8, floor - 70, 4.5);
      }
      // Top of the stairs.
      for (let i = 0; i < 6; i++) rect(pen, '#8a4a21', 112 + i * 15, floor - 46, 6, 46);
      rect(pen, '#6b3417', 104, floor - 54, 98, 11, 5);
      break;
    case 'bathroom':
      rect(pen, '#f0bfae', 0, 0, w, h);
      for (let y = 0; y < h; y += 25) for (let x = 0; x < w; x += 25) if ((x + y) % 2) rect(pen, '#e39c8a', x + 1, y + 1, 23, 23, 2);
      boards(pen, w, h, '#5c6b2a');
      // Avocado, all of it.
      rect(pen, '#8fa04a', 150, floor - 52, 132, 40, 14);
      rect(pen, '#a7b85e', 144, floor - 57, 144, 12, 6);
      rect(pen, '#74843a', 166, floor - 14, 12, 14);
      rect(pen, '#74843a', 254, floor - 14, 12, 14);
      rect(pen, '#8fa04a', 88, floor - 30, 34, 30, 8);
      rect(pen, '#8fa04a', 104, floor - 76, 26, 48, 4);
      rect(pen, '#a7b85e', 78, floor - 37, 44, 9, 5);
      rect(pen, '#74843a', 34, floor - 58, 12, 58);
      rect(pen, '#a7b85e', 14, floor - 74, 54, 19, 8);
      rect(pen, '#6b3d1c', 18, 30, 46, 56, 23);
      rect(pen, '#cfe3e4', 22, 34, 38, 48, 19);
      break;
    case 'living':
      circles(pen, w, h, 44);
      boards(pen, w, h, '#6d7a2b');
      // The fire, with the nativity on top.
      rect(pen, '#7a4a26', 196, floor - 74, 92, 74, 3);
      rect(pen, '#9a6234', 190, floor - 80, 104, 9, 2);
      rect(pen, '#2a1512', 214, floor - 46, 56, 40, 3);
      for (let i = 0; i < 4; i++) rect(pen, '#ff7a2a', 219 + i * 13, floor - 38, 9, 26, 3);
      rect(pen, '#5d3315', 222, floor - 106, 44, 26, 2);
      rect(pen, '#f3c35a', 226, floor - 102, 36, 22);
      disc(pen, '#ffe28a', 244, floor - 111, 4.5);
      rect(pen, '#2f6fb3', 230, floor - 94, 7, 14, 3);
      rect(pen, '#c23a24', 252, floor - 94, 7, 14, 3);
      rect(pen, '#7a4a26', 239, floor - 87, 12, 7, 2);
      // The good chair.
      rect(pen, '#c9551c', 92, floor - 62, 88, 44, 14);
      rect(pen, '#a93f12', 84, floor - 42, 18, 40, 8);
      rect(pen, '#a93f12', 170, floor - 42, 18, 40, 8);
      rect(pen, '#dd6d2c', 98, floor - 32, 76, 20, 6);
      break;
    case 'hall':
      rect(pen, '#7f8f38', 0, 0, w, h);
      for (let y = 8; y < h; y += 34) for (let x = (y / 34) % 2 > 1 ? 0 : 17; x < w; x += 34) {
        pen.fillStyle = '#a9b65a';
        pen.beginPath();
        pen.ellipse(x, y, 9, 14, 0, 0, Math.PI * 2);
        pen.fill();
        disc(pen, '#5e6c22', x, y + 3, 4);
      }
      boards(pen, w, h, '#8f3d1b');
      // Up the stairs.
      for (let i = 0; i < 7; i++) rect(pen, i % 2 ? '#9a5528' : '#84431c', w - 28 - i * 17, floor - 14 - (6 - i) * 20, 28 + i * 17, 20);
      // The front door, all frosted glass.
      rect(pen, '#6b2d14', 16, floor - 150, 82, 150, 2);
      rect(pen, '#d4541c', 21, floor - 145, 72, 145);
      for (let i = 0; i < 3; i++) rect(pen, '#f7dba0', 31 + i * 18, floor - 132, 14, 74, 3);
      rect(pen, '#e8c14f', 38, floor - 46, 38, 8, 2);
      disc(pen, '#e8c14f', 85, floor - 68, 4.5);
      // The meter, and the telephone.
      rect(pen, '#4d3a2c', 112, 26, 42, 52, 3);
      disc(pen, '#fdf2d6', 133, 45, 14);
      rect(pen, '#c9a24a', 122, 65, 22, 6, 2);
      rect(pen, '#5a3216', 106, floor - 48, 54, 7, 2);
      rect(pen, '#5a3216', 111, floor - 41, 6, 41);
      rect(pen, '#5a3216', 149, floor - 41, 6, 41);
      rect(pen, '#c23a24', 118, floor - 63, 30, 16, 5);
      rect(pen, '#a32c19', 113, floor - 69, 40, 9, 5);
      break;
    case 'kitchen':
      rect(pen, '#f0c13a', 0, 0, w, h);
      for (let y = 0; y < 92; y += 23) for (let x = 0; x < w; x += 23) {
        rect(pen, '#f7e6b4', x + 1, y + 1, 21, 21, 2);
        if ((x / 23 + y / 23) % 3 === 0) {
          disc(pen, '#e8772a', x + 11.5, y + 11.5, 7);
          disc(pen, '#f7e6b4', x + 11.5, y + 11.5, 3);
        }
      }
      boards(pen, w, h, '#a9441f');
      // The oven and the drawer.
      rect(pen, '#fdf6e6', 12, floor - 82, 74, 82, 4);
      rect(pen, '#4a2a1c', 20, floor - 58, 58, 42, 4);
      rect(pen, '#ffab4a', 26, floor - 52, 46, 30, 3);
      for (let i = 0; i < 4; i++) disc(pen, '#c23a24', 24 + i * 17, floor - 70, 4.5);
      rect(pen, '#8a4a21', 92, floor - 78, 60, 78, 2);
      rect(pen, '#fff6e0', 88, floor - 84, 68, 8, 2);
      for (let i = 0; i < 3; i++) {
        rect(pen, '#b0682f', 97, floor - 71 + i * 24, 50, 19, 2);
        disc(pen, '#fff6e0', 122, floor - 62 + i * 24, 3.5);
      }
      // The back door.
      rect(pen, '#3f7a6e', w - 56, floor - 140, 48, 140, 2);
      rect(pen, '#cfe3e4', w - 49, floor - 130, 34, 52, 2);
      disc(pen, '#e8c14f', w - 48, floor - 64, 4);
      break;
    case 'pym':
      snowy(pen, w, h);
      rect(pen, '#8f4030', 44, 8, 150, floor - 8);
      for (let y = 12; y < floor; y += 12) for (let x = 46 + ((y / 12) % 2) * 10; x < 186; x += 22) rect(pen, '#a4523e', x, y, 18, 8, 1);
      rect(pen, '#f6f3f0', 36, 0, 166, 13, 5);
      rect(pen, '#27407a', 60, floor - 112, 46, 112, 2);
      disc(pen, '#e8c14f', 98, floor - 56, 3.5);
      rect(pen, '#e8c14f', 74, floor - 84, 18, 6, 2);
      rect(pen, '#f6f3f0', 118, floor - 108, 66, 62, 2);
      rect(pen, '#e9e4e6', 52, floor - 6, 64, 10, 3);
      break;
    case 'path':
      snowy(pen, w, h);
      // The front step, and the bell that doesn’t.
      rect(pen, '#a8472f', 96, 0, 106, 96);
      rect(pen, '#d4541c', 116, 0, 60, 92);
      for (let i = 0; i < 3; i++) rect(pen, '#f7dba0', 123 + i * 17, 8, 12, 46, 3);
      rect(pen, '#fdf6e6', 182, 36, 13, 21, 3);
      disc(pen, '#2a1512', 188.5, 46, 4);
      rect(pen, '#cfc4be', 100, 92, 96, 9, 3);
      pen.fillStyle = '#d9d0cb';
      pen.beginPath();
      pen.moveTo(112, 101);
      pen.lineTo(184, 101);
      pen.lineTo(212, h);
      pen.lineTo(84, h);
      pen.fill();
      for (const x of [6, 28, 50, 226, 248, 270]) {
        rect(pen, '#fbf6ec', x, floor - 54, 13, 54, 4);
        rect(pen, '#fbf6ec', x < 100 ? 2 : 222, floor - 38, 66, 7);
      }
      break;
    case 'garden':
      snowy(pen, w, h);
      for (let x = 0; x < w; x += 20) rect(pen, '#8d5d35', x, 42, 16, 78, 3);
      rect(pen, '#6b4224', 0, 60, w, 7);
      rect(pen, '#f6f3f0', 0, 112, w, 12, 6);
      // The shed.
      rect(pen, '#5c7a6a', 196, 40, 86, 128);
      pen.fillStyle = '#f6f3f0';
      pen.beginPath();
      pen.moveTo(186, 46);
      pen.lineTo(239, 12);
      pen.lineTo(292, 46);
      pen.fill();
      rect(pen, '#3d5347', 224, 84, 38, 84);
      rect(pen, '#f3c35a', 206, 58, 24, 18);
  }
}
function snowy(pen: Pen, w: number, h: number): void {
  rect(pen, '#e4ebf4', 0, h * 0.5, w, h * 0.5);
}

/** What’s outside the windows, from first light until dark. */
export function sky(t: number): [string, string] {
  if (t < 4) return ['#3d4677', '#e39a86'];
  if (t < 10) return ['#8fb3d9', '#f4d3b8'];
  if (t < 42) return ['#a9cbe6', '#e6eef4'];
  if (t < 48) return ['#6f7fb4', '#f0a56b'];
  if (t < 52) return ['#333a70', '#c9695a'];
  return ['#12163c', '#2a2f63'];
}
export function pane(pen: Pen, t: number, x: number, y: number, w: number, h: number): void {
  const [top, bottom] = sky(t);
  const fill = pen.createLinearGradient(0, y, 0, y + h);
  fill.addColorStop(0, top);
  fill.addColorStop(1, bottom);
  pen.fillStyle = fill;
  pen.fillRect(x, y, w, h);
}
function window_(pen: Pen, t: number, x: number, y: number, w: number, h: number, curtain: string): void {
  rect(pen, '#fff6e0', x - 5, y - 5, w + 10, h + 10, 2);
  pane(pen, t, x, y, w, h);
  rect(pen, '#fff6e0', x + w / 2 - 2, y, 4, h);
  rect(pen, '#fff6e0', x, y + h / 2 - 2, w, 4);
  rect(pen, curtain, x - 13, y - 9, 17, h + 24, 4);
  rect(pen, curtain, x + w - 4, y - 9, 17, h + 24, 4);
}

/** The Christmas tree, from the floor up. */
export function tree(pen: Pen, x: number, floor: number, size: number, lean: number, lit: boolean, time: number): void {
  pen.save();
  pen.translate(x, floor);
  pen.rotate(lean);
  const s = size / 100;
  pen.scale(s, s);
  rect(pen, '#c23a24', -13, -14, 26, 14, 2);
  rect(pen, '#6b3d1c', -4, -24, 8, 12);
  for (const [y, w, h, colour] of [[-18, 62, 34, '#1d6b45'], [-40, 50, 32, '#23794f'], [-60, 36, 28, '#2a8a5b']] as const) {
    pen.fillStyle = colour;
    pen.beginPath();
    pen.moveTo(-w / 2, y);
    pen.quadraticCurveTo(0, y + 7, w / 2, y);
    pen.lineTo(0, y - h);
    pen.fill();
  }
  pen.strokeStyle = '#e9dfc0';
  pen.lineWidth = 2.4;
  for (const [y, w] of [[-26, 46], [-46, 34], [-65, 21]] as const) {
    pen.beginPath();
    pen.moveTo(-w / 2, y);
    pen.quadraticCurveTo(0, y + 10, w / 2, y - 3);
    pen.stroke();
  }
  const colours = ['#ffcf3a', '#ff5a3c', '#5fc8e8', '#ff8fc0'];
  [[-19, -23], [2, -21], [20, -25], [-12, -43], [10, -41], [-5, -60], [7, -66], [-22, -31], [0, -34]].forEach(([bx, by], i) => {
    const on = lit && Math.sin(time * 2.1 + i * 1.9) > -0.5;
    if (on) disc(pen, `${colours[i % 4]!}55`, bx!, by!, 6.5);
    disc(pen, on ? colours[i % 4]! : '#5d4a4a', bx!, by!, 3.1);
  });
  // The fairy you wished on.
  disc(pen, '#fff1d6', 0, -93, 4);
  pen.fillStyle = '#fff6e0';
  pen.beginPath();
  pen.moveTo(0, -92);
  pen.lineTo(-7, -80);
  pen.lineTo(7, -80);
  pen.fill();
  pen.restore();
}
export const leaning = (day: Day): number => (day.tied ? 0 : 0.03 + Math.min(day.t, 50) * 0.0026);

/** Where things sit when they’re lying about. */
const RESTS: Readonly<Record<Room, readonly (readonly [number, number])[]>> = {
  attic: [[470, 158], [420, 158], [520, 158]],
  ours: [[150, 198], [178, 198], [122, 198], [205, 198]],
  landing: [[116, 198], [150, 198], [184, 198], [90, 198]],
  bathroom: [[42, 122], [134, 198], [170, 198], [205, 198]],
  living: [[208, 206], [94, 206], [150, 206], [240, 206], [276, 206]],
  hall: [[180, 206], [100, 206], [140, 206], [210, 206]],
  kitchen: [[172, 206], [198, 206], [224, 206], [96, 206]],
  pym: [[214, 192], [240, 192], [266, 192], [30, 192]],
  path: [[86, 192], [210, 192], [150, 192], [240, 192]],
  garden: [[60, 192], [90, 192], [120, 192], [150, 192]],
};
/** Whether it’s still where it lives, shut in a drawer or a box. */
const hidden = (day: Day, what: Thing): boolean => !day.dropped.includes(what) && (what === 'string' || what === 'battery' || what === 'record');

/** Everything in a room that does change. `here` is whether you’re in it to see. */
export function dressing(pen: Pen, room: Room, day: Day, h: number, time: number, here: boolean): void {
  const floor = h - FLOOR;
  const { t } = day;
  const lit = !dark(day);
  switch (room) {
    case 'attic':
      window_(pen, t, 440, 24, 54, 44, '#00000000');
      break;
    case 'ours':
      window_(pen, t, 124, 34, 48, 58, '#f2b62f');
      break;
    case 'landing':
      rect(pen, '#6b3d1c', 118, 0, 66, 8);
      if (day.ladder) {
        rect(pen, '#2a1712', 122, 0, 58, 8);
        line(pen, '#b98a50', 6, [134, 0], [124, floor]);
        line(pen, '#b98a50', 6, [168, 0], [180, floor]);
        for (let y = 24; y < floor; y += 26) line(pen, '#b98a50', 5, [133 - (y / floor) * 9, y], [169 + (y / floor) * 11, y]);
      }
      break;
    case 'bathroom':
      window_(pen, t, 190, 34, 50, 46, '#d4541c');
      // The glass by the tap.
      rect(pen, '#ffffff88', 27, floor - 97, 26, 24, 3);
      if (day.things.pole === 'bathroom' && !day.dropped.includes('pole')) line(pen, '#8a4a21', 6, [138, floor], [142, 40]);
      break;
    case 'living':
      window_(pen, t, 112, 30, 66, 60, '#8a3b16');
      if (!lit) rect(pen, '#1a1210', 219, floor - 38, 48, 26, 3);
      if (day.fallen) {
        pen.save();
        tree(pen, 26, floor - 12, 150, 1.42, false, time);
        pen.restore();
      } else {
        tree(pen, 46, floor, 172, leaning(day), lit, time);
        if (day.tied) line(pen, '#fff1d6', 2.5, [48, floor - 104], [72, floor - 150], [108, 26]);
      }
      if (day.things.hedgehog === 'living' && !day.dropped.includes('hedgehog')) {
        rect(pen, '#7a3f9c', 66, floor - 22, 30, 22, 2);
        rect(pen, '#ffd23c', 78, floor - 22, 5, 22);
      }
      if (day.things.game === 'living' && !day.dropped.includes('game') && day.played !== 'game') thing(pen, 'game', 278, floor - 78, 32);
      if (day.played === 'game' && !day.fallen) thing(pen, 'game', 140, floor + 2, 60);
      if (here && day.posted) thing(pen, 'teeth', 245, floor - 80, 13);
      break;
    case 'hall':
      // The needle on the meter.
      line(pen, '#c23a24', 3, [133, 48], day.meter ? [142, 38] : t > 44 ? [124, 38] : [133 - (t / 44) * 8, 36]);
      if (here && day.t >= 17 && day.t < 20 && day.met === null && !day.kevIn) rect(pen, '#2f6fb355', 34, floor - 128, 46, 128, 18);
      break;
    case 'kitchen':
      window_(pen, t, 170, 26, 58, 50, '#e8542c');
      rect(pen, '#fff6e0', 158, floor - 46, 84, 7, 3);
      rect(pen, '#8a4a21', 166, floor - 39, 7, 39);
      rect(pen, '#8a4a21', 228, floor - 39, 7, 39);
      if (t >= 30 && t < 40) {
        rect(pen, '#e9e4e6', 172, floor - 51, 56, 6, 3);
        if (!day.eaten) {
          pen.fillStyle = '#a85a1e';
          pen.beginPath();
          pen.ellipse(200, floor - 63, 24, 15, 0, 0, Math.PI * 2);
          pen.fill();
          for (const x of [180, 222]) {
            disc(pen, '#8a4513', x, floor - 58, 8);
            disc(pen, '#fbf3df', x + (x < 200 ? -8 : 8), floor - 62, 4);
          }
          for (let i = 0; i < 3; i++) line(pen, '#ffffff66', 2.5, [190 + i * 10, floor - 82], [193 + i * 10 + Math.sin(time * 2 + i) * 3, floor - 92], [189 + i * 10, floor - 102]);
        }
      }
      break;
    case 'pym':
      // She’s got a light on.
      rect(pen, '#ffd98a', 122, floor - 104, 58, 54);
      rect(pen, '#f6f3f0', 149, floor - 104, 3, 54);
      break;
    case 'garden':
      if (day.snowman > 0) {
        disc(pen, '#ffffff', 90, floor - 24, 27);
        pen.strokeStyle = '#b9c6d8';
        pen.lineWidth = 2;
        pen.stroke();
      }
      if (day.snowman > 1) {
        disc(pen, '#ffffff', 90, floor - 62, 19);
        pen.strokeStyle = '#b9c6d8';
        pen.stroke();
        disc(pen, '#2a1512', 84, floor - 65, 2.4);
        disc(pen, '#2a1512', 96, floor - 65, 2.4);
        rect(pen, '#e8772a', 89, floor - 61, 13, 4, 2);
      }
      if (day.snowman > 2) {
        rect(pen, '#3a2417', 68, floor - 80, 44, 5, 2);
        rect(pen, '#3a2417', 77, floor - 100, 26, 22, 4);
      }
      if (here && squeaking(day)) thing(pen, 'hedgehog', 150, floor + 2, 26);
  }
  if (!here) return;
  // Whatever’s been left lying about.
  const spots = RESTS[room];
  let next = 0;
  for (const what of ['teeth', 'pole', 'string', 'battery', 'game', 'hedgehog', 'record', 'plate', 'fifty'] as const) {
    if (day.things[what] !== room || hidden(day, what) || (what === 'game' && day.played === 'game')) continue;
    const first = !day.dropped.includes(what);
    if (first && what === 'teeth' && !day.posted) thing(pen, 'teeth', 40, floor - 75, 20);
    else if (!first) {
      const [x, y] = spots[next++ % spots.length]!;
      thing(pen, what, x, y, 36);
    }
  }
}
