import type { Caught } from './rules';

/** What is said when somebody notices. */
const CAUGHT = {
  cat: [
    'Duchess has you by the hat. She isn’t cross. She’d just like to look at you, all night.',
    'Two green eyes, and you’re in both of them.',
    'Duchess puts one paw on your tail and goes back to sleep. That’s that, then.',
  ],
  sister: ['That wasn’t Duchess. That was her sister, who has no manners at all.', 'The dark one got you. She’d like it known that she got there first.'],
  child: [
    '“MUM! There’s a MOUSE! And it’s got a HAT!”',
    'Caught in the torch. You’re to be called Kevin, and to live in a shoebox.',
    '“Are you Father Christmas?” Well. How do you answer that?',
  ],
  sweeper: ['Colin has swept you up. He’s very sorry, and he’ll be emptied on Thursday.', 'It’s dark inside Colin, but there’s a good deal of fluff.', 'Colin says sorry. Colin always says sorry.'],
  santa: ['“Ho ho… hello?” All this time he thought he was the only one.', 'He’s seen you. He’s seen the hat. He’s gone a bit quiet.'],
} as const;

const pick = (lines: readonly string[], number: number): string => lines[number % lines.length]!;

export function caughtLine({ by, which }: Caught, times: number): string {
  return pick(CAUGHT[by === 'cat' && which > 0 ? 'sister' : by], times);
}

const WAYS = ['up', 'right', 'down', 'left'] as const;
export const wayName = (action: number): string => WAYS[action] ?? '';

/** How a room went. */
export function finished(steps: number, best: number, cheese: boolean, wasBest: number | null): string {
  if (steps <= best) return `Home in ${steps} steps, and nobody alive could do it in fewer.${cheese ? ' With cheese.' : ''}`;
  const record = wasBest !== null && steps < wasBest ? ' That’s your best yet.' : '';
  return `Home in ${steps} steps, and nobody stirred.${record}${cheese ? ' The cheese was very good.' : ''}`;
}
