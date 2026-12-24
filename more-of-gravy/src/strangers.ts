import type { CardId } from './cards';

/** What comes of a meeting in the street. */
export interface Outcome {
  readonly relight?: number;
  readonly burn?: number;
  readonly longer?: number;
  readonly card?: CardId;
  /** Practise this many cards, picked by luck. */
  readonly practise?: number;
  /** Lose this many of your plainest cards. */
  readonly lose?: number;
  readonly keepsake?: true;
}

export interface Choice {
  readonly say: string;
  readonly gives: Outcome;
  readonly then: string;
}

export interface Stranger {
  readonly name: string;
  readonly about: string;
  readonly choices: readonly [Choice, Choice];
}

const LIST = {
  turkey: {
    name: 'A boy with a turkey',
    about: 'It’s the prize turkey, twice the size of the boy. He’s wearing it more than carrying it. “Is it Christmas Day yet?” says the turkey, muffled.',
    choices: [
      { say: 'Carry the legs', gives: { relight: 14 }, then: 'You can’t lift a thing, being dead, but you walk alongside and hum. The boy says it’s much lighter. Your candle burns higher.' },
      { say: 'Ask what day it is', gives: { card: 'goose' }, then: '“Why, it’s CHRISTMAS EVE,” he says, and is so pleased to be asked that he gives you the spare goose.' },
    ],
  },
  singers: {
    name: 'Carol singers, one short',
    about: 'Their bass has a cold. They look at you, then through you, then at each other. You do have a very low moan.',
    choices: [
      { say: 'Sing', gives: { card: 'carols' }, then: 'You come in late, on the wrong verse, from under the pavement. It’s the best they’ve ever sounded.' },
      { say: 'Only listen', gives: { relight: 10 }, then: 'You stand at the back until the end of the one about the holly. Nobody asks you to move on.' },
    ],
  },
  headless: {
    name: 'A headless horseman, lost',
    about: 'He’s been round this square nine times. He’d ask the way, but. He’d look at the sign, but.',
    choices: [
      { say: 'Draw a map on his palm', gives: { practise: 1 }, then: 'He grips your shoulder, and then he shows you, very patiently, how to do one of your own tricks properly.' },
      { say: 'Swap a trick with him', gives: { card: 'howl', burn: 5 }, then: 'He teaches you the howl. You’ll never know where it comes out. The wind of it costs you some candle.' },
    ],
  },
  gentlemen: {
    name: 'Two portly gentlemen',
    about: '“At this festive season of the year, Mr Marley,” says one, and stops, because he remembers how that went last time, and that you’re dead.',
    choices: [
      { say: 'Put me down for everything', gives: { lose: 2 }, then: 'You turn out your pockets. Some things you’d been carrying for years are gone, and you can’t think why you kept them.' },
      { say: 'Ask to be anonymous', gives: { relight: 6, longer: 4 }, then: '“You wish to be anonymous?” “I wish to be left a light on.” They think it’s the best joke they’ve heard all year, and they leave you a candle-end.' },
    ],
  },
  dog: {
    name: 'A blind man’s dog',
    about: 'When the misers go past, this dog pulls its master into doorways. It looks at you for some time. Then it sits on your foot, and so on the pavement.',
    choices: [
      { say: 'Stay a while', gives: { relight: 12 }, then: 'It’s the first thing that’s sat with you in seven years. You’re late for the next house, and you don’t mind.' },
      { say: 'Learn the look', gives: { card: 'silence' }, then: 'It says nothing, with its whole face, until you feel you ought to give something back. You make a note of how it’s done.' },
    ],
  },
  fountain: {
    name: 'A frozen fountain',
    about: 'You haven’t got a reflection, as a rule. There’s one in the ice, though. It’s about nine years old, and it’s waiting for you to go first.',
    choices: [
      { say: 'Pull a face', gives: { practise: 2, burn: 8 }, then: 'It pulls a better one. This goes on for some time. You’ve got a lot less candle, and a lot more faces.' },
      { say: 'Say sorry', gives: { card: 'word', practise: 1 }, then: 'It thinks about it. Then it breathes on the ice from the other side, and writes: ALL RIGHT.' },
    ],
  },
  lamplighter: {
    name: 'The lamplighter’s ladder',
    about: 'The lamplighter has dressed the lamp-post with holly, and gone home. The ladder’s still here, and the flame’s right up there, and nobody’s looking.',
    choices: [
      { say: 'Borrow a light', gives: { relight: 20, card: 'humbug' }, then: 'Your candle roars. Somewhere above you a window opens, and somebody says exactly what you’d expect.' },
      { say: 'Hold the ladder', gives: { longer: 6 }, then: 'There’s nobody on it. You hold it anyway, in case. In the morning there’ll be a very long candle on your grave, and no note.' },
    ],
  },
  stall: {
    name: 'A toy stall, shutting up',
    about: 'The last toy on the stall is broken. The stallholder’s been trying to give it away since six. “Nobody wants it, it’s a bit odd,” she says, and then sees you.',
    choices: [
      { say: 'Take it', gives: { keepsake: true, burn: 10 }, then: 'You carry it off under your arm, where most people keep their ribs. It’s a cold walk, but you’ve got company.' },
      { say: 'Help her pack', gives: { lose: 1, relight: 6 }, then: 'It turns out that you’re good at folding. You leave one of your old things in with the rags, and feel lighter.' },
    ],
  },
} as const satisfies Record<string, Stranger>;

export type StrangerId = keyof typeof LIST;
export const STRANGERS: Readonly<Record<StrangerId, Stranger>> = LIST;
export const STRANGER_IDS = Object.keys(LIST) as StrangerId[];
export const isStranger = (id: unknown): id is StrangerId => typeof id === 'string' && Object.hasOwn(LIST, id);
