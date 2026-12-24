import { answer, type Place, type State } from '../../lost-in-translation/src/places';
import { read, type Token } from '../../lost-in-translation/src/tongue';

/** What the hint says to say, with the goose dragged out as it tells you to. */
export function told(hint: string): Token[] {
  const words = /“(.+)”.*$/.exec(hint)?.[1]?.split('”')[0] ?? '';
  return read(hint.includes('drag it out') ? words.replace('gloria', 'gloria~') : words);
}
export const after = (place: Place, state: State, words: string): State => ({ ...state, ...answer(place, state, read(words)).set });
/** Every way a place can be left, by saying any of these. */
export function reach(place: Place, sayings: readonly string[]): State[] {
  const seen = new Map<string, State>();
  const next: State[] = [place.start];
  while (next.length) {
    const state = next.pop()!;
    const key = JSON.stringify(state);
    if (seen.has(key)) continue;
    seen.set(key, state);
    for (const words of sayings) next.push(after(place, state, words));
  }
  return [...seen.values()];
}
/** Things worth saying anywhere. */
export const SAYINGS = [
  'hey nonny', 'nonny~', 'nonny nonny nonny', 'fa nonny', 'fa nowell', 'hey nowell', 'nowell ho', 'ding', 'dong', 'tra pan pan pat', 'tra pan', 'tra pat', 'tra pat pat', 'tra pat pat pat', 'tra pan~', 'tra pan pan pan pan pan pan pan', 'fa pan',
  'ho', 'ho ho', 'ho ho ho', 'ho ho ho ho', 'ho~', 'fa ho', 'nonny ho', 'tra fum', 'fa fum', 'fum', 'la', 'la la', 'la la la', 'la~', 'fa la', 'tra wassail', 'lully', 'lullay lully', 'gloria in excelsis', 'gloria~ in excelsis', 'fa gloria in excelsis',
  'fa gloria~ in excelsis', 'hosanna in excelsis', 'gloria hosanna in excelsis', 'excelsis in gloria', 'nonny in excelsis', 'in', 'hey', 'fa', 'tra', 'tra nonny', 'gloria hosanna', 'hosanna', 'pan', 'fa dong', 'lullay',
];
