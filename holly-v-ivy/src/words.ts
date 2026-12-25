import type { Gift, Side } from './rules';
import type { Quirk } from './wall';

export interface Verse {
  readonly id: string;
  readonly gift: Gift;
  readonly lines: readonly [string, string];
  /** What it’s called on a button. */
  readonly name: string;
}
/** The holly’s own, in the order they’re sung. They’re in the carol already. */
export const HOLLYS: readonly Verse[] = [
  { id: 'blossom', gift: 'far', name: 'Blossom', lines: ['The holly bears a blossom,', 'as white as the lily flower'] },
  { id: 'berry', gift: 'turn', name: 'Berry', lines: ['The holly bears a berry,', 'as red as any blood'] },
  { id: 'prickle', gift: 'shut', name: 'Prickle', lines: ['The holly bears a prickle,', 'as sharp as any thorn'] },
  { id: 'bark', gift: 'keep', name: 'Bark', lines: ['The holly bears a bark,', 'as bitter as any gall'] },
];
/** The ivy’s, which aren’t yet. */
export const IVYS: readonly Verse[] = [
  { id: 'tendril', gift: 'line', name: 'Tendril', lines: ['The ivy bears a tendril, as long as any queue,', 'And if you stop to look at it, it starts to climb you too.'] },
  { id: 'grudge', gift: 'more', name: 'Grudge', lines: ['The ivy bears no grudges, as everybody knows,', 'But if you cut it back in March, by June it’s up your nose.'] },
  { id: 'seed', gift: 'far', name: 'Berry', lines: ['The ivy bears a berry, as black as any boot,', 'And pigeons take it miles away, and that’s where it takes root.'] },
  { id: 'fondness', gift: 'turn', name: 'Fondness', lines: ['The ivy bears a fondness, as warm as any shawl,', 'And wraps around its neighbours till they can’t be seen at all.'] },
  { id: 'root', gift: 'keep', name: 'Root', lines: ['The ivy bears a little root, as fine as any thread,', 'It’s holding up the chapel wall, whatever you have read.'] },
  { id: 'shadow', gift: 'shut', name: 'Shadow', lines: ['The ivy bears a shadow, as deep as any well,', 'And what was growing under it is difficult to tell.'] },
];
export const verse = (id: string): Verse => [...IVYS, ...HOLLYS].find((each) => each.id === id)!;
/** What there is to choose from for each verse. The last is whatever’s been left out. */
export function offered(written: readonly string[]): readonly Verse[] {
  if (written.length >= 4) return [];
  return written.length < 3 ? IVYS.slice(written.length * 2, written.length * 2 + 2) : IVYS.filter(({ id }) => !written.includes(id));
}
/** How the rest of the holly’s verses go, and have for a few hundred years. */
export const RESTS: Readonly<Record<string, string>> = {
  blossom: 'And Mary bore sweet Jesus Christ, to be our sweet saviour.',
  berry: 'And Mary bore sweet Jesus Christ, to do poor sinners good.',
  prickle: 'And Mary bore sweet Jesus Christ, on Christmas Day in the morn.',
  bark: 'And Mary bore sweet Jesus Christ, for to redeem us all.',
};
export const FIRST = ['The holly and the ivy, when they are both full grown,', 'Of all the trees that are in the wood, the holly bears the crown.'] as const;
export const CHORUS = 'Oh, the rising of the sun and the running of the deer, the playing of the merry organ, sweet singing in the choir.';
export const DOES: Readonly<Record<Gift, string>> = {
  line: 'Grow up to three leaves in a straight line.',
  more: 'Grow two more leaves this turn.',
  far: 'Grow a leaf anywhere there’s room.',
  turn: 'Turn one of theirs that’s touching yours.',
  keep: 'Grow a leaf that nothing can turn, eat or shake off.',
  shut: 'Grow a leaf. They can’t grow next to it on their next turn.',
};
export const HOW: Readonly<Record<Gift, string>> = {
  line: 'Tendril: choose where it gets to.',
  more: '',
  far: 'Choose anywhere there’s room.',
  turn: 'Choose one of theirs that’s touching yours.',
  keep: 'Choose where to put a leaf that can’t be turned.',
  shut: 'Choose where to grow. They won’t be able to follow.',
};

