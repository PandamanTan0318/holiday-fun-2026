/** What the crowd makes of it. */
import { counts, type Shell } from './shells';
import { inOrder, shellOf, type Cue, type Show } from './show';

export interface Gasp {
  readonly at: number;
  /** From 0, for a cough, to 3. */
  readonly loud: number;
  readonly word: string;
}

const WORDS = [
  ['(cough)', 'Hm.', 'Seen it.', '(shuffling)', 'Is there a van?'],
  ['Ooh.', 'Aah.', 'Ooh!', 'That’s nice.', 'Mm!'],
  ['Oooh!', 'Aaah!', 'Look at that!', 'Oooooh!', 'Blimey.'],
  ['OOOOOH!', 'AAAAAH!', 'OH!', 'GOOD GRIEF!', 'OOOOOAAAH!'],
] as const;

/** How much of a gasp each half beat gets. People like a surprise, a big one, and not to be shown the same thing twice. */
export function gasps(show: Show): Gasp[] {
  const cues = inOrder(show.cues);
  const out: Gasp[] = [];
  const seen = new Map<string, number[]>();
  let last = -16;
  for (let i = 0; i < cues.length; ) {
    const { at } = cues[i]!;
    const together: Cue[] = [];
    while (cues[i]?.at === at) together.push(cues[i++]!);
    let worth = 0;
    for (const cue of together) {
      const shell = shellOf(show, cue.shell);
      if (!shell) continue;
      const before = (seen.get(cue.shell) ?? []).filter((then) => at - then < 48);
      const stars = shell.stars.length - counts(shell)[0]!;
      const grand = 0.55 + shell.size * 0.35 + Math.min(0.3, stars / 200) + (stars ? 0 : -9);
      worth += grand * 0.62 ** before.length * (together.indexOf(cue) ? 0.55 : 1);
      seen.set(cue.shell, [...before, at]);
    }
    // Waiting for it helps, up to a point.
    worth += Math.min(0.9, Math.max(0, at - last - 4) * 0.075);
    last = at;
    const loud = Math.max(0, Math.min(3, Math.floor(worth * 1.35)));
    out.push({ at, loud, word: WORDS[loud]![(at * 7 + together.length) % 5]! });
  }
  return out;
}
export const applause = (show: Show): number => gasps(show).reduce((sum, { loud }) => sum + loud, 0);

export const own = (shell: Shell | undefined): boolean => !!shell?.id.startsWith('own-');
