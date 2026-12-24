import { ACROSS, HOUSE, STRINGS, WIRES } from './crowd';
import type { Mark } from './days';
import type { EndingId } from './story';
import { fill, INK, line, oval, type Pen } from './sprites';

const { left, right, ground, upper, attic, peak, middle, water, bottom } = HOUSE;
/** Paint this far past the scene, for screens of any shape. */
const FAR = 2400;

const WALLS = { attic: '#a33b52', bedroom: '#ff9fb0', landing: '#ffcf5c', bathroom: '#9be8d0', kitchen: '#ffe08a', parlour: '#ff7a5e', hall: '#8fb4ff', cellar: '#23277d' } as const;

/** Everything behind the house. */
export function paintSky(pen: Pen): void {
  pen.fillStyle = INK.blue;
  pen.fillRect(-FAR, -FAR, FAR * 2, FAR * 2);
  oval(pen, '#4f73ec', 110, 120, 96);
  oval(pen, INK.white, 110, 120, 60);
  oval(pen, '#dfe6ff', 92, 108, 12);
  oval(pen, '#dfe6ff', 126, 140, 8);
  // Larch Row going off into the distance, on both sides.
  for (let i = -14; i < 16; i++) {
    const x = i * 118 + 20;
    const tall = 96 + ((i * i * 37) % 60);
    if (x > ACROSS.left - 130 && x < ACROSS.right) continue;
    fill(pen, '#2442b4', `M${x} 580V${580 - tall}l50-44 50 44V580z`);
    fill(pen, '#dfe6ff', `M${x - 6} ${584 - tall}l56-50 56 50-8 4-48-40-48 40z`);
    pen.fillStyle = (i * 7) % 3 ? '#4f73ec' : INK.yellow;
    pen.fillRect(x + 20, 580 - tall + 24, 18, 22);
    pen.fillStyle = (i * 5) % 4 ? '#4f73ec' : INK.yellow;
    pen.fillRect(x + 60, 580 - tall + 24, 18, 22);
  }
  fill(pen, '#dfe6ff', `M${-FAR} 566Q-600 540 0 566t700-6 700 4 1000 0V900H${-FAR}z`);
}

/** Number 21, where somebody is waiting for the post. The window is painted by `paintAcross`. */
function paintNeighbour(pen: Pen): void {
  const { left: l, right: r, ground: g, eaves, peak: top } = ACROSS;
  const mid = (l + r) / 2;
  fill(pen, INK.pink, `M${l} ${g}V${eaves}L${mid} ${top}L${r} ${eaves}V${g}z`);
  fill(pen, INK.white, `M${l - 16} ${eaves + 6}L${mid} ${top - 14}L${r + 16} ${eaves + 6}l-8 8L${mid} ${top + 10}L${l - 8} ${eaves + 14}z`);
  pen.fillStyle = INK.green;
  pen.beginPath();
  pen.roundRect(r - 54, g - 74, 36, 74, [18, 18, 0, 0]);
  pen.fill();
  oval(pen, INK.yellow, r - 25, g - 34, 2.5);
  sign(pen, '21', r - 36, g - 88, 26, 17, INK.white, 13);
}

export const LOOKOUT = { x: ACROSS.left + 20, y: ACROSS.eaves + 34, wide: 54, tall: 56 } as const;

function sign(pen: Pen, text: string, x: number, y: number, wide: number, tall: number, colour: string, size: number, ink: string = INK.navy): void {
  pen.fillStyle = colour;
  pen.beginPath();
  pen.roundRect(x - wide / 2, y - tall / 2, wide, tall, 3);
  pen.fill();
  pen.fillStyle = ink;
  pen.font = `400 ${size}px Chango, sans-serif`;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.fillText(text, x, y + size * 0.06, wide - 6);
}

function room(pen: Pen, colour: string, from: number, to: number, top: number, foot: number, boards: string): void {
  pen.fillStyle = colour;
  pen.fillRect(from, top, to - from, foot - top);
  pen.fillStyle = boards;
  pen.fillRect(from, foot - 24, to - from, 24);
}

/** A window that shows the night outside. */
function pane(pen: Pen, x: number, y: number, wide: number, tall: number, open: boolean): void {
  pen.fillStyle = INK.white;
  pen.fillRect(x - 5, y - 5, wide + 10, tall + 10);
  pen.fillStyle = INK.navy;
  pen.fillRect(x, y, wide, tall);
  oval(pen, INK.white, x + wide * 0.3, y + tall * 0.3, 1.6);
  oval(pen, INK.white, x + wide * 0.7, y + tall * 0.55, 1.6);
  oval(pen, INK.white, x + wide * 0.4, y + tall * 0.75, 1.6);
  if (open) {
    fill(pen, INK.white, `M${x - 4} ${y - 4}l-20 9v${tall}l20-5zM${x + wide + 4} ${y - 4}l20 9v${tall}l-20-5z`);
    fill(pen, INK.sky, `M${x - 7} ${y + 4}l-13 6v${tall - 16}l13-4zM${x + wide + 7} ${y + 4}l13 6v${tall - 16}l-13-4z`);
  } else {
    pen.fillStyle = INK.white;
    pen.fillRect(x + wide / 2 - 2, y, 4, tall);
    pen.fillRect(x, y + tall / 2 - 2, wide, 4);
  }
}

