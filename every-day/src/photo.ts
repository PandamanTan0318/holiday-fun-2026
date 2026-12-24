import type { Photo } from './day';
import { doll, type Pen } from './dolls';
import { circles, tree } from './rooms';

export const PHOTO_WIDE = 900;
export const PHOTO_HIGH = 640;

/** Where Mrs Pym’s window is, for pointing at. */
export const NEXT_DOOR = { x: 424, y: 126, r: 66 } as const;

/** Six o’clock, Christmas Day, 1973. Everything that went wrong is in it. */
export function print(pen: Pen, photo: Photo): void {
  const has = (wrong: Photo['wrong'][number]): boolean => photo.wrong.includes(wrong);
  const daft = (one: Photo['daft'][number]): boolean => photo.daft.includes(one);
  const pym = !has('pym');
  const floor = 560;
  pen.save();
  pen.beginPath();
  pen.rect(0, 0, PHOTO_WIDE, PHOTO_HIGH);
  pen.clip();
  circles(pen, PHOTO_WIDE, floor, 92);
  pen.fillStyle = '#6d7a2b';
  pen.fillRect(0, floor - 40, PHOTO_WIDE, 140);
  pen.fillStyle = '#5a3216';
  pen.fillRect(0, floor - 48, PHOTO_WIDE, 10);
  outside(pen, pym, daft('snowman'));

  // Paper chains.
  const chain = ['#d4301c', '#f2b62f', '#1f8a83', '#ef6fa0'];
  for (let i = 0; i < 56; i++) {
    const x = i * 16.4;
    pen.strokeStyle = chain[i % 4]!;
    pen.lineWidth = 5;
    pen.beginPath();
    pen.arc(x, 16 + Math.sin(((x % 300) / 300) * Math.PI) * 34, 10, 0, Math.PI * 2);
    pen.stroke();
  }
  if (!has('tree')) {
    tree(pen, 112, floor - 14, 440, 0, !has('meter'), 0);
    pen.strokeStyle = '#fff1d6';
    pen.lineWidth = 4;
    pen.beginPath();
    pen.moveTo(120, 300);
    pen.quadraticCurveTo(210, 190, 330, 52);
    pen.stroke();
  }

  const S = 270;
  const row = !has('game') ? 0 : 1;
  const hats = !has('turkey');
  // The back row.
  const back = floor - 18;
  if (!has('holly')) doll(pen, 'holly', { x: 268, y: back, size: S, mood: 'beam', ...(hats ? { hat: '#2f9e7a' } : {}) });
  else {
    doll(pen, 'holly', { x: 262, y: back, size: S, back: true });
    cloud(pen, 262, back - 290);
  }
  doll(pen, 'mum', { x: 392, y: back, size: S, mood: has('present') ? 'glare' : 'beam', ...(hats ? { hat: '#f2b62f' } : {}) });
  if (has('present')) cover(pen, 392, back - 96);
  else sleeve(pen, 392, back - 98);
  const dadAt = row ? 800 : 536;
  if (pym) doll(pen, 'dad', { x: dadAt, y: back, size: S, mood: row ? 'cross' : 'beam', look: row ? 1 : 0, ...(hats ? { hat: '#e23d28' } : {}) });
  else {
    // Ten seconds is never enough.
    pen.save();
    for (let i = 7; i >= 0; i--) {
      pen.globalAlpha = i === 0 ? 0.5 : 0.2;
      doll(pen, 'dad', { x: dadAt + i * 15, y: back - i * 2, size: S, mood: row ? 'cross' : 'oh', look: row ? 1 : -1, lean: -0.1, ...(hats ? { hat: '#e23d28' } : {}) });
    }
    pen.restore();
  }
  doll(pen, 'clive', { x: row ? 610 : 664, y: back + 4, size: S, mood: row ? 'cross' : 'beam', look: row ? -1 : 0, ...(hats && !row ? { hat: '#7a4fb3' } : {}) });
  if (row) note(pen, 610, back - 262);
  if (pym) {
    doll(pen, 'pym', { x: row ? 706 : 792, y: back + 8, size: S, mood: 'beam', ...(hats ? { hat: '#e98a1f' } : {}) });
    // The bulb’s on a long, long lead.
    const x = row ? 706 : 792;
    pen.strokeStyle = '#1d1418';
    pen.lineWidth = 5;
    pen.beginPath();
    pen.moveTo(x - 8, back - 74);
    pen.quadraticCurveTo(x + 20, back + 40, x - 40, PHOTO_HIGH);
    pen.stroke();
    pen.fillStyle = '#c23a24';
    pen.beginPath();
    pen.arc(x - 8, back - 80, 13, 0, Math.PI * 2);
    pen.fill();
  }

  if (has('tree')) {
    tree(pen, 60, floor - 48, 480, 1.36, false, 0);
    pen.fillStyle = '#23794f';
    for (let i = 0; i < 70; i++) pen.fillRect((i * 97) % 640, floor - 60 + ((i * 53) % 130), 9, 2.5);
  }

  // The front row.
  const front = floor + 58;
  doll(pen, 'gran', { x: 214, y: front, size: S, mood: has('teeth') ? 'flat' : 'beam', ...(has('teeth') ? { teeth: 'none' as const } : {}), ...(hats ? { hat: '#ef6fa0' } : {}) });
  if (has('teeth')) scarf(pen, 214, front - 168);
  doll(pen, 'noel', { x: 330, y: front, size: S * 1.05, mood: 'beam', ...(hats ? { hat: '#d4301c' } : {}) });
  if (!daft('missing')) {
    doll(pen, 'you', {
      x: 462,
      y: front + 6,
      size: S,
      mood: daft('green') ? 'oh' : daft('bed') ? 'asleep' : 'beam',
      ...(daft('grin') ? { teeth: 'big' as const } : {}),
      ...(hats && !daft('bed') ? { hat: '#1f8a83' } : {}),
      green: daft('green'),
      pyjamas: daft('bed'),
      thermometer: daft('loopy'),
    });
  }
  doll(pen, 'dog', { x: 640, y: front + 6, size: S * 1.12, mood: 'happy', look: -1, round: has('turkey'), ...(daft('hat') ? { hat: '#7a4fb3' } : {}) });
  if (has('turkey')) for (const x of [150, 396, 540]) beans(pen, x, front + 14);

  if (has('meter')) {
    // By the light of one torch.
    const x = 420;
    const y = 330;
    const light = pen.createRadialGradient(x, y, 90, x, y, 520);
    light.addColorStop(0, '#0b061800');
    light.addColorStop(0.45, '#0b061890');
    light.addColorStop(1, '#0b0618ee');
    pen.fillStyle = light;
    pen.fillRect(0, 0, PHOTO_WIDE, PHOTO_HIGH);
    outside(pen, pym, daft('snowman'), true);
  }

  // Fifty years in a drawer.
  pen.fillStyle = '#ffb85a26';
  pen.fillRect(0, 0, PHOTO_WIDE, PHOTO_HIGH);
  const edge = pen.createRadialGradient(PHOTO_WIDE / 2, PHOTO_HIGH / 2, 300, PHOTO_WIDE / 2, PHOTO_HIGH / 2, 600);
  edge.addColorStop(0, '#5a1e0000');
  edge.addColorStop(1, '#5a1e0070');
  pen.fillStyle = edge;
  pen.fillRect(0, 0, PHOTO_WIDE, PHOTO_HIGH);
  pen.restore();
}

