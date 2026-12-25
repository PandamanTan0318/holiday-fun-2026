import { squares, type Grumble } from './boot';
import { THINGS, type Kind, type ThingId } from './things';

/** How wide a square is drawn. */
export const UNIT = 40;
export const PAINT = { green: '#00693c', blue: '#0a56a4', red: '#c4161c', white: '#ffffff', yellow: '#ffd100', brown: '#7a3b12', black: '#16181a', orange: '#f07d00' } as const;
type Paint = keyof typeof PAINT;

const l = (d: string, wide = 3.5) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${wide}" stroke-linecap="round" stroke-linejoin="round"/>`;
const f = (d: string, fill = 'currentColor') => `<path d="${d}" fill="${fill}"/>`;
const c = (x: number, y: number, r: number, fill = 'currentColor') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const o = (x: number, y: number, r: number, wide = 3.5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="currentColor" stroke-width="${wide}"/>`;
const r = (x: number, y: number, w: number, h: number, round = 2, fill = 'currentColor') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${round}" fill="${fill}"/>`;
const t = (x: number, y: number, size: number, words: string) => `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" fill="currentColor">${words}</text>`;
const { red, yellow, green, black, white, orange, blue } = PAINT;

/** Each thing's plate and what's painted on it, the right way up. */
const ART: Readonly<Record<ThingId, readonly [plate: Paint, art: string]>> = {
  suitcase: ['blue', r(20, 24, 80, 44, 6) + l('M46 23v-9h28v9') + r(34, 24, 4, 44, 0, blue) + r(82, 24, 4, 44, 0, blue)],
  holdall: ['black', f('M12 31q0-13 13-13h30q13 0 13 13H12z') + l('M28 17q12-13 24 0', 3) + r(35, 21, 10, 4, 1, black)],
  parcels: ['red', r(9, 12, 22, 24, 1) + r(9, 46, 26, 25, 1) + r(43, 50, 28, 21, 1) + f('M18 12h4v24h-4zM20 46h4v25h-4zM55 50h4v21h-4z', red) + l('m15 7 5 5 5-5M17 42l5 4 5-4M52 46l5 4 5-4', 2.5)],
  crackers: ['yellow', f('M12 11l14 6h68l14-6-5 9 5 9-14-6H26l-14 6 5-9z', red) + r(48, 17, 24, 6, 0, yellow)],
  skis: ['blue', l('M14 12q-6 1-5 5h172M22 28q-6-1-6-4h172', 4) + r(88, 12, 16, 7) + r(94, 23, 16, 6)],
  sledge: ['red', f('M14 52h112v7H14z') + l('M14 70h122q12 0 12-14V20q0-8-9-8M34 60v10M76 60v10M116 60v10', 4)],
  scooter: ['orange', l('M12 10h16M20 10v50h78q0-12 8-14', 4) + o(22, 67, 6) + o(98, 67, 6)],
  hockey: ['green', l('M22 12v78q0 16 16 16h22q8 0 8-8', 7) + c(58, 88, 5)],
  ladder: ['yellow', l('M12 150 16 10h8l4 140M14 34h12M13 58h14M13 82h15M12 106h16M12 130h16', 3.5)],
  tree: ['green', f('M60 6l15 22h-9l15 18H70l18 22H32l18-22H39l15-18h-9z') + r(55, 68, 10, 7, 0)],
  cushion: ['orange', f('M12 12q28 9 56 0-9 28 0 56-28-9-56 0 9-28 0-56z') + c(40, 40, 4, orange)],
  sprout: ['green', c(20, 21, 12) + f('M20 33q-9-10-7-20M20 33q9-10 7-20M20 33V14', 'none') + `<path d="M20 32q-9-9-7-18M20 32q9-9 7-18M20 32V12" stroke="${green}" stroke-width="2" fill="none"/>`],
  antlers: ['brown', l('M52 68q-32-3-34-28V12M20 38 32 26M28 56l6-15M68 68q32-3 34-28V12M100 38 88 26M92 56l-6-15M52 68h16', 5)],
  highchair: ['blue', l('M15 10v55h50M17 65 9 110M61 65l9 45M13 90h53M33 50h33v14', 4.5)],
  horse: ['red', f('M12 26q4-16 18-16l2-4 5 6q2 24 10 28h38q12 0 14 14l6 8q-14 0-14-6l-2 26h-8l-4-20H45l-4 20h-8V46q-6-14-10-14l-6 4z') + l('M10 104q50 14 100 0', 4)],
  boots: ['green', f('M10 8h17v42q12 2 16 7h27q3 5 0 13H10z') + r(10, 13, 17, 4, 0, green)],
  trifle: ['white', f('M12 10h56l-6 19H18z', red) + r(15, 17, 50, 5, 0, yellow) + r(36, 29, 8, 4, 0) + r(26, 32, 28, 3, 1) + c(40, 8, 4, red)],
  pie: ['brown', f('M8 19h28l-4 12H12zM44 19h28l-4 12H48z') + f('M7 17q15-13 30 0zM43 17q15-13 30 0z') + f('m22 9 1 3h3l-2 2 1 3-3-2-3 2 1-3-2-2h3zM58 9l1 3h3l-2 2 1 3-3-2-3 2 1-3-2-2h3z', PAINT.brown)],
  log: ['brown', r(12, 12, 90, 20, 9) + c(22, 22, 7, PAINT.brown) + o(22, 22, 3.5, 2) + l('M38 11q8-7 14 0', 3) + f('M66 12q8-10 18 0l-9 4z', green) + c(75, 9, 3.5, red)],
  bauble: ['red', c(20, 23, 11) + r(17, 8, 6, 5, 1) + `<path d="M10 23h20" stroke="${red}" stroke-width="3"/>`],
  goldfish: ['blue', o(20, 21, 13, 3) + f('M11 22q7-8 14-1l5-4v9l-5-4q-7 7-14 0z', orange)],
  clock: ['brown', f('M8 24Q20 4 32 24v18H8zM12 42h16v92H12zM7 134h26v16H7z') + c(20, 29, 8, PAINT.brown) + l('M20 24v5l4 2', 2) + r(16, 50, 8, 60, 1, PAINT.brown) + l('M20 50v42', 2) + c(20, 96, 4)],
  lamp: ['yellow', f('M36 9h48l22 24H14z') + r(57, 33, 6, 76, 0) + r(46, 107, 28, 6, 2)],
  wine: ['white', f('M18 32q0-8 5-12v-9h8v9q5 4 5 12v36H18zM44 32q0-8 5-12v-9h8v9q5 4 5 12v36H44z', '#4a1f66') + r(18, 42, 18, 14, 0, yellow) + r(44, 42, 18, 14, 0, yellow)],
  cake: ['black', f('M12 16q28-9 56 0v13q-28 7-56 0z') + c(24, 21, 2.5, red) + c(37, 24, 2.5, green) + c(50, 20, 2.5, red) + c(60, 25, 2.5, green) + r(9, 31, 62, 3, 1)],
  weights: ['black', r(30, 17, 60, 6, 0) + r(12, 11, 7, 18) + r(21, 7, 9, 26) + r(90, 7, 9, 26) + r(101, 11, 7, 18)],
  telly: ['black', r(14, 14, 92, 48, 4) + r(20, 19, 70, 38, 3, black) + r(94, 22, 7, 7, 1, black) + r(94, 34, 7, 7, 1, black) + r(28, 63, 8, 7, 0) + r(84, 63, 8, 7, 0) + l('M30 48q14-24 24-8t24-10', 3)],
  dog: ['yellow', f('M12 26 24 14q12-4 14 6l2 24h92q12 0 18-10v20l-8 10v8h-9V62H46v10h-9V60q-9-6-9-26H16q-6-2-4-8z') + f('M29 17q9 2 6 20-9-2-6-20z', PAINT.brown) + c(23, 21, 2, yellow)],
  plant: ['green', l('M60 46Q50 14 14 28M60 46Q42 22 22 12M60 46q0-22-4-36M60 46q18-24 38-34M60 46q10-32 46-18', 5) + f('M46 47h28l-4 25H50z', white)],
  penguin: ['blue', f('M20 6q11 0 11 17 7 24 3 48-3 28-7 36H13q-4-8-7-36-4-24 3-48Q9 6 20 6z', black) + f('M20 34q9 4 8 34-2 24-8 34-6-10-8-34-1-30 8-34z') + c(16, 18, 2) + c(24, 18, 2) + f('M16 22h8l-4 6z', orange) + r(9, 107, 10, 5, 2, orange) + r(21, 107, 10, 5, 2, orange)],
  cat: ['white', f('M16 8l10 10h14L50 8v22q-1 8-6 10 14 8 14 28H20q0-20 5-28-9-4-9-14z') + l('M56 66q15-2 13-18-1-8-5-10', 5) + c(27, 27, 2.5, green) + c(39, 27, 2.5, green)],
  secret: ['red', r(12, 13, 56, 20, 1) + r(36, 13, 7, 20, 0, red) + t(25, 29, 16, '?') + t(56, 29, 16, '?') + l('M32 8l7 5 7-5', 3)],
  bike: ['white', o(24, 56, 14, 4) + o(96, 56, 14, 4) + l('M24 56 40 30h44l12 26M40 30l14 26h-30M54 56l30-26M20 18l14-6M34 22h12M84 30l-4-16h16', 4)],
  pudding: ['black', f('M10 48a30 26 0 0 1 60 0 30 22 0 0 1-60 0z', PAINT.brown) + f('M10 44a30 25 0 0 1 60 0q-6 7-11 0-7 12-15 1-6 9-13 0-9 9-21-1z') + c(35, 15, 4, red) + c(43, 14, 4, red) + f('M46 13q9-9 14 0-8 5-14 0z', green)],
  bottle: ['red', r(8, 24, 24, 46, 7) + r(15, 9, 10, 14, 2) + l('M15 38q5-5 10 0M15 48q5-5 10 0M15 58q5-5 10 0', 0) + `<path d="M14 38h12M14 47h12M14 56h12" stroke="${red}" stroke-width="3"/>`],
  icecream: ['blue', r(12, 9, 76, 22, 11) + c(98, 20, 11) + o(98, 20, 6, 0) + `<path d="M98 20q-6-2-3-6t8 0 0 12-13 0" stroke="${red}" stroke-width="3" fill="none"/>`],
  snowman: ['blue', c(20, 56, 15) + c(20, 27, 10) + r(10, 13, 20, 4, 1, black) + r(14, 5, 12, 9, 1, black) + f('M20 27l11 3-11 2z', orange) + c(16, 24, 1.6, black) + c(23, 24, 1.6, black) + r(10, 35, 20, 5, 2, red)],
  cactus: ['yellow', l('M60 82V20M60 66H30q-10 0-10-14M60 58h30q10 0 10-10', 15) + f('M42 84h36l-5 27H47z', red) + c(60, 13, 6, red) + c(20, 50, 0)],
  swan: ['red', f('M34 60Q26 70 20 58q14-16 8-34-4-7-8-2l-9 5q-2-14 10-16 14-1 16 17 0 14-3 20 24-10 50-1 14-2 26-13-1 38-26 38H46q-16 0-12-12z') + c(21, 17, 2, red)],
  balloon: ['blue', `<ellipse cx="26" cy="26" rx="14" ry="17" fill="${red}"/><ellipse cx="54" cy="24" rx="14" ry="17" fill="${yellow}"/><ellipse cx="41" cy="34" rx="13" ry="16" fill="currentColor"/>` + l('M27 43q4 14 13 29M41 50v22M53 41q-3 16-12 31', 2)],
  bagpipes: ['green', f('M20 58q22-24 56-10 8 12-8 20-28 10-48-10z', red) + l('M50 50 44 8M62 48l8-38M72 48l28-32M22 58 10 72', 5)],
  trombone: ['brown', l('M14 20h76q14 0 14 14t14 16h26M46 12v16M52 30h40', 4) + f('M124 50l26-14v30l-26-12z')],
  drum: ['white', r(12, 32, 56, 34, 2, red) + r(9, 28, 62, 7, 2, yellow) + r(9, 63, 62, 7, 2, yellow) + `<path d="m14 36 9 26 9-26 9 26 9-26 9 26 8-26" stroke="white" stroke-width="2.5" fill="none"/>` + l('M16 10l24 16M64 10 40 26', 4)],
  baby: ['white', r(12, 32, 96, 32, 4, blue) + c(32, 28, 12, '#f0b98c') + f('M44 34q20-14 60 0v26H44z', yellow) + l('M27 28q2 3 4 0M34 28q2 3 4 0', 2) + t(66, 24, 17, 'z') + t(80, 18, 13, 'z') + l('M16 71q44 8 88 0', 4)],
  stilton: ['brown', f('M9 12h61L31 30v36L9 70z', '#fff3c4') + c(20, 26, 4, blue) + c(38, 19, 3, blue) + c(18, 48, 3, blue) + c(26, 58, 2.5, blue)],
  grandad: ['brown', r(12, 25, 56, 42, 5) + l('M29 24v-9h22v9') + t(40, 54, 20, 'G') + `<path d="M12 33h12v-8M56 25v8h12" stroke="${PAINT.brown}" stroke-width="3" fill="none"/>`],
  teeth: ['red', f('M8 13q12-8 24 0v6H8zM8 23h24v5q-12 8-24 0z') + `<path d="M14 12v8M20 11v9M26 12v8M14 22v8M20 22v9M26 22v8" stroke="${red}" stroke-width="1.6"/>`],
  shepherd: ['blue', c(18, 24, 8, '#d9a06c') + f('M9 24q0-15 9-15t9 15q-3-6-9-6t-9 6z') + f('M10 34h16l5 72H5z') + l('M33 110V36q0-9-5-8', 3)],
  sheep: ['green', c(24, 17, 8) + c(35, 13, 8) + c(47, 14, 8) + c(54, 20, 7) + c(40, 21, 9) + f('M57 9h10l3 7-5 6h-8z', black) + l('M28 25v8M36 26v7M46 26v7M53 25v8', 3)],
  sack: ['red', f('M47 36Q38 18 48 10h24q10 8 1 26 34 18 34 50 0 22-14 24H27q-14-2-14-24 0-32 34-50z') + r(45, 33, 30, 6, 3, red) + r(34, 66, 20, 18, 1, yellow) + r(62, 74, 24, 22, 1, green)],
  list: ['white', r(12, 8, 176, 24, 3) + `<path d="M22 15h44M74 15h30M112 15h54M22 25h30M60 25h60M128 25h26" stroke="white" stroke-width="3"/>` + `<path d="M168 25h12" stroke="${red}" stroke-width="4"/>`],
  reindeer: ['brown', f('M12 32l12-10q14-2 16 14l4 8h50q12 4 12 20v46h-9l-5-28H42l-3 28h-9V62q-4-12-6-22-12 2-12-8z') + l('M26 20 20 7M26 20l12-10M23 13l-9-1', 3) + c(12, 30, 5, red)],
  bells: ['yellow', c(22, 22, 10) + c(56, 22, 10) + l('M8 9q32 6 64 0', 4) + r(20, 25, 4, 9, 1, yellow) + r(54, 25, 4, 9, 1, yellow)],
  carrots: ['white', f('M9 34q11-7 22 0L21 110z', orange) + l('M20 30V10M20 30 11 13M20 30l9-17', 0) + `<path d="M20 31V9M19 31 10 14M21 31l9-17" stroke="${green}" stroke-width="4" stroke-linecap="round"/><path d="M13 50h8M19 66h8M17 82h5" stroke="white" stroke-width="2.5"/>`],
};
const DARK: readonly Paint[] = ['white', 'yellow'];
export const inkOn = (plate: Paint): string => (DARK.includes(plate) ? PAINT.black : PAINT.white);
export const plateOf = (id: ThingId): Paint => ART[id][0];

/** One shape out of squares, `inset` from their edges. */
export function plate(all: readonly (readonly [number, number])[], inset: number, fill: string, corner = 7): string {
  const has = new Set(all.map(([x, y]) => `${x},${y}`));
  const inner = UNIT - inset * 2;
  return all
    .map(([x, y]) => {
      const [left, top] = [x * UNIT + inset, y * UNIT + inset];
      const [right, down] = [has.has(`${x + 1},${y}`), has.has(`${x},${y + 1}`)];
      let d = `<rect x="${left}" y="${top}" width="${inner}" height="${inner}" rx="${corner}" fill="${fill}"/>`;
      if (right) d += `<rect x="${left + inner / 2}" y="${top}" width="${UNIT}" height="${inner}" fill="${fill}"/>`;
      if (down) d += `<rect x="${left}" y="${top + inner / 2}" width="${inner}" height="${UNIT}" fill="${fill}"/>`;
      if (right && down && has.has(`${x + 1},${y + 1}`)) d += `<rect x="${left + inner / 2}" y="${top + inner / 2}" width="${UNIT}" height="${UNIT}" fill="${fill}"/>`;
      return d;
    })
    .join('');
}
/** Something as a road sign, turned. Its own top left corner is at 0, 0. */
export function thingSign(id: ThingId, turn: number): string {
  const [paint, art] = ART[id];
  const { shape } = THINGS[id];
  const [w, h] = [shape[0]!.length * UNIT, shape.length * UNIT];
  const spin = ['', `translate(${h} 0) rotate(90)`, `translate(${w} ${h}) rotate(180)`, `translate(0 ${w}) rotate(270)`][turn]!;
  const at = squares(id, 0);
  const edge = paint === 'white' ? PAINT.red : inkOn(paint);
  return `<g class="plate" transform="${spin}" color="${inkOn(paint)}">${plate(at, 1, paint === 'white' ? PAINT.white : PAINT[paint], 9)}${plate(at, 2.5, edge, 8)}${plate(at, 5, PAINT[paint], 6)}${art}</g>`;
}

const KIND: Readonly<Record<Kind, readonly [string, string]>> = {
  dog: ['dogs', f('M4 11 9 6q5-1 6 3l1 5h13l4-4v7l-3 4v7h-4v-6H16v6h-4v-7q-3-2-3-7H5z')],
  cat: ['cats', f('m9 4 5 5h7l5-5v11q0 4-3 5 7 4 7 13H10q0-10 3-13-4-2-4-7z')],
  food: ['anything to eat', l('M11 5v26M7 5v7q0 3 4 3t4-3V5M25 31V5q-6 4-5 14h5', 3)],
  hot: ['anything hot', l('M9 31q-5-6 0-12t0-13M18 31q-5-6 0-12t0-13M27 31q-5-6 0-12t0-13', 3.5)],
  cold: ['anything cold', l('M18 4v28M6 11l24 14M30 11 6 25', 3.5)],
  noisy: ['anything noisy', f('M5 13h7l9-8v26l-9-8H5z') + l('M26 12q4 6 0 12', 3)],
  sharp: ['anything sharp', f('m18 3 4 9 9-4-4 9 6 5-10 1 1 10-6-8-6 8 1-10-10-1 6-5-4-9 9 4z')],
  smelly: ['anything smelly', l('M5 12q6-7 13 0t13 0M5 20q6-7 13 0t13 0M5 28q6-7 13 0t13 0', 3.5)],
};
export interface Advice {
  readonly sign: string;
  readonly words: string;
}
const must = (art: string) => `<svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="29" fill="white"/><circle cx="30" cy="30" r="27" fill="${blue}"/><g transform="translate(12 12)" color="white">${art}</g></svg>`;
const never = (art: string) => `<svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="29" fill="${red}"/><circle cx="30" cy="30" r="22" fill="white"/><g transform="translate(14.7 14.7) scale(.85)" color="${black}">${art}</g><path d="m15 15 30 30" stroke="${red}" stroke-width="4.5"/></svg>`;
const EYE = l('M3 18q15-18 30 0-15 18-30 0z', 3) + c(18, 18, 5);
/** What a thing asks for, as signs. */
export function advice(id: ThingId): Advice[] {
  const { up, bare, floor, window, apart, beside } = THINGS[id];
  return [
    ...(up ? [{ sign: must(l('M18 32V6M7 16 18 5l11 11', 5)), words: 'This way up' }] : []),
    ...(floor ? [{ sign: must(l('M18 3v21M8 15l10 10 10-10M4 32h28', 5)), words: 'On the floor' }] : []),
    ...(bare ? [{ sign: never(f('M8 32l4-20h12l4 20z') + o(18, 8, 4, 3)), words: 'Nothing on top' }] : []),
    ...(window === 'at' ? [{ sign: must(EYE), words: 'Must see out of the window' }] : []),
    ...(window === 'away' ? [{ sign: never(EYE), words: 'Mustn’t be seen in the window' }] : []),
    ...(apart ?? []).map((kind) => ({ sign: never(KIND[kind][1]), words: `Not next to ${KIND[kind][0]}` })),
    ...(beside ? [{ sign: must(l('M15 23l-3 3a6 6 0 0 1-8-8l6-6a6 6 0 0 1 8 0M21 13l3-3a6 6 0 0 1 8 8l-6 6a6 6 0 0 1-8 0', 4)), words: `Next to ${sentence(beside)}` }] : []),
  ];
}
/** What a thing is that other things mind. */
export const about = (id: ThingId): string => (THINGS[id].kinds ?? []).map((kind) => ({ dog: 'a dog', cat: 'a cat', food: 'something to eat', hot: 'hot', cold: 'cold', noisy: 'noisy', sharp: 'sharp', smelly: 'smelly' })[kind]).join(', ');
/** Its name, in the middle of a sentence. */
export const sentence = (id: ThingId): string => {
  const name = THINGS[id].name.replace(/ \(.*/, '');
  if (/^The /.test(name)) return name.replace('The', 'the');
  return /^(Mum|Granny|Grandad)’s/.test(name) ? name : `the ${/^Christmas/.test(name) ? name : name[0]!.toLowerCase() + name.slice(1)}`;
};
export function moan({ id, rule, other }: Grumble): string {
  const it = sentence(id);
  const start = it[0]!.toUpperCase() + it.slice(1);
  const that = other ? sentence(other) : '';
  const [is, has] = THINGS[id].many ? ['are', 'have'] : ['is', 'has'];
  return {
    up: `${start} ${is} the wrong way up.`,
    bare: `${start} ${has} ${that} on top.`,
    floor: `${start} ${is} too heavy to go on ${that}.`,
    at: `${start} can’t see out.`,
    away: `${start} can be seen through the window.`,
    apart: `${start} ${is} next to ${that}.`,
    beside: `${start} ought to be next to ${that}.`,
  }[rule];
}

