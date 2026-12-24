import { ROOMS } from './rooms';

export const SAVED_AS = 'not-even-a-mouse:rooms';
export const MUTED_AS = 'not-even-a-mouse:muted';
/** How many unfinished rooms stand open. */
const OPEN = 3;
const MOST_STEPS = 99_999;

export interface Visit {
  /** The fewest steps it took. */
  readonly steps: number;
  /** Whether the cheese was ever found. */
  readonly cheese: boolean;
}
/** What was done in each room, by its id. */
export type Saved = Readonly<Record<string, Visit>>;

/** What was saved, without whatever is damaged. */
export function read(text: string | null): Saved {
  let saved: unknown;
  try {
    saved = JSON.parse(text ?? 'null');
  } catch {
    return {};
  }
  if (typeof saved !== 'object' || !saved) return {};
  const visits: Record<string, Visit> = {};
  for (const { id, best } of ROOMS) {
    const visit = (saved as Record<string, unknown>)[id];
    if (typeof visit !== 'object' || !visit) continue;
    const { steps, cheese } = visit as Record<string, unknown>;
    if (!Number.isInteger(steps) || (steps as number) < 1 || (steps as number) > MOST_STEPS) continue;
    // Nobody can have done it in fewer steps than it takes.
    visits[id] = { steps: Math.max(best, steps as number), cheese: cheese === true };
  }
  return visits;
}

export function visited(saved: Saved, id: string, { steps, cheese }: Visit): Saved {
  const before = saved[id];
  return { ...saved, [id]: { steps: Math.min(steps, before?.steps ?? steps), cheese: cheese || (before?.cheese ?? false) } };
}

/** The best of both. */
export const together = (one: Saved, other: Saved): Saved => Object.entries(other).reduce((sum, [id, visit]) => visited(sum, id, visit), one);

/** Whether a room can be gone into: those that are done, and the next few that are not. */
export function open(saved: Saved, number: number): boolean {
  const room = ROOMS[number];
  if (!room) return false;
  return saved[room.id] !== undefined || ROOMS.slice(0, number).filter(({ id }) => !saved[id]).length < OPEN;
}
