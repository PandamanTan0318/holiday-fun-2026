import { PICTURES, type Picture, type Who } from './family';
import { allIn, cross, spotsOf, type Places } from './places';

export const SAVED_AS = 'everybody-in:album';

export interface Taken {
  readonly places: Places;
  /** Whoever was blinking. */
  readonly shut: readonly Who[];
}
/** By year. */
export type Album = Readonly<Record<number, Taken>>;

export const isLast = (picture: Picture): boolean => picture === PICTURES[PICTURES.length - 1];
/** Everybody who ought to be in it. By the last one, that’s you as well. */
export const everybody = (picture: Picture): readonly Who[] => [...picture.people.map(({ who }) => who), ...(isLast(picture) ? (['jean'] as const) : [])];
export const crossIn = (picture: Picture, places: Places): readonly Who[] => picture.people.map(({ who }) => who).filter((who) => cross(picture, places, who).length > 0);
export const isGood = (picture: Picture, { places, shut }: Taken): boolean => !shut.length && !crossIn(picture, places).length;

export function readAlbum(saved: string | null): Album {
  const album: Record<number, Taken> = {};
  try {
    const book = JSON.parse(saved ?? '') as Record<string, Partial<Record<keyof Taken, unknown>> | null> | null;
    if (!book || typeof book !== 'object') return album;
    for (const picture of PICTURES) {
      const taken = book[picture.year];
      const people = everybody(picture);
      if (!taken || !Array.isArray(taken.places) || !Array.isArray(taken.shut)) break;
      const [places, shut] = [taken.places as unknown[], taken.shut as unknown[]].map((list) => list.map((who) => people.find((one) => one === who) ?? null));
      if (places!.length !== spotsOf(picture).length || new Set(places).size !== places!.length || !allIn(picture, places!) || places!.includes(null)) break;
      album[picture.year] = { places: places!, shut: shut!.filter((who) => who !== null) };
    }
  } catch {
    // Nothing worth keeping.
  }
  return album;
}

export const takenSoFar = (album: Album): number => PICTURES.filter(({ year }) => album[year]).length;
export const goodSoFar = (album: Album): number => PICTURES.filter((picture) => album[picture.year] && isGood(picture, album[picture.year]!)).length;
