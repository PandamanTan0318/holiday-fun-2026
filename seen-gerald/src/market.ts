import { anybody, COATS, COSTUMES, fits, hides, likeness, pick, randomFrom, type Look, type Random, type Traits } from './looks';
import { LOOT, type Evening, type Lost, type Loot } from './lost';
import { AISLES, BOOTH, BUST, CAROUSEL, COUNTER, GROTTO, HIGH, HOOKS, placeAt, PROPS, RINK, spotIn, STAGE, standable, STREET, WIDE, type PlaceId, type Point } from './places';

export type Role = 'visitor' | 'keeper' | 'skater' | 'rider' | 'band' | 'queue' | 'snowballer' | 'neighbour' | 'judge' | 'flyer' | 'lost';
type Move =
  | { readonly kind: 'stand' }
  | { readonly kind: 'walk'; readonly from: number; readonly to: number; readonly speed: number }
  | { readonly kind: 'skate'; readonly reach: number; readonly speed: number; readonly phase: number }
  | { readonly kind: 'ride'; readonly phase: number }
  | { readonly kind: 'fly' };

export interface Person {
  readonly id: number;
  readonly look: Look;
  readonly role: Role;
  readonly move: Move;
  /** Cut off by a counter or a window sill. */
  readonly bust: boolean;
  readonly lost: Lost | null;
  x: number;
  y: number;
  z: number;
  /** Which way they face: 1 for right. */
  facing: 1 | -1;
  /** 0 to 1, for not all doing the same thing at once. */
  readonly beat: number;
  /** Seconds left of jumping for joy. */
  joy: number;
  away: boolean;
}

export interface Pickle extends Point {
  readonly z: number;
  found: boolean;
}

export const CROWD = 780;
export const PICKLES = 5;
/** How many people can be asked after at once. */
export const OPEN = 3;
export const HIDES = 3;
const GERALD_SPEED = 520;
const TURN = Math.PI * 2;
const QUEUE = 9;
const SPOTS: readonly PlaceId[] = ['west', 'east', 'south', 'snowmen', 'tree', 'carousel-side', 'pen', 'snowballs'];

/** Somebody who answers to a description, and is otherwise nobody in particular. */
export function dressed(traits: Traits, random: Random): Look {
  const base = anybody(random);
  const look: Look = {
    ...base,
    // Nothing that was not mentioned should be in the way of what was.
    build: base.build === 'child' ? 'slim' : base.build,
    pattern: traits.coat && !traits.pattern ? 'plain' : base.pattern,
    hat: traits.hair ? 'none' : base.hat === 'santa' ? 'none' : base.hat,
    holds: null,
    ...traits,
  };
  // Face to face, everyone asked after has at most what was said about them.
  return { ...look, face: traits.face ?? 'none', glasses: traits.glasses ?? false };
}

const queueAt = (i: number): Point => ({ x: GROTTO.x + 104 - i * 29, y: GROTTO.y + 58 + Math.sin(i * 0.9) * 9 });
const throwerAt = (i: number): Point => ({ x: i % 2 ? 1140 + i * 24 : 770 + i * 26, y: 1660 + i * 8 + (i % 2) * 34 });
const JUDGES: readonly Point[] = [{ x: 2410, y: 1720 }, { x: 2550, y: 1720 }];
/** Those who have to be where they are, so that nobody lost may stand behind them. */
const POSTED: readonly Point[] = [...JUDGES, ...Array.from({ length: 6 }, (_, i) => throwerAt(i)), ...Array.from({ length: QUEUE }, (_, i) => queueAt(i))];
const seen = (at: Point): boolean => POSTED.every(({ x, y }) => Math.abs(x - at.x) > 36 || y < at.y - 8 || y > at.y + 64);
const homeAt = (i: number): Point => ({ x: BOOTH.x + (i < 4 ? -1 : 1) * (150 + (i % 4) * 34), y: BOOTH.y + 6 + (i % 2) * 24 });

