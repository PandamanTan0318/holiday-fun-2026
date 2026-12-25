import { FAMILY, type Picture, type Who } from './family';
import { crossIn, type Taken } from './store';

const nameOf = (who: Who): string => (who === 'dog' ? 'the dog' : FAMILY[who].name);
export const upper = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

/** Three names and then a number, because there can be ten of them. */
export function list(people: readonly Who[]): string {
  const names = people.map(nameOf);
  if (names.length > 4) return `${names.slice(0, 3).join(', ')} and ${names.length - 3} more`;
  return names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]!}`;
}

export const blinked = ({ shut }: Taken): string => (shut.length ? `${upper(list(shut))} blinked.` : '');
export function unhappy(picture: Picture, { places }: Taken): string {
  const people = crossIn(picture, places);
  return people.length ? `${upper(list(people))} ${people.length === 1 ? 'isn’t' : 'aren’t'} happy.` : '';
}

/** What gets written under it, which depends how it went. */
export function captionOf(picture: Picture, taken: Taken): string {
  const cross = unhappy(picture, taken);
  return [cross ? `New Year’s Eve, ${picture.year}. ${cross}` : picture.caption, blinked(taken)].filter(Boolean).join(' ');
}
