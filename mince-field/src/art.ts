import { type Kind } from './field';

export const LINE = '#4a3f38';
/** Everybody’s 40 across, and looks straight at you. */
export const ANIMALS: Readonly<Record<Kind, string>> = {
  robin: '<path d="M6 23C6 11 13 5 20 5s14 6 14 18-6 13-14 13S6 34 6 23z" fill="#8c7a63"/><path d="M10 24c-1-10 4-14 10-14s11 4 10 14c-1 8-5 11-10 11s-9-3-10-11z" fill="#cf5a35"/><path d="M12 19c-1-8 3-12 8-12s9 4 8 12c-3-3-5-3-8 0-3-3-5-3-8 0z" fill="#8c7a63" stroke="none"/><circle cx="15" cy="14" r="1.900" fill="#2d2622" stroke="none"/><circle cx="25" cy="14" r="1.900" fill="#2d2622" stroke="none"/><path d="M18 17h4l-2 5z" fill="#3b322d"/><path d="M16 36v3M24 36v3"/>',
  mole: '<path d="M2 36c3-9 8-11 18-11s15 2 18 11z" fill="#927457"/><path d="M8 30C6 14 13 6 20 6s14 8 12 24z" fill="#4c4a55"/><path d="M15 18l5 7 5-7c-3-3-7-3-10 0z" fill="#e2a79a"/><path d="M12 15h3M25 15h3" stroke="#cfcad6"/><path d="M5 31c1-5 5-6 8-4v6zM35 31c-1-5-5-6-8-4v6z" fill="#e2a79a"/>',
  hare: '<path d="M14 19C8 8 9 1 12 1s6 8 6 16zM26 19C32 8 31 1 28 1s-6 8-6 16z" fill="#b48a5a"/><path d="M13 13c-2-5-2-8-1-9M27 13c2-5 2-8 1-9" stroke="#7a5638"/><path d="M9 26c0-8 5-12 11-12s11 4 11 12-5 12-11 12S9 34 9 26z" fill="#b48a5a"/><path d="M14 31c0-4 3-6 6-6s6 2 6 6-3 6-6 6-6-2-6-6z" fill="#f0e2c8" stroke="none"/><circle cx="14" cy="23" r="2" fill="#2d2622" stroke="none"/><circle cx="26" cy="23" r="2" fill="#2d2622" stroke="none"/><path d="M18 28h4l-2 3zM20 31v3"/>',
  sheep: '<path d="M8 14c-5 1-6 7-3 9-3 4 0 9 4 8 1 5 8 6 11 3 3 3 10 2 11-3 4 1 7-4 4-8 3-2 2-8-3-9 0-6-7-8-10-5-4-4-13-2-14 5z" fill="#f4efe2"/><path d="M12 17c0-4 4-5 8-5s8 1 8 5c0 8-3 15-8 15s-8-7-8-15z" fill="#4a4440"/><path d="M12 18c-4-2-7 0-7 2s4 3 8 2M28 18c4-2 7 0 7 2s-4 3-8 2" fill="#4a4440"/><circle cx="16.500" cy="19" r="1.800" fill="#f4efe2" stroke="none"/><circle cx="23.500" cy="19" r="1.800" fill="#f4efe2" stroke="none"/><path d="M18 27l2 1 2-1" stroke="#cfc6b6"/>',
  fox: '<path d="M4 4l10 7h12L36 4l-2 17-14 16L6 21z" fill="#cb6b32"/><path d="M6 21l8 0 6 7 6-7 8 0-14 16z" fill="#f4ead8" stroke="none"/><path d="M4 4l10 7h12L36 4l-2 17-14 16L6 21z" fill="none"/><path d="M8 9l4 4-5 4zM32 9l-4 4 5 4z" fill="#4a3228" stroke="none"/><circle cx="14" cy="20" r="2" fill="#2d2622" stroke="none"/><circle cx="26" cy="20" r="2" fill="#2d2622" stroke="none"/><path d="M17.500 33h5L20 37z" fill="#2d2622"/>',
  owl: '<path d="M6 5c4 3 7 3 14 3s10 0 14-3c2 8 1 12 1 17 0 10-6 15-15 15S5 32 5 22C5 17 4 13 6 5z" fill="#a58a63"/><path d="M13 30l3 3 4-3 4 3 3-3" stroke="#6b563c"/><circle cx="13" cy="18" r="7" fill="#f4ead0"/><circle cx="27" cy="18" r="7" fill="#f4ead0"/><circle cx="14" cy="18" r="3.200" fill="#2d2622" stroke="none"/><circle cx="26" cy="18" r="3.200" fill="#2d2622" stroke="none"/><path d="M18 22h4l-2 5z" fill="#d79b3a"/>',
};
export const PIE = '<path d="M5 21h30l-4 13H9z" fill="#c9924e"/><path d="M12 22l2 11M20 22v11M28 22l-2 11" stroke="#8f5f2c"/><path d="M3 21c0-6 7-10 17-10s17 4 17 10c-4 3-30 3-34 0z" fill="#e3b46c"/><path d="M20 12.500l1.800 3.300 3.700.500-2.700 2.500.700 3.700-3.500-1.800-3.500 1.800.700-3.700-2.700-2.500 3.700-.500z" fill="#f6dfae" stroke="#8f5f2c" stroke-width="1.200"/>';
export const HOLLY = '<path d="M20 25C12 27 5 23 3 15c3 1 5 0 6-3 2 2 4 2 6-1 0 3 2 5 5 5z" fill="#4c7a52"/><path d="M20 25c8 2 15-2 17-10-3 1-5 0-6-3-2 2-4 2-6-1 0 3-2 5-5 5z" fill="#5d8c5c"/><path d="M6 17l13 7M34 17l-13 7" stroke="#2f5236"/><circle cx="16" cy="27" r="4" fill="#c2412d"/><circle cx="24" cy="27" r="4" fill="#c2412d"/><circle cx="20" cy="32" r="4" fill="#c2412d"/>';
export const BANG = '<path d="M20 2l4 9 9-5-4 9 9 4-9 4 5 10-10-4-4 9-4-9-9 4 4-10-9-4 9-4-4-9 9 5z" fill="#6b3a22"/><path d="M20 11l3 5 6 0-4 5 3 6-6-2-5 4 0-6-6-3 6-2z" fill="#c9742c" stroke="none"/><circle cx="8" cy="8" r="2" fill="#3b2418" stroke="none"/><circle cx="33" cy="33" r="2.300" fill="#3b2418" stroke="none"/><circle cx="6" cy="33" r="1.700" fill="#3b2418" stroke="none"/>';
export const icon = (inside: string, className = ''): string => `<svg class="${className}" viewBox="0 0 40 40" aria-hidden="true"><g fill="none" stroke="${LINE}" stroke-width="1.800" stroke-linejoin="round" stroke-linecap="round">${inside}</g></svg>`;

