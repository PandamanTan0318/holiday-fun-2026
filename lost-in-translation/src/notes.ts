import type { Word } from './tongue';

/** A drawing in the notebook, and the word that goes with it. The drawings are in cuts.ts. */
export interface Drawing {
  readonly word: Word;
  /** What it’s a drawing of, for anybody who can’t see it, and in pencil under the word. */
  readonly of: string;
}
export const PAGES: readonly (readonly Drawing[])[] = [
  [{ word: 'nowell', of: 'snow' }, { word: 'hey', of: 'look' }, { word: 'nonny', of: 'goat' }, { word: 'fa', of: 'no' }],
  [{ word: 'dong', of: 'shut' }, { word: 'pan', of: 'loaf' }, { word: 'tra', of: 'give' }, { word: 'pat', of: 'butter' }, { word: 'ding', of: 'open' }],
  [{ word: 'fum', of: 'fire' }, { word: 'ho', of: 'stuck' }, { word: 'wassail', of: 'cider' }, { word: 'la', of: 'song' }],
  [{ word: 'excelsis', of: 'oven' }, { word: 'lully', of: 'asleep' }, { word: 'gloria', of: 'goose' }, { word: 'in', of: 'in' }, { word: 'hosanna', of: 'potatoes' }, { word: 'lullay', of: 'child' }],
];
export const MEANS = Object.fromEntries(PAGES.flat().map(({ word, of }) => [word, of])) as Record<Word, string>;

/** Dr Pettigrew got one right. */
export const PETTIGREW: Readonly<Record<Word, string>> = {
  hey: 'A greeting.',
  nonny: 'Some sort of hat.',
  fa: 'An expression of joy.',
  nowell: 'Christmas, probably.',
  ding: 'A bell.',
  dong: 'The other bell.',
  pan: 'A small flute.',
  pat: 'The noise of a drum.',
  tra: 'Yet more joy.',
  ho: 'Laughter. They’re a jolly people.',
  la: 'Joy again. It’s relentless.',
  fum: 'Nobody knows. I asked, and was shown a fire.',
  wassail: 'Hello, but later in the evening.',
  lully: 'A French composer.',
  lullay: 'His wife.',
  gloria: 'A woman’s name. She seems popular.',
  hosanna: 'Her sister.',
  in: 'In. At last.',
  excelsis: 'Latin. Very moving.',
};

export interface Verse {
  readonly from: string;
  /** What the English sing, before they get to the bit they don’t understand. */
  readonly line: string;
  readonly refrain: string;
  readonly means: string;
  readonly aside: string;
  /** Notes for each word of the refrain, and how long to hold them, in beats. */
  readonly tune: readonly (readonly (readonly [note: number, beats: number])[])[];
}
const one = (...notes: [number, number][]): [number, number][][] => notes.map((note) => [note]);
export const VERSES: readonly Verse[] = [
  {
    from: 'The First Nowell',
    line: 'They lookèd up and saw a star, shining in the east beyond them far…',
    refrain: 'nowell nowell nowell nowell!',
    means: 'Snow! Snow! Snow! Snow!',
    aside: 'They were being told to look where they were going.',
    tune: [[[64, 0.5], [62, 0.5], [60, 1.5]], [[62, 0.5], [64, 0.5], [65, 0.5], [67, 2]], [[72, 0.5], [71, 0.5], [69, 2]], [[69, 1], [67, 2.5]]],
  },
  {
    from: 'Ding Dong! Merrily on High',
    line: 'Ding dong! verily the sky is riv’n with angels singing…',
    refrain: 'gloria~, hosanna in excelsis!',
    means: 'There’s a very big goose, and potatoes, in the oven!',
    aside: 'You’ll notice how long they hold the goose.',
    tune: [
      [[74, 0.75], [76, 0.25], [74, 0.25], [72, 0.25], [71, 0.5], [72, 0.75], [74, 0.25], [72, 0.25], [71, 0.25], [69, 0.5], [71, 0.75], [72, 0.25], [71, 0.25], [69, 0.25], [67, 0.5], [69, 0.5], [67, 0.5], [66, 0.5], [67, 1]],
      [[62, 0.5], [67, 0.5], [69, 0.5]],
      [[71, 0.5]],
      [[69, 0.5], [67, 1], [67, 1.5]],
    ],
  },
  {
    from: 'A song from Much Ado About Nothing',
    line: 'Be you blithe and bonny, converting all your sounds of woe into…',
    refrain: 'hey nonny nonny!',
    means: 'Look, two goats!',
    aside: 'It does take your mind off things.',
    tune: [[[72, 1]], [[71, 0.5], [69, 0.5]], [[67, 0.5], [65, 1.5]]],
  },
  {
    from: 'Patapan',
    line: 'Willie, take your little drum. Robin, bring your fife, and come…',
    refrain: 'pat pat pan!',
    means: 'Two butters and a loaf!',
    aside: 'It wasn’t a drum. It was a shopping list.',
    tune: [[[67, 0.5], [67, 0.5]], [[69, 0.5], [66, 0.5]], [[67, 2]]],
  },
  {
    from: 'Fum, Fum, Fum',
    line: 'On December five and twenty…',
    refrain: 'fum, fum, fum!',
    means: 'Fire! Fire! Fire!',
    aside: 'The village is very proud of its three braziers.',
    tune: one([72, 0.75], [71, 0.75], [69, 2]),
  },
  {
    from: 'Hey, Ho, Nobody at Home',
    line: 'Meat nor drink nor money have I none…',
    refrain: 'hey, ho!',
    means: 'Look, somebody’s stuck!',
    aside: 'Nobody was at home because everybody was out with the rope.',
    tune: one([62, 1.5], [60, 2]),
  },
  {
    from: 'The Coventry Carol',
    line: 'Thou little tiny child…',
    refrain: 'lully, lullay.',
    means: 'Asleep. The child’s asleep.',
    aside: 'We got that one right.',
    tune: [[[67, 1], [67, 1]], [[66, 1], [67, 2.5]]],
  },
  {
    from: 'Father Christmas, every year',
    line: 'From up on the roof…',
    refrain: 'ho ho ho!',
    means: 'There are three of us stuck in here!',
    aside: 'Next time, somebody should go up and look.',
    tune: one([55, 0.75], [55, 0.75], [52, 1.5]),
  },
  {
    from: 'Deck the Halls',
    line: 'Deck the halls with boughs of holly…',
    refrain: 'fa la la la la, la la la la!',
    means: 'No songs! Not one more! Not two! We’ve had eight!',
    aside: 'They’ve been asking us to stop since the sixteenth century. We thought it was the chorus.',
    tune: one([74, 0.5], [76, 0.5], [77, 0.5], [74, 0.5], [76, 1.5], [74, 0.5], [72, 1], [71, 1], [72, 2]),
  },
];
