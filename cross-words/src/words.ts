import { lay, rings, type Grid } from './grid';

export const PEOPLE = {
  nan: 'Nan',
  dad: 'Dad',
  mum: 'Mum',
  phil: 'Uncle Phil',
  bev: 'Auntie Bev',
  josh: 'Josh',
  grandad: 'Grandad',
} as const;
export type Person = keyof typeof PEOPLE;
export interface Clue {
  readonly answer: string;
  readonly who: Person;
  /** What they said, with a line where the word goes. */
  readonly line: string;
}
export interface Puzzle {
  readonly name: string;
  readonly paper: 'envelope' | 'list' | 'roll';
  readonly before: readonly string[];
  readonly after: readonly string[];
  /** What the ringed squares say, as it’s spelt and as it’s read. */
  readonly rings: string;
  readonly says: string;
  /** Finds a grid that has room for the message. Change the words, and it’ll want finding again. */
  readonly seed: number;
  readonly clues: readonly Clue[];
  /** The button that goes on to the next one. */
  readonly on: string;
}
const clue = (answer: string, who: Person, line: string): Clue => ({ answer, who, line });

export const PUZZLES: readonly Puzzle[] = [
  {
    name: 'Starters',
    paper: 'envelope',
    before: ['There was a crossword on the mat by the hall door. It’s on the back of an envelope.', 'It’s all things that people have been saying. Somebody’s left the best words out.'],
    after: ['‘That’s friendly,’ says Mum. ‘Who does these?’', 'Nobody knows. The turkey’s ready.'],
    rings: 'HELLO',
    says: 'HELLO',
    seed: 585,
    on: 'Have some turkey',
    clues: [
      clue('PRAWN', 'nan', 'There’s one ____ in this cocktail. One. I’ve been all round it.'),
      clue('LATE', 'bev', 'We’re not ____. You said one o’clock for two.'),
      clue('OVEN', 'mum', 'Who’s turned the ____ off?'),
      clue('NAPKIN', 'dad', 'It’s not a hanky, Phil. It’s a ____.'),
      clue('CHAIR', 'phil', 'Why do I always get the garden ____?'),
      clue('ELBOW', 'nan', 'Josh, that’s your ____ in the butter.'),
      clue('PHONE', 'mum', 'And no ____ at the table. I can see it lighting your chin up.'),
      clue('SHERRY', 'nan', 'Just a small ____ for me. Not that small.'),
      clue('VEGAN', 'josh', 'I’ve been ____ since October. I told everybody.'),
      clue('CANDLE', 'mum', 'Nobody light the ____. It’s for show.'),
    ],
  },
  {
    name: 'The turkey',
    paper: 'list',
    before: ['Here’s another one. It’s on the back of the shopping list, and somebody’s pressed quite hard.'],
    after: ['‘On which one?’ says Dad. ‘It wasn’t that difficult. We’ve just done it.’', 'Mum gets the crackers out.'],
    rings: 'IMSTUCK',
    says: 'I’M STUCK',
    seed: 1845,
    on: 'Pull a cracker',
    clues: [
      clue('TURKEY', 'dad', 'The ____’s resting. It’s had a busier morning than any of you.'),
      clue('GRAVY', 'nan', 'That’s never ____. I can see the plate through it.'),
      clue('SPROUT', 'josh', 'I’ve had a ____. That’s my one.'),
      clue('CARVE', 'dad', 'I’ll ____. I’ve watched a video.'),
      clue('KNIFE', 'dad', 'Who’s had my good ____ out in the garden?'),
      clue('STUFFING', 'phil', 'Is that all the ____, or is Bev hiding some?'),
      clue('MUSTARD', 'bev', 'There’s ____ on the baby Jesus.'),
      clue('PARSNIP', 'mum', 'It’s one ____ each. I’ve done the sums.'),
      clue('BATHROOM', 'bev', 'Is there something the matter with your ____ door?'),
      clue('CRANBERRY', 'phil', 'You can say it’s sauce, but it’s jam. It’s ____ jam.'),
      clue('DIET', 'bev', 'I can’t. I’m on a ____. I’ll just have what he’s having.'),
    ],
  },
  {
    name: 'Crackers',
    paper: 'roll',
    before: ['This one’s on toilet roll. Auntie Bev says that they all are now, it’s to do with the environment.'],
    after: ['‘There’s no need for that,’ says Nan.', 'Uncle Phil asks if there’s any pudding, or if that was it.'],
    rings: 'INTHELOO',
    says: 'IN THE LOO',
    seed: 20290,
    on: 'Turn the lights off for the pudding',
    clues: [
      clue('CRACKER', 'mum', 'You pull it, Phil. You don’t unwrap it. It’s a ____.'),
      clue('CROWN', 'nan', 'I’m not wearing a paper ____. I’ve had my hair done.'),
      clue('JOKE', 'dad', 'It’s not a bad ____. You’re all just tired.'),
      clue('TWEEZERS', 'josh', 'I got ____ again. I’ve got nine pairs now.'),
      clue('BANG', 'nan', 'Mine didn’t go ____. I want another one.'),
      clue('MOTTO', 'phil', 'Mine says ‘not suitable for under threes’. Is that the ____?'),
      clue('WHISTLE', 'mum', 'Who let him have the ____?'),
      clue('GOLF', 'dad', 'It’s a tiny set of crazy ____, and it’s mine, and nobody’s to breathe.'),
      clue('HALF', 'bev', 'He’s got the big ____. He always gets the big ____.'),
      clue('TABLE', 'mum', 'Nobody’s leaving this ____ until somebody’s enjoyed themselves.'),
      clue('ROLL', 'bev', 'You’re nearly out of toilet ____. I only looked under the door.'),
      clue('HOODIE', 'nan', 'He’s come down to dinner in a ____. He looks like a monk.'),
      clue('LOUD', 'phil', 'I’m not being ____. This is just where my voice is.'),
    ],
  },
  {
    name: 'Pudding',
    paper: 'roll',
    before: ['More toilet roll. It’s the quilted one, that’s only for visitors.'],
    after: ['There’s a bowl left over.', 'Everybody counts everybody. Then everybody looks at the empty chair, and then at the door.'],
    rings: 'SENDPUD',
    says: 'SEND PUD',
    seed: 11063,
    on: 'Go and knock',
    clues: [
      clue('BRANDY', 'nan', 'That’s not enough ____. I can still see the pudding.'),
      clue('FLAMES', 'mum', 'The pudding’s meant to be in ____. The tablecloth isn’t.'),
      clue('CUSTARD', 'phil', 'This ____’s got a skin on it like a drum.'),
      clue('SIXPENCE', 'nan', 'I’ve found the ____. No. It’s a tooth.'),
      clue('SPOONS', 'mum', 'We had eight ____ this morning. Where do they go?'),
      clue('TRIFLE', 'bev', 'I did bring a ____. I’m only mentioning it.'),
      clue('CHEESE', 'dad', 'Leave some room. There’s still the ____ to come.'),
      clue('KING', 'nan', 'Shush, it’s the ____. Don’t chew while he’s talking.'),
      clue('DOUBLE', 'josh', 'I’ve got ____ maths in eleven days.'),
      clue('NAP', 'phil', 'I wasn’t having a ____. I was listening with my eyes shut.'),
      clue('GRANDAD', 'mum', 'That’s funny. There’s a bowl left. Has anybody seen ____?'),
      clue('INDIGESTION', 'nan', 'I’ve got ____, and I’ve only had it four times.'),
    ],
  },
  {
    name: 'Under the door',
    paper: 'roll',
    before: ['‘Grandad?’ says Mum, at the loo door. ‘How long have you been in there?’', 'It goes quiet. Then there’s some scratching, and another one comes out underneath.'],
    after: ['Dad’s got a screwdriver. Uncle Phil’s got a run-up.', 'Josh tries the handle.'],
    rings: 'NORUSH',
    says: 'NO RUSH',
    seed: 2701,
    on: 'It opens',
    clues: [
      clue('HINGES', 'grandad', 'I’d have the ____ off, but I’ve only got a toothbrush.'),
      clue('QUIET', 'grandad', 'It’s lovely and ____ in here.'),
      clue('RADIATOR', 'grandad', 'The ____’s on, and I’ve got my feet up on it.'),
      clue('PENCIL', 'grandad', 'I’ve kept a ____ behind my ear for forty-nine years. Now who’s laughing?'),
      clue('BATHMAT', 'grandad', 'The ____ makes a very good blanket.'),
      clue('TOWEL', 'grandad', 'I’ve got a ____ on my head. It’s better than a paper crown.'),
      clue('WIFE', 'grandad', 'Tell my ____ that she’s right about the brandy.'),
      clue('WINDOW', 'grandad', 'There’s a robin at the ____. He hasn’t said a word all day.'),
      clue('TURKEY', 'grandad', 'If there’s any ____ left, it’ll go under the door if you slice it thin.'),
      clue('FAMILY', 'grandad', 'You’re a noisy lot, but you’re my favourite ____.'),
      clue('MERRY', 'grandad', '____ Christmas, all of you.'),
      clue('HOOK', 'grandad', 'My coat’s on the ____, and there’s a mint in the pocket.'),
    ],
  },
];
export const LAST = PUZZLES.length - 1;
export const MOST = { wide: 11, high: 13 } as const;

