import { FULL, INKS, latched, locked, trouble, type Door, type Ink, type Machine } from './machine';
import { NAMES, noteB, noteC } from './words';

/** The whole picture’s this big, whichever part of it you’re looking at. */
export const WIDE = 640;
export const HIGH = 600;
export const COLOURS: Readonly<Record<Ink, string>> = { soot: '#2b2a35', holly: '#2f7a55', star: '#f0b02c', berry: '#cf3640' };
const LINE = '#2d2a3a';
const [BEIGE, LIGHT, SHADE, DARK] = ['#ddd1b7', '#efe6d1', '#bfb194', '#8d8169'];
const INSIDE = '#333a52';

type Attrs = Readonly<Record<string, string | number>>;
const attrs = (all: Attrs): string => Object.entries(all).map(([name, value]) => ` ${name}="${value}"`).join('');
export const escape = (words: string): string => words.replace(/[&<>"]/g, (each) => `&#${each.charCodeAt(0)};`);
const box = (x: number, y: number, w: number, h: number, fill: string, round = 6, more: Attrs = {}): string => `<rect${attrs({ x, y, width: w, height: h, rx: round, fill, ...more })}/>`;
const path = (d: string, fill = 'none', more: Attrs = {}): string => `<path${attrs({ d, fill, ...more })}/>`;
const dot = (x: number, y: number, r: number, fill: string, more: Attrs = {}): string => `<circle${attrs({ cx: x, cy: y, r, fill, ...more })}/>`;
const text = (x: number, y: number, words: string, size: number, more: Attrs = {}): string => `<text${attrs({ x, y, 'font-size': size, 'text-anchor': 'middle', fill: LINE, stroke: 'none', ...more })}>${escape(words)}</text>`;
/** Something that can be pressed. */
const button = (act: string, name: string, ...inside: readonly string[]): string => `<g role="button" tabindex="0" class="part" data-do="${act}" aria-label="${escape(name)}">${inside.join('')}</g>`;
const group = (x: number, y: number, ...inside: readonly string[]): string => `<g transform="translate(${x} ${y})">${inside.join('')}</g>`;
const lines = (x: number, y: number, words: string, wide: number, size: number, more: Attrs = {}): string => {
  const rows: string[] = [''];
  for (const word of words.split(' ')) {
    if (`${rows.at(-1)!} ${word}`.trim().length > wide) rows.push('');
    rows[rows.length - 1] = `${rows.at(-1)!} ${word}`.trim();
  }
  return rows.map((row, i) => text(x, y + i * size * 1.2, row, size, more)).join('');
};
const note = (x: number, y: number, words: string, turn: number, colour = '#fbe36a', wide = 25): string => {
  const rows = Math.ceil(words.length / (wide - 4));
  return `<g transform="translate(${x} ${y}) rotate(${turn})">${box(0, 0, 268, 22 + rows * 27, colour, 1, { 'stroke-width': 1.5 })}${lines(134, 31, words, wide, 22, { class: 'hand' })}</g>`;
};
const tinsel = (from: readonly [number, number], to: readonly [number, number], sag: number, many: number): string => {
  let all = '';
  for (let i = 0; i <= many; i += 1) {
    const part = i / many;
    const x = from[0] + (to[0] - from[0]) * part;
    const y = from[1] + (to[1] - from[1]) * part + Math.sin(part * Math.PI) * sag;
    for (let k = 0; k < 4; k += 1) {
      const turn = i * 1.7 + (k * Math.PI) / 2;
      all += `M${x.toFixed(1)} ${y.toFixed(1)}l${(Math.cos(turn) * 9).toFixed(1)} ${(Math.sin(turn) * 9).toFixed(1)}`;
    }
  }
  return path(all, 'none', { stroke: '#e8b93c', 'stroke-width': 3 }) + path(all, 'none', { stroke: '#fff3bf', 'stroke-width': 1 });
};
export function robin(x: number, y: number, size: number, asleep = false): string {
  return `<g transform="translate(${x} ${y}) scale(${size})" class="robin">${path('M-20 6C-22-16 16-22 20 0c1 14-10 20-22 20S-20 16-20 6z', '#8a6a4b')}${path('M-15 6c0-12 10-18 20-14 6 8 2 24-9 26-7 0-11-5-11-12z', '#e0552d', { stroke: 'none' })}${path('M18-4l24 4-22 8z', '#6f5239')}${asleep ? path('M-13-3q4 4 8 0', 'none') : dot(-8, -4, 2.6, LINE, { stroke: 'none' })}${path('M-19-1l-9 3 9 3z', '#3b3340')}</g>`;
}
const paper = (x: number, y: number, w: number, h: number, fill = '#fffdf4'): string => box(x, y, w, h, fill, 1, { 'stroke-width': 1.5 });

/** All of it, from the front. */
function front(it: Machine, { lonely, home }: Look): string {
  const door = (which: Door, name: string, x: number, y: number, w: number, h: number, ...inside: readonly string[]): string =>
    button(`door:${which}`, name, box(x, y, w, h, LIGHT, 8), box(x + 6, y + 6, w - 12, h - 12, 'none', 5, { stroke: SHADE, 'stroke-width': 2 }), ...inside);
  const badge = (x: number, y: number, letter: string): string => dot(x, y, 15, '#2a7f86') + text(x, y + 6.5, letter, 19, { fill: '#fff', 'font-weight': 800 });
  const pile = Array.from({ length: it.heaven }, (_, i) => paper(178 + ((i * 7) % 9), 118 - i * 6, 230, 6, i % 2 ? '#fffdf4' : '#efe9d8')).join('');
  const seen = home ? '' : `${box(18, 46, 96, 150, '#16203a', 4, { stroke: '#8a6f52', 'stroke-width': 8 })}${path('M66 46v150M18 120h96', 'none', { stroke: '#8a6f52', 'stroke-width': 5 })}${path('M22 192q24-20 44-8t44-6v14z', '#e9eef8', { stroke: 'none' })}${[[34, 70], [84, 66], [50, 100], [98, 96], [36, 146], [82, 150], [100, 134], [54, 164]].map(([x, y]) => dot(x!, y!, 2.6, '#e9eef8', { stroke: 'none' })).join('')}
    ${box(8, 422, 112, 14, '#8a5f3c', 3)}${path('M22 436v124M106 436v124', 'none', { stroke: '#8a5f3c', 'stroke-width': 10 })}
    ${button('pen', lonely ? 'Pen and paper' : 'A pen and some paper, in case you’re ever asked to write to anybody', box(12, 392, 104, 44, 'transparent', 4, { stroke: 'none' }), `<g transform="translate(26 405) rotate(-5)">${paper(0, 4, 60, 14)}${paper(3, 0, 60, 14)}</g>`, path('M46 408l44-16 3 7-44 14-6-1z', '#c23b3f'), path('M43 413l-5 4 8-3z', '#fff'))}`;
  return `<g class="${it.tinsel && it.on ? 'shiver' : ''}">
    ${box(126, 546, 392, 14, DARK, 4)}${dot(164, 566, 11, LINE)}${dot(480, 566, 11, LINE)}
    ${path('M510 196h46q8 0 8 8v312q0 8-8 8h-46z', SHADE)}
    ${button('heaven', `Heaven, the tray on the top: ${it.heaven >= FULL ? 'full' : it.heaven ? 'some paper in it' : 'empty'}`, path('M156 60l-16 72h300l-14-72z', SHADE), path('M166 70l-10 54h268l-9-54z', DARK), pile, path('M140 128h300v18H140z', BEIGE), text(290, 142, 'HEAVEN', 13, { 'letter-spacing': 4, 'font-weight': 700 }))}
    ${path('M136 146h360q12 0 14 14v20H124v-20q0-14 12-14z', LIGHT)}
    ${box(124, 176, 390, 372, BEIGE, 8)}
    ${box(140, 188, 358, 46, '#4a4d63', 6)}${box(150, 196, 140, 30, it.on ? '#a9c97a' : '#5d6a55', 3)}
    ${it.on ? text(220, 218, it.tried && trouble(it) === 'letter' ? 'LOAD LETTER' : it.tried && trouble(it) ? '! ! !' : 'HELLO', 22, { class: 'lcd', fill: '#24331a' }) : ''}
    ${[312, 336, 360].map((x) => box(x, 203, 17, 16, BEIGE, 3, { 'stroke-width': 1.5 })).join('')}${dot(404, 211, 11, '#4fa463')}${text(456, 216, 'midwinter', 13, { fill: '#fff', 'font-weight': 700 })}
    ${door('a', 'Door A, the drum and the inks', 140, 244, 222, 176, badge(164, 268, 'A'), box(232, 392, 60, 12, SHADE, 6), text(258, 340, 'Midwinter', 27, { 'font-weight': 800, 'letter-spacing': -1 }), text(258, 362, '4000', 20, { fill: '#2a7f86', 'font-weight': 700 }))}
    ${door('b', 'Door B, where the paper goes past', 372, 244, 126, 176, badge(396, 268, 'B'), box(384, 318, 11, 50, SHADE, 5), path('M424 322h48l-10-10m10 10-10 10', 'none', { stroke: DARK, 'stroke-width': 4 }))}
    ${door('tray', `The paper tray: ${it.paper ? 'paper in it' : 'empty'}`, 140, 432, 358, 104, box(262, 474, 114, 20, SHADE, 10), text(319, 518, it.paper ? 'PAPER' : 'NO PAPER', 13, { 'letter-spacing': 3, 'font-weight': 700, fill: it.paper ? '#5f5644' : '#a12a2a' }))}
    ${button('door:c', 'Door C, the fan', box(520, 212, 36, 146, LIGHT, 6), badge(538, 234, 'C'), [262, 276, 290, 304, 318, 332].map((y) => path(`M527 ${y}h22`, 'none', { stroke: DARK, 'stroke-width': 4 })).join(''), it.tinsel ? tinsel([538, 300], [560, 352], 10, 6) : '')}
    ${button('power', `Power switch, ${it.on ? 'on' : 'off'}`, box(520, 392, 36, 60, LINE, 6), box(526, it.on ? 398 : 420, 24, 26, it.on ? '#4fa463' : '#a13a3a', 4), text(538, it.on ? 443 : 414, it.on ? 'ON' : 'OFF', 12, { fill: '#fff', 'font-weight': 700 }))}
    ${tinsel([126, 172], [512, 172], 26, 30)}
  </g>${seen}`;
}
const inside = (letter: string, name: string, colour: string, ...what: readonly string[]): string =>
  `${box(14, 14, 612, 572, BEIGE, 16)}${box(34, 34, 572, 532, INSIDE, 8)}<g>${what.join('')}</g>${button(`door:${letter}`, `Shut ${name}`, box(478, 520, 136, 54, colour, 27), text(546, 554, letter === 'tray' ? 'Push it in' : 'Shut it', 21, { fill: '#fff', 'font-weight': 700 }))}`;

/** One of the inks, 92 wide and 150 high. */
const cartridge = (ink: Ink, lumps: number): string => {
  const pale = ink === 'star' ? LINE : '#fff';
  return `${path('M6 20h80l6 14v104q0 12-12 12H12q-12 0-12-12V34z', COLOURS[ink])}${box(22, 0, 48, 24, LIGHT, 6)}${box(12, 48, 68, 44, '#fffdf4', 3, { 'stroke-width': 1.5 })}${text(46, 77, NAMES[ink], 21, { 'font-weight': 800 })}${lumps ? [[20, 112], [44, 122], [68, 110], [34, 134], [60, 136]].slice(0, lumps + 2).map(([x, y]) => dot(x!, y!, 9, '#ffffff55', { stroke: pale, 'stroke-width': 1.5 })).join('') : path('M12 118q18-12 34 0t34 0', 'none', { stroke: pale, 'stroke-width': 3, opacity: 0.7 })}`;
};
function doorA(it: Machine): string {
  const stuck = locked(it);
  const latches = it.latches.map((up, i) => {
    const x = 214 + i * 106;
    return button(`latch:${i}`, `Latch ${i + 1}, ${up ? 'up' : 'down'}`, box(x - 24, 48, 48, 78, '#4b5370', 8), box(x - 8, 56, 16, 62, LINE, 8), box(x - 21, up ? 54 : 92, 42, 28, up ? '#f08a4b' : '#e8dcc0', 7), text(x, up ? 74 : 112, up ? 'UP' : 'DOWN', up ? 15 : 12, { 'font-weight': 800, fill: LINE }));
  });
  const slots = it.slots.map((ink, i) => {
    const x = 78 + i * 124;
    return button(`slot:${i}`, ink ? `Slot ${i + 1}: ${NAMES[ink]}${it.lumps[ink] ? ', gone hard' : ''}. Take it out` : `Slot ${i + 1}, empty`, box(x - 8, 224, 108, 166, '#1f2438', 8), ink ? group(x, 232, cartridge(ink, it.lumps[ink])) : text(x + 46, 316, '?', 44, { fill: '#6a7396', 'font-weight': 800 }));
  });
  // Everything’s got its own place on the shelf, so that it doesn’t move about while it’s being shaken.
  const shelf = INKS.filter((ink) => it.out.includes(ink)).map((ink) => {
    const held = ink === it.out.at(-1);
    return button(`ink:${ink}`, `${NAMES[ink]}, on the shelf. ${it.lumps[ink] ? 'Shake it' : held ? 'Next to go in' : 'Pick it up'}`, `<g transform="translate(${54 + INKS.indexOf(ink) * 104} ${held ? 416 : 428}) scale(${held ? 0.95 : 0.8})" class="${it.lumps[ink] ? 'lumpy' : ''}">${cartridge(ink, it.lumps[ink])}</g>`);
  });
  return inside('a', 'door A', '#2a7f86',
    `<g class="${stuck || !it.on ? '' : 'drum'}">${box(60, 136, 520, 70, stuck ? '#7d94a8' : '#3b9aa3', 35)}${box(74, 146, 492, 12, '#ffffff44', 6, { stroke: 'none' })}${stuck ? path('M100 206l8 26 8-26M190 206l6 18 7-18M330 206l8 28 8-28M470 206l6 20 7-20M540 206l6 14 7-14', '#cfe4f2', { 'stroke-width': 1.5 }) : ''}</g>`,
    ...(it.latches.length ? latches : [text(320, 98, it.on ? 'Mind your sleeves' : 'The drum', 20, { fill: '#8f9ac2' })]),
    ...slots,
    path('M44 566h432', 'none', { stroke: '#6a7396', 'stroke-width': 6 }),
    ...shelf,
  );
}
function doorB(it: Machine): string {
  const [top] = it.jam;
  const reach = top ? (top.way === 'left' ? -1 : 1) * (168 - top.turns * 25) : 0;
  const roller = (y: number): string => box(90, y, 460, 30, '#9aa3bd', 15) + [150, 260, 370, 480].map((x) => box(x - 22, y - 4, 44, 38, LINE, 8)).join('');
  const sheet = top
    ? button('sheet', top.turns ? `A corner of paper, sticking out on the ${top.way}` : 'A sheet of paper, ready to come out', `<g transform="translate(${320 + reach} 0)">${it.jam.length > 1 ? paper(-88, 218, 176, 74, '#e6dfcb') : ''}${path('M-96 206l20-6 16 8 22-10 24 9 26-8 22 8 24-7 28 8v76l-24 6-20-8-22 8-26-7-22 8-26-8-20 6-22-7z', '#fffdf4')}
      ${text(0, 258, 'gloria', 26, { class: 'hand', fill: '#8d8169' })}${dot(-62, 244, 10, '#f3c9a5', { 'stroke-width': 1.5 })}${path('M-78 278l16-24 16 24z', '#fff', { 'stroke-width': 1.5 })}${path('M-68 262q-24-16-22 4zM-56 262q24-16 22 4z', '#f0d98a', { 'stroke-width': 1.5 })}${path('M-72 230a10 4 0 0 1 20 0', 'none', { stroke: '#e0a020', 'stroke-width': 2.5 })}</g>`)
    : '';
  const cover = `${box(172, 196, 296, 98, '#4b5370', 8)}${text(320, 252, 'DO NOT PUT ANYTHING IN HERE', 15, { fill: '#c9d0e8', 'font-weight': 700 })}`;
  const knob = (way: 'left' | 'right', x: number, arrow: string): string => button(`knob:${way}`, `Turn the knob to the ${way}`, dot(x, 430, 38, '#4fa463'), path(arrow, 'none', { stroke: '#fff', 'stroke-width': 8 }));
  return inside('b', 'door B', '#2a7f86',
    roller(150), roller(310), sheet, cover,
    dot(320, 430, 56, '#2f7a55'), dot(320, 430, 40, '#4fa463'), `<g transform="rotate(${it.jam.reduce((sum, each) => sum + each.turns, 0) * 40} 320 430)">${box(312, 384, 16, 56, '#e9f6df', 8)}</g>`,
    knob('left', 204, 'M220 430h-32l14-14m-14 14 14 14'), knob('right', 436, 'M420 430h32l-14-14m14 14-14 14'),
    group(58, 514, box(0, 0, 220, 38, '#d8dce4', 3), text(110, 26, `SERIAL 4000-${it.serial}`, 20, { 'font-weight': 700 })),
    note(54, 48, noteB(it), -2),
  );
}
function doorC(it: Machine, { nest }: Look): string {
  const blades = [0, 72, 144, 216, 288].map((turn) => path('M320 270q-46-54-14-118 62 20 38 96z', '#8d97b8', { transform: `rotate(${turn} 320 270)` })).join('');
  return inside('c', 'door C', '#2a7f86',
    box(150, 100, 340, 340, '#232840', 14), dot(320, 270, 156, '#3c4463'),
    `<g class="${it.on && !nest ? 'fan' : ''}" style="transform-origin: 320px 270px">${blades}</g>`, dot(320, 270, 26, LINE),
    [100, 130].map((r) => dot(320, 270, r, 'none', { stroke: '#5a6388', 'stroke-width': 3 })).join(''),
    it.tinsel ? button('tinsel', 'Tinsel, wound round the fan', dot(320, 270, 140, 'transparent', { stroke: 'none' }), path('M360 330q50 60 92 166', 'none', { stroke: 'transparent', 'stroke-width': 50 }), tinsel([230, 330], [410, 220], 0, 14), tinsel([240, 210], [400, 340], 20, 14), ...Array.from({ length: Math.min(3, it.tinsel - 1) }, (_, i) => tinsel([220 + i * 40, 250 + i * 20], [420 - i * 30, 290 - i * 30], 40, 12)), tinsel([360, 330], [452, 496], 26, 16)) : '',
    nest ? `${path('M196 428q124 80 248 0l-18 62q-106 46-212 0z', '#8a6a4b')}${nest === 'made' ? tinsel([200, 432], [440, 432], 56, 24) + tinsel([214, 462], [426, 462], 44, 20) : path('M214 446l210 16M222 470l196-22M240 482l160-4', 'none', { stroke: '#5f4630', 'stroke-width': 4 })}${button('robin', 'A robin, asleep', dot(320, 404, 60, 'transparent', { stroke: 'none' }), robin(318, 414, 2.6, true))}` : '',
    note(54, 48, noteC(it), 2),
  );
}
function tray(it: Machine, { letter }: Look): string {
  const pack = (which: string, name: string, x: number, colour: string, small: string): string => button(`load:${which}`, `${name}. Put it in the tray`, `<g class="${it.paper === which ? 'spent' : ''}">${box(x, 400, 128, 92, colour, 6)}${box(x + 10, 412, 108, 46, '#fffdf4', 3, { 'stroke-width': 1.5 })}${text(x + 64, 444, name, which === 'mine' ? 19 : 25, { 'font-weight': 800 })}${text(x + 64, 480, small, 13, { fill: '#fff', 'font-weight': 700 })}</g>`);
  const what = it.paper === 'letter' ? [236, 218] : [214, 244];
  return inside('tray', 'the tray', '#2a7f86',
    path('M86 74h468l22 270H64z', '#4b5370'), path('M104 88h432l18 240H86z', '#262c44'),
    it.paper ? `${[10, 5, 0].map((down) => paper(320 - what[0]! / 2, 84 + down, what[0]!, what[1]! - 10)).join('')}${it.paper === 'mine' ? `${lines(320, 124, 'Dear Printer,', 24, 22, { class: 'hand' })}${path('M236 160h168M236 184h160M236 208h172M236 232h120', 'none', { stroke: '#7d86ad', 'stroke-width': 2.5 })}` : text(320, 210, it.paper === 'a4' ? 'A4' : 'Letter', 34, { fill: '#c9c0a8', 'font-weight': 800 })}` : text(320, 214, 'Nothing', 26, { fill: '#aab3d6', 'font-weight': 700 }),
    button('guide', `The slider, set to ${it.guide === 'a4' ? 'A4' : 'Letter'}`, box(226, 342, 188, 42, LINE, 21), box(it.guide === 'a4' ? 230 : 322, 346, 88, 34, '#f08a4b', 17), text(274, 369, 'A4', 17, { fill: it.guide === 'a4' ? LINE : '#fff', 'font-weight': 700 }), text(366, 369, 'Letter', 17, { fill: it.guide === 'letter' ? LINE : '#fff', 'font-weight': 700 })),
    pack('a4', 'A4', 58, '#2a7f86', '500 SHEETS'), pack('letter', 'Letter', 198, '#a4476a', '500, AMERICAN'), letter ? pack('mine', 'Your letter', 338, '#c23b3f', 'ONE SHEET') : '',
  );
}
export interface Look {
  /** It’s waiting for something in particular. */
  readonly lonely?: boolean;
  /** There’s a letter written. */
  readonly letter?: boolean;
  /** What the robin’s got. */
  readonly nest?: 'bare' | 'made';
  /** Just the printer, for the globe. */
  readonly home?: boolean;
}
export const stage = (it: Machine, look: Look = {}): string => {
  const inner = it.open === 'a' ? doorA(it) : it.open === 'b' ? doorB(it) : it.open === 'c' ? doorC(it, look) : it.open === 'tray' ? tray(it, look) : front(it, look);
  return `<g stroke="${LINE}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">${inner}</g>`;
};

/* ---- What comes out ---- */
const PICTURES: readonly string[] = [
  `${box(-10, -8, 20, 50, '#fff')}${path('M0-34q12 14 0 26q-12-12 0-26z', 'var(--star)')}${path('M-46 44q46-26 92 0-46 18-92 0z', 'var(--holly)')}${dot(-20, 42, 7, 'var(--berry)')}${dot(22, 42, 7, 'var(--berry)')}`,
  `${path('M-70 44q36-22 70-4t70-6v14H-70z', '#fff')}${path('M-30 34V0l-22 6 22-34 22 34-22-6', 'var(--holly)')}${path('M10-20h50q12 0 8-12M0-4h66M14 12h40q14 0 10 12', 'none')}`,
  `${path('M-60 10h84q26 0 36-18l6 0q0 30-36 34v18h16v10H-40V44h16V28q-30-2-36-18z', 'var(--soot)')}${path('M-14-14l30-22 10 14-30 20z', 'var(--berry)')}`,
  `${path('M-70 6h140v36H-70z', 'var(--star)')}${path('M-50 16l24 10 20-14 26 16 34-12', 'none', { stroke: '#fff' })}${path('M-24 6q-10-26 14-30 22 0 20 14 16-4 16 16z', '#fff')}${path('M-18-14l-14 4 14 4z', 'var(--berry)')}${dot(-10, -14, 2, 'var(--soot)')}`,
  `${path('M-70 46q30-30 70-14t70-8v24H-70z', '#fff')}${box(-26, -6, 52, 38, 'var(--berry)', 2)}${path('M-36-4L0-34 36-4z', '#fff')}${box(-6, 12, 14, 20, 'var(--star)', 1)}${dot(-50, -26, 3, 'var(--holly)')}${dot(52, -30, 3, 'var(--holly)')}`,
  `${path('M-26 44L0-10l26 54z', '#fff')}${dot(0, -18, 14, '#fff')}${path('M-10 6q-50-36-50 14 30 10 44 0zM10 6q50-36 50 14-30 10-44 0z', 'var(--star)')}${path('M-14-38a14 5 0 0 0 28 0 14 5 0 0 0-28 0', 'none', { stroke: 'var(--star)', 'stroke-width': 4 })}`,
  `${path('M-34 14q-6-34 30-32 38-2 36 30-4 18-32 18t-34-16z', '#fff')}${dot(-36, -8, 13, 'var(--soot)')}${path('M-18 28v18M22 28v18', 'none', { 'stroke-width': 6 })}${path('M-60 46h120', 'none', { stroke: 'var(--holly)', 'stroke-width': 5 })}${dot(-26, 10, 4, 'var(--berry)')}`,
  `${path('M0 40Q-60 4-40-22-20-42 0-16 20-42 40-22 60 4 0 40z', 'var(--berry)')}${path('M-14 4l10 10 20-22', 'none', { stroke: '#fff', 'stroke-width': 5 })}`,
];
/** A little picture at the top of a carol sheet, in whichever inks it’s been given. */
export function picture(which: number, slots: readonly (Ink | null)[]): string {
  const style = INKS.map((ink, i) => `--${ink}:${COLOURS[slots[i] ?? 'soot']}`).join(';');
  return `<svg viewBox="-80 -52 160 106" aria-hidden="true" style="${style}"><g stroke="var(--soot)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${PICTURES[which % PICTURES.length]!}</g></svg>`;
}

/* ---- The manual ---- */
const DIAGRAMS = {
  doors: `${path('M40 20h84l-6 20H46zM30 40h104v96H30z', '#fff')}${box(38, 56, 50, 42, '#bfe3e4', 3)}${box(94, 56, 32, 42, '#bfe3e4', 3)}${box(38, 104, 88, 24, '#bfe3e4', 3)}${box(134, 50, 14, 40, '#bfe3e4', 3)}${text(63, 84, 'A', 20)}${text(110, 84, 'B', 20)}${text(141, 76, 'C', 13)}${text(82, 121, 'Tray', 13)}${text(82, 35, 'Heaven', 11)}`,
  latches: latched(5).map((up, i) => `${box(30 + i * 42, 30, 26, 84, '#fff', 13)}${box(33 + i * 42, up ? 34 : 84, 20, 26, '#2a7f86', 5)}`).join('') + text(85, 138, 'for example, 4 to 6', 13),
  inks: `${[0, 1, 2, 3].map((i) => box(12 + i * 38, 46, 32, 62, i ? '#fff' : '#2a7f86', 4)).join('')}${text(28, 134, 'Soot', 13)}${[1, 2, 3].map((i) => text(28 + i * 38, 86, '?', 24)).join('')}`,
  corner: `${box(20, 40, 124, 18, '#fff', 9)}${box(20, 100, 124, 18, '#fff', 9)}${path('M64 62h84v32H64z', '#bfe3e4')}${path('M58 136h48l-10-9m10 9-10 9', 'none', { stroke: '#2a7f86', 'stroke-width': 5 })}`,
} as const;
export const diagram = (which: keyof typeof DIAGRAMS): string => `<svg viewBox="0 0 166 152" aria-hidden="true"><g stroke="${LINE}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" font-weight="700">${DIAGRAMS[which]}</g></svg>`;
