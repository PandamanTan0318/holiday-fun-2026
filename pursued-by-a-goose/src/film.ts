import { type Id, type Light, type SetName } from './cast';
import type { Line, Reaction } from './plays';
import type { Happening, Stage } from './stage';

/** Pictures a second. What is between them is worked out. */
const RATE = 20;
/** Half an hour, after which it stops filming. */
const LONGEST = 1800 * RATE;

interface Pose {
  readonly id: Id;
  readonly x: number;
  readonly y: number;
  readonly dir: 1 | -1;
  readonly poorly: boolean;
}
export type Event = { readonly show: 'happening'; readonly what: Happening } | { readonly show: 'line'; readonly line: Line; readonly number: number } | { readonly show: 'react'; readonly react: Reaction } | { readonly show: 'end'; readonly roses: number };

/** A show, kept so that it can be watched from the audience. */
export class Film {
  private readonly poses: Pose[][] = [];
  /** Whether the goose was after somebody, for the band. */
  private readonly chases: boolean[] = [];
  private readonly events: (readonly [number, Event])[] = [];
  private time = 0;
  private shown = 0;

  constructor(
    readonly set: SetName,
    readonly light: Light,
  ) {}

  get seconds(): number {
    return this.poses.length / RATE;
  }

  record(seconds: number, stage: Stage, events: readonly Event[]): void {
    if (this.poses.length >= LONGEST) return;
    for (const event of events) this.events.push([this.time, event]);
    this.time += seconds;
    while (this.poses.length < Math.min(LONGEST, this.time * RATE)) {
      this.chases.push(stage.hunting);
      this.poses.push([...stage.actors.values()].filter(({ on }) => on).map(({ id, x, y, dir, poorly }) => ({ id, x, y, dir, poorly })));
    }
  }

  chaseAt(time: number): boolean {
    return this.chases[Math.floor(time * RATE)] ?? false;
  }

  /** Put the stage as it was at `time`. */
  pose(time: number, stage: Stage): void {
    const at = Math.max(0, Math.min(this.poses.length - 1, time * RATE));
    const before = this.poses[Math.floor(at)] ?? [];
    const after = this.poses[Math.ceil(at)] ?? [];
    for (const actor of stage.actors.values()) {
      const from = before.find(({ id }) => id === actor.id);
      const to = after.find(({ id }) => id === actor.id) ?? from;
      actor.on = !!from;
      if (!from || !to) continue;
      const part = at % 1;
      Object.assign(actor, { x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part, dir: from.dir, poorly: from.poorly });
    }
  }

  /** Back to the beginning. */
  rewind(): void {
    this.shown = 0;
  }

  /** What has happened by `time` that has not been shown yet. */
  upTo(time: number): Event[] {
    const from = this.shown;
    while (this.shown < this.events.length && this.events[this.shown]![0] <= time) this.shown++;
    return this.events.slice(from, this.shown).map(([, event]) => event);
  }
}
