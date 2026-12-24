import { Tempo, swung, type Turn } from './tempo';
import type { Act } from './programme';
import type { Chord, Tune } from './tunes';


/** Something for you to do. `up` lets go of the note that the hit before it started. */
export interface Hit {
  readonly at: number;
  readonly act: Act;
  readonly up: boolean;
  /** When you were first told about it. Going back must never land between the two. */
  readonly cue: number;
  readonly pitch: number;
  /** Hits that belong together, for rehearsing. */
  readonly go: number;
}
/** Something somebody else does. */
export interface Sign {
  readonly at: number;
  readonly act: Act;
  readonly what: 'clap' | 'crowd' | 'fa' | 'throw' | 'step' | 'bell' | 'note' | 'ship';
  readonly long: number;
  /** Which king, or which way to march: whatever the act needs. */
  readonly which: number;
  readonly pitch: number;
}
export interface Shout {
  readonly at: number;
  readonly long: number;
  readonly text: string;
}
export interface Part {
  readonly act: Act;
  readonly from: number;
  readonly to: number;
}
export interface Span {
  readonly from: number;
  readonly to: number;
}
export type Voice = 'trumpet' | 'clarinet' | 'piano' | 'fiddle' | 'saxes' | 'bass' | 'tuba' | 'comp' | 'ride' | 'hat' | 'kick' | 'snare' | 'brush' | 'crash' | 'stick';
export interface Note {
  readonly at: number;
  readonly long: number;
  readonly voice: Voice;
  readonly pitch: number;
  readonly loud: number;
}
export interface Score {
  readonly meter: number;
  readonly tempo: Tempo;
  /** Beats of counting in, before beat 0. */
  readonly lead: number;
  readonly end: number;
  readonly notes: readonly Note[];
  readonly hits: readonly Hit[];
  readonly signs: readonly Sign[];
  readonly shouts: readonly Shout[];
  readonly parts: readonly Part[];
  /** Where the band has stopped. */
  readonly stops: readonly Span[];
  /** The first beat of every bar. */
  readonly bars: readonly number[];
}

/** How a band plays: what is under the tune. */
export type Feel = 'swing' | 'waltz' | 'parade' | 'jig' | 'hush';

type Draft<T> = { -readonly [K in keyof T]: T[K] };

/** Writes a number down, a few bars at a time. Beats given to it are straight ones, from the start of the phrase. */
export class Writer {
  /** Where the next bar goes. */
  beat = 0;
  private readonly notes: Note[] = [];
  private readonly hits: Draft<Hit>[] = [];
  private readonly signs: Draft<Sign>[] = [];
  private readonly shouts: Shout[] = [];
  private readonly parts: Draft<Part>[] = [];
  private readonly stops: Span[] = [];
  private readonly bars: number[] = [];
  private readonly chords: { at: number; chord: Chord; key: number }[] = [];
  private go = 0;
  constructor(
    readonly meter: number,
    private readonly turns: Turn[],
    private readonly and: number,
  ) {}

