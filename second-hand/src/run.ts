import type { Glove, Hand } from './hand';
import { IDLE } from './hand';
import { LATE, type Party } from './parties';
import { shuffle, type Cue, type Play, type Task } from './task';
import { LEAP, MIDNIGHT, TASKS } from './tasks';

export const SECONDS = 10;
export const SLIPS = 3;
const COUNT = 1.15;
const ORDER = 0.85;
const AFTER = 0.95;
/** Longer seconds, for anybody who would like them. */
const SLOW = 1.7;
const TOP_PACE = 2.5;

export type Phase = 'count' | 'order' | 'play' | 'after' | 'over';
export type Mode = 'party' | 'late' | 'practice';

export interface Mark {
  readonly task: Task;
  readonly done: boolean;
}

export interface Setup {
  readonly mode: Mode;
  readonly party: Party;
  readonly chance: () => number;
  readonly slow?: boolean;
  /** For practice: the one thing to try. */
  readonly only?: Task;
  /** What this player has not met, which comes up first. */
  readonly unmet?: readonly string[];
  /** There's a second after the last one, if the last one is reached with enough done. */
  readonly leap?: boolean;
}

/** A hand that follows the guide at a person's speed, in units a second. */
export function follow(run: Run, glove: Glove, seconds: number, speed = 300): void {
  if (run.phase !== 'play') {
    glove.letGo();
    return;
  }
  const to = run.play.guide(run.hand, run.time);
  const [dx, dy] = [to.x - run.hand.x, to.y - run.hand.y];
  const far = Math.hypot(dx, dy);
  const step = Math.min(1, (speed * seconds) / (far || 1));
  glove.move(run.hand.x + dx * step, run.hand.y + dy * step);
  if (to.down) glove.press();
  else glove.letGo();
}

/** One countdown: a clock, a task for every second, and what became of each. */
export class Run {
  readonly marks: Mark[] = [];
  phase: Phase = 'count';
  /** Seconds into this phase. */
  since = 0;
  task: Task;
  play: Play;
  verdict: boolean | null = null;
  hand: Hand = IDLE;
  /** How long the picture has been up, and how long since it was settled. */
  time = 0;
  ago = 0;
  /** Whether it was the time that settled it, and how much had gone. */
  late = false;
  private spent = 0;
  private readonly queue: Task[] = [];
  private lastDealt: Task | null = null;

  constructor(
    readonly setup: Setup,
    private readonly glove: Glove,
    private readonly cue: (cue: Cue) => void = () => undefined,
  ) {
    const { mode, only, chance, unmet = [] } = setup;
    if (mode === 'party') {
      const mixed = shuffle(chance, TASKS);
      const fresh = mixed.filter(({ id }) => unmet.includes(id));
      const first = [...fresh, ...mixed.filter((task) => !fresh.includes(task))].slice(0, SECONDS - 1);
      this.queue.push(...shuffle(chance, first), MIDNIGHT);
    } else if (only) this.queue.push(only);
    this.task = this.deal();
    this.play = this.open();
  }

  get party(): Party {
    return this.setup.mode === 'late' ? LATE : this.setup.party;
  }
  /** How many are settled. The next is this many along. */
  get at(): number {
    return this.marks.length;
  }
  get done(): number {
    return this.marks.filter(({ done }) => done).length;
  }
  get slips(): number {
    return this.marks.length - this.done;
  }
  get passed(): boolean {
    return this.done >= this.party.need;
  }
  get pace(): number {
    const { mode, slow } = this.setup;
    const pace = this.party.pace * (mode === 'late' ? Math.min(TOP_PACE, 1.03 ** this.at) : mode === 'party' ? 1 + this.at * 0.012 : 1);
    return slow ? pace / SLOW : pace;
  }
  /** How long there is for the task in hand. */
  get limit(): number {
    return this.task.seconds / this.pace;
  }
  /** What's left of it, from 1 to 0. */
  get left(): number {
    if (this.phase === 'count' || this.phase === 'order' || this.limit === Infinity) return 1;
    return Math.max(0, 1 - (this.verdict === null ? this.time : this.spent) / this.limit);
  }
  get leaping(): boolean {
    return this.task === LEAP;
  }

  private deal(): Task {
    if (!this.queue.length && this.setup.mode === 'late') {
      // Never the same one twice running, even across two deals.
      const mixed = shuffle(this.setup.chance, TASKS);
      if (mixed[0] === this.lastDealt) mixed.push(mixed.shift()!);
      for (let i = 9; i < mixed.length; i += 10) mixed.splice(i, 0, MIDNIGHT);
      this.queue.push(...mixed);
    }
    this.lastDealt = this.queue.shift()!;
    return this.lastDealt;
  }

  private open(): Play {
    this.verdict = null;
    this.time = this.ago = 0;
    return this.task.start({ chance: this.setup.chance, party: this.party, pace: this.pace });
  }

  private enter(phase: Phase): void {
    this.phase = phase;
    this.since = 0;
  }

  step(seconds: number): void {
    this.since += seconds;
    switch (this.phase) {
      case 'count':
        this.hand = this.glove.step(seconds);
        // It hurries as well, after hours.
        if (this.since >= COUNT / Math.max(1, Math.min(1.8, this.pace))) this.enter('order');
        break;
      case 'order': {
        this.hand = this.glove.step(seconds);
        const eager = this.hand.pressed && this.since > 0.3 && !this.task.careful;
        if (!eager && this.since < ORDER) break;
        if (!eager) {
          this.glove.forget();
          // A finger that's already down has already taken hold.
          if (!this.task.careful) this.glove.renew();
        }
        this.enter('play');
        // Nobody should have to press again because they were quick.
        if (eager) this.settle(this.play.step(seconds, this.hand, this.cue));
        break;
      }
      case 'play':
        this.time += seconds;
        this.hand = this.glove.step(seconds);
        this.settle(this.play.step(seconds, this.hand, this.cue));
        if (this.verdict === null && this.time >= this.limit) this.settle(this.task.patience ?? false);
        break;
      case 'after':
        this.time += seconds;
        this.ago += seconds;
        this.hand = this.glove.step(seconds);
        if (this.since >= (this.leaping ? 4.5 : AFTER)) this.next();
        break;
      case 'over':
        break;
    }
  }

  private settle(verdict: boolean | undefined): void {
    if (verdict === undefined || this.verdict !== null) return;
    this.verdict = verdict;
    this.spent = this.time;
    this.late = this.time >= this.limit;
    if (!this.leaping) this.marks.push({ task: this.task, done: verdict });
    this.enter('after');
  }

  private next(): void {
    const { mode, leap } = this.setup;
    const ended = this.leaping || (mode === 'late' ? this.slips >= SLIPS : !this.queue.length);
    if (ended && !(leap && mode === 'party' && this.passed && !this.leaping)) {
      this.enter('over');
      return;
    }
    this.task = ended ? LEAP : this.deal();
    this.play = this.open();
    this.enter('count');
  }
}
