import { CHEERS, NEEDS, TURNS, VILLAGE, type Turn, type Who } from './people';
import { ASKS, MANNERS, read, TALKS, type Ask, type Line, type Note, type Story, type Talk } from './script';

/** Calls between six o'clock and half past eleven, ten minutes each. */
export const CALLS = 33;
const START = 18 * 60;
/** Who rings first. After that, whoever has waited longest. */
const ORDER: readonly Who[] = ['tripp', 'toby', 'ted', 'augusta', 'dunnock', 'gale', 'pocket', 'desmond', 'queenie', 'joan', 'vicar', 'pym', 'surgery'];

export interface Night extends Story {
  readonly calls: number;
  /** The lamps that are lit, first come first. */
  readonly lit: readonly Who[];
  /** When each of them was last answered, and how many times they have rung. */
  readonly last: Partial<Record<Who, number>>;
  readonly rung: Partial<Record<Who, number>>;
  readonly notes: readonly Note[];
}

export function asks(night: Pick<Night, 'done' | 'heard'>, who: Who): readonly Ask[] {
  return (ASKS[who] ?? []).filter((ask) => !ask.when || ask.when(night));
}
/** What they say when you answer. */
export function request(night: Night, who: Who): Ask {
  const wants = asks(night, who);
  const ask = wants[(night.rung[who] ?? 0) % wants.length];
  if (!ask) throw new Error(`${who} has nothing to ask`);
  return ask;
}

const slots = (calls: number): number => Math.min(3, calls + 1);
function light(night: Night): Night {
  if (night.calls >= CALLS) return { ...night, lit: [] };
  const rings = (who: Who) => asks(night, who).length > 0;
  const lit = night.lit.filter(rings);
  const waiting = ORDER.filter((who) => rings(who) && !lit.includes(who)).sort((a, b) => (night.last[a] ?? -1) - (night.last[b] ?? -1));
  return { ...night, lit: [...lit, ...waiting].slice(0, Math.max(lit.length, slots(night.calls))) };
}
export const evening = (): Night => light({ calls: 0, lit: [], last: {}, rung: {}, notes: [], done: new Set(), heard: new Set() });
/** Rebuild a night from what was saved of it. */
export const resume = (night: Night): Night => light(night);
export const over = (night: Night): boolean => night.lit.length === 0;

export const ready = (done: ReadonlySet<Turn>, turn: Turn): boolean => !done.has(turn) && (NEEDS[turn] ?? []).every((need) => done.has(need));
/** Whoever is happy, in the order of the switchboard. */
export function happy(done: ReadonlySet<Turn>): Who[] {
  const glad = new Set(TURNS.filter((turn) => done.has(turn)).flatMap((turn) => CHEERS[turn]));
  return VILLAGE.filter((who) => glad.has(who));
}
/** Something still to be put right, for a hint. */
export const next = (done: ReadonlySet<Turn>): Turn | undefined => (['pig', 'santa', 'pearl', 'baby', 'engaged', 'plough', 'supper', 'sisters', 'admiral', 'carols'] as const).find((turn) => ready(done, turn));

const HOURS = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'];
const TENS = ['o’clock', 'ten', 'twenty', 'thirty', 'forty', 'fifty'];
const minute = (calls: number): number => START + calls * 10;
/** As the Speaking Clock would say it. */
export const spoken = (calls: number): string => `${HOURS[Math.floor(minute(calls) / 60) % 12]!} ${TENS[Math.floor((minute(calls) % 60) / 10)]!}`;
export const written = (calls: number): string => `${((Math.floor(minute(calls) / 60) + 11) % 12) + 1}.${String(minute(calls) % 60).padStart(2, '0')}`;

export interface Heard {
  readonly night: Night;
  readonly lines: readonly Line[];
  /** Only what wasn't known already. */
  readonly learnt: readonly Note[];
  readonly does?: Turn;
  readonly talk?: Talk;
}
/** Put a caller through to somebody, rightly or wrongly. */
export function connect(night: Night, caller: Who, to: Who): Heard {
  const asked = request(night, caller).to;
  const talk = TALKS.find((t) => t.caller === caller && t.to === to && (!t.asked || t.asked === asked) && (!t.when || t.when(night)));
  const manners = [MANNERS[to].answer, MANNERS[caller].oops, MANNERS[to].wrong].flatMap(read);
  let lines: readonly Line[] = talk?.lines ?? manners;
  if (talk && !talk.does && night.heard.has(talk.id)) lines = [manners[0]!, ...read("* They have the same conversation as last time. You could join in.")];
  lines = lines.map((line) => ({ ...line, text: line.text.replace('{time}', spoken(night.calls)) }));
  const known = new Set(night.notes.map(([who, text]) => `${who} ${text}`));
  const learnt = (talk?.notes ?? []).filter(([who, text]) => !known.has(`${who} ${text}`));
  const calls = night.calls + 1;
  return {
    lines,
    learnt,
    ...(talk ? { talk } : {}),
    ...(talk?.does ? { does: talk.does } : {}),
    night: light({
      calls,
      lit: night.lit.filter((who) => who !== caller),
      last: { ...night.last, [caller]: calls },
      rung: { ...night.rung, [caller]: (night.rung[caller] ?? 0) + 1 },
      notes: [...night.notes, ...learnt],
      done: talk?.does ? new Set([...night.done, talk.does]) : night.done,
      heard: talk ? new Set([...night.heard, talk.id]) : night.heard,
    }),
  };
}
