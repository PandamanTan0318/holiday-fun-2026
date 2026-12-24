import { ACTS, type Act, type Id } from './programme';
import { Writer, type Feel, type Score } from './score';
import { DECK, FAITHFUL, HARK, JINGLE, JOY, KINGS, SHIPS, SILENT, type Tune } from './tunes';

const SWING = 0.64;
const STRAIGHT = 0.5;

/* ---------------------------------------------------------- What each act asks for, four bars at a time.
   A phrase writes itself from the writer's place in the music and does not move it on. */

interface Clapping {
  readonly twice?: boolean;
  readonly stop?: boolean;
  readonly crowd?: boolean;
  /** Leaves off the very last clap, when something else comes straight after. */
  readonly neat?: boolean;
}
/** Clap on two and four. `twice` doubles the second one, `stop` waits a bar, `crowd` lets the sheep join in. */
function clap(w: Writer, how: Clapping = {}): void {
  for (let bar = 0; bar < 4; bar++) {
    if (bar % 2 === 0) w.turn();
    const at = bar * 4;
    if (how.crowd) for (const beat of [0, 2]) w.sign(at + beat, 'crowd');
    if (how.stop && bar === 3) continue;
    const beats = how.twice && bar % 2 && !(how.neat && bar === 3) ? [1, 3, 3.5] : [1, 3];
    for (const beat of beats) {
      w.hit(at + beat);
      w.sign(at + beat, 'clap');
    }
  }
  if (how.twice) {
    w.shout(5.5, 'Twice!');
    if (!how.neat) w.shout(13.5, 'Twice!');
  }
  if (how.stop) {
    w.shout(11.5, 'Hold it…', 3);
    w.stop(12, 16);
  }
}

const SUNG = [
  [0, 1, 2],
  [0, 1, 2, 2.5],
  [0, 0.5, 1, 2],
  [0, 1.5, 2],
  [0, 0.5, 1, 1.5, 2],
  [0, 1, 1.5, 2.5],
  [0.5, 1.5, 2.5],
] as const;
/** She sings a bar, you sing it back. */
function echo(w: Writer, first: number, second: number): void {
  [first, second].forEach((which, i) => {
    w.turn();
    for (const beat of SUNG[which]!) {
      w.sign(i * 8 + beat, 'fa', 0.45);
      w.hit(i * 8 + 4 + beat, i * 8);
    }
  });
}

const FLIGHTS = { quick: 1, lob: 2, high: 4 } as const;
type Throw = readonly [beat: number, how: keyof typeof FLIGHTS];
const THROWN: readonly (readonly Throw[])[] = [
  [[0, 'lob'], [4, 'lob'], [8, 'lob'], [12, 'lob']],
  [[0, 'lob'], [4, 'quick'], [6, 'quick'], [8, 'lob'], [12, 'quick'], [14, 'quick']],
  [[0, 'high'], [6, 'lob'], [8, 'high'], [13, 'quick']],
  [[0, 'high'], [1, 'lob'], [6, 'quick'], [8, 'high'], [10, 'quick'], [14, 'quick']],
  [[0, 'lob'], [2, 'lob'], [4, 'lob'], [7, 'quick'], [8, 'high'], [11, 'lob'], [14, 'quick']],
];
/** Things thrown at you, to be hit when they get there. */
function catching(w: Writer, which: number): void {
  THROWN[which]!.forEach(([beat, how], i) => {
    if (i % 2 === 0) w.turn();
    const long = FLIGHTS[how];
    w.sign(beat, 'throw', long, long);
    w.hit(beat + long, beat);
  });
}

/** A step on every beat, or on every "and", a bar at a time. `_` is for getting your breath back. */
function march(w: Writer, bars: string, before = '_'): void {
  if (bars[0] === 'b' && before !== 'b') w.shout(-2, 'Off the beat!', 2.5);
  [...bars].forEach((bar, i) => {
    const at = i * w.meter;
    const next = bars[i + 1] ?? '_';
    const last = i ? bars[i - 1]! : before;
    if (i % 2 === 0 || bar !== last) w.turn();
    if (bar !== '_')
      for (let beat = 0; beat < w.meter; beat++) {
        const step = beat + (bar === 'b' ? 0.5 : 0);
        // There isn't time to get back on the beat from the very last "and".
        if (bar === 'b' && next === 'a' && beat === w.meter - 1) continue;
        w.hit(at + step);
        w.sign(at + step, 'step', 0.4, bar === 'b' ? 1 : 0);
      }
    if (next !== bar && next !== '_') w.shout(at + w.meter - 2, next === 'b' ? (bar === '_' ? 'Off the beat!' : 'And OFF!') : 'And ON!');
    if (next === '_' && bar !== '_' && i + 1 < bars.length) w.shout(at + w.meter - 1, 'At ease', 3);
  });
}