/** One evening at the market: who is there, where they are and who has been found. */
export class Market {
  readonly people: Person[] = [];
  readonly pickles: Pickle[];
  readonly loot: Loot;
  time = 0;
  /** Where Gerald hides, one after the other. */
  readonly dens: readonly Point[];
  /** How often he has been found. After the third time he stays. */
  sightings = 0;
  /** How far along he is to his next den, if he is running. */
  private run = 1;
  readonly gerald: { x: number; y: number; facing: 1 | -1; running: boolean };
  private readonly found = new Set<string>();

  constructor(readonly evening: Evening, readonly number: number) {
    const random = randomFrom(number * 104729 + 24);
    this.loot = LOOT[(number - 1) % LOOT.length]!;
    this.placeLost(random);
    this.placeWorkers(random);
    this.placeCrowd(random);
    const dens: Point[] = [];
    const lost = this.people.filter((person) => person.lost);
    while (dens.length < HIDES) {
      const last = dens.at(-1);
      const den = spotIn(pick(random, SPOTS), random, (at) => seen(at) && (last ? Math.hypot(at.x - last.x, at.y - last.y) > 600 : Math.hypot(at.x - BOOTH.x, at.y - BOOTH.y) > 500) && lost.every((person) => Math.abs(person.x - at.x) > 40 || Math.abs(person.y - at.y) > 64));
      if (den) dens.push(den);
    }
    this.dens = dens;
    this.gerald = { ...dens[0]!, facing: 1, running: false };
    const hooks = [...HOOKS].filter((hook) => hook.x > 30 && hook.x < WIDE - 30);
    this.pickles = Array.from({ length: PICKLES }, () => ({ ...hooks.splice(Math.floor(random() * hooks.length), 1)[0]!, found: false }));
    this.clearViews();
    this.people.forEach((person) => this.step(person, 0));
    this.clearFirstSight();
  }

  private add(role: Role, look: Look, at: Point, random: Random, more: Partial<Pick<Person, 'move' | 'bust' | 'lost' | 'z'>> = {}): Person {
    const person: Person = {
      id: this.people.length, look, role, move: { kind: 'stand' }, bust: false, lost: null,
      x: at.x, y: at.y, z: at.y, facing: random() < 0.5 ? 1 : -1, beat: random(), joy: 0, away: false, ...more,
    };
    this.people.push(person);
    return person;
  }

  private placeLost(random: Random): void {
    let rides = 0;
    let queued = 0;
    for (const lost of this.evening.lost) {
      const look = dressed(lost.traits, random);
      if (lost.place === 'ice') {
        this.add('lost', look, RINK, random, { lost, move: { kind: 'skate', reach: 0.5 + random() * 0.35, speed: 0.22 + random() * 0.1, phase: random() * TURN } });
      } else if (lost.place === 'carousel') {
        this.add('lost', look, CAROUSEL, random, { lost, move: { kind: 'ride', phase: rides++ * 2 } });
      } else if (lost.place === 'grotto') {
        this.add('lost', look, queueAt(3 + 2 * queued++), random, { lost });
      } else {
        const others = this.people.filter((person) => person.lost);
        const at = spotIn(lost.place, random, (spot) => seen(spot) && others.every((other) => Math.hypot(other.x - spot.x, other.y - spot.y) > 120));
        if (!at) throw new Error(`No room for ${lost.id}`);
        this.add('lost', look, at, random, { lost });
      }
    }
  }

