import { inside, type Boot, type Square } from './boot';
import { plate, UNIT } from './signs';

export interface Look {
  readonly style: 'car' | 'estate' | 'taxi' | 'ices' | 'hearse' | 'camper' | 'sleigh';
  readonly paint: string;
  readonly plate: string;
}
/** How much car there is round the boot, in squares. */
export const ROUND = { left: 0.75, right: 0.75, top: 1.35, bottom: 1.75 } as const;

const box = (x: number, y: number, w: number, h: number, round: number, fill: string, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${round}" fill="${fill}"${more}/>`;
/** The back of a car with its boot open. The boot's top left corner is at 0, 0. */
export function carArt(boot: Boot, look: Look): string {
  const [w, h] = [boot[0]!.length * UNIT, boot.length * UNIT];
  const all: Square[] = [];
  const glass: Square[] = [];
  boot.forEach((row, y) => [...row].forEach((each, x) => {
    if (inside(boot, x, y)) all.push([x, y]);
    if (each === 'o') glass.push([x, y]);
  }));
  const { style, paint } = look;
  const dots = all.map(([x, y]) => `<circle cx="${(x + 0.5) * UNIT}" cy="${(y + 0.5) * UNIT}" r="2" fill="#fff" opacity=".28"/>`).join('');
  const hold = plate(all, -5, '#fff', 11) + plate(all, -1.5, '#262b31', 9) + plate(glass, 1.5, '#5d8fae', 6) + dots;
  const number = box(w / 2 - 44, h + 17, 88, 21, 3, '#ffd100', ' stroke="#16181a" stroke-width="2"') + `<text x="${w / 2}" y="${h + 33.5}" font-size="15" font-weight="800" text-anchor="middle" fill="#16181a">${look.plate}</text>`;
  if (style === 'sleigh') {
    const line = `M-26 ${h * 0.1}Q-34 ${h + 30} 6 ${h + 30}H${w - 6}Q${w + 30} ${h + 30} ${w + 24} -14`;
    return (
      `<path d="${line}V-14H${w - 84}V${h * 0.42}H-26z" fill="${paint}" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>` +
      `<path d="M18 ${h + 30}V${h + 54}M${w - 18} ${h + 30}V${h + 54}M-34 ${h + 38}q0 18 20 18H${w + 14}q20 0 20-20" fill="none" stroke="#ffd100" stroke-width="7" stroke-linecap="round"/>` + hold + number
    );
  }
  const tall = style === 'camper' || style === 'ices';
  const roof = { car: 34, taxi: 34, estate: 26, hearse: 30, camper: 40, ices: 40, sleigh: 0 }[style];
  const lean = tall ? 0 : style === 'hearse' ? 6 : 14;
  const body = `M${-20 + lean} ${-roof + 18}q2-18 20-18H${w - lean}q18 0 20 18L${w + 26} ${h * 0.42}V${h + 34}q0 12-12 12H-14q-12 0-12-12V${h * 0.42}z`;
  const lamp = (x: number) => box(x, h + 6, 15, 30, 4, '#ff4a3d', ' stroke="#fff" stroke-width="2"') + box(x + 2, h + 24, 11, 9, 2, '#ffb000');
  const lid = `M${8 + lean} ${-roof - 2}L${-4 + lean} ${-roof - 18}H${w + 4 - lean}L${w - 8 - lean} ${-roof - 2}z`;
  const extra = {
    car: '', estate: `<path d="M16 ${-roof - 4}v-8M${w - 16} ${-roof - 4}v-8" stroke="#fff" stroke-width="4"/>`, sleigh: '',
    taxi: box(w / 2 - 34, -roof - 41, 68, 23, 6, '#ffd100', ' stroke="#16181a" stroke-width="3"') + `<text x="${w / 2}" y="${-roof - 24}" font-size="16" font-weight="800" text-anchor="middle" fill="#16181a">TAXI</text>`,
    ices: `<path d="M${w / 2 - 15} ${-roof - 34}l15 34 15-34z" fill="#d99a4e" stroke="#fff" stroke-width="2"/><path d="M${w / 2 - 18} ${-roof - 33}q-3-17 14-17 6-14 12 0 14 1 10 17z" fill="#fff"/>`,
    hearse: `<path d="M${w / 2 - 34} ${-roof - 18}h68M${w / 2 - 20} ${-roof - 18}v-19h40v19" stroke="#fff" stroke-width="3" fill="#101113"/>`,
    camper: box(20, -roof - 32, w - 40, 14, 5, '#f3ead6', ' stroke="#fff" stroke-width="2"') + `<path d="M36 ${-roof - 18}v-14M${w - 36} ${-roof - 18}v-14" stroke="#16181a" stroke-width="4"/>`,
  }[style];
  const stripe = tall ? `<path d="M-25 ${h * 0.62}V${h + 34}q0 11 11 11H${w + 14}q11 0 11-11V${h * 0.62}z" fill="#f3ead6"/>` : '';
  return (
    box(-14, h + 36, 34, 32, 7, '#16181a') + box(w - 20, h + 36, 34, 32, 7, '#16181a') +
    `<path d="${lid}" fill="${paint}" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>` + extra +
    `<path d="${body}" fill="${paint}" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>` + stripe +
    lamp(-20) + lamp(w + 5) + hold + number
  );
}
/** What comes down over the boot, drawn over everything in it. */
export function lidArt(boot: Boot, look: Look): string {
  const [w, h] = [boot[0]!.length * UNIT, boot.length * UNIT];
  if (look.style === 'sleigh') return `<path d="M-14 ${h * 0.45}Q${w / 2} ${h * 0.3} ${w + 8} ${h * 0.45}V${h + 2}H-14z" fill="#0a56a4" stroke="#fff" stroke-width="4"/><path d="M${w / 4} ${h * 0.4}V${h}M${w / 2} ${h * 0.38}V${h}M${(w * 3) / 4} ${h * 0.4}V${h}" stroke="#fff" stroke-width="3" stroke-dasharray="8 8"/>`;
  const rows = boot.filter((row) => row.includes('o')).length;
  const deep = rows * UNIT;
  return (
    `<rect x="-8" y="-8" width="${w + 16}" height="${h + 14}" rx="12" fill="${look.paint}" stroke="#fff" stroke-width="3"/>` +
    `<rect x="8" y="4" width="${w - 16}" height="${deep - 4}" rx="10" fill="#5d8fae" fill-opacity=".55" stroke="#fff" stroke-width="3"/>` +
    `<path d="M${w * 0.3} ${deep}l${w * 0.24} ${-deep * 0.42}" stroke="#16181a" stroke-width="4" stroke-linecap="round"/><rect x="${w / 2 - 22}" y="${deep + 14}" width="44" height="9" rx="4" fill="#fff"/>`
  );
}
