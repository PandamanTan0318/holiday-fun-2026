import type { Haunting } from './cards';
import { ghost, hatch, head, INK, line, shape, shoulders, type Mood } from './figures';
import type { MiserId } from './misers';

/** Everything the picture of a visit shows. */
export interface Scene {
  readonly who: MiserId;
  readonly mood: Mood;
  /** How the ghost looks. */
  readonly self: Mood;
  /** From 1, frozen, to 0. */
  readonly frost: number;
  /** How much of the candle is left, from 1 to 0. */
  readonly candle: number;
  readonly hauntings: Partial<Record<Haunting, number>>;
  readonly links: number;
  readonly helped: boolean;
}

/** The candle's flame, which the light comes from. */
export const FLAME = { x: 262, y: 270 };

/** Where in the picture things happen, for whatever floats up from there. */
export const SPOTS = { miser: { x: 436, y: 190 }, candle: { x: FLAME.x, y: 236 }, ghost: { x: 112, y: 150 } };

const icicle = (x: number, y: number, long: number): string => `<path d="M${x - 8} ${y}L${x} ${y + long}L${x + 8} ${y}Z"/>`;

const WALL = `
  <rect class="wall" x="-1600" y="-900" width="3840" height="1330"/>
  <g class="paper">${Array.from({ length: 33 }, (_, i) => `<path d="M${-960 + i * 80} -900V430"/>`).join('')}</g>
  <rect class="skirt" x="-1600" y="400" width="3840" height="34"/>
  <rect class="floor" x="-1600" y="434" width="3840" height="900"/>
  <path class="plank" d="M-1600 470H2240M-1600 520H2240M-1600 590H2240M-1600 690H2240"/>`;

const window = (x: number): string => `
  <g transform="translate(${x} 60)">
    <rect x="-74" y="-90" width="148" height="230" fill="#122a3a" stroke="${INK}" stroke-width="5"/>
    <circle cx="26" cy="-42" r="20" fill="#eef3df"/>
    <path d="M-74 104q30 -26 60 -10t88 -14v60h-148z" fill="#cfdfe6"/>
    <path d="M-52 104v-40l20 -16l20 16v32M10 98v-30l16 -14l16 14v26" fill="#0c1a25" stroke="${INK}" stroke-width="3"/>
    <path d="M-38 78h10v12h-10zM22 74h9v10h-9z" fill="#ffcf6b"/>
    <path d="M0 -90V140M-74 20H74" stroke="${INK}" stroke-width="5"/>
    <path class="curtain" d="M-100 -104H-30Q-44 40 -96 160H-116Q-104 20 -100 -104ZM100 -104H30Q44 40 96 160H116Q104 20 100 -104Z" stroke="${INK}" stroke-width="4"/>
    <path class="curtain" d="M-124 -120H124V-92Q100 -72 74 -92Q50 -72 24 -92Q0 -72 -24 -92Q-50 -72 -74 -92Q-100 -72 -124 -92Z" stroke="${INK}" stroke-width="4"/>
  </g>`;

const wardrobe = `
  <g class="wood"><path d="M760 -40Q850 -100 940 -40V436H760Z" stroke="${INK}" stroke-width="5"/><path d="M780 0h66v390h-66zM854 0h66v390h-66z" stroke="${INK}" stroke-width="4"/></g>
  <circle cx="838" cy="200" r="6" fill="${INK}"/><circle cx="862" cy="200" r="6" fill="${INK}"/>${line(hatch(870, 330, 8, 40, 9), 2, 'opacity=".5"')}`;