  /** Somebody for the crowd, who nobody could mistake for anyone that is lost. */
  private stranger(random: Random, change: Partial<Look> = {}): Look {
    const wanted = this.evening.lost;
    for (let tries = 0; ; tries++) {
      let look = { ...anybody(random), ...change };
      const kind = random();
      if (!('coat' in change)) {
        if (this.evening.twist === 'costumes' && kind < 0.4) look = { ...look, costume: pick(random, COSTUMES) };
        if (this.evening.twist === 'santas' && kind < 0.55) look = { ...look, hat: 'santa', coat: random() < 0.9 ? 'red' : pick(random, COATS), pattern: 'plain', hairColour: random() < 0.7 ? 'white' : look.hairColour, face: look.build === 'child' || random() < 0.2 ? 'none' : 'beard' };
        // Plenty of people look a bit like the one that is wanted.
        if (kind > 0.72) {
          const { traits } = pick(random, wanted);
          const some = (Object.keys(traits) as (keyof Traits)[]).filter(() => random() < 0.7);
          look = { ...look, ...Object.fromEntries(some.map((trait) => [trait, traits[trait]])) };
          if (look.holds === 'sack') look = { ...look, holds: null };
          if (hides(look.hat, look.hair) && 'hair' in traits) look = { ...look, hat: 'none' };
        }
      }
      if (look.build === 'child' || look.hat === 'headscarf') look = { ...look, face: 'none' };
      if (!wanted.some(({ traits }) => fits(look, traits))) return look;
      if (tries > 200) return { ...look, costume: null, hat: 'none', hair: 'short', holds: null, face: 'none', coat: 'white', scarf: null };
    }
  }

  private placeWorkers(random: Random): void {
    for (const { kind, x, y, z, variant } of PROPS) {
      if (kind === 'stall') this.add('keeper', this.stranger(random, { holds: null, build: 'slim', costume: null }), { x: x + ((variant * 37) % 60) - 30, y: y - COUNTER + BUST }, random, { bust: true, z: z + 0.2 });
      if (kind === 'house' && variant % 3 !== 1) this.add('neighbour', this.stranger(random, { holds: null, build: 'slim', costume: null }), { x: x + (variant % 2 ? -34 : 30), y: y - 118 + BUST }, random, { bust: true, z: z + 0.2 });
    }
    this.add('keeper', { ...this.stranger(random, { coat: 'green', costume: null }), build: 'stout', hat: 'none', hair: 'bun', hairColour: 'white', face: 'none', glasses: true, scarf: 'yellow', holds: null }, { x: BOOTH.x, y: BOOTH.y - COUNTER + BUST }, random, { bust: true, z: BOOTH.y + 0.2 });
    for (let i = 0; i < 7; i++) {
      this.add('band', this.stranger(random, { build: 'stout', coat: 'blue', pattern: 'plain', hat: 'fur', hatColour: 'black', holds: i % 2 ? 'trombone' : null, costume: null, scarf: 'yellow' }), { x: STAGE.x - 126 + i * 42, y: STAGE.y - 6 + (i % 2) * 22 }, random);
    }
    const riding = new Set(this.people.flatMap(({ move }) => (move.kind === 'ride' ? [move.phase] : [])));
    for (let phase = 0; phase < 8; phase++) if (!riding.has(phase)) this.add('rider', this.stranger(random), CAROUSEL, random, { move: { kind: 'ride', phase } });
    for (let i = 0; i < 26; i++) {
      this.add('skater', this.stranger(random), RINK, random, { move: { kind: 'skate', reach: 0.25 + random() * 0.68, speed: (0.12 + random() * 0.22) * (i % 9 ? 1 : -1), phase: random() * TURN } });
    }
    for (let i = 0; i < QUEUE; i++) {
      const at = queueAt(i);
      if (!this.people.some((person) => person.lost && Math.abs(person.x - at.x) < 6 && Math.abs(person.y - at.y) < 6)) this.add('queue', this.stranger(random, { build: i % 2 ? 'stout' : 'child', holds: null }), at, random);
    }
    for (let i = 0; i < 6; i++) {
      this.add('snowballer', this.stranger(random, { build: i < 4 ? 'child' : 'slim', holds: null }), throwerAt(i), random).facing = i % 2 ? -1 : 1;
    }
    for (const at of JUDGES) this.add('judge', this.stranger(random, { build: 'slim', holds: null, hat: 'bowler', costume: null }), at, random);
    this.add('flyer', this.stranger(random, { holds: null, costume: null }), { x: 0, y: 900 }, random, { move: { kind: 'fly' }, z: HIGH + 1 });
  }

