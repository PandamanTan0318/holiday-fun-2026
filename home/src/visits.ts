import { decodeSong } from '../../holiday/src/share';
import { SONGBOOK } from '../../holiday/src/songs';

/** What a player left behind in each place, read from what those pages save. */
export type Read = (key: string) => string | null;

export function pandaNote(read: Read): string | null {
  const best = Number(read('snowball-panda:best'));
  return Number.isSafeInteger(best) && best > 0 ? `Your best: ${best.toLocaleString('en')}` : null;
}

export interface StreetVisit {
  readonly note: string;
  /** Index into the street's moods, for the same weather. */
  readonly mood: number;
}

export function streetVisit(read: Read): StreetVisit | null {
  const [choice = '', text = ''] = (read('singing-street:song') ?? '').split(' ');
  const song = decodeSong(text);
  if (!song) return null;
  const title = /^\d+$/.test(choice) ? SONGBOOK[Number(choice)]?.title : undefined;
  return { note: title ? `Last carol: ${title}` : 'Your own carol is waiting', mood: song.mood };
}