/** Next door’s window, through yours. */
function outside(pen: Pen, empty: boolean, snowman: boolean, again = false): void {
  const [x, y, w, h] = [332, 56, 210, 150];
  if (!again) {
    pen.fillStyle = '#fff6e0';
    pen.fillRect(x - 12, y - 12, w + 24, h + 24);
    pen.fillStyle = '#161a45';
    pen.fillRect(x, y, w, h);
    pen.fillStyle = '#dfe8f3';
    pen.fillRect(x, y + h - 24, w, 24);
    pen.fillStyle = '#4e2430';
    pen.fillRect(x + 34, y + 14, 122, h - 34);
    pen.fillStyle = '#e8edf6';
    pen.fillRect(x + 26, y + 6, 138, 13);
  }
  pen.fillStyle = '#ffd98a';
  pen.fillRect(x + 62, y + 40, 62, 60);
  if (!empty) doll(pen, 'pym', { x: x + 93, y: y + 118, size: 84, mood: 'flat', look: 0 });
  pen.fillStyle = '#4e2430';
  pen.fillRect(x + 56, y + 100, 74, 22);
  pen.fillStyle = '#fff6e0';
  pen.fillRect(x + 90, y + 40, 4, empty ? 60 : 8);
  pen.fillRect(x + 58, y + 98, 70, 6);
  if (again) return;
  if (snowman) {
    pen.fillStyle = '#ffffff';
    for (const [cy, r] of [[y + h + 4, 38], [y + h - 44, 25]] as const) {
      pen.beginPath();
      pen.arc(x + 176, Math.min(cy, y + h - 8), r, 0, Math.PI * 2);
      pen.fill();
    }
    pen.fillStyle = '#2a1512';
    for (const dx of [-8, 8]) {
      pen.beginPath();
      pen.arc(x + 176 + dx, y + h - 50, 3.6, 0, Math.PI * 2);
      pen.fill();
    }
    pen.fillRect(x + 148, y + h - 70, 56, 6);
    pen.fillRect(x + 159, y + h - 98, 34, 30);
    pen.fillStyle = '#e8772a';
    pen.fillRect(x + 160, y + h - 45, 18, 6);
  }
  pen.fillStyle = '#fff6e0';
  pen.fillRect(x - 12, y + h, w + 24, 14);
  pen.fillStyle = '#8a3b16';
  pen.fillRect(x - 40, y - 26, 44, h + 60);
  pen.fillRect(x + w - 4, y - 26, 44, h + 60);
}