  private placeCrowd(random: Random): void {
    const taken = this.people.filter(({ move, bust }) => move.kind === 'stand' && !bust).map(({ x, y }) => ({ x, y }));
    const room = (at: Point, dx: number, dy: number): boolean => taken.every((other) => Math.abs(other.x - at.x) > dx || Math.abs(other.y - at.y) > dy);
    let tries = 0;
    while (this.people.length < CROWD && tries++ < 60_000) {
      if (random() < 0.16) {
        const { y, deep, from, to } = pick(random, AISLES);
        const at = { x: from + random() * (to - from), y: y + random() * deep };
        const half = 90 + random() * 200;
        const ends = [Math.max(from, at.x - half), Math.min(to, at.x + half)] as const;
        // The whole way has to be clear, not only where they set out.
        if (![0, 0.25, 0.5, 0.75, 1].every((part) => standable({ x: ends[0] + (ends[1] - ends[0]) * part, y: at.y }))) continue;
        this.add('visitor', this.stranger(random), at, random, { move: { kind: 'walk', from: ends[0], to: ends[1], speed: 16 + random() * 22 } });
        continue;
      }
      const at = { x: random() * WIDE, y: STREET + 24 + random() * (HIGH - STREET - 40) };
      if (!standable(at)) continue;
      // The booth is kept clear, for whoever turns up.
      if (Math.abs(at.x - BOOTH.x) < 320 && at.y > BOOTH.y - 10 && at.y < BOOTH.y + 92) continue;
      const near = placeAt(at);
      // Room for snowballs, and for looking at snowmen.
      if ((near === 'snowballs' || near === 'snowmen') && random() < 0.55) continue;
      if (!room(at, 25, 15)) continue;
      taken.push(at);
      this.add('visitor', this.stranger(random), at, random);
    }
  }

  /** Nobody who can stand somewhere else stands in front of anyone lost, Gerald or a pickle. */
  private clearViews(): void {
    const shy = [
      ...this.people.filter((person) => person.lost && person.move.kind === 'stand').map(({ x, y }) => ({ x, y, wide: 30, high: 60 })),
      ...this.dens.map(({ x, y }) => ({ x, y, wide: 34, high: 62 })),
      ...this.pickles.map(({ x, y, z }) => ({ x, y: z, wide: 16, high: 74 - Math.min(0, y - z) })),
    ];
    for (const person of this.people) {
      if (person.lost || person.bust || person.role !== 'visitor') continue;
      const { move } = person;
      const [from, to] = move.kind === 'walk' ? [move.from, move.to] : [person.x, person.x];
      // Someone walking past is only in the way for a moment, unless their walk is short.
      if (move.kind === 'walk' && to - from > 160) continue;
      if (shy.some(({ x, y, wide, high }) => to > x - wide && from < x + wide && person.y > y - 1 && person.y < y + high)) person.away = true;
    }
    for (let i = this.people.length - 1; i >= 0; i--) if (this.people[i]!.away) this.people.splice(i, 1);
  }

  /** With reduced motion everybody stays where they start, so nobody may start in the way. */
  private clearFirstSight(): void {
    const shy = [...this.dens, ...this.people.filter(({ lost, move }) => lost && move.kind !== 'ride')];
    for (let i = this.people.length - 1; i >= 0; i--) {
      const { role, x, y } = this.people[i]!;
      if ((role === 'visitor' || role === 'skater') && shy.some((other) => Math.abs(other.x - x) < 32 && y > other.y - 1 && y < other.y + 60)) this.people.splice(i, 1);
    }
  }

