import { ART } from './art';
import { angel, at, B, box, D, dot, each, G, K, line, N, oval, path, R, S, text, W } from './ink';

/** Colours behind a page: its sky, and the ground that runs off the bottom. */
export const GROUNDS: Readonly<Record<string, readonly [sky: string, ground: string]>> = {
  fields: ['#2a3180', '#e9ecff'],
  wall: ['#5b3f8f', '#dcd9fb'],
  flood: ['#e9826a', '#8ed1b2'],
  hill: ['#4aa3a0', '#f4fbff'],
  kings: ['#7a2f5c', '#eba85a'],
  gate: ['#243a7a', '#e4e7ff'],
  bakery: ['#c4573f', '#7b3f2f'],
  inn: ['#1f5a5c', '#a9695a'],
  yard: ['#1c1f52', '#565aa0'],
  stable: ['#5a3430', '#d9a24a'],
  sky: ['#1a1c4b', '#e9ecff'],
};

/** Backgrounds run far past the page on every side, so that no window shows an edge. */
const FAR = 2600;
const ground = (y: number, fill: string, bumps = 0): string => {
  let d = `M${-FAR} ${FAR}V${y}`;
  for (let x = -FAR; x < FAR * 1.4; x += 520) d += `q130 ${-bumps} 260 0t260 0`;
  return path(`${d}V${FAR}z`, fill);
};
const stars = (h: number): string =>
  each(Array.from({ length: 90 }, (_, i) => i), (i) => {
    const x = ((i * 733) % 3400) - 1100;
    const y = ((i * 389) % (h + 700)) - 700;
    return dot(x, y, 2 + (i % 3) * 1.4, i % 7 ? W : G, `opacity="${0.45 + (i % 4) * 0.15}"`);
  });
const firs = (y: number, fill: string, step: number, size: number): string =>
  each(Array.from({ length: Math.ceil(4600 / step) }, (_, i) => -1700 + i * step), (x, i) =>
    at(x + ((i * 37) % 40), y + ((i * 13) % 18), path('M0 -130L34 -76H18L46 -34H26L58 0H-58L-26 -34H-46L-18 -76H-34z', fill), size * (0.8 + ((i * 7) % 5) / 10)));
const houses = (y: number, fill: string, lit: string): string =>
  each(Array.from({ length: 30 }, (_, i) => i), (i) => {
    const x = -1500 + i * 140;
    const h = 90 + ((i * 47) % 80);
    return box(x, y - h, 130, h + 40, fill) + path(`M${x - 10} ${y - h}l75 -60l75 60z`, fill) + box(x + 26, y - h + 26, 22, 28, i % 3 ? lit : fill) + box(x + 76, y - h + 26, 22, 28, i % 4 ? fill : lit);
  });
const tiles = (top: number, bottom: number, ink: string, step: number): string => {
  let d = '';
  for (let y = top; y < bottom; y += step) d += `M${-FAR} ${y}H${FAR}`;
  for (let x = -1800; x < 3000; x += step * 2) for (let y = top, odd = 0; y < bottom; y += step, odd++) d += `M${x + (odd % 2) * step} ${y}v${step}`;
  return line(d, ink, 4);
};
const planks = (top: number, bottom: number, ink: string, step: number): string => {
  let d = '';
  for (let x = -1800; x < 3000; x += step) d += `M${x} ${top}V${bottom}`;
  return line(d, ink, 5);
};