export const BLURB = 'It’s Christmas dinner, and everybody’s having words. Somebody’s been writing them down, and there’s a crossword going round.';
export const ENDING = [
  { name: 'It opens', words: ['It isn’t locked. It isn’t even stiff.', 'Grandad’s got his feet up on the radiator and a towel on his head. ‘Oh,’ he says. ‘Has it been doing that all day?’'], on: '“You said you were stuck!”' },
  { name: '‘I was’', words: ['‘Seven across,’ says Grandad.', 'Nobody says anything for a bit. It’s the longest that they’ve been quiet since the prawns.', '‘Budge up,’ says Nan. She goes in, and she shuts the door.'], on: 'Leave them to it' },
] as const;
export const AFTER = 'Grandad’s back in there with a mince pie and a new pencil. There’ll be another one under the door in a minute.';

/** What Grandad does when there’s nobody to listen to. */
const SPARE: readonly Clue[] = [
  ['ANGEL', 'She’s been on top of that tree since 1974, and I’ve never heard an ____ complain.'],
  ['BAUBLE', 'The cat’s had another ____. That’s eleven.'],
  ['TINSEL', 'We’ll be finding ____ in the carpet until June.'],
  ['HOLLY', 'I sat on the ____. I’d like that written down.'],
  ['MISTLETOE', 'Whoever hung the ____ over the bins wants to think about it.'],
  ['SOCKS', 'I got ____. I asked for ____. It’s been a good year.'],
  ['CAROL', 'They sang one ____ and wanted two pounds each.'],
  ['ROBIN', 'That ____’s been on more cards than the wise men.'],
  ['CARD', 'We’ve had a ____ from the Hendersons, with glitter on. We don’t know any Hendersons.'],
  ['STAR', 'Three wise men, one ____, and nobody thought to write the address down.'],
  ['CAMEL', 'Josh was the back of the ____ in the play. It was his best part.'],
  ['MYRRH', 'Two lots of proper presents, and then there’s always one who brings ____.'],
  ['SHEPHERD', 'I was a ____ in 1951. It was a tea towel, and I was very good.'],
  ['DONKEY', 'She did eighty miles on a ____, and your aunt says that the seat in our car’s hard.'],
  ['INN', 'There was no room at the ____. It’s worse now, they want a deposit.'],
  ['SLEIGH', 'Nobody’s ever asked where he parks the ____.'],
  ['REINDEER', 'The ____ had the carrot. I had the sherry. That’s how it’s always been done.'],
  ['CHIMNEY', 'He won’t come down our ____. We had it boarded up in 1988.'],
  ['STOCKING', 'There’s a satsuma in the toe of my ____. Or there was, last year.'],
  ['SATSUMA', 'You know it’s Christmas when there’s a ____ in your shoe.'],
  ['WALNUT', 'Four men, one hammer, and we never did get into that ____.'],
  ['SLIPPERS', 'I’ve got new ____. They’re for best.'],
  ['JUMPER', 'My ____ plays a tune. We can’t find where to stop it.'],
  ['SNOWMAN', 'The ____ next door’s got a better scarf than me.'],
  ['ICICLE', 'There was an ____ on the gutter this long. Nobody came to look.'],
  ['BATTERIES', 'Four hundred pounds, and it doesn’t come with ____.'],
  ['RECEIPT', 'She gave me the present and the ____ at the same time. That’s marriage.'],
  ['CHARADES', 'We don’t play ____ since what your uncle did for ‘Jaws’.'],
  ['SCRABBLE', 'We don’t play ____ either. ‘Quizzy’ is a word.'],
  ['SOFA', 'If anybody wants me, I’ll be under the paper on the ____.'],
  ['LEFTOVERS', 'Tomorrow it’ll be ____. And the day after that, and the day after that.'],
  ['SANDWICH', 'The best bit of Christmas is a turkey ____ on Boxing Day.'],
  ['PUDDING', 'She makes the ____ in October. It’s got a better social life than I have.'],
  ['MINCE', 'I’ve had one ____ pie. One at a time.'],
  ['FAIRY', 'The ____ lights worked when I put them away.'],
  ['FUSE', 'That’s the ____ gone. Nobody move. Who’s got the cheese?'],
  ['SNORE', 'I don’t ____. I’ve stayed awake to check.'],
  ['PAPER', 'Don’t rip the ____. That’s been round your present since you were six.'],
  ['TELLY', 'There’s nothing on the ____. We’ll watch all of it.'],
  ['SLEDGE', 'I had a ____ as a lad. It was a tray.'],
].map(([answer, line]) => clue(answer!, 'grandad', line!));
export const POOL: readonly Clue[] = [...SPARE, ...PUZZLES.slice(0, LAST).flatMap(({ clues }) => clues.filter(({ answer }) => answer !== 'GRANDAD'))];
export const EXTRA = 10;

