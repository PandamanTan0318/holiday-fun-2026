import type { Crease, Move, Slant } from './fold';
import type { Goal, Print } from './goals';

export type Ground = 'plain' | 'stripes' | 'gingham' | 'dots';
/** The inks a cloth was printed with. */
export interface Dye {
  readonly front: string;
  readonly back: string;
  /** The border, and whatever the ground’s printed in. */
  readonly trim: string;
  readonly ground: Ground;
}
export interface Job {
  readonly id: string;
  readonly who: string;
  readonly what: string;
  readonly asks: string;
  readonly goals: readonly Goal[];
  readonly print: Print;
  readonly dye: Dye;
  /** The fewest folds it can be done in, and one way of doing it. */
  readonly best: number;
  readonly way: readonly Move[];
  /** What they say when they come for it. */
  readonly thanks: string;
  /** What to know about folding, the first time it’s needed. */
  readonly tip?: string;
}
/** A note that’s been put under the door. */
export interface Note {
  /** The job it turns up after. */
  readonly after: string;
  readonly text: string;
}

const turn: Move = { kind: 'turn' };
const crease = (slant: Slant, at: number, side: Crease['side']): Crease => ({ slant, at, side });
const all = (slant: Slant, at: number, side: Crease['side']): Move => ({ kind: 'fold', crease: crease(slant, at, side) });
const flap = (slant: Slant, at: number, side: Crease['side'], x: number, y: number): Move => ({ kind: 'fold', crease: crease(slant, at, side), by: { x, y } });

const LINEN = '#f6efdf';
const RED = '#d43d2a';
const MUSTARD = '#eda81f';
const TEAL = '#1f7f86';
const OLIVE = '#8a9430';
const PINK = '#f2a3ad';
const NAVY = '#26345a';
const SKY = '#a9d3d6';

