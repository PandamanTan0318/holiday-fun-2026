import { bounds, look, wholes, type Pile } from './fold';
import { printed, type Print } from './goals';
import { drawPile, type Cloth } from './cloth';
import { INKS, stamp, type Pen } from './motifs';

/** The picture the mangle’s drawn in. */
export const WIDE = 900;
export const TALL = 640;
/** Where the handle goes round, and how far out. */
export const WHEEL = { x: 748, y: 268, r: 112 } as const;
const NIP = 268;
const LEFT = 168;
const RIGHT = 620;
const IRON = '#2f6f4e';
const SHADE = '#1d4a35';

const box = (pen: Pen, x: number, y: number, w: number, h: number, r: number, fill: string): void => {
  pen.fillStyle = fill;
  pen.beginPath();
  pen.roundRect(x, y, w, h, r);
  pen.fill();
};

function roller(pen: Pen, y: number, turned: number): void {
  const wood = pen.createLinearGradient(0, y - 34, 0, y + 34);
  wood.addColorStop(0, '#f3dcae');
  wood.addColorStop(0.45, '#dcb77c');
  wood.addColorStop(1, '#9c6f3d');
  box(pen, LEFT - 22, y - 10, RIGHT - LEFT + 44, 20, 6, '#454b52');
  box(pen, LEFT, y - 34, RIGHT - LEFT, 68, 10, '');
  pen.fillStyle = wood;
  pen.fill();
  // The grain goes round with it.
  pen.save();
  pen.clip();
  pen.strokeStyle = 'rgb(110 66 26 / 0.45)';
  pen.lineWidth = 2;
  for (let i = 0; i < 6; i += 1) {
    const angle = turned + (i * Math.PI) / 3;
    if (Math.cos(angle) < 0) continue;
    const at = y + Math.sin(angle) * 34;
    pen.beginPath();
    pen.moveTo(LEFT + 20 + i * 14, at);
    pen.lineTo(RIGHT - 30 - ((i * 53) % 90), at);
    pen.stroke();
  }
  pen.restore();
}

/** Which way round to feed something in, so that it comes out the right way up. */
export function upright(pile: Pile, print: Print): number {
  const found = wholes(look(pile)).whole.find(({ square, front }) => printed(print, square, front) !== '.');
  return found ? (4 - found.turn) % 4 : 0;
}

/**
 * The mangle, with something going through it. `through` goes from 0 to 1, and `angle` is the handle’s.
 */
