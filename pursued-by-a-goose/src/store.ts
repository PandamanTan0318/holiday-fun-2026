import { MOST_ROSES } from './critic';
import { PLAYS } from './plays';

export const ROSES_AS = 'pursued-by-a-goose:roses';
export const MUTED_AS = 'pursued-by-a-goose:muted';

/** The most roses thrown at each play that has been put on. */
export type Roses = Readonly<Record<string, number>>;

/** What was saved, without whatever is damaged. */
export function readRoses(text: string | null): Roses {
  let saved: unknown;
  try {
    saved = JSON.parse(text ?? 'null');
  } catch {
    return {};
  }
  if (typeof saved !== 'object' || !saved) return {};
  const roses: Record<string, number> = {};
  for (const { id } of PLAYS) {
    const count = (saved as Record<string, unknown>)[id];
    if (Number.isInteger(count) && (count as number) > 0 && (count as number) <= MOST_ROSES) roses[id] = count as number;
  }
  return roses;
}

export const putOn = (roses: Roses): number => PLAYS.filter(({ id }) => roses[id]).length;

/** The Goose's own play is last, and waits for all the others. */
export const isOpen = (roses: Roses, id: string): boolean => id !== 'goose' || PLAYS.every((play) => play.id === 'goose' || !!roses[play.id]);
