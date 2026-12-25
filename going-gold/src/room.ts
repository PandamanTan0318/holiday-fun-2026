import { ITEMS, PEOPLE, type Item, type RivalId, type Sale } from './lots';

export interface Lot extends Item {
  /** What it’s really worth. Only people who know about these things know. */
  readonly worth: number;
}
export type Bidder = RivalId | 'you';
export interface Rival {
  readonly id: RivalId;
  purse: number;
  /** The most they’ll pay for this one. */
  limit: number;
  /** Seconds until they put their hand up, if they’re going to. */
  think: number;
  /** Nearly had enough, and showing it. */
  telling: boolean;
  /** Said no for this one. */
  out: boolean;
  /** Gone to move their camel. */
  away: boolean;
}
export type News =
  | { readonly kind: 'lot'; readonly lot: Lot | null }
  | { readonly kind: 'bid'; readonly who: Bidder; readonly price: number }
  | { readonly kind: 'tell' | 'out' | 'fidget' | 'away'; readonly who: RivalId }
  | { readonly kind: 'call'; readonly times: 1 | 2 }
  | { readonly kind: 'sold'; readonly who: Bidder | null; readonly price: number; readonly lot: Lot | null };

/** How long it goes quiet before each call, and then the hammer. */
const QUIET = [2.6, 1.7, 1.7] as const;
export const raise = (price: number): number => price + (price < 20 ? 1 : price < 50 ? 2 : 5);

export function pickLots(sale: Sale, random: () => number): readonly Lot[] {
  const left = [...ITEMS];
  return Array.from({ length: sale.lots }, (_, i) => {
    // Early on it’s things that somebody here knows about, and won’t pay too much for.
    const known = left.filter(({ kind }) => sale.room.some(([who]) => PEOPLE[who].nerve < 1 && PEOPLE[who].knows.includes(kind)));
    const from = i < 3 && known.length ? known : left;
    const item = from[Math.floor(random() * from.length)]!;
    left.splice(left.indexOf(item), 1);
    const luck = random();
    const between = item.low + (item.high - item.low) * random();
    return { ...item, worth: Math.max(1, Math.round(luck < 0.14 ? item.low * 0.4 : luck > 0.88 ? item.high * 1.6 : between)) };
  });
}

/** One sale, from the first lot to the last. */
export class Room {
  readonly rivals: readonly Rival[];
  readonly lots: readonly Lot[];
  purse: number;
  at = -1;
  /** What’s been bid, or nothing yet. */
  price = 0;
  holder: Bidder | null = null;
  asking = 1;
  called: 0 | 1 | 2 = 0;
  selling = false;
  /** What was made on everything so far. */
  made = 0;
  won = false;
  private quiet = 0;
  private fidget = 4;

  constructor(readonly sale: Sale, private readonly random: () => number, lots?: readonly Lot[]) {
    this.lots = lots ?? pickLots(sale, random);
    this.purse = sale.purse;
    this.rivals = sale.room.map(([id, purse]) => ({ id, purse, limit: 0, think: 0, telling: false, out: false, away: false }));
  }

  /** The one that’s up now, or null for what you came for. */
  get lot(): Lot | null {
    return this.lots[this.at] ?? null;
  }
  get isLast(): boolean {
    return this.at >= this.lots.length;
  }
  get over(): boolean {
    return this.isLast && !this.selling;
  }
  get canBid(): boolean {
    return this.selling && this.holder !== 'you' && this.purse >= this.asking;
  }

  open(): News {
    this.at++;
    const { lot } = this;
    [this.price, this.holder, this.called, this.quiet, this.selling] = [0, null, 0, 0, true];
    this.asking = lot ? Math.max(1, Math.round(lot.low * 0.4)) : 8;
    for (const rival of this.rivals) {
      const { knows, nerve } = PEOPLE[rival.id];
      const wants = lot
        ? (knows.includes(lot.kind) ? lot.worth * nerve : ((lot.low + lot.high) / 2) * (0.35 + this.random() * 0.45)) * (0.94 + this.random() * 0.12)
        : // Everybody wants the last one, and Herod wants it most.
          rival.purse * (rival.id === 'grype' ? 1 : 0.72 + this.random() * 0.28);
      Object.assign(rival, { limit: Math.min(rival.purse, Math.floor(wants)), telling: false, out: false, away: false });
      this.ponder(rival);
    }
    return { kind: 'lot', lot };
  }
  private ponder(rival: Rival): void {
    rival.think = 0.8 + this.random() * 2.1 + (rival.telling ? 0.9 : 0);
  }

  private take(who: Bidder): News {
    [this.price, this.holder] = [this.asking, who];
    this.asking = raise(this.price);
    [this.called, this.quiet] = [0, 0];
    this.rivals.forEach((rival) => this.ponder(rival));
    return { kind: 'bid', who, price: this.price };
  }
  bid(): News | null {
    return this.canBid ? this.take('you') : null;
  }

  advance(seconds: number): News[] {
    if (!this.selling) return [];
    const news: News[] = [];
    for (const rival of this.rivals) {
      if (rival.out || rival.away || rival.id === this.holder) continue;
      if (this.asking > rival.limit) {
        // Nobody says no straight away.
        rival.think -= seconds;
        if (rival.think < 0.5) {
          [rival.out, rival.telling] = [true, false];
          news.push({ kind: 'out', who: rival.id });
        }
        continue;
      }
      if (!rival.telling && raise(raise(this.asking)) > rival.limit) {
        rival.telling = true;
        rival.think += 0.9;
        news.push({ kind: 'tell', who: rival.id });
      }
      rival.think -= seconds;
    }
    const keen = this.rivals.filter((rival) => !rival.out && !rival.away && rival.id !== this.holder && this.asking <= rival.limit && rival.think <= 0).sort((one, two) => one.think - two.think)[0];
    if (keen) {
      news.push(this.take(keen.id));
      return news;
    }
    this.fidget -= seconds;
    if (this.fidget < 0) {
      this.fidget = 5 + this.random() * 6;
      const calm = this.rivals.filter((rival) => !rival.telling && !rival.away);
      const who = calm[Math.floor(this.random() * calm.length)];
      if (who) news.push({ kind: 'fidget', who: who.id });
    }
    // The hammer waits for anybody who’s still thinking about it.
    if (this.rivals.some((rival) => !rival.out && !rival.away && rival.id !== this.holder && this.called === 2)) return news;
    this.quiet += seconds;
    if (this.quiet < QUIET[this.called]) return news;
    this.quiet = 0;
    if (this.called < 2) {
      this.called = this.called === 0 ? 1 : 2;
      news.push({ kind: 'call', times: this.called });
    } else news.push(this.hammer());
    return news;
  }
  private hammer(): News {
    const { holder, price, lot } = this;
    this.selling = false;
    if (holder === 'you') {
      this.purse -= price;
      if (lot) {
        this.purse += lot.worth;
        this.made += lot.worth - price;
      } else this.won = true;
    } else if (holder) this.rivals.find(({ id }) => id === holder)!.purse -= price;
    return { kind: 'sold', who: holder, price, lot };
  }

  /** Balthazar’s camel is blocking somebody in. It’s whoever’s keenest, and never for the last lot. */
  callAway(): News | null {
    if (!this.selling || this.isLast) return null;
    const keenest = this.rivals.filter((rival) => !rival.out && !rival.away && rival.id !== this.holder && rival.limit >= this.asking).sort((one, two) => two.limit - one.limit)[0];
    if (!keenest) return null;
    [keenest.away, keenest.telling] = [true, false];
    return { kind: 'away', who: keenest.id };
  }
}
