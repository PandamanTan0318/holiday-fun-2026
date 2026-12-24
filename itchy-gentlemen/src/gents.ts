import { chart, dice, starOf, type Pattern, type Stitch } from './knit';
import type { Trio } from './wools';

export type Hair = 'none' | 'sides' | 'parting' | 'curls' | 'mop' | 'quiff';
export type Whiskers = 'none' | 'walrus' | 'handlebar' | 'pencil' | 'beard' | 'full' | 'chops';
export type Hat = 'none' | 'flat' | 'bowler' | 'topper' | 'santa' | 'beret' | 'bobble' | 'turban';
export interface Looks {
  readonly skin: string;
  readonly hair: Hair;
  readonly shock: string;
  readonly whiskers: Whiskers;
  readonly hat: Hat;
  readonly cloth?: string;
  readonly specs?: 'round' | 'square' | 'monocle';
  /** 1 is ordinary. */
  readonly broad: number;
  readonly face: number;
  readonly long: number;
  readonly nose: number;
  /** Extra neck. */
  readonly neck?: number;
  /** Two of them in the one jumper. */
  readonly pair?: boolean;
  readonly kind?: 'snowman' | 'moth';
  readonly scratches: 'left' | 'right';
}
export interface Gent {
  readonly id: string;
  readonly name: string;
  /** What the picture turns out to be. Not said until it's knitted. */
  readonly picture: string;
  readonly pattern: Pattern;
  readonly wools: Trio;
  /** The colour behind him on the leaflet. */
  readonly behind: string;
  readonly looks: Looks;
  readonly asks: string;
  readonly thanks: string;
}

export function draw(art: string, eaten = ''): Pattern {
  const rows = art.trim().split(/\s+/);
  return chart(rows[0]!.length, [...rows.join('')].map((one): Stitch => (one === '#' ? 1 : one === 'o' ? 2 : 0)), eaten.split(' '));
}

const PALE = '#f0c3a2';
const PINK = '#eeb092';
const TAN = '#c98d5e';
const BROWN = '#8d5636';
const DEEP = '#643c28';

