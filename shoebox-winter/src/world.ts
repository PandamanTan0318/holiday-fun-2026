import type { FindId } from './finds';
import { Being, type Species } from './beings';
import { burnsFor, kindOf, M, NATURE } from './matter';

export const WIDE = 192;
export const HIGH = 128;
/** Warmth is kept for squares of this many cells. */
export const PATCH = 4;
export const PATCHES_WIDE = WIDE / PATCH;
export const PATCHES_HIGH = HIGH / PATCH;

/** More than this and a shoebox gets silly. */
export const CROWD = 40;
/** Trees growing at once. */
export const SAPLINGS = 24;
const MOST_BITS = 1200;
/** Falling snow stops at this share of the box, so that it never fills up. */
const SNOWED_IN = 0.17;
/** Ticks between the pulses of a star, and between the steps of a pulse. */
const PULSE = 54;
const BLINK = 3;
/** A light's `aux` as a pulse arrives. It counts down from here to dark. */
export const BRIGHT = 5;
const SHAKE = 34;

/** Something small in flight: a spark, a popped corn or a snowball. */
export interface Bit {
  kind: 'spark' | 'corn' | 'ball';
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  ink: number;
  /** Who threw it. */
  by?: Being;
}

/** A tree on its way up. */
export interface Sapling {
  readonly x: number;
  readonly y: number;
  readonly size: number;
  height: number;
}

export type Noise = 'pop' | 'boom' | 'whoosh' | 'hiss' | 'splat' | 'grow' | 'slurp' | 'sing' | 'bell' | 'crackle' | 'hop' | 'chime';

const SPARKS = [
  [0xff5a4d, 0xffc93c], [0x4fc3f7, 0xffffff], [0x7bdc6a, 0xfff1a8], [0xff8ad1, 0xffffff], [0xffd23f, 0xff8a3d],
] as const;

/** Everything in the box, and what it does to everything else. It never looks at the clock or the page. */
export class World {
  readonly cells = new Uint8Array(WIDE * HIGH);
  /** How much longer it burns, lasts or glows, depending on what it is. */
  readonly aux = new Uint16Array(WIDE * HIGH);
  /** Picks the shade of a cell, and travels with it. */
  readonly grain = new Uint8Array(WIDE * HIGH);
  readonly heat = new Float32Array(PATCHES_WIDE * PATCHES_HIGH);
  beings: Being[] = [];
  bits: Bit[] = [];
  saplings: Sapling[] = [];
  snowing = true;
  tick = 0;
  /** What happened since these were last emptied. */
  finds: FindId[] = [];
  noises: Noise[] = [];

  private readonly movedAt = new Uint32Array(WIDE * HIGH);
  private readonly nextHeat = new Float32Array(PATCHES_WIDE * PATCHES_HIGH);
  private readonly warmed = new Float32Array(PATCHES_WIDE * PATCHES_HIGH);
  private shaking = 0;
  private snow = 0;
  private state: number;

  constructor(seed = 1) {
    this.state = seed >>> 0;
    for (let i = 0; i < this.grain.length; i++) this.grain[i] = this.random() * 256;
  }

