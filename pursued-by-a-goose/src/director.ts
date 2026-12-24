import { FLOOR, kindOf, WIDE, type Id, type Light, type Noise } from './cast';
import type { Cue, Effect, Line, Play, Reaction } from './plays';
import { EDGE, middle, type Happening, type Stage } from './stage';

/** Long enough to have begun reading a line before it can be over. */
const READ = 0.9;
/** Between a cue and the next line. */
const BEAT = 1.7;
/** After this the page points at what is wanted. */
const PATIENCE = 6;
/** Hung this high, it is over everybody's head. */
export const HIGH = FLOOR - 170;

export type News =
  | { readonly type: 'line'; readonly line: Line; readonly number: number }
  | { readonly type: 'met'; readonly react: Reaction }
  | { readonly type: 'over' };

/** What the puppeteer could reach for next. */
export interface Hint {
  readonly puppet?: Id;
  readonly light?: Light;
  readonly noise?: Noise;
  /** Where to take it. */
  readonly to?: { readonly x: number; readonly y: number };
}

/** Whom a cue is about, in the order that they are needed. */
export function wanted(cue: Cue): readonly Id[] {
  if ('on' in cue) return [cue.on];
  if ('off' in cue) return cue.off;
  if ('near' in cue) return cue.near;
  if ('at' in cue) return [cue.at];
  if ('up' in cue) return [cue.up];
  if ('down' in cue) return [cue.down];
  if ('act' in cue) return [cue.act];
  if ('shake' in cue) return [cue.shake];
  if ('bump' in cue) return cue.bump;
  return [];
}

/** Takes a stage through a play, a line at a time. */
export class Director {
  private index = -1;
  private since = 0;
  private times = 0;
  private met = false;
  private done = false;

  constructor(
    readonly play: Play,
    private readonly stage: Stage,
  ) {}

  get line(): Line | null {
    return this.play.lines[this.index] ?? null;
  }

  /** Whether the line is still to be done. */
  get waiting(): boolean {
    return !!this.line && !this.met;
  }

  /** Whether this is what the line asked for, and not an idea of the puppeteer's own. */
  asked(happening: Happening): boolean {
    const cue = this.line?.cue;
    // Also just after it was met: nobody stops ringing a bell at once.
    if (!cue) return false;
    if (happening.type === 'light') return 'light' in cue && cue.light === happening.light;
    if (happening.type === 'noise') return 'noise' in cue && cue.noise === happening.noise;
    if (happening.type === 'act') return 'act' in cue && cue.act === happening.id && !happening.scripted;
    if (happening.type === 'shake') return 'shake' in cue && cue.shake === happening.id;
    if (happening.type === 'bump') return 'bump' in cue && cue.bump.includes(happening.id) && cue.bump.includes(happening.with);
    return false;
  }

  tick(seconds: number, happenings: readonly Happening[]): News[] {
    if (this.done) return [];
    this.since += seconds;
    if (this.index < 0) return this.next();
    if (this.met) {
      // The goose has to have left as well.
      if (this.since < BEAT || this.stage.hunting || (this.isChase && this.stage.get('goose').on)) return [];
      return this.next();
    }
    const { cue, react, then = [] } = this.line!;
    this.times += happenings.filter((happening) => this.asked(happening)).length;
    if (this.since < READ || !this.isMet(cue)) return [];
    this.met = true;
    this.since = 0;
    if ('off' in cue) for (const id of cue.off) this.stage.usher(id);
    for (const effect of then) this.make(effect);
    return [{ type: 'met', react }];
  }

  private get isChase(): boolean {
    return !!this.line?.first?.some((effect) => effect.do === 'loose');
  }

  private next(): News[] {
    this.index++;
    this.since = this.times = 0;
    this.met = false;
    const { line } = this;
    if (!line) {
      this.done = true;
      return [{ type: 'over' }];
    }
    // Whoever was put away too soon comes back for their part.
    for (const id of wanted(line.cue)) {
      const actor = this.stage.get(id);
      if (!('on' in line.cue) && actor.came && !actor.on && !actor.shy) this.stage.enter(id, this.play.cast[id] ?? WIDE / 2, 190);
    }
    for (const effect of line.first ?? []) this.make(effect);
    return [{ type: 'line', line, number: this.index + 1 }];
  }

