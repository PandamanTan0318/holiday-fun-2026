import { answerTo, FISH, lineFor, RELICS, type Fish, type FishId, type Note } from './fish';

/** How far off somebody can be and still hear you, or be heard. In metres. */
export const EARSHOT = 4.6;
const LOWER = 7.5;
/** How long a tune's remembered for. */
const MEMORY = 5;
/** A gap this long and it's a new tune, or somebody who hums slowly. */
const BREATH = 1.1;

export interface Swimmer {
  readonly fish: Fish;
  x: number;
  y: number;
  way: 1 | -1;
  mood: 'about' | 'coming' | 'hooked' | 'sulking';
  /** Seconds until they next do something: sing, or stop sulking. */
  wait: number;
  /** Which note of their call they're on, or -1. */
  singing: number;
  /** Seconds since they last opened their mouth. */
  mouth: number;
}
export type Event =
  | { readonly kind: 'note'; readonly from: FishId | null; readonly note: Note }
  | { readonly kind: 'call'; readonly from: FishId }
  | { readonly kind: 'huff' | 'coming' | 'hooked' | 'tug' | 'ease' | 'snap' | 'landed'; readonly from: FishId }
  | { readonly kind: 'relic'; readonly relic: string }
  | { readonly kind: 'end' };
export interface Fight {
  readonly who: Swimmer;
  /** From 0 to 1, when the line goes. */
  strain: number;
  /** Where in their pattern they are, and for how much longer. Odd ones are pulls. */
  turn: number;
  left: number;
}

/** Sings slower the deeper it is. */
export const pace = ({ part }: Fish): number => ({ soprano: 0.4, alto: 0.46, tenor: 0.5, bass: 0.66 })[part];
/** The last moment of a rest, when they're about to pull. */
export const WARNING = 0.4;

export class Lake {
  hook = 1.5;
  /** How far they swim before they turn round. The line's in the middle, at 0. */
  wide = 7.5;
  /** Which way the line's being let out. */
  going: -1 | 0 | 1 = 0;
  reeling = false;
  /** Seconds it's been going the same way. It picks up speed. */
  private spin = 0;
  /** Line still to be let out by hand, in metres. */
  private slack = 0;
  fight: Fight | null = null;
  readonly swimmers: Swimmer[];
  readonly relics: { readonly id: string; readonly depth: number }[];
  said: Event[] = [];
  private heard: { note: Note; at: number; fresh: boolean }[] = [];
  private time = 0;
  private atEnd = false;
  /** Whether they've made up their minds about what you've sung so far. */
  private judged = false;

  constructor(
    private found: number,
    choir: readonly FishId[],
    relics: readonly string[],
    private readonly random: () => number = Math.random,
  ) {
    this.swimmers = FISH.filter(({ id }) => !choir.includes(id)).map((fish) => ({ fish, x: (random() * 2 - 1) * 6, y: fish.depth, way: random() < 0.5 ? 1 : -1, mood: 'about', wait: 0.6 + random() * 3, singing: -1, mouth: 9 }));
    this.relics = RELICS.filter(({ id }) => !relics.includes(id));
  }
  get line(): number {
    return lineFor(this.found);
  }
  /** Whoever's on the hook is pulling, or just about to. */
  get warned(): boolean {
    return !!this.fight && (this.fight.turn % 2 === 1 || this.fight.left <= WARNING);
  }
  hears({ fish, y }: Swimmer): boolean {
    return fish.depth < this.line && Math.abs(y - this.hook) < EARSHOT;
  }

