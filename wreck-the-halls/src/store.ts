import { HALLS, type Hall } from './halls';

export const SAVED_AS = 'wreck-the-halls:claims';
export const SOUND_AS = 'wreck-the-halls:sound';

export interface Best {
  readonly paws: number;
  /** The most damage in one evening, in pounds. */
  readonly ruin: number;
  readonly mischief: readonly string[];
}
export interface File {
  readonly halls: Readonly<Record<string, Best>>;
  /** Everything she’s ever broken, in pounds. */
  readonly total: number;
  /** How many forms have been filled in. */
  readonly claims: number;
}
export const BLANK: File = { halls: {}, total: 0, claims: 0 };

const object = (thing: unknown): thing is Record<string, unknown> => typeof thing === 'object' && thing !== null;
const whole = (thing: unknown, most: number): number => (Number.isInteger(thing) && (thing as number) >= 0 ? Math.min(thing as number, most) : 0);

export function readFile(text: string | null): File {
  let saved: unknown;
  try {
    saved = JSON.parse(text ?? '');
  } catch {
    return BLANK;
  }
  if (!object(saved)) return BLANK;
  const halls: Record<string, Best> = {};
  for (const { id, mischief } of HALLS) {
    const best = object(saved.halls) ? saved.halls[id] : null;
    if (!object(best)) continue;
    const done = Array.isArray(best.mischief) ? best.mischief : [];
    halls[id] = { paws: whole(best.paws, 3), ruin: whole(best.ruin, 1e9), mischief: mischief.map((one) => one.id).filter((one) => done.includes(one)) };
  }
  return { halls, total: whole(saved.total, 1e15), claims: whole(saved.claims, 1e9) };
}

export const bestIn = (file: File, hall: Hall): Best => file.halls[hall.id] ?? { paws: 0, ruin: 0, mischief: [] };
/** Nobody takes her on until the last people have had enough. */
export const open = (file: File, at: number): boolean => at === 0 || bestIn(file, HALLS[at]!).paws > 0 || bestIn(file, HALLS[at - 1]!).paws > 0;
/** The hall she’s got to: the first that hasn’t had enough of her yet. */
export function lodging(file: File): number {
  const at = HALLS.findIndex((hall) => bestIn(file, hall).paws === 0);
  return at < 0 ? HALLS.length - 1 : at;
}
export function claim(file: File, hall: Hall, paws: number, ruin: number, mischief: readonly string[]): File {
  const best = bestIn(file, hall);
  return {
    halls: { ...file.halls, [hall.id]: { paws: Math.max(best.paws, paws), ruin: Math.max(best.ruin, ruin), mischief: hall.mischief.map(({ id }) => id).filter((id) => best.mischief.includes(id) || mischief.includes(id)) } },
    total: file.total + ruin,
    claims: file.claims + 1,
  };
}
export const pounds = (sum: number): string => `£${sum.toLocaleString('en-GB')}`;
