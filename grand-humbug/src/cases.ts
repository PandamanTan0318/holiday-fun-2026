import { capital, sayings, WEARS, type Guest, type Hotel, type Statement, type Thieves } from './clues';
import { KINDS, type Kind } from './kinds';

/** What makes one night harder than another. */
export interface Rules {
  readonly guests: 4 | 6 | 9 | 12;
  readonly thieves: 1 | 2 | 3;
  /** Guests who slept through it and say nothing. One could still be a thief. */
  readonly sleepers: 0 | 1;
  /** Whether one innocent guest drank the eggnog and gets everything wrong. */
  readonly eggnog: boolean;
}

export interface Case extends Hotel {
  readonly night: number;
  readonly rules: Rules;
  /** What each guest says, or null from one who is asleep. */
  readonly statements: readonly (Statement | null)[];
  readonly thieves: Thieves;
}

const rules = (guests: Rules['guests'], thieves: Rules['thieves'], sleepers: 0 | 1 = 0, eggnog = false): Rules => ({ guests, thieves, sleepers, eggnog });

const NIGHTS: readonly Rules[] = [
  rules(4, 1),
  rules(6, 1),
  rules(6, 1),
  rules(6, 1, 1),
  rules(6, 2),
  rules(9, 1),
  rules(9, 2),
  rules(9, 2, 1),
  rules(9, 1, 0, true),
  rules(9, 2, 0, true),
  rules(9, 2, 1, true),
  rules(12, 3),
];
/** After the twelfth night, the harder ones come round again with new guests. */
const EXTRA: readonly Rules[] = [rules(9, 2), rules(9, 1, 1, true), rules(9, 2, 1), rules(12, 2), rules(9, 2, 0, true), rules(12, 3), rules(12, 2, 1, true)];

/** The nights with a key on the rack. */
export const STAY = NIGHTS.length;

export const rulesFor = (night: number): Rules => NIGHTS[night - 1] ?? EXTRA[(night - STAY - 1) % EXTRA.length]!;

