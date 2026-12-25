import type { Who } from './family';

interface Blink {
  readonly from: number;
  readonly long: number;
}

/** How long there is between the blinking and more blinking. */
export const CALM = 1;
export const GENTLE = 1.9;
const FUSS = 1.7;

/**
 * When everybody blinks. They all go off within a second or two of each other, then there’s a
 * moment with every eye open, and that’s the moment to press.
 */
export class Eyes {
  private readonly blinks = new Map<Who, Blink[]>();
  /** The moments with nobody blinking. */
  readonly calm: { readonly from: number; readonly to: number }[] = [];
  private until = 0.3;

  constructor(
    private readonly people: readonly Who[],
    private readonly chance: () => number,
    private readonly rest: number = CALM,
  ) {
    for (const who of people) this.blinks.set(who, []);
  }

  private more(to: number): void {
    while (this.until < to) {
      const [from, fuss] = [this.until, FUSS * (0.8 + this.chance() * 0.5)];
      this.people.forEach((who, i) => {
        const long = 0.24 + this.chance() * 0.2;
        // Somebody’s always first and somebody’s always last.
        const at = i === 0 ? 0 : i === 1 ? 1 : this.chance();
        this.blinks.get(who)!.push({ from: from + at * (fuss - long), long });
        if (this.chance() < 0.35) this.blinks.get(who)!.push({ from: from + this.chance() * (fuss - 0.2), long: 0.2 });
      });
      const rest = this.rest * (0.9 + this.chance() * 0.4);
      this.calm.push({ from: from + fuss, to: from + fuss + rest });
      this.until = from + fuss + rest;
    }
  }

  /** 1 is wide open and 0 is shut. */
  open(who: Who, at: number): number {
    this.more(at + 1);
    let open = 1;
    for (const { from, long } of this.blinks.get(who) ?? []) {
      if (at <= from || at >= from + long) continue;
      const through = (at - from) / long;
      open = Math.min(open, through < 0.25 ? 1 - through * 4 : through > 0.75 ? through * 4 - 3 : 0);
    }
    return open;
  }

  shut(at: number): readonly Who[] {
    return this.people.filter((who) => this.open(who, at) < 0.6);
  }
}

/** One came back from the chemist’s late, and digital ones think about it first. */
export const lagIn = (year: number): number => (year === 2006 ? 0.45 : 0);
