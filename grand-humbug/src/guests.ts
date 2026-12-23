import type { Guest } from './clues';
import type { Kind } from './kinds';

/*
 * Every guest is drawn in a box 120 wide and 112 tall. The eyes are always at
 * the same height, so that one pair of glasses, hat or scarf fits everyone.
 */
export const BOX = { wide: 120, tall: 112 } as const;

const INK = '#2b1420';

interface Look {
  readonly body: string;
  /** Ears and whatever else is behind the head. */
  readonly behind?: string;
  readonly head: string;
  /** Muzzle, nose and markings, over the head and under the eyes. */
  readonly face: string;
  readonly mouth: string;
  /** Where the brim of a hat rests. */
  readonly brim?: number;
  /** How far the eyes are from the middle. */
  readonly eyes?: number;
}

const ellipse = (x: number, y: number, rx: number, ry: number, fill: string, more = ''): string => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;
const shape = (d: string, fill: string, more = ''): string => `<path d="${d}" fill="${fill}" ${more}/>`;
const line = (d: string, stroke = INK, width = 2.2): string => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
/** Draw something on the left and again, mirrored, on the right. */
const both = (part: string): string => `${part}<g transform="translate(120 0) scale(-1 1)">${part}</g>`;
const shoulders = (fill: string): string => shape('M18 114q2-28 24-31h36q22 3 24 31z', fill);