  /** Those being asked after now, in the order they were reported. Gerald comes last, on his own. */
  get wanted(): Lost[] {
    return this.evening.lost.filter(({ id }) => !this.found.has(id)).slice(0, OPEN);
  }
  get foundCount(): number {
    return this.found.size;
  }
  get geraldWanted(): boolean {
    return this.found.size === this.evening.lost.length && this.sightings < HIDES;
  }
  get finished(): boolean {
    return this.sightings >= HIDES;
  }
  /** How late it is, from the first asked after to Gerald: 0 to 1. */
  get lateness(): number {
    return Math.min(1, (this.found.size + this.sightings) / (this.evening.lost.length + HIDES - 1));
  }
  whereIs(id: string): Person | undefined {
    return this.people.find(({ lost }) => lost?.id === id);
  }
  isFound(id: string): boolean {
    return this.found.has(id);
  }

  /** Somebody was pointed at. True if they were being looked for. */
  spot(person: Person): boolean {
    const { lost } = person;
    if (!lost || !this.wanted.includes(lost)) return false;
    this.found.add(lost.id);
    person.joy = 3;
    return true;
  }

  /** A found person goes to wait at the booth. */
  sendHome(id: string): void {
    const person = this.whereIs(id);
    const order = this.evening.lost.findIndex((lost) => lost.id === id);
    if (!person || order < 0) return;
    const at = homeAt(order);
    Object.assign(person, at, { z: at.y, move: { kind: 'stand' }, facing: at.x < BOOTH.x ? 1 : -1 });
  }

  /** Gerald was pointed at. True if he was being looked for. */
  spotGerald(still = false): boolean {
    if (!this.geraldWanted || this.gerald.running) return false;
    this.sightings++;
    if (this.finished) {
      this.bringGerald();
      for (const person of this.people) person.joy = 4 + person.beat * 3;
    } else {
      this.run = 0;
      this.gerald.running = true;
      if (still) this.settleGerald();
    }
    return true;
  }

  private bringGerald(): void {
    Object.assign(this.gerald, { x: BOOTH.x - 6, y: BOOTH.y + 34, facing: 1, running: false });
  }
  private settleGerald(): void {
    this.run = 1;
    Object.assign(this.gerald, this.dens[this.sightings]!, { running: false });
  }

  /** The way he has gone since his last den, as far as he has got. */
  trail(): Point[] {
    if (this.sightings === 0 || this.finished) return [];
    const [from, to] = [this.dens[this.sightings - 1]!, this.dens[this.sightings]!];
    const steps = Math.floor((Math.hypot(to.x - from.x, to.y - from.y) / 26) * this.run);
    return Array.from({ length: steps }, (_, i) => this.along(from, to, ((i + 0.5) * 26) / Math.hypot(to.x - from.x, to.y - from.y)));
  }
  /** Never quite straight. */
  private along(from: Point, to: Point, part: number): Point {
    const long = Math.hypot(to.x - from.x, to.y - from.y);
    const sway = Math.sin(part * Math.PI * 3) * Math.min(70, long * 0.08) * Math.sin(part * Math.PI);
    return { x: from.x + (to.x - from.x) * part - ((to.y - from.y) / long) * sway, y: Math.min(HIGH - 12, Math.max(STREET + 24, from.y + (to.y - from.y) * part + ((to.x - from.x) / long) * sway)) };
  }

  /** Pick up where a saved evening was left. */
  restore({ found, sightings, pickles }: { readonly found: readonly string[]; readonly sightings: number; readonly pickles: readonly number[] }): void {
    for (const { id } of this.evening.lost) {
      if (!found.includes(id)) continue;
      this.found.add(id);
      this.sendHome(id);
    }
    for (const i of pickles) if (this.pickles[i]) this.pickles[i].found = true;
    if (this.found.size < this.evening.lost.length) return;
    this.sightings = Math.min(HIDES, Math.max(0, sightings));
    if (this.finished) this.bringGerald();
    else this.settleGerald();
  }

