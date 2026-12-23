/** What a pet is up to. It only knows about time, and the drawing reads it. */

/** Things a pet does once and then stops doing, with how long they take. */
const ACTS = {
  twitch: 0.6,
  yawn: 2.6,
  wag: 2.2,
  sigh: 2.4,
  dream: 3.4,
  chew: 2.4,
  bat: 0.7,
  roll: 4.2,
} as const;
export type Act = keyof typeof ACTS;

export interface Habits {
  readonly asleep: readonly Act[];
  readonly awake: readonly Act[];
}

export class Pet {
  /** From 0, fast asleep, to 1, wide awake. */
  wake = 0;
  /** From 0 to 1, just after being petted or fed. */
  joy = 0;
  act: Act | null = null;
  private spent = 0;
  private awakeFor = 0;
  private next: number;

  constructor(
    private readonly habits: Habits,
    private readonly random: () => number = Math.random,
  ) {
    this.next = 1 + random() * 6;
  }

  get sleeping(): boolean {
    return this.awakeFor <= 0;
  }

  /** How far through `act` the pet is, from 0 to 1. 0 when doing something else. */
  through(act: Act): number {
    return this.act === act ? Math.min(1, this.spent / ACTS[act]) : 0;
  }

  /** Rises from 0 to 1 and falls back while the pet does `act`. */
  swell(act: Act): number {
    return Math.sin(Math.PI * this.through(act));
  }

  do(act: Act): void {
    this.act = act;
    this.spent = 0;
    this.next = 3 + this.random() * 8;
  }

  /** Stay awake for at least this many seconds more. */
  rouse(seconds: number): void {
    this.awakeFor = Math.max(this.awakeFor, seconds);
  }

  pat(act: Act): void {
    this.joy = 1;
    this.rouse(7);
    this.do(act);
  }

  eat(): void {
    this.joy = 1;
    this.rouse(8);
    this.do('chew');
  }

  advance(seconds: number): void {
    this.awakeFor = Math.max(0, this.awakeFor - seconds);
    const awake = this.sleeping ? 0 : 1;
    // Quick to wake, slow to nod off.
    this.wake += (awake - this.wake) * (1 - Math.exp(-seconds * (awake ? 6 : 0.9)));
    this.joy = Math.max(0, this.joy - seconds / 5);
    if (this.act) {
      this.spent += seconds;
      if (this.spent >= ACTS[this.act]) this.act = null;
      return;
    }
    this.next -= seconds;
    if (this.next > 0) return;
    if (this.sleeping && this.random() < 0.22) this.rouse(5 + this.random() * 9);
    const choices = this.sleeping ? this.habits.asleep : this.habits.awake;
    this.do(choices[Math.floor(this.random() * choices.length)] ?? 'twitch');
  }
}
