import type { Turn, Who } from './people';
import type { Mood } from './script';

/**
 * The film: everyone at home, drawn 480 by 270 with whoever it is in the middle 240, because a
 * split screen only shows that much. No ids in here, so that a room can be on screen twice.
 */
const box = (x: number, y: number, w: number, h: number, fill: string, r = 0, more = ''): string => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${more}/>`;
const dot = (x: number, y: number, rx: number, fill: string, ry = rx, more = ''): string => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;
const shape = (d: string, fill: string, more = ''): string => `<path d="${d}" fill="${fill}" ${more}/>`;
const line = (d: string, stroke: string, width = 3, more = ''): string => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const at = (x: number, y: number, inside: string, scale = 1, turn = 0): string => `<g transform="translate(${x} ${y}) scale(${scale}) rotate(${turn})">${inside}</g>`;
const row = (n: number, draw: (i: number) => string): string => Array.from({ length: n }, (_, i) => draw(i)).join('');
const wall = (fill: string, floor: string, y = 205): string => box(0, 0, 480, 270, fill) + box(0, y, 480, 70, floor);
/** Light from a lamp, thrown up a wall. */
const glow = (x: number, y: number, r: number, fill = '#ffe9b0'): string => row(9, (i) => dot(x, y, r * (1.1 - i * 0.11), fill, r * (1.1 - i * 0.11), 'opacity=".055"'));

const INK = '#241c2b';

/** A snowy night, seen through panes. */
function pane(x: number, y: number, w: number, h: number, frame: string): string {
  return (
    box(x - 6, y - 6, w + 12, h + 12, frame, 3) +
    box(x, y, w, h, '#22315c') +
    row(11, (i) => dot(x + 5 + ((i * 37) % (w - 10)), y + 5 + ((i * 53) % (h - 10)), 1.7, '#fff')) +
    shape(`M${x} ${y + h}v-${h * 0.18}q${w * 0.3} -${h * 0.14} ${w * 0.55} 0t${w * 0.45} ${h * 0.02}v${h * 0.16}z`, '#f3f6ff') +
    box(x + w / 2 - 2, y, 4, h, frame) + box(x, y + h / 2 - 2, w, 4, frame)
  );
}

interface Look {
  readonly skin: string;
  readonly shade: string;
  readonly cheek: string;
  readonly brow: string;
  /** Behind the head, over the head, and in front of the body. */
  readonly back?: string;
  readonly top?: string;
  readonly face?: string;
  readonly body: string;
  readonly cloth: string;
  readonly cuff: string;
  readonly lips?: string;
  readonly lashes?: boolean;
  /** How wide the head is, next to anyone else's. */
  readonly wide?: number;
  readonly brown?: string;
}

const BROWS: Record<Mood, string> = {
  plain: 'M217 91q8 -4 16 -1M247 90q8 -3 16 1',
  glad: 'M216 87q9 -6 17 -1M247 86q8 -5 17 1',
  sad: 'M217 93q8 -7 16 -7M247 86q8 0 16 7',
  shock: 'M216 82q8 -7 17 -3M247 79q9 -4 17 3',
  cross: 'M217 86q8 1 16 7M247 93q8 -6 16 -7',
};
const MOUTHS: Record<Mood, string> = {
  plain: 'M230 135q10 4 20 0',
  glad: 'M225 131q15 13 30 0',
  sad: 'M230 139q10 -7 20 0',
  shock: 'M236 136q4 -3 8 0',
  cross: 'M229 138q10 -5 22 -1',
};

function person(look: Look, mood: Mood): string {
  const { skin, shade, cheek, brow, body, cloth, cuff } = look;
  const wide = look.wide ?? 1;
  const lips = look.lips ?? '#8f3b3b';
  const happy = mood === 'glad';
  const eye = (x: number): string =>
    happy
      ? line(`M${x - 6} 106q6 -7 12 0`, INK, 3)
      : dot(x, 105, mood === 'shock' ? 7 : 6, '#fff', mood === 'shock' ? 8 : 6) + dot(x + 1, 105.5, 3.2, look.brown ?? INK) + dot(x + 2.2, 104, 1, '#fff') + (look.lashes ? line(`M${x - 6} 102q6 -7 13 -1l3 -3`, INK, 2.2) : '');
  return `<g class="sway">
    ${look.back ?? ''}
    ${shape('M224 140h32v36q-16 12 -32 0z', shade)}
    ${body}
    <g transform="translate(${240 - 240 * wide} 0) scale(${wide} 1)">
      ${dot(204, 110, 7, shade, 10)}${dot(276, 110, 7, shade, 10)}
      ${shape('M204 100q0 -40 36 -40t36 40q0 34 -13 46q-11 10 -23 10t-23 -10q-13 -12 -13 -46z', skin)}
      ${shape('M204 100q0 -40 36 -40q-19 10 -21 44q-1 36 12 51q-7 -2 -14 -9q-13 -12 -13 -46z', shade, 'opacity=".55"')}
      ${dot(217, 122, 7, cheek, 5, 'opacity=".6"')}${dot(263, 122, 7, cheek, 5, 'opacity=".6"')}
      <g class="blink">${eye(225)}${eye(255)}</g>
      ${line(BROWS[mood], brow, 3.6)}
      ${line('M239 106q-6 13 -1 15q4 1 7 -1', shade, 3)}
      <g class="shut">${line(MOUTHS[mood], lips, 3.4)}</g>
      <g class="open">${shape(happy ? 'M225 130q15 3 30 0q-2 18 -15 18t-15 -18z' : 'M230 134q10 -6 20 0q1 12 -10 12t-10 -12z', '#5a1626')}${shape(happy ? 'M228 131q12 2 24 0l-1 4h-22z' : 'M233 134q7 -3 14 0v2h-14z', '#fff')}</g>
      ${look.face ?? ''}
    </g>
    ${look.top ?? ''}
    ${shape('M332 270q6 -58 -20 -92l-22 14q12 34 -4 78z', cloth)}
    ${shape('M312 178l-22 14l-6 -13l20 -13z', cuff)}
    ${line('M281 86q12 0 12 12l-16 46q-3 9 -13 7', '#17131c', 9)}
    ${dot(280, 92, 9, '#17131c', 11)}${dot(262, 149, 8, '#17131c', 7)}
    ${line('M284 88q5 0 5 7', '#5b5268', 2)}
    ${shape('M280 166q-5 -12 1 -26q3 -6 9 -4q14 4 15 15q1 9 -6 21z', skin)}
    ${line('M281 139l14 3M279 147l15 3M279 155l14 3', shade, 2.4)}
  </g>`;
}
const shoulders = (fill: string, spread = 82): string => shape(`M${240 - spread} 270q2 -74 48 -88l${spread - 62} -14q14 14 28 0l${spread - 62} 14q46 14 48 88z`, fill);

const PINK = { skin: '#f3c3a4', shade: '#d9977b', cheek: '#ec8f7e' };
const PALE = { skin: '#f7d3bb', shade: '#dba98f', cheek: '#ee9c8c' };

const book = (x: number, y: number, h: number, fill: string, w = 9): string => box(x, y - h, w, h, fill) + box(x, y - h + 5, w, 2, '#e8c46a');
const books = (x: number, y: number, n: number): string => row(n, (i) => book(x + i * 10.5, y, 26 + ((i * 7) % 11), ['#8c2f39', '#2f5d50', '#c98b2c', '#34466e', '#6b3d5e'][i % 5]!));
const holly = (x: number, y: number, size = 1): string => at(x, y, shape('M0 0q-8 -10 -20 -5q4 8 20 5zM0 0q8 -10 20 -5q-4 8 -20 5z', '#2e7d4f') + dot(-3, 1, 3.4, '#d8392f') + dot(4, 2, 3.4, '#d8392f'), size);

/** Duchess, who will not be sitting up. */
const pig = (x: number, y: number, size = 1): string =>
  at(x, y, `${dot(0, 0, 50, '#f2a3a8', 31)}${dot(14, 13, 34, '#f7bcbc', 16)}${dot(-46, -8, 23, '#f2a3a8', 21)}${shape('M-40 -26l-3 -20l18 13z', '#dd828c')}${shape('M-58 -25q-17 0 -15 17q9 -1 19 -11z', '#dd828c')}${dot(-62, -2, 9, '#dd828c', 8)}${dot(-65, -2, 1.8, '#8e3f4c', 2.6)}${dot(-59, -2, 1.8, '#8e3f4c', 2.6)}${line('M-55 -13q4 -4 7 0M-42 -14q4 -4 7 0', '#5b2733', 2.4)}${line('M-55 9q6 5 12 1', '#8e3f4c', 2.4)}${line('M49 -8q10 -2 7 -9t-7 -1t6 9', '#dd828c', 3.4)}${row(2, (i) => box(-24 + i * 40, 22, 13, 15, '#dd828c', 4))}`, size);

const bosun = (x: number, y: number, size: number, talking: boolean): string =>
  at(
    x, y,
    `${shape('M-8 52q-18 50 -4 76l12 -12l10 14q6 -40 6 -74z', '#1f8a5b')}
    ${shape('M-34 4q-6 62 30 70q38 -4 36 -62q-4 -44 -36 -46q-30 4 -30 38z', '#2fae6d')}
    ${shape('M-24 26q-10 34 14 46q20 -20 14 -48z', '#1f8a5b')}${line('M-20 40q10 6 22 0M-18 54q8 5 18 0', '#59d08f', 3)}
    ${dot(0, -26, 35, '#2fae6d', 33)}${shape('M-26 -46q24 -28 52 -2q-22 -12 -52 2z', '#ffcf4d')}
    ${dot(10, -28, 15, '#fff6e2', 14)}
    ${shape('M27 -39q30 2 25 34q-6 -11 -23 -12z', '#5b4a3f')}
    <g class="${talking ? 'beak' : ''}">${shape('M27 -18q14 0 17 11q-9 7 -19 -1z', '#3d312b')}</g>
    <g class="blink">${dot(10, -29, 7, INK)}${dot(12.5, -31.5, 2.2, '#fff')}</g>
    ${line('M-14 73v12m8 -13v13', '#8a7350', 5)}`,
    size,
  );

interface Room {
  back: (done: ReadonlySet<Turn>) => string;
  look?: (done: ReadonlySet<Turn>) => Look;
  /** Instead of somebody with a telephone. */
  instead?: (mood: Mood) => string;
  front?: (done: ReadonlySet<Turn>) => string;
}

const mothersLamp = (x: number, y: number, shadeFill: string): string => glow(x, y, 90) + box(x - 3, y + 6, 6, 60, '#7b5a34') + shape(`M${x - 16} ${y - 20}h32l12 30h-56z`, shadeFill);
const passenger = (x: number, y: number, coat: string, skin: string, hat: string): string => shape(`M${x - 22} ${y + 70}q0 -46 22 -46t22 46z`, coat) + dot(x, y + 10, 13, skin, 15) + hat;

const ROOMS: Record<Who, Room> = {
  vicar: {
    back: () =>
      wall('#5b6b52', '#4a3427') + glow(240, 120, 150) +
      shape('M116 176V84q0 -40 34 -58q34 18 34 58v92z', '#d9cfb8') + shape('M124 170V86q0 -32 26 -48q26 16 26 48v84z', '#22315c') +
      row(9, (i) => dot(130 + ((i * 17) % 42), 60 + ((i * 29) % 90), 1.8, '#fff')) + shape('M124 170v-22q26 -16 52 0v22z', '#f3f6ff') + line('M150 38v132M124 100h52', '#d9cfb8', 4) +
      box(304, 40, 120, 160, '#6d4a30') + box(310, 46, 108, 66, '#3c2719') + box(310, 118, 108, 70, '#3c2719') + books(314, 112, 9) + books(314, 188, 5) + holly(330, 38, 0.9) + box(20, 60, 60, 80, '#e6d9b8', 2) + line('M50 74v50M34 92h32', '#7c5a36', 5),
    look: () => ({
      ...PALE, brow: '#e9e6e0', cloth: '#2a2532', cuff: '#efeae0',
      back: dot(205, 100, 13, '#efece6', 20) + dot(275, 100, 13, '#efece6', 20),
      body: shoulders('#2a2532') + shape('M221 164q19 14 38 0v13q-19 13 -38 0z', '#fff'),
      face: `<g fill="#fff" fill-opacity=".25" stroke="#3b3440" stroke-width="2.6"><circle cx="225" cy="106" r="12"/><circle cx="255" cy="106" r="12"/><path d="M237 105h6"/></g>`,
    }),
    front: () => at(160, 238, dot(0, 26, 34, '#c9a25f', 6) + shape('M-11 6h22l-4 18h-14z', '#4a7da8') + dot(0, 0, 10, '#fbeed6', 13)),
  },
  tripp: {
    back: () =>
      wall('#b98f6a', '#6e4c38', 215) +
      row(4, (r) => row(9, (i) => box(30 + i * 48, 14 + r * 46, 43, 41, '#5b3d2c') + (((i * 5 + r * 3) % 4) ? shape(`M${36 + i * 48} ${54 + r * 46}l4 -26l22 -3l3 29z`, ['#f5ead0', '#cfe0ea', '#f0c9b4'][(i + r) % 3]!) + box(52 + i * 48, 31 + r * 46, 7, 8, '#c5382f') : ''))) + glow(300, 40, 120),
    look: () => ({
      ...PALE, brow: '#8c8690', cloth: '#8a5a9c', cuff: '#f0e6f3', lips: '#b0364a', lashes: true,
      back: dot(240, 58, 22, '#aaa3b0', 18),
      top: shape('M200 104q-4 -46 40 -46t40 46q-8 -22 -26 -26q-16 14 -46 8z', '#b9b2bf') + line('M224 60q14 -8 30 0', '#918999', 2.5),
      body: shoulders('#8a5a9c') + shape('M218 170l22 34l22 -34q-20 12 -44 0z', '#f3e8d8') + dot(240, 206, 6, '#3fa39b') + dot(240, 206, 2.6, '#fff') + line('M194 270v-52', '#6e4480', 3),
      face: `<g fill="#fff" fill-opacity=".2" stroke="#b0364a" stroke-width="3"><path d="M211 98l27 4q0 16 -12 16t-15 -20zM269 98l-27 4q0 16 12 16t15 -20z"/></g>`,
    }),
    front: () => at(158, 240, box(-34, -14, 60, 44, '#c89b62', 2) + line('M-4 -14v44M-34 6h60', '#f2e6c8', 3) + box(4, -8, 14, 16, '#c5382f')),
  },
  dunnock: {
    back: () =>
      wall('#7b8a96', '#46525c') + glow(150, 50, 110) + box(128, 30, 56, 70, '#f2e8cf', 2) + dot(156, 58, 15, '#e59aa0', 13) + dot(156, 62, 6, '#c86f78', 5) + line('M140 84h32M146 91h20', '#5a5560', 3) +
      box(300, 28, 70, 52, '#e9dec2', 2) + line('M308 44h52M308 54h40M308 64h48', '#7c7683', 3) +
      line('M92 210a42 42 0 1 1 .1 0z', INK, 5) + row(8, (i) => line(`M92 168L${92 + 40 * Math.cos(i * 0.785)} ${168 + 40 * Math.sin(i * 0.785)}`, '#c9d1d8', 1.4)) + line('M92 168L150 150L128 210', '#2f6e58', 6) +
      box(388, 40, 60, 160, '#59656f') + row(4, (i) => line(`M${398 + i * 13} 48v144`, '#2f373e', 5)),
    look: (done) => ({
      ...PINK, brow: '#6a4226', cloth: '#27375e', cuff: '#c9d1d8',
      top: done.has('engaged') ? shape('M203 98q-6 -42 38 -42t37 42q-6 -20 -20 -24q-20 8 -40 0q-12 6 -15 24z', '#7a4c2b') : shape('M198 88q2 -58 42 -62q40 4 42 62q-42 -14 -84 0z', '#27375e') + dot(240, 24, 6, '#c9d1d8') + shape('M194 90q46 -20 92 0l-4 7q-42 -16 -84 0z', '#1a2643') + at(240, 60, shape('M0 -14l4 9l10 -2l-6 8l7 7l-10 1l-5 9l-5 -9l-10 -1l7 -7l-6 -8l10 2z', '#dfe5ea')),
      face: shape('M221 131q9 -11 19 -5q10 -6 19 5q-9 3 -19 0q-10 3 -19 0z', '#7a4c2b'),
      body: shoulders('#27375e') + box(222, 168, 36, 13, '#1f2c4d', 5) + row(4, (i) => dot(240, 196 + i * 20, 4, '#e2e7ea')) + line('M190 206h26', '#e2e7ea', 3),
    }),
  },
  queenie: {
    back: () =>
      wall('#7e2f3b', '#4b2028') + box(96, 24, 288, 130, '#4a2a1c', 4) + box(104, 32, 272, 114, '#c08a52') + glow(240, 80, 130, '#fff1c0') +
      row(2, (r) => box(100, 80 + r * 56, 280, 6, '#4a2a1c') + row(13, (i) => {
        const x = 110 + i * 21;
        const y = 80 + r * 56;
        const fill = ['#2e7d4f', '#d9a02d', '#8c2f39', '#e8dcc0', '#3a5f8a'][(i * 3 + r) % 5]!;
        return box(x, y - 26, 12, 26, fill, 3) + box(x + 3.5, y - 38, 5, 14, fill, 1) + box(x + 1, y - 18, 10, 9, '#fdf3dc');
      })) + line('M96 24q36 26 72 0t72 0t72 0t72 0', '#2e7d4f', 7) + row(5, (i) => dot(96 + i * 72, 26, 5, '#ffd35c')),
    look: () => ({
      ...PINK, brow: '#a23a1f', cloth: '#1f7f74', cuff: '#f7d3bb', lips: '#d1243a', lashes: true,
      back: shape('M190 128q-14 -40 6 -72q18 -30 44 -30t44 30q20 32 6 72q-10 12 -20 6h-60q-12 6 -20 -6z', '#cf4a24'),
      top: shape('M201 104q-6 -52 36 -58q46 0 43 58q-10 -8 -14 -26q-26 10 -46 0q-6 18 -19 26z', '#e0592c') + line('M216 54q20 -16 46 -2M210 68q8 -10 20 -12', '#f58a54', 4),
      face: dot(203, 128, 5, '#ffd35c', 8) + dot(277, 128, 5, '#ffd35c', 8),
      body: shape('M158 270q2 -70 44 -84l18 -12q20 26 40 0l18 12q42 14 44 84z', '#1f7f74') + shape('M208 176q32 40 64 0l-10 -8h-44z', '#f3c3a4') + line('M216 178q24 20 48 0', '#fff', 5, 'stroke-dasharray="1 7"'),
    }),
    front: (done) =>
      row(2, (i) => at(136 + i * 24, 226, box(-5, -26, 10, 40, '#f4ead4', 3) + shape('M-7 14h14v30h-14z', '#d9b45a') + dot(0, -30, 7, '#8c2f39', 8))) +
      (done.has('baby') ? at(196, 236, shape('M-30 4q0 -22 26 -24q34 0 40 22q-6 22 -36 22t-30 -20z', done.has('sisters') ? '#fffaf0' : '#d8d2b8') + (done.has('sisters') ? line('M-24 14q26 12 56 -4', '#e9d7a8', 3, 'stroke-dasharray="2 5"') : line('M-22 12h50', '#c5382f', 5)) + dot(-10, -4, 13, '#f0a898', 12) + line('M-17 -5q3 3 6 0M-8 -5q3 3 6 0M-13 2q3 2 6 0', INK, 2)) : ''),
  },
  augusta: {
    back: (done) =>
      wall('#33586b', '#5a3a2a') + row(8, (i) => box(i * 62, 0, 20, 205, '#2b4c5e')) + glow(330, 80, 120) +
      box(124, 22, 58, 74, '#d9a944', 2) + box(131, 29, 44, 60, '#2f3b4a') + dot(153, 54, 10, '#efc6a8', 12) + shape('M137 89q0 -22 16 -22t16 22z', '#1c2740') + shape('M139 46q14 -14 28 0l5 3h-38z', '#1c2740') + dot(147, 70, 2, '#ffd35c') + shape('M145 60q8 6 16 0v8q-8 6 -16 0z', '#fff') +
      box(304, 24, 74, 52, '#d9a944', 2) + box(310, 30, 62, 40, '#7da0a8') + shape('M322 60h38l-6 8h-26z', '#5b3d2c') + shape('M340 34v24h-16zM344 38v20h13z', '#fff') +
      box(20, 40, 70, 130, '#d9a944', 3) + box(27, 47, 56, 116, '#8fb0b5') +
      (done.has('plough') ? shape('M300 215q-4 -46 20 -50h110q22 4 18 50z', '#a53a4a') + box(292, 188, 168, 26, '#bd4c5b', 10) : shape('M300 215q-4 -46 20 -50h110q22 4 18 50z', '#a53a4a') + pig(376, 166, 0.95) + box(292, 194, 168, 22, '#bd4c5b', 10)),
    look: () => ({
      ...PALE, brow: '#cfc6cf', cloth: '#6b4a87', cuff: '#efe3d2', lips: '#a8455a', lashes: true,
      back: shape('M196 112q-16 -46 12 -70q30 -26 64 0q28 24 12 70q-40 -22 -88 0z', '#f1eef2'),
      top: shape('M202 98q-2 -44 38 -46q40 2 38 46q-10 -20 -24 -24q-16 6 -30 0q-14 6 -22 24z', '#fbf9fb') + line('M212 64q28 -22 56 0', '#e8c46a', 4) + row(5, (i) => dot(216 + i * 12, 58 - Math.sin((i / 4) * Math.PI) * 7, 3, i % 2 ? '#fff' : '#7fd3e6')),
      face: dot(203, 126, 4, '#fff', 5) + dot(277, 126, 4, '#fff', 5) + line('M212 118l6 2M268 118l-6 2', '#d3a08a', 1.6),
      body: shoulders('#6b4a87') + shape('M166 270q4 -76 58 -96q-10 50 -18 96zM314 270q-4 -76 -58 -96q10 50 18 96z', '#d8c3a2') + line('M219 172q21 26 42 0', '#fff', 6, 'stroke-dasharray="1 8"') + line('M215 178q25 40 50 0', '#fff', 6, 'stroke-dasharray="1 8"'),
    }),
    front: (done) => (done.has('admiral') ? bosun(172, 188, 0.6, false) : ''),
  },
  surgery: {
    back: () =>
      wall('#a9c4bd', '#5f7f7a') + glow(200, 90, 130, '#fff') + box(306, 26, 60, 96, '#fbf7ea', 2) +
      row(4, (r) => row(r + 1, (i) => box(336 - (r + 1) * (10 - r * 1.5) + i * 2 * (10 - r * 1.5), 34 + r * 21, 12 - r * 2.4, 15 - r * 2.6, INK))) +
      box(110, 42, 70, 6, '#6e4c38') + box(110, 98, 70, 6, '#6e4c38') + row(4, (i) => box(113 + i * 17, 24, 12, 18, ['#8c2f39', '#d9a02d', '#3a7f6a', '#4a5f9a'][i]!, 2) + box(115 + i * 17, 20, 8, 5, '#f5ead0')) + row(3, (i) => box(114 + i * 22, 74, 16, 24, ['#3a7f6a', '#e8dcc0', '#8c2f39'][i]!, 3)) +
      box(20, 50, 70, 130, '#e9eee6', 3) + line('M55 70v36M40 88h30', '#c5382f', 9),
    instead: () =>
      line('M170 214h140', '#8a5f38', 9) + line('M240 214v60', '#8a5f38', 8) + bosun(232, 128, 1.02, true) +
      line('M316 30q14 40 0 66', '#17131c', 3, 'stroke-dasharray="4 3"') + at(312, 124, line('M0 -24q16 0 16 14v26q0 14 -16 14', '#17131c', 9) + dot(-2, -24, 8, '#17131c', 10) + dot(-2, 30, 8, '#17131c', 10), 1, 8) + dot(272, 214, 7, '#e8c46a', 4),
  },
  ted: {
    back: (done) =>
      wall('#7a5636', '#c79a4f') + row(9, (i) => line(`M${i * 58} 0v205`, '#5e3f27', 3)) + shape('M0 0h480v18H0zM110 18l60 60h-14L96 18zM370 18l-60 60h14l60 -60z', '#4a2f1d') +
      glow(338, 66, 100) + line('M338 18v28', INK, 3) + box(326, 46, 24, 34, '#ffd97a', 5) + line('M324 46h28M324 82h28M332 46v36M344 46v36', INK, 4) +
      box(104, 150, 66, 7, '#5e3f27') + box(104, 172, 66, 7, '#5e3f27') + box(110, 136, 8, 72, '#5e3f27') + box(156, 136, 8, 72, '#5e3f27') +
      row(16, (i) => line(`M${10 + i * 31} ${214 + ((i * 13) % 30)}l14 -5`, '#e9c877', 3)) + (done.has('plough') ? pig(400, 200, 0.8) : line('M380 210h50l-6 26h-38z', '#59656f', 5)),
    look: () => ({
      skin: '#eea98a', shade: '#cf7d62', cheek: '#e0604f', brow: '#8a5a32', cloth: '#6f7a3c', cuff: '#e9dcb8', wide: 1.12,
      back: dot(202, 116, 11, '#a4703e', 22) + dot(278, 116, 11, '#a4703e', 22),
      top: shape('M192 88q-6 -40 48 -42q56 2 50 40q-46 -14 -98 2z', '#8a7a52') + shape('M188 90q44 -20 78 -10q8 10 -4 12q-38 -8 -74 4q-6 -2 0 -6z', '#6e6040') + line('M212 60q20 -8 44 -4M240 48v28', '#6e6040', 2),
      body: shoulders('#6f7a3c', 92) + shape('M214 168l26 40l26 -40q-24 14 -52 0z', '#c5382f') + line('M214 170l26 38M266 170l-26 38', '#59622d', 5) + line('M178 270l6 -40M300 270l-4 -30M160 240h40', '#8c9850', 2.5),
    }),
  },
  pym: {
    back: () =>
      wall('#d6b27a', '#7a5636') + box(110, 22, 260, 112, '#8a5f38', 3) + box(118, 30, 244, 96, '#2f5248') + line('M130 50h34M130 64h26M330 48l12 24h-24zM330 40v44', '#cfe3d6', 3) + row(6, (i) => dot(140 + i * 5, 96 + (i % 2) * 6, 2, '#cfe3d6')) + pane(26, 40, 58, 100, '#f5ead0') + pane(396, 40, 58, 100, '#f5ead0'),
    look: () => ({
      skin: '#e3ac86', shade: '#c18560', cheek: '#dd7d6b', brow: '#2f2230', cloth: '#2f7f5b', cuff: '#fff', lips: '#b03a48', lashes: true,
      back: shape('M194 140q-14 -70 20 -88q30 -12 54 2q30 20 18 86q-10 8 -20 2h-52q-10 6 -20 -2z', '#3a2a3b'),
      top: shape('M201 110q-6 -54 40 -54t39 54q-6 -20 -12 -28q-28 4 -46 -10q-6 24 -21 38z', '#4a364b') + shape('M202 74q36 -24 76 0l-2 7q-36 -20 -72 0z', '#c5382f'),
      body: shoulders('#f4ead8') + shape('M196 270v-66q12 -16 22 -30q22 34 44 0q10 14 22 30v66z', '#2f7f5b') + shape('M222 170q18 14 36 0l-4 10l-14 -4l-14 4z', '#fff'),
    }),
    front: () =>
      // A king, a shepherd, the front of a camel and a star.
      at(150, 222, shape('M-26 50q0 -34 26 -34t26 34z', '#7a4a9a') + dot(0, 0, 17, '#8d5a3a', 18) + shape('M-17 -8l-3 -20l11 8l9 -12l9 12l11 -8l-3 20q-17 -7 -34 0z', '#ffcf4d') + line('M-7 0h.1M7 0h.1', INK, 4.4) + shape('M-6 6q6 9 12 0z', '#5a1626')) +
      at(196, 244, shape('M-24 40q0 -30 24 -30t24 30z', '#5d86b5') + dot(0, 0, 15, '#f3c3a4', 16) + shape('M-19 14q-4 -36 19 -36t19 36q-6 0 -7 -18h-24q-1 18 -7 18z', '#f5ead0') + line('M-13 -9h26', '#c5382f', 4) + line('M-6 0h.1M6 0h.1', INK, 4) + shape('M-5 6q5 8 10 0z', '#5a1626')) +
      at(342, 224, shape('M-24 50q-2 -50 10 -66q18 -10 30 6q6 20 4 60z', '#d3a25c') + dot(-14, -12, 17, '#d3a25c', 13) + dot(-26, -8, 8, '#e6c088', 7) + shape('M-6 -22l2 -13l9 9z', '#b5813d') + line('M-16 -15h.1', INK, 5) + line('M-31 -4q6 5 11 1', INK, 2.4)) +
      at(112, 246, shape('M0 -34l9 20l22 2l-17 14l6 22l-20 -12l-20 12l6 -22l-17 -14l22 -2z', '#ffd35c') + dot(0, 0, 9, '#f7d3bb') + line('M-3 -1h.1M3 -1h.1', INK, 3)),
  },
  gale: {
    back: (done) =>
      wall('#4d6b5c', '#54423a') + glow(150, 60, 110) + line('M150 0v20', INK, 5) + dot(150, 50, 31, INK) + dot(150, 50, 26, '#fdf6e0') + line('M150 50v-17M150 50l11 8', INK, 4) + dot(150, 50, 3, INK) +
      box(302, 24, 70, 90, '#e9dec2', 2) + shape('M308 80q20 -40 58 -14v42h-58z', '#5d86b5') + shape('M308 108q26 -30 58 -14v14z', '#2e7d4f') + dot(352, 42, 8, '#ffd35c') +
      passenger(86, 142, '#7a4a3a', '#efc6a8', shape('M70 142q16 -22 32 0z', '#3b3440')) +
      passenger(402, 138, '#b5446a', '#7d4c31', dot(402, 138, 25, '#2f9a5f', 6) + shape('M387 138q0 -22 15 -22t15 22z', '#2f9a5f') + dot(417, 126, 5, '#ffd35c')) + box(424, 178, 44, 30, '#d9a944', 4) + line('M424 188h44', '#8a5f38', 3) +
      passenger(38, 146, '#34466e', '#a8714c', dot(38, 146, 20, '#3b3440', 4) + shape('M26 146v-16h24v16z', '#3b3440')) + box(48, 192, 34, 24, '#17131c', 4) + line('M58 192v-7h14v7', '#17131c', 4) +
      (done.has('supper') ? row(3, (i) => shape(`M${24 + i * 182} ${124 + (i % 2) * 6}l6 -14l7 9l7 -11l5 16z`, ['#ff6b57', '#6fd3c0', '#ffd35c'][i]!)) + row(4, (i) => dot(330 + i * 22, 206, 14, '#c98b2c', 8)) : ''),
    look: () => ({
      ...PINK, brow: '#5c5560', cloth: '#22304a', cuff: '#e9dcb8',
      back: dot(205, 106, 9, '#6d6672', 18) + dot(275, 106, 9, '#6d6672', 18),
      top: shape('M196 76q4 -30 44 -30t44 30v12h-88z', '#22304a') + box(198, 72, 84, 14, '#c5382f', 3) + shape('M206 87q34 -10 68 0q0 10 -34 7t-34 -7z', '#17131c') + dot(240, 64, 6, '#ffd35c'),
      face: line('M224 130q8 -7 15 -2q8 -5 17 2', '#5c5560', 4),
      body: shoulders('#22304a') + shape('M214 168l26 38l26 -38q-24 14 -52 0z', '#fff') + shape('M236 184h8l5 40l-9 10l-9 -10z', '#c5382f') + row(2, (i) => dot(222, 236 + i * 20, 3.6, '#ffd35c') + dot(258, 236 + i * 20, 3.6, '#ffd35c')) + line('M202 200q14 20 24 18', '#e8c46a', 2.6),
    }),
  },
  joan: {
    back: (done) =>
      wall('#59778a', '#3f4b55') + box(106, 22, 90, 118, '#c79a6a', 2) + line('M122 36v50M122 36m-6 -4q6 10 12 0M150 34l0 30M142 66h16v30h-16zM176 34v60M168 34h16', '#3a4149', 6) + glow(330, 60, 110) +
      // Half a bus.
      shape('M296 206V96q0 -22 22 -22h170v132z', '#c5382f') + box(310, 90, 46, 38, '#ffe9b0', 4) + box(366, 90, 46, 38, '#ffe9b0', 4) + box(422, 90, 60, 38, '#ffe9b0', 4) + box(296, 140, 190, 7, '#f5ead0') + dot(340, 206, 22, INK) + dot(340, 206, 9, '#c9d1d8') +
      shape('M6 212q2 -66 44 -70q36 4 48 70z', '#e8b02f') + line('M20 206q6 -46 32 -56M46 206q0 -40 14 -54M72 206q-2 -30 -8 -48', '#b98216', 4) + (done.has('plough') ? row(9, (i) => dot(8 + i * 15, 210 - (i % 3) * 9, 13, '#fff', 9)) : ''),
    look: () => ({
      skin: '#eab590', shade: '#c98a66', cheek: '#e57f6c', brow: '#5e3a1f', cloth: '#3f6fa3', cuff: '#e9dcb8',
      back: shape('M200 112q-8 -40 14 -54h52q22 14 14 54z', '#7a4a28'),
      top: shape('M199 92q-2 -46 42 -46t40 46q-40 -22 -82 0z', '#e0402f') + row(7, (i) => dot(210 + i * 10, 76 - Math.sin((i / 6) * Math.PI) * 15, 3, '#fff')) + shape('M228 50q-18 -26 -24 -8q0 10 24 8zM236 48q14 -28 24 -12q2 12 -24 12z', '#e0402f') + shape('M205 98q8 -14 24 -14q-6 12 -24 14z', '#8d5933'),
      face: line('M261 116l10 -4M262 121l7 -1', '#4c4148', 3.4),
      body: shoulders('#f0e2c4') + shape('M182 270v-62l20 -28h14l8 34h32l8 -34h14l20 28v62z', '#3f6fa3') + dot(222, 214, 4.5, '#ffd35c') + dot(258, 214, 4.5, '#ffd35c') + box(222, 232, 36, 24, '#355f8d', 3) + line('M234 238v-20', '#c9d1d8', 5),
    }),
  },
  desmond: {
    back: () =>
      wall('#e0b98a', '#8a5f38') + box(20, 60, 74, 150, '#b0583c') + shape('M30 176v-50q0 -28 27 -28t27 28v50z', '#2a1714') + dot(57, 160, 20, '#ff9a3c', 16) + glow(80, 150, 130, '#ffb65c') +
      row(3, (r) => box(104, 62 + r * 50, 82, 7, '#6e4c38') + box(296, 62 + r * 50, 160, 7, '#6e4c38') + row(3, (i) => dot(120 + i * 25, 52 + r * 50, 13, i % 2 ? '#c98b2c' : '#a9692a', 11) + line(`M${114 + i * 25} ${48 + r * 50}l11 -2`, '#f0c377', 2.4)) + row(5, (i) => box(302 + i * 30, 42 + r * 50, 26, 20, (i + r) % 2 ? '#b97a30' : '#d29a4a', 8) + line(`M${309 + i * 30} ${47 + r * 50}l5 8M${318 + i * 30} ${47 + r * 50}l5 8`, '#f3d39a', 2.2))) + holly(145, 24),
    look: () => ({
      skin: '#7d4c31', shade: '#5c3420', cheek: '#a3553c', brow: INK, cloth: '#f7f1e4', cuff: '#e2d6c0', lips: '#4a1f1a',
      back: dot(205, 96, 8, '#1d161b', 18) + dot(275, 96, 8, '#1d161b', 18),
      top: shape('M204 80q-22 -14 -10 -32q10 -14 24 -6q8 -18 26 -14q14 -8 24 8q20 -2 20 16q0 18 -14 28q-34 -10 -70 0z', '#fffaf0') + shape('M205 72q35 -10 70 0v14q-35 -10 -70 0z', '#e7dcc8'),
      face: line('M226 129q7 -4 14 -1q7 -3 14 1', '#1d161b', 3.6),
      body: shoulders('#f7f1e4') + shape('M216 168q24 16 48 0l-8 22h-32z', '#c5382f') + row(3, (i) => dot(222, 206 + i * 22, 3.6, '#b8ab94') + dot(258, 206 + i * 22, 3.6, '#b8ab94')),
    }),
    front: () => at(160, 242, dot(0, 22, 44, '#e9e3d4', 7) + box(-32, -14, 64, 34, '#3a2018', 6) + dot(0, -14, 32, '#54301f', 8) + holly(0, -18, 1)),
  },
  pocket: {
    back: (done) =>
      wall(done.has('santa') ? '#8a5a52' : '#4d4550', '#3a2a2c') + row(12, (i) => line(`M${20 + i * 40} 0v205`, done.has('santa') ? '#7a4c46' : '#443c48', 6)) + mothersLamp(138, 90, '#d9a35c') + box(108, 158, 60, 7, '#5e3f27') +
      box(296, 128, 160, 10, '#7b5a42') + box(306, 138, 140, 72, '#5a4030') + box(326, 152, 100, 58, '#17131c') + (done.has('santa') ? shape('M346 210q-6 -24 14 -34q0 14 10 10q-2 -20 14 -30q2 26 16 34q8 8 4 20z', '#ff8a3c') : dot(376, 206, 20, '#7a3b2c', 5)) +
      box(318, 88, 34, 40, '#d9a944', 2) + box(323, 93, 24, 30, '#e9dcc6') + dot(335, 106, 7, '#c98f70', 8) + shape('M325 123q0 -11 10 -11t10 11z', '#7d5aa0') + shape('M327 105q0 -12 8 -12t8 12q-8 -7 -16 0z', '#5e3f27') + box(388, 104, 26, 24, '#8a5f38', 3) + dot(401, 116, 8, '#fdf6e0') + line('M401 116v-5M401 116h4', INK, 2),
    look: (done) => {
      const red = done.has('santa');
      return {
        ...PINK, brow: '#f2f0ee', cloth: red ? '#d1302b' : '#7a6248', cuff: red ? '#fff' : '#cdbb9d',
        back: dot(204, 104, 10, '#f2f0ee', 18) + dot(276, 104, 10, '#f2f0ee', 18),
        body: shoulders(red ? '#d1302b' : '#7a6248', 88) + (red ? shape('M226 190h28v80h-28z', '#fff') : shape('M216 168l24 42l24 -42q-20 12 -48 0z', '#d8cfb9') + line('M240 210v60', '#5e4a35', 3) + row(2, (i) => dot(246, 226 + i * 20, 3.6, '#3a2a2c'))),
        face: shape('M205 112q4 14 14 16q8 -8 21 -3q13 -5 21 3q10 -2 14 -16q8 50 -10 68q-14 16 -25 20q-11 -4 -25 -20q-18 -18 -10 -68zM229 133q11 -5 22 0q-2 9 -11 9t-11 -9z', '#fbfaf8', 'fill-rule="evenodd"') + line('M224 168q4 10 10 14M256 168q-4 10 -10 14', '#dcd8d6', 2.6),
        top: red ? shape('M200 84q4 -52 48 -50q44 6 56 54q-20 -16 -30 -10z', '#d1302b') + box(196, 74, 90, 17, '#fff', 8) + dot(304, 92, 10, '#fff') : line('M226 66q14 -7 30 0', '#fbe0cc', 4),
      };
    },
  },
  toby: {
    back: (done) =>
      wall('#4a5f9a', '#5a4030') + row(6, (r) => row(9, (i) => dot(24 + i * 56 + (r % 2) * 28, 20 + r * 34, 3, '#7f95cf'))) + pane(116, 34, 62, 86, '#f5ead0') + dot(162, 52, 9, '#ffeeb0') +
      (done.has('santa') ? at(134, 88, box(-10, -8, 22, 22, '#3a2f3c') + shape('M-10 -8l11 -10l11 10z', '#fff') + box(-6, -4, 14, 16, '#ffd97a') + shape('M-3 12q0 -9 4 -9t4 9z', '#d1302b') + dot(1, 1, 2.6, '#fff')) : '') +
      box(300, 100, 9, 106, '#e9dcc0') + row(6, (i) => box(322 + i * 24, 92 - i * 14, 7, 112 + i * 14, '#e9dcc0')) + line('M302 100L480 0', '#8a5f38', 11) + at(324, 140, shape('M0 0h22v36q14 4 14 12q-2 8 -14 8h-10q-12 0 -12 -14z', '#d1302b') + box(-3, -6, 28, 12, '#fff', 4)),
    look: () => ({
      ...PALE, cheek: '#f0806f', brow: '#a86a2a', cloth: '#7fb4d6', cuff: '#fff',
      top: shape('M202 100q-10 -46 32 -48q-2 -12 10 -12q-2 6 4 10q40 2 31 50q-6 -10 -10 -20q-10 6 -18 0q-8 8 -18 0q-8 8 -16 2q-6 6 -15 18z', '#c98236'),
      face: row(5, (i) => dot([214, 220, 217, 262, 267][i]!, [117, 119, 123, 118, 121][i]!, 1.2, '#c0704f')) ,
      body: shoulders('#7fb4d6', 72) + line('M190 270v-70M206 270v-88M274 270v-88M290 270v-70M222 270v-92M258 270v-92', '#fff', 4) + shape('M218 170l22 18l22 -18l6 12l-20 18h-16l-20 -18z', '#a8d0e8') + row(3, (i) => dot(240, 208 + i * 20, 4, '#fff')),
    }),
    front: () => at(170, 236, dot(0, 24, 24, '#a9692a', 24) + dot(0, -8, 18, '#a9692a', 17) + dot(-14, -22, 7, '#a9692a') + dot(14, -22, 7, '#a9692a') + dot(0, -2, 8, '#e3b877', 6) + dot(0, -5, 3, INK, 2.4) + line('M-7 -12h.1M7 -12h.1', INK, 4)),
  },
  clock: {
    back: () => box(0, 0, 480, 270, '#2b3f63') + row(24, (i) => shape(`M240 128L${240 + 400 * Math.cos((i / 24) * Math.PI * 2)} ${128 + 400 * Math.sin((i / 24) * Math.PI * 2)}L${240 + 400 * Math.cos(((i + 0.5) / 24) * Math.PI * 2)} ${128 + 400 * Math.sin(((i + 0.5) / 24) * Math.PI * 2)}z`, '#35507d')),
    instead: () =>
      dot(240, 132, 106, '#d9a944') + dot(240, 132, 97, '#fdf6e0') + row(12, (i) => at(240, 132, box(-3, -90, 6, i % 3 ? 10 : 18, INK, 2), 1, i * 30)) +
      `<g class="tick">${line('M240 132L240 60', INK, 6)}</g>${line('M240 132L206 158', INK, 7)}${dot(240, 132, 8, '#c5382f')}` +
      line('M196 112q12 9 24 0M260 112q12 9 24 0', INK, 4) + line('M198 118l-5 6M208 121l-1 7M218 118l4 6M262 118l-4 6M272 121l1 7M282 118l5 6', INK, 2.6) +
      dot(192, 144, 11, '#f0a898', 7, 'opacity=".7"') + dot(288, 144, 11, '#f0a898', 7, 'opacity=".7"') +
      `<g class="shut">${shape('M222 166q9 -9 18 -3q9 -6 18 3q-18 16 -36 0z', '#d1243a')}</g><g class="open">${shape('M222 166q9 -10 18 -4q9 -6 18 4q-2 20 -18 20t-18 -20z', '#d1243a')}${dot(240, 172, 10, '#5a1626', 7)}</g>`,
  },
  trunks: {
    back: () => box(0, 0, 480, 270, '#4a3a5c') + glow(240, 60, 140) + row(5, (r) => row(15, (i) => dot(24 + i * 31, 24 + r * 34, 6, '#e8c46a') + dot(24 + i * 31, 24 + r * 34, 3, INK))) + line('M52 58q40 150 120 60M330 92q20 90 100 -34M392 160q-40 60 -80 -34', '#c5382f', 5) + line('M114 24q10 130 60 102M424 24q10 120 -62 136', '#f5ead0', 5),
    look: () => ({
      skin: '#a8714c', shade: '#835033', cheek: '#c4644e', brow: INK, cloth: '#d9763a', cuff: '#fff', lips: '#c22a40', lashes: true,
      back: row(9, (i) => dot(240 + Math.cos((i / 8) * Math.PI) * 44, 108 - Math.sin((i / 8) * Math.PI) * 52, 17, '#2a1d25')) + dot(196, 126, 14, '#2a1d25') + dot(284, 126, 14, '#2a1d25'),
      top: shape('M204 96q-2 -38 36 -38t36 38q-14 -20 -34 -16q-20 -4 -38 16z', '#2a1d25') + line('M200 104q-2 -58 40 -58t40 58', '#c9d1d8', 5),
      body: shoulders('#d9763a') + shape('M214 169q26 26 52 0l8 12q-34 28 -68 0z', '#fff') + dot(240, 194, 5, '#ffd35c'),
      face: `<g fill="#fff" fill-opacity=".2" stroke="#ffd35c" stroke-width="3"><path d="M211 98l27 4q0 16 -12 16t-15 -20zM269 98l-27 4q0 16 12 16t15 -20z"/></g>`,
    }),
  },
};

/** One room, with whoever lives in it. */
export function room(who: Who, mood: Mood, done: ReadonlySet<Turn>): string {
  const { back, look, instead, front } = ROOMS[who];
  return `<svg viewBox="0 0 480 270" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${back(done)}${instead ? instead(mood) : look ? person(look(done), mood) : ''}${front ? front(done) : ''}</svg>`;
}
/** Just the back wall, for before anyone has rung. */
export const lonely = (): string =>
  `<svg viewBox="0 0 480 270" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${box(0, 0, 480, 270, '#1d2b52')}${row(60, (i) => dot((i * 83) % 480, (i * 47) % 200, 0.8 + (i % 3) * 0.6, '#fff'))}${dot(378, 48, 20, '#fff3c9')}${shape('M0 190q90 -60 190 -26t170 -14t120 10v110H0z', '#a9b9de')}
  ${row(9, (i) => at(40 + i * 50, 188 + ((i * 17) % 22), box(-15, -18, 30, 24, '#2a2338') + shape('M-20 -17l20 -20l20 20z', '#fff') + box(-9, -12, 7, 9, '#ffd97a') + box(3, -12, 7, 9, (i % 3) ? '#ffd97a' : '#3b3350') + box(8, -36, 5, 12, '#2a2338')))}
  ${at(352, 176, box(-9, -44, 18, 50, '#2a2338') + shape('M-12 -43l12 -34l12 34z', '#fff') + box(-3, -36, 6, 10, '#ffd97a'))}
  ${shape('M0 214q120 -26 240 0t240 -4v60H0z', '#f3f6ff')}${row(5, (i) => line(`M${30 + i * 105} 262v-66M${18 + i * 105} 202h24`, '#2a2338', 4))}${line('M-75 202q52 22 105 0t105 0t105 0t105 0t105 0t105 0', '#2a2338', 1.6)}</svg>`;