/** A steady stream of numbers from 0 up to 1. */
function dice(seed: number): () => number {
  let a = Math.imul(seed, 0x9e3779b1) ^ 0x5eed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

function shuffled<T>(items: readonly T[], roll: () => number): T[] {
  const left = [...items];
  return items.map(() => left.splice(Math.floor(roll() * left.length), 1)[0]!);
}

/** Every way to pick `count` rooms out of `total`. */
export function groups(total: number, count: number, from = 0): number[][] {
  if (count === 0) return [[]];
  const found: number[][] = [];
  for (let first = from; first <= total - count; first++) {
    for (const rest of groups(total, count - 1, first + 1)) found.push([first, ...rest]);
  }
  return found;
}

type Told = Pick<Case, 'statements' | 'rules'>;

/** The guests who would have to be wrong without being thieves. */
const muddled = ({ statements }: Told, thieves: Thieves): number[] =>
  statements.flatMap((said, room) => (said && !thieves.includes(room) && !said.holds(thieves) ? [room] : []));

/** Whether everything that was said fits these being the thieves. */
export const fits = (told: Told, thieves: Thieves): boolean =>
  thieves.every((room) => !told.statements[room]?.holds(thieves)) && muddled(told, thieves).length === (told.rules.eggnog ? 1 : 0);

/** The guest who drank the eggnog, once the thieves are known. */
export const tipsy = (told: Told, thieves: Thieves): number | undefined => muddled(told, thieves)[0];

const cache = new Map<number, Case>();

/** The same night is always the same case. */
export function openCase(night: number): Case {
  let found = cache.get(night);
  if (!found) cache.set(night, (found = invent(night)));
  return found;
}

/** Good cases to choose the best from. */
const DRAFTS = 24;

function invent(night: number): Case {
  const roll = dice(night);
  const set = rulesFor(night);
  const suspects = groups(set.guests, set.thieves);
  let best: Case | null = null;
  let hardest = Infinity;
  for (let drafts = 0; drafts < DRAFTS; ) {
    const draft = write(night, set, suspects, roll);
    if (!draft || suspects.filter((thieves) => fits(draft, thieves)).length !== 1) continue;
    drafts++;
    const ease = slips(draft, suspects) + repeats(draft);
    if (ease < hardest) {
      hardest = ease;
      best = draft;
    }
  }
  return best!;
}

/**
 * How many statements give each wrong answer away, on average. The fewer there
 * are, the more there is to work out.
 */
function slips(draft: Case, suspects: readonly Thieves[]): number {
  let total = 0;
  for (const thieves of suspects) {
    total += muddled(draft, thieves).length + thieves.filter((room) => draft.statements[room]?.holds(thieves)).length;
  }
  return total / suspects.length;
}

/** A night is dull when everyone talks about the same thing. */
function repeats({ statements }: Case): number {
  const families = statements.flatMap((said) => (said ? [said.family] : []));
  return (families.length - new Set(families).size) * 0.35;
}

function write(night: number, set: Rules, suspects: readonly Thieves[], roll: () => number): Case | null {
  const kinds = shuffled(Object.keys(KINDS) as Kind[], roll).slice(0, set.guests);
  const worn = WEARS.map(() => {
    const share = Math.round(set.guests * (0.35 + roll() * 0.3));
    return shuffled(kinds.map((_, i) => i < share), roll);
  });
  const guests = kinds.map((kind, i): Guest => ({ kind, wears: { hat: worn[0]![i]!, scarf: worn[1]![i]!, glasses: worn[2]![i]! } }));
  const hotel: Hotel = { guests, columns: set.guests === 4 ? 2 : 3 };
  const thieves = suspects[Math.floor(roll() * suspects.length)]!;
  const order = shuffled(kinds.map((_, i) => i), roll);
  const asleep = order.slice(0, set.sleepers);
  const drinker = set.eggnog ? order.slice(set.sleepers).find((room) => !thieves.includes(room)) : undefined;

  const used = new Map<string, number>();
  const texts = new Set<string>();
  const statements: (Statement | null)[] = kinds.map(() => null);
  for (const room of order.slice(set.sleepers)) {
    const honest = !thieves.includes(room) && room !== drinker;
    const choices = sayings(hotel, room, set.thieves, !set.eggnog, asleep).filter((said) => {
      if (said.holds(thieves) !== honest || texts.has(said.text) || (used.get(said.family) ?? 0) >= 2) return false;
      // Leave out what says next to nothing, and what gives it all away.
      const likely = suspects.filter((group) => said.holds(group)).length / suspects.length;
      return likely >= 0.2 && likely <= 0.85;
    });
    const families = [...new Set(choices.map((said) => said.family))];
    const family = families[Math.floor(roll() * families.length)];
    const fitting = choices.filter((said) => said.family === family);
    const said = fitting[Math.floor(roll() * fitting.length)];
    if (!said) return null;
    statements[room] = said;
    texts.add(said.text);
    used.set(said.family, (used.get(said.family) ?? 0) + 1);
  }
  return { night, rules: set, ...hotel, statements, thieves };
}

const list = (names: readonly string[]): string => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`);

export const named = (told: Hotel, rooms: readonly number[]): string => list(rooms.map((room) => `the ${told.guests[room]!.kind}`));

/** Why these cannot be the thieves, or null when they are. */
export function flaw(told: Case, thieves: Thieves): string | null {
  const truthful = thieves.find((room) => told.statements[room]?.holds(thieves));
  const start = `If it was ${named(told, thieves)},`;
  if (truthful !== undefined) {
    return `${start} then what ${thieves.length === 1 ? 'they' : named(told, [truthful])} said would be true. Thieves always lie.`;
  }
  const wrong = muddled(told, thieves);
  if (told.rules.eggnog) {
    if (wrong.length === 0) return `${start} everyone else would be right, and somebody drank that eggnog.`;
    if (wrong.length > 1) return `${start} ${named(told, wrong)} would ${wrong.length === 2 ? 'both' : 'all'} be wrong. There was only one eggnog.`;
    return null;
  }
  return wrong.length ? `${start} ${named(told, wrong)} would be lying too. Only thieves lie.` : null;
}

/** An innocent guest that the player has not ruled out yet. */
export const alibi = (told: Case, cleared: readonly number[]): number | undefined =>
  told.guests.map((_, room) => room).find((room) => !told.thieves.includes(room) && !cleared.includes(room));

export { capital };