const LOOKS: Record<Kind, Look> = {
  fox: {
    body: shoulders('#c9541f') + shape('M42 114q2-24 18-28 16 4 18 28z', '#fff3e3'),
    behind: both(shape('M30 48 27 14q15 4 25 18z', '#dd6426') + shape('M33 38 32 22q8 3 13 10z', '#5a2418')),
    head: shape('M28 46q4-20 32-20t32 20q6 12-6 24L60 90 34 70Q22 58 28 46z', '#dd6426'),
    face: both(shape('M25 56q16 0 25 12l10 20-26-18q-9-7-9-14z', '#fff3e3')) + ellipse(60, 85, 5.5, 4, INK),
    mouth: '',
  },
  bear: {
    body: shoulders('#6d4128'),
    behind: both(ellipse(33, 33, 11, 11, '#7d4c2f') + ellipse(33, 34, 5.5, 5.5, '#c58c62')),
    head: ellipse(60, 56, 34, 31, '#7d4c2f'),
    face: ellipse(60, 70, 15, 12, '#d9a77c') + ellipse(60, 64, 6, 4.2, INK),
    mouth: line('M60 67v5M53 74q7 5 14 0'),
  },
  rabbit: {
    body: shoulders('#b9a9a0') + ellipse(60, 112, 17, 22, '#fbf4ee'),
    behind: both(shape('M42 40Q24 6 36 1q14-2 18 34z', '#cbbcb2') + shape('M43 34Q32 9 38 7q8 0 11 26z', '#f0a6ac')),
    head: ellipse(60, 58, 29, 29, '#cbbcb2'),
    face: both(ellipse(51, 72, 10, 8, '#fbf4ee')) + shape('M55 64h10l-5 6z', '#e0707e') + shape('M56 77h8v7q-4 2-8 0z', '#fff'),
    mouth: line('M60 70v5M52 76q4 3 8-1 4 4 8 1'),
    brim: 34,
  },
  penguin: {
    body: shoulders('#26304a') + shape('M36 114q0-28 24-30 24 2 24 30z', '#fdf8f0'),
    head: ellipse(60, 56, 31, 31, '#26304a'),
    face: both(ellipse(49, 59, 15, 19, '#fdf8f0')) + ellipse(60, 72, 14, 12, '#fdf8f0') + both(ellipse(38, 70, 5, 3.4, '#f3a9a0')),
    mouth: shape('M50 66q10-8 20 0-4 11-10 12-6-1-10-12z', '#f0982f') + line('M50 66q10 5 20 0', '#a85c10', 1.8),
    eyes: 11,
  },
  owl: {
    body: shoulders('#8a6440') + both(line('M46 98q5 5 10 0M40 107q5 5 10 0', '#5e4028', 2)),
    behind: both(shape('M34 44 24 18q18 2 27 12z', '#8a6440')),
    head: ellipse(60, 57, 34, 30, '#a37a50'),
    face: both(ellipse(46, 55, 16.5, 17, '#f4e2c4')) + shape('M60 40 48 28h24z', '#8a6440'),
    mouth: shape('M54 62h12l-6 13z', '#f0a630'),
    eyes: 13,
  },
  reindeer: {
    body: shoulders('#85552f') + ellipse(60, 112, 15, 22, '#ead0ac'),
    behind:
      both(line('M44 34Q34 26 32 6M34 21 20 14M33 13l9-8', '#5b3a26', 5)) + both(shape('M34 46Q14 32 12 42q4 14 22 14z', '#9c673b')),
    head: shape('M32 48q2-22 28-22t28 22q0 14-8 22-4 20-20 20T40 70q-8-8-8-22z', '#9c673b'),
    face: ellipse(60, 77, 17, 13, '#ead0ac') + ellipse(60, 71, 8, 6.5, '#d7263d') + ellipse(57, 69, 2.4, 1.6, '#ff9aa5'),
    mouth: line('M53 83q7 4 14 0'),
    brim: 34,
  },
  cat: {
    body: shoulders('#3c3a4c'),
    behind: both(shape('M31 50 28 16q15 5 23 17z', '#4a485e') + shape('M34 40 33 25q8 4 11 11z', '#e59aa3')),
    head: ellipse(60, 57, 33, 28, '#4a485e'),
    face: both(ellipse(53, 72, 8, 6.5, '#efe8ec')) + shape('M55.500 64h9l-4.500 5z', '#e59aa3') + both(line('M40 70 20 66M40 74 21 77', '#efe8ec', 1.6)),
    mouth: line('M60 69v3M53 73q4 4 7-1 3 5 7 1'),
  },
  mouse: {
    body: shoulders('#8f97ab') + ellipse(60, 112, 15, 20, '#e6e8f0'),
    behind: both(ellipse(29, 33, 18, 18, '#a3abc0') + ellipse(30, 34, 11.5, 11.5, '#f2b3b8')),
    head: shape('M32 52q4-22 28-22t28 22q0 18-28 34Q32 70 32 52z', '#a3abc0'),
    face: ellipse(60, 82, 5.5, 4.6, '#e0707e') + both(line('M50 76 30 74M50 79l-18 5', '#5d6478', 1.6)),
    mouth: '',
    brim: 35,
  },
  hedgehog: {
    body: shoulders('#6b4a3a') + ellipse(60, 112, 18, 24, '#efd3ae'),
    behind: shape(
      'M60 14l7 9 9-6 4 10 11-2 0 11 11 2-4 10 9 6-8 8 5 10-10 4 0 11-11-1-23 8-23-8-11 1 0-11-10-4 5-10-8-8 9-6-4-10 11-2 0-11 11 2 4-10 9 6z',
      '#6b4a3a',
    ),
    head: shape('M34 56q0-10 12-12 6-8 14-8t14 8q12 2 12 12 0 16-26 32Q34 72 34 56z', '#efd3ae'),
    face: ellipse(60, 80, 6, 5, INK) + both(ellipse(42, 68, 5, 3.4, '#eba58d')),
    mouth: '',
    brim: 36,
  },
  badger: {
    body: shoulders('#55555f'),
    behind: both(ellipse(34, 34, 9, 9, '#2e2d37') + ellipse(34, 35, 4.5, 4.5, '#f7f1ea')),
    head: shape('M29 52q3-24 31-24t31 24q0 20-14 26-6 12-17 12T43 78Q29 72 29 52z', '#f7f1ea'),
    face: both(shape('M43 30q12 6 13 28l-6 20q-14-4-17-20 0-18 10-28z', '#2e2d37')) + ellipse(60, 82, 7, 5, INK),
    mouth: '',
    eyes: 12,
  },
  walrus: {
    body: shoulders('#84594f'),
    head: shape('M28 54q2-26 32-26t32 26q2 30-32 32Q26 84 28 54z', '#9c6b5f'),
    face:
      both(shape('M46 78h9l-2 25q-5 3-6-2z', '#fffaf0')) +
      both(ellipse(47, 74, 16, 11, '#cf9f8c')) +
      ellipse(60, 65, 6.5, 4.4, INK) +
      both([[40, 72], [47, 77], [38, 78], [50, 70]].map(([x, y]) => ellipse(x!, y!, 1.2, 1.2, '#7a4a40')).join('')),
    mouth: '',
  },
  snowman: {
    body: ellipse(60, 112, 40, 30, '#e9f1f6') + ellipse(60, 103, 3, 3, INK),
    head: ellipse(60, 57, 31, 31, '#fafdff') + shape('M34 73a31 31 0 0 0 57-16q-8 26-57 16z', '#cfdfe9'),
    face: shape('M56 62q-2 6 4 8l26 4q-14-13-30-12z', '#ef7d22') + both(ellipse(39, 69, 5, 3.4, '#f3b9b9')),
    mouth: [[47, 75], [53, 79], [60, 80], [67, 79]].map(([x, y]) => ellipse(x!, y!, 1.8, 1.8, INK)).join(''),
  },
};

