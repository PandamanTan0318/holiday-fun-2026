export type Hair =
  | 'none' | 'cloud' | 'bob' | 'long' | 'crop' | 'tufts' | 'perm' | 'mohawk' | 'flat' | 'curly' | 'plait' | 'bun' | 'short' | 'left' | 'right' | 'crown' | 'slick' | 'bunches' | 'beehive' | 'rug';
export interface Look {
  readonly skin: number;
  readonly head: 'round' | 'long' | 'square' | 'egg' | 'heart' | 'wide';
  readonly hair: Hair;
  readonly tint: string;
  readonly brows: 'arch' | 'straight' | 'soft' | 'bushy' | 'thin' | 'thick' | 'cross';
  readonly eyes: 'big' | 'small' | 'narrow' | 'lashes';
  readonly nose: 'button' | 'long' | 'small' | 'wide';
  readonly mouth: 'wide' | 'small' | 'smile' | 'gap' | 'flat' | 'lips';
  readonly beard?: 'moustache' | 'full' | 'goatee' | 'pencil' | undefined;
  readonly glasses?: 'round' | 'square' | 'half' | 'cat' | 'dark' | undefined;
  readonly top: 'frock' | 'roll' | 'collar' | 'bow' | 'cardigan' | 'boiler' | 'suit' | 'jumper' | 'stripes' | 'cape' | 'dots' | 'fur';
  readonly cloth: string;
  readonly trim: string;
  readonly extra?: 'earrings' | 'pearls' | 'scarf' | 'hoops' | 'trilby' | 'muffs' | 'topper' | undefined;
  readonly mole?: 'left' | 'right';
  readonly freckles?: boolean;
  readonly cheeks?: boolean;
  readonly old?: boolean;
  readonly short?: boolean;
  readonly child?: boolean;
}
/** From delighted to not. `fixed` is a smile that’s been on for a while. */
export type Mood = 'beam' | 'calm' | 'fixed' | 'worry' | 'hurt' | 'sing' | 'gasp';
export interface Party {
  readonly mood?: Mood;
  /** What they’ve got on for the occasion. */
  readonly hat?: number;
  readonly mask?: number;
  /** Turned away, so that there’s only the back of a head to go on. */
  readonly back?: boolean;
}

const SKINS = ['#f7d3bd', '#efbd99', '#dba277', '#c48958', '#a56a42', '#7f4c31', '#5e3726'] as const;
const DARKER = ['#e8b196', '#dc9e78', '#c2855b', '#a66e41', '#884f2f', '#643821', '#452517'] as const;
export const PAPER = ['#e94f64', '#f6b93b', '#36a3a8', '#7d5bb5', '#7cb342', '#ef7f3a'] as const;
const INK = '#2a1526';
const [CX, CY] = [120, 112];

const SIZES = { round: [57, 60, 0.62], long: [47, 70, 0.55], square: [54, 63, 0.92], egg: [50, 65, 0.42], heart: [55, 61, 0.24], wide: [65, 58, 0.78] } as const;

const circle = (x: number, y: number, r: number, fill: string, more = ''): string => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`;
const oval = (x: number, y: number, rx: number, ry: number, fill: string, more = ''): string => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;
const shape = (d: string, fill: string, more = ''): string => `<path d="${d}" fill="${fill}" ${more}/>`;
const line = (d: string, stroke: string, width: number, more = ''): string => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const both = (draw: (side: -1 | 1) => string): string => draw(-1) + draw(1);

function skull(w: number, h: number, jaw: number): string {
  return `M${CX - w} ${CY}C${CX - w} ${CY - h * 0.72} ${CX - w * 0.62} ${CY - h} ${CX} ${CY - h}S${CX + w} ${CY - h * 0.72} ${CX + w} ${CY}C${CX + w} ${CY + h * 0.62} ${CX + w * jaw} ${CY + h} ${CX} ${CY + h}S${CX - w} ${CY + h * 0.62} ${CX - w} ${CY}Z`;
}
/** A lighter or darker version of a colour. */
export function shift(colour: string, by: number): string {
  const parts = [1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16));
  return `#${parts.map((part) => Math.round(by > 0 ? part + (255 - part) * by : part * (1 + by)).toString(16).padStart(2, '0')).join('')}`;
}