export const JOBS: readonly Job[] = [
  {
    id: 'pym', who: 'Mr Pym', what: 'One handkerchief, robins',
    asks: 'I had this in my top pocket at the works dinner, and so did the gravy. Could you fold it so nobody can see?',
    goals: [{ show: 'r', count: 3, says: 'Three robins' }, { hide: 'g', says: 'No gravy' }],
    print: { front: ['r.r', '.r.', 'r.g'] }, dye: { front: LINEN, back: PINK, trim: RED, ground: 'plain' },
    best: 1, way: [all('/', 4, 1)],
    thanks: 'Marvellous. You’d never know. Do you do ties?',
    tip: 'Take hold of the cloth and drag it to where you’d like it to go.',
  },
  {
    id: 'ships', who: 'Captain Hollis (retired)', what: 'One tea towel, ships',
    asks: 'I’ve told the whole pub I saw three ships come sailing in. Three. My wife’s had this tea towel printed to contradict me.',
    goals: [{ show: 's', count: 3, says: 'Exactly three ships' }],
    print: { front: ['s.s.s', '.s.s.', 's.s.s'] }, dye: { front: SKY, back: LINEN, trim: NAVY, ground: 'stripes' },
    best: 1, way: [all('-', 1, -1)],
    thanks: 'Three! There you are, Margaret. Count them.',
    tip: 'Half a ship is still a ship, and somebody will count it.',
  },
  {
    id: 'ear', who: 'Dr Auric, Ear, Nose and Throat', what: 'One banner, for the waiting room',
    asks: 'Very festive, but it isn’t what I need people to know. It’s been five since Tuesday. Please make it say PEA ON EAR.',
    goals: [{ reads: 'PEA ON EAR', says: 'It says PEA ON EAR' }],
    print: { front: ['PEACE', '.ON..', 'EARTH'] }, dye: { front: LINEN, back: TEAL, trim: TEAL, ground: 'plain' },
    best: 1, way: [turn, all('|', 2, -1), turn],
    thanks: 'Perfect. I’ll hang it next to MISTLE TOE.',
    tip: 'To tuck a bit underneath, turn the cloth over, fold it, and turn it back.',
  },
  {
    id: 'sky', who: 'Miss Farthing, astronomer', what: 'One tablecloth, the heavens',
    asks: 'It’s for dinner in the observatory. The moon, please, and four stars. The sun has no business being up at that hour.',
    goals: [{ show: 'm', count: 1, says: 'The moon' }, { show: '*', count: 4, says: 'Four stars' }, { hide: 'u', says: 'No sun' }],
    print: { front: ['*.u.*', '.*.*.', '*.m.*'] }, dye: { front: NAVY, back: MUSTARD, trim: MUSTARD, ground: 'plain' },
    best: 1, way: [turn, all('-', 1, -1), turn],
    thanks: 'Lovely. That’s the first clear sky since August.',
  },
  {
    id: 'reunion', who: 'The Prewetts', what: 'One table runner, family portrait',
    asks: 'Aunt Olive and Uncle Ivor haven’t spoken since 1951, but he’s sent her a card. Could you put them next to each other? We’ll see what happens.',
    goals: [{ beside: ['o', 'i'], says: 'Olive next to Ivor' }],
    print: { front: ['o....i', '......'] }, dye: { front: LINEN, back: OLIVE, trim: OLIVE, ground: 'stripes' },
    best: 2, way: [all('|', 3, 1), flap('|', 1, -1, 0.5, 0.17)],
    thanks: 'She’s passed him the sprouts. We’re all being very quiet.',
    tip: 'Things can be folded back again. “Just the flap” picks up only what’s under your finger, and leaves the rest.',
  },
  {
    id: 'ant', who: 'P. Gribble, Pest Control', what: 'One Christmas bunting',
    asks: 'The wife says the van should look seasonal. I say it should look like I do ants. Meet me in the middle.',
    goals: [{ reads: 'ANT', says: 'It says ANT' }],
    print: { front: ['SANTA'] }, dye: { front: RED, back: LINEN, trim: LINEN, ground: 'plain' },
    best: 2, way: [turn, all('|', 4, 1), all('|', 1, -1), turn],
    thanks: 'Oh, that’s good. That’s very good. He’s even still in there.',
  },
  {
    id: 'house', who: 'Mrs Crumb, baker', what: 'One cloth, windows',
    asks: 'It goes over the gingerbread house until it’s time, so I’d like it house-shaped. Two windows. That’s gravy, before you ask. I don’t know either.',
    goals: [{ outline: 'house', says: 'The shape of a house, with a pointed roof' }, { show: 'w', count: 2, says: 'Two windows' }, { hide: 'g', says: 'No gravy' }],
    print: { front: ['g...', '....', '.w..', 'g.w.'] }, dye: { front: MUSTARD, back: RED, trim: RED, ground: 'gingham' },
    best: 2, way: [all('/', 2, 1), all('\\', -2, 1)],
    thanks: 'Look at that! I’d move in, if it weren’t for the damp.',
    tip: 'Drag from a corner to fold slantwise.',
  },
  {
    id: 'deer', who: 'Lord Tarrant’s estate', what: 'One long banner, off a calendar',
    asks: 'His Lordship wants a sign for the gate, so that people slow down. We had this left over. Could it say DEER?',
    goals: [{ reads: 'DEER', says: 'It says DEER' }],
    print: { front: ['DECEMBER'] }, dye: { front: OLIVE, back: LINEN, trim: LINEN, ground: 'plain' },
    best: 2, way: [all('|', 4, 1), flap('|', 2, -1, 1.5, 0.17)],
    thanks: 'It’s up. The deer have been to look at it.',
    tip: 'A pleat will lose the middle of a word. Fold one end right over, and then fold just the flap back.',
  },
  {
    id: 'pudding', who: 'The Plumley twins', what: 'One napkin, to share',
    asks: 'Edith likes pudding and can’t abide brandy butter. I’m the other way about. One each, please, on a side each.',
    goals: [
      { show: 'p', count: 1, says: 'On the top: one pudding' }, { hide: 'b', says: 'On the top: no brandy butter' },
      { show: 'b', count: 1, under: true, says: 'Underneath: one brandy butter' }, { hide: 'p', under: true, says: 'Underneath: no pudding' },
    ],
    print: { front: ['p.p.', '.b.b', 'p.p.', '.b.b'] }, dye: { front: PINK, back: LINEN, trim: TEAL, ground: 'dots' },
    best: 2, way: [turn, all('/', 3, 1), all('\\', 0, 1)],
    thanks: 'We’ve swapped seats twice and it still works. Edith’s furious.',
    tip: 'Both sides count for this one. Turn it over to see how the other side’s getting on.',
  },
  {
    id: 'mouse', who: 'Mrs Tibbs', what: 'One dishcloth, kitchen scene',
    asks: 'It’s for a very small friend who’s had a dreadful year. A mouse, right next to some cheese, and no cats whatsoever.',
    goals: [{ beside: ['e', 'k'], says: 'The mouse next to the cheese' }, { hide: 'c', says: 'No cats' }],
    print: { front: ['k..c', '.cc.', '...e'] }, dye: { front: LINEN, back: MUSTARD, trim: RED, ground: 'gingham' },
    best: 2, way: [turn, all('|', 2, 1), all('-', 2, 1)],
    thanks: 'My friend’s delighted. My friend would like the actual cheese as well, if you have it.',
  },
  {
    id: 'scarf', who: 'Nurse Ogilvy', what: 'One headscarf, holly',
    asks: 'I’m a triangle person. Two sprigs of holly, so I look festive, and not three, which is asking for trouble on a ward.',
    goals: [{ outline: 'triangle', says: 'A triangle' }, { show: 'h', count: 2, says: 'Two sprigs of holly' }],
    print: { front: ['h..h', '.hh.', '.hh.', 'h..h'] }, dye: { front: PINK, back: OLIVE, trim: OLIVE, ground: 'dots' },
    best: 2, way: [all('/', 4, 1), flap('/', 2, -1, 1.5, 0.17)],
    thanks: 'Smashing. I’m on till six. Are you on till six? Somebody upstairs from you rang, but we got cut off.',
  },
  {
    id: 'shed', who: 'Ron, of Ron’s Sheds', what: 'One nativity costume, unwanted',
    asks: 'My lad’s been moved to Second Donkey. Seems a shame to waste the sash. What I sell is sheds.',
    goals: [{ reads: 'SHED', says: 'It says SHED' }],
    print: { front: ['SHEPHERD'] }, dye: { front: TEAL, back: LINEN, trim: LINEN, ground: 'plain' },
    best: 2, way: [all('|', 5, 1), flap('|', 3, -1, 2.5, 0.17)],
    thanks: 'Sold two already. One to a shepherd.',
  },
  {
    id: 'quarrel', who: 'The Prewetts, again', what: 'The table, or what’s left of it',
    asks: 'It was going so well, and then somebody mentioned 1951. A side each, back to back, please. And there was holly thrown, so none of that.',
    goals: [
      { show: 'o', count: 1, says: 'On the top: Olive' }, { hide: 'ih', says: 'On the top: no Ivor, no holly' },
      { show: 'i', count: 1, under: true, says: 'Underneath: Ivor' }, { hide: 'oh', under: true, says: 'Underneath: no Olive, no holly' },
    ],
    print: { front: ['hoi.', '...h'] }, dye: { front: LINEN, back: OLIVE, trim: OLIVE, ground: 'stripes' },
    best: 3, way: [turn, all('|', 1, 1), turn, all('|', 0, 1), all('|', -1, 1)],
    thanks: 'Peace at last. Each of them thinks they’ve got the good side.',
  },
  {
    id: 'geese', who: 'Mr Ambrose, poulterer', what: 'One apron, geese',
    asks: 'They were meant to be a-laying. I count four geese and four eggs, so three of them have been a-sitting about. One goose, all the eggs.',
    goals: [{ show: 'n', count: 1, says: 'One goose' }, { show: 'j', count: 4, says: 'All four eggs' }],
    print: { front: ['njn', 'j.j', 'njn'] }, dye: { front: SKY, back: LINEN, trim: RED, ground: 'plain' },
    best: 3, way: [all('/', 1, -1), all('\\', -2, -1), all('/', 5, 1)],
    thanks: 'Now that’s a productive goose. The others have been spoken to.',
  },
  {
    id: 'hush', who: 'Mr Lowing, upstairs', what: 'One long scarf, reads SLEIGH',
    asks: 'I’m sorry to come down in my slippers. It’s about your mangle. My wife would like it to say SH. Then she’d like you to put it on your door.',
    goals: [{ reads: 'SH', says: 'It says SH' }],
    print: { front: ['SLEIGH'] }, dye: { front: NAVY, back: PINK, trim: PINK, ground: 'plain' },
    best: 2, way: [all('|', 3, 1), flap('|', 1, -1, 0.5, 0.17)],
    thanks: 'Thank you. It’s only that she can’t get comfortable. It’s nobody’s fault. Well, it’s a bit mine.',
  },
  {
    id: 'mother', who: 'The Prewetts, sorry', what: 'You know the one',
    asks: 'They’ve made up. It turns out neither of them remembers 1951. It was Mother all along. Put them together, and if you could see your way to losing Mother.',
    goals: [{ beside: ['o', 'i'], says: 'Olive next to Ivor' }, { hide: 'a', says: 'No Mother' }],
    print: { front: ['o.a.i', 'a...a'] }, dye: { front: LINEN, back: OLIVE, trim: OLIVE, ground: 'stripes' },
    best: 3, way: [turn, all('-', 1, 1), all('/', 2, -1), all('|', 3, 1)],
    thanks: 'They’ve gone home on the same bus. Mother’s asking who folded this.',
  },
  {
    id: 'soot', who: 'A gentleman in a hurry', what: 'One large red handkerchief',
    asks: 'Ho ho hello. Chimneys, you know how it is. Small and square, for the pocket, and no soot on either side. I’ve white cuffs.',
    goals: [{ size: [2, 2], says: 'Two squares by two' }, { hide: 'f', says: 'On the top: no soot' }, { hide: 'f', under: true, says: 'Underneath: no soot' }],
    print: { front: ['....', '.f..', '....', '..f.'], back: ['..f.', '....', 'f...', '....'] }, dye: { front: RED, back: RED, trim: LINEN, ground: 'dots' },
    best: 3, way: [all('|', 1, 1), all('-', 2, 1), all('|', -1, 1)],
    thanks: 'Splendid! I’d stay, but I’m rather in demand tonight. I’ve something for upstairs, though it isn’t me who’s bringing it.',
  },
  {
    id: 'kittens', who: 'Mrs Tibbs', what: 'The dishcloth. There’s been a development',
    asks: 'One of the cats wasn’t fat. My friend’s being very brave about it. The same as before, please, only more so.',
    goals: [{ beside: ['e', 'k'], says: 'The mouse next to the cheese' }, { hide: 'c', says: 'No cats' }],
    print: { front: ['kcc', 'ccc', 'cce'] }, dye: { front: LINEN, back: MUSTARD, trim: RED, ground: 'gingham' },
    best: 3, way: [turn, all('|', 1, 1), all('/', 2, -1), all('-', 2, 1)],
    thanks: 'My friend says you’re an artist, and is there any more cheese?',
  },
  {
    id: 'rudolph', who: 'A reindeer (unsigned)', what: 'One saddlecloth, team photograph',
    asks: 'They wouldn’t let me join in any games. I’m going down in history. They needn’t.',
    goals: [{ show: 'q', count: 1, says: 'The one with the nose' }, { hide: 'd', says: 'None of the others' }],
    print: { front: ['ddd', 'dqd', 'ddd'] }, dye: { front: TEAL, back: LINEN, trim: RED, ground: 'plain' },
    best: 4, way: [turn, all('|', 2, 1), all('-', 2, 1), all('-', 1, -1), all('|', 1, 1)],
    thanks: 'It’s all I ever wanted. Is it petty? It’s a bit petty. Keep the change.',
  },
  {
    id: 'cot', who: 'Everybody', what: 'One patchwork, still warm',
    asks: 'They can’t get to the hospital, and there’s no cot till January. So everyone who’s been in tonight has cut you a square. It wants to be the shape of a cot, with the star on it. Not the gravy, Mr Pym.',
    goals: [{ outline: 'cot', says: 'The shape of a cot: wide at the top, sloping in at both ends' }, { show: '*', count: 1, says: 'The star' }, { hide: 'g', says: 'No gravy' }],
    print: { front: ['r*h', 'dqp', 'tgj', 'lxs'] }, dye: { front: LINEN, back: MUSTARD, trim: RED, ground: 'plain' },
    best: 3, way: [all('/', 4, -1), all('\\', 0, -1), all('|', 3, 1)],
    thanks: 'It fits. It fits perfectly. Now, if somebody could stop the crying.',
  },
];

