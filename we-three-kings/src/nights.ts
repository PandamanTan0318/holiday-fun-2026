import type { Thing } from './pack';

/** Where a card goes, in card widths and heights from the top left. Later ones lie on top. */
export interface Place {
  readonly x: number;
  readonly y: number;
}
type Rows = readonly (readonly [y: number, ...xs: number[]])[];
const lay = (rows: Rows): readonly Place[] => rows.flatMap(([y, ...xs]) => xs.map((x) => ({ x, y })));

export interface Night {
  readonly id: string;
  readonly date: string;
  readonly shape: string;
  readonly places: readonly Place[];
  /** How many are left in your hand to turn over. */
  readonly hand: number;
  /** Everything that’s gone missing by now. */
  readonly things: readonly Thing[];
  readonly dogs?: number;
  readonly crackers?: number;
  /** How many have got jam on. */
  readonly jam?: number;
  readonly gran: readonly string[];
  readonly after: string;
}

/** Every shape fits on a table this big. */
export const WIDE = 7;
export const TALL = 4.2;

export const NIGHTS: readonly Night[] = [
  {
    id: 'dec-25', date: 'Christmas night', shape: 'a tree', hand: 22, things: ['beermat'],
    places: lay([[0, 3], [0.5, 2.5, 3.5], [1, 2, 3, 4], [1.5, 1.5, 2.5, 3.5, 4.5], [2, 1, 2, 3, 4, 5], [2.7, 3]]),
    gran: ['Budge up. One up or one down from the last one, and kings go round to aces. Clear the table.', 'There’s only three kings. The fourth’s a beermat. It’s always been a beermat.'],
    after: 'Beginner’s luck. We’ll do another tomorrow.',
  },
  {
    id: 'dec-26', date: 'Boxing Day', shape: 'a box', hand: 21, things: ['beermat', 'ticket'],
    places: lay([[0, 1, 2, 3, 4, 5], [1, 1, 5], [2, 1, 2, 3, 4, 5], [0.5, 1.5, 2.5, 3.5, 4.5], [1.5, 1.5, 2.5, 3.5, 4.5]]),
    gran: ['We’re one short. The four of clubs went out with the wrapping paper.', 'That raffle ticket’ll do. If you forget what’s what, it’s all written in the lid.'],
    after: 'Your grandad used to hum when he’d got a good hand. He never knew he did it.',
  },
  {
    id: 'dec-27', date: 'The twenty-seventh', shape: 'three peaks', hand: 20, things: ['beermat', 'ticket', 'jean'],
    places: lay([[0, 1, 3, 5], [0.6, 0.5, 1.5, 2.5, 3.5, 4.5, 5.5], [1.2, 0, 1, 2, 3, 4, 5, 6], [1.8, 0.5, 1.5, 2.5, 3.5, 4.5, 5.5]]),
    gran: ['Now we’ve lost the queen of spades. So that’s your Auntie Jean.', 'Don’t tell her I said it was a good likeness.'],
    after: 'A long run’s worth more. A match for the first, two for the second, and so on. That’s how he cleaned me out in 1961.',
  },
  {
    id: 'dec-28', date: 'The twenty-eighth', shape: 'the dog', hand: 19, things: ['beermat', 'ticket', 'jean'], dogs: 2,
    places: lay([[0, 0.5, 1.5], [0.5, 0, 1, 2], [1, 2.5, 3.5, 4.5, 5.5], [1.5, 2, 3, 4, 5, 6], [2, 2.5, 3.5, 4.5, 5.5], [2.7, 2, 3, 5, 6]]),
    gran: ['He’s lying on them. He won’t be moved. The dog goes with anything, and anything goes with the dog.'],
    after: 'He’s had the ten of diamonds. We’ll know more tomorrow.',
  },
  {
    id: 'dec-29', date: 'The twenty-ninth', shape: 'a candle', hand: 19, things: ['beermat', 'ticket', 'jean', 'voucher'], dogs: 1,
    places: lay([[0, 3], [0.6, 2.5, 3.5], [1.2, 2, 3, 4], [1.8, 2.5, 3.5], [2.4, 1, 2, 3, 4, 5], [3, 0.5, 1.5, 2.5, 3.5, 4.5, 5.5]]),
    gran: ['We won’t be seeing the ten of diamonds again, and nobody’s to go looking.', 'Ten per cent off carpets. That’s a ten if ever I saw one.'],
    after: 'He couldn’t play for toffee, you know. He just had a nice way of losing.',
  },
  {
    id: 'dec-30', date: 'The thirtieth', shape: 'a cracker', hand: 18, things: ['beermat', 'ticket', 'jean', 'voucher'], crackers: 2,
    places: lay([[0.4, 0, 6], [1, 0.5, 5.5], [1.6, 0, 6], [0.6, 1.5, 2.5, 3.5, 4.5], [1.2, 1, 2, 3, 4, 5], [1.8, 1.5, 2.5, 3.5, 4.5]]),
    gran: ['There were two crackers left over. They go with anything as well.', 'Pull one and it’ll have the whole table face up. Mind the glasses.'],
    after: 'Except the once. The first night. He won that one.',
  },
  {
    id: 'dec-31', date: 'New Year’s Eve', shape: 'a clock', hand: 19, things: ['beermat', 'ticket', 'jean', 'voucher', 'halves'], dogs: 1, crackers: 1,
    places: lay([[0, 2.5, 3.5], [0.4, 1.3, 4.7], [1.3, 0.8, 5.2], [2.2, 1.3, 4.7], [2.7, 2.5, 3.5], [0.8, 3], [1.4, 2.5, 3.5], [1.9, 3], [0.5, 2, 4], [1.8, 2, 4], [1.1, 1.6, 4.4]]),
    gran: ['Somebody’s torn the two of hearts. I’m not saying who. It was me.', 'Two bits, two of hearts. It works out.'],
    after: 'We met on a New Year’s Eve. There was a table by the radiator and one chair.',
  },
  {
    id: 'jan-1', date: 'New Year’s Day', shape: 'a jam tart', hand: 22, things: ['beermat', 'ticket', 'jean', 'voucher', 'halves'], jam: 4,
    places: lay([[0, 2, 3, 4], [0.5, 1.5, 2.5, 3.5, 4.5], [1.1, 1, 2, 3, 4, 5], [1.7, 1.5, 2.5, 3.5, 4.5], [2.2, 2, 3, 4], [2.8, 2.5, 3.5]]),
    gran: ['Who’s been playing with jam on their hands?', 'Those ones take two goes. One to get it off the table, and one to get it off.'],
    after: 'I said, “Is that chair taken?” He said, “It is now.” He was standing up at the time.',
  },
  {
    id: 'jan-2', date: 'The second', shape: 'a sleigh', hand: 18, things: ['beermat', 'ticket', 'jean', 'voucher', 'halves', 'domino'], dogs: 1, jam: 3,
    places: lay([[0, 0, 5, 6], [0.6, 0.5, 4.5, 5.5], [1.2, 0, 1, 2, 3, 4, 5], [1.8, 0.5, 1.5, 2.5, 3.5, 4.5], [2.4, 1, 2, 3, 4], [3, 0.5, 1.5, 2.5, 3.5, 4.5, 5.5]]),
    gran: ['The seven of spades is propping up the table. Leave it. It’s load-bearing.', 'We’ve plenty of dominoes. Count the spots.'],
    after: 'One hand. If I won, he’d walk me home. If he won, I’d walk him.',
  },
  {
    id: 'jan-3', date: 'The third', shape: 'a pudding', hand: 20, things: ['beermat', 'ticket', 'jean', 'voucher', 'halves', 'domino', 'biscuit'], crackers: 1, jam: 3,
    places: lay([[0, 3], [0.6, 2, 3, 4], [1.1, 1.5, 2.5, 3.5, 4.5], [1.6, 1, 2, 3, 4, 5], [2.1, 1.5, 2.5, 3.5, 4.5], [2.6, 2, 3, 4], [3.1, 1.5, 2.5, 3.5, 4.5]]),
    gran: ['The eight of diamonds is a biscuit now, so nobody’s to get peckish.'],
    after: 'I only needed the king of hearts. I’d counted. It never came up.',
  },
  {
    id: 'jan-4', date: 'The fourth', shape: 'a house', hand: 18, things: ['beermat', 'ticket', 'jean', 'voucher', 'halves', 'domino', 'biscuit', 'button'], dogs: 1, crackers: 1, jam: 2,
    places: lay([[0, 3], [0.5, 2.5, 3.5], [1, 1.5, 2.5, 3.5, 4.5], [1.5, 1, 2, 3, 4, 5], [2.1, 1, 2, 4, 5], [2.7, 1, 2, 4, 5], [2.4, 1.5, 4.5], [3.2, 0, 6]]),
    gran: ['It’s hardly a pack at all any more. It’s a drawer.', 'Your mother keeps saying she’ll buy me a new one. I don’t want a new one.'],
    after: 'So I walked him home. It was four miles. It was snowing. I’ve never minded losing since.',
  },
  {
    id: 'jan-5', date: 'Twelfth Night', shape: 'a heart', hand: 18, things: ['ticket', 'jean', 'voucher', 'halves', 'domino', 'biscuit', 'button'], dogs: 1, crackers: 1, jam: 2,
    places: lay([[0, 1.5, 4.5], [0.5, 1, 2, 4, 5], [1, 0.5, 1.5, 2.5, 3.5, 4.5, 5.5], [1.5, 1, 2, 3, 4, 5], [2, 1.5, 2.5, 3.5, 4.5], [2.5, 2, 3, 4], [3, 2.5, 3.5]]),
    gran: ['Last one, and then the decorations come down.', 'Only I can’t find the beermat. Somebody’s put a drink on it. We’ll have to play with three kings, and see.'],
    after: '',
  },
];

export const LAST = NIGHTS.length - 1;
/** Twelfth Night, once the table’s clear but for a gap. */
export const ENDING = {
  gap: ['That’s everything but the king of hearts. You can’t finish without him.', 'Hang on. Pass me my purse.'],
  purse: ['It’s been in here since 1961. It fell out of his sleeve on the way home. He never saw it go.', 'I’d counted, hadn’t I? I knew where it was all night.'],
  after: ['Go on, put him on. He goes on anything. He always did.'],
  done: ['There. That’s the table clear.', 'We’ll keep the beermat, though. He’d want it kept.'],
} as const;
