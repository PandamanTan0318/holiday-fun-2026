import { NIGHTS } from './nights';

export const SAVED_AS = 'we-three-kings:tin';

export interface Win {
  /** The most matches won in one go. */
  readonly matches: number;
  /** Done at least once with nothing taken back and nobody asked. */
  readonly fair: boolean;
}
/** By night, once the table’s been cleared. */
export type Tin = Readonly<Record<string, Win>>;

export function readTin(saved: string | null): Tin {
  try {
    const kept = JSON.parse(saved ?? '') as Record<string, Partial<Win> | null> | null;
    if (!kept || typeof kept !== 'object') return {};
    const tin: Record<string, Win> = {};
    for (const { id } of NIGHTS) {
      const win = kept[id];
      // One night comes after another, so nothing counts after a gap.
      if (!win || typeof win !== 'object') break;
      const { matches } = win;
      tin[id] = { matches: typeof matches === 'number' && Number.isFinite(matches) && matches > 0 ? Math.floor(matches) : 0, fair: win.fair === true };
    }
    return tin;
  } catch {
    return {};
  }
}
/** Both of them, and the best of each. */
export function merge(one: Tin, two: Tin): Tin {
  const tin: Record<string, Win> = { ...one };
  for (const [id, win] of Object.entries(two)) {
    const had = tin[id];
    tin[id] = had ? { matches: Math.max(had.matches, win.matches), fair: had.fair || win.fair } : win;
  }
  return tin;
}
export const doneSoFar = (tin: Tin): number => NIGHTS.filter(({ id }) => tin[id]).length;
export const matchesIn = (tin: Tin): number => NIGHTS.reduce((sum, { id }) => sum + (tin[id]?.matches ?? 0), 0);
