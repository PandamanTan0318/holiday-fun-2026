import { ENDINGS } from './endings';
import { born, type Life } from './life';

export const SHELF_AS = 'grow-up-so-fast:shelf';
export const LIFE_AS = 'grow-up-so-fast:now';
export const SOUND_AS = 'grow-up-so-fast:sound';

/** A year that’s been and gone. */
export interface Past {
  readonly year: number;
  readonly ending: string;
}
const object = (thing: unknown): thing is Record<string, unknown> => typeof thing === 'object' && thing !== null && !Array.isArray(thing);
function parse(text: string | null): unknown {
  try {
    return JSON.parse(text ?? 'null');
  } catch {
    return null;
  }
}
const known = new Set(ENDINGS.map((ending) => ending.id));

export function readShelf(text: string | null): Past[] {
  const saved = parse(text);
  if (!Array.isArray(saved)) return [];
  return saved.filter((past: unknown): past is Past => object(past) && Number.isInteger(past.year) && known.has(past.ending as string)).map(({ year, ending }) => ({ year, ending }));
}
export const kinds = (shelf: readonly Past[]): number => new Set(shelf.map((past) => past.ending)).size;

/** A year half grown. Anything that doesn’t look like one is let go. */
export function readLife(text: string | null): Life | null {
  const saved = parse(text);
  if (!object(saved) || !Number.isInteger(saved.year)) return null;
  const fresh = born(saved.year as number, 1);
  for (const [key, value] of Object.entries(fresh)) {
    const found = saved[key];
    if (key === 'job') {
      if (found !== null && !['merry', 'wise', 'wild', 'kind', 'proper', 'ordinary'].includes(found as string)) return null;
    } else if (key === 'traits') {
      if (!object(found) || !Object.keys(fresh.traits).every((trait) => Number.isFinite(found[trait]))) return null;
    } else if (key === 'news') {
      if (!Array.isArray(found) || !found.every((item: unknown) => object(item) && Number.isFinite(item.day) && typeof item.text === 'string')) return null;
    } else if (typeof found !== typeof value || (typeof found === 'number' && (!Number.isFinite(found) || found < 0))) return null;
  }
  const life = saved as unknown as Life;
  return life.next <= (life.over ? 12 : 11) && life.day <= 366 ? life : null;
}
