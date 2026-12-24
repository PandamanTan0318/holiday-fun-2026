import { isTurn, isWho, VILLAGE, type Turn, type Who } from './people';
import { evening, resume, type Night } from './night';
import type { Note } from './script';

export const SAVED_AS = 'do-you-hear:night';
export const BEST_AS = 'do-you-hear:best';
export const SOUND_AS = 'do-you-hear:sound';

const object = (thing: unknown): thing is Record<string, unknown> => typeof thing === 'object' && thing !== null && !Array.isArray(thing);
const list = (thing: unknown): unknown[] => (Array.isArray(thing) ? (thing as unknown[]) : []);
const counts = (thing: unknown): Partial<Record<Who, number>> =>
  Object.fromEntries(Object.entries(object(thing) ? thing : {}).filter(([who, n]) => isWho(who) && Number.isInteger(n) && (n as number) >= 0));

export function writeNight(night: Night): string {
  return JSON.stringify({ ...night, done: [...night.done], heard: [...night.heard] });
}
/** The night that was saved, or null if there isn't one that makes sense. */
export function readNight(text: string | null): Night | null {
  let saved: unknown;
  try {
    saved = JSON.parse(text ?? 'null');
  } catch {
    return null;
  }
  if (!object(saved) || !Number.isInteger(saved.calls) || (saved.calls as number) < 1) return null;
  const known = new Set<Turn>(list(saved.done).filter(isTurn));
  return resume({
    ...evening(),
    calls: saved.calls as number,
    lit: [...new Set(list(saved.lit).filter(isWho))].slice(0, 3),
    last: counts(saved.last),
    rung: counts(saved.rung),
    notes: list(saved.notes).filter((note): note is Note => Array.isArray(note) && isWho(note[0]) && typeof note[1] === 'string'),
    done: known,
    heard: new Set(list(saved.heard).filter((id): id is string => typeof id === 'string')),
  });
}
/** The most voices there have ever been at midnight. */
export function readBest(text: string | null): number {
  const best = Number(text ?? 0);
  return Number.isInteger(best) && best > 0 && best <= VILLAGE.length ? best : 0;
}