const WOOL = ['#d7263d', '#1f7a6c', '#e6a11f', '#3658a8', '#8a3f8f'] as const;

/** Four shapes that nobody would call anything but a hat. */
function hat(brim: number, style: number, colour: string): string {
  const cap = [
    // Woolly, with a bobble.
    shape('M36 4q2-26 24-26T84 4z', colour) + `<rect x="33" y="-3" width="54" height="12" rx="6" fill="#fff3e3"/>` + ellipse(60, -24, 8, 8, '#fff3e3'),
    // Father Christmas's.
    shape('M36 4q4-28 28-28 24 1 28 28l-12 0z', '#d7263d') + `<rect x="33" y="-3" width="54" height="12" rx="6" fill="#fff"/>` + ellipse(93, 4, 7, 7, '#fff'),
    // A top hat with a ribbon.
    shape('M42 5 39-26h42L78 5z', '#4d316b') + shape('M41.500-4h37L78 5H42z', colour) + `<rect x="28" y="2" width="64" height="7" rx="3.500" fill="#4d316b"/>`,
    // A bowler.
    shape('M38 4q0-24 22-24T82 4z', '#3f8f5f') + shape('M38 4v-7h44v7z', colour) + shape('M26 1q34 8 68 0-2 9-12 9H38q-10 0-12-9z', '#3f8f5f'),
  ][style]!;
  return `<g transform="translate(0 ${brim})">${cap}</g>`;
}

function scarf(colour: string, stripe: string): string {
  return (
    shape('M30 84q30 14 60 0 6 8-1 14-29 12-58 0-7-6-1-14z', colour) +
    shape('M70 95l15-3 5 24H75z', colour) +
    line('M42 90l-3 10M54 93l-1 10M66 93l1 10M77 107l10-2', stripe, 3)
  );
}

function glasses(eyes: number, round: boolean): string {
  const lens = round
    ? `<circle cx="${60 - eyes}" cy="54" r="10.500" fill="#fff" fill-opacity=".14" stroke="#e2a52a" stroke-width="3"/>`
    : `<rect x="${60 - eyes - 11}" y="45" width="21" height="17" rx="5" fill="#fff" fill-opacity=".14" stroke="#c2203a" stroke-width="3"/>`;
  return both(lens) + line(`M${60 - eyes + 10.5} 53q${eyes - 10.5}-3 ${2 * (eyes - 10.5)} 0`, round ? '#e2a52a' : '#c2203a', 3);
}

export type Mood = 'awake' | 'asleep' | 'caught';

