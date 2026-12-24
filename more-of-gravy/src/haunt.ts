import { shuffle, type Dice } from './chance';
import { face, type CardId, type Counted, type Effect, type Haunting, type Held, type Suit } from './cards';
import type { KeepsakeId } from './keepsakes';
import { MISERS, type MiserId, type Move, type Quirk } from './misers';

export const WISPS = 3;
export const HAND = 5;
/** Nobody can hold more than this, even with no hands to speak of. */
export const FULL = 10;
export const FAINT_DOUBT = 6;
export const FAINT_NERVE = 2;
export const SCROOGE_RELIGHT = 15;
export const CROWN_RELIGHT = 15;

/** What a visit needs to know about the night it is part of. */
export interface Haunter extends Dice {
  candle: number;
  candleMax: number;
  readonly keepsakes: KeepsakeId[];
  /** How cold a night it is, from 0. */
  readonly cold: number;
  /** The paper crown has been used up. */
  crowned: boolean;
}

export interface Visit {
  readonly who: MiserId;
  readonly frostMax: number;
  frost: number;
  /** Fright that makes them faint. */
  nerve: number;
  fright: number;
  doubt: number;
  cross: number;
  homesick: number;
  drowsy: number;
  /** How far they are through their moves. */
  move: number;
  turn: number;
  wisps: number;
  shelter: number;
  hauntings: Partial<Record<Haunting, number>>;
  /** The top of the pile is the end. */
  pile: Held[];
  hand: Held[];
  discard: Held[];
  /** Cards and chains played this turn. */
  played: number;
  chains: number;
  lastSuit: Suit | null;
  /** Something has frightened them this turn. */
  startled: boolean;
  next: { wisps: number; draw: number };
  /** The mitten has done its trick, and Scrooge has turned up. */
  doubled: boolean;
  helped: boolean;
  nextKey: number;
  over: 'thawed' | 'out' | null;
}

/** One thing that happened, for showing and for sound. */
export type Happening =
  | { readonly what: 'warm' | 'melt' | 'fright' | 'shelter' | 'relight' | 'burn' | 'doubt' | 'clear' | 'freeze' | 'homesick' | 'drowsy' | 'cross' | 'draw' | 'wisps' | 'soaked'; readonly n: number }
  | { readonly what: 'huff'; readonly n: number; readonly kept: number }
  | { readonly what: 'haunt'; readonly haunting: Haunting }
  | { readonly what: 'nuisance'; readonly id: CardId; readonly n: number }
  | { readonly what: 'move'; readonly move: Move }
  | { readonly what: 'quirk'; readonly quirk: Quirk }
  /** A card left the hand, whether or not anything came of it. */
  | { readonly what: 'played'; readonly id: CardId; readonly key: number }
  /** How everything stands as a turn begins. */
  | ({ readonly what: 'turn' } & Meters)
  | { readonly what: 'faint' | 'thawed' | 'out' | 'crown' | 'scrooge' | 'again' | 'unheard' };

export interface Meters {
  readonly nerve: number;
  readonly frost: number;
  readonly fright: number;
  readonly doubt: number;
  readonly shelter: number;
  readonly homesick: number;
  readonly drowsy: number;
  readonly cross: number;
  readonly candle: number;
}

const has = (at: Haunter, id: KeepsakeId): boolean => at.keepsakes.includes(id);

/** One visit, from the first turn until they thaw or the candle goes out. */
export class Haunt {
  private happened: Happening[] = [];

  constructor(
    readonly night: Haunter,
    readonly visit: Visit,
  ) {}

