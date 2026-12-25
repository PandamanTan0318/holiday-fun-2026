import { LOST, nameOf, standIn, type Card, type Thing } from './pack';

const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);
const pick = <T>(all: readonly T[], n: number): T => all[n % all.length]!;
const PLAIN: Readonly<Record<Thing, string>> = { beermat: 'the beermat', ticket: 'the raffle ticket', jean: 'Auntie Jean', voucher: 'the carpet voucher', halves: 'the torn card', domino: 'the domino', biscuit: 'the biscuit', button: 'the button' };

/** What you can see it is. What it’s standing in for is up to you to remember. */
export function seen(card: Card, things: readonly Thing[]): string {
  const thing = standIn(card, things);
  return capital(thing ? PLAIN[thing] : nameOf(card));
}
export function wontGo(card: Card, top: Card, things: readonly Thing[]): string {
  const [one, two] = [standIn(card, things), standIn(top, things)];
  if (one) return `${capital(PLAIN[one])} won’t go on that. ${LOST[one].why}`;
  if (two) return `Not on ${PLAIN[two]}. ${LOST[two].why}`;
  return `${capital(nameOf(card))} won’t go on ${nameOf(top)}. One up or one down.`;
}
const RUNS: Readonly<Record<number, readonly string[]>> = {
  4: ['You’re off.', 'Here we go.', 'Keep going.'],
  6: ['Six! Mind my matches.', 'Now you’re getting it.', 'Look at you.'],
  8: ['Eight. I’ll be sat in the dark at this rate.', 'Eight! Have you been practising?'],
  10: ['Ten! Your grandad only ever got nine.', 'Ten. I’ll have to light the fire with a fork.'],
  13: ['Thirteen. That’s the whole box.', 'Thirteen! I’m writing that in the lid.'],
};
export const running = (run: number, n: number): string | null => (RUNS[run] ? pick(RUNS[run], n) : null);
export const odd = ({ kind }: Card): string => (kind === 'dog' ? 'Off he gets. Whatever you like on that.' : 'BANG. There. Now you can see the lot.');
export const JAMMY = 'Got it unstuck. Give it another go.';
const LOOKS = ['Well, I wouldn’t like to say. But I’m looking at it.', 'I’m saying nothing. Follow my eyes.', 'If it was me. And it isn’t.', 'Try that one. You didn’t hear it from me.'];
const TURNS = ['I’d turn one over.', 'Nothing there for you. Have another off the pack.'];
const LEAVE = 'You could. I’d leave those be, though, and turn one over.';
/** Whether to turn one over, and whether there’s anything else that could be done. */
export const hint = (turning: boolean, could: boolean, n: number): string => (turning && could ? LEAVE : pick(turning ? TURNS : LOOKS, n));
export const NO_WAY = 'I can’t see it coming out from here. Take a few back. I’ll look at the telly.';
export const STUCK = ['That’s us stuck. Take a few back, or I’ll deal again.', 'It’s not coming out, is it? Take a few back, if you want. I won’t look.'] as const;
const BACK = ['I didn’t see that.', 'See what?', 'I was looking at the dog.', 'What? I was winding my wool.', 'Your grandad did that. Thought I hadn’t noticed.'];
export const tookBack = (n: number): string => pick(BACK, n);
export const LAST_ONE = 'That’s the last of the pack. Make it count.';
export const matchesWon = (matches: number): string => (matches === 1 ? '1 match' : `${matches} matches`);