export const GENTS: readonly Gent[] = [
  {
    id: 'albert', name: 'Mr Albert Pudsey', picture: 'a heart', wools: [0, 1, 1], behind: '#5f9b93',
    pattern: draw('.#.#. ##### ##### .###. ..#..'),
    looks: { skin: PINK, hair: 'sides', shock: '#d9d3c7', whiskers: 'walrus', hat: 'none', broad: 1.12, face: 1.08, long: 1, nose: 1.2, scratches: 'right' },
    asks: 'I don’t want anything sentimental, thank you.',
    thanks: 'It’s a turnip. I’ve told everybody it’s a turnip.',
  },
  {
    id: 'percy', name: 'Mr Percy Thwaite', picture: 'a duck', wools: [10, 2, 2], behind: '#d9763a',
    pattern: draw('..##.... .####... #####... ..##...# ..###### ..###### ...####. ....#...'),
    looks: { skin: PALE, hair: 'parting', shock: '#5b3a24', whiskers: 'pencil', hat: 'none', broad: 0.88, face: 0.9, long: 1.1, nose: 1.3, specs: 'round', scratches: 'left' },
    asks: 'A swan, please. Something with a bit of grandeur.',
    thanks: 'That’s a duck. No, no. I’m sure he has grandeur.',
  },
  {
    id: 'sunny', name: 'Mr Sunny Adeyemi', picture: 'a Christmas tree', wools: [2, 3, 3], behind: '#8a3f5e',
    pattern: draw('....#.... ...###... ..#####.. ...###... ..#####.. .#######. ..#####.. ######### ....#....'),
    looks: { skin: DEEP, hair: 'curls', shock: '#2a2224', whiskers: 'chops', hat: 'none', broad: 1.05, face: 1, long: 1, nose: 1, scratches: 'right' },
    asks: 'Make it loud. I play the trombone, so it’ll have to be.',
    thanks: 'Magnificent. It’s shedding already.',
  },
  {
    id: 'chowdhury', name: 'Mr Chowdhury', picture: 'a teapot', wools: [4, 5, 5], behind: '#d8a02f',
    pattern: draw('....##.... ..######.. #.#######. ########.# .#######.# ..######.# ..#######. ..######.. ...####... ..######..'),
    looks: { skin: TAN, hair: 'parting', shock: '#c8c4bd', whiskers: 'handlebar', hat: 'none', broad: 1.1, face: 1.04, long: 1, nose: 1.1, specs: 'square', scratches: 'left' },
    asks: 'Whatever you like. I’ll be in the kitchen if anybody wants me.',
    thanks: 'It itches like mad. I’ll put the kettle on.',
  },
  {
    id: 'wilf', name: 'Mr Wilf Fenwick', picture: 'a candle', wools: [3, 0, 2], behind: '#b9472f',
    pattern: draw('...o.... ..oo.... ..ooo... ...o.... ..###... ..###... ..###.## ..###..# #######. .#####..'),
    looks: { skin: PALE, hair: 'none', shock: '#e4e0d8', whiskers: 'none', hat: 'flat', cloth: '#6d6455', broad: 0.72, face: 0.88, long: 0.92, nose: 1.4, scratches: 'right' },
    asks: 'Leave me room to grow. I’m only eighty-one.',
    thanks: 'Lovely long sleeves. I found a biscuit up this one.',
  },
  {
    id: 'twins', name: 'Don and Ron Clegg', picture: 'a cracker', wools: [8, 1, 2], behind: '#35606e',
    pattern: draw('#..........# ##.oo##oo.## ###oo##oo### .##oo##oo##. .##oo##oo##. ###oo##oo### ##.oo##oo.## #..........#'),
    looks: { skin: PINK, hair: 'quiff', shock: '#b4552b', whiskers: 'none', hat: 'none', broad: 1.42, face: 0.86, long: 0.95, nose: 1, pair: true, scratches: 'left' },
    asks: 'One each. We don’t share.',
    thanks: '“You only knitted one.” “With two necks.” “We’ll never get out of it.”',
  },
  {
    id: 'griffiths', name: 'Mr Emrys Griffiths', picture: 'a giraffe', wools: [9, 2, 11], behind: '#c9572c',
    pattern: draw('......#.#. ......###. ......#### ......##.. ......#o.. ......o#.. ......##.. ......#o.. ..######.. .##o##o#.. .#o##o##.. .#.#..#.#.'),
    looks: { skin: PALE, hair: 'mop', shock: '#3b2b24', whiskers: 'none', hat: 'none', broad: 0.86, face: 0.84, long: 1.12, nose: 1.2, neck: 20, scratches: 'right' },
    asks: 'A polo neck. And nothing about my height.',
    thanks: 'I see. Is it at least a short giraffe?',
  },
  {
    id: 'frost', name: 'Mr Frost', picture: 'a roaring fire', wools: [7, 6, 2], behind: '#6fa7b5',
    pattern: draw('....#..... ....##.... ..#.###... ..#####.#. .###o####. .##ooo###. .##oooo##. ..#oooo#.. ...#oo#... .########.'),
    looks: { skin: '#f6f8f8', hair: 'none', shock: '#ffffff', whiskers: 'none', hat: 'topper', cloth: '#2f2b33', broad: 1.18, face: 1.14, long: 0.98, nose: 1, kind: 'snowman', scratches: 'left' },
    asks: 'Something to take the chill off. Nobody’s ever offered before.',
    thanks: 'Cosy! Is anybody else’s jumper wet?',
  },
  {
    id: 'bassini', name: 'Signor Bassini', picture: 'a pair of notes', wools: [1, 0, 0], behind: '#2f5b4d',
    pattern: draw('...####### ...####### ...#.....# ...#.....# ...#.....# ...#.....# .###...### ####..#### ####..#### .##....##.', 'r1.0 c5.0 r6.1 c1.0 r2.1 c2.0 c9.0'),
    looks: { skin: TAN, hair: 'mop', shock: '#1f1a1d', whiskers: 'beard', hat: 'none', broad: 1.3, face: 1.12, long: 1, nose: 1.2, scratches: 'right' },
    asks: 'The low notes, they come from the wool. Oh. Something has bitten your pattern.',
    thanks: 'Listen. Lower. LOWER. You see? It’s the wool.',
  },
  {
    id: 'smith', name: 'Mr Nick Smith', picture: 'a reindeer', wools: [4, 11, 1], behind: '#96324a',
    pattern: draw('#..#....#..# ##.#....#.## .###....###. ..##....##.. ...######... ##.######.## .##########. ...#.##.#... ...######... ...##oo##... ...##oo##... ....####....', 'c4.1 r0.0 r9.1 r5.2 r3.0 c6.2 c11.1 c0.0 r10.1 r1.1 c5.0 r8.0'),
    looks: { skin: PINK, hair: 'sides', shock: '#ffffff', whiskers: 'full', hat: 'santa', broad: 1.34, face: 1.1, long: 1, nose: 1.3, specs: 'round', scratches: 'left' },
    asks: 'Smith, yes. Just Smith. Can’t stop long, it’s a big night at my work.',
    thanks: 'Ho ho h— ahem. Yes. Very nice. I’ve no idea who that is.',
  },
  {
    id: 'hythe', name: 'Mr Pemberton-Hythe', picture: 'a penguin', wools: [8, 7, 6], behind: '#b38a1f',
    pattern: draw('...####... ..######.. ..#.##.#.. ..##oo##.. ..#.oo.#.. .##....##. .##....##. ##......## ##......## .##....##. ..######.. .ooo..ooo.', 'r7.0 r2.0 c6.2 r3.2 c2.2 c4.0 c6.1 c8.1 r11.1 c5.0 c1.1 c7.2 r2.2'),
    looks: { skin: BROWN, hair: 'curls', shock: '#cfcac2', whiskers: 'pencil', hat: 'none', broad: 0.98, face: 0.94, long: 1.1, nose: 1.1, specs: 'monocle', scratches: 'right' },
    asks: 'I conduct. It’s to be white tie and tails, or nothing.',
    thanks: 'Technically, I have no complaint.',
  },
  {
    id: 'moth', name: 'Mr M. Oth', picture: 'a light bulb', wools: [5, 0, 2], behind: '#3c4f66',
    pattern: draw('...oooo... ..oooooo.. .oooooooo. .oo.oo.oo. .oo.oo.oo. .ooo..ooo. ..oooooo.. ...oooo... ...####... ....##.... ...####... ....##....', 'r10.0 c3.1 r4.2 c5.0 c4.1 r3.0 c5.1 c3.3 c6.0 c6.1 c6.2 r8.0 c3.0 r3.2 r9.0 r4.0 c3.2 c4.0 c6.3'),
    looks: { skin: '#b7a58c', hair: 'none', shock: '#4a3a30', whiskers: 'handlebar', hat: 'bowler', cloth: '#3a2f2c', broad: 0.95, face: 0.96, long: 0.96, nose: 0.6, kind: 'moth', scratches: 'left' },
    asks: 'I’m a perfectly ordinary gentleman. All right. It was me. I was cold, and then I was hungry.',
    thanks: 'It’s beautiful. I won’t eat it. I’ll eat a bit of it.',
  },
];
export const gent = (id: string): Gent | undefined => GENTS.find((one) => one.id === id);