  random(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  inside(x: number, y: number): boolean {
    return x >= 0 && x < WIDE && y >= 0 && y < HIGH;
  }

  /** What is at a place. The box itself counts as felt. */
  at(x: number, y: number): number {
    return this.inside(x, y) ? this.cells[y * WIDE + x]! : M.felt;
  }

  put(x: number, y: number, matter: number, aux = 0): void {
    if (this.inside(x, y)) this.set(y * WIDE + x, matter, aux);
  }

  private set(i: number, matter: number, aux = 0): void {
    this.cells[i] = matter;
    this.aux[i] = aux;
    this.movedAt[i] = this.tick;
  }

  /** Something that holds up feet. Trees do not, so that everyone can walk past them. */
  firm(x: number, y: number): boolean {
    const matter = this.at(x, y);
    if (matter === M.needles || matter === M.trunk) return false;
    const kind = kindOf(matter);
    return kind === 'powder' || kind === 'fixed';
  }

  wet(x: number, y: number): boolean {
    return kindOf(this.at(x, y)) === 'liquid';
  }

  alight(x: number, y: number): boolean {
    if (!this.inside(x, y)) return false;
    const i = y * WIDE + x;
    const matter = this.cells[i]!;
    return matter === M.fire || (this.aux[i]! > 0 && burnsFor(matter) > 0);
  }

  /** A bulb with a pulse on it. */
  glowing(x: number, y: number): boolean {
    return this.at(x, y) === M.lights && this.inside(x, y) && this.aux[y * WIDE + x] === BRIGHT;
  }

  heatAt(x: number, y: number): number {
    if (!this.inside(x, y)) return 0;
    return this.heat[Math.floor(y / PATCH) * PATCHES_WIDE + Math.floor(x / PATCH)]!;
  }

  find(id: FindId): void {
    if (!this.finds.includes(id)) this.finds.push(id);
  }

  noise(noise: Noise): void {
    if (this.noises.length < 24) this.noises.push(noise);
  }

  /** How many cells hold this. */
  count(matter: number): number {
    let count = 0;
    for (const cell of this.cells) if (cell === matter) count++;
    return count;
  }

  /** Lights with a pulse on them or just behind it. */
  lit(): number {
    let count = 0;
    for (let i = 0; i < this.cells.length; i++) if (this.cells[i] === M.lights && this.aux[i]! > 0) count++;
    return count;
  }

  // --- Hands in the box -------------------------------------------------

  /** Pour a handful, thinner for loose things so that they fall rather than land in a lump. */
  pour(cx: number, cy: number, radius: number, matter: number): void {
    const kind = kindOf(matter);
    const share = matter === M.air || kind === 'fixed' ? 1 : matter === M.kernel ? 0.12 : matter === M.coal || matter === M.marshmallow ? 0.3 : 0.4;
    for (let y = Math.floor(cy - radius); y <= cy + radius; y++) {
      for (let x = Math.floor(cx - radius); x <= cx + radius; x++) {
        if (!this.inside(x, y) || (x - cx) ** 2 + (y - cy) ** 2 > radius * radius + 0.5) continue;
        if (share < 1 && this.random() > share) continue;
        const i = y * WIDE + x;
        const here = this.cells[i]!;
        if (matter === M.fire) this.strike(i, here);
        else if (matter === M.air || here === M.air || kindOf(here) === 'gas' || (kind === 'fixed' && kindOf(here) !== 'fixed')) {
          this.set(i, matter);
          this.grain[i] = matter === M.marshmallow ? (x + y) * 85 : this.random() * 256;
        }
      }
    }
    if (matter !== M.air) return;
    const near = (x: number, y: number): boolean => (x - cx) ** 2 + (y - cy) ** 2 <= (radius + 2) ** 2;
    this.beings = this.beings.filter((being) => !near(being.x, being.y - being.tall / 2));
    this.saplings = this.saplings.filter(({ x, y }) => !near(x, y));
  }

  private strike(i: number, here: number): void {
    if (kindOf(here) === 'gas') this.set(i, M.fire, 12 + this.random() * 22);
    else this.ignite(i);
  }

  private ignite(i: number): void {
    const time = burnsFor(this.cells[i]!);
    if (time === 0 || this.aux[i]! > 0) return;
    const [x, y] = [i % WIDE, Math.floor(i / WIDE)];
    if (this.touches(x, y, M.water) || this.touches(x, y, M.steam)) return;
    this.aux[i] = time === Infinity ? 1 : time * (0.6 + this.random() * 0.8);
    if (this.cells[i] === M.toasted) this.find('char');
  }

  /** Put a string of lights from one place to another. */
  thread(x0: number, y0: number, x1: number, y1: number): void {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let s = 0; s <= steps; s++) {
      const x = Math.round(x0 + ((x1 - x0) * s) / steps);
      const y = Math.round(y0 + ((y1 - y0) * s) / steps);
      if (!this.inside(x, y) || this.at(x, y) === M.lights || this.at(x, y) === M.star) continue;
      this.put(x, y, M.lights);
      // Colours in turn along the string, whichever way it was drawn.
      this.grain[y * WIDE + x] = Math.floor((x + y) / 2);
    }
  }