export interface Sheet {
  readonly grid: Grid;
  readonly rings: readonly number[];
  readonly clues: readonly Clue[];
}
export function story(stop: number): Sheet {
  const { clues, seed, rings: message } = PUZZLES[stop]!;
  const grid = lay(clues.map(({ answer }) => answer), MOST, seed)!;
  return { grid, rings: rings(grid, message)!, clues: grid.entries.map(({ word }) => clues.find(({ answer }) => answer === word)!) };
}
/** Whether somebody’s said one of the answers while they were talking about another. */
export const spilt = (clues: readonly Clue[]): boolean => clues.some(({ line }) => clues.some(({ answer }) => new RegExp(`\\b${answer}\\b`, 'i').test(line)));
/** Any ten that’ll go together. The next go carries on from where the last one gave up, so it’s always the same for the same seed. */
export function another(seed: number): Sheet {
  for (let go = 0; ; go += 1) {
    const from = [...POOL];
    let at = (seed + go * 7919) >>> 0;
    const clues = Array.from({ length: EXTRA }, () => {
      at = (Math.imul(at, 1664525) + 1013904223) >>> 0;
      // The low bits of these aren’t up to much.
      return from.splice(Math.floor((at / 4294967296) * from.length), 1)[0]!;
    });
    const grid = spilt(clues) ? null : lay(clues.map(({ answer }) => answer), MOST, at);
    if (grid) return { grid, rings: [], clues: grid.entries.map(({ word }) => clues.find(({ answer }) => answer === word)!) };
  }
}
