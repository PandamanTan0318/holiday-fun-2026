import type { Put, Report } from './romp';
import { FLOOR } from './size';
import { kind, type ThingId } from './things';

type Above = (x: number, y: number) => Put[];
/** Something, this far along from the middle of whatever it’s on, with things on top of it. */
const at = (id: ThingId, dx = 0, ...above: Above[]): Above => (x, y) => [{ id, x: x + dx, y }, ...above.flatMap((put) => put(x + dx, y - kind(id).h))];
/** Up a wall or on a chain, with its bottom at this height. */
const up = (id: ThingId, x: number, bottom: number, ...above: Above[]): Above => () => at(id, 0, ...above)(x, bottom);
const dear = (put: Above): Above => (x, y) => put(x, y).map((one, i) => (i === 0 ? { ...one, dear: true } : one));
const room = (...above: Above[]): Put[] => above.flatMap((put) => put(0, FLOOR));
const row = (id: ThingId, xs: readonly number[]): Above => (x, y) => xs.flatMap((dx) => at(id, dx)(x, y));

/** Something extra to try. */
export interface Mischief {
  readonly id: string;
  readonly text: string;
  done(report: Report): boolean;
}
const count = ({ log }: Report, ...ids: ThingId[]): number => log.filter(({ id }) => ids.includes(id)).length;
const inOne = ({ log, pounces }: Report, ...ids: ThingId[]): number => {
  let most = 0;
  for (let i = 1; i <= pounces; i++) most = Math.max(most, log.filter(({ id, pounce }) => pounce === i && (ids.length === 0 || ids.includes(id))).length);
  return most;
};
const touched = ({ log }: Report): boolean => log.some((one) => one.dear);
const mischief = (id: string, text: string, done: (report: Report) => boolean): Mischief => ({ id, text, done });

export type WallPaper = 'stripes' | 'boards' | 'bars' | 'panels' | 'stones' | 'stars' | 'pipes' | 'swags' | 'embers';
export interface Hall {
  readonly id: string;
  readonly name: string;
  /** Whose cat she is this week. */
  readonly owner: string;
  /** What they asked. */
  readonly note: string;
  /** What they say when they open the door. */
  readonly shout: string;
  /** Why it happened, as far as the insurance need know. */
  readonly cause: readonly string[];
  /** The card in the newsagent’s window. */
  readonly advert: string;
  readonly wall: string;
  readonly wall2: string;
  readonly floor: string;
  readonly paper: WallPaper;
  readonly cat: readonly [number, number];
  readonly room: readonly Put[];
  readonly mischief: readonly Mischief[];
}