  star(x: number, y: number): void {
    for (const [dx, dy] of [[0, -2], [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [0, -1], [-1, 1], [0, 1], [1, 1]] as const) this.put(x + dx, y + dy, M.star);
  }

  seed(x: number, y: number): void {
    if (this.inside(x, y) && kindOf(this.at(x, y)) !== 'fixed') this.put(x, y, M.seed);
  }

  /** Put somebody in the box, unless it is full. */
  add(species: Species, x: number, y: number, look = this.random()): Being | null {
    if (this.beings.length >= CROWD) return null;
    const being = new Being(species, Math.max(1, Math.min(WIDE - 2, x)), Math.max(6, Math.min(HIGH - 1, y)), look);
    this.beings.push(being);
    return being;
  }

  /** Turn the box over, briefly. */
  shake(): void {
    this.shaking = SHAKE;
    for (const being of this.beings) being.toss(this);
  }

  get upended(): boolean {
    return this.shaking > 0;
  }

  // --- Time -------------------------------------------------------------

  step(): void {
    this.tick++;
    if (this.tick % 3 === 0) this.spreadHeat();
    if (this.tick % BLINK === 0) this.runLights();
    if (this.snowing && this.shaking === 0) this.letItSnow();

    const up = this.shaking > 0 ? -1 : 1;
    const leftward = this.tick % 2 === 0;
    this.snow = 0;
    for (let row = 0; row < HIGH; row++) {
      // From where things fall to, so that a whole column can move at once.
      const y = up === 1 ? HIGH - 1 - row : row;
      for (let column = 0; column < WIDE; column++) {
        const x = leftward ? WIDE - 1 - column : column;
        const i = y * WIDE + x;
        const matter = this.cells[i]!;
        if (matter === M.air || matter === M.felt) continue;
        if (matter === M.snow) this.snow++;
        if (this.movedAt[i] === this.tick) continue;
        this.act(i, x, y, matter, up);
      }
    }
    this.growTrees();
    this.fling();
    for (const being of this.beings) being.step(this);
    this.beings = this.beings.filter((being) => !being.gone);
    if (this.shaking > 0) this.shaking--;
  }

  private act(i: number, x: number, y: number, matter: number, up: 1 | -1): void {
    switch (matter) {
      case M.fire: {
        const left = this.aux[i]!;
        if (this.touches(x, y, M.water)) this.set(i, M.air);
        else if (left <= 1) this.set(i, this.random() < 0.25 ? M.smoke : M.air, 40 + this.random() * 60);
        else {
          this.aux[i] = left - 1;
          this.burnBeside(x, y);
          if (this.random() < 0.55) this.rise(i, x, y);
        }
        return;
      }
      case M.smoke:
      case M.steam:
        this.drift(i, x, y, matter);
        return;
      case M.lights:
      case M.star:
        return;
    }
    if (this.aux[i]! > 0 && burnsFor(matter) > 0) {
      this.smoulder(i, x, y, matter);
      if (this.cells[i] !== matter) return;
    }
    if (!this.change(i, x, y, matter)) return;
    const kind = kindOf(matter);
    if (kind === 'powder') this.fall(i, x, y, matter, up);
    else if (kind === 'liquid') this.flow(i, x, y, up);
  }

  /** What warmth, wet and cold do to a cell. False if it is no longer what it was. */
  private change(i: number, x: number, y: number, matter: number): boolean {
    const heat = this.heatAt(x, y);
    switch (matter) {
      case M.snow:
        if (heat > 0.08 && this.random() < heat * 0.09) {
          this.find('thaw');
          this.set(i, heat > 0.55 ? M.steam : M.water, 90);
          return false;
        }
        return true;
      case M.ice:
        if (heat > 0.12 && this.random() < heat * 0.03) {
          this.set(i, M.water);
          return false;
        }
        return true;
      case M.water:
        if (heat > 0.9 && this.random() < 0.006) {
          this.set(i, M.steam, 90 + this.random() * 60);
          return false;
        }
        if (heat < 0.06 && this.random() < 0.0035 && this.touches(x, y, M.ice)) {
          this.set(i, M.ice);
          this.find('freeze');
          return false;
        }
        return true;
      case M.cocoa: {
        if (this.random() > 0.03) return true;
        const j = this.beside(x, y);
        const other = j < 0 ? M.air : this.cells[j]!;
        if (other === M.snow || other === M.ice) this.set(j, M.water);
        return true;
      }
      case M.marshmallow:
        if (heat > 0.3 && this.random() < heat * 0.012) {
          this.set(i, M.toasted);
          this.find('toast');
          this.noise('hiss');
          return false;
        }
        if (this.at(x, y + 1) === M.cocoa) this.find('float');
        return true;
      case M.toasted:
        if (heat > 0.75 && this.random() < 0.002) this.ignite(i);
        return true;
      case M.gingerbread:
        if (this.random() < 0.02 && this.aux[i] === 0 && (this.touches(x, y, M.water) || this.touches(x, y, M.cocoa))) {
          this.set(i, M.crumbs);
          this.find('soggy');
          return false;
        }
        return true;
      case M.kernel:
        if (heat > 0.22 && this.random() < heat * 0.02) {
          this.pop(i, x, y);
          return false;
        }
        return true;
      case M.seed: {
        const under = this.at(x, y + 1);
        if (this.shaking > 0 || (under !== M.snow && under !== M.felt && under !== M.crumbs)) return true;
        // Not on a snowflake that is still on its way down.
        if (!this.firm(x, y + 2)) return true;
        if (this.saplings.length >= SAPLINGS) return true;
        this.set(i, M.trunk);
        this.saplings.push({ x, y, size: 14 + Math.floor(this.random() * 22), height: 0 });
        return false;
      }
    }
    return true;
  }

  private touches(x: number, y: number, matter: number): boolean {
    return this.at(x, y - 1) === matter || this.at(x, y + 1) === matter || this.at(x - 1, y) === matter || this.at(x + 1, y) === matter;
  }

  /** A neighbouring cell at random, or -1 past the edge. */
  private beside(x: number, y: number): number {
    const turn = Math.floor(this.random() * 8);
    const nx = x + [-1, 0, 1, -1, 1, -1, 0, 1][turn]!;
    const ny = y + [-1, -1, -1, 0, 0, 1, 1, 1][turn]!;
    return this.inside(nx, ny) ? ny * WIDE + nx : -1;
  }

  /** What a flame does to whatever is next to it. */
  private burnBeside(x: number, y: number): void {
    for (let tries = 0; tries < 3; tries++) {
      const j = this.beside(x, y);
      if (j < 0) continue;
      const other = this.cells[j]!;
      if (other === M.kernel) {
        if (this.random() < 0.1) this.pop(j, j % WIDE, Math.floor(j / WIDE));
      } else if (this.random() < (NATURE[other]!.catches ?? 0)) this.ignite(j);
    }
  }

  /** Something burning. Water puts it out. */
  private smoulder(i: number, x: number, y: number, matter: number): void {
    for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1]] as const) {
      if (this.at(x + dx, y + dy) !== M.water) continue;
      this.put(x + dx, y + dy, M.steam, 90 + this.random() * 60);
      this.noise('hiss');
      if (this.random() < 0.6) {
        this.aux[i] = 0;
        return;
      }
    }
    // With no air it goes out, unless whatever is beside it keeps lighting it again.
    const airless = [this.at(x, y - 1), this.at(x, y + 1), this.at(x - 1, y), this.at(x + 1, y)].every((other) => kindOf(other) !== 'gas');
    if (airless && this.random() < 0.01) {
      this.aux[i] = 0;
      return;
    }
    if (burnsFor(matter) !== Infinity) {
      this.aux[i] = this.aux[i]! - 1;
      if (this.aux[i] === 0) {
        this.set(i, M.smoke, 60);
        return;
      }
    }
    this.burnBeside(x, y);
    if (this.random() < 0.13 && kindOf(this.at(x, y - 1)) === 'gas') this.put(x, y - 1, M.fire, 10 + this.random() * 16);
    if (this.random() < 0.0008) this.noise('crackle');
  }

  private swap(i: number, j: number): void {
    const { cells, aux, grain } = this;
    [cells[i], cells[j]] = [cells[j]!, cells[i]!];
    [aux[i], aux[j]] = [aux[j]!, aux[i]!];
    [grain[i], grain[j]] = [grain[j]!, grain[i]!];
    this.movedAt[i] = this.movedAt[j] = this.tick;
  }

  /** Move into a cell if it will give way. */
  private into(i: number, x: number, y: number, through: 'gas' | 'liquid'): boolean {
    if (!this.inside(x, y)) return false;
    const j = y * WIDE + x;
    const kind = kindOf(this.cells[j]!);
    if (kind !== 'gas' && kind !== through) return false;
    this.swap(i, j);
    return true;
  }

  private fall(i: number, x: number, y: number, matter: number, up: 1 | -1): void {
    const side = this.random() < 0.5 ? -1 : 1;
    const light = matter === M.snow || matter === M.popcorn;
    const floats = matter === M.marshmallow || matter === M.toasted || matter === M.popcorn || matter === M.snow;
    if (up === -1) {
      if (this.random() < 0.8) void (this.into(i, x + (this.random() < 0.3 ? side : 0), y - 1, 'gas') || this.into(i, x + side, y - 1, 'gas'));
      return;
    }
    if (floats && this.wet(x, y + 1)) {
      // Bob up when under, and drift about on top.
      if (this.wet(x, y - 1)) this.swap(i, i - WIDE);
      else if (this.random() < 0.03) this.into(i, x + side, y, 'gas');
      return;
    }
    if (light && kindOf(this.at(x, y + 1)) === 'gas') {
      const luck = this.random();
      if (luck < 0.4) return;
      if (luck < 0.52 && this.into(i, x + side, y + 1, 'gas')) return;
    }
    const through = floats || this.random() < 0.5 ? 'gas' : 'liquid';
    if (this.into(i, x, y + 1, through)) return;
    if (this.random() > (matter === M.snow ? 0.35 : 0.8)) return;
    if (kindOf(this.at(x + side, y)) === 'gas' || (through === 'liquid' && this.wet(x + side, y))) this.into(i, x + side, y + 1, through);
  }

  private flow(i: number, x: number, y: number, up: 1 | -1): void {
    const side = this.random() < 0.5 ? -1 : 1;
    if (this.into(i, x, y + up, 'gas')) return;
    // Round a corner, but not through a thin line that slopes.
    for (const way of [side, -side]) if (kindOf(this.at(x + way, y)) !== 'fixed' && this.into(i, x + way, y + up, 'gas')) return;
    // Run along until something is in the way.
    let reach = 0;
    while (reach < 5 && kindOf(this.at(x + side * (reach + 1), y)) === 'gas') reach++;
    if (reach > 0) this.into(i, x + side * reach, y, 'gas');
  }

  private rise(i: number, x: number, y: number): void {
    const side = Math.floor(this.random() * 3) - 1;
    if (this.inside(x + side, y - 1) && this.at(x + side, y - 1) === M.air) this.swap(i, i - WIDE + side);
  }

  private drift(i: number, x: number, y: number, matter: number): void {
    const left = this.aux[i]!;
    if (matter === M.steam && y < 5) {
      this.find('cloud');
      this.set(i, this.random() < 0.7 ? M.snow : M.air);
      return;
    }
    if (left <= 1) {
      this.set(i, matter === M.steam && this.random() < 0.5 ? M.snow : M.air);
      return;
    }
    // Steam that is on its way keeps going until it meets something.
    if (matter === M.smoke || kindOf(this.at(x, y - 1)) !== 'gas') this.aux[i] = left - 1;
    if (this.random() < 0.6) this.rise(i, x, y);
  }

  private pop(i: number, x: number, y: number): void {
    this.set(i, M.air);
    this.find('pop');
    this.noise('pop');
    this.throw({ kind: 'corn', x, y: y - 1, vx: (this.random() - 0.5) * 1.6, vy: -0.9 - this.random() * 1.3, life: 400, ink: 0xfff1bd });
  }

  throw(bit: Bit): void {
    if (this.bits.length < MOST_BITS) this.bits.push(bit);
  }

  /** The end of a rocket. */
  burst(x: number, y: number): void {
    this.find('rocket');
    this.noise('boom');
    const inks = SPARKS[Math.floor(this.random() * SPARKS.length)]!;
    const ring = this.random() < 0.4;
    for (let n = 0; n < 90; n++) {
      const angle = this.random() * Math.PI * 2;
      const speed = ring ? 0.75 + this.random() * 0.15 : this.random() ** 0.5 * 1.15;
      this.throw({ kind: 'spark', x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 0.15, life: 40 + this.random() * 45, ink: inks[n % 2]! });
    }
  }

  private fling(): void {
    for (const bit of this.bits) {
      bit.life--;
      const steps = Math.ceil(Math.max(Math.abs(bit.vx), Math.abs(bit.vy), 1));
      for (let s = 0; s < steps && bit.life > 0; s++) {
        const x = bit.x + bit.vx / steps;
        const y = bit.y + bit.vy / steps;
        const kind = kindOf(this.at(Math.round(x), Math.round(y)));
        if (kind === 'gas' || (kind === 'liquid' && bit.kind !== 'spark')) {
          bit.x = x;
          bit.y = y;
          if (kind === 'liquid') bit.life = 0;
        } else if (y < 0 && bit.kind !== 'spark') {
          // Off the lid.
          bit.vy = Math.abs(bit.vy) * 0.4;
          break;
        } else bit.life = 0;
      }
      if (bit.kind === 'spark') {
        bit.vx *= 0.96;
        bit.vy = bit.vy * 0.96 + 0.012;
      } else bit.vy += 0.045;
      if (bit.kind === 'ball' && bit.life > 0) {
        const hit = this.beings.find((being) => being !== bit.by && being.species !== 'rocket' && Math.abs(being.x - bit.x) < 2.5 && bit.y <= being.y && bit.y > being.y - being.tall);
        if (hit) {
          hit.splat(this);
          bit.life = 0;
        }
      }
      if (bit.life <= 0 && bit.kind !== 'spark') this.settle(bit);
    }
    this.bits = this.bits.filter(({ life }) => life > 0);
  }

  private settle(bit: Bit): void {
    const x = Math.round(bit.x);
    // Up to the surface, if it was under something.
    for (let y = Math.min(HIGH - 1, Math.round(bit.y)); y >= 0; y--) {
      if (!this.inside(x, y) || kindOf(this.at(x, y)) !== 'gas') continue;
      this.put(x, y, bit.kind === 'corn' ? M.popcorn : M.snow);
      return;
    }
  }

  private letItSnow(): void {
    if (this.snow > WIDE * HIGH * SNOWED_IN || this.random() > 0.3) return;
    const x = Math.floor(this.random() * WIDE);
    if (this.at(x, 0) === M.air) this.put(x, 0, M.snow);
  }

  private growTrees(): void {
    if (this.tick % 4 !== 0) return;
    for (const tree of this.saplings) {
      if (this.at(tree.x, tree.y) !== M.trunk) {
        tree.height = tree.size; // Cut down or burnt before it was done.
        continue;
      }
      tree.height++;
      if (tree.height % 5 === 0) this.noise('grow');
      this.raise(tree.x, tree.y, tree.size, tree.height);
      if (tree.height >= tree.size) this.find('tree');
    }
    this.saplings = this.saplings.filter(({ height, size }) => height < size);
  }

  /** Fill in a tree of this size, or as much of it as has grown, around whatever is in its way. */
  raise(x: number, y: number, size: number, height = size): void {
    const soft = (matter: number): boolean => kindOf(matter) === 'gas' || matter === M.snow || matter === M.water;
    for (let up = 0; up < height; up++) {
      const below = height - up;
      const bare = up < Math.min(3, size / 5);
      // Boughs in tiers, each wider than the one above.
      const left = size - up;
      const reach = bare ? 0 : Math.min(below - 1, Math.floor(left * 0.2 + (left % 6) * 0.55));
      for (let dx = -reach; dx <= reach; dx++) {
        const here = this.at(x + dx, y - up);
        if (dx === 0 && (below > 2 || bare)) {
          if (soft(here) || here === M.needles) this.put(x, y - up, M.trunk);
        } else if (soft(here)) this.put(x + dx, y - up, M.needles);
      }
    }
  }

  /** Pulses go along a string the way a crowd does a wave: each bulb rests before it can glow again. */
  private runLights(): void {
    const { cells, aux } = this;
    const wake: number[] = [];
    const pulse = this.tick % PULSE === 0;
    for (let y = 0; y < HIGH; y++) {
      for (let x = 0; x < WIDE; x++) {
        const i = y * WIDE + x;
        if (cells[i] !== M.lights || aux[i] !== 0) continue;
        look: for (let ny = Math.max(0, y - 1); ny <= Math.min(HIGH - 1, y + 1); ny++) {
          for (let nx = Math.max(0, x - 1); nx <= Math.min(WIDE - 1, x + 1); nx++) {
            const j = ny * WIDE + nx;
            if ((cells[j] === M.lights && aux[j] === BRIGHT) || (pulse && cells[j] === M.star)) {
              wake.push(i);
              break look;
            }
          }
        }
      }
    }
    for (let i = 0; i < cells.length; i++) if (cells[i] === M.lights && aux[i]! > 0) aux[i]!--;
    for (const i of wake) {
      aux[i] = BRIGHT;
      const x = i % WIDE;
      const y = Math.floor(i / WIDE);
      for (let ny = y - 1; ny <= y + 1; ny++) {
        for (let nx = x - 1; nx <= x + 1; nx++) {
          if (this.at(nx, ny) !== M.kernel || this.random() > 0.25) continue;
          this.pop(ny * WIDE + nx, nx, ny);
          this.find('fuse');
        }
      }
    }
    if (wake.length > 0) this.find('lights');
  }

  private spreadHeat(): void {
    const { cells, aux, heat, nextHeat, warmed } = this;
    warmed.fill(0);
    for (let i = 0; i < cells.length; i++) {
      const matter = cells[i]!;
      if (matter !== M.fire && matter !== M.cocoa && (aux[i] === 0 || burnsFor(matter) === 0)) continue;
      const patch = Math.floor(i / WIDE / PATCH) * PATCHES_WIDE + Math.floor((i % WIDE) / PATCH);
      if (matter !== M.cocoa) warmed[patch]! += 0.11;
      // Warm however much of it there is, but never hot enough to toast by.
      else if (heat[patch]! < 0.15) warmed[patch]! += 0.003;
    }
    for (let y = 0; y < PATCHES_HIGH; y++) {
      for (let x = 0; x < PATCHES_WIDE; x++) {
        const i = y * PATCHES_WIDE + x;
        const here = heat[i]!;
        const left = x > 0 ? heat[i - 1]! : 0;
        const right = x < PATCHES_WIDE - 1 ? heat[i + 1]! : 0;
        const above = y > 0 ? heat[i - PATCHES_WIDE]! : 0;
        const below = y < PATCHES_HIGH - 1 ? heat[i + PATCHES_WIDE]! : 0;
        const next = here * 0.6 + (left + right + above * 0.7 + below * 1.3) * 0.082 + warmed[i]!;
        nextHeat[i] = next < 0.004 ? 0 : Math.min(1.5, next);
      }
    }
    heat.set(nextHeat);
  }
}