function cloud(pen: Pen, x: number, y: number): void {
  pen.strokeStyle = '#1d1418';
  pen.lineWidth = 5;
  pen.lineCap = 'round';
  pen.beginPath();
  for (let i = 0; i < 60; i++) pen.lineTo(x + Math.sin(i * 1.9) * 56 * Math.cos(i * 0.13), y + 12 + Math.cos(i * 2.4) * 22);
  pen.stroke();
}
function cover(pen: Pen, x: number, y: number): void {
  pen.save();
  pen.translate(x, y);
  pen.rotate(-0.12);
  pen.fillStyle = '#a9c7d8';
  pen.beginPath();
  pen.moveTo(-74, -24);
  pen.lineTo(52, -26);
  pen.quadraticCurveTo(88, 0, 52, 26);
  pen.lineTo(-74, 24);
  pen.fill();
  pen.fillStyle = '#e8708a';
  for (let i = 0; i < 9; i++) {
    pen.beginPath();
    pen.arc(-60 + i * 14, i % 2 ? 10 : -11, 5, 0, Math.PI * 2);
    pen.fill();
  }
  pen.fillStyle = '#fff6e0';
  pen.fillRect(-20, -8, 30, 24);
  pen.restore();
}
function sleeve(pen: Pen, x: number, y: number): void {
  pen.save();
  pen.translate(x, y);
  pen.rotate(0.1);
  pen.fillStyle = '#1d1418';
  pen.beginPath();
  pen.arc(20, 0, 33, 0, Math.PI * 2);
  pen.fill();
  pen.fillStyle = '#e98a1f';
  pen.fillRect(-38, -37, 58, 74);
  pen.fillStyle = '#fff1d6';
  pen.beginPath();
  pen.arc(-9, 0, 17, 0, Math.PI * 2);
  pen.fill();
  pen.restore();
}
function note(pen: Pen, x: number, y: number): void {
  pen.save();
  pen.translate(x, y);
  pen.rotate(-0.16);
  pen.fillStyle = '#f7b4c4';
  pen.fillRect(-34, -17, 68, 34);
  pen.fillStyle = '#7a1d3a';
  pen.font = '800 21px "Albert Sans", sans-serif';
  pen.textAlign = 'center';
  pen.fillText('£500', 0, 8);
  pen.restore();
}
function scarf(pen: Pen, x: number, y: number): void {
  pen.fillStyle = '#1f8a83';
  pen.beginPath();
  pen.roundRect(x - 47, y + 2, 94, 32, 14);
  pen.fill();
  pen.fillStyle = '#ffe26a';
  for (let i = 0; i < 4; i++) pen.fillRect(x - 34 + i * 20, y + 3, 7, 30);
}
function beans(pen: Pen, x: number, y: number): void {
  pen.fillStyle = '#c3cbd3';
  pen.fillRect(x - 21, y - 58, 42, 54);
  pen.fillStyle = '#1f8a83';
  pen.fillRect(x - 21, y - 49, 42, 36);
  pen.fillStyle = '#fff6e0';
  pen.font = '800 13px "Albert Sans", sans-serif';
  pen.textAlign = 'center';
  pen.fillText('BEANS', x, y - 27);
}