  /** Lets out some line by hand, or takes it in if it's less than nothing. */
  pay(metres: number): void {
    this.slack = Math.max(-12, Math.min(12, this.slack + metres));
  }
  get coming(): boolean {
    return this.swimmers.some(({ mood }) => mood === 'coming');
  }
  /** What you've sung lately, that they haven't forgotten. */
  get humming(): Note[] {
    return this.heard.filter(({ at }) => this.time - at < MEMORY).map(({ note }) => note);
  }
  hum(note: Note): void {
    this.said.push({ kind: 'note', from: null, note });
    this.judged = false;
    if (this.fight || this.coming) return;
    const last = this.heard.at(-1);
    const fresh = !last || this.time - last.at > BREATH;
    this.heard = [...this.heard.filter(({ at }) => this.time - at < MEMORY), { note, at: this.time, fresh }].map((each) => ({ ...each, at: this.time })).slice(-8);
    const near = this.swimmers.filter((each) => each.mood === 'about' && this.hears(each)).sort((a, b) => Math.abs(a.y - this.hook) - Math.abs(b.y - this.hook));
    // Whoever likes the end left off waits to see whether you do. See `left`.
    const keen = near.find(({ fish }) => fish.fuss !== 'unfinished' && this.ends(answerTo(fish)));
    if (keen) return this.call(keen);
    const cross = near.find(({ fish }) => fish.fuss !== 'same' && fish.fuss !== 'twice' && this.ends(fish.call));
    if (cross) this.said.push({ kind: 'huff', from: cross.fish.id });
  }
  /** Whether that's what you've just sung. The end of one tune and the start of the next don't count as one. */
  private ends(want: readonly Note[]): boolean {
    const sung = this.heard.slice(-want.length);
    if (sung.length < want.length || !want.every((note, i) => note === sung[i]!.note)) return false;
    return sung[0]!.fresh || !sung.some(({ fresh }) => fresh);
  }
  private call(keen: Swimmer): void {
    keen.mood = 'coming';
    keen.singing = -1;
    this.going = 0;
    this.heard = [];
    this.said.push({ kind: 'coming', from: keen.fish.id });
  }
  /** You've stopped. That's what some of them were waiting for, and others weren't expecting it. */
  private left(): void {
    const last = this.heard.at(-1);
    if (!last || this.judged || this.time - last.at < BREATH) return;
    // It isn't forgotten yet, so there's time to go on: some people hum slowly, and some fish want it twice.
    this.judged = true;
    const near = this.swimmers.filter((each) => each.mood === 'about' && this.hears(each));
    const pleased = near.find(({ fish }) => fish.fuss === 'unfinished' && this.ends(answerTo(fish)));
    if (pleased) return this.call(pleased);
    const half = near.find(({ fish }) => fish.fuss === 'twice' && this.ends(fish.call));
    if (half) this.said.push({ kind: 'huff', from: half.fish.id });
  }

  tick(seconds: number): void {
    this.time += seconds;
    if (this.fight || this.coming) this.slack = this.spin = 0;
    if (this.fight) this.pull(this.fight, seconds);
    // It stays put while somebody's on their way to it.
    else if (!this.coming) {
      const before = this.hook;
      this.spin = this.going ? this.spin + seconds : 0;
      const byHand = Math.max(-30 * seconds, Math.min(30 * seconds, this.slack));
      this.slack -= byHand;
      this.hook = Math.max(0.6, Math.min(this.line, this.hook + this.going * LOWER * Math.min(2, Math.max(1, this.spin + 0.2)) * seconds + byHand));
      const end = this.hook === this.line && this.hook + this.going + byHand > this.line;
      if (end && !this.atEnd) this.said.push({ kind: 'end' });
      this.atEnd = end;
      const [low, high] = [Math.min(before, this.hook) - 0.25, Math.max(before, this.hook) + 0.25];
      const relic = this.relics.findIndex(({ depth }) => depth > low && depth < high);
      if (relic >= 0) {
        this.said.push({ kind: 'relic', relic: this.relics[relic]!.id });
        this.relics.splice(relic, 1);
        this.going = 0;
        this.slack = 0;
      }
    }
    this.left();
    const talking = this.swimmers.some(({ singing }) => singing >= 0);
    for (const each of this.swimmers) this.swim(each, seconds, talking);
  }

