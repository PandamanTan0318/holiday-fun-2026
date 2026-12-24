/** The village’s whole language. English speakers have been humming it for years without asking. */
export const WORDS = ['hey', 'nonny', 'fa', 'nowell', 'ding', 'dong', 'pan', 'pat', 'tra', 'ho', 'la', 'fum', 'wassail', 'lully', 'lullay', 'gloria', 'hosanna', 'in', 'excelsis'] as const;
export type Word = (typeof WORDS)[number];
export const isWord = (thing: unknown): thing is Word => (WORDS as readonly unknown[]).includes(thing);

/** One word as somebody says it. The longer they drag it out, the bigger the thing. */
export interface Token {
  readonly word: Word;
  readonly long: boolean;
  /** Whatever punctuation comes after it. */
  readonly after: string;
}
export const MOST = 12;

/** Reads `hey nonny, gloria~!`, where ~ is a word dragged out. */
export function read(text: string): Token[] {
  return text.split(/\s+/).flatMap((bit) => {
    const [, word, long, after] = /^([a-z]+)(~?)([.,!?…]*)$/.exec(bit) ?? [];
    return isWord(word) ? [{ word, long: long === '~', after: after ?? '' }] : [];
  });
}
export const spell = ({ word, long }: Pick<Token, 'word' | 'long'>): string => (long ? word.replace(/[aeiou]/, (vowel) => `${vowel}-${vowel}-${vowel}-${vowel}`) : word);
export const write = (tokens: readonly Pick<Token, 'word' | 'long'>[]): string => tokens.map(({ word, long }) => word + (long ? '~' : '')).join(' ');

interface Many {
  readonly count: number;
  readonly long: boolean;
}
export interface Saying {
  readonly count: Partial<Record<Word, Many>>;
  /** What comes after “in”. */
  readonly inside: Word | null;
}
/** Order matters to nobody here, except either side of “in”. */
export function understand(tokens: readonly Pick<Token, 'word' | 'long'>[]): Saying {
  const count: Partial<Record<Word, Many>> = {};
  for (const { word, long } of tokens) count[word] = { count: (count[word]?.count ?? 0) + 1, long: long || (count[word]?.long ?? false) };
  const at = tokens.findIndex(({ word }) => word === 'in');
  return { count, inside: at < 0 ? null : (tokens[at + 1]?.word ?? null) };
}
/**
 * Whether a saying fits a pattern. `la la` is exactly two, `la+` is one or more, `la~` is dragged out and `la*` is
 * anything. Saying “tra” or “fa” again is only being clear. “Hey” is only manners, so it’s only looked for when the pattern has it.
 */
export function fits(saying: Saying, pattern: string): boolean {
  const wanted = new Map<string, { count: number; mark: string }>();
  let inside: string | null = null;
  let last = '';
  for (const bit of pattern.split(' ')) {
    const mark = /[+*~]$/.exec(bit)?.[0] ?? '';
    const word = mark ? bit.slice(0, -1) : bit;
    wanted.set(word, { count: (wanted.get(word)?.count ?? 0) + 1, mark });
    if (last === 'in') inside = word;
    last = word;
  }
  for (const word of WORDS) {
    const said = saying.count[word];
    const want = wanted.get(word);
    if (!want) {
      if (said && word !== 'hey') return false;
      continue;
    }
    if (!said) return false;
    if (want.mark === '*' || word === 'tra' || word === 'fa') continue;
    if (want.mark === '+' ? said.long : said.long !== (want.mark === '~')) return false;
    if (want.mark !== '+' && said.count !== want.count) return false;
  }
  return saying.inside === inside;
}

