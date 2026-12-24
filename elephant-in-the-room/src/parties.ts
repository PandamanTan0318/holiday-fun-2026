import type { GuestId } from './guests';
import { GUESTS } from './guests';
import { chance, shuffled } from './random';

export interface House {
  readonly name: string;
  readonly about: string;
  /** What is different here. */
  readonly rule: string;
  readonly guests: readonly GuestId[];
  readonly elephants: number;
  /** How many of the parcels can be eaten. */
  readonly food: number;
  /** Everybody passes their present to the left after this many turns, or never. */
  readonly pass: number;
  /** After being taken this many times, a present is safe. */
  readonly limit: number;
  /** Which wallpaper. */
  readonly paper: number;
}

const SHE = 'If anybody has something tasty, she walks over, eats it and stays with them. Whoever had her gets another go. You’d get no hearts for her.';

export const HOUSES: readonly House[] = [
  {
    name: 'Drinks next door',
    about: 'Four guests and a bowl of nuts. A gentle one to begin with.',
    rule: 'No house rules, no tricks and no elephant.',
    guests: ['okafor', 'nana', 'desmond', 'ted'], elephants: 0, food: 2, pass: 0, limit: 2, paper: 0,
  },
  {
    name: 'The office do',
    about: 'Somebody from accounts has wrapped an elephant.',
    rule: `There’s an elephant in one of the parcels. ${SHE}`,
    guests: ['barry', 'sylvia', 'okafor', 'desmond', 'pippa'], elephants: 1, food: 2, pass: 0, limit: 2, paper: 1,
  },
  {
    name: 'Bring a dish',
    about: 'Nearly everybody did. Nobody told the elephant.',
    rule: `Half the parcels are food, and the elephant’s hungry. ${SHE}`,
    guests: ['panda', 'nana', 'barry', 'pippa', 'ted'], elephants: 1, food: 5, pass: 0, limit: 2, paper: 2,
  },
  {
    name: 'Nana Joan’s',
    about: 'She has a clock, and she has views about sharing.',
    rule: 'After every third turn the clock strikes, and everybody hands their present to the left, even the safe ones. No elephant. Nana checked.',
    guests: ['nana', 'sylvia', 'ted', 'panda', 'desmond', 'okafor'], elephants: 0, food: 2, pass: 3, limit: 2, paper: 3,
  },
  {
    name: 'Desmond’s place',
    about: 'He made up the rules himself.',
    rule: 'Nothing is ever safe here. A present can be taken any number of times. There’s an elephant about, too.',
    guests: ['desmond', 'sylvia', 'pippa', 'panda', 'barry', 'nana'], elephants: 1, food: 3, pass: 0, limit: Infinity, paper: 4,
  },
  {
    name: 'The big one',
    about: 'Seven guests, one sofa, and she’s brought her sisters.',
    rule: 'There are three elephants. Each one goes to the nearest food, clockwise, eats it and stays. Whoever had her gets another go.',
    guests: ['nana', 'desmond', 'pippa', 'ted', 'sylvia', 'barry', 'panda'], elephants: 3, food: 4, pass: 0, limit: 2, paper: 5,
  },
];

const HOSTS = ['The Hendersons’', 'Upstairs’', 'The bowling club', 'The dentist’s', 'Number 46', 'The choir', 'The people from the ferry', 'Your old landlord’s', 'The lighthouse', 'The caravan', 'Both the Alans’', 'The allotments'];

/** The six invitations, and then as many more as anybody could want. */
export function house(number: number): House {
  const listed = HOUSES[number];
  if (listed) return listed;
  const roll = chance(number * 7919 + 13);
  const elephants = Math.floor(roll() * 3);
  const pass = roll() < 0.35 ? 3 : 0;
  const limit = roll() < 0.3 ? Infinity : 2;
  const rules = [
    elephants === 0 ? 'No elephants, as far as anybody knows.' : elephants === 1 ? 'There’s an elephant, and she’s hungry.' : 'There are two elephants, and they’re hungry.',
    pass ? `After every third turn, everybody passes to the left${limit === Infinity ? '.' : ', even what’s safe.'}` : '',
    limit === Infinity ? 'Nothing is ever safe.' : '',
  ];
  return {
    name: HOSTS[(number - HOUSES.length) % HOSTS.length]!,
    about: `Party number ${number + 1} this year. You’ll need a bigger shelf.`,
    rule: rules.filter(Boolean).join(' '),
    guests: shuffled(GUESTS, roll).slice(0, 4 + Math.floor(roll() * 4)),
    elephants,
    food: 2 + Math.floor(roll() * 3),
    pass,
    limit,
    paper: Math.floor(roll() * HOUSES.length),
  };
}