  static start(night: Haunter, who: MiserId, deck: readonly Held[]): Haunt {
    const { frost, nerve } = MISERS[who];
    const full = Math.round(frost * (night.cold >= 2 ? 1.08 : 1));
    const visit: Visit = {
      who,
      frostMax: full,
      frost: full,
      nerve: nerve + (has(night, 'mind') ? 3 : 0) - (night.cold >= 5 ? 1 : 0),
      fright: 0,
      doubt: 0,
      cross: 0,
      homesick: has(night, 'sprig') ? 3 + (has(night, 'violet') ? 1 : 0) : 0,
      drowsy: 0,
      move: 0,
      turn: 0,
      wisps: 0,
      shelter: 0,
      hauntings: {},
      pile: shuffle(night, deck),
      hand: [],
      discard: [],
      played: 0,
      chains: 0,
      lastSuit: null,
      startled: false,
      next: { wisps: has(night, 'rent') ? 1 : 0, draw: has(night, 'ticket') ? 2 : 0 },
      doubled: false,
      helped: false,
      nextKey: Math.max(0, ...deck.map(({ key }) => key)) + 1,
      over: null,
    };
    const haunt = new Haunt(night, visit);
    haunt.startTurn();
    if (has(night, 'muffler')) visit.shelter += 8;
    if (has(night, 'sleeve')) visit.fright = 3;
    return haunt;
  }

  get miser() {
    return MISERS[this.visit.who];
  }

  get meters(): Meters {
    const { nerve, frost, fright, doubt, shelter, homesick, drowsy, cross } = this.visit;
    return { nerve, frost, fright, doubt, shelter, homesick, drowsy, cross, candle: this.night.candle };
  }

  /** The move they will make next. */
  get coming(): Move {
    const { moves } = this.miser;
    return moves[this.visit.move % moves.length]!;
  }

  /** How hard each huff of a move blows, before Shelter. */
  huff(move: Move = this.coming): number {
    if (!move.huff) return 0;
    const { cross, drowsy } = this.visit;
    const strength = move.huff + cross + (this.night.cold >= 1 ? 1 : 0) - (has(this.night, 'snuffbox') ? 1 : 0);
    return Math.max(0, drowsy > 0 ? Math.floor((strength * 2) / 3) : strength);
  }

  cost(card: Held): number {
    const { cost, suit } = face(card);
    return suit === 'nuisance' && has(this.night, 'slippers') ? 0 : cost;
  }

  canPlay(card: Held): boolean {
    return !this.visit.over && this.cost(card) <= this.visit.wisps;
  }

  /** Whether playing a card would make them faint. */
  wouldFaint(card: Held): boolean {
    if (!this.canPlay(card)) return false;
    const copy = this.copy();
    return copy.play(card.key).some(({ what }) => what === 'faint');
  }

  /** The same moment again, to try things out in. */
  copy(): Haunt {
    return new Haunt({ ...this.night, keepsakes: [...this.night.keepsakes] }, structuredClone(this.visit));
  }

  /** A copy in which a card has just left the hand, to see what each of its effects would come to. */
  trial(card: Pick<Held, 'id' | 'better'>): Haunt {
    const copy = this.copy();
    copy.visit.hand = copy.visit.hand.filter(({ key }) => key !== (card as Partial<Held>).key);
    if (face(card).suit === 'marley') copy.visit.chains++;
    return copy;
  }

  /** What an effect that counts something comes to now. The card being played has already left the hand. */
  count(per: Counted): number {
    const { fright, hand, chains } = this.visit;
    if (per === 'fright') return fright;
    return per === 'chains' ? chains : hand.length;
  }

