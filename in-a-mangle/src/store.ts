import { JOBS } from './jobs';

export const SAVED_AS = 'in-a-mangle:tickets';
export const SOUND_AS = 'in-a-mangle:sound';

export interface Tickets {
  /** The fewest folds each finished job’s been done in. */
  readonly folds: Readonly<Record<string, number>>;
  /** The job on the table. */
  readonly at: number;
  /** Whether somebody’s asleep. */
  readonly asleep: boolean;
  /** Things out of the lost property basket that have been folded. */
  readonly found: number;
}
export const NONE: Tickets = { folds: {}, at: 0, asleep: false, found: 0 };

const whole = (thing: unknown): thing is number => typeof thing === 'number' && Number.isSafeInteger(thing) && thing >= 0;

export function readTickets(text: string | null): Tickets {
  let saved: unknown;
  try {
    saved = JSON.parse(text ?? '');
  } catch {
    return NONE;
  }
  if (typeof saved !== 'object' || saved === null) return NONE;
  const { folds: kept, at, asleep, found } = saved as Record<string, unknown>;
  const folds: Record<string, number> = {};
  if (typeof kept === 'object' && kept !== null) {
    for (const { id } of JOBS) {
      const count = (kept as Record<string, unknown>)[id];
      if (whole(count) && count > 0) folds[id] = count;
    }
  }
  const tickets = { folds, at: 0, asleep: asleep === true && isAllDone({ folds }), found: whole(found) ? found : 0 };
  return { ...tickets, at: whole(at) && isOpen(tickets, at) ? at : 0 };
}
export const isDone = ({ folds }: Pick<Tickets, 'folds'>, at: number): boolean => folds[JOBS[at]!.id] !== undefined;
export const isAllDone = (tickets: Pick<Tickets, 'folds'>): boolean => JOBS.every((_, at) => isDone(tickets, at));
/** Anything that’s been done, and the next two after that, so nobody has to be stuck on one. The last waits for the rest. */
export function isOpen(tickets: Pick<Tickets, 'folds'>, at: number): boolean {
  if (at < 0 || at >= JOBS.length) return false;
  const left = JOBS.slice(0, at).filter((_, i) => !isDone(tickets, i)).length;
  return isDone(tickets, at) || left < (at === JOBS.length - 1 ? 1 : 2);
}
export const doneCount = (tickets: Pick<Tickets, 'folds'>): number => JOBS.filter((_, at) => isDone(tickets, at)).length;
/** How many were done in as few folds as they can be. */
export const neatCount = ({ folds }: Pick<Tickets, 'folds'>): number => JOBS.filter(({ id, best }) => folds[id] !== undefined && folds[id] <= best).length;
export function finish(tickets: Tickets, id: string, folds: number): Tickets {
  return { ...tickets, folds: { ...tickets.folds, [id]: Math.min(folds, tickets.folds[id] ?? Infinity) } };
}
/** The lost property basket comes out once you’ve got the hang of it. */
export const LOST_AFTER = 5;