  private swim(each: Swimmer, seconds: number, talking: boolean): void {
    const { fish } = each;
    each.mouth += seconds;
    if (each.mood === 'hooked') return;
    if (each.mood === 'coming') {
      const [dx, dy] = [-each.x, this.hook - each.y];
      const far = Math.hypot(dx, dy);
      if (Math.abs(dx) > 0.2) each.way = dx > 0 ? 1 : -1;
      if (far < 0.35) {
        each.mood = 'hooked';
        [each.x, each.y] = [0, this.hook];
        this.fight = { who: each, strain: 0, turn: 0, left: fish.fight[0]! };
        this.said.push({ kind: 'hooked', from: fish.id });
        return;
      }
      const step = Math.min(far, 5.5 * seconds);
      each.x += (dx / far) * step;
      each.y += (dy / far) * step;
      return;
    }
    each.wait -= seconds;
    each.x += each.way * (each.mood === 'sulking' ? 3.4 : 0.9) * seconds;
    if (Math.abs(each.x) > this.wide && each.x * each.way > 0) each.way = each.way === 1 ? -1 : 1;
    each.y += (fish.depth + Math.sin(this.time * 0.4 + fish.depth) * 0.5 - each.y) * Math.min(1, seconds * 0.8);
    if (each.mood === 'sulking') {
      if (each.wait <= 0) [each.mood, each.wait] = ['about', 1];
      return;
    }
    if (each.wait > 0) return;
    if (each.singing < 0) {
      // One at a time, and only when there's somebody to hear it. They wait for you to finish, too.
      const last = this.heard.at(-1);
      if (talking || this.fight || this.coming || !this.hears(each) || (last && this.time - last.at < 1.4)) {
        each.wait = 0.3 + this.random() * 0.8;
        return;
      }
      this.said.push({ kind: 'call', from: fish.id });
    }
    each.singing++;
    if (each.singing >= fish.call.length) {
      each.singing = -1;
      each.wait = 3.2 + this.random() * 2;
      return;
    }
    each.mouth = 0;
    this.said.push({ kind: 'note', from: fish.id, note: fish.call[each.singing]! });
    each.wait = pace(fish);
  }

  private pull(fight: Fight, seconds: number): void {
    const { who } = fight;
    const pattern = who.fish.fight;
    const before = fight.left;
    fight.left -= seconds;
    const pulling = fight.turn % 2 === 1;
    if (!pulling && before > WARNING && fight.left <= WARNING) this.said.push({ kind: 'tug', from: who.fish.id });
    if (fight.left <= 0) {
      fight.turn = (fight.turn + 1) % pattern.length;
      fight.left = pattern[fight.turn]!;
      if (fight.turn % 2 === 0) this.said.push({ kind: 'ease', from: who.fish.id });
    }
    // Deep ones are wound in faster, or it'd take all night.
    const up = 2.6 + who.fish.depth / 11;
    if (this.reeling) {
      this.hook -= up * (pulling ? 0.25 : 1) * seconds;
      fight.strain += (pulling ? 1.15 : 0.1) * seconds;
    } else {
      this.hook = Math.min(this.line, this.hook + (pulling ? 1.6 : 0.35) * seconds);
      fight.strain -= 0.75 * seconds;
    }
    fight.strain = Math.max(0, fight.strain);
    [who.x, who.y] = [Math.sin(this.time * (pulling ? 9 : 2)) * (pulling ? 0.35 : 0.12), this.hook];
    if (fight.strain >= 1) {
      this.fight = null;
      this.reeling = false;
      [who.mood, who.wait, who.way] = ['sulking', 5, this.random() < 0.5 ? 1 : -1];
      this.said.push({ kind: 'snap', from: who.fish.id });
    } else if (this.hook <= 0.6) {
      this.hook = 0.6;
      this.fight = null;
      this.reeling = false;
      this.found++;
      this.swimmers.splice(this.swimmers.indexOf(who), 1);
      this.said.push({ kind: 'landed', from: who.fish.id });
    }
  }
}