const FIRST = ['Cyril', 'Norman', 'Desmond', 'Harjit', 'Clive', 'Winston', 'Eustace', 'Kofi', 'Gerald', 'Barrington', 'Aloysius', 'Hamish', 'Ravi', 'Stanley', 'Ivor', 'Chidi', 'Horace', 'Kenji'];
const LAST = ['Pudsey', 'Thwaite', 'Clegg', 'Fenwick', 'Ormondroyd', 'Bagshaw', 'Mensah', 'Gill', 'Entwistle', 'Tan', 'Micklethwaite', 'Oyelaran', 'Sidebottom', 'Pryce', 'Nakamura', 'Cruickshank'];
const ASKS = [
  'I heard there were jumpers.',
  'Same as my cousin’s, but better than my cousin’s.',
  'I’ve come a long way in this vest.',
  'My wife says I’m to have whatever you’ve got left.',
  'Is this the queue for the itching?',
  'Nothing fussy. Perhaps a small star.',
  'I don’t sing. I only want the jumper.',
  'Quick as you can. I’ve lost the feeling in both elbows.',
];
const THANKS = [
  'That’s got the feeling back in my elbows. I preferred it before.',
  'Tremendous. Where do I stand, and what note is it?',
  'My cousin will be livid.',
  'It’s like being hugged by a hedge.',
  'I’ll never take it off. I don’t think I can.',
  'Warm as toast, and about as smooth.',
  'I shall wear it every year until somebody stops me.',
  'Now that is a star. That’s two stars, if you squint.',
];
/** Which wools go together, for cousins. */
const TRIOS: readonly Trio[] = [[0, 1, 3], [10, 8, 2], [3, 0, 6], [5, 0, 4], [1, 8, 7], [4, 10, 1], [2, 7, 1], [11, 0, 2], [7, 4, 6], [8, 10, 1], [9, 7, 0], [6, 0, 5]];
const BEHIND = ['#5f9b93', '#d9763a', '#8a3f5e', '#d8a02f', '#b9472f', '#35606e', '#2f5b4d', '#96324a'];

