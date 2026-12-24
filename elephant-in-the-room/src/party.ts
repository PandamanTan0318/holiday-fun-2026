import { ELEPHANT, GIFTS, isElephant, isFood, TAGS, type Gift, type Tag } from './gifts';
import { CAST, type GuestId } from './guests';
import type { House } from './parties';
import { chance, shuffled, type Chance } from './random';

/** The player's seat. Guests sit clockwise from there. */
export const YOU = 0;
export const MOST = 5;
/** What a guest expects of a parcel they know nothing about, in hearts. */
const MYSTERY = 2.2;

export type Saying = 'rave' | 'polite' | 'nothing';
export type Mood = 'wow' | 'smile' | 'meh' | 'ugh';

export interface Seat {
  readonly guest: GuestId | null;
  readonly loves: readonly Tag[];
  readonly dislikes: Tag;
  /** One guest at each party has always wanted an elephant. */
  readonly wantsElephant: boolean;
  /** What they have, by its number, or nothing. */
  holding: number | null;
  readonly robbedBy: Set<number>;
}

export interface Thing {
  readonly gift: Gift;
  where: 'heap' | 'held' | 'eaten';
  /** Times it has been taken off somebody. */
  taken: number;
  /** What the player says about it, while they have it. */
  said: Saying;
  /** What everybody knows about it before it is opened. She gives nothing away. */
  felt: Tag | 'hush' | null;
}

export type Move =
  | { readonly do: 'open'; readonly thing: number }
  | { readonly do: 'take'; readonly thing: number }
  | { readonly do: 'feel'; readonly thing: number }
  | { readonly do: 'say'; readonly how: Saying }
  /** On the last go only. */
  | { readonly do: 'keep' };

export type Happening =
  | { readonly what: 'turn'; readonly seat: number; readonly why: 'next' | 'robbed' | 'freed' | 'last' }
  | { readonly what: 'open'; readonly seat: number; readonly thing: number }
  /** `back` is what the other one gets for it, on the last go. */
  | { readonly what: 'take'; readonly seat: number; readonly from: number; readonly thing: number; readonly back: number | null }
  | { readonly what: 'feel'; readonly thing: number; readonly felt: Tag | 'hush' }
  | { readonly what: 'say'; readonly how: Saying; readonly thing: number }
  | { readonly what: 'eat'; readonly elephant: number; readonly from: number; readonly to: number; readonly food: number }
  | { readonly what: 'pass'; readonly held: readonly (number | null)[] }
  | { readonly what: 'keep'; readonly seat: number }
  | { readonly what: 'over' };

export type Stage = 'turn' | 'say' | 'last' | 'over';

/** How many hearts somebody would give a present, from none to five. */
export function hearts(seat: Seat, gift: Gift): number {
  if (isElephant(gift)) return seat.wantsElephant ? MOST : 0;
  const loved = gift.tags.filter((tag) => seat.loves.includes(tag)).length;
  const spoilt = gift.tags.includes(seat.dislikes);
  return Math.max(0, Math.min(MOST, 1 + loved * 2 + (gift.nice ? 1 : 0) - (spoilt ? 2 : 0)));
}

export function mood(seat: Seat, gift: Gift): Mood {
  const count = hearts(seat, gift);
  return count === MOST ? 'wow' : count >= 3 ? 'smile' : count >= 1 ? 'meh' : 'ugh';
}

/** One evening. It knows nothing of the page, and the same moves always go the same way. */
export class Party {
  readonly seats: readonly Seat[];
  readonly things: readonly Thing[];
  /** Seats in the order of their turns. */
  readonly order: readonly number[];
  stage: Stage = 'turn';
  actor: number;
  /** Turns that are quite finished. */
  turns = 0;
  /** Whether the player has felt a parcel this turn. */
  hasFelt = false;
  /** Taken since somebody last unwrapped something, so not to be taken straight back. */
  private readonly moved = new Set<number>();
  /** Who has to choose again once the player has said something. */
  private robbed: number | null = null;
  private lastGoDone = false;
  private readonly roll: Chance;