function bed({ who, mood, frost }: Scene): string {
  const pair = who === 'twins';
  const figure = pair
    ? `<g transform="translate(372 226)"><g class="breathe">${shoulders('twins', mood)}${head('twins', mood)}</g></g><g transform="translate(506 240)"><g class="breathe late">${shoulders('clutch', mood)}${head('clutch', mood)}</g></g>`
    : `<g transform="translate(436 ${who === 'suet' ? 222 : 214})"><g class="breathe">${shoulders(who, mood)}<g class="${mood === 'faint' ? 'flop' : ''}">${head(who, mood)}</g></g></g>`;
  const ice = Math.max(0, Math.min(1, frost));
  return `
  <g class="wood">
    <path d="M296 440V70Q296 48 312 48T328 70V440M544 440V70Q544 48 560 48T576 70V440" stroke="${INK}" stroke-width="4.5"/>
    <path d="M318 330V120Q436 40 554 120V330Z" stroke="${INK}" stroke-width="5"/>
    <path d="M340 320V134Q436 68 532 134V320Z" stroke="${INK}" stroke-width="3"/>
  </g>
  ${line(hatch(350, 180, 9, 34, 11) + hatch(500, 190, 9, 26, 11), 2, 'opacity=".45"')}
  <path d="M330 300Q326 214 380 216H494Q548 214 542 300Q436 332 330 300Z" fill="#dfe3dc" stroke="${INK}" stroke-width="4"/>
  ${line('M344 238q14 10 10 26M528 238q-14 10 -10 26M360 226q10 6 10 14', 2.4)}
  ${figure}
  <g class="blanket"><path d="M286 352Q300 326 360 336Q436 350 512 336Q572 326 586 352L604 452H268Z" stroke="${INK}" stroke-width="5"/></g>
  <path class="fold" d="M286 352Q300 326 360 336Q436 350 512 336Q572 326 586 352L590 376Q576 352 512 362Q436 374 360 362Q296 352 282 376Z" stroke="${INK}" stroke-width="4"/>
  <g class="patch" stroke="${INK}" stroke-width="2.4"><path d="M330 390h44v40h-48zM420 392h42v44h-42zM508 386h40l6 42h-44z"/></g>
  ${line(hatch(548, 392, 6, 26, 9) + hatch(290, 400, 5, 24, 9), 2, 'opacity=".5"')}
  <g class="ice" style="opacity:${Math.min(1, ice * 2.2).toFixed(2)}">
    <path d="M286 352Q300 326 360 336Q436 350 512 336Q572 326 586 352L590 ${(364 + ice * 60).toFixed(0)}Q560 ${(360 + ice * 40).toFixed(0)} 520 ${(366 + ice * 76).toFixed(0)}Q470 ${(358 + ice * 44).toFixed(0)} 430 ${(366 + ice * 80).toFixed(0)}Q380 ${(356 + ice * 40).toFixed(0)} 340 ${(364 + ice * 70).toFixed(0)}Q310 ${(356 + ice * 40).toFixed(0)} 282 ${(364 + ice * 60).toFixed(0)}Z" opacity=".72"/>
    ${[338, 366, 402, 440, 474, 510, 536].map((x, i) => icicle(x, 118 - Math.sin(((x - 318) / 236) * Math.PI) * 36, (16 + ((i * 7) % 5) * 7) * ice + 1)).join('')}
    ${[312, 560].map((x) => `<path d="M${x - 18} 62q18 -34 36 0q-4 16 -10 ${(4 + ice * 18).toFixed(0)}q-6 -10 -12 0q-8 -6 -14 -${(4 + ice * 6).toFixed(0)}z"/>`).join('')}
  </g>`;
}

