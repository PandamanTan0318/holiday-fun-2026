import { PAGES, type Cond, type Page, type Thing } from './pages';

/** Where everything on a page stands. */
export interface State {
  /** The word each thing is now. */
  readonly words: Readonly<Record<string, string>>;
  /** Ls in the pocket. */
  readonly pocket: number;
}

/** Take the L out, or put one in before the letter at `gap`. */
export type Move = { readonly thing: string; readonly gap: number | 'take' };

export type Outcome =
  | { readonly ok: true; readonly state: State; readonly word: string }
  /** Nothing changed. `word` is what it would have been, and `say` why it is not. */
  | { readonly ok: false; readonly word: string; readonly say: string | null };

export function begin(page: Page): State {
  return { words: Object.fromEntries(page.things.map((thing) => [thing.id, thing.forms[0]!])), pocket: page.pocket };
}

export function holds(cond: Cond, words: State['words']): boolean {
  return Object.entries(cond).every(([id, wanted]) => wanted.split(' ').includes(words[id] ?? ''));
}

export function isShown(thing: Thing, words: State['words']): boolean {
  return !thing.shown || thing.shown.some((cond) => holds(cond, words));
}

/** What the letters would spell after the move. */
export function spell(word: string, gap: Move['gap']): string {
  if (gap === 'take') return word.replace('L', '');
  return `${word.slice(0, gap)}L${word.slice(gap)}`;
}

export function play(page: Page, state: State, move: Move): Outcome {
  const thing = page.things.find((one) => one.id === move.thing);
  const from = state.words[move.thing];
  if (!thing || from === undefined) return { ok: false, word: '', say: null };
  const word = spell(from, move.gap);
  const taking = move.gap === 'take';
  if (!isShown(thing, state.words) || taking !== from.includes('L')) return { ok: false, word, say: null };
  if (!taking && state.pocket < 1) return { ok: false, word, say: 'There’s no L in the pocket. Take one out of something first.' };
  if (!thing.forms.includes(word)) return { ok: false, word, say: page.refusals?.[word] ?? null };
  const lock = thing.locks?.find((one) => (!one.to || one.to === word) && holds(one.while, state.words));
  if (lock) return { ok: false, word, say: lock.say };
  return { ok: true, word, state: { words: { ...state.words, [thing.id]: word }, pocket: state.pocket + (taking ? 1 : -1) } };
}

/** Everything is as it has to be, whatever is in the pocket. */
export function isReady(page: Page, state: State): boolean {
  return holds(page.goal, state.words);
}

export function isDone(page: Page, state: State): boolean {
  return isReady(page, state) && state.pocket >= page.carry;
}

export function moves(page: Page, state: State): Move[] {
  return page.things.flatMap((thing): Move[] => {
    const word = state.words[thing.id]!;
    const gaps: Move['gap'][] = word.includes('L') ? ['take'] : Array.from({ length: word.length + 1 }, (_, gap) => gap);
    return gaps.map((gap) => ({ thing: thing.id, gap })).filter((move) => play(page, state, move).ok);
  });
}

/** A shortest way from here to the end of the page, or null if there is none. */
export function solve(page: Page, start: State): Move[] | null {
  const key = (state: State) => `${state.pocket} ${page.things.map((thing) => state.words[thing.id]).join(' ')}`;
  const seen = new Set([key(start)]);
  let edge: { state: State; path: Move[] }[] = [{ state: start, path: [] }];
  while (edge.length > 0) {
    const next: typeof edge = [];
    for (const { state, path } of edge) {
      if (isDone(page, state)) return path;
      for (const move of moves(page, state)) {
        const outcome = play(page, state, move);
        if (!outcome.ok || seen.has(key(outcome.state))) continue;
        seen.add(key(outcome.state));
        next.push({ state: outcome.state, path: [...path, move] });
      }
    }
    edge = next;
  }
  return null;
}

/** Every word there is to find. */
export const ALL_WORDS: readonly string[] = PAGES.flatMap((page) => page.things.flatMap((thing) => thing.forms));