/** `quick` ships are nose to tail and `slow` ones a beat apart. Told two beats before. */
function ships(w: Writer, fleet: string, third: number): void {
  [...fleet].forEach((kind, i) => {
    const at = i * 4;
    if (kind === '_') return;
    w.turn();
    const passing = kind === 'q' ? [0, third, 2 * third] : [0, 1, 2];
    const cue = at;
    w.shout(cue, kind === 'q' ? 'Three QUICK!' : 'Three slow', 1.8);
    for (const beat of passing) {
      w.sign(cue + beat * 0.5, 'bell', 0.3, kind === 'q' ? 1 : 0);
      // The last slow one goes by as the next lot are being announced.
      w.sign(cue, 'ship', 2 + beat, kind === 'q' ? 1 : 0);
      w.hit(at + 2 + beat, cue);
    }
  });
}

/** Two kings hold a note, and then it's you. */
function kings(w: Writer, long: number, every: number): void {
  w.turn();
  w.sign(0, 'note', long, 0);
  w.sign(every, 'note', long, 1);
  w.hold(every * 2, every * 2 + long, 0);
  if (long > every * 0.9) w.shout(every * 2 + long, 'And off', 1.2);
}

/* ---------------------------------------------------------------------------------- The eight numbers */

function opening(): Score {
  const w = new Writer(4, [{ beat: -8, bpm: 124 }], SWING);
  w.act('clap');
  w.crash();
  const hows = [{}, {}, { twice: true }, {}, { stop: true }, { twice: true }, { crowd: true }, { crowd: true, twice: true }];
  hows.forEach((how, i) => {
    clap(w, how);
    if (i === 6) w.shout(-1.5, 'Ignore the sheep', 3);
    w.play(HARK, i * 4, i * 4 + 4, { feel: 'swing', lead: i % 4 === 3 ? 'clarinet' : 'trumpet' });
  });
  w.last(HARK);
  return w.finish();
}

function falala(): Score {
  const w = new Writer(4, [{ beat: -8, bpm: 128 }], SWING);
  w.act('echo');
  const pairs = [[0, 0], [0, 1], [2, 1], [2, 3], [3, 3], [4, 1], [5, 4], [6, 4]] as const;
  pairs.forEach(([a, b], i) => {
    echo(w, a, b);
    // The tune keeps out of the way.
    w.play(DECK, i * 4, i * 4 + 4, { feel: 'swing', lead: i % 2 ? 'clarinet' : 'piano', loud: 0.55, key: i < 4 ? 0 : 2 });
  });
  w.last(DECK, 2);
  return w.finish();
}

function snowballs(): Score {
  const w = new Writer(4, [{ beat: -8, bpm: 144 }], SWING);
  w.act('catch');
  [0, 1, 1, 2, 2, 3, 4, 3].forEach((which, i) => {
    catching(w, which);
    w.play(JINGLE, i * 4, i * 4 + 4, { feel: 'swing', lead: i < 4 ? 'clarinet' : 'trumpet', loud: 0.8 });
  });
  w.last(JINGLE);
  return w.finish();
}

function procession(): Score {
  const w = new Writer(4, [{ beat: -8, bpm: 112 }], STRAIGHT);
  w.act('march');
  const bars = 'aaaaaa_abbba_bbbaabbaaabbaabaabb';
  march(w, bars);
  w.play(FAITHFUL, 0, 32, { feel: 'parade', lead: 'trumpet' });
  w.last(FAITHFUL);
  return w.finish();
}

function harbour(): Score {
  const w = new Writer(2, [{ beat: -8, bpm: 104 }], STRAIGHT);
  w.act('ships');
  const fleets = ['ssqs', 'sqsq', 'qqsq', 'qsqq', 'sqqs', 'qqqs', 'qqqq'];
  const keys = [0, 0, 2, 2, 4, 4, 5];
  fleets.forEach((fleet, i) => {
    ships(w, fleet, 1 / 3);
    w.play(SHIPS, 0, 8, { feel: 'jig', lead: i % 2 ? 'fiddle' : 'clarinet', key: keys[i]!, loud: 0.8 });
  });
  w.last(SHIPS, 5);
  return w.finish(4);
}