/** The last name on the list is in the glass. */
function glass({ mood, frost, helped }: Scene): string {
  const ice = Math.max(0, Math.min(1, frost));
  return `
  <g class="wood"><path d="M284 446V130Q284 -6 436 -10Q588 -6 588 130V446Z" stroke="${INK}" stroke-width="5"/></g>
  <path d="M308 430V136Q308 20 436 16Q564 20 564 136V430Z" fill="#173239" stroke="${INK}" stroke-width="4"/>
  <path d="M436 -10q-44 -40 -66 -6q30 -4 44 14zM436 -10q44 -40 66 -6q-30 -4 -44 14z" fill="#c9973f" stroke="${INK}" stroke-width="4"/>
  <clipPath id="in-glass"><path d="M308 430V136Q308 20 436 16Q564 20 564 136V430Z"/></clipPath>
  <g clip-path="url(#in-glass)">
    <path d="M308 60L420 16H480L308 200Z" fill="#fff" opacity=".07"/>
    <g transform="translate(436 176) scale(-1 1)" class="mirrored"><g class="breathe">${ghost(mood, 7)}</g></g>
    <g class="ice" style="opacity:${Math.min(1, ice * 2).toFixed(2)}">
      <path d="M308 430V136Q308 20 436 16Q564 20 564 136V430L${(564 - ice * 60).toFixed(0)} 380L${(564 - ice * 22).toFixed(0)} 300L${(564 - ice * 52).toFixed(0)} 200L${(556 - ice * 40).toFixed(0)} 100L436 ${(18 + ice * 26).toFixed(0)}L${(316 + ice * 40).toFixed(0)} 100L${(308 + ice * 50).toFixed(0)} 190L${(308 + ice * 20).toFixed(0)} 290L${(308 + ice * 62).toFixed(0)} 370Z" opacity=".62"/>
    </g>
  </g>
  ${helped ? `<g class="arrive"><g transform="translate(622 292) scale(.8)">${shape('M-24 44Q-70 60 -74 220H74Q70 60 24 44Z', '#f1ede0', 4)}${line(hatch(20, 110, 9, 36, 11), 2, 'opacity=".4"')}${shape('M-52 90Q-92 110 -96 70L-82 62Q-74 80 -48 66Z', '#f1ede0', 3.4)}${shape('M-100 66h22l-4 -34h-14z', '#e8d9b0', 3)}<path class="flame" d="M-89 30q-12 -12 0 -32q12 20 0 32z" fill="#ffd879" stroke="${INK}" stroke-width="2.4"/>${head('scrooge', 'thawed')}</g></g>` : ''}`;
}

const PROPS: Readonly<Record<Haunting, string>> = {
  links: `<g class="prop">${Array.from({ length: 16 }, (_, i) => {
    const t = i / 15;
    const x = 304 + t * 264;
    const y = 54 + Math.sin(t * Math.PI) * 52;
    return `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="12" ry="7" transform="rotate(${((0.5 - t) * -40 + (i % 2) * 70).toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)})" fill="none" stroke="#a9d3c1" stroke-width="5"/>`;
  }).join('')}</g>`,
  road: `<g class="prop" transform="translate(222 86)"><path d="M-48 -46h96v84h-96z" fill="#c9973f" stroke="${INK}" stroke-width="4"/><path d="M-38 -36h76v64h-76z" fill="#8fb3cf"/><path d="M-38 6q30 -18 76 -4v26h-76z" fill="#f4f7f5"/><path d="M-8 28q10 -14 2 -20t12 -10" fill="none" stroke="#b7a58a" stroke-width="5"/><path d="M6 -4v-14l10 -8l10 8v14z" fill="#8d3b34" stroke="${INK}" stroke-width="2"/><path d="M13 -14h6v6h-6z" fill="#ffd879"/></g>`,
  fiddler: `<g class="prop jig" transform="translate(214 392)"><path d="M-14 40V8Q-18 -18 0 -20Q18 -18 14 8V40" fill="#e4dcf2" stroke="${INK}" stroke-width="3.4"/><circle cx="0" cy="-32" r="13" fill="#f3e3cf" stroke="${INK}" stroke-width="3"/><path d="M-14 -36q14 -16 28 0l-4 -10h-20z" fill="#7a6f9c" stroke="${INK}" stroke-width="2.6"/><path d="M4 -16l26 -8q10 -2 8 8t-12 4z" fill="#a8683c" stroke="${INK}" stroke-width="2.6"/><path class="bow" d="M4 2L40 -34" stroke="${INK}" stroke-width="3"/></g>`,
  robe: `<g class="prop" transform="translate(618 250)"><path d="M-30 -110Q0 -130 30 -110Q58 60 46 200H-46Q-58 60 -30 -110Z" fill="#2f6b45" stroke="${INK}" stroke-width="4"/><path d="M-30 -110Q0 -90 30 -110Q26 40 16 200H-16Q-26 40 -30 -110Z" fill="#f4f1e6" stroke="${INK}" stroke-width="3"/><path d="M-12 -60Q-6 60 -8 200H8Q6 60 12 -60Z" fill="#2f6b45"/>${[-1, 0, 1].map((i) => `<circle cx="${i * 12}" cy="${-116 - (i === 0 ? 8 : 0)}" r="6" fill="#c0392f" stroke="${INK}" stroke-width="2"/>`).join('')}</g>`,
  open: `<g class="prop"><path d="M24 440V120H-60V440Z" fill="#ffd879"/><path d="M-60 440V120L-104 96V470Z" fill="#7a4a2d" stroke="${INK}" stroke-width="4"/><path d="M-66 108H32V440" fill="none" stroke="${INK}" stroke-width="7"/><path d="M24 440L120 500H-40L-60 440Z" fill="#ffd879" opacity=".45"/></g>`,
  carols: `<g class="prop notes" fill="#ffe9ad" stroke="${INK}" stroke-width="2.4">${[[160, 60, 0], [196, 24, 1], [264, 34, 2], [610, 60, 3]].map(([x, y, i]) => `<path style="animation-delay:${-(i ?? 0) * 0.7}s" d="M${x} ${y}v-34l18 -6v32a8 6 0 1 1 -5 -5v-18l-8 3v28a8 6 0 1 1 -5 -5z"/>`).join('')}</g>`,
  hood: `<g class="prop loom"><path d="M560 210Q556 70 610 60Q664 70 664 210L680 450H540Z" fill="#0e1114" stroke="#3f4a52" stroke-width="3"/><path d="M582 130Q584 88 610 86Q636 88 638 130Q628 160 610 162Q592 160 582 130Z" fill="#000"/><circle cx="600" cy="126" r="2.6" fill="#cfe9dc"/><circle cx="618" cy="126" r="2.6" fill="#cfe9dc"/></g>`,
  dark: '',
};

