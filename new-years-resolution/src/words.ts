import { SIZES } from './year';

export const BLURB = 'Everybody on the street’s made a resolution, and nobody’s being very clear about it. Tap a square to clear it up a bit, then say what you think it is. The sooner you know, the clearer the year.';

/** `*` is whoever it belongs to. */
export const OPENINGS = [
  'It’s perfectly clear to them.', 'That’s it. That’s the whole picture, they say.', 'They won’t say. They say it’s obvious.', 'They’ve told everybody. Nobody was listening.', 'It’s written down somewhere, in very small writing.',
  'They’d rather not go into detail.', 'They did describe it. They used their hands.', 'It’ll be clearer once they’ve started, they say.', 'You’re meant to stand further back.', 'They’ve drawn it, to help.', 'They’ve been vague since the summer.', 'It’s been a long year. They’ve only just thought of one.',
] as const;
export const TROUBLES = {
  fog: 'It’s foggy, so there’s no telling what colour anything is.',
  over: 'It’s been hung upside down. Nobody’s liked to say.',
  meddled: 'Somebody’s been at this one already. They only did the corner.',
} as const;
export const RIGHT = ['That’s the one!', 'Clear as day!', 'You’ve got it!', 'Exactly!', 'You can see it now, can’t you?'] as const;
export const SOONEST = ['From that? How?', 'That was four and a bit squares!', 'You didn’t even squint!', 'Who told you?'] as const;
/** `#` is what you said. */
export const WRONG = ['“#”? Now you say it, that would’ve been better.', '“#”? No. Have another look.', 'It isn’t “#”, but they’ve written that down for next year.', '“#”? That’s next door’s.'] as const;
export const MISSED = ['Don’t worry. They were surprised as well.', 'You were holding it at arm’s length.', 'To be fair, they’d forgotten what it was themselves.'] as const;

/** The year, by how clear it came out. */
export const VERDICTS: readonly string[] = [
  'It might have been a year. It might have been a flannel.', 'Something definitely happened. It was brown.', 'You could make out most of the bank holidays.', 'It was the sort of year you’d get on a very old phone.', 'You could tell it was a year, if you’d seen one before.',
  'Clear enough to know who to apologise to.', 'You could nearly read the small print.', 'It was as clear as a video of somebody else’s wedding.', 'People have had blurrier years, and enjoyed them.', 'It was a good, clear year. You could see right to the end of it.',
  'High definition. You could see everybody’s pores.', 'So clear that people kept walking into it.', 'Clearer than it really was, if anything.',
];
if (VERDICTS.length !== SIZES.length) throw new Error('A year with nothing said about it');

export interface Whole {
  readonly id: string;
  readonly title: string;
  readonly fakes: readonly string[];
  readonly says: string;
}
/** What all the small pictures make, seen from the end of the year. */
export const WHOLES: readonly Whole[] = [
  { id: 'you', title: 'Me, squinting', fakes: ['A baked potato', 'Uncle Desh, asleep', 'A surprised owl'], says: 'It’s you. You’ve been looking at everybody’s resolutions like that all year.' },
  { id: 'home', title: 'Our street', fakes: ['A box of chocolates', 'Some very straight teeth', 'A trip to the seaside'], says: 'It’s the street. Everybody on it was a bit of a blur by themselves.' },
  { id: 'midnight', title: 'The next one', fakes: ['A dropped pie', 'The moon, in a hat', 'A manhole cover'], says: 'It’s one minute to midnight again. Nobody’s kept a thing, and they’ve all thought of better ones.' },
];