  play(key: number): Happening[] {
    const { visit, night } = this;
    this.happened = [];
    const at = visit.hand.findIndex((card) => card.key === key);
    const card = visit.hand[at];
    if (!card || !this.canPlay(card)) return [];
    const { does, suit, once } = face(card);
    const cost = this.cost(card);
    const { links = 0, fiddler = 0 } = visit.hauntings;
    const quirk = this.miser.quirk;
    this.say({ what: 'played', id: card.id, key });
    visit.wisps -= cost;
    visit.hand.splice(at, 1);
    visit.played++;
    if (suit === 'marley') visit.chains++;

    if (quirk === 'mirror' && visit.played === 1) this.trips(quirk, 3);
    if (quirk === 'explains' && suit !== 'nuisance' && suit === visit.lastSuit) this.trips(quirk, 3);
    if (quirk === 'corrects' && visit.played % 3 === 0) this.trips(quirk, 4);
    if (quirk === 'fines' && cost === 0) {
      this.say({ what: 'quirk', quirk });
      this.burn(2);
    }
    if (suit !== 'nuisance') visit.lastSuit = suit;

    const stays = does.some((effect) => effect.do === 'haunt');
    for (const effect of does) this.apply(effect);
    if (has(night, 'mitten') && !visit.doubled && !stays && suit !== 'nuisance') {
      visit.doubled = true;
      if (!visit.over) {
        this.say({ what: 'again' });
        for (const effect of does) this.apply(effect);
      }
    }
    if (!visit.over) {
      if (suit === 'marley' && links) this.shelter(links);
      if (suit === 'past' && fiddler) this.melt(fiddler);
    }
    if (!visit.over && has(night, 'star') && visit.played === 3) this.draw(1);
    // Hauntings stay in the room, and so do not come round again.
    if (!once && !stays) visit.discard.push(card);
    if (!visit.over && visit.fright >= visit.nerve) this.faint();
    return this.happened;
  }

  endTurn(): Happening[] {
    this.happened = [];
    if (this.visit.over) return [];
    this.dropHand(true);
    if (!this.visit.over) this.theirTurn(true);
    return this.happened;
  }

  private say(happening: Happening): void {
    this.happened.push(happening);
  }

  private trips(quirk: Quirk, doubt: number): void {
    this.say({ what: 'quirk', quirk });
    this.doubt(doubt);
  }

  apply(effect: Effect): void {
    const { visit } = this;
    if (visit.over) return;
    switch (effect.do) {
      case 'warm':
        for (let i = 0; i < (effect.times ?? 1); i++) this.warm(effect.n + visit.fright);
        break;
      case 'warmPer':
        this.warm(effect.n * this.count(effect.per) + visit.fright);
        break;
      case 'warmScared':
        if (visit.fright * 2 >= visit.nerve) this.warm(effect.n + visit.fright);
        break;
      case 'spend': {
        const { fright } = visit;
        visit.fright = 0;
        if (fright) this.warm(effect.n * fright);
        break;
      }
      case 'fright':
        this.fright(effect.n);
        break;
      case 'shelter':
        this.shelter(effect.n);
        break;
      case 'shelterPer':
        this.shelter(effect.n * this.count(effect.per));
        break;
      case 'draw':
        this.draw(effect.n);
        break;
      case 'wisps':
        visit.wisps += effect.n;
        this.say({ what: 'wisps', n: effect.n });
        break;
      case 'relight':
        this.relight(effect.n);
        break;
      case 'burn':
        this.burn(effect.n);
        break;
      case 'homesick':
        this.homesick(effect.n);
        break;
      case 'drowsy':
        visit.drowsy += effect.n;
        this.say({ what: 'drowsy', n: effect.n });
        break;
      case 'clear': {
        const n = Math.min(visit.doubt, effect.n === 'all' ? visit.doubt : effect.n);
        visit.doubt -= n;
        if (n) this.say({ what: 'clear', n });
        break;
      }
      case 'double':
        if (effect.what === 'fright') {
          const n = visit.fright;
          visit.fright += n;
          if (n) this.say({ what: 'fright', n });
        } else if (visit.homesick) this.homesick(visit.homesick);
        break;
      case 'tidy': {
        const nuisances = visit.hand.filter((card) => face(card).suit === 'nuisance').length;
        visit.hand = visit.hand.filter((card) => face(card).suit !== 'nuisance');
        if (nuisances) this.draw(nuisances);
        break;
      }
      case 'next':
        visit.next.wisps += effect.wisps;
        visit.next.draw += effect.draw;
        break;
      case 'haunt':
        visit.hauntings[effect.what] = (visit.hauntings[effect.what] ?? 0) + effect.n;
        this.say({ what: 'haunt', haunting: effect.what });
        break;
    }
  }