/** What goes behind the head, and what goes in front of it. */
function hair(kind: Hair, tint: string, w: number, h: number): [string, string] {
  const top = CY - h;
  const dark = shift(tint, -0.22);
  const cap = (down: number): string => `M${CX - w - 3} ${CY + down}C${CX - w - 6} ${top + 8} ${CX - w * 0.6} ${top - 9} ${CX} ${top - 9}S${CX + w + 6} ${top + 8} ${CX + w + 3} ${CY + down}`;
  switch (kind) {
    case 'none':
      return ['', line(`M${CX - 20} ${top + 13}Q${CX - 4} ${top + 5} ${CX + 12} ${top + 9}`, '#fff', 5, 'opacity=".35"')];
    case 'cloud': {
      const puffs = [[-62, 26, 25], [-70, -8, 28], [-52, -42, 30], [-18, -62, 32], [22, -62, 32], [54, -40, 30], [70, -6, 28], [62, 28, 25]] as const;
      return [puffs.map(([x, y, r]) => circle(CX + x, CY + y, r + 3, tint)).join('') + circle(CX, CY - 20, 62, tint), [[-34, -47, 19], [-6, -55, 20], [24, -50, 19]].map(([x, y, r]) => circle(CX + x!, CY + y!, r!, tint)).join('') + line(`M${CX - 44} ${CY - 58}q10 -16 26 -12M${CX + 18} ${CY - 74}q18 -4 26 12`, dark, 4)];
    }
    case 'bob':
      return [shape(`${cap(52)}Q${CX} ${CY + 66} ${CX - w - 3} ${CY + 52}Z`, tint), shape(`${cap(-6)}Q${CX + w * 0.7} ${CY - 26} ${CX + 8} ${CY - 28}Q${CX - w * 0.7} ${CY - 26} ${CX - w - 3} ${CY - 6}Z`, tint) + line(`M${CX - 22} ${top + 5}q-14 7 -17 22`, shift(tint, 0.25), 4)];
    case 'long':
      return [shape(`${cap(84)}Q${CX + w - 14} ${CY + 104} ${CX} ${CY + 86}Q${CX - w + 14} ${CY + 104} ${CX - w - 3} ${CY + 84}Z`, tint), shape(`${cap(-2)}Q${CX + w - 4} ${CY - 34} ${CX - 12} ${top + 10}Q${CX - w + 2} ${CY - 34} ${CX - w - 3} ${CY - 2}Z`, tint) + line(`M${CX + 14} ${top + 4}q18 8 24 26`, shift(tint, 0.25), 4)];
    case 'crop':
      return ['', shape(`${cap(-14)}Q${CX + w - 4} ${CY - 36} ${CX + w - 18} ${CY - 34}L${CX + 20} ${CY - 40}L${CX - 6} ${CY - 32}L${CX - w + 16} ${CY - 38}Q${CX - w + 2} ${CY - 32} ${CX - w - 3} ${CY - 14}Z`, tint)];
    case 'tufts':
      return [both((side) => circle(CX + side * (w - 1), CY - 12, 17, tint) + circle(CX + side * (w + 5), CY + 5, 14, tint)), line(`M${CX - 14} ${top + 12}Q${CX + 2} ${top + 5} ${CX + 18} ${top + 11}`, '#fff', 5, 'opacity=".3"')];
    case 'perm': {
      const curls = Array.from({ length: 11 }, (_, i) => {
        const angle = Math.PI * (0.94 + (i / 10) * 1.12);
        return circle(Math.round(CX + Math.cos(angle) * (w + 7)), Math.round(CY - 6 + Math.sin(angle) * (h + 4)), 16, i % 2 ? tint : shift(tint, 0.12));
      }).join('');
      return [curls, [-30, -10, 10, 30].map((x, i) => circle(CX + x, top + 14 - (i % 3 ? 5 : 0), 14, i % 2 ? tint : shift(tint, 0.12))).join('')];
    }
    case 'mohawk':
      return [shape(`M${CX - 17} ${CY - 34}L${CX - 27} ${top - 22}L${CX - 11} ${top - 14}L${CX} ${top - 38}L${CX + 11} ${top - 14}L${CX + 27} ${top - 22}L${CX + 17} ${CY - 34}Z`, tint), shape(`M${CX - 14} ${top + 22}L${CX - 11} ${top - 6}H${CX + 11}L${CX + 14} ${top + 22}Q${CX} ${top + 12} ${CX - 14} ${top + 22}Z`, dark)];
    case 'flat':
      return ['', shape(`M${CX - w - 3} ${CY - 12}L${CX - w - 1} ${top - 14}Q${CX - w} ${top - 23} ${CX - w + 11} ${top - 23}H${CX + w - 11}Q${CX + w} ${top - 23} ${CX + w + 1} ${top - 14}L${CX + w + 3} ${CY - 12}L${CX + w - 7} ${CY - 32}Q${CX} ${CY - 40} ${CX - w + 7} ${CY - 32}Z`, tint) + line(`M${CX - w + 12} ${top - 13}H${CX + 4}`, shift(tint, 0.2), 4)];
    case 'curly':
      return [[-1, 1].map((side) => circle(CX + side * (w + 1), CY - 26, 17, tint)).join(''), [[-40, 20], [-24, 5], [-4, -2], [17, 2], [35, 14], [-32, 26], [-10, 18], [12, 19], [32, 28]].map(([x, y], i) => circle(CX + x!, top + y!, 16, i % 2 ? tint : shift(tint, 0.1))).join('') + line(`M${CX - 30} ${top + 6}q4 -10 13 -7M${CX + 10} ${top + 2}q8 -8 15 0`, dark, 3)];
    case 'plait':
      return [shape(`${cap(20)}Z`, tint) + [0, 1, 2, 3, 4].map((i) => oval(CX + w + 10 - i * 1.5, CY + 26 + i * 25, 15 - i * 1.4, 16, i % 2 ? tint : shift(tint, 0.13))).join('') + circle(CX + w + 3, CY + 146, 8, '#e33f4f'), shape(`${cap(4)}Q${CX + w - 4} ${CY - 30} ${CX} ${top + 12}Q${CX - w + 4} ${CY - 30} ${CX - w - 3} ${CY + 4}Z`, tint)];
    case 'bun':
      return [circle(CX, top - 17, 25, tint) + line(`M${CX - 13} ${top - 23}q13 -13 26 0`, shift(tint, 0.2), 4), shape(`${cap(-4)}Q${CX + w - 4} ${CY - 38} ${CX} ${top + 14}Q${CX - w + 4} ${CY - 38} ${CX - w - 3} ${CY - 4}Z`, tint)];
    case 'short':
      return ['', shape(`${cap(-16)}Q${CX + w - 1} ${CY - 33} ${CX + w - 13} ${CY - 39}Q${CX + 4} ${CY - 30} ${CX - w + 15} ${CY - 42}Q${CX - w + 1} ${CY - 34} ${CX - w - 3} ${CY - 16}Z`, tint)];
    case 'left':
    case 'right': {
      const s = kind === 'left' ? 1 : -1;
      const at = (x: number): number => CX + s * x;
      return ['', shape(`M${at(-w - 3)} ${CY - 6}Q${at(-w - 7)} ${top - 2} ${at(-24)} ${top - 7}Q${at(w * 0.7)} ${top - 24} ${at(w + 7)} ${CY - 34}Q${at(w + 8)} ${CY - 18} ${at(w + 3)} ${CY - 6}Q${at(w - 1)} ${CY - 28} ${at(w - 12)} ${CY - 32}Q${at(4)} ${CY - 26} ${at(-26)} ${top + 9}Q${at(-w + 5)} ${CY - 34} ${at(-w - 3)} ${CY - 6}Z`, tint) + line(`M${at(-24)} ${top - 4}Q${at(10)} ${CY - 46} ${at(w - 8)} ${CY - 42}`, dark, 3)];
    }
    case 'crown':
      return ['', shape(`${cap(-6)}Q${CX + w - 6} ${CY - 34} ${CX} ${top + 14}Q${CX - w + 6} ${CY - 34} ${CX - w - 3} ${CY - 6}Z`, tint) + Array.from({ length: 8 }, (_, i) => { const t = (i / 7) * 2 - 1; return oval(CX + t * (w - 2), top + 4 + t * t * 22, 13, 9, i % 2 ? tint : shift(tint, -0.12), `transform="rotate(${t * 46 + 18} ${CX + t * (w - 2)} ${top + 4 + t * t * 22})"`); }).join('')];
    case 'slick':
      return ['', shape(`${cap(-4)}Q${CX + w} ${CY - 34} ${CX + w - 15} ${CY - 41}L${CX} ${CY - 24}L${CX - w + 15} ${CY - 41}Q${CX - w} ${CY - 34} ${CX - w - 3} ${CY - 4}Z`, tint) + line(`M${CX - 10} ${top + 2}Q${CX - 26} ${top + 8} ${CX - 32} ${top + 22}`, shift(tint, 0.35), 4)];
    case 'bunches':
      return [both((side) => circle(CX + side * (w + 21), CY - 34, 25, tint) + circle(CX + side * (w + 4), CY - 32, 8, '#ffd23f')), shape(`${cap(-14)}Q${CX + w - 4} ${CY - 38} ${CX} ${top + 13}Q${CX - w + 4} ${CY - 38} ${CX - w - 3} ${CY - 14}Z`, tint) + line(`M${CX} ${top - 7}V${top + 12}`, shift(tint, 0.3), 2)];
    case 'beehive':
      return [shape(`M${CX - w - 6} ${CY + 14}Q${CX - w - 22} ${top - 70} ${CX} ${top - 74}Q${CX + w + 22} ${top - 70} ${CX + w + 6} ${CY + 14}Z`, tint) + line(`M${CX - w + 4} ${top - 34}Q${CX} ${top - 16} ${CX + w - 4} ${top - 34}M${CX - w - 2} ${top - 8}Q${CX} ${top + 8} ${CX + w + 2} ${top - 8}M${CX - 30} ${top - 57}Q${CX} ${top - 45} ${CX + 30} ${top - 57}`, dark, 4), shape(`${cap(-8)}Q${CX + w - 2} ${CY - 40} ${CX - 16} ${top + 8}Q${CX - w + 2} ${CY - 38} ${CX - w - 3} ${CY - 8}Z`, tint)];
    default:
      // A rug. Nobody’s said anything.
      return ['', `<g transform="rotate(-9 ${CX} ${top})">${shape(`M${CX - 43} ${top + 17}Q${CX - 48} ${top - 17} ${CX} ${top - 18}T${CX + 45} ${top + 13}L${CX + 32} ${top + 22}L${CX + 17} ${top + 12}L${CX} ${top + 23}L${CX - 17} ${top + 13}L${CX - 30} ${top + 24}Z`, tint)}</g>`];
  }
}