export const HALLS: readonly Hall[] = [
  {
    id: 'front',
    name: 'The Front Hall',
    owner: 'Mrs H. Boughs, 14 Ivy Close',
    note: 'Please don’t touch Grandma’s vase.',
    shout: 'I was gone for five minutes!',
    cause: ['A draught.', 'A second draught.', 'We have a cat, but she was asleep.', 'Carol singers. Big ones.'],
    advert: 'One cat. Black, so she goes with everything. We’ve nothing left for her to go with.',
    wall: '#f4a58a', wall2: '#ee9478', floor: '#a9572f', paper: 'stripes',
    cat: [6, FLOOR],
    room: room(
      at('tree', 10.7),
      at('present', 9.2, at('present', 0.05)),
      at('console', 3.1, dear(at('vase', -0.65)), at('telephone', 0), at('lamp', 0.72)),
      at('umbrellas', 1.45),
      at('hatstand', 0.65),
      at('clock', 7.9),
      up('shelf', 6, 4.2, row('plate', [-0.75, -0.25, 0.25, 0.75])),
      up('frame', 2.4, 4.4), up('frame', 3.7, 3.9),
      up('frame', 8.6, 3.6),
    ),
    mischief: [
      mischief('dear', 'Grandma’s vase', touched),
      mischief('plates', 'Four plates in one pounce', (report) => inOne(report, 'plate') >= 4),
      mischief('tall', 'Fell the clock, the tree and the hatstand', (report) => count(report, 'clock', 'tree', 'hatstand') === 3),
    ],
  },
  {
    id: 'village',
    name: 'The Village Hall',
    owner: 'Miss P. Thistle, Secretary',
    note: 'Mind the prize marrow. It has won.',
    shout: 'Not the marrow!',
    cause: ['The tablecloth was slippery.', 'A dispute over a sponge.', 'Somebody shouted “bingo”.', 'The marrow started it.'],
    advert: 'One cat. Very interested in baking. Would suit somebody who doesn’t bake.',
    wall: '#a9d6b6', wall2: '#9acba9', floor: '#c98a4b', paper: 'boards',
    cat: [6, FLOOR],
    room: room(
      at('trestle', 2.9, at('sponge', -1.35), at('sponge', -0.6), at('fruitcake', 0.15), at('sponge', 0.85, at('teacup', 0)), at('teacup', 1.45)),
      at('trestle', 9.2, at('urn', 1.3), dear(at('marrow', 0.25)), row('jam', [-1.5, -1.18, -0.86, -0.54]), (x, y) => row('jam', [-1.34, -1.02, -0.7])(x, y - 0.34), (x, y) => row('jam', [-1.18, -0.86])(x, y - 0.68)),
      up('shelf', 2, 4.3, row('teacup', [-0.8, -0.4, 0, 0.4, 0.8])),
      up('shelf', 6.2, 3.4, at('tombola', 0)),
      up('frame', 9.4, 4.2),
      at('chair', 7.3), at('chair', 5.1),
      up('star', 10.8, 3.4),
    ),
    mischief: [
      mischief('dear', 'The prize marrow', touched),
      mischief('jam', 'Six jars of jam in one pounce', (report) => inOne(report, 'jam') >= 6),
      mischief('fruit', 'Every sponge, but not the fruit cake', (report) => count(report, 'sponge') === 3 && count(report, 'fruitcake') === 0),
    ],
  },
  {
    id: 'school',
    name: 'The School Hall',
    owner: 'Class 3B, who voted for her',
    note: 'Nobody is to touch the headmaster’s trophies.',
    shout: 'Who is responsible for this? Hands up!',
    cause: ['A big boy did it and ran away.', 'Modern dance.', 'The camel was unsafe.', 'It was like that when Class 3B found it.'],
    advert: 'One cat. Has had some schooling. Please don’t give her a ball.',
    wall: '#f6d06a', wall2: '#efc353', floor: '#b7703a', paper: 'bars',
    cat: [1, FLOOR],
    room: room(
      at('trampoline', 3),
      at('horse', 5.2, at('ball', -0.35), at('ball', 0.3)),
      at('king', 6.7), at('king', 7.4), at('manger', 8.4), at('king', 9.3), at('camel', 10.6),
      up('star', 8.4, 4.1),
      up('shelf', 2.2, 3.3, at('trophy', -0.7), dear(at('trophy', -0.1)), at('trophy', 0.5)),
      up('shelf', 5.4, 4.3, row('paint', [-0.8, -0.45, -0.1, 0.25, 0.6]), (x, y) => row('paint', [-0.62, -0.27, 0.08])(x, y - 0.3)),
      up('shelf', 10.85, 4.2, at('globe', -0.4), at('trophy', 0.45)),
    ),
    mischief: [
      mischief('dear', 'All four trophies', (report) => count(report, 'trophy') === 4),
      mischief('kings', 'Three kings in one pounce', (report) => inOne(report, 'king') === 3),
      mischief('bounce', 'Bounce on the trampoline in three pounces', (report) => report.bounces >= 3),
    ],
  },
  {
    id: 'town',
    name: 'The Town Hall',
    owner: 'The Office of the Mayor',
    note: 'The portrait of the Mayor is not to be looked at in a funny way.',
    shout: 'There will be an inquiry. A long one.',
    cause: ['An excess of democracy.', 'The minutes will show it was the previous council.', 'Structural alderman failure.', 'We are not at liberty to say “cat”.'],
    advert: 'One cat. Elected unopposed. Resigned the same evening.',
    wall: '#93bfd8', wall2: '#82b1cd', floor: '#8a5136', paper: 'panels',
    cat: [0.6, FLOOR],
    room: room(
      at('files', 1.7, at('files', 0)), at('files', 2.65),
      at('desk', 4.7, at('model', 0)),
      at('plinth', 8, at('bust', 0)), at('plinth', 9.3, at('bust', 0)), at('plinth', 10.6, at('bust', 0)),
      dear(up('mayor', 9.6, 4.5)),
      up('chandelier', 6.9, 3),
      up('frame', 4.2, 4.6), up('frame', 5.2, 4.2),
    ),
    mischief: [
      mischief('dear', 'The Mayor', touched),
      mischief('aldermen', 'Three aldermen in one pounce', (report) => inOne(report, 'bust') === 3),
      mischief('bypass', 'Stop the bypass on your first pounce', ({ log }) => log.some(({ id, pounce }) => id === 'model' && pounce === 1)),
    ],
  },
  {
    id: 'great',
    name: 'The Great Hall',
    owner: 'Lord and Lady Holme-Insurance',
    note: 'One would rather she didn’t go near the Ming.',
    shout: 'I say. That was the good Ming.',
    cause: ['The ghost.', 'The other ghost.', 'Subsidence, all of it at once.', 'Sir Roderick’s armour has never been the same since Agincourt.'],
    advert: 'One cat. Pedigree unknown. Bill enclosed.',
    wall: '#e2705a', wall2: '#d6614c', floor: '#6d3a2a', paper: 'stones',
    cat: [0.7, FLOOR],
    room: room(
      at('armour', 2), at('armour', 3.2), at('armour', 4.4),
      at('oak', 7.8, at('candles', -1.4), at('decanter', -0.7), at('decanter', -0.3), at('candles', 0.4), at('ming', 1.4)),
      at('cabinet', 11, at('ming', -0.4), dear(at('ming', 0.35))),
      up('stag', 2, 3.6), up('stag', 9, 3.6),
      up('chandelier', 6.6, 2.4),
      up('shelf', 4.4, 4.5, at('ming', -0.6), at('decanter', 0.1), at('ming', 0.7)),
    ),
    mischief: [
      mischief('dear', 'The good Ming, on top of the cabinet', touched),
      mischief('armour', 'Three suits of armour in one pounce', (report) => inOne(report, 'armour') === 3),
      mischief('stags', 'Both stags', (report) => count(report, 'stag') === 2),
    ],
  },
  {
    id: 'mirrors',
    name: 'The Hall of Mirrors',
    owner: 'Barry, of Barry’s Winter Fair',
    note: 'Madame Zelda says keep her off the crystal ball. She’s got a feeling.',
    shout: 'That’s it, I’m going into dodgems.',
    cause: ['Madame Zelda saw it coming and said nothing.', 'All those cats. There must have been forty.', 'Seven years’ bad luck, on seven years’ bad luck.', 'The mirrors were already bent.'],
    advert: 'One cat, or possibly forty. Hard to tell in there.',
    wall: '#cdaadd', wall2: '#c09bd3', floor: '#5d4a86', paper: 'stars',
    cat: [0.7, FLOOR],
    room: room(
      at('mirror', 1.9), at('mirror', 2.9), at('mirror', 3.9), at('mirror', 4.9),
      at('trampoline', 7),
      at('popcorn', 9), at('plinth', 10.4, dear(at('crystal', 0))), at('mirror', 11.4),
      up('handmirror', 6.2, 3.1), up('handmirror', 7.8, 3.1),
      up('shelf', 10.4, 4.4, row('duck', [-0.8, -0.3, 0.2, 0.7])),
      up('balloon', 3, 1.2), up('balloon', 3.8, 1.2), up('balloon', 4.7, 1.2), up('balloon', 9.2, 1.2), up('balloon', 10, 1.2),
    ),
    mischief: [
      mischief('dear', 'The crystal ball', touched),
      mischief('luck', 'Forty-nine years’ bad luck', (report) => count(report, 'mirror', 'handmirror') === 7),
      mischief('balloons', 'Pop three balloons', (report) => count(report, 'balloon') >= 3),
    ],
  },
  {
    id: 'concert',
    name: 'The Concert Hall',
    owner: 'Maestro Fortissimo',
    note: 'She may listen. She may not touch the grand piano, which is on its way up.',
    shout: 'Again! But this time, from the beginning!',
    cause: ['It was in the score.', 'The percussion section got carried away.', 'An encore.', 'It’s modern. You wouldn’t understand.'],
    advert: 'One cat. Perfect pitch. Unfortunately also a perfect throw.',
    wall: '#f2ab55', wall2: '#e99d43', floor: '#7c3b27', paper: 'swags',
    cat: [0.6, FLOOR],
    room: room(
      at('timpani', 1.9),
      ...[3, 3.4, 3.8, 4.2, 4.6].map((x) => at('pipe', x)),
      at('timpani', 6.2),
      dear(up('grand', 7.7, 3.1)),
      up('gong', 2, 3.4),
      at('stand', 7.2), at('cello', 8.1), at('cello', 9), at('stand', 9.8), at('harp', 10.8),
      up('shelf', 10.85, 4.3, at('candles', -0.4), at('candles', 0.4)),
    ),
    mischief: [
      mischief('dear', 'The grand piano', touched),
      mischief('pipes', 'Five organ pipes in one pounce', (report) => inOne(report, 'pipe') === 5),
      mischief('drums', 'Bounce off a kettledrum in three pounces', (report) => report.bounces >= 3),
    ],
  },
  {
    id: 'banquet',
    name: 'The Banqueting Hall',
    owner: 'The Worshipful Company of Caterers',
    note: 'The swan took nine hours. Do not breathe on it.',
    shout: 'The swan! Nine hours! NINE!',
    cause: ['A guest reached for the salt.', 'The jelly was restless.', 'It has been explained to the swan’s family.', 'After-dinner speaking.'],
    advert: 'One cat. Has eaten.',
    wall: '#63b9ad', wall2: '#53aca0', floor: '#8b4a3a', paper: 'pipes',
    cat: [5.75, FLOOR],
    room: room(
      at('banquet', 3, dear(at('swan', 0.1)), at('jelly', -0.95), at('profiteroles', -1.75), at('candles', 1.05), at('jelly', 1.8)),
      at('trolley', 6.9, row('glass', [-0.48, -0.24, 0, 0.24, 0.48]), (x, y) => row('glass', [-0.36, -0.12, 0.12, 0.36])(x, y - 0.36), (x, y) => row('glass', [-0.24, 0, 0.24])(x, y - 0.72), (x, y) => row('glass', [-0.12, 0.12])(x, y - 1.08), (x, y) => at('glass')(x, y - 1.44)),
      at('cake', 8.6), at('cabinet', 11),
      up('chandelier', 9, 2.2), up('chandelier', 3, 2.2),
      up('shelf', 6, 3.9, at('pudding', -0.7), at('pudding', 0), at('pudding', 0.7)),
    ),
    mischief: [
      mischief('dear', 'The swan', touched),
      mischief('glasses', 'Twelve glasses in one pounce', (report) => inOne(report, 'glass') >= 12),
      mischief('lights', 'Both chandeliers', (report) => count(report, 'chandelier') === 2),
    ],
  },
  {
    id: 'last',
    name: 'Valhalla',
    owner: 'Everybody here',
    note: 'Touch whatever you like.',
    shout: 'AGAIN! AGAIN! AGAIN!',
    cause: ['Tuesday.', 'We were all helping.', 'It’s what the hall is for.', 'She was magnificent.'],
    advert: '',
    wall: '#f47b3f', wall2: '#ea6a30', floor: '#5a2b22', paper: 'embers',
    cat: [6, FLOOR],
    room: room(
      at('throne', 0.95, at('raven', 0.45)),
      at('barrel', 9.6), at('barrel', 10.55, at('barrel', 0)), at('barrel', 11.5, at('barrel', 0, at('barrel', 0))),
      at('bench', 4.6, at('goblet', -1.9), at('goblet', -1.4), at('boar', -0.3), at('goblet', 0.75), at('goblet', 1.15), at('candles', 1.75)),
      up('shield', 2.4, 4.1), up('shield', 3.6, 4.1), up('shield', 7.4, 4.1), up('shield', 8.6, 4.1),
      up('horn', 5.5, 3.2),
      up('shelf', 10.6, 3.7, at('raven', -0.6), at('goblet', 0), at('raven', 0.6)),
      at('armour', 7.9),
    ),
    mischief: [
      mischief('horn', 'Bring down the Horn of Doom', (report) => count(report, 'horn') === 1),
      mischief('mead', 'Six barrels of mead', (report) => count(report, 'barrel') === 6),
      mischief('ravens', 'All three ravens', (report) => count(report, 'raven') === 3),
    ],
  },
];

/** How much of a room it takes for one paw, two and three. */
export const PAWS = [0.4, 0.65, 0.9] as const;
export const pawsFor = (ruin: number, worth: number): number => PAWS.filter((share) => ruin >= worth * share - 1e-6).length;
