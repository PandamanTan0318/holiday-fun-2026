/** Overtime: a queue that never ends, made up as it goes along. */
import type { Look } from './look';
import { applicant } from './people';
import type { Applicant, Hand, RuleId } from './rules';

interface Wish {
  readonly line: string;
  /** Without the amount. */
  readonly vague: string;
  /** Last year's, which was the same thing. */
  readonly again: string;
  readonly gives?: true;
  /** What they'd be holding if they were at it already. */
  readonly with?: Look['holds'];
}
export const WISHES: readonly Wish[] = [
  { line: 'I will eat no more than one biscuit a day.', vague: 'I will eat fewer biscuits.', again: 'A single biscuit daily, and then stop.' },
  { line: 'I will give up biscuits for good.', vague: 'I will cut down on biscuits.', again: 'No biscuits ever again.', gives: true, with: 'biscuit' },
  { line: 'I will never drink tea again.', vague: 'I will drink less tea.', again: 'I will give up tea for ever.', gives: true, with: 'cup' },
  { line: 'I will give up the trumpet by March.', vague: 'I will play the trumpet more quietly.', again: 'I will have stopped playing the trumpet by spring.', gives: true, with: 'trumpet' },
  { line: 'I will never eat ice cream in winter.', vague: 'I will eat ice cream sensibly.', again: 'No ice cream from December to February.', gives: true, with: 'ice' },
  { line: 'I will never bring the cat to an office again.', vague: 'I will take the cat out less.', again: 'The cat will not come to offices with me, ever.', gives: true, with: 'cat' },
  { line: 'I will never put up an umbrella indoors.', vague: 'I will be careful with umbrellas.', again: 'I will only open my umbrella outside.', gives: true, with: 'umbrella' },
  { line: 'I will stop reading the paper in queues, for ever.', vague: 'I will read the paper less.', again: 'I will never read a newspaper while I’m waiting.', gives: true, with: 'paper' },
  { line: 'I will never use the telephone while someone’s talking to me.', vague: 'I will be better about the telephone.', again: 'No telephoning in the middle of conversations, ever.', gives: true, with: 'phone' },
  { line: 'I will stop knitting in public by February.', vague: 'I will knit in public less.', again: 'I will have given up knitting outdoors by the end of January.', gives: true, with: 'knitting' },
  { line: 'I will learn one new word a day.', vague: 'I will learn some words.', again: 'I will add a word to my vocabulary daily.' },
  { line: 'I will telephone my aunt every Sunday.', vague: 'I will telephone my aunt more.', again: 'I will ring my aunt once a week, on Sundays.' },
  { line: 'I will plant forty daffodils.', vague: 'I will plant lots of daffodils.', again: 'I will put in two score daffodils.' },
  { line: 'I will read twelve books.', vague: 'I will read more books.', again: 'I will read a dozen books.' },
  { line: 'I will learn to juggle three oranges.', vague: 'I will get better at juggling.', again: 'I will juggle a trio of oranges.' },
  { line: 'I will write in my diary every night.', vague: 'I will try to keep a diary.', again: 'I will do my diary nightly, before bed.' },
  { line: 'I will polish my shoes twice a week.', vague: 'I will look smarter.', again: 'I will shine my shoes two times a week.' },
  { line: 'I will say good morning to ten strangers a week.', vague: 'I will be friendlier.', again: 'Ten good mornings a week, to people I don’t know.' },
  { line: 'I will learn one song on the banjo.', vague: 'I will do something about the banjo.', again: 'I will master a single banjo tune.' },
  { line: 'I will visit five lighthouses.', vague: 'I will visit some lighthouses.', again: 'I will go and see lighthouses. Five of them.' },
  { line: 'I will bake a loaf every Saturday.', vague: 'I will do more baking.', again: 'I will make bread once a week, on Saturdays.' },
  { line: 'I will give up gossip completely.', vague: 'I will gossip less.', again: 'I will never gossip again.', gives: true },
  { line: 'I will never buy another garden gnome.', vague: 'I will be sensible about gnomes.', again: 'No more gnomes. Not one.', gives: true },
  { line: 'I will give up being sarcastic by June.', vague: 'I will be less sarcastic.', again: 'I will have stopped the sarcasm by summer.', gives: true },
  { line: 'I will stop talking to pigeons, for ever.', vague: 'I will talk to fewer pigeons.', again: 'I will never speak to a pigeon again.', gives: true },
  { line: 'I will never do another jigsaw.', vague: 'I will do fewer jigsaws.', again: 'I will give up jigsaws completely.', gives: true },
  { line: 'I will stop humming at work by Easter.', vague: 'I will hum less at work.', again: 'I will have given up humming at the office by spring.', gives: true },
];

