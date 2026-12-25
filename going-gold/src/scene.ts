import type { RivalId, Tell } from './lots';
import { COLS, ROWS, type Pen } from './mosaic';
import { drawThing } from './things';

const GOLD = '#e3ab2c';
const INK = '#33231c';
const box = (pen: Pen, fill: string, x: number, y: number, w: number, h: number): void => {
  pen.fillStyle = fill;
  pen.fillRect(x, y, w, h);
};
const oval = (pen: Pen, fill: string, x: number, y: number, rx: number, ry: number, from = 0, to = Math.PI * 2): void => {
  pen.fillStyle = fill;
  pen.beginPath();
  pen.ellipse(x, y, rx, ry, 0, from, to);
  pen.fill();
};
const shape = (pen: Pen, fill: string, path: string): void => {
  pen.fillStyle = fill;
  pen.fill(new Path2D(path));
};

interface Looks {
  readonly skin: string;
  readonly robe: string;
  readonly trim: string;
  readonly hair: string;
}
export const LOOKS: Readonly<Record<RivalId, Looks>> = {
  ormerod: { skin: '#eab791', robe: '#7a3b73', trim: '#f0d9a8', hair: '#c9c2b4' },
  colonel: { skin: '#e5ab84', robe: '#a3302a', trim: '#f2c44d', hair: '#ece4d2' },
  pym: { skin: '#a96f49', robe: '#2f7a76', trim: '#f5ead0', hair: '#2c211d' },
  abner: { skin: '#c98d5e', robe: '#8a5a30', trim: '#e8dcc0', hair: '#54331f' },
  dot: { skin: '#f0c39d', robe: '#3f79b0', trim: '#f2c44d', hair: '#c0622c' },
  grype: { skin: '#dcc3a4', robe: '#2b2b38', trim: '#b3352b', hair: '#2b2b38' },
};

/** Big dark eyes, looking straight at you, like everybody in a mosaic. */
function features(pen: Pen, x: number, y: number, shut: boolean, look = 0): void {
  for (const side of [-1, 1]) {
    if (shut) box(pen, INK, x + side * 3.5 - 1.5, y, 3, 1);
    else {
      box(pen, '#fbf5e6', x + side * 3.5 - 2, y - 1, 4, 3);
      box(pen, INK, x + side * 3.5 - 1 + look, y - 1, 2, 3);
    }
    box(pen, INK, x + side * 3.5 - 2, y - 3, 4, 1);
  }
  box(pen, 'rgb(90 45 25 / 0.55)', x - 0.5, y + 1, 1, 4);
}

