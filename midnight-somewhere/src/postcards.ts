import type { Place } from './places';

/** A picture for every party: one bold thing on a poster. Emblems are drawn in a 100 by 100 square. */

const W = '#ffffff';
const F = '#fff3d6';
const C = '#ff6b4a';
const Y = '#ffc94d';
const T = '#2bb3ad';
const N = '#14204f';
const P = '#f58ab8';
const G = '#3f9e63';
const B = '#8a4b32';
const S = '#8fb8ff';
const D = '#5c6bc4';

const c = (x: number, y: number, r: number, fill: string): string => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const e = (x: number, y: number, rx: number, ry: number, fill: string, turn = 0): string => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"${turn ? ` transform="rotate(${turn} ${x} ${y})"` : ''}/>`;
const r = (x: number, y: number, w: number, h: number, fill: string, round = 0): string => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${round}" fill="${fill}"/>`;
const p = (d: string, fill: string): string => `<path d="${d}" fill="${fill}"/>`;
const l = (d: string, stroke: string, wide = 4): string => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${wide}" stroke-linecap="round" stroke-linejoin="round"/>`;
const many = (count: number, make: (i: number) => string): string => Array.from({ length: count }, (_, i) => make(i)).join('');
const spin = (count: number, x: number, y: number, one: string): string => many(count, (i) => `<g transform="rotate(${(360 / count) * i} ${x} ${y})">${one}</g>`);

const palm = (x: number, y: number, tall: number, lean = 6): string =>
  l(`M${x} ${y}q${lean} ${-tall * 0.5} ${lean} ${-tall}`, B, 4.5) +
  [[-20, 6], [-15, -9], [2, -15], [17, -8], [20, 8]].map(([dx, dy]) => l(`M${x + lean} ${y - tall}q${dx! / 2} ${dy! - 7} ${dx} ${dy}`, G, 5)).join('') +
  c(x + lean, y - tall + 3, 3, B);
const bell = (x: number, y: number, k: number, fill: string): string =>
  c(x, y + 30 * k, 5 * k, N) + p(`M${x - 24 * k} ${y + 28 * k}q7 ${-8 * k} ${7 * k} ${-26 * k}q0 ${-22 * k} ${17 * k} ${-22 * k}t${17 * k} ${22 * k}q0 ${18 * k} ${7 * k} ${26 * k}z`.replace('q7 ', `q${7 * k} `), fill) + r(x - 26 * k, y + 25 * k, 52 * k, 6 * k, Y, 3 * k) + r(x - 4 * k, y - 28 * k, 8 * k, 9 * k, Y, 3);
const drum = (x: number, y: number, k: number, fill: string): string =>
  p(`M${x - 18 * k} ${y}l${6 * k} ${38 * k}h${24 * k}l${6 * k} ${-38 * k}z`, fill) + e(x, y, 18 * k, 6 * k, F) + l(`M${x - 17 * k} ${y + 5 * k}l${9 * k} ${26 * k}l${8 * k} ${-24 * k}l${8 * k} ${24 * k}l${9 * k} ${-26 * k}`, F, 1.8);
const flame = (x: number, y: number, k: number): string => p(`M${x} ${y}q${-17 * k} ${-6 * k} ${-13 * k} ${-24 * k}q${5 * k} ${5 * k} ${6 * k} ${8 * k}q${-2 * k} ${-18 * k} ${10 * k} ${-28 * k}q${-1 * k} ${13 * k} ${7 * k} ${20 * k}q${2 * k} ${-5 * k} ${2 * k} ${-9 * k}q${10 * k} ${24 * k} ${-12 * k} ${33 * k}z`, C) + p(`M${x} ${y}q${-9 * k} ${-6 * k} ${-4 * k} ${-16 * k}q${4 * k} ${-3 * k} ${5 * k} ${-8 * k}q${9 * k} ${15 * k} ${-1 * k} ${24 * k}z`, Y);
const burst = (x: number, y: number, far: number, colour: string): string => spin(12, x, y, l(`M${x} ${y - far * 0.45}V${y - far}`, colour, 2.6)) + c(x, y, 2.4, colour);
const candle = (x: number, y: number): string => r(x - 3, y - 15, 6, 15, F, 1) + e(x, y - 20, 2.8, 5, Y);
const hill = (y: number, fill: string): string => p(`M-60 ${y + 6}q30 -8 60 -6q25 -14 50 -4t50 0q30 -6 60 6v40H-60z`, fill);
const snowPeak = (x: number, y: number, k: number): string => p(`M${x - 30 * k} ${y}l${30 * k} ${-42 * k}l${30 * k} ${42 * k}z`, D) + p(`M${x} ${y - 42 * k}l${11 * k} ${15.4 * k}l${-6 * k} ${-2 * k}l${-5 * k} ${6 * k}l${-5 * k} ${-6 * k}l${-6 * k} ${2 * k}z`, W);
const tower = (x: number, y: number, w: number, tall: number, fill: string): string => r(x - w / 2, y - tall, w, tall, fill) + many(Math.floor(tall / 9) - 1, (i) => r(x - w / 2 + 3, y - tall + 6 + i * 9, w - 6, 3, Y));