export interface Hearing {
  readonly name: string;
  /** The line of the carol it’s about. */
  readonly line: string;
  readonly wren: string;
  readonly holly: string;
  /** Whatever’s different about this wall. */
  readonly rule: string;
  readonly won: string;
  readonly lost: string;
}
export const HEARINGS: readonly Hearing[] = [
  {
    name: 'The Lychgate',
    line: 'The holly and the ivy',
    wren: 'The court will settle this the old way. You’ll both grow up a building, and whoever has more of its windows at the end has the right of it.',
    holly: 'Hello. I’m so sorry about all this. I didn’t write it, you know.',
    rule: '',
    won: 'Oh, well done. Am I meant to be upset? I’ll go and stand over there and work it out.',
    lost: 'I don’t think I was supposed to win that. Shall we have another go?',
  },
  {
    name: 'The Rising Sun',
    line: 'Oh, the rising of the sun',
    wren: 'The Rising Sun is a public house. The court will be staying outside.',
    holly: 'I’ve got a blossom now. It’s as white as the lily flower. I’ve never met a lily.',
    rule: 'The sun moves along the wall, a strip a round. The first time you grow in it each turn is free.',
    won: 'You put your arms round things so nicely. I just stand there and hurt people.',
    lost: 'I think I had the sun in your eyes. Sorry.',
  },
  {
    name: 'The Running Deer',
    line: 'And the running of the deer',
    wren: 'The Running Deer is also a public house. The deer are real.',
    holly: 'My berry’s as red as any blood. That’s not me saying it. I’d have gone with tomato.',
    rule: 'Every third round, deer eat everything on the bottom row. They come up to three times.',
    won: 'They ate some of me too, if that helps. They didn’t look happy about it.',
    lost: 'They do prefer you. I think it’s meant as a compliment.',
  },
  {
    name: 'The Organ Loft',
    line: 'The playing of the merry organ',
    wren: 'The organist has asked the court to say that it’s merry.',
    holly: 'My prickle’s as sharp as any thorn. People sing that one and then look at me.',
    rule: 'Every third round, the organ plays. Any leaf touching fewer than two of its own is shaken off. It plays up to three times.',
    won: 'I felt that last note in my bark.',
    lost: 'I’m quite stiff. It’s the only reason I stayed on.',
  },
  {
    name: 'The Choir',
    line: 'Sweet singing in the choir',
    wren: 'There will be sweet singing from the windows. The public gallery is asked not to join in.',
    holly: 'My bark’s as bitter as any gall. Somebody must have tasted it. I think about them a lot.',
    rule: 'One window sings each round. Whoever has it when the round ends gets a point there and then.',
    won: 'They sang a bit of yours just then, did you hear? They’ve started learning it.',
    lost: 'They only sang mine because they know it. They’ll pick yours up.',
  },
  {
    name: 'The Crown',
    line: 'The holly bears the crown',
    wren: '“Of all the trees that are in the wood, the holly bears the crown.” That’s the line in dispute, and this is the building.',
    holly: 'Good luck. I mean it. I’ve had that crown for hundreds of years and it gives me a headache.',
    rule: 'The big window at the top is worth three.',
    won: 'Oh, thank goodness.',
    lost: 'It’s still me, then. Could you try again? Please?',
  },
];
export const OPEN: Readonly<Record<Quirk, string>> = {
  none: '',
  sun: HEARINGS[1]!.rule,
  deer: HEARINGS[2]!.rule,
  organ: HEARINGS[3]!.rule,
  choir: HEARINGS[4]!.rule,
  crown: HEARINGS[5]!.rule,
  mistletoe: 'After every round, mistletoe takes a place that nobody’s using. It isn’t on anybody’s side.',
};

export type Verdict = 'take' | 'share' | 'leave';
export const VERDICTS: Readonly<Record<Verdict, { readonly name: string; readonly lines: readonly [string, string]; readonly holly: string }>> = {
  take: { name: 'Take it', lines: ['Of everything that’s up a tree,', 'the ivy wears the crown.'], holly: 'It suits you. You’ve got the leaves for it. Oh, that’s much better, I can feel my ears.' },
  share: { name: 'Share it', lines: ['The holly and the ivy now', 'take turns to wear the crown.'], holly: 'Really? Could I do weekdays? I’m not at my best at weekends.' },
  leave: { name: 'Leave it with the holly', lines: ['Of all the trees that are in the wood, the holly bears the crown,', 'And the ivy’s up there with it, and it isn’t coming down.'], holly: 'You’re stopping up here, though? Good. It’s much nicer with somebody to talk to.' },
};
export const ORDER = {
  first: 'Judgment for the ivy. The carol will be sung with the ivy in it. All of it, every year, by everybody, including the quiet ones at the back.',
  tree: 'There’s one difficulty. “Of all the trees that are in the wood.” The ivy isn’t a tree. The court had hoped nobody would bring it up.',
  holly: 'You can have the crown if you’d like it. Or we could sort something out. I don’t mind. I’d just like you to be in the song.',
};
export const LETTER = ['To the court.', 'I have now been through the whole carol twice, and I’m not in it anywhere. Please send me the forms.', 'Yours, from over the door,', 'The Mistletoe'] as const;

/** What the holly says when something happens to it, or because of it. */
export const REMARKS: Readonly<Record<'turned' | 'turning' | 'ahead' | 'behind' | 'gift' | 'quiet', readonly string[]>> = {
  turned: ['Oh! That was me.', 'I didn’t feel a thing. That’s a lie, I felt all of it.', 'That’s fine. I’ve got more.', 'You’re very good at this.'],
  turning: ['Sorry. Sorry. I’m just growing.', 'Did I get you? I’m so sorry.', 'That looked sore.', 'I’m trying to do it gently.'],
  ahead: ['I think I’m winning. I don’t like it.', 'You can have one of my windows if you want.', 'Are you letting me?'],
  behind: ['This is going well for you, isn’t it?', 'It looks better on you, that window.', 'I’d clap, but, you know.'],
  gift: ['It’s only what it says in the song.', 'That’s from one of my verses. I’ve got four. Sorry.'],
  quiet: ['Your turn, I think.', 'It’s a lovely wall.', 'Is it cold, or is that just me?', 'I like your veins.', 'Take as long as you like. I’m evergreen.'],
};
export const PLANT: Readonly<Record<Side, string>> = { ivy: 'Ivy', holly: 'Holly' };