/** Things only somebody else could do. */
export const OTHERS: readonly string[] = [
  'My neighbour will trim his hedge by April.',
  'My daughter will telephone me every Sunday.',
  'The cat will catch one mouse a week.',
  'My boss will say thank you once a month.',
  'My brother will give back my ladder by May.',
  'The vicar will keep his sermons to ten minutes.',
  'My wife will laugh at one of my jokes.',
  'The people upstairs will take their shoes off by nine.',
];
export const CLASHES: readonly (readonly [string, string])[] = [
  ['I will get up at six every morning.', 'I will lie in until noon every Sunday.'],
  ['I will never leave the house after dark.', 'I will go to the late show every Friday.'],
  ['I will be silent all through March.', 'I will telephone my aunt every Sunday.'],
  ['I will eat nothing but soup.', 'I will bake and eat one cake a week.'],
  ['I will spend no money at all.', 'I will buy one new hat a month.'],
  ['I will never speak to my sister again.', 'I will ring my sister on her birthday.'],
];
/** Two that go together perfectly well. */
export const PAIRS: readonly (readonly [string, string])[] = [
  ['I will get up at six every morning.', 'I will be in bed by ten every night.'],
  ['I will learn one new word a day.', 'I will use it by teatime.'],
  ['I will never go out in the rain.', 'I will go for a walk every dry day.'],
  ['I will spend nothing on Mondays.', 'I will buy one new hat a month.'],
];

const FIRST = ['Ada', 'Albert', 'Beryl', 'Clement', 'Dilys', 'Edgar', 'Flora', 'Gilbert', 'Hetty', 'Horace', 'Iris', 'Jasper', 'Kitty', 'Lionel', 'Mabel', 'Neville', 'Olive', 'Otto', 'Phyllis', 'Quentin', 'Rosa', 'Stanley', 'Thelma', 'Umberto', 'Winnie', 'Zelda'] as const;
const LAST = ['Applegarth', 'Bunn', 'Chubb', 'Dimmock', 'Eel', 'Figgis', 'Gammon', 'Hockaday', 'Inkpen', 'Jelf', 'Kettle', 'Larkin', 'Mudge', 'Nutt', 'Oddy', 'Pickles', 'Quick', 'Rumbelow', 'Sprott', 'Tidy', 'Upjohn', 'Venables', 'Wigg', 'Yapp'] as const;
const JOBS = ['Baker', 'Plumber', 'Tuba player', 'Dentist', 'Florist', 'Lighthouse keeper', 'Zoo keeper', 'Tailor', 'Window cleaner', 'Bell-ringer', 'Referee', 'Beekeeper', 'Magician', 'Clerk, Window 5', 'Fishmonger', 'Poet', 'Ghost hunter', 'Gravedigger'] as const;
const SAYS = ['I’ve been here since nine.', 'Will this take long? I’m on a meter.', 'I was told there’d be biscuits.', 'It’s all in order, I think.', 'My sister got hers done at Window 5.', 'Is it cold in here, or is it the tea?', 'I nearly didn’t come.', 'You’ve got a kind face. Has anybody said?', 'I’ve written it out twice, to be sure.', 'I mean it this year.', 'Is there a prize?', 'I did it for a bet.'] as const;

const SKINS = ['#f0c9a4', '#e0a77c', '#c68a5e', '#8d5a3b', '#f3d5b8'] as const;
const TONES = ['#4a3428', '#22262b', '#c4602c', '#e0b04c', '#7a4a26'] as const;
const COATS = ['#3f6f7d', '#c9503f', '#7b5a86', '#d8a531', '#4f7a4c', '#a5653c', '#3d8f86'] as const;
const HAIR = ['short', 'side', 'bald', 'bun', 'curls', 'bob', 'waves', 'long', 'tuft'] as const;

