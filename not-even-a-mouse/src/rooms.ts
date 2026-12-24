import type { Plan } from './rules';
import type { Look } from './scenery';

export interface Place {
  readonly id: string;
  readonly name: string;
  readonly line: string;
  /** What there is to know, said on the way in. */
  readonly tip: string;
  readonly plan: Plan;
  readonly look: Look;
  /** The fewest steps it can be done in. `tests/not-even-a-mouse` proves it. */
  readonly best: number;
  /** What each family says about its present, in the order of their doors. */
  readonly thanks: readonly string[];
}

/** From the attic down. */
export const ROOMS: readonly Place[] = [
  {
    id: 'attic',
    name: 'The attic',
    line: 'Two families live up here. One of them is behind a small boy who came to look for reindeer.',
    tip: 'Bring a present to every lit mouse hole, then go home to the red one. Stay out of the light.',
    best: 20,
    plan: { map: ['..2.DD', '@....1', '....^.', '..E...', '.CC...', 'A..*.B'] },
    look: { wall: '#4b6fae', print: '#5a80c2', pattern: 'stripes', floor: '#b97a58', rug: '#c8435a', pieces: { A: 'crate', B: 'books', C: 'trunk', D: 'wardrobe', E: 'panda' } },
    thanks: ['“A button! We can all sit round it.”', '“It’s a thimble. Mother, it’s a bath!”'],
  },
  {
    id: 'box-room',
    name: 'The box room',
    line: 'The cat is called Duchess. She is asleep in the only way through.',
    tip: 'The loose boards creak. Duchess gets up to see what it was, looks straight ahead, and goes back to sleep wherever that takes her.',
    best: 14,
    plan: { map: ['~.2.B.', '@~.c.1', 'CCDA..', 'CC....', '.....*'] },
    look: { wall: '#2f8f83', print: '#3ba092', pattern: 'diamonds', floor: '#a9694f', pieces: { A: 'basket', B: 'clock', C: 'crate', D: 'books' } },
    thanks: ['“Half a peanut shell. We’ll take her out on the puddle.”', '“A stamp! We’ll hang it over the mantelpiece.”'],
  },
  {
    id: 'eaves',
    name: 'Under the eaves',
    line: 'This is where the baubles live for the other eleven months.',
    tip: 'Push a bauble and it rolls until something stops it. What everybody hears is the clink at the far end.',
    best: 14,
    plan: { map: ['..2o.@', '..c.C.', '.AA...', '*BBD.1', '.BBD..'] },
    look: { wall: '#8a4f8f', print: '#9b5fa0', pattern: 'spots', floor: '#bb8155', rug: '#2b7f86', pieces: { A: 'trunk', B: 'crate', C: 'books', D: 'basket' } },
    thanks: ['“One sock. That’s all of us sorted till March.”', '“A candle stub! We can read to the end now.”'],
  },
  {
    id: 'nursery',
    name: 'The nursery',
    line: 'Bedtime was hours ago. Nobody has told the torches.',
    tip: 'Nobody can see you in a slipper, not even with a torch on it. And children turn to look at a noise, and go on looking.',
    best: 22,
    plan: { map: ['.2..v1', '..B~u.', '>~B...', '@.....', '..A.D*', '.CCuD.'] },
    look: { wall: '#e58f7b', print: '#ee9f8a', pattern: 'stars', floor: '#c08a63', rug: '#3f6fae', pieces: { A: 'panda', B: 'horse', C: 'bed', D: 'blocks' } },
    thanks: ['“A marble. Stand back, everyone, it’s loose.”', '“It’s a hat! It’s an acorn. It’s an acorn hat!”'],
  },
  {
    id: 'playroom',
    name: 'The playroom',
    line: 'Two more of them, and a great many things that roll.',
    tip: 'They turn whichever way is further, along or across. You can use that.',
    best: 24,
    plan: { map: ['..2.o..', 'AA..o..', '@..DD..', '.E..<.1', '.ECCC.v', '*BB....'] },
    look: { wall: '#3d9a6b', print: '#4aa979', pattern: 'spots', floor: '#c58b57', rug: '#d4573f', pieces: { A: 'toybox', B: 'blocks', C: 'sofa', D: 'horse', E: 'blocks' } },
    thanks: ['“A cotton reel. That’s the good table and the spare.”', '“Whiskers wax, for a gentleman. He’ll be unbearable.”'],
  },
  {
    id: 'nanny',
    name: 'Nanny’s room',
    line: 'Nanny sleeps through anything. The children know this too.',
    tip: 'A board can be a mistake, or it can be a way to make somebody look over there.',
    best: 26,
    plan: { map: ['..uD..1', '~Bu....', '~B.<EE.', '@..F..2', '.*<....', '...CAA.'] },
    look: { wall: '#c9688a', print: '#d67a9a', pattern: 'stripes', floor: '#a8705a', rug: '#51408c', pieces: { A: 'table', B: 'bed', C: 'stool', D: 'clock', E: 'sofa', F: 'armchair' } },
    thanks: ['“A safety pin! Now let that draught try it.”', '“Four raisins. One each, and one for looking at.”'],
  },
  {
    id: 'bathroom',
    name: 'The bathroom',
    line: 'These are Colin and Colin. They came with the carpets, and they do nights.',
    tip: 'A hoover goes straight on until something is in the way, and then it turns round. It can’t see or hear you. It would just feel awful afterwards.',
    best: 29,
    plan: { map: ['u.1.EBB', '@AA..BB', 'eDDC...', '....*..', '2s.....', '..uFFF.'] },
    look: { wall: '#58a9bd', print: '#8cc9d6', pattern: 'tiles', floor: '#8fb9c4', pieces: { A: 'basket', B: 'bath', C: 'stool', D: 'bath', E: 'basin', F: 'trunk' } },
    thanks: ['“A bottle top. He’s been singing for a swimming pool.”', '“Soap! It’s nearly the size of Grandpa.”'],
  },
  {
    id: 'big-bedroom',
    name: 'The big bedroom',
    line: 'Somebody has had a bad dream, and Duchess has had some fish.',
    tip: 'Everybody hears the same noise. They don’t all do the same about it.',
    best: 28,
    plan: { map: ['.3.u.1.', '.Dv....', '~u.....', '2EE...@', '.EE.BC.', '..*~.C.', 'c.AA.GG'] },
    look: { wall: '#6b4fa3', print: '#7a5db3', pattern: 'diamonds', floor: '#b4785b', rug: '#2f7f78', pieces: { A: 'trunk', B: 'stool', C: 'table', D: 'armchair', E: 'bed', G: 'basket' } },
    thanks: ['“A hairpin! I’ve got just the lock for it.”', '“It’s a pillow. I mean, it’s a marshmallow. Good night.”', '“Is that a whole walnut? For us? With the lid on?”'],
  },
  {
    id: 'spare-room',
    name: 'The spare room',
    line: 'Nobody has slept in here since Uncle Desmond. The cat and a Colin have an understanding.',
    tip: 'A bauble in the way will turn a hoover round, and stop a cat.',
    best: 34,
    plan: { map: ['@....o.', '.*.ED.1', '.AA..e.', '......c', '..F..BB', '..CC.o2', '.......'] },
    look: { wall: '#d99a3d', print: '#e3aa52', pattern: 'stripes', floor: '#9f6350', rug: '#3b5fa0', pieces: { A: 'desk', B: 'sofa', C: 'bed', D: 'panda', E: 'armchair', F: 'stool' } },
    thanks: ['“A postcard of Whitby. We’ll never have to go.”', '“Elastic! Children, the big spoon, and stand well back.”'],
  },
  {
    id: 'library',
    name: 'The library',
    line: 'Three children, reading under the covers without the covers.',
    tip: 'One noise turns three torches. Think about where all of them will end up.',
    best: 40,
    plan: { map: ['...1.Ev2', '3~AA.<..', 'H.~~.C~.', '.uDD....', '@..B.u..', 'FF.B*^..', '~.~GGG..'] },
    look: { wall: '#a33f4c', print: '#b44d59', pattern: 'diamonds', floor: '#a3694a', rug: '#2c6a5d', pieces: { A: 'books', B: 'books', C: 'plant', D: 'desk', E: 'clock', F: 'sofa', G: 'table', H: 'armchair' } },
    thanks: ['“A very short story, about a mouse. He lives!”', '“Spectacles. So that’s what you look like.”', '“A bookmark! It’ll do the stairs lovely.”'],
  },
  {
    id: 'music-room',
    name: 'The music room',
    line: 'Duchess has a sister. They only ever agree about mice.',
    tip: 'Two cats can’t lie in one place. See who gets there first.',
    best: 36,
    plan: { map: ['.1o.*.@', 'EF.~.~B', '2F..A..', 'c...A..', '....cC.', '....DD3', '...o...'] },
    look: { wall: '#2f7fa0', print: '#3c8eb0', pattern: 'stars', floor: '#b87d4f', rug: '#a83a5c', pieces: { A: 'trunk', B: 'plant', C: 'stool', D: 'grand', E: 'drum', F: 'books' } },
    thanks: ['“A bell! We’ll take it in turns. Quietly.”', '“One piano key. She’s going to learn the tune that’s on it.”', '“A rubber band. That’s the string section done.”'],
  },
  {
    id: 'study',
    name: 'The study',
    line: 'Oh. It’s him. He must never know there are two of you.',
    tip: 'He walks where the footprints are, one step for each of yours, and sees straight ahead. A parcel goes down on each dotted square as he leaves it, and then it is in the way.',
    best: 34,
    plan: {
      map: ['..@.....', '2BEE..u.', '........', '.FDDD.u.', '......u.', '1..*AAA.', 'GGGCC...'],
      walk: [[5, 0], [5, 4], [0, 4], [0, 2], [4, 2], [4, 0]],
      leaves: [[5, 3], [0, 2]],
    },
    look: { wall: '#4d8a4a', print: '#5b9a57', pattern: 'stripes', floor: '#9c5f49', rug: '#8c3550', pieces: { A: 'sofa', B: 'plant', C: 'trunk', D: 'table', E: 'desk', F: 'armchair', G: 'books' } },
    thanks: ['“A pen nib! She’s been fencing with a pine needle.”', '“A paper clip. We’ll straighten it on Boxing Day.”'],
  },
  {
    id: 'kitchen',
    name: 'The kitchen',
    line: 'Both Colins, a midnight feast, and a smell of mince pies that would weaken anybody.',
    tip: 'A parked bauble makes a hoover’s round shorter. That can be a good thing.',
    best: 36,
    plan: { map: ['..2.GG3.', '.uFF....', '....nno1', 'AA.^CC..', '......o.', '*....DD@', 'EEE..DDB'] },
    look: { wall: '#e0b04a', print: '#eac067', pattern: 'tiles', floor: '#b5665a', pieces: { A: 'stove', B: 'stool', C: 'table', D: 'table', E: 'crate', F: 'table', G: 'dresser' } },
    thanks: ['“A teaspoon! That’s both of the children’s beds.”', '“A cherry. No, the whole cherry. Fetch your aunt.”', '“A crumb of pie each, and one to keep the door open.”'],
  },
  {
    id: 'dining-room',
    name: 'The dining room',
    line: 'He is far too polite to step over a cat.',
    tip: 'If something is lying in his way, he waits until it isn’t.',
    best: 37,
    plan: {
      map: ['3.EE.u@.', '.~.~....', 'c.CC.AA2', '...~.AA*', '1....GG.', '.....GG.', 'u...BFF.'],
      walk: [[7, 0], [7, 1], [4, 1], [4, 4], [1, 4], [1, 6]],
      leaves: [[3, 4], [6, 1]],
    },
    look: { wall: '#7d3f7f', print: '#8d4e8f', pattern: 'stars', floor: '#b9774c', rug: '#25707a', pieces: { A: 'table', B: 'plant', C: 'sofa', E: 'dresser', F: 'trunk', G: 'table' } },
    thanks: ['“Two sprouts. One for dinner, one for bowls.”', '“A paper crown! It fits all nine of us at once.”', '“A wishbone. Everybody hold on to a bit.”'],
  },
  {
    id: 'sitting-room',
    name: 'The sitting room',
    line: 'Everybody is up. It’s nearly morning, and there are three presents left in the sack.',
    tip: 'This is the last one. Take all the time you like, because nobody moves until you do.',
    best: 47,
    plan: {
      map: ['.>...2..', '3o.D..uu', '...DFF..', '.B...H.1', '...EEE..', '.*....~c', '@.ACC.o.', '.GGCC...'],
      walk: [[2, 0], [2, 5], [6, 5], [6, 2]],
      leaves: [[2, 2], [2, 4]],
    },
    look: { wall: '#2e8a78', print: '#3a9a87', pattern: 'diamonds', floor: '#b27350', rug: '#b23348', pieces: { A: 'stool', B: 'panda', C: 'toybox', D: 'books', E: 'sofa', F: 'table', G: 'trunk', H: 'armchair' } },
    thanks: ['“A star off the tree! We’ll never need the lamp again.”', '“A chocolate coin. Nobody spend it. Nobody lick it, Peter.”', '“It’s a tiny mouse, in a tiny hat. It’s you! It’s you!”'],
  },
];
