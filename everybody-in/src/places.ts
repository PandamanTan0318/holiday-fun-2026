import type { Picture, Row, Spot, Want, Who, Wish } from './family';

/** Who’s standing where, by spot number. The spots go along the back, then the settee, then the rug. */
export type Places = readonly (Who | null)[];

export const spotsOf = ({ rows }: Picture): readonly Spot[] => rows.flatMap((count, row) => Array.from({ length: count }, (_, at) => ({ row: row as Row, at })));

/** How far along its row a spot is, with the middle at 0 and a person’s width as 1. */
export const across = ({ rows }: Picture, { row, at }: Spot): number => at - (rows[row] - 1) / 2;

export const empty = (picture: Picture): Places => spotsOf(picture).map(() => null);

/** Put somebody somewhere. Whoever was there goes where they came from, or back to the queue. */
export function put(places: Places, who: Who, to: number | null): Places {
  const from = places.indexOf(who);
  return places.map((there, i) => {
    if (i === to) return who;
    if (i === from) return to === null ? null : (places[to] ?? null);
    return there;
  });
}

/** Whether they’ve got what they asked for. Null while it’s too soon to say. */
export function granted(picture: Picture, places: Places, who: Who, wish: Wish): boolean | null {
  const spots = spotsOf(picture);
  const find = (one: Who): Spot | null => spots[one === 'jean' && !places.includes('jean') ? gap(places) : places.indexOf(one)] ?? null;
  const me = find(who);
  if (!me) return null;
  if ('in' in wish) return me.row === wish.in;
  if ('notIn' in wish) return me.row !== wish.notIn;
  if ('end' in wish || 'notEnd' in wish) return (me.at === 0 || me.at === picture.rows[me.row] - 1) === 'end' in wish;
  const them = find('beside' in wish ? wish.beside : 'notBeside' in wish ? wish.notBeside : 'awayFrom' in wish ? wish.awayFrom : wish.behind);
  if (!them) return null;
  const together = them.row === me.row && Math.abs(them.at - me.at) === 1;
  if ('beside' in wish) return together;
  if ('notBeside' in wish) return !together;
  if ('awayFrom' in wish) return them.row !== me.row;
  return them.row === me.row + 1 && Math.abs(across(picture, them) - across(picture, me)) <= 0.5;
}

/** The one place left, if there’s only one. */
function gap(places: Places): number {
  return places.filter((there) => !there).length === 1 ? places.indexOf(null) : -1;
}

export const wantsOf = (picture: Picture, who: Who): readonly Want[] => picture.people.find((one) => one.who === who)?.wants ?? [];
/** What somebody’s still cross about. */
export const cross = (picture: Picture, places: Places, who: Who): readonly Want[] => wantsOf(picture, who).filter(({ wish }) => granted(picture, places, who, wish) === false);
export const happy = (picture: Picture, places: Places, who: Who): boolean => places.includes(who) && wantsOf(picture, who).every(({ wish }) => granted(picture, places, who, wish) === true);
export const allIn = (picture: Picture, places: Places): boolean => picture.people.every(({ who }) => places.includes(who));

/** Every way of keeping everybody happy, up to `most` of them. */
export function solve(picture: Picture, most = 1, fixed: Places = empty(picture)): readonly Places[] {
  const found: Places[] = [];
  const people = picture.people.map(({ who }) => who);
  const step = (places: Places): void => {
    if (found.length >= most) return;
    const wrong = people.some((who) => cross(picture, places, who).length > 0);
    if (wrong) return;
    const next = people.find((who) => !places.includes(who));
    if (!next) {
      if (people.every((who) => happy(picture, places, who))) found.push(places);
      return;
    }
    places.forEach((there, i) => {
      if (!there) step(put(places, next, i));
    });
  };
  step(fixed);
  return found;
}