export const NOTES: readonly Note[] = [
  { after: 'sky', text: 'Dear Mangle,\n\nIt’s nine o’clock and your machine is singing. Some of us are lying down.\n\nMrs Lowing (upstairs)' },
  { after: 'house', text: 'Dear Mangle,\n\nIt’s ten o’clock. I banged on the floor with a broom. Mr Lowing says you came in on the beat.\n\nMrs L.' },
  { after: 'scarf', text: 'Dear Mangle,\n\nEleven. You always stop at the end of a line. It’s like waiting for a boot to drop. If you must sing it, FINISH IT.\n\nMrs L.' },
  { after: 'geese', text: 'Dear Mangle,\n\nMidnight. I can’t see my feet and I can’t sleep on my front. I’m sending Mr Lowing down. He’s to be FIRM.\n\nMrs L.' },
  { after: 'soot', text: 'Dear Mangle,\n\nThank you for the sign. It’s been quiet for ten minutes, and it turns out that’s worse.\n\nI think you’d better fetch somebody.\n\nMrs L.' },
  { after: 'rudolph', text: 'DEAR MANGLE\n\nIT’S COMING. IT’S EARLY. SO’S THE SNOW. HAVE YOU ANY HOT WATER\n\nof course you have, you’re a laundry\n\nMr L.' },
];