function dots(pen: Pen, colour: string, from: number, to: number, top: number, foot: number, gap: number): void {
  for (let y = top + gap / 2, row = 0; y < foot; y += gap, row++) {
    for (let x = from + (row % 2 ? gap : gap / 2); x < to; x += gap) oval(pen, colour, x, y, 2.4);
  }
}
function stripes(pen: Pen, colour: string, from: number, to: number, top: number, foot: number, gap: number): void {
  pen.fillStyle = colour;
  for (let x = from; x < to; x += gap * 2) pen.fillRect(x, top, Math.min(gap, to - x), foot - top);
}

export interface Look {
  readonly day: number;
  readonly marks: readonly Mark[];
  readonly ending: EndingId | null;
}

/** The house with its front off, and the ground that it stands in. */
export function paintHouse(pen: Pen, { day, marks, ending }: Look): void {
  const elsewhere = ending === 'walruses';
  const has = (mark: Mark): boolean => !elsewhere && marks.includes(mark);
  const windows = has('windows') || ending === 'away';

  if (!elsewhere) paintNeighbour(pen);
  // Snow, then earth.
  fill(pen, INK.white, `M${-FAR} ${ground + 4}Q-300 ${ground - 14} 60 ${ground - 2}T${left} ${ground}H${right}Q900 ${ground - 26} 1130 ${ground - 12}T${FAR} ${ground}V${FAR}H${-FAR}z`);
  fill(pen, '#5a2a63', `M${-FAR} ${ground + 58}Q-100 ${ground + 44} ${left} ${ground + 44}H${right}Q1100 ${ground + 62} ${FAR} ${ground + 54}V${FAR}H${-FAR}z`);
  for (let i = -30; i < 60; i++) {
    const x = i * 46;
    oval(pen, '#7a3f7d', x, ground + 96 + ((i * i * 53) % 150), 4 + (Math.abs(i) % 3) * 2, 3 + (Math.abs(i) % 2) * 2);
  }

  // The poles, and the wire that the calling birds will want.
  for (const [x, top] of [[60, 226], [1090, 240]] as const) {
    pen.fillStyle = INK.rust;
    pen.fillRect(x - 5, top - 12, 10, ground - top + 24);
    pen.fillRect(x - 28, top, 56, 7);
  }
  for (const [from, to, drop] of WIRES) string(pen, from, to, drop, INK.navy, 2);

  // Walls and rooms.
  pen.fillStyle = INK.rust;
  pen.fillRect(left - 2, attic - 6, right - left + 4, bottom - attic + 14);
  fill(pen, INK.rust, `M${left - 2} ${attic}L${middle} ${peak + 10}L${right + 2} ${attic}z`);
  fill(pen, WALLS.attic, `M${left + 30} ${attic - 6}L${middle} ${peak + 34}L${right - 30} ${attic - 6}z`);
  pen.fillStyle = '#7d2c46';
  pen.fillRect(left + 40, attic - 20, right - left - 80, 14);
  pen.fillRect(left + 128, 178, right - left - 256, 8);
  room(pen, WALLS.bedroom, 210, 428, attic + 6, upper, '#c95670');
  stripes(pen, '#ffb3c0', 210, 428, attic + 6, upper - 24, 14);
  room(pen, WALLS.landing, 438, 556, attic + 6, upper, '#d9862f');
  room(pen, WALLS.bathroom, 566, 750, attic + 6, upper, '#5cb89d');
  for (let y = 360; y < upper - 24; y += 14) for (let x = 566 + (y % 28 ? 0 : 7); x < 748; x += 14) {
    pen.fillStyle = INK.white;
    pen.fillRect(x, y, 12, 12);
  }
  room(pen, WALLS.kitchen, 210, 392, upper + 8, ground, '#d9862f');
  room(pen, WALLS.parlour, 402, 640, upper + 8, ground, '#a33b52');
  dots(pen, '#ff9a80', 402, 640, upper + 10, ground - 28, 22);
  room(pen, WALLS.hall, 650, 750, upper + 8, ground, '#4f73ec');
  stripes(pen, '#a9c4ff', 650, 750, upper + 8, ground - 24, 10);
  pen.fillStyle = WALLS.cellar;
  pen.fillRect(210, ground + 10, 540, bottom - ground - 10);

  // Roof, with snow on it.
  const hole = has('hole') || ending === 'away';
  const slope = `M${left - 34} ${attic + 8}L${middle} ${peak - 6}L${right + 34} ${attic + 8}l-14 10L${middle} ${peak + 20}L${left - 20} ${attic + 18}z`;
  fill(pen, INK.red, slope);
  pen.fillStyle = INK.rust;
  pen.fillRect(626, 96, 40, 84);
  pen.fillStyle = INK.white;
  pen.fillRect(620, 88, 52, 12);
  for (const side of [-1, 1]) drift(pen, side);
  if (hole) {
    // Seen against the sky, with splintered edges.
    fill(pen, INK.blue, 'M344 146l22 14 10-6 14 16 16-4 8 14 20-22-6-14 10-16-14-6-2-18-20 8z');
    line(pen, INK.rust, 5, 'M360 172l22 12M424 118l-12 18');
  }

  furnish(pen, windows);
  for (const [from, to, drop] of STRINGS) string(pen, from, to, drop, INK.white, 1.6);

  // The front door stands open on to the street.
  pen.fillStyle = '#fff1c4';
  pen.fillRect(748, ground - 116, 14, 116);
  fill(pen, INK.green, `M762 ${ground - 120}l26 8v118l-26-6z`);
  oval(pen, INK.yellow, 782, ground - 50, 2.5);
  if (!elsewhere) sign(pen, '12', 776, ground - 134, 28, 18, INK.white, 14);

  if (day >= 7 && !elsewhere) {
    pen.fillStyle = INK.sky;
    pen.fillRect(210, water, 540, bottom - water);
  } else {
    for (const [x, y, size, colour] of [[250, bottom, 44, INK.rust], [300, bottom, 34, INK.red], [262, bottom - 44, 30, INK.yellow], [640, bottom, 50, INK.rust]] as const) {
      pen.fillStyle = colour;
      pen.fillRect(x, y - size, size, size);
      pen.fillStyle = INK.white;
      pen.fillRect(x + size / 2 - 3, y - size, 6, size);
    }
  }
  leftBehind(pen, has, ending);
}