function trombones(): Score {
  const w = new Writer(3, [{ beat: -6, bpm: 156 }], SWING);
  w.act('kings');
  // How long the note is, and how many beats each king gets.
  const goes = [[3, 3], [3, 3], [3, 3], [2, 3], [6, 6], [2, 3], [3, 3], [6, 6], [2, 3], [2, 3], [3, 3], [5, 6], [2, 3], [3, 3]] as const;
  let bar = 0;
  for (const [long, every] of goes) {
    kings(w, long, every);
    const bars = every === 6 ? 8 : 4;
    w.play(KINGS, bar, bar + bars, { feel: 'waltz', lead: 'clarinet', loud: 0.6 });
    bar += bars;
  }
  w.last(KINGS);
  return w.finish(3);
}

/** The band stops, and comes back in when you do. */
function silence(w: Writer, bars: number): void {
  w.turn();
  w.hit(bars * w.meter, 0);
  w.rest(bars);
}
function triangle(): Score {
  const w = new Writer(3, [{ beat: -6, bpm: 112 }], STRAIGHT);
  w.act('hush');
  const goes = [[2, 1], [4, 1], [6, 1], [8, 2], [10, 1], [12, 2], [16, 2], [18, 1], [20, 3], [22, 4]] as const;
  let from = 0;
  for (const [to, bars] of goes) {
    w.play(SILENT, from, to, { feel: 'hush', lead: 'clarinet', loud: 0.8 });
    silence(w, bars);
    from = to;
  }
  w.play(SILENT, 22, 23, { feel: 'hush', lead: 'clarinet', loud: 0.8 });
  w.last(SILENT);
  return w.finish(3);
}

const CALLS: Record<Act, string> = { clap: 'Clap!', echo: 'Sing it back!', catch: 'Heads up!', march: 'March!', ships: 'Ships!', kings: 'Trombones!', hush: 'Triangle…' };
/** Four bars of any act, in four time. `hard` runs from 0 to 2. */
function phrase(w: Writer, act: Act, hard: number, tune: Tune, from: number, key: number, any: () => number = () => 0): void {
  w.act(act);
  const feel: Feel = act === 'march' ? 'parade' : 'swing';
  const pick = <T>(easy: readonly T[], middling: readonly T[], tough: readonly T[]): T => {
    const some = [easy, middling, tough][hard]!;
    return some[Math.floor(any() * some.length)]!;
  };
  w.shout(-2, CALLS[act], 2.5);
  if (act === 'clap') clap(w, { ...pick<Clapping>([{}], [{ twice: true }], [{ twice: true, crowd: true }, { stop: true, crowd: true }]), neat: true });
  else if (act === 'echo') echo(w, ...pick<[number, number]>([[0, 1], [0, 0]], [[2, 1], [3, 2]], [[4, 5], [6, 4]]));
  else if (act === 'catch') catching(w, pick([0, 1], [2, 1], [3, 4]));
  else if (act === 'march') march(w, pick(['aaa_'], ['aab_', 'bba_'], ['aba_', 'bab_']));
  else if (act === 'ships') ships(w, pick(['sss_', 'sqs_'], ['sqsq', 'qssq'], ['qqqq', 'qsqq']), 0.5);
  else if (act === 'kings') kings(w, pick([4], [3, 4], [2, 3]), 4);
  if (act !== 'hush') w.play(tune, from, from + 4, { feel, lead: 'trumpet', key, loud: act === 'echo' ? 0.4 : 0.9 });
  else {
    w.play(tune, from, from + 2, { feel, key });
    silence(w, 2);
  }
}

function finale(): Score {
  const w = new Writer(4, [{ beat: -8, bpm: 126 }], SWING);
  w.crash();
  const running = [['clap', 1], ['catch', 0], ['echo', 0], ['march', 0], ['kings', 0], ['ships', 0], ['clap', 2], ['catch', 2], ['march', 1]] as const;
  running.forEach(([act, hard], i) => {
    if (i === 5) w.faster(136);
    phrase(w, act, hard, JOY, (i * 4) % 20, i < 5 ? 0 : 2);
  });
  // "And heaven, and heaven, and nature…"
  w.act('hush');
  w.play(JOY, 16, 18, { feel: 'swing', key: 2 });
  silence(w, 2);
  w.last(JOY, 2);
  return w.finish();
}