  constructor(readonly house: House, seed: number) {
    const roll = (this.roll = chance(seed));
    const lover = 1 + Math.floor(roll() * house.guests.length);
    const [first, second, never] = shuffled(TAGS, roll);
    const seats: Seat[] = [{ guest: null, loves: [first!, second!], dislikes: never!, wantsElephant: false, holding: null, robbedBy: new Set() }];
    house.guests.forEach((guest, i) => {
      const { loves, dislikes } = CAST[guest];
      const wishes = TAGS.filter((tag) => tag !== loves && tag !== dislikes);
      seats.push({
        guest,
        loves: [loves, wishes[Math.floor(roll() * wishes.length)]!],
        dislikes,
        wantsElephant: house.elephants > 0 && i + 1 === lover,
        holding: null,
        robbedBy: new Set(),
      });
    });
    this.seats = seats;

    // Every go ends with a parcel opened, and everything eaten means one more go.
    const parcels = seats.length + (house.elephants ? house.food : 2);
    const gifts = shuffled(GIFTS, roll);
    const food = gifts.filter(isFood).slice(0, house.food);
    const rest = gifts.filter((gift) => !isFood(gift)).slice(0, parcels - food.length - house.elephants);
    const inside = shuffled([...food, ...rest, ...Array.from({ length: house.elephants }, () => ELEPHANT)], roll);
    this.things = inside.map((gift) => ({ gift, where: 'heap', taken: 0, said: 'nothing', felt: null }));
    // The player goes first, which is the worst go, and so gets the last one, which is the best.
    this.order = [YOU, ...shuffled(house.guests.map((_, i) => i + 1), roll)];
    this.actor = YOU;
  }

  holder(thing: number): number | null {
    const seat = this.seats.findIndex(({ holding }) => holding === thing);
    return seat < 0 ? null : seat;
  }

  get elephantIsOut(): boolean {
    return this.things.some(({ gift, where }) => where === 'held' && isElephant(gift));
  }

  isSafe(thing: number): boolean {
    return this.things[thing]!.taken >= this.house.limit;
  }

  /** Why the one whose go it is can't take this, or nothing if they can. */
  whyNot(thing: number): 'wrapped' | 'gone' | 'theirs' | 'safe' | 'moved' | null {
    const { where } = this.things[thing]!;
    if (where !== 'held') return where === 'heap' ? 'wrapped' : 'gone';
    if (this.holder(thing) === this.actor) return 'theirs';
    if (this.isSafe(thing)) return 'safe';
    return this.moved.has(thing) ? 'moved' : null;
  }

  can(move: Move): boolean {
    // What was saved can be anything.
    if ('thing' in move && !Number.isInteger(move.thing)) return false;
    switch (move.do) {
      case 'say':
        return this.stage === 'say';
      case 'keep':
        return this.stage === 'last';
      case 'take':
        return (this.stage === 'turn' || this.stage === 'last') && !!this.things[move.thing] && this.whyNot(move.thing) === null;
      case 'open':
        return this.stage === 'turn' && this.things[move.thing]?.where === 'heap';
      case 'feel':
        return this.stage === 'turn' && this.actor === YOU && !this.hasFelt && this.things[move.thing]?.where === 'heap' && !this.things[move.thing]!.felt;
    }
  }

  /** Make a move, and hear what came of it. */
  play(move: Move): Happening[] {
    if (!this.can(move)) throw new Error(`Not allowed: ${JSON.stringify(move)}`);
    const { actor, things } = this;
    const seat = this.seats[actor]!;
    switch (move.do) {
      case 'feel': {
        const thing = things[move.thing]!;
        const { tags } = thing.gift;
        this.hasFelt = true;
        thing.felt = isElephant(thing.gift) ? 'hush' : tags[Math.floor(this.roll() * tags.length)]!;
        return [{ what: 'feel', thing: move.thing, felt: thing.felt }];
      }
      case 'open': {
        things[move.thing]!.where = 'held';
        seat.holding = move.thing;
        const opened: Happening = { what: 'open', seat: actor, thing: move.thing };
        if (actor === YOU) {
          this.stage = 'say';
          return [opened];
        }
        return [opened, ...this.settle()];
      }
      case 'take': {
        const from = this.holder(move.thing)!;
        const thing = things[move.thing]!;
        const back = seat.holding;
        thing.taken++;
        thing.said = 'nothing';
        if (back !== null) things[back]!.said = 'nothing';
        this.seats[from]!.holding = back;
        this.seats[from]!.robbedBy.add(actor);
        seat.holding = move.thing;
        const took: Happening = { what: 'take', seat: actor, from, thing: move.thing, back };
        if (this.stage === 'last') return [took, ...this.settle()];
        this.moved.add(move.thing);
        if (actor === YOU) {
          this.stage = 'say';
          this.robbed = from;
          return [took];
        }
        return [took, this.begin(from, 'robbed')];
      }
      case 'say': {
        const thing = seat.holding!;
        things[thing]!.said = move.how;
        const said: Happening = { what: 'say', how: move.how, thing };
        const next = this.robbed;
        this.robbed = null;
        return next === null ? [said, ...this.settle()] : [said, this.begin(next, 'robbed')];
      }
      case 'keep':
        return [{ what: 'keep', seat: actor }, ...this.settle()];
    }
  }