export function drawMangle(pen: Pen, angle: number, load?: { readonly cloth: Cloth; readonly pile: Pile; readonly round: number; readonly through: number }): void {
  // Legs and frame.
  for (const x of [LEFT - 58, RIGHT + 14]) {
    box(pen, x, 78, 44, 500, 8, IRON);
    box(pen, x + 30, 78, 14, 500, 6, SHADE);
    box(pen, x - 22, 562, 88, 24, 10, SHADE);
  }
  box(pen, LEFT - 40, 500, RIGHT - LEFT + 80, 26, 8, SHADE);
  box(pen, LEFT - 72, 58, RIGHT - LEFT + 144, 46, 12, IRON);
  pen.fillStyle = INKS.mustard;
  pen.font = "34px 'Chicle', sans-serif";
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.fillText('MANGLE & DAUGHTER', (LEFT + RIGHT) / 2, 83);
  // Screws that press the rollers together.
  for (const x of [LEFT - 36, RIGHT + 36]) {
    box(pen, x - 6, 26, 12, 40, 3, '#8f979e');
    box(pen, x - 26, 16, 52, 14, 7, INKS.red);
  }

  const piece = (clip: () => void, pressed: boolean): void => {
    if (!load) return;
    const { left, top, right, bottom } = bounds(load.pile);
    const sideways = load.round % 2 === 1;
    const wide = sideways ? bottom - top : right - left;
    const tall = sideways ? right - left : bottom - top;
    const size = Math.min(84, (RIGHT - LEFT - 30) / wide, 230 / tall);
    pen.save();
    pen.beginPath();
    clip();
    pen.clip();
    pen.translate((LEFT + RIGHT) / 2, NIP + (load.through * (tall * size + 74)) - (tall * size) / 2 - 2);
    pen.scale(size * (pressed ? 1.03 : 1), size);
    pen.rotate((load.round * Math.PI) / 2);
    pen.translate(-(left + right) / 2, -(top + bottom) / 2);
    drawPile(pen, load.cloth, load.pile.facets);
    pen.restore();
  };
  piece(() => pen.rect(LEFT - 10, -400, RIGHT - LEFT + 20, 400 + NIP - 20), false);
  roller(pen, NIP + 36, angle);
  piece(() => pen.rect(LEFT - 60, NIP, RIGHT - LEFT + 120, 400), true);
  roller(pen, NIP - 36, -angle);

  // The wheel and its handle.
  pen.save();
  pen.translate(WHEEL.x, WHEEL.y);
  box(pen, -110, -11, 110, 22, 4, '#454b52');
  pen.rotate(angle);
  pen.strokeStyle = INKS.red;
  pen.lineWidth = 17;
  pen.beginPath();
  pen.arc(0, 0, WHEEL.r - 20, 0, Math.PI * 2);
  pen.stroke();
  pen.lineWidth = 11;
  for (let i = 0; i < 5; i += 1) {
    pen.beginPath();
    pen.moveTo(0, 0);
    const spoke = (i * Math.PI * 2) / 5;
    pen.quadraticCurveTo(Math.cos(spoke + 0.35) * 48, Math.sin(spoke + 0.35) * 48, Math.cos(spoke) * (WHEEL.r - 20), Math.sin(spoke) * (WHEEL.r - 20));
    pen.stroke();
  }
  pen.fillStyle = INKS.mustard;
  pen.beginPath();
  pen.arc(0, 0, 19, 0, Math.PI * 2);
  pen.fill();
  pen.translate(0, -(WHEEL.r - 20));
  pen.fillStyle = '#5e3216';
  pen.beginPath();
  pen.arc(0, 0, 21, 0, Math.PI * 2);
  pen.fill();
  pen.fillStyle = '#c98a4b';
  pen.beginPath();
  pen.arc(-3, -3, 15, 0, Math.PI * 2);
  pen.fill();
  pen.restore();
}

/** Somebody small, seen over the side of the cot. `peace` is 0 for howling and 1 for asleep. */
function baby(pen: Pen, peace: number, time: number): void {
  const howl = peace < 0.5;
  pen.save();
  pen.rotate(howl ? Math.sin(time * 16) * 0.05 : Math.sin(time * 1.4) * 0.02);
  pen.fillStyle = INKS.white;
  pen.beginPath();
  pen.ellipse(0, 6, 46, 40, 0, 0, Math.PI * 2);
  pen.fill();
  pen.fillStyle = howl ? '#ef7f7c' : INKS.pink;
  pen.beginPath();
  pen.arc(0, 0, 32, 0, Math.PI * 2);
  pen.fill();
  pen.strokeStyle = pen.fillStyle = INKS.dark;
  pen.lineWidth = 3.4;
  pen.lineCap = 'round';
  for (const x of [-12, 12]) {
    pen.beginPath();
    if (howl) {
      pen.moveTo(x - 6, -9);
      pen.lineTo(x + 6, -5);
      pen.moveTo(x - 6, -1);
      pen.lineTo(x + 6, -5);
    } else pen.arc(x, -6, 6, 0.2, Math.PI - 0.2);
    pen.stroke();
  }
  pen.beginPath();
  if (howl) pen.ellipse(0, 15, 11, 10 + Math.sin(time * 16) * 2, 0, 0, Math.PI * 2);
  else pen.ellipse(0, 14, 3.4, 3, 0, 0, Math.PI * 2);
  pen.fill();
  pen.beginPath();
  pen.moveTo(0, -32);
  pen.quadraticCurveTo(12, -44, 2, -46);
  pen.stroke();
  pen.restore();
}