function string(pen: Pen, from: readonly [number, number], to: readonly [number, number], drop: number, colour: string, wide: number): void {
  line(pen, colour, wide, `M${from[0]} ${from[1]}Q${(from[0] + to[0]) / 2} ${(from[1] + to[1]) / 2 + drop * 2} ${to[0]} ${to[1]}`);
}

function furnish(pen: Pen, open: boolean): void {
  // Bedroom.
  pane(pen, 368, 338, 32, 44, open);
  fill(pen, INK.rust, `M222 ${upper - 4}v-76h8v44h114v-22h8v54h-8v-12H230v12z`);
  fill(pen, INK.white, `M230 ${upper - 50}h114v20H230z`);
  fill(pen, INK.blue, `M262 ${upper - 52}q42-8 84 2v32h-84z`);
  // Landing: a clock, and the banister.
  fill(pen, INK.rust, `M482 ${upper - 22}v-84l14-14 14 14v84z`);
  oval(pen, INK.white, 496, upper - 94, 10);
  line(pen, INK.navy, 1.8, `M496 ${upper - 101}v7l5 3`);
  // Bathroom.
  pane(pen, 588, 306, 30, 34, open);
  line(pen, INK.white, 4, `M694 ${upper - 44}v-52q0-8-10-8h-12`);
  fill(pen, INK.white, `M598 ${upper - 46}h108q0 34-20 36h-68q-20-2-20-36z`);
  line(pen, INK.yellow, 5, `M618 ${upper - 8}v5M686 ${upper - 8}v5`);
  // Kitchen: a dresser and a stove.
  fill(pen, INK.green, `M218 ${upper + 50}h96v60h-96zM218 ${ground - 58}h70v40h-70z`);
  fill(pen, INK.mint, `M223 ${upper + 55}h40v50h-40zM269 ${upper + 55}h40v50h-40z`);
  oval(pen, INK.navy, 259, upper + 82, 2);
  oval(pen, INK.navy, 273, upper + 82, 2);
  fill(pen, INK.navy, `M326 ${ground - 62}h54v44h-54zM346 ${upper + 8}h12v112h-12z`);
  fill(pen, INK.yellow, `M334 ${ground - 46}h38v20h-38z`);
  // Parlour: a fireplace and a window.
  fill(pen, INK.white, `M462 ${ground - 88}h116v8H462zM470 ${ground - 82}h100v64H470z`);
  fill(pen, INK.navy, `M488 ${ground - 18}v-34q32-26 64 0v34z`);
  fill(pen, INK.yellow, `M504 ${ground - 18}q-4-18 12-32 2 10 8 10 0-8 4-12 12 16 8 34z`);
  pane(pen, 592, 494, 32, 44, open);
  // Hall: a coat stand.
  line(pen, INK.rust, 4, `M668 ${ground - 18}v-78M660 ${ground - 92}l8 8 8-8`);
  fill(pen, INK.red, `M670 ${ground - 88}q12 4 10 40h-16q0-30 6-40z`);
}

