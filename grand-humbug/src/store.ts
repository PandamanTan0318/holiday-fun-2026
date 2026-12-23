/** What the hotel remembers between visits. */
export const BOOK_AS = 'grand-humbug:book';
export const MUTED_AS = 'grand-humbug:muted';

/** Solved with help or after a wrong guess, or at the first go without any. */
export type Grade = 'solved' | 'star';

/** Nothing decided, a suspect, or ruled out. */
export type Mark = 0 | 1 | 2;

export interface Book {
  readonly solved: Map<number, Grade>;
  night: number;
  /** The marks on that night's guests. */
  marks: Mark[];
  /** Whether that night can still be solved at the first go without help. */
  clean: boolean;
}

const isNight = (n: unknown): n is number => Number.isInteger(n) && (n as number) > 0 && (n as number) < 10_000;

/** Read what was saved, leaving out anything damaged. */
export function readBook(text: string | null): Book {
  const book: Book = { solved: new Map(), night: 1, marks: [], clean: true };
  let saved: unknown;
  try {
    saved = JSON.parse(text ?? 'null');
  } catch {
    return book;
  }
  if (typeof saved !== 'object' || !saved) return book;
  const { solved, night, marks, clean } = saved as Record<string, unknown>;
  if (Array.isArray(solved)) {
    for (const entry of solved as unknown[]) {
      if (!Array.isArray(entry)) continue;
      const [n, grade] = entry as unknown[];
      if (isNight(n) && (grade === 'solved' || grade === 'star')) book.solved.set(n, grade);
    }
  }
  if (isNight(night)) book.night = night;
  if (Array.isArray(marks)) book.marks = (marks as unknown[]).map((mark) => (mark === 1 || mark === 2 ? mark : 0));
  book.clean = clean !== false;
  return book;
}

export const writeBook = ({ solved, night, marks, clean }: Book): string => JSON.stringify({ solved: [...solved], night, marks, clean });

/** How many of the first `stay` nights are solved. */
export const nightsSolved = ({ solved }: Book, stay: number): number => [...solved.keys()].filter((night) => night <= stay).length;

/** The night to play after this one: the next that is not solved, going round once. */
export function nightAfter({ solved }: Book, night: number, stay: number): number {
  for (let i = 1; i <= stay; i++) {
    const next = ((night - 1 + i) % stay) + 1;
    if (night <= stay && !solved.has(next)) return next;
  }
  let next = stay + 1;
  while (solved.has(next)) next++;
  return next;
}
