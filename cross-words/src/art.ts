import type { Person } from './words';

export const INK = '#1d1b19';
const RED = '#c5341f';
const PAPER = '#fbf8ee';
/** Where everybody’s sitting, along a picture that’s a thousand wide. Nobody’s mentioned the gap. */
export const SEATS: Readonly<Record<Person, number>> = { nan: 92, dad: 226, mum: 360, phil: 610, bev: 738, josh: 862, grandad: 962 };

const line = (d: string, wide = 3, more = ''): string => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${wide}" ${more}/>`;
const shape = (d: string, fill: string, wide = 3): string => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${wide}"/>`;
const dot = (x: number, y: number, r = 2.6): string => `<circle cx="${x}" cy="${y}" r="${r}" fill="${INK}"/>`;
const hatch = (x: number, y: number, many: number, long = 16, gap = 6): string => line(Array.from({ length: many }, (_, i) => `M${x + i * gap} ${y}l${-long * 0.45} ${long}`).join(''), 1.5);

/** Heads are all about sixty high, round nought, with their chins at thirty. */
const FACES: Readonly<Record<Exclude<Person, 'grandad'>, string>> = {
  nan: `${shape('M-34 96q2-52 34-52t34 52z', '#d8d2c2')}${hatch(-16, 62, 6)}${shape('M-23-4q0-24 23-24t23 24-23 34-23-34z', PAPER)}
    ${shape('M-26-4q-9-14 2-22 1-12 14-10 6-9 16-3 12-3 13 9 10 6 5 18 4 6 0 10-4-14-12-16-22 3-34-2q-4 8-4 16z', '#e9e6dd')}
    <g fill="${PAPER}" stroke="${INK}" stroke-width="2.500"><circle cx="-9" cy="-1" r="8"/><circle cx="10" cy="-1" r="8"/></g>${line('M-1-1h2', 2.5)}${dot(-8, 0)}${dot(9, 0)}${line('M0 4l-3 7h5', 2)}`,
  dad: `${shape('M-42 96q0-50 42-50t42 50z', INK)}${shape('M-11 46l11 14 11-14z', PAPER, 2)}${shape('M-25-6q0-24 25-24t25 24-8 36-17 6-17-6-8-36z', PAPER)}
    ${line('M-25-8q-5-8 0-14M25-8q5-8 0-14', 4)}${line('M-14-14l11 3M14-14l-11 3', 3.5)}${dot(-8, -4)}${dot(8, -4)}${line('M0-3l-4 11h7', 2)}${shape('M-14 14q7-8 14-3 7-5 14 3-7 4-14 0-7 4-14 0z', INK, 1)}`,
  mum: `${shape('M-36 96q0-50 36-50t36 50z', RED)}${line('M-14 52q14 16 28 0', 2.5)}${shape('M-31 26q-9-58 31-58t31 58q-8 6-13 0V-6h-36v32q-5 6-13 0z', '#4b4640')}
    ${shape('M-21-4q2-10 10-14 14 8 32 6 2 40-21 40t-21-32z', PAPER)}${line('M-14-7q5-4 10 0M5-7q5-4 10 0', 2.5)}${dot(-8, -1)}${dot(10, -1)}${line('M1 1l-3 7h5', 2)}`,
  phil: `${shape('M-52 96q2-50 52-50t52 50z', '#e6dcc3')}${line('M-30 60l12 30M-10 50l10 40M14 50l4 40M34 60l-6 30M-46 78h92M-38 62h76', 1.5)}${shape('M-31-2q0-28 31-28t31 28-10 32-21 8-21-8-10-32z', PAPER)}
    ${line('M-22-24q8-8 14-4M-10-28q10-6 18-1M6-29q10-2 14 4', 2.5)}${dot(-9, -6)}${dot(9, -6)}${shape('M-6 2q6-7 12 0 0 8-6 8t-6-8z', '#e9a08f', 2)}${hatch(-20, 6, 3, 8, 4)}${hatch(15, 6, 3, 8, 4)}`,
  bev: `${shape('M-32 96q0-50 32-50t32 50z', '#efe9d9')}${Array.from({ length: 9 }, (_, i) => dot(-22 + (i % 5) * 11 + (i > 4 ? 5 : 0), i > 4 ? 82 : 66, 2.4)).join('')}${shape('M-21-4q0-24 21-24t21 24-21 34-21-34z', PAPER)}
    ${shape('M-24 2q-8-44 26-44 30 0 24 42-5-18-14-24-18 10-30 6-5 8-6 20z', RED)}${line('M-14-6l9 2M14-6l-9 2', 2.5)}${dot(-8, 0)}${dot(8, 0)}${line('M0 2l-3 7h5', 2)}<circle cx="-23" cy="17" r="4" fill="${RED}" stroke="${INK}" stroke-width="2"/><circle cx="23" cy="17" r="4" fill="${RED}" stroke="${INK}" stroke-width="2"/>`,
  josh: `${shape('M-34 96q-4-60 34-60t34 60z', '#5a5650')}${shape('M-30 34q-6-68 30-68t30 68q-30 18-60 0z', '#5a5650')}${shape('M-19-2q0-20 19-20t19 20-19 32-19-32z', PAPER)}${shape('M-19-2q0-22 19-22 14 0 18 14-12-4-18 0-10 2-19 8z', INK, 1)}
    ${line('M-11 2h7M5 2h7', 3)}${line('M1 5l-2 6h4', 2)}${line('M-8 46v16M8 46v13', 2.5)}`,
};
const MOUTHS: Readonly<Record<Exclude<Person, 'grandad'>, readonly [number, number]>> = { nan: [0, 18], dad: [0, 21], mum: [1, 17], phil: [0, 19], bev: [0, 18], josh: [0, 20] };
const HATS = [RED, '#e9e2c9', '#8d877a'];