function clothes({ top, cloth, trim, extra }: Look, w: number): string {
  const wide = 66 + w * 0.42;
  const dark = shift(cloth, -0.2);
  const body = `M${CX - wide} 290Q${CX - wide} 206 ${CX - 32} 190Q${CX} 208 ${CX + 32} 190Q${CX + wide} 206 ${CX + wide} 290Z`;
  const plain = shape(body, cloth);
  const sleeves = line(`M${CX - wide + 25} 290V250M${CX + wide - 25} 290V250`, dark, 4);
  let made: string;
  switch (top) {
    case 'frock':
      made = plain + shape(`M${CX - 30} 191L${CX} 238L${CX + 30} 191Q${CX} 207 ${CX - 30} 191Z`, '#0000') + line(`M${CX - 34} 191L${CX} 240L${CX + 34} 191`, trim, 8) + sleeves;
      break;
    case 'roll':
      made = plain + shape(`M${CX - 30} 172H${CX + 30}V201Q${CX} 214 ${CX - 30} 201Z`, shift(cloth, 0.1)) + line(`M${CX - 29} 187Q${CX} 198 ${CX + 29} 187`, dark, 3) + sleeves;
      break;
    case 'collar':
      made = plain + shape(`M${CX - 31} 187L${CX} 214L${CX - 28} 230L${CX - 47} 199Z`, trim) + shape(`M${CX + 31} 187L${CX} 214L${CX + 28} 230L${CX + 47} 199Z`, trim) + circle(CX, 246, 4, trim) + circle(CX, 270, 4, trim) + sleeves;
      break;
    case 'bow':
      made = plain + shape(`M${CX - 28} 190L${CX} 290L${CX + 28} 190Q${CX} 206 ${CX - 28} 190Z`, '#fff8ea') + shape(`M${CX} 209L${CX - 29} 194V226ZM${CX} 209L${CX + 29} 194V226Z`, trim, `stroke="${trim}" stroke-width="5" stroke-linejoin="round"`) + circle(CX, 210, 7, shift(trim, -0.2)) + sleeves;
      break;
    case 'cardigan':
      made = shape(body, trim) + shape(`M${CX - wide} 290Q${CX - wide} 206 ${CX - 34} 190Q${CX - 28} 240 ${CX - 10} 290ZM${CX + wide} 290Q${CX + wide} 206 ${CX + 34} 190Q${CX + 28} 240 ${CX + 10} 290Z`, cloth) + circle(CX + 20, 246, 4, trim) + circle(CX + 14, 270, 4, trim) + sleeves;
      break;
    case 'boiler':
      made = plain + shape(`M${CX - 30} 188L${CX - 6} 218L${CX - 34} 222ZM${CX + 30} 188L${CX + 6} 218L${CX + 34} 222Z`, dark) + line(`M${CX} 216V290`, trim, 4, 'stroke-dasharray="2 6"') + `<rect x="${CX + 22}" y="240" width="28" height="24" rx="4" fill="${dark}"/>` + line(`M${CX + 30} 236V248M${CX + 38} 236V248`, trim, 4) + sleeves;
      break;
    case 'suit':
      made = plain + shape(`M${CX - 28} 190L${CX} 272L${CX + 28} 190Q${CX} 206 ${CX - 28} 190Z`, trim) + shape(`M${CX - 7} 206H${CX + 7}L${CX + 11} 258L${CX} 270L${CX - 11} 258Z`, '#b3323f') + shape(`M${CX - 34} 189L${CX - 5} 272L${CX - 50} 238ZM${CX + 34} 189L${CX + 5} 272L${CX + 50} 238Z`, dark) + sleeves;
      break;
    case 'stripes':
      made = `<clipPath id="tee"><path d="${body}"/></clipPath>${plain}<g clip-path="url(#tee)">${[214, 236, 258, 280].map((y) => `<path d="M10 ${y}Q120 ${y + 14} 230 ${y}" stroke="${trim}" stroke-width="10" fill="none"/>`).join('')}</g>`;
      break;
    case 'cape':
      made = shape(`M${CX - wide - 12} 290Q${CX - wide} 200 ${CX - 50} 168L${CX - 24} 200H${CX + 24}L${CX + 50} 168Q${CX + wide} 200 ${CX + wide + 12} 290Z`, cloth) + shape(`M${CX - 30} 192L${CX} 290L${CX + 30} 192Q${CX} 206 ${CX - 30} 192Z`, '#fff8ea') + line(`M${CX - 26} 204Q${CX} 222 ${CX + 26} 204`, trim, 6) + circle(CX, 214, 7, trim);
      break;
    case 'dots':
      made = plain + [[-56, 230], [-30, 252], [-62, 270], [0, 232], [30, 252], [56, 230], [62, 270], [0, 274]].map(([x, y]) => circle(CX + x!, y!, 8, trim)).join('') + line(`M${CX - 32} 193Q${CX} 212 ${CX + 32} 193`, trim, 7);
      break;
    case 'fur':
      made = plain + [[-62, 228], [-40, 250], [-66, 268], [-20, 272], [22, 262], [44, 236], [66, 262], [40, 280], [70, 230]].map(([x, y], i) => oval(CX + x!, y!, 8, 5.5, trim, `transform="rotate(${i * 40} ${CX + x!} ${y!})"`)).join('') + shape(`M${CX - 42} 182Q${CX - 58} 214 ${CX - 18} 252Q${CX} 262 ${CX + 18} 252Q${CX + 58} 214 ${CX + 42} 182Q${CX + 22} 226 ${CX} 230Q${CX - 22} 226 ${CX - 42} 182Z`, shift(cloth, 0.25));
      break;
    default:
      made = plain + shape(`M${CX - 34} 188Q${CX} 208 ${CX + 34} 188L${CX + 30} 201Q${CX} 220 ${CX - 30} 201Z`, trim) + line(`M${CX - 40} 246h16l8 -9 8 18 8 -18 8 18 8 -18 8 9h16`, trim, 4) + sleeves;
  }
  if (extra === 'pearls') made += [-28, -20, -11, 0, 11, 20, 28].map((x) => circle(CX + x, 210 - (x * x) / 45, 6.5, '#fffaf0', 'stroke="#d8cbb8" stroke-width="1.5"')).join('');
  if (extra === 'scarf') made += shape(`M${CX - 38} 176Q${CX} 200 ${CX + 38} 176L${CX + 42} 199Q${CX} 224 ${CX - 42} 199Z`, '#d9483b') + shape(`M${CX + 12} 207L${CX + 38} 200L${CX + 44} 268L${CX + 19} 272Z`, '#c03a30');
  return made;
}