  private begin(seat: number, why: 'next' | 'robbed' | 'freed' | 'last'): Happening {
    this.actor = seat;
    this.stage = why === 'last' ? 'last' : 'turn';
    this.hasFelt = false;
    return { what: 'turn', seat, why };
  }

  /** Everybody has something again. See to the elephants, then the clock, then whoever is next. */
  private settle(): Happening[] {
    this.moved.clear();
    const eaten = this.graze();
    if (eaten) return [eaten, this.begin(eaten.from, 'freed')];
    if (this.stage === 'last' || this.lastGoDone) return this.finish();
    const out: Happening[] = [];
    this.turns++;
    const next = this.order[this.turns];
    if (this.house.pass && this.turns % this.house.pass === 0) out.push(this.passLeft());
    out.push(next === undefined ? this.beginLast() : this.begin(next, 'next'));
    return out;
  }

  private beginLast(): Happening {
    this.lastGoDone = true;
    return this.begin(this.order[0]!, 'last');
  }

  private finish(): Happening[] {
    this.stage = 'over';
    return [{ what: 'over' }];
  }

  /** An elephant goes to the nearest food, clockwise. Whoever had her has nothing now. */
  private graze(): (Happening & { what: 'eat' }) | null {
    const count = this.seats.length;
    for (const [from, seat] of this.seats.entries()) {
      const elephant = seat.holding;
      if (elephant === null || !isElephant(this.things[elephant]!.gift)) continue;
      for (let step = 1; step < count; step++) {
        const to = (from + step) % count;
        const food = this.seats[to]!.holding;
        if (food === null || !isFood(this.things[food]!.gift)) continue;
        this.things[food]!.where = 'eaten';
        this.things[elephant]!.said = 'nothing';
        this.seats[to]!.holding = elephant;
        seat.holding = null;
        return { what: 'eat', elephant, from, to, food };
      }
    }
    return null;
  }

  /** Those who have something hand it to the next one who has. */
  private passLeft(): Happening {
    const having = this.seats.filter(({ holding }) => holding !== null);
    const held = having.map(({ holding }) => holding);
    having.forEach((seat, i) => {
      seat.holding = held[(i + held.length - 1) % held.length]!;
      this.things[seat.holding]!.said = 'nothing';
    });
    return { what: 'pass', held: this.seats.map(({ holding }) => holding) };
  }

  /** How much a guest would like to have something that somebody else has. */
  private pull(who: number, thing: number): number {
    const seat = this.seats[who]!;
    const guest = CAST[seat.guest!];
    const { gift, said } = this.things[thing]!;
    let pull = hearts(seat, gift);
    if (guest.believes) pull += said === 'rave' ? 1.8 : said === 'polite' ? -1.8 : 0;
    if (seat.robbedBy.has(this.holder(thing)!)) pull += 0.6;
    if (isFood(gift) && this.elephantIsOut && seat.guest !== 'panda') pull -= 1.2;
    return pull;
  }

  /** What the guest whose go it is does. */
  guestMove(): Move {
    const who = this.actor;
    const seat = this.seats[who]!;
    if (!seat.guest) throw new Error('It is the player’s go');
    const { nerve } = CAST[seat.guest];
    let best: number | null = null;
    let most = -Infinity;
    this.things.forEach((_, thing) => {
      if (!this.can({ do: 'take', thing })) return;
      const pull = this.pull(who, thing);
      if (pull > most) [best, most] = [thing, pull];
    });
    if (this.stage === 'last') {
      const own = hearts(seat, this.things[seat.holding!]!.gift);
      return best !== null && nerve < Infinity && most > own ? { do: 'take', thing: best } : { do: 'keep' };
    }
    if (best !== null && most - MYSTERY >= nerve) return { do: 'take', thing: best };

    // Whatever the player has found out about a parcel, everybody heard.
    const wrapped = this.things.flatMap(({ where }, i) => (where === 'heap' ? [i] : []));
    const promise = (thing: number): number => {
      const { felt } = this.things[thing]!;
      return felt === null ? 0 : felt === 'hush' || felt === seat.dislikes ? -1 : seat.loves.includes(felt) ? 1 : 0;
    };
    const top = Math.max(...wrapped.map(promise));
    const likely = wrapped.filter((thing) => promise(thing) === top);
    return { do: 'open', thing: likely[Math.floor(this.roll() * likely.length)]! };
  }

  /** Hearts by seat, once it is over. */
  get result(): number[] {
    return this.seats.map((seat) => (seat.holding === null ? 0 : hearts(seat, this.things[seat.holding]!.gift)));
  }

  /** Nobody went home happier than the player. */
  get won(): boolean {
    const [yours, ...others] = this.result;
    return yours! >= Math.max(...others);
  }
}
