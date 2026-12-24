import type { Hall } from './halls';
import type { Report, Spoil } from './romp';
import { kind, type ThingId } from './things';

export interface Line {
  readonly text: string;
  readonly price: number;
  readonly dear: boolean;
}
const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const spell = (n: number): string => NUMBERS[n] ?? String(n);
const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

/** The form’s list, dearest first, with the small stuff in one line at the bottom. */
export function itemise(log: readonly Spoil[], most = 9): Line[] {
  const sorts = new Map<string, { id: ThingId; many: number; price: number; dear: boolean }>();
  for (const { id, price, dear } of log) {
    const key = dear ? `${id}!` : id;
    const sort = sorts.get(key) ?? { id, many: 0, price: 0, dear };
    sort.many++;
    sort.price += price;
    sorts.set(key, sort);
  }
  const all = [...sorts.values()].sort((a, b) => Number(b.dear) - Number(a.dear) || b.price - a.price);
  const shown = all.length > most ? all.slice(0, most - 1) : all;
  const rest = all.slice(shown.length);
  const lines = shown.map(({ id, many, price, dear }): Line => {
    const [one, several] = kind(id).name;
    return { text: capital(`${spell(many)} ${many === 1 ? one : several}`) + (dear ? ', the one we mentioned' : ''), price, dear };
  });
  if (rest.length) lines.push({ text: `${capital(spell(rest.reduce((sum, { many }) => sum + many, 0)))} other things`, price: rest.reduce((sum, { price }) => sum + price, 0), dear: false });
  return lines;
}
/** Why it happened. A different reason every time, until they run out. */
export const causeOf = (hall: Hall, claims: number): string => hall.cause[claims % hall.cause.length]!;
/** The most that went in one pounce, for showing off with. */
export function bestPounce({ log, pounces }: Report): { readonly pounce: number; readonly ruin: number } {
  let best = { pounce: 0, ruin: 0 };
  for (let pounce = 1; pounce <= pounces; pounce++) {
    const ruin = log.filter((one) => one.pounce === pounce).reduce((sum, { price }) => sum + price, 0);
    if (ruin > best.ruin) best = { pounce, ruin };
  }
  return best;
}
/** Fa la la la la, la la la la. */
export const SONG = ['Fa', 'la', 'la', 'la', 'la', 'la', 'la', 'la', 'la'] as const;
export const NOTES = [67, 69, 70, 67, 69, 67, 65, 64, 65] as const;
export const VERSE = [[72, 1.5], [70, 0.5], [69, 1], [67, 1], [65, 1], [67, 1], [69, 1], [65, 1]] as const;
