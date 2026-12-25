import { Bowl, PUDDING, type Said } from './bowl';
import { NIGHTS, SINGERS, singerOf, VERSES, type Singer } from './singers';

export interface Guest {
  readonly key: number;
  /** Where on the step they're standing. They don't shuffle up. */
  readonly spot: number;
  readonly singer: Singer;
  want: number;
}
export type Happened =
  | Said
  | { readonly kind: 'arrive' | 'changed'; readonly guest: Guest }
  | { readonly kind: 'served'; readonly guest: Guest; readonly x: number; readonly y: number }
  | { readonly kind: 'bar'; readonly verse: number; readonly bar: number }
  | { readonly kind: 'slide'; readonly lean: number }
  | { readonly kind: 'shake'; readonly hard: number }
  | { readonly kind: 'won' | 'lost' };

/** What the dog can manage before somebody comes to see what’s going on. */
export const SPILLS = 3;
/** Room on the step. */
export const STEP = 6;
/** Three at the back and three at the front. The front fills up first. */
const SPOTS = [4, 3, 5, 1, 0, 2];
/** Seconds between letting one thing go and having the next in your hand. */
export const AGAIN = 0.42;
const BARS = 8;
/** How hard a verse ends, with nobody there and for each of them. */
export const SHAKE = { least: 1.4, each: 0.65, most: 7 };
/** How likely each of the small things is to come out of the cupboard. */
const CUPBOARD = [32, 30, 24, 14];
/** On Christmas Eve it’s better stocked. */
const STOCKED = [22, 28, 28, 22];
/** And by Twelfth Night it’s all got to go. */
const HEAVING = [12, 22, 32, 34];
/** Nights after Christmas Eve go on for as long as you can stand it. */
export const EVERY = NIGHTS.length;

export class Night {
  readonly bowl: Bowl;
  readonly guests: Guest[] = [];
  next: number;
  after: number;
  /** Which bar of which verse comes next. */
  bar = 0;
  verse = 0;
  /** Verses begun. */
  verses = 0;
  spilled = 0;
  served = 0;
  stirs = 1;
  over: 'won' | 'lost' | null = null;
  said: Happened[] = [];
  private coming: { singer: Singer; want: number }[];
  private keys = 0;
  private wait = 0;
  /** Seconds until the end of the verse is felt, and what else is on its way. */
  private due: { left: number; act: () => void }[] = [];