function person(who: Exclude<Person, 'grandad'>, n: number, talking: boolean, hats: boolean): string {
  const [mx, my] = MOUTHS[who];
  const mouth = talking ? shape(`M${mx - 7} ${my - 2}q7-4 14 0 0 11-7 11t-7-11z`, INK, 2) : line(`M${mx - 6} ${my + 2}q6-3 12 0`, 2.5);
  const hat = hats && who !== 'nan' ? `<g transform="translate(0 ${who === 'josh' ? -30 : -27}) rotate(${n % 2 ? 6 : -7})">${shape('M-22 0l-3-21 10 9 6-13 8 13 8-13 6 13 11-9-3 21q-22 6-43 0z', HATS[n % 3]!, 2.5)}</g>` : '';
  return `<g transform="translate(${SEATS[who]} ${talking ? 82 : 87})${talking ? ' rotate(-2)' : ''}">${FACES[who]}${mouth}${hat}</g>`;
}

const plate = (x: number, on: string): string => `<ellipse cx="${x}" cy="176" rx="40" ry="8" fill="${PAPER}" stroke="${INK}" stroke-width="2.500"/>${on}`;
/** What there is to eat, by how far through they’ve got. */
function food(course: number, x: number, gone: boolean): string {
  if (course === 0) return plate(x, `<path d="M${x - 10} 174v-5q-9-4-9-15h38q0 11-9 15v5z" fill="${PAPER}" stroke="${INK}" stroke-width="2"/>${line(`M${x + 8} 153q12-8 10 5`, 3.5)}<path d="M${x - 17} 156h34" stroke="${RED}" stroke-width="4"/>`);
  if (course === 1) return plate(x, `<path d="M${x - 24} 174q2-16 18-14 14-8 22 4 10 2 8 10z" fill="#d9cdae" stroke="${INK}" stroke-width="2"/>${dot(x + 14, 170, 4)}`);
  if (course === 2) return plate(x, `<path d="M${x - 26} 172l-8-7 8-4h52l8 4-8 7zM${x - 17} 161v11M${x + 17} 161v11" fill="${RED}" stroke="${INK}" stroke-width="2"/>`);
  return plate(x, gone && course === 4 ? '' : `<path d="M${x - 19} 173q0-20 19-20t19 20z" fill="#5a5046" stroke="${INK}" stroke-width="2"/><path d="M${x - 13} 159q13-14 26 0-6 5-8 1-5 6-10 0-4 4-8-1z" fill="${PAPER}" stroke="${INK}" stroke-width="1.500"/>`);
}

