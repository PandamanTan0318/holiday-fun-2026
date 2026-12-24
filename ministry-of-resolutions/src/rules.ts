/** The regulations, and what's on the papers they're about. */
import type { Look } from './look';

export type Hand = 'neat' | 'loopy' | 'scrawl' | 'child' | 'paw';
export type Duty = 'sixpence' | 'shilling';

export interface Applicant {
  readonly id: string;
  readonly name: string;
  readonly job: string;
  readonly look: Look;
  /** What it says after "I hereby resolve that". One, or two. */
  readonly lines: readonly string[];
  /** How far the year on the form is from the one it should be. */
  readonly late: number;
  readonly signed: string | null;
  readonly hand: Hand;
  readonly duty: Duty;
  /** The identity card that was handed over, if one was. */
  readonly card: { readonly name: string; readonly born: string; readonly look: Look } | null;
  /** What the drawer has them down for last year. */
  readonly record: { readonly line: string; readonly how: string } | null;
  /** What no paper can say for itself. */
  readonly truth: {
    /** Somebody else would have to do it. */
    readonly others: boolean;
    /** Nobody could ever tell if it was done. */
    readonly vague: boolean;
    /** It's the same as last year's, however it's put. */
    readonly again: boolean;
    /** They're at it now. */
    readonly caught: boolean;
    /** The two of them can't both be kept. */
    readonly clash: boolean;
    /** Giving something up, not taking something up. */
    readonly gives: boolean;
  };
  readonly says: string;
  /** How they take it. */
  readonly granted?: string;
  readonly refused?: string;
  /** What came of it, a year later. */
  readonly later?: { readonly yes: string; readonly no: string };
}

export type RuleId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
export interface Rule {
  readonly id: RuleId;
  /** The first shift it applies to, from 0. */
  readonly from: number;
  readonly name: string;
  readonly text: string;
  readonly broken: (a: Applicant) => boolean;
  /** What the pink slip says about it. */
  readonly slip: (a: Applicant, year: number) => string;
}

const kinds = { sixpence: 'sixpenny', shilling: 'shilling' } as const;
export const RULES: readonly Rule[] = [
  {
    id: 1,
    from: 0,
    name: 'The right year',
    text: 'It’s for YEAR. Not before, and not after.',
    broken: (a) => a.late !== 0,
    slip: (a, year) => `The form was for ${year + a.late}. It’s ${year} we’re doing.`,
  },
  {
    id: 2,
    from: 0,
    name: 'Signed',
    text: 'It’s signed, with the name at the top of the form.',
    broken: (a) => a.signed !== a.name,
    slip: (a) => (a.signed ? `It was signed by ${a.signed}. That isn’t who it was for.` : 'Nobody had signed it.'),
  },
  {
    id: 3,
    from: 0,
    name: 'Yourself only',
    text: 'It’s about the person asking. You can’t resolve that somebody else will do something.',
    broken: (a) => a.truth.others,
    slip: () => 'It was somebody else who’d have to do it.',
  },
  {
    id: 4,
    from: 1,
    name: 'An amount',
    text: 'It says how much, how many, how often or when. “More” isn’t an amount. “Never” is.',
    broken: (a) => a.truth.vague,
    slip: () => 'It didn’t say how much, how many, how often or when. How would we ever check?',
  },
  {
    id: 5,
    from: 1,
    name: 'Identity',
    text: 'The identity card has their name and their face on it.',
    broken: (a) => !a.card || a.card.name !== a.name || a.card.look.who !== a.look.who,
    slip: (a) => (!a.card ? 'There wasn’t a card.' : a.card.name !== a.name ? `The card belonged to ${a.card.name}.` : 'That wasn’t their face on the card.'),
  },
  {
    id: 6,
    from: 2,
    name: 'Something new',
    text: 'It isn’t what they resolved last year, however they put it. The drawer has a record.',
    broken: (a) => a.truth.again,
    slip: () => 'It was the same as last year’s. They’d only put it differently.',
  },
  {
    id: 7,
    from: 2,
    name: 'Not already broken',
    text: 'They aren’t breaking it at the window. Look up now and then.',
    broken: (a) => a.truth.caught,
    slip: () => 'They were breaking it right in front of you.',
  },
  {
    id: 8,
    from: 3,
    name: 'Duty paid',
    text: 'It has the right stamp: sixpence to give something up, a shilling to take something up.',
    broken: (a) => a.duty !== dutyOn(a),
    slip: (a) => `It needed a ${kinds[dutyOn(a)]} stamp. That was a ${kinds[a.duty]} one.`,
  },
  {
    id: 9,
    from: 4,
    name: 'Both, or neither',
    text: 'If there are two, it’s possible to keep both.',
    broken: (a) => a.truth.clash,
    slip: () => 'Nobody could keep both of those.',
  },
];

export const dutyOn = (a: Applicant): Duty => (a.truth.gives ? 'sixpence' : 'shilling');
export const inForce = (shift: number): Rule[] => RULES.filter(({ from }) => from <= shift);
/** Every regulation in force that a form breaks. */
export const faults = (a: Applicant, shift: number): RuleId[] => inForce(shift).filter(({ broken }) => broken(a)).map(({ id }) => id);

/** What the clerk stamped: granted, or refused under a regulation. */
export type Verdict = 'granted' | RuleId;
export function right(a: Applicant, verdict: Verdict, shift: number): boolean {
  const wrong = faults(a, shift);
  return verdict === 'granted' ? !wrong.length : wrong.includes(verdict);
}

/** The pink slip for a mistake, or null for none. */
export function slip(a: Applicant, verdict: Verdict, shift: number, year: number): string | null {
  if (right(a, verdict, shift)) return null;
  const [first] = faults(a, shift);
  if (!first) return `There was nothing wrong with it. It didn’t break regulation ${verdict}, or any other.`;
  const why = RULES[first - 1]!.slip(a, year);
  return verdict === 'granted' ? `That should have been refused. Regulation ${first}: ${why}` : `Quite right to refuse it, but not under regulation ${verdict}. Regulation ${first}: ${why}`;
}

/** Fills in the years: YEAR, YEAR-1 and so on. */
export const dated = (text: string, year: number): string => text.replace(/YEAR(?:([-+])(\d+))?/g, (_, sign: string | undefined, by: string | undefined) => String(year + (by ? Number(by) * (sign === '-' ? -1 : 1) : 0)));

/** The year that everybody's resolving about. It's next year's, until the middle of it. */
export const comingYear = (now: Date): number => now.getFullYear() + (now.getMonth() >= 6 ? 1 : 0);