  private put(beat: number): number {
    return swung(this.beat + beat, this.and);
  }
  /** The band plays these bars of a tune. Moves on to the end of them unless `stay`. */
  play(tune: Tune, from: number, to: number, how: { feel: Feel; lead?: Voice; key?: number; loud?: number }): void {
    const { feel, lead = 'trumpet', key = 0, loud = 1 } = how;
    for (let b = from; b < to; b++) {
      const bar = tune.bars[b % tune.bars.length]!;
      const start = this.beat;
      this.bars.push(start);
      const at = (beat: number) => swung(start + beat, this.and);
      const note = (beat: number, long: number, voice: Voice, pitch: number, level: number) => this.notes.push({ at: at(beat), long: at(beat + long) - at(beat), voice, pitch, loud: level });
      for (const { at: when, chord } of bar.chords) this.chords.push({ at: start + when, chord, key });
      const under = (beat: number) => bar.chords.reduce((found, one) => (one.at <= beat + 1e-6 ? one : found)).chord;

      if (loud > 0)
        for (const one of bar.notes) {
          note(one.at, one.long, lead, one.pitch + key, loud);
          if (one.long < 1 || feel === 'hush' || feel === 'jig') continue;
          // Two saxophones sit under the long ones, on the nearest notes of the chord.
          const { root, tones } = under(one.at);
          const below = Array.from({ length: 14 }, (_, i) => one.pitch - 3 - i).filter((pitch) => tones.some((tone) => (pitch - root - tone) % 12 === 0));
          for (const pitch of below.slice(0, 2)) note(one.at, one.long * 0.9, 'saxes', pitch + key, 0.5 * loud);
        }

      const low = (beat: number, step: number) => {
        const { root, tones } = under(beat);
        const pitch = root + tones[step % tones.length]! + key;
        return pitch > 48 ? pitch - 12 : pitch;
      };
      const comp = (beat: number, long: number, level: number) => {
        const { root, tones } = under(beat);
        for (const tone of tones) {
          let pitch = root + tone + key + 12;
          while (pitch < 53) pitch += 12;
          while (pitch > 65) pitch -= 12;
          note(beat, long, 'comp', pitch, level);
        }
      };
      const next = tune.bars[(b + 1) % tune.bars.length]!.chords[0]!.chord.root + key;
      if (feel === 'swing') {
        for (let i = 0; i < this.meter; i++) {
          const fresh = bar.chords.some((one) => one.at === i);
          // Walk up the chord, and step into the next one from just below or above.
          const pitch = i === this.meter - 1 ? (next > 48 ? next - 12 : next) + (b % 2 ? 1 : -1) : fresh ? low(i, 0) : low(i, [0, 2, 1, 2][i]! + (b % 2));
          note(i, 0.92, 'bass', pitch, 0.95);
          note(i, 1, 'ride', 0, i % 2 ? 0.75 : 0.5);
          if (i % 2) note(i, 0.2, 'hat', 0, 0.7);
          if (i % 2) note(i + 0.5, 0.3, 'ride', 0, 0.42);
          note(i, 0.3, 'kick', 0, 0.35);
        }
        comp(b % 2 ? 0.5 : 0, 0.4, 0.5);
        comp(b % 2 ? 2.5 : 1.5, 0.7, 0.62);
        if (b % 4 === 3) for (const [beat, level] of [[2.5, 0.35], [3, 0.5], [3.5, 0.7]] as const) note(beat, 0.2, 'snare', 0, level);
      } else if (feel === 'waltz') {
        note(0, 1.4, 'bass', low(0, 0), 1);
        note(b % 2 ? 1.5 : 2, 0.8, 'bass', low(2, b % 2 ? 1 : 2), 0.7);
        for (const [beat, level] of [[0, 0.6], [1, 0.75], [1.5, 0.4], [2, 0.6]] as const) note(beat, 1, 'ride', 0, level);
        note(1, 0.2, 'hat', 0, 0.7);
        note(0, 0.3, 'kick', 0, 0.5);
        comp(1, 0.4, 0.5);
        if (b % 2) comp(2.5, 0.5, 0.5);
      } else if (feel === 'parade') {
        note(0, 0.8, 'tuba', low(0, 0), 1);
        note(2, 0.8, 'tuba', low(2, bar.chords.length > 1 ? 0 : 2), 0.9);
        note(0, 0.3, 'kick', 0, 0.8);
        note(b % 2 ? 2.5 : 2, 0.3, 'kick', 0, 0.75);
        for (const [beat, level] of [[0.5, 0.3], [1, 0.62], [1.5, 0.3], [1.75, 0.3], [2.5, 0.35], [3, 0.65], [3.5, 0.45]] as const) note(beat, 0.2, 'snare', 0, level);
        comp(1, 0.3, 0.45);
        comp(3, 0.3, 0.45);
      } else if (feel === 'jig') {
        note(0, 0.8, 'bass', low(0, 0), 1);
        note(1, 0.8, 'bass', low(1, bar.chords.length > 1 ? 0 : 2), 0.85);
        note(0, 0.3, 'kick', 0, 0.8);
        for (const [beat, level] of [[0, 0.5], [2 / 3, 0.35], [1, 0.6], [5 / 3, 0.35]] as const) note(beat, 0.2, 'brush', 0, level);
        comp(2 / 3, 0.25, 0.4);
        comp(5 / 3, 0.25, 0.4);
      } else {
        note(0, 2.6, 'bass', low(0, 0), 0.75);
        comp(1, 0.9, 0.32);
        comp(2, 0.9, 0.26);
        for (const [beat, level] of [[0, 0.3], [1, 0.45], [2, 0.4]] as const) note(beat, 0.6, 'brush', 0, level);
      }
      this.beat += this.meter;
    }
  }
  /** Bars where nobody plays a thing. */
  rest(bars: number): void {
    this.stops.push({ from: this.beat, to: this.beat + bars * this.meter });
    for (let b = 0; b < bars; b++) this.bars.push(this.beat + b * this.meter);
    this.beat += bars * this.meter;
  }
  /** A stop inside bars that are already there, `from` and `to` counted back from here. */
  stop(from: number, to: number): void {
    this.stops.push({ from: this.put(from), to: this.put(to) });
  }
  faster(bpm: number): void {
    this.turns.push({ beat: this.beat, bpm });
  }