export interface Pose {
  readonly bidding: boolean;
  readonly out: boolean;
  readonly away: boolean;
  readonly telling: boolean;
}
export function drawPerson(pen: Pen, id: RivalId, tell: Tell, x: number, floor: number, { bidding, out, away, telling }: Pose, time: number): void {
  if (away) {
    // Gone to move a camel. There’s just the chair.
    box(pen, '#7c4b28', x - 9, floor - 22, 3, 22);
    box(pen, '#7c4b28', x + 6, floor - 22, 3, 22);
    box(pen, '#a96a3a', x - 9, floor - 20, 18, 3);
    box(pen, '#a96a3a', x - 9, floor - 13, 18, 3);
    return;
  }
  const { skin, robe, trim, hair } = LOOKS[id];
  const small = id === 'dot' ? 5 : 0;
  const y = floor - 23 + small + (out ? 2 : 0) + (bidding ? -1 : 0);
  // Shoulders and a collar.
  shape(pen, robe, `M${x - 13} ${floor + 2}V${y + 17}q1-6 9-7h8q8 1 9 7V${floor + 2}z`);
  shape(pen, trim, `M${x - 5} ${y + 9}h10l-5 9z`);
  if (id === 'colonel') for (const side of [-1, 1]) box(pen, trim, x + side * 10 - 3, y + 11, 6, 2);
  if (id === 'ormerod') for (let i = -2; i < 3; i++) box(pen, '#fffaf0', x + i * 2.5 - 0.5, y + 12 - Math.abs(i), 1.5, 1.5);
  if (id === 'abner') box(pen, '#e8dcc0', x - 6, y + 17, 12, 9);
  if (id === 'grype') box(pen, trim, x - 1, y + 12, 2, 12);
  if (id === 'pym') oval(pen, hair, x, y - 1, 10, 10);
  oval(pen, telling && tell === 'red' ? '#d2432f' : skin, x, y, 8, 10);
  features(pen, x, y + 1, out, telling && tell === 'phone' ? -1 : Math.sin(time * 0.7 + x) > 0.6 ? 1 : 0);
  // Hair, hats and moustaches.
  if (id === 'ormerod') {
    oval(pen, hair, x, y - 6, 8.5, 5);
    box(pen, '#4d7a45', x - 11, y - 9, 22, 2.5);
    oval(pen, '#4d7a45', x, y - 10, 7, 5);
    oval(pen, '#b3352b', x + 6, y - 11, 3, 3);
    box(pen, '#b3352b', x - 2, y + 6, 4, 1.5);
  } else if (id === 'colonel') {
    box(pen, hair, x - 8, y - 3, 2.5, 7);
    box(pen, hair, x + 5.5, y - 3, 2.5, 7);
    shape(pen, hair, `M${x} ${y + 4}q-9-1-10 4 6 2 10-1 4 3 10 1-1-5-10-4z`);
  } else if (id === 'pym') {
    oval(pen, hair, x, y - 7, 8.5, 5);
    oval(pen, hair, x, y - 13, 4, 4);
    box(pen, '#b3352b', x - 2, y + 6, 4, 1.5);
  } else if (id === 'abner') {
    shape(pen, hair, `M${x - 8} ${y + 1}q1 5 5 4h6q4 1 5-4v6q-2 8-8 8t-8-8z`);
    box(pen, skin, x - 2, y + 5.5, 4, 1.5);
    oval(pen, '#e8dcc0', x, y - 9, 9, 4);
    box(pen, '#b3352b', x - 9, y - 8, 18, 2);
  } else if (id === 'dot') {
    for (const side of [-1, 1]) box(pen, hair, x + side * 9 - 2, y - 1, 4, 10);
    const down = telling ? 6 : 0;
    oval(pen, '#b3352b', x, y - 7 + down, 9.5, 6);
    box(pen, '#f5ead0', x - 9.5, y - 6 + down, 19, 3);
    oval(pen, '#f5ead0', x, y - 13 + down, 3, 3);
    box(pen, '#b3352b', x - 1.5, y + 6, 3, 1.5);
  } else {
    box(pen, hair, x - 11, y - 9, 22, 2.5);
    box(pen, hair, x - 7, y - 19, 14, 11);
    box(pen, trim, x - 7, y - 11, 14, 2);
    box(pen, INK, x - 4, y + 5, 8, 1.2);
  }
  if (id === 'grype') {
    // He never puts it down.
    const off = telling ? 6 : 0;
    box(pen, '#0f0f16', x + 8 + off, y - 5, 4, 14);
    box(pen, '#0f0f16', x + 6 + off, y - 5, 4, 4);
    box(pen, '#0f0f16', x + 6 + off, y + 6, 4, 4);
    if (telling) for (let i = 0; i < 3; i++) box(pen, i % 2 === Math.floor(time * 6) % 2 ? '#b3352b' : '#f5ead0', x + 9 + i * 2, y - 9 - i * 2, 2, 2);
  }
  if (telling && tell === 'fan') {
    const wave = Math.sin(time * 9) * 1.5;
    pen.fillStyle = '#f5ead0';
    pen.beginPath();
    pen.moveTo(x - 9 + wave, y + 16);
    pen.arc(x - 9 + wave, y + 16, 12, Math.PI * 1.15, Math.PI * 1.95);
    pen.fill();
    for (let i = 0; i < 4; i++) box(pen, '#b3352b', x - 17 + wave + i * 4.5, y + 7 + Math.abs(i - 1.5), 1.5, 5);
  }
  if (telling && tell === 'drink') {
    box(pen, '#9aa3a5', x - 4, y + 2, 8, 9);
    box(pen, '#cfd6d6', x - 4, y + 2, 8, 2);
    box(pen, '#9aa3a5', x + 4, y + 4, 3, 5);
  }
  if (telling && tell === 'hide') paddle(pen, x, y + 2, trim, 9);
  if (bidding) paddle(pen, x + 12, y - 9 + small, trim, 5.5);
}
function paddle(pen: Pen, x: number, y: number, trim: string, size: number): void {
  box(pen, '#7c4b28', x - 1, y, 2, size + 12);
  oval(pen, '#7c4b28', x, y, size, size);
  oval(pen, trim, x, y, size - 1.5, size - 1.5);
}