export function place(id: string, tall: boolean): string {
  const [, soil] = GROUNDS[id]!;
  const [w, h] = tall ? [660, 880] : [1200, 640];
  switch (id) {
    case 'fields': {
      const y = tall ? 470 : 390;
      return stars(h) + firs(y + 6, '#1f2566', 120, 0.9) + ground(y, '#c5caf5', 40) + ground(y + 110, soil, 26) +
        at(tall ? 350 : 890, tall ? 285 : 245, angel(line('M-78 -30Q0 -14 78 -30', G, 5) + each(['N', 'O', 'E'], (letter, i) => box(-76 + i * 40, -20, 34, 42, W, 4) + text(-59 + i * 40, 12, letter, 28, K))), tall ? 1 : 0.95);
    }
    case 'wall': {
      const top = tall ? 300 : 250;
      return stars(h) + houses(top + 10, '#46307a', G) + box(-FAR, top, FAR * 2, 340, '#8f7cc4') + tiles(top, top + 330, '#7a67b2', 44) + box(-FAR, top - 18, FAR * 2, 26, W, 8) + ground(tall ? 545 : 500, soil, 14) +
        path(`M${-FAR} ${h - 20}H${FAR}V${FAR}H${-FAR}z`, W, 'opacity=".5"');
    }
    case 'flood': {
      const y = tall ? 430 : 400;
      return dot(tall ? 520 : 960, 120, 70, G) + ground(y - 60, '#b5564f', 50) + firs(y - 40, '#8c3f45', 150, 0.8) + ground(y, B) +
        each(tall ? [30, 70, 130, 175] : [22, 60, 110], (dy, i) => line(`M${-FAR} ${y + dy}${'q20 -14 40 0t40 0t40 0t60 0'.repeat(30)}`, S, 5, `stroke-dasharray="${120 + i * 30} ${70 + i * 50}" opacity=".75"`)) +
        (tall ? ground(615, soil, 0) : ground(500, soil, 16)) + ground(h - 30, D, 10) +
        // The two that have nobody yet.
        (tall ? at(62, 648, ART.GOAT!, 0.5) + at(606, 648, ART.OWL!, 0.45) : at(655, 588, ART.GOAT!, 0.72) + at(1135, 590, ART.OWL!, 0.7));
    }
    case 'hill': {
      return dot(tall ? 520 : 950, 110, 62, W, 'opacity=".8"') + path(`M${-FAR} ${tall ? 330 : 240}L${tall ? 700 : 1300} ${tall ? 420 : 400}L${FAR} 460V${FAR}H${-FAR}z`, '#b9e3e4') + firs(tall ? 390 : 330, D, 190, 0.8) +
        path(`M${-FAR} 180L${w * 1.1} ${tall ? 470 : 470}L${FAR} 520V${FAR}H${-FAR}z`, soil) + line(`M${-60} ${h - 25}Q${w * 0.5} ${h - 60} ${w + 200} ${h - 6}M${-60} ${h + 5}Q${w * 0.5} ${h - 30} ${w + 200} ${h + 24}`, '#b9e3e4', 7);
    }
    case 'kings': {
      const y = tall ? 400 : 390;
      return stars(h) + dot(tall ? 110 : 140, 110, 44, W) + dot(tall ? 128 : 158, 100, 40, '#7a2f5c') + ground(y - 40, '#b4583f', 90) + ground(y + 30, soil, 40) + ground(h - 30, '#d48c40', 14) +
        each(tall ? [[-90, 330], [760, 340]] : [[-60, 380], [1230, 400], [60, 370]], ([x, base]) => line(`M${x} ${base}q14 -70 -4 -150`, N, 13) + each([-80, -40, 0, 40, 80], (turn) => at(x! - 4, base! - 150, path('M0 0q-20 -44 0 -92q20 48 0 92z', D), 1, turn)));
    }
    case 'gate': {
      const [x, y, top] = tall ? [490, 620, 130] : [860, 580, 90];
      return stars(h) + houses(top + 100, '#1a2c63', G) + box(-FAR, top + 70, FAR * 2, y - top, '#6f7fc4') + tiles(top + 70, y, '#5c6cb3', 46) +
        each(Array.from({ length: 50 }, (_, i) => i), (i) => box(-1900 + i * 92, top + 34, 54, 42, '#6f7fc4')) +
        box(x - 190, top - 30, 380, y - top + 40, '#8996d6') + each([-190, -106, -22, 62, 146], (dx) => box(x + dx, top - 66, 46, 40, '#8996d6')) +
        path(`M${x - 118} ${y}V${y - 190}q0 -108 118 -108t118 108V${y}z`, K) + line(`M${x - 78} ${y}v-260M${x - 39} ${y}v-290M${x} ${y}v-298M${x + 39} ${y}v-290M${x + 78} ${y}v-260M${x - 116} ${y - 90}h232M${x - 116} ${y - 180}h232`, S, 7) + ground(y - 14, soil, 6);
    }
    case 'bakery': {
      const y = tall ? 640 : 520;
      return tiles(-700, y, '#b24a34', 60) + box(-FAR, y - 190 - (tall ? 0 : 30), FAR * 2, 12, '#b24a34') +
        each([-700, -300, 60, tall ? 700 : 1160, 1500], (x) => at(x, tall ? 190 : 150, box(-70, -100, 140, 130, K, 8) + dot(-26, -60, 4, W) + dot(24, -30, 3, W) + dot(30, -80, 3, W) + line('M0 -100V30M-70 -35H70', G, 8) + box(-84, 24, 168, 14, G, 5))) +
        ground(y, soil) + planks(y, FAR, '#6a3325', 120) + (tall ? box(-FAR, 385, FAR * 2, 14, '#8f3a28') + box(-FAR, y - 60, FAR * 2, 10, '#b24a34') : box(-FAR, 390, FAR * 2, 14, '#8f3a28')) ;
    }
    case 'inn': {
      const y = tall ? 600 : 545;
      return stars(200) + box(tall ? 40 : 300, -FAR, FAR, FAR + y, '#e9c79a') + line(`M${tall ? 40 : 300} -600V${y}M${tall ? 330 : 560} -600V${y}M${tall ? 40 : 300} ${tall ? 350 : 330}h${FAR}M${tall ? 40 : 300} 60h${FAR}`, N, 20) +
        path(tall ? `M330 -300V${y}H${FAR}V-300z` : `M560 -300V${y}H${FAR}V-300z`, G, 'opacity=".45"') + at(tall ? 170 : 430, tall ? 150 : 90, box(-86, -46, 172, 78, R, 8) + text(0, -8, 'THE FULL', 26, W) + text(0, 21, 'MOON', 26, W) + line('M-56 -46v-50M56 -46v-50', K, 5)) +
        (tall ? '' : at(1120, 250, box(-60, -110, 120, 90, D, 5) + dot(0, -66, 26, G) + line('M-50 0h100', N, 10))) + ground(y - 14, soil) + ground(h - 14, '#8f5347');
    }
    case 'yard': {
      const y = tall ? 590 : 480;
      const [x, foot] = tall ? [520, 800] : [980, 560];
      return stars(h) + firs(y - 60, '#14163f', 130, 1) + ground(y - 40, '#3a3e80', 20) + ground(y + 60, soil, 14) +
        at(x, foot, box(-230, -330, 900, 330, N) + path('M-270 -320L-60 -450H760V-320z', '#4a221b') + box(-120, -250, 250, 250, '#98563f') + line('M-120 0V-250H130V0M-120 -250L130 0M130 -250L-120 0', '#5a2a20', 13) + (tall ? '' : box(180, -230, 90, 80, G, 6) + line('M225 -230v80M180 -190h90', '#5a2a20', 9)));
    }
    case 'stable': {
      const y = tall ? 470 : 400;
      return planks(-900, y + 40, '#4a2925', 74) + line(`M${-FAR} ${tall ? 60 : 20}H${FAR}`, '#3b1f1c', 34) + line(`M${w / 2 - FAR} -900L${w / 2} -320L${w / 2 + FAR} -900`, '#3b1f1c', 30) +
        path(`M${w / 2 - 60} ${tall ? 120 : 30}h120v-90l-60 -50l-60 50z`, K) + (() => { const cy = tall ? 65 : -20; return path(`M${w / 2} ${cy - 44}l9 33l34 9l-34 9l-9 48l-9 -48l-34 -9l34 -9z`, G) + path(`M${w / 2 - 40} ${cy + 80}h80L${w / 2 + 330} ${h}H${w / 2 - 330}z`, G, 'opacity=".16"'); })() +
        ground(y, soil, 10) + each(Array.from({ length: 80 }, (_, i) => i), (i) => at(-900 + ((i * 331) % 3000), y + 40 + ((i * 97) % 380), line('M-14 4L14 -5', i % 2 ? '#b98232' : '#f0c878', 5), 1, (i * 47) % 90)) + oval(w / 2, tall ? 860 : 625, 500, 40, G, 'opacity=".35"');
    }
    default: {
      const y = tall ? 660 : 510;
      return stars(h) + at(w / 2, tall ? 262 : 252, angel(), 1.1) + firs(y, '#12143a', 130, 1) + ground(y, '#c5caf5', 30) + ground(y + 60, soil, 20);
    }
  }
}
