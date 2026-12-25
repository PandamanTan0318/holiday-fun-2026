/** Everything anybody says that isn’t about them. Nobody ever uses your name. */
export const YEARS = ['The first year', 'The year of the paper hats', 'The year everybody had their hair done', 'The year the lights went', 'The year of the masks', 'The year everybody came'] as const;
export const ABOUT = [
  'Four people, and they all seem to know you. Names are only said once, so listen.',
  'Three more this time, and Desmond’s bought a box of paper hats.',
  'You’d learnt all of that hair, as well.',
  'It’s an old house. The fuse box doesn’t like Christmas lights and a kettle.',
  'Moira’s idea. She says it adds mystery. It does.',
  'Eighteen people in one front room. It’s much too late to ask.',
] as const;

export const GREETINGS = [
  'There you are!', 'Well, look who it is!', 'It’s you!', 'Hello, you!', 'I was hoping you’d be here!', 'Oh, it’s been ages!', 'I said to them, I said, you’d come.', 'My favourite person!', 'You haven’t changed a bit!',
  'Come here, you!', 'Aha! The very person.', 'I’ve been looking for you everywhere!', 'Remember me?', 'You look well!',
] as const;
export const DARK = ['Who’s that? Is that you?', 'I’d know that breathing anywhere!', 'Ow. Sorry. Is that you?', 'Has anybody got a match? Oh, hello, it’s you!'] as const;
export const MASKED = ['You’ll never guess!', 'Bet you don’t know who I am!', 'It’s a masked ball, darling. Guess.', 'Boo! Go on, then, who is it?'] as const;
export const BACKS = ['Hang on, I’ve dropped a peanut. Is that you?', 'I can see you in the window! Hello!', 'Don’t move, I’m carrying dip.'] as const;
export const RIGHT = ['You remembered!', 'That’s me!', 'Oh, you’re good.', 'You always remember. I don’t know how you do it.', 'Yes! Give us a hug.', 'And they say manners are dead.', 'Ha! Every time.', 'Aw. Nobody else has got that all night.'] as const;
/** `#` is what you said, and `@` is who they are. */
export const WRONG = [
  '“#”? It’s @. It’s always been @.', 'No, I’m @. Do I look like a #?', '@. It’s fine. It’s fine! It’s @.', 'Who’s #? I’m @. Is # here?', '@! We went to Wales together!', 'I’ll be # if you like. But I’m @.',
  'My mother’s called #. I’m @.', 'It’s @. I sent you a card. It had @ in it.',
] as const;
export const NOBODY = ['There isn’t a #. There’s never been a #. I’m @.', '#? No # has ever set foot in this house. @.'] as const;
export const LATE = ['You’ve gone very quiet. It’s @.', 'Don’t strain yourself. It’s @.', 'I’ll tell you, shall I? @.', 'You can’t remember, can you? @. Rhymes with nothing.'] as const;
export const NOT_MINE = ['The what? You’re thinking of somebody else.', 'I haven’t got one of those.', 'I’m going to pretend you didn’t say that.', 'Is that what people say about me?', 'No idea. Lovely vol-au-vents, though.'] as const;
export const CRISPS = ['You go and see about some crisps.', 'You remember something you’ve left in the kitchen. It’s you.', 'You point at the window and leave.'] as const;

export const ITEMS = ['this sausage roll', 'the last mince pie', 'this vol-au-vent', 'a clean glass', 'their coat', 'this cheese straw', 'a napkin', 'the good dip'] as const;
export const THANKS = ['For me? You shouldn’t have.', 'Oh, lovely. Is it warm?', 'I’d been wondering where that was.', 'You’re an angel.'] as const;
export const MISTAKES = ['I didn’t order this. I’m @.', '@ never says no to anything. But it wasn’t for me, was it?', 'Ooh! I’m not #, though. I’m @.'] as const;

