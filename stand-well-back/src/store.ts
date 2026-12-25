import { KEPT_MOST, NAME_MOST, SLOTS, type Shell } from './shells';
import { applause } from './crowd';
import { fromText, NOTHING, toText, type Show } from './show';

export const SHOW_AS = 'stand-well-back:show';
export const SPARE_AS = 'stand-well-back:spare';
export const BEST_AS = 'stand-well-back:best';
export const SOUND_AS = 'stand-well-back:sound';

/** Shells that aren't in the show yet would be left out of a link, so they're kept separately. */
export function spareToText(own: readonly Shell[]): string {
  return JSON.stringify(own);
}
export function readShow(show: string | null, spare: string | null): Show {
  const saved = fromText(show ?? '');
  let own: Shell[] = [];
  try {
    const list: unknown = JSON.parse(spare ?? '[]');
    if (Array.isArray(list)) own = list.filter(isShell).filter((shell, i, all) => all.findIndex(({ id }) => id === shell.id) === i).slice(0, KEPT_MOST);
  } catch {
    // Then there aren't any.
  }
  if (!saved) return own.length ? { ...NOTHING, own } : NOTHING;
  // The text numbers the ones it uses afresh, so they're matched up again by what they are.
  const names = new Map<string, string>();
  const same = (a: Shell, b: Shell): boolean => a.name === b.name && a.round === b.round && a.size === b.size && a.stars.join() === b.stars.join();
  for (const shell of saved.own) {
    const mine = own.find((each) => same(each, shell));
    if (mine) names.set(shell.id, mine.id);
    else {
      const id = freeId(own);
      own.push({ ...shell, id });
      names.set(shell.id, id);
    }
  }
  return { cues: saved.cues.map((cue) => ({ ...cue, shell: names.get(cue.shell) ?? cue.shell })), own };
}
export function freeId(own: readonly Shell[]): string {
  let n = 0;
  while (own.some(({ id }) => id === `own-${n}`)) n++;
  return `own-${n}`;
}
function isShell(thing: unknown): thing is Shell {
  if (typeof thing !== 'object' || thing === null) return false;
  const { id, name, round, size, stars } = thing as Record<string, unknown>;
  return (
    typeof id === 'string' && /^own-\d+$/.test(id) && typeof name === 'string' && name.length <= NAME_MOST && typeof round === 'boolean' && [0, 1, 2].includes(size as number) &&
    Array.isArray(stars) && stars.length === SLOTS.length && stars.every((pot) => Number.isInteger(pot) && pot >= 0 && pot <= 9)
  );
}

/** For the home page. */
export function quayNote(show: string | null, best: string | null): string | null {
  const most = Number(best);
  if (Number.isInteger(most) && most > 0) return `${most} oohs from the crowd, at best`;
  const { cues } = readShow(show, null);
  return cues.length ? `${cues.length} firework${cues.length === 1 ? '' : 's'} ready for midnight` : null;
}
export { applause, toText };