  /** Warmth has to get past Doubt first. */
  private warm(n: number): void {
    const { visit } = this;
    if (visit.over || n <= 0) return;
    const soaked = Math.min(visit.doubt, n);
    visit.doubt -= soaked;
    if (soaked) this.say({ what: 'soaked', n: soaked });
    const through = Math.min(visit.frost, n - soaked);
    visit.frost -= through;
    if (through) this.say({ what: 'warm', n: through });
    this.check();
  }

  /** Melting goes straight through Doubt. */
  private melt(n: number): void {
    const { visit } = this;
    if (visit.over) return;
    const through = Math.min(visit.frost, n);
    visit.frost -= through;
    if (through) this.say({ what: 'melt', n: through });
    this.check();
  }

  private check(): void {
    const { visit } = this;
    if (visit.frost <= 0) {
      visit.over = 'thawed';
      this.say({ what: 'thawed' });
    } else if (visit.who === 'marley' && !visit.helped && visit.frost * 2 <= visit.frostMax) {
      visit.helped = true;
      visit.doubt = 0;
      this.say({ what: 'scrooge' });
      this.relight(SCROOGE_RELIGHT);
    }
  }

  private fright(n: number): void {
    const { visit } = this;
    const first = !visit.startled;
    visit.startled = true;
    if (first && this.miser.quirk === 'deaf') {
      this.say({ what: 'unheard' });
      return;
    }
    if (first && has(this.night, 'trumpet')) n += 2;
    const each = this.miser.quirk === 'undertaker' ? 2 : 1;
    const soaked = Math.min(n, visit.doubt * each);
    visit.doubt -= Math.ceil(soaked / each);
    if (soaked) this.say({ what: 'soaked', n: soaked });
    visit.fright += n - soaked;
    if (n > soaked) this.say({ what: 'fright', n: n - soaked });
  }

  private shelter(n: number): void {
    if (n <= 0) return;
    this.visit.shelter += n;
    this.say({ what: 'shelter', n });
  }

  private doubt(n: number): void {
    this.visit.doubt += n;
    this.say({ what: 'doubt', n });
  }

  private homesick(n: number): void {
    if (has(this.night, 'violet')) n++;
    this.visit.homesick += n;
    this.say({ what: 'homesick', n });
  }

  private relight(n: number): void {
    const { night } = this;
    const back = Math.min(n, night.candleMax - night.candle);
    night.candle += back;
    if (back) this.say({ what: 'relight', n: back });
  }

  /** The candle burns down by itself, and Shelter does not help. */
  private burn(n: number): void {
    this.night.candle = Math.max(0, this.night.candle - n);
    this.say({ what: 'burn', n });
    this.gutter();
  }

  private gutter(): void {
    const { night, visit } = this;
    if (night.candle > 0 || visit.over) return;
    if (has(night, 'crown') && !night.crowned) {
      night.crowned = true;
      night.candle = Math.min(CROWN_RELIGHT, night.candleMax);
      this.say({ what: 'crown' });
      return;
    }
    visit.over = 'out';
    this.say({ what: 'out' });
  }

  private draw(n: number): void {
    const { visit, night } = this;
    let drawn = 0;
    while (drawn < n && visit.hand.length < FULL) {
      if (!visit.pile.length) {
        if (!visit.discard.length) break;
        visit.pile = shuffle(night, visit.discard);
        visit.discard = [];
      }
      visit.hand.push(visit.pile.pop()!);
      drawn++;
    }
    if (drawn) this.say({ what: 'draw', n: drawn });
  }

