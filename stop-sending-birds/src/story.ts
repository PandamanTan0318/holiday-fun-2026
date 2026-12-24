import { STORY, type Mark, type Mood, type Reply } from './days';
import { DAYS } from './gifts';

/** The days that have three replies to choose from. The last has an ending instead. */
export const REPLIES = DAYS - 1;

/** The story so far is the replies you sent, one for each day from the first. */
export type Sent = readonly number[];

export function replyOn(sent: Sent, day: number): Reply | undefined {
  const choice = sent[day - 1];
  return choice === undefined ? undefined : STORY[day - 1]?.replies[choice];
}

const replies = (sent: Sent): Reply[] => sent.flatMap((_, i) => replyOn(sent, i + 1) ?? []);

export const marksOf = (sent: Sent): Mark[] => replies(sent).flatMap((reply) => reply.marks ?? []);

interface Tally {
  readonly mood: Record<Mood, number>;
  /** How often each mark was left. */
  has(mark: Mark): number;
}

function tally(sent: Sent): Tally {
  const mood = { heart: 0, cross: 0, trade: 0, snoop: 0 };
  for (const reply of replies(sent)) mood[reply.mood]++;
  const marks = marksOf(sent);
  return { mood, has: (mark) => marks.filter((left) => left === mark).length };
}

const leads = ({ mood }: Tally, one: 'heart' | 'cross' | 'trade'): boolean => mood[one] === Math.max(mood.heart, mood.cross, mood.trade);

export interface Ending {
  readonly id: string;
  readonly title: string;
  /** Your last letter. */
  readonly says: string;
  readonly then: readonly string[];
  /** For somebody who has not found it yet. */
  readonly hint: string;
  open(so: Tally): boolean;
}

export const ENDINGS = [
  {
    id: 'yes',
    title: 'Room for One More',
    says: 'Yes. Do come. Bring a chair, because there isn’t one.',
    then: [
      'They come on the thirteenth day, with a chair. Neither of you recognises the other. There’s a long silence, with a great many animals in it.',
      '“Well,” says your true love, looking round at all of it. “I’m here now.” A hen lays another place at the table.',
      'You’re married in the spring. The cake is mostly butter.',
    ],
    hint: 'Be kind about it, even at four in the morning.',
    open: (so) => leads(so, 'heart'),
  },
  {
    id: 'returned',
    title: 'Return to Sender',
    says: 'No. It’s all coming back to you. Please be in between eight and six.',
    then: [
      'It takes the panda forty trips. The cows have to be talked down the stairs one by one, and the lords won’t go in the crate.',
      'By evening the house is empty, and so quiet that you can hear the tap drip. You sleep for eleven hours.',
      'In the morning there’s a partridge at the foot of the bed. Neither of you says anything about it.',
    ],
    hint: 'Complain. Go on complaining.',
    open: (so) => leads(so, 'cross'),
  },
  {
    id: 'farm',
    title: 'Overwhelmed Farm Ltd',
    says: 'You may. It’s four pounds to get in. Children and lords are half price.',
    then: [
      'By Easter you have three branches and a gift shop. The hens run it. They let you in on Tuesdays.',
      'Your true love queues up with everybody else, buys a cheese, and asks whether you’re hiring.',
      'The hens say that they’ll let them know.',
    ],
    hint: 'Where there are pears, there’s money.',
    open: (so) => leads(so, 'trade'),
  },
  {
    id: 'deeds',
    title: 'The Birds Have the Deeds',
    says: 'I’ve moved out. From now on, please write to the birds.',
    then: [
      'You take a room over a shop, with one chair in it and no partridge. On Sundays you walk past the old place. The lights are on, somebody is waltzing, and it smells of butter.',
      'In January you get a letter, in handwriting that might have been done with a foot. “There is a table free at eight,” it says.',
      'You’re there by half past seven.',
    ],
    hint: 'Sooner or later, everybody thinks of leaving.',
    open: () => true,
  },
  {
    id: 'concert',
    title: 'The Larch Row Philharmonic',
    says: 'Come at eight. Sit at the front. Wear something that can be trodden on.',
    then: [
      'The drummers begin, because nobody could have stopped them. Then come the pipers, then forty cows, and then thirty-six calling birds with their telephones off the hook, so that the whole country can hear.',
      'It’s dreadful for four minutes. In the fifth minute, it isn’t.',
      'The panda cries all over the last form. Your true love is in the front row with a goose on each knee, and doesn’t want it to end. It ends in March.',
    ],
    hint: 'Birds, dancers and pipers. Somebody ought to conduct.',
    open: (so) => so.has('band') >= 2,
  },
  {
    id: 'away',
    title: 'And Away They Went',
    says: 'Come quickly, and look up.',
    then: [
      'Everybody helps you to take the roof off, slate by slate. A swan goes first. Then they all go, 184 birds, round the chimney and up over Larch Row, with the geese giving the hens a lift.',
      'Your true love gets there just in time to see it, and takes your hand. It’s the wrong hand, and the wrong person, but neither of you lets go until the sky is empty.',
      'On your pillow there’s one egg, the size of a shoe. It’s moving.',
    ],
    hint: 'Leave a window open. Find somebody a map. Show them the stars.',
    open: (so) => so.has('wings') >= 2,
  },
  {
    id: 'walruses',
    title: 'Thirteen Walruses Waltzing',
    says: 'I’d love you to. But do be at home tomorrow at seven. There’s something coming for you.',
    then: [
      'On the thirteenth day, your true love opens the door to thirteen walruses waltzing, and has to sign for them.',
      'On the fourteenth day there are fourteen seals a-singing, and thirteen more walruses. “It’s cumulative,” says the panda.',
      'On the fifteenth day you get a card with one word on it. The word is “Truce?” You have it framed.',
    ],
    hint: 'Get cross, and then get hold of the catalogue.',
    open: (so) => so.has('catalogue') > 0 && so.mood.cross >= 3,
  },
  {
    id: 'twenty-one',
    title: 'Number Twenty-One',
    says: 'I don’t think any of this was ever for me. Come at seven, but ring the bell at number 21.',
    then: [
      'You cross the road in the snow with a partridge under your arm, and knock. Whoever opens the door is wearing a green hat. “Whitby,” you say, and the green hat has to sit down on the step.',
      'At seven there are two people on that step. By nine, the whole of Larch Row is carrying geese across the road.',
      'They let you keep one partridge. You’d already told it that it could stay.',
    ],
    hint: 'Whitby? What green hat? Somebody should look into this.',
    open: (so) => so.mood.snoop >= 3,
  },
] as const satisfies readonly Ending[];

export type EndingId = (typeof ENDINGS)[number]['id'];

export const isEnding = (id: unknown): id is EndingId => ENDINGS.some((ending) => ending.id === id);
export const endingOf = (id: EndingId): Ending => ENDINGS.find((ending) => ending.id === id)!;

/** The last letters that these replies have earned. There are always at least two. */
export function openEndings(sent: Sent): (typeof ENDINGS)[number][] {
  const so = tally(sent);
  return ENDINGS.filter((ending) => ending.open(so));
}