/** Snow lying on one side of the roof, dripping a little at its lower edge. */
function drift(pen: Pen, side: number): void {
  const foot = { x: middle + side * ((right - left) / 2 + 38), y: attic + 4 };
  const run = foot.x - middle;
  const rise = foot.y - (peak - 18);
  const at = (share: number, thick: number): string => `${middle + run * share} ${peak - 18 + rise * share + thick}`;
  let edge = '';
  const lumps = 9;
  for (let i = lumps; i > 0; i--) edge += `Q${at((i - 0.5) / lumps, 34 + (i % 3) * 7)} ${at((i - 1) / lumps, 20)}`;
  fill(pen, INK.white, `M${middle} ${peak - 18}L${at(1, 0)}Q${at(1.02, 10)} ${at(1, 14)}${edge}z`);
}

/** What the replies brought about. */
function leftBehind(pen: Pen, has: (mark: Mark) => boolean, ending: EndingId | null): void {
  if (has('ladder')) {
    line(pen, INK.white, 4, `M${left - 62} ${ground + 10}L${left - 16} ${attic + 10}M${left - 44} ${ground + 12}L${left + 2} ${attic + 12}`);
    for (let i = 1; i < 14; i++) line(pen, INK.white, 3, `M${left - 62 + i * 3.3} ${ground + 10 - i * 23.6}h18`);
  }
  if (has('nest')) {
    fill(pen, INK.yellow, `M572 ${ground - 116}h26l8 22h-42z`);
    line(pen, INK.rust, 4, `M585 ${ground - 94}v74`);
    line(pen, INK.rust, 4, `M572 ${ground - 118}q13 8 26 0`);
  }
  // In these two, his tree has gone.
  if (has('gerald') && ending !== 'returned' && ending !== 'away') sign(pen, 'Gerald', 446, ground - 30, 38, 12, INK.white, 9);
  if (has('bistro')) sign(pen, 'BISTRO', 700, upper + 30, 78, 24, INK.navy, 15, INK.yellow);
  if (has('cushion')) fill(pen, INK.red, `M464 ${upper - 6}q-4-10 4-12 24-5 48 0 8 2 4 12-28 5-56 0z`);
  if (ending === 'farm' || has('farm')) {
    const big = ending === 'farm';
    sign(pen, big ? 'OVERWHELMED FARM LTD' : 'OVERWHELMED FARM', middle, attic + 4, big ? 340 : 230, big ? 36 : 25, INK.yellow, big ? 23 : 16);
  }
  if (ending === 'returned') {
    for (const [x, y, size] of [[800, 0, 56], [862, 0, 48], [914, 0, 62], [816, -56, 46], [872, -48, 42], [984, 0, 50], [926, -62, 44]] as const) {
      const top = ground + 40 + y - size;
      pen.fillStyle = INK.rust;
      pen.fillRect(x, top, size, size);
      pen.strokeStyle = INK.white;
      pen.lineWidth = 3;
      pen.strokeRect(x + 5, top + 5, size - 10, size - 10);
      line(pen, INK.white, 3, `M${x + 5} ${top + 5}l${size - 10} ${size - 10}`);
    }
  }
  if (ending === 'yes') {
    const flags = [INK.yellow, INK.red, INK.mint, INK.pink] as const;
    for (let i = 0; i < 17; i++) {
      const x = left + 10 + i * 33;
      fill(pen, flags[i % 4]!, `M${x} ${attic + 2}h22l-11 20z`);
    }
  }
}

/** Signs and such, which stand in front of everybody. */
export function paintFront(pen: Pen, { marks, ending }: Look): void {
  if (marks.includes('eggs') && ending !== 'walruses') post(pen, 'EGGS', 172, ground + 40, INK.yellow);
  if (ending === 'deeds') post(pen, 'SOLD', 866, ground + 50, INK.red, INK.white, 1.7);
  // The chair.
  if (ending === 'yes') line(pen, INK.rust, 5, `M892 ${ground + 48}v-60M920 ${ground + 48}v-32M892 ${ground + 16}h28`);
}

function post(pen: Pen, text: string, x: number, foot: number, colour: string, ink?: string, size = 1): void {
  pen.save();
  pen.translate(x, foot);
  pen.scale(size, size);
  pen.fillStyle = INK.rust;
  pen.fillRect(-3, -46, 6, 46);
  sign(pen, text, 0, -48, 58, 24, colour, 15, ink);
  pen.restore();
}