export function looksOf(seed: number): Looks {
  const roll = dice(seed);
  const pick = <T>(from: readonly T[]): T => from[Math.floor(roll() * from.length)]!;
  const hat = pick<Hat>(['none', 'none', 'none', 'flat', 'bowler', 'beret', 'bobble', 'topper', 'turban']);
  return {
    skin: pick([PALE, PINK, TAN, BROWN, DEEP]), hair: pick<Hair>(['none', 'sides', 'parting', 'curls', 'mop', 'quiff']),
    shock: pick(['#d9d3c7', '#ffffff', '#5b3a24', '#2a2224', '#b4552b', '#8d8783']),
    whiskers: pick<Whiskers>(['none', 'walrus', 'handlebar', 'pencil', 'beard', 'full', 'chops']), hat, cloth: pick(['#6d6455', '#2f2b33', '#96324a', '#27406f', '#23614a']),
    ...(roll() < 0.45 ? { specs: pick(['round', 'square', 'monocle'] as const) } : {}),
    broad: 0.78 + roll() * 0.56, face: 0.86 + roll() * 0.26, long: 0.92 + roll() * 0.2, nose: 0.8 + roll() * 0.7, neck: roll() < 0.2 ? 14 : 0,
    scratches: pick(['left', 'right'] as const),
  };
}
/** Everybody has cousins, and there is no end to them. */
export function cousin(number: number): Gent {
  const roll = dice(number * 7919);
  const pick = <T>(from: readonly T[]): T => from[Math.floor(roll() * from.length)]!;
  const line = Math.floor(roll() * ASKS.length);
  return {
    id: `cousin-${number}`, name: `Cousin ${pick(FIRST)} ${pick(LAST)}`, picture: 'a star, as far as anybody can tell', pattern: starOf(number), wools: pick(TRIOS), behind: pick(BEHIND),
    looks: looksOf(number * 104729), asks: ASKS[(number + line) % ASKS.length]!, thanks: THANKS[(number * 3 + line) % THANKS.length]!,
  };
}