  constructor(
    readonly which: number,
    private readonly random: () => number = Math.random,
  ) {
    this.bowl = new Bowl(random);
    this.next = this.pick();
    this.after = this.pick();
    const night = NIGHTS[which];
    this.coming = (night?.who ?? []).map(([id, want]) => ({ singer: singerOf(id), want }));
    for (const kind of night?.start ?? []) this.bowl.add(kind, -1.2, 5, false);
    for (let i = 0; i < (night?.first ?? 2); i++) this.arrive();
  }
  get endless(): boolean {
    return this.which >= EVERY;
  }
  /** Still on their way, or null if it's everybody there is. */
  get toCome(): number | null {
    return this.endless ? null : this.coming.length;
  }
  private pick(): number {
    const cupboard = this.endless ? (this.served < 8 ? CUPBOARD : this.served < 20 ? STOCKED : HEAVING) : this.which === EVERY - 1 ? STOCKED : CUPBOARD;
    let left = this.random() * cupboard.reduce((a, b) => a + b);
    return Math.max(0, cupboard.findIndex((much) => (left -= much) < 0));
  }
  /** Somebody new, though not on top of whoever's just leaving. */
  private arrive(leaving?: number): void {
    if (this.guests.length >= STEP) return;
    const who = this.endless ? this.stranger() : this.coming.shift();
    if (!who) return;
    const spot = SPOTS.find((each) => each !== leaving && !this.guests.some((guest) => guest.spot === each))!;
    const guest: Guest = { key: this.keys++, spot, ...who };
    this.guests.push(guest);
    this.said.push({ kind: 'arrive', guest });
  }
  private stranger(): { singer: Singer; want: number } {
    const free = SINGERS.filter((singer) => !this.guests.some((each) => each.singer === singer));
    const singer = free[Math.floor(this.random() * free.length)]!;
    // They've heard about you by now. One in twelve has heard about the pudding.
    const most = Math.min(6, 4 + Math.floor(this.served / 6));
    const want = this.served > 5 && this.random() < 1 / 12 ? PUDDING : 2 + Math.floor(this.random() * (most - 1));
    return { singer, want: singer.does === 'fickle' ? Math.min(4, want) : want };
  }
  get loud(): number {
    return this.guests.reduce((sum, { singer }) => sum + singer.loud, 0);
  }
  get ready(): boolean {
    return !this.over && this.wait <= 0;
  }
  drop(x: number): boolean {
    if (!this.ready) return false;
    this.bowl.drop(this.next, x);
    [this.next, this.after] = [this.after, this.pick()];
    this.wait = AGAIN;
    if (!this.bar) this.verses++;
    this.said.push({ kind: 'bar', verse: this.verse, bar: this.bar });
    if (this.bar === 3 && this.guests.some(({ singer }) => singer.does === 'slides')) this.due.push({ left: 0.7, act: () => this.slide() });
    if (++this.bar === BARS) {
      this.bar = 0;
      this.verse = (this.verse + 1) % VERSES.length;
      this.due.push({ left: 0.75, act: () => this.finish() });
    }
    return true;
  }
  private slide(): void {
    const lean = this.random() < 0.5 ? -1 : 1;
    this.bowl.shake(2.6, lean);
    this.said.push({ kind: 'slide', lean });
  }
  /** Everybody holds the last note. */
  private finish(): void {
    const hard = Math.min(SHAKE.most, SHAKE.least + this.loud * SHAKE.each);
    this.bowl.shake(hard);
    this.said.push({ kind: 'shake', hard });
    // First, so that they get to say hello before anybody who was already here changes their mind.
    const here = [...this.guests];
    this.arrive();
    for (const guest of here) {
      if (guest.singer.does !== 'fickle') continue;
      const others = [2, 3, 4].filter((want) => want !== guest.want);
      guest.want = others[Math.floor(this.random() * others.length)]!;
      this.said.push({ kind: 'changed', guest });
    }
  }
  canServe(guest: Guest): boolean {
    return !this.over && !!this.bowl.top(guest.want);
  }
  serve(guest: Guest): boolean {
    if (this.over || !this.guests.includes(guest)) return false;
    const lump = this.bowl.take(guest.want);
    if (!lump) return false;
    this.guests.splice(this.guests.indexOf(guest), 1);
    this.served++;
    if (guest.singer.does === 'stir') this.stirs++;
    this.said.push({ kind: 'served', guest, x: lump.x, y: lump.y });
    if (!this.guests.length) this.arrive(guest.spot);
    if (!this.guests.length) this.end('won');
    return true;
  }
  stir(): boolean {
    if (this.over || !this.stirs) return false;
    this.stirs--;
    this.bowl.shake(5.5);
    return true;
  }
  private end(how: 'won' | 'lost'): void {
    this.over = how;
    this.due = [];
    this.said.push({ kind: how });
  }
  tick(seconds: number): void {
    this.wait = Math.max(0, this.wait - seconds);
    for (const each of this.due) each.left -= seconds;
    const now = this.due.filter(({ left }) => left <= 0);
    this.due = this.due.filter(({ left }) => left > 0);
    if (!this.over) now.forEach(({ act }) => act());
    this.bowl.tick(seconds);
    for (const said of this.bowl.said.splice(0)) {
      this.said.push(said);
      if (said.kind !== 'spill' || this.over) continue;
      this.spilled++;
      if (this.spilled >= SPILLS) this.end('lost');
    }
  }
}
/** What can be said for an evening: they’ve gone, nothing went on the floor, and it didn’t take all night. */
export const GONE = 1;
export const TIDY = 2;
export const QUICK = 4;
export function marksFor({ over, spilled, verses, which }: Pick<Night, 'over' | 'spilled' | 'verses' | 'which'>): number {
  if (over !== 'won') return 0;
  return GONE | (spilled ? 0 : TIDY) | (verses <= (NIGHTS[which]?.verses ?? 0) ? QUICK : 0);
}
export const starsIn = (marks: number): number => [GONE, TIDY, QUICK].filter((each) => marks & each).length;
