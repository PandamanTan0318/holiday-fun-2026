import { EVERYONE, type Guest, guest, invited, newcomers } from './guests';
import type { Party } from './face';
import { AWKWARD, ITEMS } from './words';

export type Random = () => number;
export interface Guise extends Party {
  readonly dark?: boolean;
}
export type Event =
  | { readonly kind: 'meet'; readonly who: string }
  | { readonly kind: 'greet'; readonly who: string; readonly guise: Guise }
  | { readonly kind: 'fetch'; readonly who: string; readonly item: string; readonly faces: readonly string[] }
  | { readonly kind: 'introduce'; readonly who: string; readonly to: string }
  | { readonly kind: 'awkward' };

export const pick = <T>(from: readonly T[], random: Random): T => from[Math.floor(random() * from.length)]!;
export function shuffled<T>(list: readonly T[], random: Random): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}
/** The ones you’d mix up. */
const LIKE: Readonly<Record<string, readonly string[]>> = {
  moira: ['maura', 'joan'], maura: ['moira', 'jean'], jean: ['joan', 'gwendolyn'], joan: ['jean', 'moira'], colin: ['callum', 'winston'], callum: ['colin', 'rafferty'], pip: ['kit'], kit: ['pip'], tunde: ['winston', 'desmond'], winston: ['desmond', 'colin'],
  desmond: ['winston', 'colin'], ingrid: ['beatriz', 'gwendolyn'], beatriz: ['priya', 'ingrid'], priya: ['beatriz', 'pip'], rafferty: ['winston', 'callum'], dot: ['pip', 'jean'], gwendolyn: ['ingrid', 'jean'], bob: ['colin', 'dot'], quentin: ['colin', 'winston'],
};
/** Not anybody at all, for when there aren’t enough people to be wrong about. */
export const STRANGERS = ['Gary', 'Susan', 'Clive', 'Pamela', 'Trevor'] as const;

/** Names to choose from, the right one among them. */
export function names(who: string, among: readonly string[], many: number, random: Random): string[] {
  const near = (LIKE[who] ?? []).filter((id) => among.includes(id)).slice(0, 2);
  const rest = shuffled(among.filter((id) => id !== who && !near.includes(id)), random);
  const wrong = [...near, ...rest].slice(0, many - 1).map((id) => guest(id).name);
  for (const stranger of shuffled(STRANGERS, random)) if (wrong.length < many - 1) wrong.push(stranger);
  return shuffled([guest(who).name, ...wrong], random);
}
/** What somebody would tell you next, given how much they’ve told you and how long you’ve known them. */
export function chapter(person: Guest, heard: number, party: number): number {
  return Math.max(0, Math.min(heard, party - person.from, person.story.length - 1));
}
export type Heard = Readonly<Record<string, number>>;
/** Things to ask, one of which is anything to do with them. */
export function questions(person: Guest, heard: Heard, party: number, among: readonly string[], random: Random): string[] {
  const ask = (other: Guest): string => other.story[chapter(other, heard[other.id] ?? 0, party)]!.ask;
  const right = ask(person);
  const wrong = shuffled(among.filter((id) => id !== person.id), random).map((id) => ask(guest(id)));
  return shuffled([right, ...[...new Set(wrong)].filter((each) => each !== right).slice(0, 2)], random);
}
/** The ones who are the same from behind, or have been in some year or other. */
const FAMILY: Readonly<Record<string, string>> = { pip: 'kit', kit: 'pip', moira: 'maura', maura: 'moira' };
/** Lets you see the only thing that tells some people apart. */
export function fair(who: string, wearing: Guise): Guise {
  if (!FAMILY[who]) return wearing;
  const twins = who === 'pip' || who === 'kit';
  return wearing.back || (!twins && wearing.mask !== undefined) ? {} : wearing;
}
/** What each year does to people. */
export function guise(party: number, at: number, random: Random): Guise {
  const which = Math.floor(random() * 6);
  if (party === 1) return { hat: which };
  if (party === 2) return at % 3 === 2 ? { back: true } : {};
  if (party === 3) return at % 5 === 4 ? {} : { dark: true };
  if (party === 4) return { mask: which };
  if (party === 5) return [{}, { hat: which }, { back: true }, { hat: which }, { mask: which }, { dark: true }][at % 6]!;
  return {};
}

/** One party, from the door to nearly midnight. */
export function plan(party: number, random: Random): Event[] {
  const here = invited(party).map((each) => each.id);
  const fresh = newcomers(party).map((each) => each.id);
  // Whoever’s only just said their name isn’t the first to ask you for it.
  const old = shuffled(here.filter((id) => !fresh.includes(id)), random);
  const lead = old.splice(0, Math.min(old.length, 3));
  const greeted = [...lead, ...shuffled([...old, ...fresh], random)];
  if (party === 0 && greeted[0] === fresh.at(-1)) greeted.push(greeted.shift()!);
  const events: Event[] = greeted.map((who, at) => ({ kind: 'greet', who, guise: fair(who, guise(party, at, random)) }));
  const extras: Event[] = [];
  const others = shuffled(here, random);
  const items = shuffled(ITEMS, random);
  for (let i = 0; i < (party === 0 ? 2 : 2); i++) {
    const who = others[i]!;
    const near = (LIKE[who] ?? []).filter((id) => here.includes(id));
    const faces = shuffled([who, ...[...near, ...shuffled(here.filter((id) => id !== who && !near.includes(id)), random)].slice(0, 5)], random);
    extras.push({ kind: 'fetch', who, item: items[i]!, faces });
  }
  extras.push({ kind: 'introduce', who: others[2]!, to: others.slice(3).find((id) => id !== FAMILY[others[2]!])! });
  if (AWKWARD[party]) extras.push({ kind: 'awkward' });
  // Spread through the second half, once people have had a chance to be greeted.
  const from = Math.max(2, Math.floor(events.length * 0.4));
  const gap = (events.length - from) / extras.length;
  extras.reverse().forEach((extra, i) => events.splice(Math.round(from + gap * (extras.length - i)), 0, extra));
  return [...fresh.map((who): Event => ({ kind: 'meet', who })), ...events];
}
/** The order they come round in for the song. */
export const circle = (party: number, random: Random): string[] => shuffled((party >= 6 ? EVERYONE : invited(party)).map((each) => each.id), random);