/** The next acts, never the same twice running, and all of them before any comes round again. */
function* shuffled(any: () => number): Generator<Act> {
  let last: Act | null = null;
  for (;;) {
    const bag: Act[] = [...ACTS];
    while (bag.length) {
      const act: Act = bag.splice(Math.floor(any() * bag.length), 1)[0]!;
      if (act === last) {
        bag.push(act);
        continue;
      }
      last = act;
      yield act;
    }
  }
}
export const LONGEST = 90;
/** Goes on until you've had enough, faster all the time. */
export function afterHours(any: () => number): Score {
  const w = new Writer(4, [{ beat: -8, bpm: 112 }], SWING);
  const acts = shuffled(any);
  const tunes = [HARK, JINGLE, DECK, JOY] as const;
  for (let i = 0; i < LONGEST; i++) {
    if (i) w.faster(Math.min(158, 112 + i * 3));
    const set = Math.floor(i / 7);
    phrase(w, acts.next().value as Act, i < 5 ? 0 : i < 14 ? (any() < 0.5 ? 0 : 1) : any() < 0.4 ? 1 : 2, tunes[set % 4]!, (i % 4) * 4, [0, 2, -1, 1, 3][set % 5]!, any);
  }
  w.last(JOY);
  return w.finish();
}

const MAKERS: Record<Id, () => Score> = { clap: opening, echo: falala, catch: snowballs, march: procession, ships: harbour, kings: trombones, hush: triangle, finale };
const made = new Map<string, Score>();
const once = (name: string, make: () => Score): Score => {
  const found = made.get(name) ?? make();
  made.set(name, found);
  return found;
};
export const number = (id: Id): Score => once(id, MAKERS[id]);

/** A few easy goes at an act, slower and without the tune. The first go is shown to you. */
export const rehearsal = (act: Act): Score =>
  once(`${act}?`, () => {
    const quiet = { loud: 0 };
    if (act === 'ships') {
      const w = new Writer(2, [{ beat: -8, bpm: 92 }], STRAIGHT);
      w.act(act);
      for (const fleet of ['sqqs', 'sqsq', 'qqsq', 'sqqs']) {
        ships(w, fleet, 1 / 3);
        w.play(SHIPS, 0, 8, { feel: 'jig', ...quiet });
      }
      return w.finish(4);
    }
    if (act === 'kings') {
      const w = new Writer(3, [{ beat: -6, bpm: 138 }], SWING);
      w.act(act);
      for (const long of [3, 3, 2, 3, 2, 3, 3, 2]) {
        kings(w, long, 3);
        w.play(KINGS, 0, 4, { feel: 'waltz', ...quiet });
      }
      return w.finish(3);
    }
    if (act === 'hush') {
      const w = new Writer(3, [{ beat: -6, bpm: 112 }], STRAIGHT);
      w.act(act);
      for (const bars of [1, 1, 2, 1, 2, 2, 1]) {
        w.play(SILENT, 0, 2, { feel: 'hush', lead: 'piano', loud: 0.6 });
        silence(w, bars);
      }
      w.last(SILENT);
      return w.finish(3);
    }
    const w = new Writer(4, [{ beat: -8, bpm: act === 'march' ? 104 : 114 }], act === 'march' ? STRAIGHT : SWING);
    w.act(act);
    for (let i = 0; i < 4; i++) {
      if (act === 'clap') clap(w, { twice: i > 0 });
      else if (act === 'echo') echo(w, i % 2 ? 2 : 0, i % 2 ? 0 : 1);
      else if (act === 'catch') catching(w, i % 2 ? 2 : 1);
      else march(w, ['aaa_', 'bbb_', 'aabb', 'bbaa'][i]!, i === 3 ? 'b' : '_');
      const tune = { clap: HARK, echo: DECK, catch: JINGLE, march: FAITHFUL }[act];
      w.play(tune, 16 + i * 4, 20 + i * 4, { feel: act === 'march' ? 'parade' : 'swing', ...quiet });
    }
    return w.finish();
  });