  private isMet(cue: Cue): boolean {
    const { stage } = this;
    if ('light' in cue) return stage.light === cue.light;
    if ('noise' in cue || 'shake' in cue) return this.times > 0;
    if ('act' in cue || 'bump' in cue) return this.times >= (cue.times ?? 1);
    if ('off' in cue) {
      return cue.off.every((id) => {
        const { on, x } = stage.get(id);
        return !on || x < EDGE || x > WIDE - EDGE;
      });
    }
    const present = wanted(cue).map((id) => stage.get(id));
    if (!present.every(({ on, x }) => on && x > 40 && x < WIDE - 40)) return false;
    const [one, other] = present;
    if (!one) return false;
    if ('up' in cue) return one.y < HIGH;
    if ('down' in cue) return one.y > FLOOR - 14;
    if ('at' in cue) return Math.hypot(one.x - cue.x, one.y - cue.y) < cue.within;
    if ('near' in cue && other) {
      const [a, b] = [middle(one), middle(other)];
      return Math.abs(a.x - b.x) < 100 && Math.abs(a.y - b.y) < (kindOf(one.id).tall + kindOf(other.id).tall) / 2;
    }
    return true;
  }

  private make(effect: Effect): void {
    const { stage } = this;
    switch (effect.do) {
      case 'grow': return stage.grow();
      case 'pin': return stage.pin(effect.id, effect);
      case 'enter':
        stage.get(effect.id).shy = !!effect.shy;
        return stage.enter(effect.id, effect.shy ? this.clear(effect.x) : effect.x);
      case 'poorly':
        stage.get(effect.id).poorly = true;
        return;
      case 'better':
        stage.get(effect.id).poorly = false;
        return;
      case 'brave':
        stage.get(effect.id).shy = false;
        return;
      case 'act': return stage.act(effect.id, true);
      default: stage[effect.do](effect.id);
    }
  }

  /** Somewhere to stand that is not beside the goose. */
  private clear(x: number): number {
    const goose = this.stage.get('goose');
    if (!goose.on) return x;
    // They walk on from the nearer side, and the goose may be there already.
    const room = (to: number): number => Math.min(Math.abs(goose.x - to), Math.abs(goose.x - (to < WIDE / 2 ? 0 : WIDE)));
    return room(x) < 230 && room(WIDE - x) > room(x) ? WIDE - x : x;
  }

  /** What to point at, for someone who has not found it. */
  hint(): Hint | null {
    const cue = this.line?.cue;
    if (!cue || this.met || this.since < PATIENCE) return null;
    if ('light' in cue) return { light: cue.light };
    if ('noise' in cue) return { noise: cue.noise };
    const { stage } = this;
    const mine = (id: Id): boolean => id in this.play.cast;
    const missing = wanted(cue).find((id) => mine(id) && !stage.get(id).on);
    if (missing && !('off' in cue)) return { puppet: missing };
    if ('off' in cue) {
      const id = cue.off.find((each) => stage.get(each).on);
      if (!id) return null;
      const { x } = stage.get(id);
      return mine(id) ? { puppet: id, to: { x: x < WIDE / 2 ? 14 : WIDE - 14, y: FLOOR - 90 } } : { puppet: 'goose', to: { x, y: FLOOR - 90 } };
    }
    const [puppet, other] = wanted(cue) as [Id, Id?];
    if ('near' in cue && other) return { puppet, to: middle(stage.get(other)) };
    if ('at' in cue) return { puppet, to: { x: cue.x, y: cue.y - 50 } };
    if ('up' in cue) return { puppet, to: { x: this.play.cast[puppet] ?? WIDE / 2, y: 130 } };
    if ('down' in cue) return { puppet, to: { x: stage.get(puppet).x, y: FLOOR } };
    return { puppet };
  }
}