const EMBLEMS: Readonly<Record<string, string>> = {
  kiritimati: palm(30, 88, 50) + palm(72, 88, 36, -7) + r(-60, 86, 220, 14, Y) + c(52, 40, 12, F) + p('M43 86l9 -14l9 14z', C) + c(52, 71, 2.4, Y),
  chatham: `<g>${c(50, 50, 32, F)}${c(50, 50, 27, N)}${p('M50 50L50 23A27 27 0 1 1 23 50z', T)}${l('M50 50V31', F, 4)}${l('M50 50H34', F, 4)}</g>${c(50, 50, 4, C)}`,
  apia: r(24, 20, 52, 60, F, 4) + r(24, 20, 52, 14, C, 4) + r(24, 29, 52, 5, C) + l('M37 16v10M63 16v10', N, 4) + l('M36 46l28 26M64 46L36 72', C, 5) + p('M62 82q16 -6 24 -22l5 7l1 -20l-19 7l7 4q-6 12 -20 17z', T),
  nukualofa: `<g transform="rotate(-28 50 60)">${r(14, 50, 66, 18, G, 4)}${l('M30 50v18M50 50v18M68 50v18', Y, 3)}${c(80, 59, 9, N)}</g>` + burst(85, 22, 18, Y) + c(26, 84, 9, B) + c(58, 86, 7, B),
  auckland: p('M46 92l2.5 -52h3l2.5 52z', F) + e(50, 40, 11, 4, T) + r(41, 32, 18, 7, F, 3) + l('M50 32V10', F, 2.5) + spin(10, 50, 34, l('M50 18V7', Y, 3)) + r(18, 74, 14, 18, D) + r(68, 68, 16, 24, D),
  suva: drum(32, 50, 1, C) + p('M54 40l6 44h24l6 -44z', T) + e(72, 40, 18, 5, S) + p('M58 36q-8 -14 2 -24q0 9 8 12q-4 -12 8 -20q-2 12 8 18q6 4 0 13z', S),
  kamchatka: snowPeak(26, 82, 0.85) + snowPeak(76, 82, 0.8) + snowPeak(50, 82, 1.2) + p('M44 32q-6 -10 4 -13q-2 -11 10 -10q12 -2 10 8q8 5 0 11q-5 5 -11 0q-5 6 -13 4z', F) + r(-60, 82, 220, 9, W),
  noumea: p('M16 62q34 -48 68 0q-34 22 -68 0z', D) + many(7, (i) => l(`M50 68L${20 + i * 10} ${58 - Math.sin((i / 6) * Math.PI) * 18}`, S, 2)) + p('M20 66q30 18 60 0q-10 20 -30 20t-30 -20z', F) + c(50, 66, 8, W),
  sydney: l('M4 72Q50 4 96 72', F, 6) + l('M4 72Q50 26 96 72', F, 3) + many(8, (i) => l(`M${16 + i * 10} ${62 - Math.sin(((i + 1) / 9) * Math.PI) * 14}V72`, F, 2)) + r(-60, 70, 220, 6, F) + r(8, 60, 9, 32, D) + r(83, 60, 9, 32, D) + burst(30, 24, 15, C) + burst(68, 18, 16, Y) + p('M-60 88h220v12H-60z', S),
  honiara: e(42, 66, 20, 17, B) + e(50, 48, 14, 12, B) + c(44, 60, 7, N) + l('M54 42L80 12', B, 7) + l('M40 72L82 12', F, 1.8) + r(77, 5, 10, 10, C, 2) + l('M14 30q4 -8 8 0M22 20q4 -8 8 0', Y, 3),
  adelaide: p('M-60 70h220v30H-60z', T) + e(48, 64, 24, 12, Y) + c(70, 46, 11, Y) + p('M79 45l15 3l-14 6z', C) + c(72, 43, 2, N) + p('M36 60q12 14 26 2q-6 14 -20 12z', C) + l('M20 82h34M58 90h26', F, 2.5),
  moresby: e(50, 60, 13, 20, C) + c(50, 36, 9, Y) + p('M57 34l16 5l-16 4z', D) + c(53, 34, 2, N) + many(7, (i) => `<g transform="rotate(${-60 + i * 20} 50 74)">${l('M50 74V108', [Y, F, P, Y, P, F, Y][i]!, 4)}</g>`) + p('M38 52Q10 44 14 20Q30 34 42 46z', B) + p('M62 52Q90 44 86 20Q70 34 58 46z', B),
  brisbane: l('M4 66h92', F, 6) + many(5, (i) => l(`M${14 + i * 18} 66L${23 + i * 18} 36L${32 + i * 18} 66`, F, 3)) + l('M23 36h72', F, 4) + burst(36, 18, 14, P) + burst(76, 20, 14, T) + p('M-60 80h220v20H-60z', S) + r(10, 66, 8, 24, D) + r(80, 66, 8, 24, D),
  vladivostok: r(16, 34, 60, 34, G, 6) + r(16, 48, 60, 5, Y) + r(24, 38, 12, 9, F, 1) + r(42, 38, 12, 9, F, 1) + r(60, 38, 11, 9, F, 1) + p('M76 40l12 20v8H76z', G) + c(82, 62, 3, Y) + many(4, (i) => c(26 + i * 16, 72, 6, N)) + l('M4 80h92', F, 3) + many(9, (i) => l(`M${8 + i * 11} 80l-4 7`, F, 2)),
  darwin: p('M4 74q14 -16 40 -14l46 -8q8 2 4 9l-34 8q-6 13 -30 13q-20 0 -26 -8z', G) + many(5, (i) => p(`M${56 + i * 7} ${66 - i * 1.4}l3 6l3 -7z`, W)) + c(48, 58, 5, G) + c(49, 57, 2, N) + l('M66 6L54 24h14L56 44', Y, 5) + l('M26 14L18 26h9l-8 14', Y, 4),
  tokyo: l('M10 12h80', C, 6) + l('M22 22h56', C, 4) + l('M28 12V28M72 12V28', C, 5) + bell(50, 52, 1.05, T) + l('M4 62h18', B, 8) + l('M12 28v30', F, 2),
  seoul: p('M8 40q42 -8 84 0l-12 -16q-30 -8 -60 0z', D) + p('M26 24q24 -8 48 0l-8 -10q-16 -5 -32 0z', D) + r(20, 40, 5, 46, C) + r(75, 40, 5, 46, C) + bell(50, 62, 0.72, T) + r(12, 86, 76, 6, F),
  eucla: r(-60, 78, 220, 22, Y) + r(20, 62, 34, 16, F) + p('M16 62h42l-6 -7H22z', C) + r(38, 67, 8, 11, N) + r(25, 66, 8, 6, Y) + l('M72 78V44', B, 4) + r(60, 34, 30, 13, T, 2) + l('M65 41h20', F, 3) + p('M54 70L96 6L78 2z', '#ffe9a855'),
  manila: many(9, (i) => c(24 + (i % 3) * 26, 24 + Math.floor(i / 3) * 26, 11, [C, Y, G, P, C, Y, G, P, C][i]!)) + many(9, (i) => l(`M${24 + (i % 3) * 26} ${14 + Math.floor(i / 3) * 26}q2 -5 6 -5`, G, 2.5)),
  hongkong: tower(18, 82, 16, 42, D) + tower(38, 82, 14, 62, T) + tower(58, 82, 18, 50, D) + tower(80, 82, 15, 70, C) + p('M8 90h60q-4 8 -10 8H18z', B) + p('M30 90V64q18 6 22 22z', C) + p('M27 90V70q-10 6 -14 18z', C),
  ulaanbaatar: p('M14 60Q50 22 86 60z', F) + r(14, 60, 72, 24, F) + r(14, 60, 72, 5, C) + r(42, 66, 16, 18, C, 1) + r(45, 24, 10, 16, N) + p('M50 22q-9 -7 0 -12q6 -6 0 -10', S) + many(6, (i) => l(`M${18 + i * 12 + (i > 2 ? 4 : 0)} 70l4 5l-4 5l-4 -5z`, T, 1.8)) + r(-60, 84, 220, 8, W),
  singapore: many(3, (i) => r(20 + i * 24, 30, 12, 46, F)) + p('M10 30q40 -12 84 -4l-6 8H16z', T) + p('M-60 76h220v24H-60z', D) + many(7, (i) => c(10 + i * 14, 84 + (i % 2) * 7, 5, W)),
  bangkok: p('M50 6l5 26q1 9 13 15l5 13h-46l5 -13q12 -6 13 -15z', Y) + r(24, 60, 52, 7, C) + r(29, 67, 42, 8, F) + r(18, 75, 64, 9, Y) + candle(14, 92) + candle(86, 92) + candle(32, 98) + candle(68, 98),
  jakarta: p('M16 56l52 -28v44z', C) + e(68, 50, 8, 23, Y) + r(6, 53, 14, 6, F, 3) + l('M30 49v14M42 42v26M54 36v32', F, 3) + l('M84 34l10 -8M86 50h12M84 66l10 8', P, 4) + l('M18 60q-4 16 8 24M24 62q0 12 14 16', T, 2.5),
  yangon: p('M50 4l4 24q4 14 16 26q8 8 16 28H14q8 -20 16 -28q12 -12 16 -26z', Y) + l('M35 48h30M26 62h48M18 76h64', C, 2.5) + c(50, 6, 4, W) + r(8, 82, 84, 8, F),
  thimphu: p('M10 82l24 -52l14 26l12 -20l30 46z', D) + p('M34 30l9 17l-7 -3l-5 5l-4 -5z', W) + r(34, 58, 32, 28, F) + r(38, 48, 24, 12, F) + p('M30 60h40l-4 -5H34zM34 49h32l-6 -8H40z', C) + r(46, 70, 8, 16, C) + l('M0 24Q30 40 62 18T100 22', F, 1.5) + many(7, (i) => r(8 + i * 13, 27 - Math.abs(3 - i) * 0.6 + (i % 2) * 2, 8, 8, [S, W, C, G, Y, S, C][i]!)),
  dhaka: many(5, (i) => r(4 + i * 19, 64 - (i % 2) * 9, 17, 36, i % 2 ? T : D)) + burst(20, 30, 15, C) + burst(52, 22, 18, Y) + burst(82, 32, 14, P) + many(5, (i) => r(10 + i * 19, 74 - (i % 2) * 9, 5, 7, Y)),
  kathmandu: p('M22 84h56v-22H22z', F) + p('M18 62Q50 26 82 62z', W) + r(38, 30, 24, 14, Y) + p('M38 30L50 4L62 30z', C) + c(45, 36, 2.6, N) + c(55, 36, 2.6, N) + l('M50 38q-2 4 1 4', N, 1.5) + l('M50 6L6 58M50 6L94 58', S, 1.2) + many(4, (i) => p(`M${40 - i * 9} ${17 + i * 11}l5 1l-4 6z`, [C, Y, G, W][i]!)) + many(4, (i) => p(`M${60 + i * 9} ${17 + i * 11}l-5 1l4 6z`, [G, C, W, Y][i]!)),
  kochi: r(36, 40, 28, 34, N, 4) + p('M50 40l-6 12l6 14l6 -14z', C) + c(50, 28, 12, F) + p('M38 32q12 20 24 0q0 18 -12 18t-12 -18z', W) + r(36, 14, 28, 5, N) + r(41, 4, 18, 12, N) + l('M36 46L20 60M64 46L80 60', N, 7) + flame(24, 94, 0.9) + flame(50, 96, 1) + flame(76, 94, 0.9),
  mumbai: r(14, 24, 36, 54, T, 8) + r(20, 32, 24, 16, F, 3) + r(14, 54, 36, 6, Y) + c(22, 68, 4, Y) + c(42, 68, 4, Y) + p('M54 78h30l10 -8V40l-10 -8H54z', C) + r(60, 38, 22, 12, F, 2) + r(4, 80, 92, 5, F) + l('M22 14q-8 -4 -8 -10M32 14V3M42 14q8 -4 8 -10', Y, 3.5),
  male: e(50, 66, 34, 8, Y) + palm(44, 66, 30) + palm(60, 66, 22, -5) + p('M0 72q12 -5 25 0t25 0t25 0t25 0v28H0z', T) + many(9, (i) => c(8 + i * 10.5, 80 + (i % 3) * 5, 2, '#a8fff2')) + l('M14 90q18 -8 36 0t36 0', '#a8fff2', 2),
  tashkent: e(46, 56, 34, 24, Y) + many(4, (i) => l(`M${22 + i * 16} ${40 - (i === 1 || i === 2 ? 5 : 0)}q-6 16 0 32`, G, 2)) + p('M58 84a30 30 0 0 1 36 -38l-8 18z', F) + l('M58 84a30 30 0 0 1 36 -38', G, 4) + l('M46 32q0 -10 8 -14', G, 4),
  kabul: hill(74, D) + snowPeak(28, 72, 0.7) + snowPeak(68, 74, 0.9) + r(36, 60, 30, 26, B) + r(45, 66, 12, 11, Y) + l('M51 66v11M45 71h12', B, 1.5) + p('M-60 86h220v14H-60z', W) + p('M72 84h14q0 12 -7 12t-7 -12z', T) + l('M78 80q-3 -4 0 -7', F, 2),
  dubai: p('M50 2l3 24h3v18h4v20h5v26H35V64h5V44h4V26h3z', F) + l('M50 10v78', Y, 2) + (many(4, (i) => l(`M${44 - i * 3} ${30 + i * 14}l-${12 + i * 2} -9M${56 + i * 3} ${30 + i * 14}l${12 + i * 2} -9`, [C, Y, P, T][i]!, 3))) + r(12, 74, 14, 18, D) + r(74, 70, 14, 22, D),
  tbilisi: r(26, 18, 48, 70, B, 2) + r(31, 23, 38, 65, C) + r(36, 28, 12, 22, B) + r(52, 28, 12, 22, B) + r(36, 56, 12, 26, B) + r(52, 56, 12, 26, B) + c(63, 53, 2.5, Y) + r(18, 88, 64, 6, F) + l('M86 88V62', B, 3) + spin(9, 86, 58, l('M86 58q5 -8 0 -17', F, 2.5)),
  portlouis: l('M50 4Q44 40 52 92', B, 2.5) + many(9, (i) => `<g transform="rotate(${i % 2 ? 24 : -24} 50 ${14 + i * 9})">${r(i % 2 ? 50 : 32, 10 + i * 9, 18, 7, i % 3 ? C : Y, 2)}</g>`) + burst(50, 90, 14, Y) + burst(26, 80, 9, F) + burst(76, 82, 9, F),
  tehran: `<g transform="translate(0 4)">${p('M30 60h40l-6 26H36z', T)}${many(9, (i) => l(`M${34 + i * 4} 60q${(i - 4) * 1.5} -14 ${(i - 4) * 3} -${26 - Math.abs(i - 4) * 2}`, G, 3))}${r(28, 56, 44, 7, C, 3)}</g>` + c(78, 26, 10, F) + c(82, 23, 9, N),
  moscow: p('M36 92V46h28v46z', C) + p('M36 46l14 -30l14 30z', G) + p('M50 4l2.5 6h6l-5 4l2 6l-5.5 -4l-5.5 4l2 -6l-5 -4h6z', Y) + c(50, 60, 10, N) + c(50, 60, 8, F) + l('M50 60v-6M50 60l3 -4', N, 2) + r(12, 66, 24, 26, C) + r(64, 66, 24, 26, C) + many(3, (i) => p(`M${12 + i * 8} 66v-5h4v5zM${66 + i * 8} 66v-5h4v5z`, C)),
  istanbul: c(48, 54, 30, C) + p('M38 26l3 -14l7 8l7 -8l3 14z', C) + p('M54 32q26 6 22 30q-8 18 -26 18q-10 -24 4 -48z', F) + many(12, (i) => e(58 + (i % 3) * 6, 42 + Math.floor(i / 3) * 9, 2.8, 3.8, '#c7253e')) + many(6, (i) => c(82 + (i % 3) * 6, 20 + i * 12, 2.6, '#c7253e')),
  addis: c(50, 50, 34, F) + many(12, (i) => `<g transform="rotate(${i * 30} 50 50)">${r(48.5, 20, 3, i % 3 ? 5 : 9, N)}</g>`) + l('M50 50V74', N, 5) + l('M50 50V28', C, 3.5) + c(50, 50, 4, C) + p('M8 94q8 -22 20 0z', G) + p('M72 94q9 -26 22 0z', G),
  helsinki: p('M16 52h68q0 34 -34 34t-34 -34z', S) + e(50, 52, 34, 8, T) + p('M34 50q-2 -12 8 -11q2 -10 12 -6q10 -4 11 6q9 3 2 11q-8 6 -16 3q-10 5 -17 -3z', '#d6dcee') + l('M78 10L58 28', B, 5) + e(54, 31, 10, 6, D, -35) + l('M40 28q-3 -6 0 -10M50 22q-3 -6 0 -10', F, 2.5),
  athens: e(50, 80, 40, 7, F) + p('M20 58h60v18q-30 8 -60 0z', B) + e(50, 58, 30, 10, Y) + `<text x="50" y="62.5" font-size="12" text-anchor="middle" fill="${B}" font-family="Barlow Condensed" font-weight="600">YEAR</text>` + c(72, 30, 11, Y) + c(72, 30, 7.5, '#e0a52f') + l('M56 18l-6 -6M88 18l6 -6M72 14V6', F, 3),
  capetown: p('M0 62h14l8 -20h56l8 20h14v38H0z', D) + p('M28 80q22 -26 44 0z', P) + r(26, 78, 48, 6, T, 3) + l('M74 78l14 -14', T, 3) + c(90, 62, 5, Y) + p('M36 84h28v16H36z', Y) + l('M50 84v16', P, 5) + e(50, 38, 30, 3, F),
  longyearbyen: hill(78, W) + e(48, 66, 26, 14, F) + c(76, 58, 9, F) + c(71, 50, 3, F) + c(84, 60, 3, N) + c(77, 56, 1.6, N) + r(28, 72, 8, 16, F, 3) + r(58, 72, 8, 16, F, 3) + l('M4 30q20 -20 40 -8t52 -12', '#7dffb0', 6) + l('M10 42q24 -16 44 -6t40 -10', T, 4),
  copenhagen: r(22, 44, 44, 26, C, 6) + r(18, 60, 52, 16, C, 5) + r(22, 76, 5, 10, B) + r(61, 76, 5, 10, B) + c(74, 18, 6, F) + l('M72 26L64 40', T, 8) + l('M70 28l-16 -8M70 28l16 -4', F, 4) + l('M64 40l-8 8M64 40l8 9', N, 5) + l('M80 50v10M88 46v10', Y, 2.5),
  vienna: c(36, 22, 7, B) + p('M36 30q10 6 8 22l12 34H18l10 -34q-4 -14 8 -22z', P) + c(54, 18, 7, N) + p('M50 26h13q5 8 3 26l-2 36h-6l-3 -30l-4 30h-6z', N) + l('M42 38L56 34M40 36l32 -8', F, 4) + l('M78 40V22l12 -4v17', Y, 3) + e(75, 41, 4, 3, Y) + e(87, 36, 4, 3, Y),
  naples: r(4, 0, 28, 100, B) + r(11, 14, 14, 22, Y) + r(8, 36, 24, 5, F) + r(11, 60, 14, 22, N) + `<g transform="rotate(24 62 34)">${r(46, 28, 30, 12, C, 4)}${r(46, 18, 7, 20, C, 3)}${l('M50 40v9M72 40v9', C, 3)}</g>` + e(48, 66, 9, 4, F, -30) + p('M56 78h34q0 14 -10 14H66q-10 0 -10 -14z', W) + l('M84 78v-9q4 -4 6 1', Y, 3),
  madrid: many(12, (i) => { const row = [0, 0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3][i]!; const first = [0, 4, 7, 10][row]!; const wide = [4, 3, 3, 2][row]!; return c(50 + (i - first - (wide - 1) / 2) * 15, 34 + row * 14, 8.5, i % 3 ? G : '#7cc66b'); }) + l('M50 26V10', B, 4) + p('M52 18q16 -14 28 -2q-10 12 -28 2z', G),
  lagos: r(30, 44, 40, 46, F) + p('M26 46L50 22L74 46z', C) + l('M50 20V4M44 9h12', Y, 3.5) + r(43, 66, 14, 24, B, 7) + c(50, 54, 5, T) + l('M20 60q-8 -10 0 -22M12 66q-12 -16 0 -34M80 60q8 -10 0 -22M88 66q12 -16 0 -34', Y, 3.5),
  edinburgh: p('M10 78l14 -18h52l14 18v14H10z', D) + p('M24 60V40h6v-6h6v6h8V28h5v-5h5v5h5v12h10v-5h6v25z', F) + r(48, 48, 7, 12, N, 3) + p('M66 88l5 -10l11 -2l8 7l-3 9H70z', N) + c(75, 82, 1.5, S) + burst(20, 20, 12, C) + burst(82, 18, 12, Y),
  reykjavik: l('M22 88l56 -10M22 78l56 10', B, 8) + flame(50, 82, 1.5) + burst(18, 20, 12, T) + burst(84, 20, 12, P) + r(-60, 90, 220, 6, W),
  dakar: drum(30, 44, 1.05, C) + drum(66, 34, 1.3, T) + l('M18 26l12 12M80 14l-10 14', B, 4) + c(18, 26, 3, F) + c(80, 14, 3, F),
  funchal: p('M0 90L70 22L100 34v66H0z', G) + many(16, (i) => r(28 + (i % 4) * 17 - Math.floor(i / 4) * 5, 50 + Math.floor(i / 4) * 11 - (i % 4) * 4, 7, 6, i % 2 ? F : C)) + burst(24, 26, 15, Y) + burst(52, 14, 11, C) + p('M2 92h34l-5 8H7zM10 92v-6h16v6z', W),
  praia: e(40, 64, 19, 15, Y) + e(48, 48, 13, 11, Y) + c(43, 58, 6, B) + l('M53 42L78 14', B, 6) + r(75, 7, 9, 9, B, 2) + l('M70 60q4 -4 8 0t8 0M66 74q5 -4 10 0t10 0', S, 3.5) + p('M20 24c-6 -8 -16 0 0 11c16 -11 6 -19 0 -11z', C),
  azores: p('M6 84l28 -48q6 6 14 0q6 6 14 0l32 48z', G) + e(48, 36, 14, 4, C) + p('M36 70h28q0 18 -14 18t-14 -18z', N) + e(50, 70, 16, 4, D) + l('M42 62q-4 -6 0 -11M50 60q-4 -6 0 -11M58 62q-4 -6 0 -11', F, 2.5),
  nuuk: many(4, (i) => r(4 + i * 24, 58 - (i % 2) * 8, 20, 26, [C, T, Y, D][i]!) + p(`M${2 + i * 24} ${59 - (i % 2) * 8}l12 -13l12 13z`, N) + r(11 + i * 24, 66 - (i % 2) * 8, 6, 7, F)) + p('M-60 84h220v16H-60z', S) + p('M58 92l8 -12l6 5l7 -9l10 16z', W) + burst(28, 20, 12, F) + burst(72, 20, 12, F),
  grytviken: many(3, (i) => { const x = 22 + i * 28; const y = 60 + (i === 1 ? 6 : 0); return e(x, y, 12, 24, N) + e(x, y + 4, 8, 18, W) + c(x, y - 26, 8, N) + e(x - 5, y - 24, 3, 4, Y) + p(`M${x + 6} ${y - 28}l12 3l-12 2z`, C) + p(`M${x - 7} ${y + 24}h6v3h-8zM${x + 1} ${y + 24}h6l2 3h-8z`, C) + p(`M${x} ${y - 14}l-6 -3v6zM${x} ${y - 14}l6 -3v6z`, C); }) + r(-60, 92, 220, 8, W),
  rio: p('M0 54Q22 22 38 54z', G) + p('M50 54q10 -44 26 0z', G) + l('M19 34v-11M14 27h10', W, 3) + many(4, (i) => l(`M0 ${62 + i * 10}q12.5 -9 25 0t25 0t25 0t25 0`, i % 2 ? S : W, 5)) + spin(5, 74, 78, e(74, 72, 3, 6, W)) + c(74, 78, 2.5, Y),
  buenosaires: r(24, 16, 52, 84, D) + many(9, (i) => r(31 + (i % 3) * 14, 26 + Math.floor(i / 3) * 20, 9, 12, i % 2 ? Y : N)) + many(14, (i) => `<g transform="rotate(${i * 53} ${8 + ((i * 37) % 86)} ${14 + ((i * 29) % 80)})">${r(4 + ((i * 37) % 86), 11 + ((i * 29) % 80), 8, 5, W)}</g>`),
  talca: many(3, (i) => p(`M${10 + i * 30} 84v-26q0 -10 10 -10t10 10v26z`, F)) + l('M20 58v12M15 63h10M50 58v12M45 63h10M80 58v12M75 63h10', D, 2.5) + many(4, (i) => candle(5 + i * 30, 96)) + spin(6, 36, 90, e(36, 86, 2, 4, P)) + spin(6, 66, 90, e(66, 86, 2, 4, C)),
  stjohns: many(4, (i) => r(4 + i * 24, 44, 22, 40, [C, Y, T, P][i]!) + r(8 + i * 24, 50, 5, 8, F) + r(17 + i * 24, 50, 5, 8, F) + r(11 + i * 24, 66, 8, 18, N) + r(2 + i * 24, 40, 26, 5, F)) + r(-60, 84, 220, 16, D) + p('M34 26q0 -16 16 -16t16 16z', T) + r(31, 24, 38, 8, F, 4) + c(50, 9, 5, C),
  sanjuan: r(6, 10, 40, 80, P) + r(14, 22, 22, 30, N) + r(10, 52, 34, 5, F) + `<g transform="rotate(58 48 34)">${p('M38 22h22l-4 24H42z', Y)}</g>` + p('M54 38q26 6 24 52q-10 -8 -14 4q-4 -40 -16 -48z', S) + c(86, 62, 3.5, S) + c(70, 94, 3, S) + c(90, 84, 2.5, S),
  halifax: p('M26 56h48v20q-24 14 -48 0z', D) + e(50, 56, 26, 7, N) + l('M22 62q-8 4 0 10M78 62q8 4 0 10', D, 4) + l('M58 54q2 -20 10 -24', C, 6) + p('M66 32q-10 -10 -2 -22q2 7 7 9q0 -8 7 -10q6 14 -4 24z', C) + flame(38, 100, 0.55) + flame(62, 100, 0.55) + l('M36 44q-3 -6 0 -11M46 42q-3 -6 0 -11', F, 2.5),
  newyork: tower(18, 100, 20, 56, D) + tower(84, 100, 20, 64, D) + l('M50 6V100', F, 3) + c(50, 38, 20, F) + l('M50 18q-16 20 0 40M50 18q16 20 0 40M50 18v40M31 32q19 8 38 0M30 40q20 9 40 0M34 49q16 7 32 0', C, 1.6) + burst(18, 20, 10, Y) + burst(82, 16, 10, P),
  bogota: r(16, 36, 56, 40, B, 5) + r(16, 50, 56, 5, Y) + l('M34 36v-9h20v9', B, 5) + r(39, 47, 10, 11, F, 2) + c(28, 80, 5, N) + c(60, 80, 5, N) + l('M78 44h14M80 56h16M78 68h12', F, 3.5) + r(22, 40, 10, 7, T, 1) + c(62, 43, 4, C),
  quito: c(50, 40, 24, F) + c(41, 36, 3.5, N) + c(59, 36, 3.5, N) + p('M50 46q-12 -4 -20 4q12 8 20 2q8 6 20 -2q-8 -8 -20 -4z', N) + p('M26 38Q20 8 50 8t24 30q-6 -18 -24 -18T26 38z', N) + p('M20 34q-6 50 10 60h-22q0 -34 12 -60zM80 34q6 50 -10 60h22q0 -34 -12 -60z', D) + l('M40 41v5M60 41v5', S, 2.5) + flame(50, 98, 0.8),
  mobile: r(38, 0, 24, 100, D) + many(8, (i) => r(43, 6 + i * 12, 5, 5, Y) + r(52, 6 + i * 12, 5, 5, Y)) + e(50, 58, 36, 9, '#e0a52f') + e(50, 53, 36, 9, F) + e(50, 47, 36, 9, Y) + p('M40 45a11 7 0 1 1 6 7a9 6 0 1 0 -6 -7z', B) + l('M20 46V20M80 46V20', F, 1.8),
  mexicocity: p('M10 90l24 -40l10 4l8 -8l12 6l26 38z', D) + p('M50 32l6 14h15l-12 9l5 15l-14 -9l-14 9l5 -15l-12 -9h15z', C) + spin(5, 50, 50, l('M50 28V12', Y, 4)) + spin(5, 50, 50, c(50, 12, 3.5, T)) + many(8, (i) => e(14 + i * 10, 92 + (i % 2) * 3, 4, 2.5, G)),
  winnipeg: p('M-60 70h220v30H-60z', S) + l('M10 84q20 -8 40 0t40 0', W, 2.5) + r(38, 34, 22, 30, C, 8) + c(49, 26, 11, F) + p('M37 24q0 -15 12 -15t12 15z', T) + c(49, 8, 4, W) + r(36, 27, 26, 10, Y, 5) + l('M60 34q14 0 16 12', Y, 6) + l('M44 64l-6 16M54 64l12 12', N, 5) + l('M32 82h12M60 78l12 -4', F, 3) + c(45, 23, 1.6, N) + c(54, 23, 1.6, N),
  flagstaff: r(4, 8, 22, 92, B) + many(4, (i) => r(10, 16 + i * 20, 10, 11, Y)) + l('M26 14h34v14', F, 3) + p('M60 26q24 14 20 40q-4 20 -20 26q-16 -6 -20 -26q-4 -26 20 -40z', B) + many(12, (i) => { const row = Math.floor(i / 3); return p(`M${46 + (i % 3) * 14 - (row % 2) * 4} ${40 + row * 13}q7 12 12 0q-6 -5 -12 0z`, i % 2 ? Y : '#e0a52f'); }),
  galapagos: p('M18 68Q20 28 52 28T86 68z', G) + p('M34 40l12 -4l9 9l-6 12l-14 -2zM60 38l12 6l2 14l-13 0l-5 -11z', '#2c7a4a') + r(16, 64, 72, 7, Y, 3) + r(24, 70, 13, 16, B, 5) + r(64, 70, 13, 16, B, 5) + l('M20 62Q8 58 8 44', B, 9) + c(8, 40, 8, B) + c(5, 38, 1.8, W) + r(-60, 86, 220, 14, Y),
  sanfrancisco: l('M-60 70H160', C, 5) + r(18, 14, 8, 78, C) + r(74, 14, 8, 78, C) + l('M-60 60Q0 60 22 16Q50 84 78 16Q100 60 160 60', C, 3) + many(5, (i) => l(`M${34 + i * 8} ${[40, 52, 56, 52, 40][i]}V68`, C, 1.5)) + many(6, (i) => e(-16 + i * 26, 84 + (i % 2) * 8, 26, 11, '#dfe5ffdd')) + many(3, (i) => e(16 + i * 38, 32 + (i % 2) * 12, 18, 6, '#dfe5ff99')),
  denver: snowPeak(24, 84, 0.9) + snowPeak(76, 84, 1) + snowPeak(50, 84, 0.75) + tower(38, 96, 12, 36, C) + tower(52, 96, 14, 48, T) + tower(66, 96, 11, 30, C) + burst(26, 18, 13, Y) + burst(62, 14, 13, P),
  vancouver: l('M50 52V84q0 9 8 9t8 -8', B, 4.5) + p('M12 52Q16 14 50 14T88 52q-6 -7 -13 0q-6 -7 -12 0q-6 -7 -13 0q-6 -7 -13 0q-6 -7 -12 0q-7 -7 -13 0z', C) + p('M37 52Q38 24 50 14Q62 24 63 52q-6 -7 -13 0q-6 -7 -13 0z', Y) + l('M50 14V8', B, 4) + many(7, (i) => l(`M${8 + i * 14} ${66 + (i % 3) * 8}l-3 9`, S, 3)),
  lasvegas: p('M50 6l8 16h36v34H6V22h36z', C) + r(12, 28, 76, 22, F, 3) + many(12, (i) => c(12 + i * 7, 25, 1.8, Y)) + many(12, (i) => c(12 + i * 7, 53, 1.8, Y)) + l('M20 38q4 -6 8 0t8 0t8 0t8 0t8 0t8 0t8 0', T, 3.5) + r(26, 56, 5, 44, D) + r(69, 56, 5, 44, D) + p('M50 60l3 8h9l-7 5l3 9l-8 -5l-8 5l3 -9l-7 -5h9z', Y),
  anchorage: e(46, 56, 25, 15, B) + r(28, 62, 5, 30, B) + r(38, 64, 5, 28, B) + r(56, 64, 5, 28, B) + r(64, 62, 5, 30, B) + p('M64 50l10 -16l16 6l4 10q-8 5 -14 2l-8 10z', B) + c(80, 41, 1.8, W) + p('M72 34Q58 34 54 16q4 6 7 6q-2 -8 0 -12q4 10 8 12q0 -8 3 -12q2 12 4 22zM80 34q10 -2 14 -20q-6 6 -8 6q0 -6 -2 -10q-3 10 -6 14z', F) + r(-60, 91, 220, 9, W),
  gambier: r(24, 44, 52, 46, F) + p('M20 46l30 -20l30 20z', T) + r(24, 20, 13, 30, F) + r(63, 20, 13, 30, F) + p('M22 21l8.5 -15l8.5 15zM61 21l8.5 -15l8.5 15z', C) + r(43, 66, 14, 24, D, 7) + c(50, 54, 6, P) + c(50, 54, 3, W) + r(-60, 90, 220, 10, T),
  marquesas: p('M0 80l14 -40l8 14l12 -44l12 34l10 -12l12 30l12 -16l20 34z', G) + p('M-60 80h220v20H-60z', T) + drum(30, 62, 0.75, C) + drum(66, 58, 0.85, Y) + c(78, 18, 9, F),
  honolulu: p('M0 74l18 -24l20 -6l10 8l14 -2l38 24z', G) + p('M-60 74h220v26H-60z', T) + e(32, 82, 20, 8, W) + e(32, 72, 16, 7, P) + e(32, 63, 12, 5.5, W) + c(32, 56, 5, C) + many(5, (i) => c(66 + (i % 3) * 9, 26 - Math.floor(i / 3) * 10 + (i % 2) * 4, 11, '#ffffff99')) + burst(74, 46, 10, Y),
  papeete: spin(5, 50, 50, e(50, 28, 12, 20, W)) + spin(5, 50, 50, l('M50 44V30', P, 2.5)) + c(50, 50, 8, Y) + p('M10 84q18 -18 34 -6q-14 16 -34 6zM90 84q-18 -18 -34 -6q14 16 34 6z', G),
  pagopago: p('M0 60l22 -30l14 14l16 -24l22 28l10 -8l16 20z', G) + p('M-60 60h220v40H-60z', T) + r(14, 68, 26, 20, F, 3) + c(27, 78, 6, N) + l('M16 66q11 -9 22 0', C, 6) + r(60, 68, 26, 20, F, 3) + c(73, 78, 6, N) + l('M62 66q11 -9 22 0', Y, 6) + l('M40 82q10 10 20 0', N, 2),
  alofi: e(50, 76, 42, 10, D) + e(50, 70, 34, 12, F) + e(50, 69, 24, 7, W) + p('M34 68q8 -14 18 -4q6 -9 14 2q2 6 -8 6H40q-7 0 -6 -4z', C) + c(62, 60, 5, G) + c(40, 60, 5, Y) + palm(16, 50, 32, -4) + palm(84, 50, 32, 4) + l('M50 46q-3 -6 0 -11M58 46q-3 -6 0 -11M42 46q-3 -6 0 -11', F, 2.5),
  baker: r(-60, 80, 220, 20, Y) + many(3, (i) => { const x = 24 + i * 26; return e(x, 66, 11, 9, W) + c(x + 8, 54, 6, W) + p(`M${x + 13} 53l9 2l-9 2.5z`, S) + c(x + 9.5, 53, 1.3, N) + p(`M${x - 10} 62q-8 0 -9 6l12 1z`, N) + l(`M${x - 2} 74v6M${x + 4} 74v6`, S, 2.5); }) + many(26, (i) => c(-30 + ((i * i * 17 + i * 41) % 157), ((i * i * 7 + i * 23) % 41), i % 4 ? 1.3 : 2.2, F)),
};

const SKIES = {
  quiet: ['#101a52', '#2f3f96'],
  lively: ['#3a1f63', '#c04a72'],
  loud: ['#7a1f4e', '#ff7a4a'],
} as const;

/** The whole postcard, as SVG. */
export function postcard(place: Place, year: number): string {
  const [top, low] = SKIES[place.noise];
  const id = `sky-${place.id}`;
  const back =
    place.noise === 'loud'
      ? spin(18, 100, 78, p('M100 78L88 -90H112z', 'rgb(255 226 150 / 16%)'))
      : many(place.noise === 'quiet' ? 34 : 18, (i) => c(4 + ((i * i * 37 + i * 53) % 193), 4 + ((i * i * 11 + i * 29) % 79), i % 5 ? 0.7 : 1.3, F));
  return `<svg viewBox="0 0 200 124" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${low}"/></linearGradient></defs><rect width="200" height="124" fill="url(#${id})"/>${back}<svg x="42" y="8" width="116" height="116" viewBox="0 0 100 100" overflow="visible">${emblem(place, year)}</svg></svg>`;
}

/** Just the thing itself, for a passport stamp. */
export const emblem = (place: Place, year: number): string => (EMBLEMS[place.id] ?? '').replaceAll('YEAR', String(year));