/** Gabriel, who does the talking. He’s left his wings on. */
export function auctioneer(pen: Pen, x: number, time: number, called: number, knock: number): void {
  const y = 27 + Math.sin(time * 1.7) * 0.6;
  for (const side of [-1, 1]) {
    shape(pen, '#f7f1e0', `M${x + side * 8} ${y + 9}Q${x + side * 27} ${y - 24} ${x + side * 27} ${y + 6}Q${x + side * 24} ${y + 24} ${x + side * 8} ${y + 24}z`);
    for (let i = 0; i < 3; i++) shape(pen, i % 2 ? '#8fb7c9' : '#c9b06a', `M${x + side * (12 + i * 4)} ${y + 3 - i * 2}h2v${17 - i * 3}h-2z`);
  }
  oval(pen, '#ffdf7a', x, y - 1, 14, 14);
  oval(pen, '#c98a1b', x, y - 1, 12.5, 12.5);
  oval(pen, '#f6cf55', x, y - 1, 11.5, 11.5);
  shape(pen, '#e9e2cf', `M${x - 13} 60V${y + 19}q1-8 9-9h8q8 1 9 9V60z`);
  shape(pen, '#2f6c9e', `M${x - 13} 60V${y + 19}q1-7 6-8l5 25zM${x + 13} 60V${y + 19}q-1-7-6-8l-5 25z`);
  box(pen, '#b3352b', x - 1.5, y + 12, 3, 12);
  oval(pen, '#7a4a2a', x, y - 3, 9.5, 9.5);
  oval(pen, '#e2a67c', x, y + 1, 7.5, 9);
  box(pen, '#7a4a2a', x - 7, y - 8, 14, 4);
  features(pen, x, y + 1, false, called ? 0 : Math.sin(time * 0.9) > 0 ? 1 : -1);
  oval(pen, '#7c2f26', x, y + 7, 2, called || Math.sin(time * 8) > 0.2 ? 1.6 : 0.7);
  // The hammer.
  const lift = knock > 0 ? 0 : called ? 5 + called * 3 : 2;
  box(pen, '#7c4b28', x + 15, 47 - lift, 11, 6);
  box(pen, '#a96a3a', x + 9, 49 - lift, 7, 2.5);
  oval(pen, '#e2a67c', x + 11, 50 - lift, 3, 3);
  // What he stands behind.
  box(pen, '#e8dfca', x - 22, 52, 50, 4);
  box(pen, '#4d8068', x - 19, 56, 44, 12);
  for (let i = 0; i < 4; i++) box(pen, i % 2 ? '#b3352b' : '#f7f1e0', x - 16 + i * 10.5, 58, 7, 6);
}

export interface Show {
  readonly thing: string | null;
  /** From 0, under the cloth, to 1, out. */
  readonly shown: number;
  readonly people: readonly (Pose & { readonly id: RivalId; readonly tell: Tell })[];
  readonly yours: boolean;
  readonly called: number;
  readonly knock: number;
  readonly couple: boolean;
}