  act(act: Act): void {
    const last = this.parts.at(-1);
    if (last?.act === act) return;
    if (last) last.to = this.beat;
    this.parts.push({ act, from: this.beat, to: Infinity });
  }
  private get on(): Act {
    return this.parts.at(-1)!.act;
  }
  /** Hits from here on belong to a new turn. */
  turn(): void {
    this.go++;
  }
  hit(beat: number, cue = beat): void {
    const at = this.put(beat);
    // The ding at the end of a silence can fall on the first step of whatever is next. One press will do.
    if (this.hits.some((one) => !one.up && Math.abs(one.at - at) < 0.01)) return;
    this.hits.push({ at, act: this.on, up: false, cue: this.put(cue), pitch: 0, go: this.go });
  }
  hold(beat: number, to: number, cue = beat): void {
    this.hit(beat, cue);
    this.hits.push({ at: this.put(to), act: this.on, up: true, cue: this.put(cue), pitch: 0, go: this.go });
  }
  sign(beat: number, what: Sign['what'], long = 0.5, which = 0): void {
    this.signs.push({ at: this.put(beat), act: this.on, what, long: this.put(beat + long) - this.put(beat), which, pitch: 0 });
  }
  shout(beat: number, text: string, long = 2): void {
    this.shouts.push({ at: this.put(beat), long, text });
  }
  crash(beat = 0): void {
    this.notes.push({ at: this.put(beat), long: 3, voice: 'crash', pitch: 0, loud: 0.6 });
  }
  /** One last chord to go out on. */
  last(tune: Tune, key = 0): void {
    const { root, tones } = tune.bars.at(-1)!.chords.at(-1)!.chord;
    this.chords.push({ at: this.beat, chord: { root, tones }, key });
    for (const tone of tones) this.notes.push({ at: this.beat, long: 3, voice: 'saxes', pitch: root + tone + key + 24, loud: 0.7 });
    this.notes.push({ at: this.beat, long: 3, voice: 'trumpet', pitch: root + key + 36, loud: 0.8 }, { at: this.beat, long: 3, voice: 'bass', pitch: root + key, loud: 1 });
    this.crash();
  }

  finish(lead = this.meter): Score {
    const pitchAt = (beat: number, step: number): number => {
      const found = this.chords.filter((one) => one.at <= beat + 1e-6).at(-1) ?? this.chords[0];
      if (!found) return 65;
      let pitch = found.chord.root + found.chord.tones[step % 3]! + found.key;
      while (pitch < 60) pitch += 12;
      while (pitch > 72) pitch -= 12;
      return pitch;
    };
    const steps = new Map<number, number>();
    for (const hit of this.hits) {
      const step = steps.get(hit.go) ?? 0;
      steps.set(hit.go, step + 1);
      hit.pitch = pitchAt(hit.at, hit.act === 'kings' ? 2 : step);
    }
    let seen = 0;
    let before = -Infinity;
    for (const sign of this.signs) {
      if (sign.at - before > 1.6) seen = 0;
      before = sign.at;
      sign.pitch = pitchAt(sign.at, sign.what === 'note' ? sign.which : seen++);
    }
    const silent = (at: number) => this.stops.some(({ from, to }) => at > from - 0.01 && at < to - 0.01);
    const end = this.beat + this.meter;
    const last = this.parts.at(-1);
    if (last) last.to = end;
    return {
      meter: this.meter,
      tempo: new Tempo(this.turns),
      lead,
      end,
      notes: this.notes
        .filter(({ at }) => !silent(at))
        // Nothing rings on into a silence.
        .map((note) => ({ ...note, long: Math.min(note.long, ...this.stops.filter(({ from }) => from > note.at).map(({ from }) => from - note.at)) }))
        .sort((a, b) => a.at - b.at),
      hits: [...this.hits].sort((a, b) => a.at - b.at || Number(b.up) - Number(a.up)),
      signs: [...this.signs].sort((a, b) => a.at - b.at),
      shouts: this.shouts,
      parts: this.parts,
      stops: this.stops,
      bars: this.bars,
    };
  }
}