function eyes(look: Look, mood: Mood, y: number, apart: number, skin: string): string {
  const { eyes: kind, tint } = look;
  if (mood === 'beam') return both((side) => line(`M${CX + side * apart - 10} ${y + 3}q10 -12 20 0`, INK, 5));
  const big = kind === 'big' || kind === 'lashes' || mood === 'gasp';
  const [rx, ry] = kind === 'narrow' ? [11, 6.5] : big ? [12, 12] : [9, 9];
  const look2 = mood === 'worry' ? 3 : mood === 'hurt' ? 0 : 0;
  return both((side) => {
    const x = CX + side * apart;
    const lid = mood === 'fixed' || kind === 'narrow' ? shape(`M${x - rx - 2} ${y - ry - 2}h${rx * 2 + 4}v${ry * 0.85}h-${rx * 2 + 4}z`, skin) + line(`M${x - rx} ${y - ry * 0.95 + ry * 0.75}h${rx * 2}`, INK, 3) : '';
    const lash = kind === 'lashes' ? line(`M${x + side * rx} ${y - 5}l${side * 8} -6M${x + side * (rx - 4)} ${y - 10}l${side * 6} -8`, INK, 3) + line(`M${x - rx - 2} ${y - 11}q${rx + 2} -8 ${rx * 2 + 4} 0`, '#4f8f9b', 5) : '';
    const wet = mood === 'hurt' ? shape(`M${x} ${y + ry + 2}q6 9 0 12q-6 -3 0 -12`, '#8fd3ef') : '';
    return `<g class="eye">${oval(x, y, rx, ry, '#fffdf8')}${circle(x + look2, y + (mood === 'hurt' ? 2 : 0), big ? 6.5 : 5, kind === 'small' ? INK : shift(tint, -0.55))}${circle(x + look2 + 2, y - 2, 1.8, '#fff')}${lid}${lash}</g>${wet}`;
  });
}
function brows({ brows: kind, tint, old }: Look, mood: Mood, y: number, apart: number): string {
  const width = { arch: 5, straight: 6, soft: 5, bushy: 12, thin: 3, thick: 9, cross: 7 }[kind];
  const colour = old && kind !== 'thin' ? '#cfc9c4' : tint === '#efdca8' ? '#c9ac62' : shift(tint, -0.18);
  const lift = mood === 'gasp' ? -9 : mood === 'beam' ? -5 : mood === 'sing' ? -4 : 0;
  // Inner ends go up with worry, and down when cross.
  const inner = mood === 'worry' || mood === 'hurt' ? -8 : kind === 'cross' ? 7 : 0;
  return both((side) => {
    const x = CX + side * apart;
    const bend = kind === 'arch' || kind === 'thin' ? -9 : kind === 'soft' ? -5 : -1;
    return line(`M${x - side * 13} ${y + lift + inner}Q${x} ${y + lift + bend + inner / 2} ${x + side * 14} ${y + lift + (inner < 0 ? 3 : 0)}`, colour, width);
  });
}
function mouths({ mouth: kind }: Look, mood: Mood, y: number, skin: string): string {
  const w = { wide: 27, small: 14, smile: 21, gap: 22, flat: 18, lips: 19 }[kind];
  const lip = kind === 'lips' ? '#c22f4c' : INK;
  if (mood === 'sing') return oval(CX, y + 3, w * 0.55, 13, '#4a1526', kind === 'lips' ? `stroke="${lip}" stroke-width="5"` : '') + oval(CX, y + 11, w * 0.34, 5, '#e2606d');
  if (mood === 'gasp') return oval(CX, y + 4, 8, 10, '#4a1526');
  if (mood === 'hurt') return line(`M${CX - w * 0.6} ${y + 7}Q${CX} ${y - 6} ${CX + w * 0.6} ${y + 7}`, lip, 5);
  if (mood === 'worry') return line(`M${CX - w * 0.7} ${y + 3}q${w * 0.35} -7 ${w * 0.7} 0t${w * 0.7} 0`, lip, 5);
  if (mood === 'beam' || (mood === 'calm' && (kind === 'gap' || kind === 'wide'))) {
    const deep = mood === 'beam' ? 21 : 14;
    const teeth = `M${CX - w + 4} ${y - 3}Q${CX} ${y + 3} ${CX + w - 4} ${y - 3}L${CX + w - 9} ${y + 4}Q${CX} ${y + 9} ${CX - w + 9} ${y + 4}Z`;
    return shape(`M${CX - w} ${y - 5}Q${CX} ${y + 3} ${CX + w} ${y - 5}Q${CX + w * 0.75} ${y + deep} ${CX} ${y + deep}T${CX - w} ${y - 5}Z`, '#4a1526', kind === 'lips' ? `stroke="${lip}" stroke-width="4"` : '') + shape(teeth, '#fffdf8') + (kind === 'gap' ? `<rect x="${CX - 3}" y="${y - 1}" width="6" height="8" fill="#4a1526"/>` : '');
  }
  if (mood === 'fixed') return `<rect x="${CX - w * 0.8}" y="${y - 5}" width="${w * 1.6}" height="11" rx="5" fill="#fffdf8" stroke="${lip}" stroke-width="3.5"/>` + line(`M${CX - w * 0.4} ${y - 4}v9M${CX} ${y - 4}v9M${CX + w * 0.4} ${y - 4}v9`, shift(skin, -0.2), 1.5);
  if (kind === 'flat') return line(`M${CX - w * 0.7} ${y}H${CX + w * 0.7}`, lip, 5);
  if (kind === 'lips') return shape(`M${CX - w} ${y - 2}Q${CX - 8} ${y - 10} ${CX} ${y - 5}Q${CX + 8} ${y - 10} ${CX + w} ${y - 2}Q${CX} ${y + 15} ${CX - w} ${y - 2}Z`, lip) + line(`M${CX - w + 3} ${y - 2}Q${CX} ${y + 4} ${CX + w - 3} ${y - 2}`, '#7d1730', 2);
  return line(`M${CX - w * 0.8} ${y - 3}Q${CX} ${y + 11} ${CX + w * 0.8} ${y - 3}`, lip, 5);
}
function noses(kind: Look['nose'], y: number, dark: string): string {
  if (kind === 'button') return circle(CX, y + 2, 9, dark) + circle(CX - 3, y - 1, 2.5, '#fff', 'opacity=".5"');
  if (kind === 'wide') return shape(`M${CX - 17} ${y + 6}Q${CX - 15} ${y - 5} ${CX - 5} ${y - 6}V${y - 22}H${CX + 5}V${y - 6}Q${CX + 15} ${y - 5} ${CX + 17} ${y + 6}Q${CX} ${y + 14} ${CX - 17} ${y + 6}Z`, dark);
  if (kind === 'long') return shape(`M${CX - 3} ${y - 30}H${CX + 5}L${CX + 14} ${y + 7}Q${CX + 2} ${y + 15} ${CX - 8} ${y + 7}Z`, dark);
  return shape(`M${CX - 2} ${y - 14}L${CX + 9} ${y + 4}Q${CX} ${y + 10} ${CX - 7} ${y + 4}Z`, dark);
}
function beards(kind: Look['beard'], tint: string, w: number, h: number, jaw: number, y: number): [string, string] {
  if (kind === 'moustache') return ['', shape(`M${CX} ${y - 14}Q${CX - 16} ${y - 22} ${CX - 30} ${y - 4}Q${CX - 17} ${y - 1} ${CX} ${y - 7}Q${CX + 17} ${y - 1} ${CX + 30} ${y - 4}Q${CX + 16} ${y - 22} ${CX} ${y - 14}Z`, tint)];
  if (kind === 'pencil') return ['', line(`M${CX - 20} ${y - 8}Q${CX - 8} ${y - 15} ${CX - 2} ${y - 12}M${CX + 20} ${y - 8}Q${CX + 8} ${y - 15} ${CX + 2} ${y - 12}`, INK, 4)];
  if (kind === 'goatee') return [shape(`M${CX - 17} ${y + 6}Q${CX - 14} ${CY + h + 24} ${CX} ${CY + h + 30}Q${CX + 14} ${CY + h + 24} ${CX + 17} ${y + 6}Q${CX} ${y + 26} ${CX - 17} ${y + 6}Z`, tint), line(`M${CX - 17} ${y - 8}Q${CX - 6} ${y - 14} ${CX} ${y - 11}Q${CX + 6} ${y - 14} ${CX + 17} ${y - 8}`, tint, 5)];
  if (kind === 'full') return [shape(`M${CX - w - 2} ${CY - 4}Q${CX - w - 4} ${CY + h * 0.8} ${CX - w * jaw * 0.7} ${CY + h + 10}Q${CX} ${CY + h + 28} ${CX + w * jaw * 0.7} ${CY + h + 10}Q${CX + w + 4} ${CY + h * 0.8} ${CX + w + 2} ${CY - 4}Q${CX + w - 8} ${y - 16} ${CX} ${y - 16}T${CX - w - 2} ${CY - 4}Z`, tint), ''];
  return ['', ''];
}
function specs(kind: Look['glasses'], y: number, apart: number): string {
  if (!kind) return '';
  const frame = kind === 'round' ? '#f2b632' : kind === 'cat' ? '#d8335f' : INK;
  const fill = kind === 'dark' ? '#1b1522' : '#ffffff';
  const see = kind === 'dark' ? 1 : 0.2;
  const lens = (side: -1 | 1): string => {
    const x = CX + side * apart;
    const style = `stroke="${frame}" stroke-width="5" fill-opacity="${see}"`;
    if (kind === 'round') return circle(x, y, 20, fill, style);
    if (kind === 'half') return shape(`M${x - 18} ${y + 6}H${x + 18}Q${x + 17} ${y + 23} ${x} ${y + 23}T${x - 18} ${y + 6}Z`, fill, style);
    if (kind === 'cat') return shape(`M${x - side * 17} ${y - 8}Q${x} ${y - 13} ${x + side * 25} ${y - 21}Q${x + side * 23} ${y + 16} ${x} ${y + 15}T${x - side * 17} ${y - 8}Z`, fill, style);
    return `<rect x="${x - 19}" y="${y - 14}" width="38" height="29" rx="6" fill="${fill}" ${style}/>`;
  };
  const bridge = kind === 'half' ? y + 8 : y - 3;
  return both(lens) + line(`M${CX - apart + 19} ${bridge}Q${CX} ${bridge - 6} ${CX + apart - 19} ${bridge}`, frame, 5);
}
function hats(look: Look, w: number, h: number): string {
  const top = CY - h;
  if (look.extra === 'trilby') return shape(`M${CX - 40} ${top + 16}L${CX - 36} ${top - 32}Q${CX - 14} ${top - 44} ${CX} ${top - 33}Q${CX + 14} ${top - 44} ${CX + 36} ${top - 32}L${CX + 40} ${top + 16}Z`, '#6b5a4c') + shape(`M${CX - 41} ${top}H${CX + 41}V${top + 14}H${CX - 41}Z`, '#2e2622') + shape(`M${CX - w - 24} ${top + 22}Q${CX} ${top - 2} ${CX + w + 24} ${top + 22}Q${CX} ${top + 26} ${CX - w - 24} ${top + 22}Z`, '#5a4a3e');
  if (look.extra === 'topper') return shape(`M${CX - 38} ${top + 12}L${CX - 44} ${top - 58}Q${CX} ${top - 67} ${CX + 44} ${top - 58}L${CX + 38} ${top + 12}Z`, '#251d2e') + shape(`M${CX - 39} ${top - 8}H${CX + 39}V${top + 9}H${CX - 39}Z`, look.trim) + oval(CX, top + 13, w + 19, 9, '#1a1422');
  if (look.extra === 'muffs') return line(`M${CX - w - 4} ${CY - 6}Q${CX - w - 8} ${top - 21} ${CX} ${top - 21}T${CX + w + 4} ${CY - 6}`, '#e94f64', 8) + both((side) => circle(CX + side * (w + 5), CY + 2, 20, '#f2899a') + circle(CX + side * (w + 5), CY + 2, 12, '#e94f64'));
  return '';
}
const HIGH: Partial<Record<Hair, number>> = { beehive: 66, flat: 16, bun: 30, cloud: 26, mohawk: 18, perm: 8, curly: 8 };
function paperHat(which: number, w: number, h: number, kind: Hair): string {
  const top = CY - h + 14 - (HIGH[kind] ?? 0) * 0.8;
  const colour = PAPER[which % PAPER.length]!;
  const other = PAPER[(which + 2) % PAPER.length]!;
  if (which % 2) return shape(`M${CX - w * 0.86} ${top}L${CX - w * 0.98} ${top - 38}L${CX - w * 0.5} ${top - 20}L${CX} ${top - 50}L${CX + w * 0.5} ${top - 20}L${CX + w * 0.98} ${top - 38}L${CX + w * 0.86} ${top}Q${CX} ${top - 12} ${CX - w * 0.86} ${top}Z`, colour) + line(`M${CX - w * 0.86} ${top - 7}Q${CX} ${top - 20} ${CX + w * 0.86} ${top - 7}`, shift(colour, 0.4), 4);
  return `<g transform="rotate(${which % 4 ? 11 : -11} ${CX} ${top})">${shape(`M${CX - 31} ${top}L${CX} ${top - 74}L${CX + 31} ${top}Q${CX} ${top + 11} ${CX - 31} ${top}Z`, colour)}${circle(CX - 6, top - 14, 6, other)}${circle(CX + 9, top - 27, 5, other)}${circle(CX - 1, top - 46, 4, other)}${circle(CX, top - 76, 9, other)}</g>`;
}
function eyeMask(which: number, y: number, w: number): string {
  const colour = PAPER[which % PAPER.length]!;
  const holes = both((side) => oval(CX + side * 23, y, 13, 10, '#000'));
  const wing = which % 3 === 0 ? 34 : which % 3 === 1 ? 14 : 24;
  const d = `M${CX} ${y - 14}Q${CX + w * 0.6} ${y - 34} ${CX + w + 12} ${y - wing}Q${CX + w + 6} ${y + 20} ${CX + 26} ${y + 24}Q${CX + 8} ${y + 22} ${CX} ${y + 10}Q${CX - 8} ${y + 22} ${CX - 26} ${y + 24}Q${CX - w - 6} ${y + 20} ${CX - w - 12} ${y - wing}Q${CX - w * 0.6} ${y - 34} ${CX} ${y - 14}Z`;
  return `<mask id="holes"><rect width="240" height="290" fill="#fff"/>${holes}</mask><g mask="url(#holes)">${shape(d, colour)}${line(d, shift(colour, 0.45), 4)}${both((side) => circle(CX + side * (w - 8), y - 4, 5, '#ffe9a8') + circle(CX + side * (w + 1), y - 15, 4, '#ffe9a8'))}</g>${which % 3 === 0 ? both((side) => line(`M${CX + side * (w + 6)} ${y - 30}q${side * 12} -20 ${side * 5} -44`, PAPER[(which + 1) % PAPER.length]!, 9)) : ''}`;
}