  advance(seconds: number): void {
    this.time += seconds;
    for (const person of this.people) this.step(person, seconds);
    if (!this.gerald.running) return;
    const [from, to] = [this.dens[this.sightings - 1]!, this.dens[this.sightings]!];
    this.run = Math.min(1, this.run + (seconds * GERALD_SPEED) / Math.hypot(to.x - from.x, to.y - from.y));
    if (this.run >= 1) return this.settleGerald();
    const at = this.along(from, to, this.run);
    Object.assign(this.gerald, at, { facing: to.x > from.x ? 1 : -1 });
  }

  /** Let the excitement pass without moving anybody. True while there is any. */
  calmDown(seconds: number): boolean {
    let excited = false;
    for (const person of this.people) {
      if (!person.joy) continue;
      person.joy = Math.max(0, person.joy - seconds);
      excited = true;
    }
    return excited;
  }
  /** Gerald gets where he was going, at once. */
  hurry(): void {
    if (this.gerald.running) this.settleGerald();
  }

  private step(person: Person, seconds: number): void {
    const { move, beat } = person;
    person.joy = Math.max(0, person.joy - seconds);
    switch (move.kind) {
      case 'walk': {
        // There and back again, slowing down for nobody.
        const long = move.to - move.from;
        if (long <= 0) return;
        const gone = (this.time * move.speed + beat * long * 2) % (long * 2);
        person.x = move.from + (gone < long ? gone : long * 2 - gone);
        person.facing = gone < long ? 1 : -1;
        return;
      }
      case 'skate': {
        const turn = move.phase + this.time * move.speed;
        const wander = move.reach + Math.sin(turn * 2.3 + beat * TURN) * 0.05;
        person.x = RINK.x + Math.cos(turn) * RINK.rx * wander;
        person.y = person.z = RINK.y + Math.sin(turn) * RINK.ry * wander + 8;
        person.facing = Math.sin(turn) * move.speed > 0 ? -1 : 1;
        return;
      }
      case 'ride': {
        const turn = (move.phase / 8) * TURN + this.time * 0.32;
        person.x = CAROUSEL.x + Math.cos(turn) * CAROUSEL.rx;
        person.z = CAROUSEL.y + Math.sin(turn) * CAROUSEL.ry;
        person.y = person.z - 40 + Math.sin(this.time * 1.7 + move.phase * 2.1) * 9;
        person.facing = Math.sin(turn) > 0 ? -1 : 1;
        return;
      }
      case 'fly': {
        person.x = ((this.time * 21 + beat * 3400) % 3600) - 300;
        person.y = 560 + Math.sin(this.time * 0.21) * 90 + Math.sin(this.time * 0.9) * 12;
        return;
      }
    }
  }

  /** Whoever is at a point, the one in front first. `slack` is for thick fingers. */
  at({ x, y }: Point, slack = 0): Person | 'gerald' | Pickle | null {
    const { gerald } = this;
    const pickle = this.pickles.find((each) => !each.found && Math.hypot(each.x - x, each.y + 6 - y) < 11 + slack);
    if (pickle) return pickle;
    if ((this.geraldWanted || this.finished) && !gerald.running && Math.abs(x - gerald.x) < 24 + slack && y < gerald.y + 4 + slack && y > gerald.y - 34 - slack) return 'gerald';
    let best: Person | null = null;
    let least = Infinity;
    for (const person of this.people) {
      const small = person.look.build === 'child' ? 0.8 : 1;
      const dx = Math.max(0, Math.abs(x - person.x) - 13 * small);
      const top = person.y - 66 * small;
      const bottom = person.bust ? person.y - BUST : person.y + 3;
      const far = Math.hypot(dx, Math.max(0, top - y, y - bottom));
      if (far > slack) continue;
      // Whoever it was that they meant, it was them.
      if (far === 0 && person.lost && this.wanted.includes(person.lost)) return person;
      // Under the finger beats near the finger, and in front beats behind.
      const score = far * 40 - person.z;
      if (score < least) [best, least] = [person, score];
    }
    return best;
  }
}

/** How much like somebody wanted a passer-by looks, from 0 to 1. */
export const nearly = (look: Look, { traits }: Lost): number => likeness(look, traits) / Object.keys(traits).length;
