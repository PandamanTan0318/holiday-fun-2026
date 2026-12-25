/** The Little Drenching Bugle, which was there. */
import { applause, gasps } from './crowd';
import { REQUESTS } from './requests';
import { mainly, POTS, type Shell } from './shells';
import { inOrder, shellOf, STEPS, type Show } from './show';

export interface Story {
  readonly headline: string;
  readonly under: string;
  readonly text: readonly string[];
}

const count = (many: number, thing: string): string => `${many} ${thing}${many === 1 ? '' : 's'}`;
const pick = <T>(from: readonly T[], by: number): T => from[Math.abs(by) % from.length]!;

export function report(show: Show): Story {
  const cues = inOrder(show.cues);
  const shells = cues.map(({ shell }) => shellOf(show, shell)).filter((shell): shell is Shell => !!shell);
  if (!cues.length) {
    return {
      headline: 'Town looks up',
      under: 'Nothing there',
      text: ['Six hundred people stood on the quay last night and looked at the sky. It was a nice sky. The band played all of Auld Lang Syne and nobody let anything off.', 'Several people said it was the best one yet, and that they’d heard every word of the conversation behind them.'],
    };
  }
  const used = new Map<string, number>();
  for (const { shell } of cues) used.set(shell, (used.get(shell) ?? 0) + 1);
  const [favourite, times] = [...used].sort((a, b) => b[1] - a[1])[0]!;
  const top = shellOf(show, favourite)!;
  const colours = new Map<number, number>();
  for (const shell of shells) colours.set(mainly(shell), (colours.get(mainly(shell)) ?? 0) + 1);
  const [colour, most] = [...colours].sort((a, b) => b[1] - a[1])[0]!;
  const low = cues.filter(({ y }) => y < 0.12).length;
  const left = cues.filter(({ x }) => x < 0.4).length / cues.length;
  const right = cues.filter(({ x }) => x > 0.6).length / cues.length;
  const loudest = [...gasps(show)].sort((a, b) => b.loud - a.loud)[0]!;
  const gap = cues.reduce((best, { at }, i) => Math.max(best, at - (cues[i - 1]?.at ?? 0)), STEPS - cues.at(-1)!.at);
  const early = STEPS - cues.at(-1)!.at === gap;
  const claps = applause(show);
  const seed = cues.length * 7 + favourite.length;

  let headline: string;
  let under: string;
  if (low >= 4) [headline, under] = ['Mayor’s hat found in harbour', `${count(low, 'firework')} went off at about head height`];
  else if (cues.length >= 100) [headline, under] = ['Night cancelled', `${cues.length} fireworks in forty seconds. Hens laying at 1 a.m.`];
  else if (used.size === 1 && cues.length > 3) [headline, under] = [`“${top.name}”, says firework`, `And again. ${times} times`];
  else if (cues.length <= 3) [headline, under] = [`${['', 'A firework', 'Two fireworks', 'Three fireworks'][cues.length]} let off`, 'Town goes home, to be on the safe side'];
  else if (most === shells.length && cues.length > 5) [headline, under] = [`Everything ${POTS[colour]!.name.toLowerCase()}`, 'Optician does good business'];
  else if (left > 0.75) [headline, under] = ['Town gets crick in neck', 'It was all at the lighthouse end'];
  else if (right > 0.75) [headline, under] = ['Town gets crick in neck', 'It was all at the pier end'];
  else if (gap > 48) [headline, under] = ['Is that it?', early ? 'Yes, as it turned out' : 'No, as it turned out'];
  else if (claps >= 60) [headline, under] = ['Oooooooh', 'Aaaaaaah. More inside'];
  else if (claps >= 34) [headline, under] = [pick(['Hats off to midnight', 'Sky still up, say experts', 'New Year arrives on time'], seed), 'Quay full, necks stiff, flasks empty'];
  else [headline, under] = [pick(['Bangs heard', 'Lights seen over harbour', 'Something in the sky'], seed), 'Residents pleased, on the whole'];

  const text = [
    `${cues.length === 1 ? 'One firework went' : `${cues.length} fireworks went`} up over the harbour at midnight. The crowd’s loudest noise was “${loudest.word}”, ${loudest.loud >= 2 ? 'and it could be heard in Great Drenching, where they only had sparklers' : 'which our reporter had to lean in for'}.`,
    times > 3
      ? `“${top.name}” was let off ${times} times. ${times > 9 ? 'People had started to greet it by name.' : 'Nobody minded.'}`
      : used.size >= 7
        ? `No fewer than ${used.size} different sorts were used, which is believed to be all of them.`
        : `The one that people were still talking about at the bus stop was “${pick(shells, seed).name}”.`,
  ];
  if (low && low < 4) text.push('One or two were a little on the low side. If you’ve found a wig, it’s Mr Tench’s.');
  return { headline, under, text };
}

/** The requests, and how they went. */
export const letters = (show: Show): { readonly id: string; readonly from: string; readonly done: boolean; readonly text: string }[] =>
  REQUESTS.map(({ id, from, done, yes, no }) => ({ id, from, done: done(show), text: done(show) ? yes : no }));