  /** Nuisances that are still in the hand do what they do. */
  private dropHand(nag: boolean): void {
    const { visit } = this;
    if (nag) {
      for (const { id } of visit.hand) {
        if (visit.over) return;
        if (id === 'bill') this.burn(3);
        else if (id === 'humbug') this.doubt(3);
        else if (id === 'lecture') visit.next.draw--;
        else if (id === 'beef') visit.fright = Math.max(0, visit.fright - 3);
      }
    }
    visit.discard.push(...visit.hand);
    visit.hand = [];
  }

  private faint(): void {
    const { visit } = this;
    this.say({ what: 'faint' });
    visit.fright = 0;
    visit.nerve += FAINT_NERVE;
    if (this.miser.quirk === 'tantrum') {
      visit.cross += 2;
      this.say({ what: 'cross', n: 2 });
    }
    if (has(this.night, 'plume')) this.melt(12);
    else this.doubt(FAINT_DOUBT);
    if (visit.over) return;
    this.dropHand(false);
    this.theirTurn(false);
  }

  private theirTurn(awake: boolean): void {
    const { visit } = this;
    const { quirk } = this.miser;
    if (visit.homesick) {
      this.melt(visit.homesick);
      visit.homesick--;
      if (visit.over) return;
    }
    if (awake) {
      if (quirk === 'rime' && visit.fright === 0) {
        this.say({ what: 'quirk', quirk });
        this.freeze(4);
      }
      this.act(this.coming);
      if (visit.over) return;
      visit.move++;
      if (quirk === 'feast' && visit.shelter > 0) {
        this.say({ what: 'quirk', quirk });
        this.freeze(4);
      }
      if (quirk !== 'chatter' && !visit.hauntings.dark) visit.fright = Math.floor(visit.fright / 2);
      if (visit.drowsy) visit.drowsy--;
    }
    this.startTurn();
  }

  private act(move: Move): void {
    const { visit, night } = this;
    this.say({ what: 'move', move });
    for (let i = 0; move.huff && i < (move.times ?? 1); i++) {
      const n = this.huff(move);
      const kept = Math.min(n, visit.shelter);
      visit.shelter -= kept;
      night.candle = Math.max(0, night.candle - (n - kept));
      this.say({ what: 'huff', n: n - kept, kept });
      this.gutter();
      if (visit.over) return;
    }
    if (move.doubt) this.doubt(move.doubt);
    if (move.freeze) this.freeze(move.freeze);
    if (move.cross) {
      visit.cross += move.cross;
      this.say({ what: 'cross', n: move.cross });
    }
    if (move.nuisance) {
      const { id, n } = move.nuisance;
      for (let i = 0; i < n; i++) visit.discard.push({ key: visit.nextKey++, id, better: false });
      this.say({ what: 'nuisance', id, n });
    }
  }

  private freeze(n: number): void {
    const { visit } = this;
    const back = Math.min(n, visit.frostMax - visit.frost);
    visit.frost += back;
    if (back) this.say({ what: 'freeze', n: back });
  }

  private startTurn(): void {
    const { visit, night } = this;
    const { robe = 0, carols = 0, road = 0, hood = 0, open = 0 } = visit.hauntings;
    visit.turn++;
    visit.played = 0;
    visit.chains = 0;
    visit.lastSuit = null;
    visit.startled = false;
    visit.shelter = 0;
    const third = visit.turn % 3 === 0;
    visit.wisps = WISPS + visit.next.wisps + (third && has(night, 'matches') ? 1 : 0);
    const cards = Math.max(1, HAND + open + visit.next.draw);
    visit.next = { wisps: 0, draw: 0 };
    this.say({ what: 'turn', ...this.meters });
    if (robe) this.shelter(robe);
    if (carols) this.melt(carols);
    if (visit.over) return;
    if (road) this.homesick(road);
    // What haunts the room by itself stops just short of a faint.
    const scare = Math.min(hood + (third && has(night, 'bell') ? 4 : 0), visit.nerve - 1 - visit.fright);
    if (scare > 0) {
      visit.fright += scare;
      this.say({ what: 'fright', n: scare });
    }
    this.draw(cards);
  }
}