/** Things that hang behind the bed, and things that stand in front of it. */
const BEHIND: readonly Haunting[] = ['open', 'road', 'hood', 'robe', 'carols'];
const BEFORE: readonly Haunting[] = ['links', 'fiddler'];

export function drawRoom(scene: Scene): string {
  const { candle, hauntings, self, links, frost } = scene;
  const props = (ids: readonly Haunting[]): string => ids.filter((id) => hauntings[id]).map((id) => PROPS[id]).join('');
  const left = Math.max(0, Math.min(1, candle));
  const tall = 12 + left * 62;
  const table = 352;
  const reach = (hauntings.dark ? 250 : 320) + left * 460;
  return `
  <defs>
    <radialGradient id="light" gradientUnits="userSpaceOnUse" cx="${FLAME.x}" cy="${table - tall}" r="${reach.toFixed(0)}">
      <stop offset="0" stop-color="#ffcf70" stop-opacity=".34"/><stop offset=".35" stop-color="#ffb95a" stop-opacity=".08"/><stop offset=".62" stop-color="#0a1419" stop-opacity=".3"/><stop offset="1" stop-color="#070d12" stop-opacity=".84"/>
    </radialGradient>
  </defs>
  <g class="room" style="--thaw:${Math.round((1 - Math.max(0, Math.min(1, frost))) * 100)}%">
    ${WALL}${window(-230)}${wardrobe}${window(1100)}
    ${props(BEHIND)}
    ${scene.who === 'marley' ? glass(scene) : bed(scene)}
    ${props(BEFORE)}
    <g class="wood"><path d="M222 ${table}h80v12h-80zM232 ${table + 12}h60v70h-60z" stroke="${INK}" stroke-width="4"/></g>
    <circle cx="262" cy="${table + 34}" r="4" fill="${INK}"/>
    <path d="M238 ${table}q24 12 48 0l-6 -9h-36z" fill="#c9973f" stroke="${INK}" stroke-width="3"/>
    <path d="M252 ${table - 6}V${table - tall + 4}q3 -6 10 -5t10 4V${table - 6}Z" fill="#f3e8cb" stroke="${INK}" stroke-width="3"/>
    ${left > 0 ? `<path class="flame" style="transform-origin:262px ${table - tall}px" d="M262 ${table - tall - 2}q-14 -12 0 -36q14 24 0 36z" fill="#ffd879" stroke="${INK}" stroke-width="2.6"/>` : `<path class="smoke" d="M262 ${table - tall}q-8 -20 2 -36t-2 -40" fill="none" stroke="#cfd8d6" stroke-width="3" opacity=".6"/>`}
    <rect class="light" x="-1600" y="-900" width="3840" height="2230" fill="url(#light)"/>
    <g class="haunt"><g transform="translate(108 154) scale(.92)">${ghost(self, links)}</g></g>
  </g>`;
}
