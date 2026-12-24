import { CREAM, GOLD, INK, ROSE, SOCKS, ULTRAMARINE, VELLUM, VERDIGRIS, VERMILION, WOOD } from './beasts';
import type { Speaker } from './pages';

/** The shepherds and the angel, along the top of every page. */
const SKIN = '#f0cda6';
const line = (d: string, more = ''): string => `<path d="${d}" fill="none" ${more}/>`;
const shape = (d: string, fill: string, more = ''): string => `<path d="${d}" fill="${fill}" ${more}/>`;

const sockShape = 'M-4-14H4V-3Q12-3 11 2T5 4H-1Q-6 2-4-4Z';
/** A sock hanging from its top, or the peg where one should be. */
const pegged = (i: number, found: boolean, x: number, y: number): string => {
  const [main, trim] = SOCKS[i]!;
  const peg = `<rect x="-1.6" y="-19" width="3.2" height="8" rx="1.2" fill="#d79a55" stroke-width="1"/>`;
  return `<g transform="translate(${x} ${y})">${found ? `<g class="hung" style="--late:${(i % 5) * -0.4}s">${shape(sockShape, main)}<path d="M-4-11H4M-4-6H4" stroke="${trim}" stroke-width="2.4"/></g>` : ''}${peg}</g>`;
};

const face = (nose: number, mouth: string, beard = ''): string =>
  `${shape('M-10-4Q-10-15 0-15T10-3Q10 11 1 12T-10-4Z', SKIN)}${beard}
  <g class="eyes"><path d="M-6.5-3.5q2.5 2 5 0M1.5-3.5q2.5 2 5 0" fill="none" stroke-width="1.5"/></g>
  <path d="M-7-7.5q3-2.5 5.5-.8M1.5-8.3q3-1.7 5.5.8" fill="none" stroke-width="1.3"/>
  ${shape(`M0-3q${nose} 4 ${nose * 0.7} 6.5-${nose * 0.5} 1.4-${nose * 0.8} 0`, SKIN, 'stroke-width="1.3"')}
  <path class="mouth" d="${mouth}" fill="#7d2a22" stroke-width="1.2"/>`;

/** Sitting by the tub, looking into it. */
function shepherd(who: Speaker, x: number, colour: string, hood: string, inside: string, flip: number, y = 0): string {
  return `<g class="who" data-who="${who}" transform="translate(${x} ${y})"><g class="nod"><g transform="scale(${flip} 1)">
    ${shape('M-25 60Q-30 8 -12-4H12Q29 6 26 60Z', colour)}
    ${line('M-14 14Q-12 40-17 58M14 22Q12 40 17 58', `stroke-width="1.3" opacity=".6"`)}
    <g class="scrub">${shape('M8 6Q32 12 38 33L30 39Q20 24 4 24Z', colour)}${shape('M30 32q8-3 10 3t-6 7-9-4z', SKIN)}</g>
    <g transform="translate(2 -16) rotate(12)">${shape('M-15 12Q-20-22 2-23Q12-24 8-17Q17-10 14 10Q0 20-15 12Z', hood)}${inside}</g>
  </g></g></g>`;
}

export function shepherds(found: readonly boolean[]): string {
  const bubbles = [[-26, 0, 7], [-13, -4, 8], [2, -6, 9], [17, -3, 8], [29, 1, 6], [-4, 2, 8], [12, 3, 7]];
  return `<svg viewBox="0 0 300 176" aria-hidden="true" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">
    ${line('M8 30Q150 50 292 26', 'stroke-width="1.6"')}
    ${line('M8 24V170M292 20V170', `stroke-width="6"`)}${line('M8 24V170M292 20V170', `stroke="${WOOD}" stroke-width="3"`)}
    ${found.map((has, i) => pegged(i, has, 24 + i * 23, 60 - ((i - 5.5) / 5.5) ** 2 * 11)).join('')}
    ${shepherd('daw', 150, VERDIGRIS, GOLD, face(4, 'M-3 7.5q3 2.5 6 0-3 .8-6 0z'), 1, 84)}
    ${shepherd('coll', 84, VERMILION, ULTRAMARINE, face(9, 'M-2 8.5q3-1.5 6 0-3 .8-6 0z', shape('M-10 1Q-9 24 2 26Q12 22 10 0Q6 8 0 6T-10 1Z', '#e8e2d6')), 1, 98)}
    ${shepherd('gib', 218, ULTRAMARINE, VERMILION, face(7, 'M-3 7.5q3 1.5 6 0-3 .8-6 0z', shape('M-10 3Q-8 15 0 15T10 2Q4 7 0 5.5T-10 3Z', '#8a4a26')), -1, 98)}
    <g class="who" data-who="mak" transform="translate(268 104)"><g class="nod">
      ${shape('M-19 60Q-22 6-9-2H10Q22 8 20 60Z', '#5d4a63')}
      <g transform="translate(0 -14)">${shape('M-14 10Q-19-19 0-22T14 10Q0 18-14 10Z', '#3c3044')}<g transform="scale(-1 1)">${face(6, 'M-5 7q5 5 10 0-5 1.5-10 0z', '<path d="M-9 4l3 1M-8 7l3 0M9 3l-3 1M8 7l-3 0" stroke-width="1"/>')}</g></g>
    </g></g>
    <g transform="translate(150 134)">
      <g class="steam">${line('M-18-22q-6-8 0-15t0-15M4-26q-6-8 0-15t0-15M24-22q-6-8 0-15t0-15', 'stroke="#fff" stroke-width="2.4" opacity=".8"')}</g>
      ${shape('M-42-3H42L36 34Q0 42-36 34Z', '#b9803f')}
      ${line('M-24 0L-20 36M-8 1L-6 38M8 1L6 38M24 0L20 36', 'stroke-width="1.2"')}
      ${line('M-40 9Q0 17 40 9M-37 27Q0 35 37 27', `stroke="${INK}" stroke-width="5"`)}${line('M-40 9Q0 17 40 9M-37 27Q0 35 37 27', `stroke="#a7a3a0" stroke-width="2.6"`)}
      <ellipse cy="-3" rx="42" ry="8" fill="#a9cbe0"/>
      <g class="suds">${bubbles.map(([x, y, r]) => `<circle cx="${x}" cy="${y! - 3}" r="${r}" fill="#fff" stroke-width="1.2"/>`).join('')}</g>
    </g>
  </svg>`;
}