/** The end of the night: the cot, everybody round it, and the mangle in the corner. */
export function drawNight(pen: Pen, angle: number, cloth: Cloth, pile: Pile, peace: number, time: number): void {
  // A window with the snow still coming down.
  box(pen, 60, 40, 250, 210, 8, '#fffaf0');
  box(pen, 72, 52, 226, 186, 4, '#18244a');
  pen.save();
  pen.beginPath();
  pen.rect(72, 52, 226, 186);
  pen.clip();
  pen.translate(232, 98);
  pen.scale(0.46, 0.46);
  stamp(pen, '*');
  pen.restore();
  pen.fillStyle = '#fffaf0';
  for (let i = 0; i < 26; i += 1) {
    const y = 52 + ((i * 47 + time * (14 + (i % 5) * 5)) % 186);
    pen.beginPath();
    pen.arc(78 + ((i * 83 + Math.sin(time + i) * 8) % 214), y, 1.6 + (i % 3), 0, Math.PI * 2);
    pen.fill();
  }
  box(pen, 181, 52, 8, 186, 0, '#fffaf0');
  box(pen, 72, 141, 226, 8, 0, '#fffaf0');

  pen.save();
  pen.translate(470, 6);
  pen.scale(0.5, 0.5);
  drawMangle(pen, angle);
  pen.restore();

  // Everyone who stayed.
  const crowd = [['o', 92], ['i', 176], ['a', 262]] as const;
  for (const [who, x] of crowd) {
    pen.save();
    pen.translate(x, 352 + Math.sin(time * 1.6 + x) * 3);
    pen.scale(0.95, 0.95);
    stamp(pen, who);
    pen.restore();
  }

  // The cot, hung between two laundry baskets.
  const { left, top, right, bottom } = bounds(pile);
  for (const x of [300, 640]) {
    box(pen, x - 62, 430, 124, 150, 14, '#c98a4b');
    pen.strokeStyle = '#8a5230';
    pen.lineWidth = 5;
    pen.beginPath();
    for (let i = 0; i < 5; i += 1) {
      pen.moveTo(x - 58, 452 + i * 26);
      pen.lineTo(x + 58, 452 + i * 26);
    }
    for (let i = 0; i < 4; i += 1) {
      pen.moveTo(x - 38 + i * 26, 434);
      pen.lineTo(x - 38 + i * 26, 576);
    }
    pen.stroke();
  }
  pen.save();
  pen.translate(470, 396);
  baby(pen, peace, time);
  pen.restore();
  const wide = Math.max(right - left, bottom - top);
  pen.save();
  pen.translate(470, 474);
  pen.rotate(peace > 0.5 ? Math.sin(time * 1.4) * 0.02 : 0);
  const size = 300 / wide;
  pen.scale(size, size);
  pen.rotate(cotRound(pile));
  pen.translate(-(left + right) / 2, -(top + bottom) / 2);
  drawPile(pen, cloth, pile.facets);
  pen.restore();

  if (peace < 0.5) {
    pen.fillStyle = INKS.mustard;
    pen.font = "46px 'Chicle', sans-serif";
    pen.textAlign = 'center';
    pen.save();
    pen.translate(574, 372);
    pen.rotate(0.18 + Math.sin(time * 16) * 0.02);
    pen.fillText('WAAAAH', 0, 0);
    pen.restore();
  } else {
    pen.fillStyle = '#fffaf0';
    pen.textAlign = 'center';
    for (let i = 0; i < 3; i += 1) {
      const up = (time * 0.35 + i / 3) % 1;
      pen.globalAlpha = Math.sin(up * Math.PI);
      pen.font = `${20 + up * 18}px 'Chicle', sans-serif`;
      pen.fillText('z', 516 + up * 40 + Math.sin(up * 7) * 6, 382 - up * 80);
    }
    pen.globalAlpha = 1;
  }
}
/** How far to turn a cot so that its wide side’s at the top. */
export function cotRound(pile: Pile): number {
  const { left, top, right, bottom } = bounds(pile);
  const names = look(pile).quarters;
  const has = (x: number, y: number, side: number): boolean => names.has(`${x},${y},${side}`);
  if (right - left >= bottom - top) return has(left, top, 0) ? 0 : Math.PI;
  return has(right - 1, top, 1) ? -Math.PI / 2 : Math.PI / 2;
}