/** Everybody at the table, with whoever it is talking. `course` is how far through dinner it’s got. */
export function table(course: number, talking: Person | null): string {
  const all = Object.keys(FACES) as Exclude<Person, 'grandad'>[];
  const empty = 486;
  return `<svg viewBox="0 0 1000 216" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><g stroke-linejoin="round" stroke-linecap="round">
    ${line('M0 128h1000', 1.5, 'opacity=".35"')}
    ${shape('M914 216V22h84v194z', '#e8e2d1')}<path d="M922 30h68v80h-68zM922 122h68v90h-68z" fill="none" stroke="${INK}" stroke-width="2"/><circle cx="924" cy="117" r="4.500" fill="${INK}"/>
    <path d="M916 214h80" stroke="#f0b429" stroke-width="5"/>${talking === 'grandad' ? line('M904 96l-14-6M902 112h-16M904 128l-14 6', 3) : ''}
    ${line('M40 26q200 34 410 0t430 0', 2)}${Array.from({ length: 21 }, (_, i) => `<path d="M${52 + i * 40} ${30 + Math.abs(Math.sin((i + 0.4) * 0.3)) * 9}l7 14 8-14z" fill="${i % 3 ? (i % 3 === 1 ? RED : PAPER) : INK}" stroke="${INK}" stroke-width="1.500"/>`).join('')}
    ${shape(`M${empty - 34} 190V72q34-14 68 0v118z`, '#efe9d9')}${line(`M${empty - 17} 76v110M${empty} 73v114M${empty + 17} 76v110`, 2.5)}
    ${all.map((who, n) => person(who, n, talking === who, course >= 3)).join('')}
    ${shape('M4 166h900l14 50H-10z', PAPER)}${line('M20 192q14 12 28 0t28 0 28 0 28 0 28 0 28 0 28 0 28 0 28 0 28 0 28 0 28 0 28 0 28 0 28 0 28 0 28 0 28 0 28 0 28 0 28 0 28 0 28 0 28 0 28 0 28 0 28 0 28 0 28 0 28 0 28 0', 1.5)}
    ${[...all.map((who) => SEATS[who]), empty].map((x) => food(Math.min(course, 4), x, x !== empty)).join('')}
  </g></svg>`;
}

/** What’s behind the door. */
export const INSIDE = `<svg viewBox="0 0 400 260" role="img" aria-label="Grandad on the loo with the lid down, his feet up on the radiator, a towel on his head, doing the crossword. There’s a robin at the window."><g stroke-linejoin="round" stroke-linecap="round">
  <rect width="400" height="260" fill="${PAPER}"/>${line('M0 212h400', 2.5)}${line(Array.from({ length: 9 }, (_, i) => `M${i * 50} 120v92`).join('') + 'M0 120h400M0 166h400', 1, 'opacity=".3"')}
  ${shape('M236 20h92v78h-92z', '#dfe6e4')}${line('M282 20v78M236 60h92', 2.5)}${shape('M228 98h108v8H228z', PAPER)}
  <g transform="translate(306 86)">${shape('M-12 11q-8-22 10-24 17 0 14 18l7 4-9 2q-10 8-22 0z', '#8d877a', 2.5)}${shape('M-9 8q-4-12 6-14 9 2 7 13-7 6-13 1z', RED, 1.5)}${dot(1, -7, 2)}</g>
  ${shape('M20 60h66v74H20z', '#efe9d9')}${shape('M14 52h78v12H14z', PAPER)}
  ${shape('M34 212l6-26h50l-6 26zM22 160h92q-2 28-32 28H46q-22-4-24-28z', PAPER)}${shape('M18 150h100v11H18z', '#efe9d9')}
  ${shape('M282 140h100v66H282z', '#efe9d9')}${line('M298 140v66M314 140v66M330 140v66M346 140v66M364 140v66M290 206v6M374 206v6', 2.5)}${line('M300 128q-5-7 0-13t0-13M326 128q-5-7 0-13t0-13M356 128q-5-7 0-13t0-13', 2)}
  ${shape('M88 150q-34-4-32-38 4-30 34-28 28 4 30 38l-4 28z', '#8d877a')}${hatch(74, 104, 7, 26)}
  ${shape('M100 128q60-6 96 4l92-8 6 16-96 14q-56 8-98 0z', '#4b4640')}${shape('M286 122q-2-18 8-22 10 2 8 12l4 26-18 4z', RED)}
  <g transform="translate(92 62)">${shape('M-22 0q0-24 22-24t22 24-22 32-22-32z', PAPER)}${shape('M-28 2q-8-40 28-42 38 2 32 44-6 4-10-2-2-18-10-20-14 8-32 0-4 8-2 20-4 4-6 0z', '#f2ddd6')}${line('M-20-26q20 12 42 0', 2)}
    ${line('M-12-4h9M7-4h9', 2.5)}${dot(-6, 2)}${dot(12, 2)}${line('M4 3l5 7h-6', 2)}${shape('M-9 14q6-6 13-2 7-4 13 2-6 5-13 1-7 4-13-1z', '#e9e6dd', 2)}</g>
  ${shape('M136 84l46-8 10 48-46 9z', PAPER)}${line('M144 92l32-5M146 100l32-5', 1.5)}<path d="M149 107l8-1 2 8-8 1zM165 104l8-1 2 8-8 1zM158 115l8-1 2 8-8 1z" fill="${INK}"/>
  ${shape('M112 108q14 14 34 8l4 9q-26 10-44-6z', '#8d877a')}${line('M186 100l16-18', 4)}
</g></svg>`;