interface Thing {
  readonly one: string;
  readonly many: string;
  readonly mass?: true;
}
export const THINGS: Partial<Record<Word, Thing>> = {
  nonny: { one: 'goat', many: 'goats' },
  nowell: { one: 'snow', many: 'lots of snow', mass: true },
  pan: { one: 'loaf', many: 'loaves' },
  pat: { one: 'butter', many: 'butters', mass: true },
  la: { one: 'song', many: 'songs' },
  fum: { one: 'fire', many: 'fires' },
  wassail: { one: 'cider', many: 'ciders', mass: true },
  lullay: { one: 'child', many: 'children' },
  gloria: { one: 'goose', many: 'geese' },
  hosanna: { one: 'potatoes', many: 'lots of potatoes', mass: true },
  excelsis: { one: 'oven', many: 'ovens' },
};
export const HOW: Partial<Record<Word, string>> = { ding: 'open', dong: 'shut', ho: 'stuck', lully: 'asleep' };
const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

/** As near as English gets. */
export function english(text: string): string {
  const clauses: string[] = [];
  let clause: Token[] = [];
  for (const token of read(text)) {
    clause.push(token);
    if (!token.after) continue;
    clauses.push(clauseIn(clause) + token.after);
    clause = [];
  }
  if (clause.length) clauses.push(`${clauseIn(clause)}.`);
  return clauses.map((bit, i) => (i === 0 || /[.!?…]$/.test(clauses[i - 1]!) ? capital(bit) : bit)).join(' ');
}
function clauseIn(tokens: readonly Token[]): string {
  const groups: { word: Word; count: number; long: boolean }[] = [];
  for (const { word, long } of tokens) {
    const last = groups[groups.length - 1];
    if (last?.word === word) {
      last.count++;
      last.long ||= long;
    } else groups.push({ word, count: 1, long });
  }
  let said = '';
  let no = false;
  let subject = 0;
  let giving = false;
  const add = (bit: string, join = ' '): void => {
    said += said ? join + bit : bit;
  };
  groups.forEach(({ word, count, long }, i) => {
    const before = groups[i - 1]?.word;
    const next = groups[i + 1]?.word;
    const thing = THINGS[word];
    const how = HOW[word];
    if (word === 'fa') {
      if (next && (THINGS[next] || HOW[next])) no = true;
      else add('no');
    } else if (word === 'hey') add('look', ', ');
    else if (word === 'tra') {
      add('give me', ', ');
      giving = true;
    } else if (word === 'in') add('in');
    else if (thing) {
      const huge = long ? 'huge ' : '';
      const name = count > 1 ? thing.many : thing.one;
      // “The goat’s stuck”, but “a goat”.
      const state = next && (HOW[next] ?? (next === 'fa' && HOW[groups[i + 2]?.word ?? 'fa']));
      const number = count > 1 ? `${NUMBERS[count] ?? count} ${huge}${name}` : `${huge}${name}`;
      let bit: string;
      if (before === 'in') bit = count > 1 ? `the ${number}` : `the ${huge}${name}`;
      else if (no) bit = `${count > 1 ? 'not' : 'no'} ${number}`;
      else if (count > 1) bit = state ? `the ${number}` : number;
      else if (state) bit = `the ${huge}${name}`;
      else bit = thing.mass ? `${huge}${name}` : `${/^[aeiou]/.test(huge + name) ? 'an' : 'a'} ${huge}${name}`;
      const last = before && (THINGS[before] ? ' and ' : before === 'hey' ? ', ' : HOW[before] ? ', ' : ' ');
      add(bit, last || ' ');
      no = false;
      subject = thing.mass && thing.one !== 'potatoes' && count === 1 ? 1 : count > 1 || thing.one === 'potatoes' ? 2 : 1;
    } else if (how) {
      const very = long ? 'very ' : '';
      const not = no ? 'not ' : '';
      if (subject && !giving) add(`${subject > 1 ? 'are' : 'is'} ${not}${very}${how}`);
      else add(count > 1 ? `${not}${NUMBERS[count] ?? count} ${very}${how}` : `${not}${very}${how}`, before === 'hey' || (before && HOW[before]) ? ', ' : ' ');
      no = false;
      subject = 0;
    }
  });
  return said;
}