/** Little strokes, the way that a dry brush does them. */
export function strokes(seed: number, x: number, y: number, wide: number, high: number, many: number, long: number, slope: number): string {
  let all = '';
  let at = seed * 7919 + 13;
  const roll = (): number => {
    at = (at * 48271) % 2147483647;
    return at / 2147483647;
  };
  for (let i = 0; i < many; i += 1) {
    const [a, b, size] = [x + roll() * wide, y + roll() * high, long * (0.5 + roll())];
    all += `M${a.toFixed(1)} ${b.toFixed(1)}l${(size * Math.cos(slope)).toFixed(1)} ${(size * Math.sin(slope)).toFixed(1)}`;
  }
  return all;
}
/** The road up, with the singers part of the way along it and Mrs Pargeter’s at the top. */
/** `shape` is how many times wider than it’s high the picture will be. */
export function hills(along: number, late: boolean, shape: number): string {
  const [sky, low] = late ? ['#5c6f86', '#a9a7a2'] : ['#a9bcc4', '#eadfc4'];
  // Down in the village on the left, over the downs, and up to the top on the right.
  const up = (t: number): readonly [number, number] => [70 + t * 818, 176 - Math.sin(t * Math.PI * 1.5) * 16 - t * t * 78];
  const spots = Array.from({ length: 41 }, (_, i) => up(i / 40));
  const [sx, sy] = up(along);
  const people = [[-20, '#8e4433', 13], [-9, '#3f5a6b', 15], [2, '#8a7a3e', 12], [13, '#5d4a63', 14]] as const;
  // All of it if there’s room, and otherwise as much as fits round the singers.
  const wide = 182 * Math.min(shape, 10.5);
  const left = wide > 960 ? 480 - wide / 2 : Math.min(Math.max(sx - wide / 2, 0), 960 - wide);
  return `<svg viewBox="${left.toFixed(1)} 24 ${wide.toFixed(1)} 182" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky}"/><stop offset="1" stop-color="${low}"/></linearGradient></defs>
  <rect x="-1000" width="2960" height="210" fill="url(#sky)"/>
  <path d="${strokes(3, -500, 6, 1960, 90, 300, 60, 0.05)}" stroke="${late ? '#8d9aa8' : '#f2ead6'}" stroke-width="1.500" opacity=".55" fill="none"/>
  <circle cx="640" cy="52" r="22" fill="${late ? '#f3edd8' : '#e9b56a'}"/>${Array.from({ length: 16 }, (_, i) => `<path d="M${640 + Math.cos(i / 2.546) * 29} ${52 + Math.sin(i / 2.546) * 29}l${Math.cos(i / 2.546) * 13} ${Math.sin(i / 2.546) * 13}" stroke="${late ? '#f3edd8' : '#e9b56a'}" stroke-width="2"/>`).join('')}
  <path d="M-1000 150q300 30 700-10 160-30 300-12t300 0 330-40 330-28 1000 30v150H-1000z" fill="${late ? '#93a0a8' : '#c5cdc4'}"/>
  <path d="${strokes(5, -500, 122, 1960, 40, 340, 26, 0.35)}" stroke="${late ? '#7a8994' : '#a5b2ab'}" stroke-width="1.300" fill="none"/>
  <path d="M-1000 190q500 10 1000-18 120-20 240-6t260 2 240-38 220-48 1000 70v130H-1000z" fill="${late ? '#dfe0dc' : '#f4efe2'}"/>
  <path d="${strokes(8, -500, 178, 1140, 30, 320, 24, -0.12)}${strokes(9, 640, 130, 320, 76, 130, 22, -0.4)}${strokes(11, 940, 130, 500, 76, 180, 22, 0.1)}" stroke="${late ? '#aab3b8' : '#cfc7b2'}" stroke-width="1.400" fill="none"/>
  <path d="M${spots.map(([x, y]) => `${x.toFixed(0)} ${y.toFixed(1)}`).join('L')}" stroke="${late ? '#8d8a82' : '#bba981'}" stroke-width="4" stroke-dasharray="2 7" stroke-linecap="round" fill="none"/>
  <g stroke="${LINE}" stroke-width="1.800" stroke-linejoin="round">
    <path d="M24 172v-34h17v34zM24 138l8.500-32 8.500 32zM41 172v-20h34v20z" fill="#b9a88b"/><path d="M39 152l5-9h29l5 9z" fill="#8a6a55"/>
    ${[104, 142].map((x, i) => `<path d="M${x} 176v-17h26v17z" fill="#d8c7a4"/><path d="M${x - 3} 159l6-10h20l6 10z" fill="${i ? '#a4614a' : '#8a6a55'}"/><path d="M${x + 9} 165h7v6h-7z" fill="#f0c25e"/>`).join('')}
    ${[250, 292, 430, 560, 742].map((x, i) => `<path d="M${x} ${[164, 168, 168, 158, 126][i]}v-26m0 14l-9-11m9 5l8-10m-8 3l-5-9m5 5l5-8" fill="none"/>`).join('')}
    <path d="M884 94v-24h40v24z" fill="#cdb18a"/><path d="M879 70l9-15h32l9 15z" fill="#8e4433"/><path d="M909 56v-12h7v12z" fill="#b9a88b"/><path d="M892 76h9v9h-9zM907 76h9v18h-9z" fill="#f6cf68"/><path d="M912 40q-6-8 1-14t0-14" fill="none" stroke="${late ? '#c9cfd4' : '#fffaf0'}" stroke-width="3"/>
    ${people.map(([x, colour, high]) => `<path d="M${sx + x} ${sy}v-${high}h7v${high}z" fill="${colour}"/><circle cx="${sx + x + 3.500}" cy="${sy - high - 3}" r="3.600" fill="#d9a98a"/>`).join('')}
    <path d="M${sx + 20} ${sy - 9}v-13" fill="none"/><circle cx="${sx + 20}" cy="${sy - 24}" r="9" fill="#ffd978" opacity=".4" stroke="none"/><circle cx="${sx + 20}" cy="${sy - 24}" r="3.500" fill="#ffd978"/>
  </g></svg>`;
}