/** Somebody from the chest up, as the inside of an SVG 240 wide and 290 high. */
export function bust(look: Look, { mood = 'calm', hat, mask, back }: Party = {}): string {
  const [w, h, jaw] = SIZES[look.head];
  const skin = SKINS[look.skin]!;
  const dark = DARKER[look.skin]!;
  const [behind, front] = hair(look.hair, look.tint, w, h);
  const apart = w * 0.43;
  const eyeY = CY + 2;
  const mouthY = CY + h * 0.56;
  const neck = `<rect x="${CX - 21}" y="150" width="42" height="54" rx="16" fill="${dark}"/>`;
  const ears = both((side) => oval(CX + side * w, CY + 6, 10, 15, skin) + oval(CX + side * w, CY + 7, 5, 9, dark));
  const rings = look.extra === 'earrings' ? both((side) => circle(CX + side * (w + 1), CY + 28, 7, '#ffd34d')) : look.extra === 'hoops' ? both((side) => circle(CX + side * (w + 2), CY + 34, 13, 'none', 'stroke="#f0b92e" stroke-width="5"')) : '';
  let head: string;
  if (back) {
    const colour = look.hair === 'none' ? skin : look.tint;
    head = ears + shape(skull(w, h, jaw), colour) + (look.hair === 'none' ? '' : line(`M${CX - 18} ${CY + 28}q18 10 36 0M${CX - 24} ${CY - 20}q24 12 48 0`, shift(look.tint, -0.2), 4)) + front.replace(/<path[^>]*fill="none"[^>]*\/>/g, '');
    head += rings + hats(look, w, h);
  } else {
    const [under, over] = beards(look.beard, look.old || look.tint === '#f3eee6' ? '#f3eee6' : look.tint, w, h, jaw, mouthY);
    head = ears + shape(skull(w, h, jaw), skin);
    // One side of every face is out of the lamplight.
    head += `<clipPath id="skull"><path d="${skull(w, h, jaw)}"/></clipPath><g clip-path="url(#skull)">${oval(CX + w * 0.95, CY + 14, w * 0.62, h * 1.1, dark, 'opacity=".34"')}</g>`;
    if (look.cheeks) head += both((side) => circle(CX + side * w * 0.6, CY + h * 0.36, 11, '#e8566a', 'opacity=".38"'));
    if (look.freckles) head += [[-32, 24], [-24, 30], [-38, 32], [32, 24], [24, 30], [38, 32], [-4, 20], [6, 22]].map(([x, y]) => circle(CX + x!, CY + y!, 2.4, dark)).join('');
    if (look.old) head += line(`M${CX - w + 11} ${CY + 24}q5 5 10 3M${CX + w - 11} ${CY + 24}q-5 5 -10 3M${CX - 15} ${CY - h * 0.56}q15 -5 30 0`, dark, 3);
    head += under + noses(look.nose, CY + h * 0.24, dark) + mouths(look, mood, mouthY, skin) + over;
    head += eyes(look, mood, eyeY, apart, skin) + brows(look, mood, eyeY - 21, apart);
    if (look.mole) head += circle(CX + (look.mole === 'left' ? -1 : 1) * w * 0.56, CY + h * 0.44, 5, '#4a2418');
    head += front + rings + (mask === undefined ? specs(look.glasses, eyeY, apart) : '') + hats(look, w, h);
    if (mask !== undefined) head += eyeMask(mask, eyeY, w);
  }
  if (hat !== undefined && !(look.extra === 'trilby' || look.extra === 'topper')) head += paperHat(hat, w, h, look.hair);
  const size = look.child ? 'translate(34 82) scale(.72)' : look.short ? 'translate(14 40) scale(.88)' : look.hair === 'beehive' || look.extra === 'topper' ? 'translate(9 26) scale(.925)' : 'translate(0 6)';
  // A plait hangs down in front. Everybody else’s goes behind.
  const plaited = look.hair === 'plait';
  return `<g transform="${size}">${plaited ? '' : behind}${neck}${clothes(look, w)}${plaited ? behind : ''}<g class="head">${head}</g></g>`;
}
let made = 0;
/** The same, ready to put in a page. Every one needs clip paths of its own. */
export function picture(look: Look, party: Party = {}, label = ''): string {
  const own = `f${made++}`;
  const inside = bust(look, party).replace(/id="(\w+)"/g, `id="${own}$1"`).replace(/url\(#(\w+)\)/g, `url(#${own}$1)`);
  return `<svg class="bust" viewBox="0 -10 240 300" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${inside}</svg>`;
}

const COLOURS: readonly (readonly [string, string])[] = [
  ['red', '#c8372f'], ['orange', '#e8772e'], ['yellow', '#e9b42b'], ['green', '#2f8a5b'], ['blue', '#2f5d9c'], ['purple', '#7a4bb0'], ['pink', '#e07aa0'], ['black', '#1c1620'], ['white', '#f3eee6'],
  ['grey', '#a0a3ab'], ['brown', '#6a4426'], ['beige', '#c9b391'], ['blonde', '#efdca8'], ['navy', '#33415f'], ['teal', '#2b7a78'],
];
function called(colour: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16)) as [number, number, number];
  const far = (other: string): number => {
    const [x, y, z] = [1, 3, 5].map((i) => parseInt(other.slice(i, i + 2), 16)) as [number, number, number];
    return (r - x) ** 2 + (g - y) ** 2 + (b - z) ** 2;
  };
  return [...COLOURS].sort((one, two) => far(one[1]) - far(two[1]))[0]![0];
}
const HAIR: Readonly<Record<Hair, string>> = {
  none: 'bald', cloud: 'big # curls', bob: '# bob', long: 'long # hair', crop: 'short # hair', tufts: '# hair at the sides', perm: '# perm', mohawk: '# mohawk', flat: '# flat top', curly: '# curls',
  plait: '# plait', bun: '# bun', short: 'short # hair', left: '# side parting', right: '# side parting', crown: '# crown plait', slick: 'slicked # hair', bunches: '# bunches', beehive: '# beehive', rug: '# hair, sort of',
};
const TOPS: Readonly<Record<Look['top'], string>> = { frock: 'frock', roll: 'roll neck', collar: 'shirt', bow: 'suit and bow tie', cardigan: 'cardigan', boiler: 'boiler suit', suit: 'suit', jumper: 'jumper', stripes: 'stripes', cape: 'cape', dots: 'dots', fur: 'leopard print' };
/** In a few words, for the back of a hand. */
export function described(look: Look): string {
  const parts = [look.extra === 'trilby' ? 'trilby' : look.extra === 'topper' ? 'top hat' : HAIR[look.hair].replace('#', called(look.tint))];
  if (look.beard) parts.push({ moustache: 'moustache', full: 'beard', goatee: 'goatee', pencil: 'thin moustache' }[look.beard]);
  if (look.glasses) parts.push(look.glasses === 'dark' ? 'dark glasses' : 'glasses');
  if (look.mole) parts.push(`spot on the ${look.mole}`);
  if (look.brows === 'cross') parts.push('frown');
  parts.push(look.top === 'fur' ? 'leopard print' : `${called(look.cloth)} ${TOPS[look.top]}`);
  return parts.join(', ');
}