export function wallpaper(pen: Pen): void {
  box(pen, GOLD, 0, 0, COLS, ROWS);
  for (let y = 0; y < ROWS; y += 3) for (let x = (y / 3) % 2 ? 0 : 4; x < COLS; x += 8) box(pen, '#f0c04a', x, y, 3, 1);
  // A band along the top, the same as on every church ceiling.
  box(pen, '#1e3a63', 0, 0, COLS, 8);
  box(pen, '#f7f1e0', 0, 8, COLS, 1);
  box(pen, '#b3352b', 0, 9, COLS, 1);
  for (let x = 4; x < COLS; x += 12) {
    box(pen, '#f6cf55', x, 3, 5, 1);
    box(pen, '#f6cf55', x + 2, 1, 1, 5);
  }
}
export function drawRoom(pen: Pen, { thing, shown, people, yours, called, knock, couple }: Show, time: number): void {
  wallpaper(pen);
  if (couple) {
    // At the back, by the door.
    box(pen, '#4a3226', 57, 24, 17, 32);
    oval(pen, '#4a3226', 65.5, 25, 8.5, 8);
    oval(pen, '#2f6c9e', 62, 36, 4.5, 5.5);
    oval(pen, '#e6b48c', 62, 36.5, 3, 4);
    shape(pen, '#2f6c9e', 'M56 56V46q1-5 6-5t6 5v10z');
    oval(pen, '#6b4128', 70, 32, 3.8, 4.5);
    oval(pen, '#c98d5e', 70, 33, 3, 4);
    shape(pen, '#8a5a30', 'M66 56V42q1-4 4-4t5 4v14z');
    for (const [x, y] of [[61, 36], [63, 36], [69, 32.5], [71, 32.5]] as const) box(pen, INK, x - 0.5, y, 1, 1.5);
  }
  auctioneer(pen, 32, time, called, knock);
  // The lot, on a pillar, in an alcove.
  box(pen, '#f7f1e0', 77, 30, 44, 26);
  oval(pen, '#f7f1e0', 99, 31, 22, 19);
  box(pen, '#24497a', 79, 30, 40, 26);
  oval(pen, '#24497a', 99, 31, 20, 17);
  box(pen, '#e8dfca', 82, 52, 34, 4);
  box(pen, '#c9bfa8', 86, 56, 26, 14);
  for (let i = 0; i < 4; i++) box(pen, '#a99f8a', 89 + i * 6, 57, 2, 12);
  if (thing) {
    drawThing(pen, thing, 82, 52 - 36 * Math.min(1, 0.2 + shown), 34);
    if (shown < 1) {
      pen.save();
      pen.globalAlpha = 1 - shown;
      drawThing(pen, 'anything', 81, 14, 38);
      pen.restore();
    }
  }
  box(pen, '#8c2f28', 0, 68, COLS, ROWS - 68);
  for (let x = 0; x < COLS; x += 8) box(pen, '#a8473a', x, 70 + ((x / 8) % 2) * 3, 4, 1);
  people.forEach((person, i) => drawPerson(pen, person.id, person.tell, ((i + 0.5) * COLS) / people.length, ROWS + 1, person, time + i * 3));
  if (yours) {
    // You, at the front, with a crown on your paddle.
    const y = 78 + Math.sin(time * 2) * 0.6;
    const x = people.length % 2 ? COLS / people.length : COLS / 2;
    box(pen, '#7c4b28', x - 1.5, y, 3, 20);
    oval(pen, '#7c4b28', x, y, 9.5, 9.5);
    oval(pen, '#f7f1e0', x, y, 8, 8);
    shape(pen, '#c98a1b', `M${x - 5} ${y + 4}v-8l3 3 2-5 2 5 3-3v8z`);
  }
}