export function angel(): string {
  const wing = (flip: number): string => `<g transform="scale(${flip} 1)"><g class="wing">
    ${shape('M8-14Q36-58 70-52Q78-28 60 2Q44 34 14 26Z', VERMILION)}
    ${shape('M8-12Q34-44 58-39Q62-20 48 0Q34 22 14 18Z', GOLD)}
    ${shape('M8-10Q28-30 44-26Q46-12 36 0Q26 12 14 10Z', VERDIGRIS)}
    ${line('M60-48Q54-20 30 20M70-46Q66-14 42 18M46-44Q40-20 22 22', 'stroke-width="1.2"')}
    ${[[61, -36], [58, -18], [47, 2]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.4" fill="${ULTRAMARINE}" stroke="${CREAM}" stroke-width="1.6"/>`).join('')}
  </g></g>`;
  return `<svg viewBox="0 0 190 176" aria-hidden="true" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">
    <g class="who" data-who="angel" transform="translate(95 84)"><g class="hover">
      <circle cy="-36" r="50" fill="url(#aglow)" stroke="none"/>
      ${wing(1)}${wing(-1)}
      ${shape('M-17-14Q0-24 17-14Q22 22 32 52Q12 74-8 66Q-30 66-34 58Q-20 28-17-14Z', ROSE)}
      ${line('M-8-6Q-10 30-20 60M4-4Q6 30 0 64M12-2Q16 30 18 58', 'stroke-width="1.2" opacity=".65"')}
      ${shape('M-14 1Q0 9 15 1L17 8Q0 16-15 8Z', GOLD)}
      <g class="wave">${shape('M12-10Q32-14 36-34L43-32Q42-4 18 6Z', ROSE)}${shape('M36-34q-2-10 3-13t6 6-2 9z', SKIN)}</g>
      ${shape('M-12-10Q-28-2-30 12L-23 16Q-18 6-8 4Z', ROSE)}
      <g transform="translate(-28 14) rotate(-14)">${shape('M-9-3Q0-7 9-3V28Q0 24-9 28Z', VELLUM, 'stroke-width="1.5"')}${line('M-5 4H5M-5 9H5M-5 14H3', `stroke="${VERMILION}" stroke-width="1.4"`)}</g>
      <circle cy="-36" r="21" fill="${GOLD}"/><circle cy="-36" r="16.5" fill="none" stroke-width="1" stroke-dasharray="1 4"/>
      <g transform="translate(0 -34)">
        ${shape('M-12 4Q-17-17 0-18T12 4Q15 12 10 11Q12-4 4-10Q-8-8-10 11Q-15 12-12 4Z', '#c98a3a')}
        ${shape('M-9-5Q-8-12 1-12T9-3Q9 9 0 10T-9-5Z', SKIN)}
        <g class="eyes wide"><circle cx="-4" cy="-2" r="2.5" fill="#fff" stroke-width="1"/><circle cx="4" cy="-2" r="2.5" fill="#fff" stroke-width="1"/><circle cx="-4.4" cy="-1.4" r="1.1" fill="${INK}" stroke="none"/><circle cx="3.6" cy="-1.4" r="1.1" fill="${INK}" stroke="none"/></g>
        <path d="M-7-6.5l4-1.5M7-6.5l-4-1.5" stroke-width="1.2"/>
        <path class="mouth" d="M-3 5.4q3 1.6 6 0-3 1-6 0z" fill="#7d2a22" stroke-width="1.2"/>
      </g>
    </g></g>
    <defs><radialGradient id="aglow"><stop offset=".3" stop-color="#ffe9a0" stop-opacity=".9"/><stop offset="1" stop-color="#ffe9a0" stop-opacity="0"/></radialGradient></defs>
  </svg>`;
}

/** The big W that the book begins with, and who lives in it. */
export function initial(): string {
  const leaf = (x: number, y: number, turn: number, fill: string): string => shape('M0 0Q4-9 0-16Q-9-13-8-5Q-4 0 0 0Z', fill, `transform="translate(${x} ${y}) rotate(${turn})" stroke-width="1.3"`);
  return `<svg viewBox="0 0 170 170" aria-hidden="true" stroke="${INK}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
    <rect x="3" y="3" width="164" height="164" fill="${GOLD}"/>
    <rect x="12" y="12" width="146" height="146" fill="${ULTRAMARINE}" stroke-width="1.4"/>
    ${line('M20 150Q10 90 30 60T22 22M150 150Q160 90 140 60T148 22M50 24Q85 40 120 24', `stroke="#eaf0fb" stroke-width="1.6"`)}
    ${[[24, 118, -60, VERDIGRIS], [27, 76, 40, VERMILION], [26, 40, -50, VERDIGRIS], [146, 118, 60, VERMILION], [143, 76, -40, VERDIGRIS], [144, 40, 50, VERMILION], [85, 32, 0, VERDIGRIS], [62, 28, -50, VERMILION], [108, 28, 50, VERMILION]].map(([x, y, t, f]) => leaf(x as number, y as number, t as number, f as string)).join('')}
    ${shape('M22 34Q40 24 58 34Q52 40 54 52L66 112L78 62Q76 44 70 40Q86 30 104 40Q98 46 100 56L108 112L120 54Q121 40 112 36Q132 24 150 32Q142 38 138 54L122 138Q112 150 98 140L87 92L76 140Q62 150 50 138L34 54Q32 40 22 34Z', VERMILION, 'stroke-width="2.4"')}
    ${line('M36 38Q42 42 44 54L60 130M112 128L128 54Q130 42 138 36M84 42Q88 48 88 60', `stroke="${CREAM}" stroke-width="2"`)}
  </svg>`;
}

/** What monks drew down the side when nobody was looking. */
export function snail(): string {
  return `<svg viewBox="0 0 150 130" aria-hidden="true" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">
    ${shape('M14 116Q10 104 34 102H88Q104 96 106 70Q108 54 120 56T130 72Q130 112 98 118H20Q14 119 14 116Z', '#d9b98a')}
    ${line('M118 57L112 36M127 60L134 40')}<circle cx="112" cy="34" r="4" fill="#fff"/><circle cx="135" cy="38" r="4" fill="#fff"/><circle cx="113" cy="34" r="1.3" fill="${INK}"/><circle cx="136" cy="38" r="1.3" fill="${INK}"/>
    ${line('M118 80q5 3 9 0')}
    <circle cx="60" cy="76" r="36" fill="${VERMILION}"/>${line('M60 76q6-6 9 2t-8 12-19-8 4-24 30 2 12 32-28 18', `stroke="${CREAM}" stroke-width="4"`)}
    <g class="joust">${line('M46 40L146 16', `stroke-width="6"`)}${line('M46 40L146 16', `stroke="${GOLD}" stroke-width="3"`)}
    ${shape('M42 46Q40 22 54 20Q68 22 68 46Z', '#a7b4c4')}${shape('M43 18Q43 2 55 2T67 18Q55 23 43 18Z', '#a7b4c4')}${line('M48 11H64')}${shape('M55 2Q50-6 40-2Q46 2 55 2Z', ULTRAMARINE)}
    ${shape('M58 28h12l-1 11q-5 5-10 0z', CREAM)}</g>
  </svg>`;
}
export function rabbit(): string {
  return `<svg viewBox="0 0 130 150" aria-hidden="true" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">
    ${shape('M34 144Q24 92 52 78Q82 80 82 112Q84 134 76 144Z', '#e6d2b0')}
    ${shape('M30 144q-6-10 6-12h30q8 4 4 12z', CREAM)}<circle cx="30" cy="124" r="8" fill="#fff"/>
    ${shape('M40 88Q58 74 76 90L78 118Q58 126 40 116Z', ULTRAMARINE)}
    ${shape('M46 44Q30 8 38 2T56 38ZM60 40Q64 2 74 4T68 44Z', '#e6d2b0')}
    ${shape('M40 58Q42 38 60 38T80 58Q78 76 60 78T40 58Z', '#e6d2b0')}
    <circle cx="67" cy="54" r="3.6" fill="#fff"/><circle cx="68" cy="54" r="1.4" fill="${INK}"/>
    <g class="toot">${shape('M78 60L112 44Q120 34 126 34L128 66Q118 64 113 56L80 66Z', GOLD)}</g>
    ${shape('M58 92Q76 88 88 66L94 70Q88 98 62 106Z', ULTRAMARINE)}<circle cx="92" cy="66" r="5" fill="#e6d2b0"/>
  </svg>`;
}
