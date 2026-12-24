import { DAFT, LAST, PEOPLE, ROOMS, WRONGS, perfect, type Daft, type Photo, type Room, type Who, type Wrong } from './day';

export const SAVED_AS = 'every-day:diary';
export const SOUND_AS = 'every-day:sound';

export interface Print extends Photo {
  /** Which Christmas it was. */
  readonly count: number;
}
export interface Diary {
  /** How many Christmases it’s been, this one included. None before the first. */
  readonly count: number;
  /** What you’ve done today, ten minutes at a time. */
  readonly did: readonly string[];
  /** The longest you got before going back, to go forward to again. */
  readonly last: readonly string[];
  /** Where you’ve seen everybody, and when: a letter for a room, or a dot. */
  readonly seen: Readonly<Partial<Record<Who, string>>>;
  /** What you know happens. */
  readonly notes: Readonly<Record<string, 'seen' | 'heard'>>;
  /** One of every different photograph. */
  readonly album: readonly Print[];
  readonly hints: Readonly<Partial<Record<Wrong, number>>>;
  /** Which Christmas let go. */
  readonly out: number | null;
}
export const BLANK: Diary = { count: 0, did: [], last: [], seen: {}, notes: {}, album: [], hints: {}, out: null };
/** As many photographs as the album holds. */
export const ALBUM = 40;

const object = (thing: unknown): thing is Record<string, unknown> => typeof thing === 'object' && thing !== null;
const whole = (thing: unknown, low: number, high: number): number | null => (Number.isInteger(thing) && (thing as number) >= low && (thing as number) <= high ? (thing as number) : null);
const strings = (thing: unknown): string[] => (Array.isArray(thing) ? thing.filter((one): one is string => typeof one === 'string' && one.length < 40).slice(0, LAST) : []);
const some = <T extends string>(thing: unknown, of: readonly T[]): T[] => of.filter((one) => Array.isArray(thing) && thing.includes(one));

export function readDiary(text: string | null): Diary {
  let saved: unknown;
  try {
    saved = JSON.parse(text ?? '');
  } catch {
    return BLANK;
  }
  if (!object(saved)) return BLANK;
  const count = whole(saved.count, 0, 1e6) ?? 0;
  if (count === 0) return BLANK;
  const seen: Partial<Record<Who, string>> = {};
  for (const who of PEOPLE) {
    const line = object(saved.seen) ? saved.seen[who] : null;
    if (typeof line === 'string' && line.length === LAST + 1 && /^[a-j.]+$/.test(line)) seen[who] = line;
  }
  const notes: Record<string, 'seen' | 'heard'> = {};
  if (object(saved.notes)) for (const [id, how] of Object.entries(saved.notes)) if (how === 'seen' || how === 'heard') notes[id] = how;
  const hints: Partial<Record<Wrong, number>> = {};
  for (const wrong of WRONGS) {
    const taken = object(saved.hints) ? whole(saved.hints[wrong], 1, 3) : null;
    if (taken) hints[wrong] = taken;
  }
  const album = (Array.isArray(saved.album) ? saved.album : [])
    .filter(object)
    .map((print): Print => ({ count: whole(print.count, 1, 1e6) ?? 1, wrong: some<Wrong>(print.wrong, WRONGS), daft: some<Daft>(print.daft, DAFT) }))
    .slice(0, ALBUM);
  return { count, did: strings(saved.did), last: strings(saved.last), seen, notes, album, hints, out: whole(saved.out, 1, 1e6) };
}

const NOWHERE = '.'.repeat(LAST + 1);
const letter = (room: Room): string => String.fromCharCode(97 + ROOMS.indexOf(room));
/** You saw them all in this room at this time. */
export function noticed(diary: Diary, t: number, room: Room, people: readonly Who[]): Diary {
  const seen = { ...diary.seen };
  for (const who of people) {
    const line = seen[who] ?? NOWHERE;
    seen[who] = line.slice(0, t) + letter(room) + line.slice(t + 1);
  }
  return { ...diary, seen };
}
/** Where you last saw somebody at this time of day. */
export function remembered(diary: Diary, who: Who, t: number): Room | null {
  const at = diary.seen[who]?.charCodeAt(t);
  return at === undefined || Number.isNaN(at) ? null : (ROOMS[at - 97] ?? null);
}

export const same = (one: Photo, other: Photo): boolean => one.wrong.join() === other.wrong.join() && one.daft.join() === other.daft.join();
/** Puts a photograph in the album, unless there’s one just like it. When it’s full, one of the older ordinary ones makes room. */
export function stick(diary: Diary, photo: Photo): Diary {
  const out = diary.out ?? (perfect(photo) ? diary.count : null);
  if (diary.album.some((print) => same(print, photo))) return { ...diary, out };
  const album = [...diary.album, { ...photo, count: diary.count }];
  if (album.length > ALBUM) {
    const spare = album.findIndex((print, at) => at > 0 && !perfect(print) && print.daft.every((daft) => album.some((other) => other !== print && other.daft.includes(daft))) && print.wrong.length > 0);
    album.splice(spare < 0 ? 1 : spare, 1);
  }
  return { ...diary, album, out };
}
export const daftFound = (diary: Diary): Daft[] => DAFT.filter((daft) => diary.album.some((print) => print.daft.includes(daft)));
/** The fewest things anybody noticed going wrong in one day. */
export function best(diary: Diary): number | null {
  const counts = diary.album.filter((print) => !print.daft.includes('missing')).map((print) => print.wrong.filter((wrong) => wrong !== 'pym').length);
  return counts.length ? Math.min(...counts) : null;
}
/** What’s gone right in a photograph at least once. */
export const fixed = (diary: Diary): Wrong[] => WRONGS.filter((wrong) => diary.album.some((print) => !print.wrong.includes(wrong)));