/** Where they were going all along. */
export function drawStable(pen: Pen, time: number): void {
  box(pen, '#1e3a63', 0, 0, COLS, ROWS);
  for (let i = 0; i < 46; i++) if (Math.sin(time * 1.3 + i * 2.4) > -0.7) box(pen, i % 5 ? '#c9d6e2' : '#f6cf55', (i * 47) % COLS, (i * i * 7 + i * 13) % 61, 1, 1);
  // The star, right over it.
  pen.save();
  pen.globalAlpha = 0.25 + Math.sin(time * 1.5) * 0.05;
  shape(pen, '#f6cf55', 'M64 12L36 70h56z');
  pen.restore();
  drawThing(pen, 'star', 53, 1, 22 + Math.sin(time * 1.5));
  box(pen, '#4d6b45', 0, 72, COLS, 20);
  for (let x = 0; x < COLS; x += 9) box(pen, '#6b8f5a', x, 76 + (x % 4) * 3, 4, 1);
  shape(pen, '#7c4b28', 'M64 24L28 44v5h72v-5z');
  shape(pen, '#a96a3a', 'M64 28L36 44h56z');
  box(pen, '#5c3a22', 34, 48, 4, 32);
  box(pen, '#5c3a22', 90, 48, 4, 32);
  box(pen, '#e3ab2c', 38, 49, 52, 31);
  // An ox, as advertised.
  oval(pen, '#8a5a30', 82, 60, 7, 6);
  oval(pen, '#e2a08f', 80, 64, 3.5, 2.5);
  for (const [x, y] of [[78, 58], [84, 58]] as const) box(pen, INK, x, y, 1.5, 2);
  box(pen, '#f7f1e0', 74, 53, 3, 2);
  box(pen, '#f7f1e0', 87, 53, 3, 2);
  // Him and her, with proper halos on.
  for (const [x, robe, hood, skin] of [[50, '#2f6c9e', '#2f6c9e', '#e6b48c'], [71, '#8a5a30', '#6b4128', '#c98d5e']] as const) {
    oval(pen, '#fbe08a', x, 59, 8, 8);
    shape(pen, robe, `M${x - 8} 82V72q1-6 8-6t8 6v10z`);
    oval(pen, hood, x, 59, 5.5, 6.5);
    oval(pen, skin, x, 60, 3.8, 5);
    box(pen, INK, x - 2.5, 60, 2, 1);
    box(pen, INK, x + 1, 60, 2, 1);
  }
  shape(pen, '#7c4b28', 'M53 76h16l-3 9H56z');
  box(pen, '#f6cf55', 53, 73, 16, 3);
  oval(pen, '#fbe08a', 58, 71, 4.5, 4.5);
  oval(pen, '#f0c39d', 58, 71.5, 2.5, 2.8);
  oval(pen, '#fffaf0', 64, 73, 5, 2.6);
  // Three wise men, who’ve only just worked it out.
  ([[8, '#b3352b', '#e5ab84', '#ece4d2', 'gold'], [20, '#4a7d4e', '#c98d5e', '#54331f', 'incense'], [112, '#6b3f86', '#6f4630', '#2c211d', 'myrrh']] as const).forEach(([x, robe, skin, beard, gift], i) => {
    const y = 60 + (i === 1 ? 4 : 0);
    shape(pen, robe, `M${x - 7} 90V${y + 13}q1-6 7-6t7 6V90z`);
    oval(pen, skin, x, y, 5, 6.5);
    shape(pen, beard, `M${x - 5} ${y + 1}h10v4q-1 6-5 6t-5-6z`);
    box(pen, INK, x - 2.8, y - 1, 1.6, 2);
    box(pen, INK, x + 1.2, y - 1, 1.6, 2);
    shape(pen, '#f6cf55', `M${x - 5} ${y - 4}v-6l3 2 2-4 2 4 3-2v6z`);
    drawThing(pen, gift, i === 2 ? x - 13 : x + 3, y + 12, 11);
  });
}

/** One of the three of you, on a little round mosaic. */
export function drawKing(pen: Pen, who: number, spent: boolean): void {
  const [robe, skin, beard] = ([['#b3352b', '#e5ab84', '#ece4d2'], ['#4a7d4e', '#c98d5e', '#54331f'], ['#6b3f86', '#6f4630', '#2c211d']] as const)[who]!;
  box(pen, spent ? '#8f8674' : GOLD, 0, 0, 26, 26);
  oval(pen, spent ? '#a69c88' : '#f6cf55', 13, 12, 11, 11);
  shape(pen, robe, 'M3 27v-3q1-5 10-5t10 5v3z');
  oval(pen, skin, 13, 12, 6, 8);
  shape(pen, beard, 'M7 13h12v3q-1 7-6 7t-6-7z');
  box(pen, skin, 11, 17, 4, 1);
  features(pen, 13, 12, spent);
  shape(pen, '#c98a1b', 'M7 8V1l3 3 3-4 3 4 3-3v7z');
}
