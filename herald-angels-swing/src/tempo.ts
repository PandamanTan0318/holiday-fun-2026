/** Beats and seconds. A beat number is always "as played": swing has already been put in. */
export interface Turn {
  readonly beat: number;
  readonly bpm: number;
}

export class Tempo {
  /** Where each stretch at one speed begins, in beats and in seconds from beat 0. */
  private readonly runs: readonly { beat: number; at: number; each: number }[];
  constructor(turns: readonly Turn[]) {
    let at = turns[0] ? (turns[0].beat * 60) / turns[0].bpm : 0;
    this.runs = turns.map(({ beat, bpm }, i) => {
      const before = turns[i - 1];
      if (before) at += ((beat - before.beat) * 60) / before.bpm;
      return { beat, at, each: 60 / bpm };
    });
  }
  private run(found: (run: { beat: number; at: number }) => boolean): { beat: number; at: number; each: number } {
    let run = this.runs[0]!;
    for (const one of this.runs) if (found(one)) run = one;
    return run;
  }
  seconds(beat: number): number {
    const run = this.run((one) => one.beat <= beat);
    return run.at + (beat - run.beat) * run.each;
  }
  beat(seconds: number): number {
    const run = this.run((one) => one.at <= seconds);
    return run.beat + (seconds - run.at) / run.each;
  }
  /** How long a beat lasts around here, in seconds. */
  each(beat: number): number {
    return this.run((one) => one.beat <= beat).each;
  }
}

/** Straight is 0.5, and swinging is about two thirds: where the "and" of a beat falls. */
export function swung(beat: number, and: number): number {
  const whole = Math.floor(beat + 1e-6);
  const part = beat - whole;
  if (Math.abs(part - 0.5) < 1e-3) return whole + and;
  if (Math.abs(part - 0.25) < 1e-3) return whole + and / 2;
  if (Math.abs(part - 0.75) < 1e-3) return whole + (1 + and) / 2;
  return beat;
}