/** The inside of an SVG that is 120 by 112. `seed` picks clothes of their own. */
export function guestArt({ kind, wears }: Guest, seed: number, mood: Mood = 'awake'): string {
  const look = LOOKS[kind];
  const eyes = look.eyes ?? 12;
  const colour = WOOL[seed % WOOL.length]!;
  const pale = kind === 'cat' || kind === 'badger' || kind === 'penguin';
  const eye =
    mood === 'asleep'
      ? both(line(`M${60 - eyes - 5} 54q5 5 10 0`, kind === 'cat' || kind === 'badger' ? '#fff3e3' : INK, 2.6))
      : `<g class="eyes">${both(
          (kind === 'cat' || kind === 'badger' ? ellipse(60 - eyes, 54, 5.6, 6.2, kind === 'cat' ? '#f5cf4b' : '#fff') : kind === 'owl' ? ellipse(60 - eyes, 54, 8, 8, '#f7c332') : '') +
            ellipse(60 - eyes, 54, pale ? 3.4 : 4, pale ? 4.6 : 5, INK) +
            ellipse(60 - eyes + 1.4, 52, 1.4, 1.6, '#fff'),
        )}</g>`;
  const crumbs =
    mood === 'caught'
      ? [[45, 80], [50, 86], [73, 82], [68, 88], [77, 76], [42, 74]].map(([x, y], i) => ellipse(x!, y!, 3.4 - (i % 2), 2.8 - (i % 2) * 0.6, i % 2 ? '#7a3d17' : '#e0a458', 'stroke="#fff3e3" stroke-width=".8"')).join('')
      : '';
  return [
    look.behind ?? '',
    look.body,
    look.head,
    look.face,
    look.mouth,
    eye,
    wears.scarf ? scarf(WOOL[(seed + 2) % WOOL.length]!, seed % 2 ? '#fff3e3' : '#ffd98a') : '',
    wears.glasses ? glasses(eyes, seed % 2 === 0) : '',
    wears.hat ? hat(look.brim ?? 33, seed % 4, colour) : '',
    crumbs,
  ].join('');
}

/** The panda who keeps the front desk at night. */
export const PORTER = `
  <path d="M8 172q4-54 42-60h40q38 6 42 60z" fill="#8e1f35"/>
  <path d="M58 112h24l-3 60H61z" fill="#fff3e3"/><path d="M58 112 70 128l12-16v14l-12 6-12-6z" fill="#2b1420"/>
  <g fill="#e9b94c"><circle cx="48" cy="134" r="4"/><circle cx="92" cy="134" r="4"/><circle cx="47" cy="152" r="4"/><circle cx="93" cy="152" r="4"/><path d="M12 128q10-14 26-14l-6 12q-10 0-20 2zM128 128q-10-14-26-14l6 12q10 0 20 2z"/></g>
  <circle cx="30" cy="42" r="16" fill="#2b1420"/><circle cx="110" cy="42" r="16" fill="#2b1420"/>
  <ellipse cx="70" cy="76" rx="50" ry="44" fill="#fdfaf5"/>
  <path d="M34 104q36 24 72 0-14 16-36 16t-36-16z" fill="#e4d9d3"/>
  <ellipse cx="47" cy="78" rx="13" ry="16" fill="#2b1420" transform="rotate(24 47 78)"/><ellipse cx="93" cy="78" rx="13" ry="16" fill="#2b1420" transform="rotate(-24 93 78)"/>
  <g class="eyes"><circle cx="49" cy="77" r="6" fill="#fff"/><circle cx="91" cy="77" r="6" fill="#fff"/><circle cx="50" cy="78" r="3.400" fill="#2b1420"/><circle cx="90" cy="78" r="3.400" fill="#2b1420"/></g>
  <circle cx="33" cy="95" r="7" fill="#f6a9a6"/><circle cx="107" cy="95" r="7" fill="#f6a9a6"/>
  <ellipse cx="70" cy="90" rx="7" ry="5" fill="#2b1420"/><path d="M60 99q5 5 10 0 5 5 10 0" fill="none" stroke="#2b1420" stroke-width="3" stroke-linecap="round"/>
  <path d="M42 38 45 12q25-9 50 0l3 26q-28-8-56 0z" fill="#8e1f35"/><path d="M41 40q29-10 58 0v-9q-29-9-58 0z" fill="#e9b94c"/>`;