type Dice = () => number;
const pick = <T>(from: readonly T[], dice: Dice): T => from[Math.min(from.length - 1, Math.floor(dice() * from.length))]!;

export function anybody(who: string, dice: Dice): Look {
  const hair = pick(HAIR, dice);
  const bearded = (['short', 'side', 'bald', 'tuft'] as string[]).includes(hair) && dice() < 0.55;
  return {
    who,
    hair,
    skin: pick(SKINS, dice),
    tone: pick(TONES, dice),
    coat: pick(COATS, dice),
    old: dice() < 0.25,
    face: pick(['round', 'long', 'square', 'egg'] as const, dice),
    eyes: pick(['dots', 'wide', 'sleepy', 'happy', 'cross'] as const, dice),
    nose: pick(['button', 'long', 'round', 'hook'] as const, dice),
    mouth: pick(['smile', 'flat', 'grin', 'small', 'glum'] as const, dice),
    glasses: dice() < 0.4 ? pick(['round', 'wing', 'half'] as const, dice) : undefined,
    beard: bearded ? pick(['tash', 'walrus', 'full', 'long'] as const, dice) : undefined,
    wear: pick(['tie', 'collar', 'beads', 'bow', 'apron', 'plain'] as const, dice),
  };
}

/** The next in the queue. Not quite half of them are in order, and the rest break exactly one regulation. */
export function next(count: number, dice: Dice = Math.random): Applicant {
  const fault = dice() < 0.42 ? null : (Math.min(9, 1 + Math.floor(dice() * 9)) as RuleId);
  const name = `${pick(FIRST, dice)} ${pick(LAST, dice)}`;
  const look = anybody(`queue-${count}`, dice);
  const born = `${1 + Math.floor(dice() * 28)} ${pick(['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], dice)}`;
  const wish = pick(fault === 7 ? WISHES.filter((each) => each.with) : WISHES, dice);
  const other = pick(WISHES.filter((each) => each !== wish && each.with !== (wish.with ?? 'nothing')), dice);
  let someone = name;
  while (someone === name) someone = `${pick(FIRST, dice)} ${fault === 2 && dice() < 0.5 ? name.split(' ')[1]! : pick(LAST, dice)}`;
  // Two at once are always things to take up, so there's no arguing about the stamp.
  const two = fault === 9 ? pick(CLASHES, dice) : fault === null && dice() < 0.2 ? pick(PAIRS, dice) : null;
  const gives = !two && fault !== 3 && !!wish.gives;
  // Anybody in order might be carrying something that's nothing to do with it.
  const holds = fault === 7 ? wish.with : dice() < 0.2 && !two && fault !== 3 ? other.with : undefined;
  // Last year's was something else, unless that's what's wrong with it.
  const before = two ? pick(WISHES.filter(({ line }) => !two.includes(line)), dice) : other;
  const right = gives ? 'sixpence' : 'shilling';
  return applicant({
    id: `queue-${count}`,
    name,
    job: pick(JOBS, dice),
    look: { ...look, holds },
    born,
    hand: pick(['neat', 'loopy', 'scrawl'] as readonly Hand[], dice),
    lines: two ?? (fault === 3 ? pick(OTHERS, dice) : fault === 4 ? wish.vague : wish.line),
    late: fault === 1 ? pick([-1, -1, 1, -10, 10], dice) : 0,
    signed: fault === 2 ? (dice() < 0.5 ? null : someone) : name,
    card: fault === 5 ? pick([null, { name: someone, born, look }, { look: anybody(`photo-${count}`, dice) }], dice) : { look },
    duty: fault === 8 ? (gives ? 'shilling' : 'sixpence') : right,
    record: { line: fault === 6 ? wish.again : before.line, how: pick(['Kept.', 'Kept, nearly.', 'Broken, 1 January.', 'Broken, 3 January.', 'Broken, by lunch.'], dice) },
    truth: { others: fault === 3, vague: fault === 4, again: fault === 6, caught: fault === 7, clash: fault === 9, gives },
    says: pick(SAYS, dice),
  });
}