export interface Awkward {
  readonly who: string;
  readonly says: string;
  readonly replies: readonly (readonly [say: string, back: string])[];
}
/** They’ve got the same problem. One of these a year, after the first. */
export const AWKWARD: readonly (Awkward | null)[] = [
  null,
  { who: 'colin', says: 'I was going to send you a card. Remind me, how are you spelling it these days?', replies: [['“The usual way”', 'Ah. The usual way. Good. Yes. I’ll… do that.'], ['“With a silent one”', 'Oh, I know. I’ve never once heard it.'], ['“Have you tried the dip?”', 'I have! Phew. I mean, yum.']] },
  { who: 'joan', says: 'Have you two met? This is Winston. And Winston, this is… Go on, you say it.', replies: [['“Oh, we go way back”', 'Winston says he can neither confirm nor deny it.'], ['“No, you say it. You’re the writer”', 'I’m between drafts.'], ['“Is that my phone?”', 'It must be. I’ll get it. No, you get it. No, let’s both go.']] },
  { who: 'desmond', says: 'We were just talking about you, in the dark. I was telling Jean all about… you. All good things.', replies: [['“What did you say?”', 'That you’re tall. Are you tall? I’ve got my reading glasses on.'], ['“What did Jean say?”', 'She said, “Who?” She’s a one.'], ['“Is that your hand?”', 'It’s a sausage roll. Shake it anyway.']] },
  { who: 'gwendolyn', says: 'Darling, you’re in my little book. Now, what would I have put you under?', replies: [['“Under F, for friend”', 'There’s a Frank here, and a florist. Which are you?'], ['“Under the table, usually”', 'Ha! Then you’re next to Desmond.'], ['“W”', 'For wonderful! Or Wednesday. No, that’s the bins.']] },
  { who: 'kit', says: 'Pip and me have got a bet on about which of us knows your name.', replies: [['“Who won?”', 'Nobody. We’ve both got to eat a candle.'], ['“What’s your guess?”', 'Is it Kit? I’d remember, if it was Kit.'], ['“You do know it, though?”', 'Course! It’s on the tip of Pip’s tongue.']] },
];
/** Moira, seeing you out. */
export const GOODBYES = [
  '“Same time next year?” says Moira. “You know where we are, um. You!”',
  '“It’s so nice that you always come,” says Moira. “We were only saying. Weren’t we? What’s-the-word always comes.”',
  '“I’ve finally put you in the address book,” says Moira. “Under Y.”',
  '“You brought a torch!” says Moira. “I’ve put ‘thank Torch’ on my hand.”',
  '“Do you know,” says Moira, “Colin thought you came with Desmond. And Desmond thought you were from the gas board.”',
] as const;

export interface Line {
  readonly who: string;
  readonly mood: 'beam' | 'calm' | 'fixed' | 'worry' | 'gasp' | 'hurt';
  readonly says: string;
}
export const KNOCK: readonly Line[] = [
  { who: 'moira', mood: 'gasp', says: 'Was that the door? But everybody’s here.' },
  { who: 'quentin', mood: 'worry', says: 'Hello? Sorry. Happy New Year. I’m Quentin, from number 6, over the road. Has anybody here had an invitation? A round one, on a string?' },
  { who: 'quentin', mood: 'calm', says: 'Only I sent one out six years ago, and I’ve done a quiche every year since, and nobody’s ever come.' },
];
export const CONFESSIONS: readonly Line[] = [
  { who: 'moira', mood: 'fixed', says: 'So you’re not… I mean, we’ve always… Who did you come with?' },
  { who: 'colin', mood: 'worry', says: 'I thought they were with Desmond.' },
  { who: 'desmond', mood: 'worry', says: 'I thought they were from the gas board. I let them look at the meter.' },
  { who: 'jean', mood: 'gasp', says: 'You mean none of us has the faintest idea who this is?' },
  { who: 'winston', mood: 'calm', says: 'I knew. I didn’t like to say. It was the first thing I ever found out by myself.' },
  { who: 'ingrid', mood: 'calm', says: 'This person has come for six years. They asked about my quiet.' },
  { who: 'tunde', mood: 'beam', says: 'They ask after Doreen!' },
  { who: 'priya', mood: 'beam', says: 'Nobody asks about the trombone. Nobody.' },
  { who: 'bob', mood: 'calm', says: 'Asked how I was.' },
  { who: 'moira', mood: 'worry', says: 'You learnt all our names, and we never even learnt yours. Oh, I could cry. I’m going to. Go on, love. It’s very late to ask. What is it?' },
];
/** `*` is you. */
export const AFTER: readonly Line[] = [
  { who: 'moira', mood: 'beam', says: '*! Of course it is. You look like a *. Doesn’t she look like a *? Doesn’t he? Don’t they?' },
  { who: 'joan', mood: 'beam', says: '*. That’s good. That’s going in the book.' },
  { who: 'maura', mood: 'calm', says: 'Hello, *. I’ll be honest, I only came tonight. But I’m very moved.' },
  { who: 'quentin', mood: 'beam', says: 'Hello, *. I’ve brought the quiche. Is there room for one more?' },
];
export const LYRICS = ['Should auld acquaintance be forgot,', 'and never brought to mind?', 'Should auld acquaintance be forgot,', 'and days of auld lang syne?', 'For auld lang syne, my dear,', 'for auld lang syne,', 'we’ll take a cup of kindness yet,', 'for auld lang syne.'] as const;
