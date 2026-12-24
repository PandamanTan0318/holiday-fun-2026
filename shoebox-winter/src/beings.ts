import { M } from './matter';
import type { World } from './world';

export type Species = 'folk' | 'penguin' | 'reindeer' | 'snowman' | 'rocket';
export type Mood = 'walk' | 'stand' | 'warm' | 'build' | 'drink' | 'sing' | 'aim';

const TALL: Record<Species, number> = { folk: 6, penguin: 5, reindeer: 8, snowman: 7, rocket: 6 };
const STROLL: Record<Species, number> = { folk: 0.14, penguin: 0.09, reindeer: 0.17, snowman: 0, rocket: 0 };
const GRAVITY = 0.07;
const FASTEST = 1.1;
/** Fast enough to call it skiing. */
const SKIING = 0.34;
/** Ticks that a mouthful of popcorn lasts. */
export const FLIGHT = 1100;
const BUILDING = 260;
const SNOWMEN = 6;

/** Somebody, or something, that lives in the box. Stands with its feet on row `y`. */
export class Being {
  vx = 0;
  vy = 0;
  facing: 1 | -1;
  mood: Mood = 'walk';
  /** Ticks left of the mood. */
  busy = 0;
  grounded = false;
  /** Caught in ice, up to the hat. */
  frozen = false;
  swimming = false;
  /** Ticks left of being covered in soot, or in snow. */
  sooty = 0;
  snowy = 0;
  /** Ticks left in the air, for a reindeer that has had its popcorn. */
  flying = 0;
  /** A rocket that has been lit, or how far a snowman has melted. */
  going = 0;
  gone = false;
  /** Total cells moved, which works the legs. */
  stride = 0;
  readonly tall: number;
  private bored = 0;
  /** Times it has swum up to a bank and not got out. */
  private tries = 0;

  /** `look`, from 0 to 1, picks the coat and hat. */
  constructor(readonly species: Species, public x: number, public y: number, readonly look: number) {
    this.tall = TALL[species];
    this.facing = look < 0.5 ? -1 : 1;
  }

  get skiing(): boolean {
    return this.species === 'folk' && Math.abs(this.vx) > SKIING && !this.skating;
  }
  skating = false;

  get sliding(): boolean {
    return this.species === 'penguin' && !this.swimming && Math.abs(this.vx) > 0.2;
  }

  toss(world: World): void {
    if (this.frozen) return;
    this.vy = -1.2 - world.random() * 0.8;
    this.vx = (world.random() - 0.5) * 1.6;
    this.grounded = false;
    this.settle('walk', 0);
  }

  /** Hit by a snowball. */
  splat(world: World): void {
    this.snowy = 160;
    world.noise('splat');
    if (this.species !== 'folk') return;
    world.find('snowball');
    if (!this.frozen) this.vy = -0.6;
  }

  private settle(mood: Mood, busy: number): void {
    this.mood = mood;
    this.busy = busy;
  }

  step(world: World): void {
    if (this.sooty > 0) this.sooty--;
    if (this.snowy > 0) this.snowy--;
    if (this.species === 'rocket') this.rocket(world);
    else if (this.species === 'snowman') this.snowman(world);
    else {
      this.checkIce(world);
      if (this.frozen) return;
      if (this.flying > 0) this.fly(world);
      else this.live(world);
    }
  }

  private checkIce(world: World): void {
    const x = Math.round(this.x);
    let ice = 0;
    for (let up = 0; up < this.tall; up++) for (const dx of [-1, 0, 1]) if (world.at(x + dx, this.foot - up) === M.ice) ice++;
    const share = ice / (this.tall * 3);
    if (!this.frozen && share > 0.45) {
      this.frozen = true;
      this.vx = this.vy = this.flying = 0;
      this.swimming = this.skating = false;
      this.settle('walk', 0);
      world.find('icecube');
    } else if (this.frozen && share < 0.2) this.frozen = false;
  }

  private get foot(): number {
    return Math.round(this.y);
  }

  private live(world: World): void {
    const x = Math.round(this.x);
    this.swimming = world.wet(x, this.foot - 1);
    this.scorch(world, x);
    if (this.swimming) {
      this.swim(world, x);
      return;
    }
    this.climbOut(world, x);
    this.grounded = this.vy >= 0 && world.firm(x, this.foot + 1);
    if (!this.grounded) {
      this.skating = false;
      this.drop(world);
      return;
    }
    this.vy = 0;
    this.y = this.foot;
    if (this.busy > 0) this.busy--;
    else if (this.mood !== 'walk') this.finish(world, x);
    if (this.mood === 'walk') this.decide(world, x);
    this.travel(world);
  }

  /** Buried, or built over: work up to the surface, whatever is on top. */
  private climbOut(world: World, x: number): void {
    if (!world.firm(x, this.foot) && !world.firm(x, this.foot - 1)) return;
    if (this.foot >= this.tall) this.y = this.foot - 1;
  }

  /** Touching fire hurts nobody here, but nobody stays. */
  private scorch(world: World, x: number): void {
    if (this.sooty > 200) return;
    for (let up = 0; up < this.tall; up++) {
      if (!world.alight(x, this.foot - up)) continue;
      this.sooty = 260;
      this.vy = -1;
      this.facing = this.facing === 1 ? -1 : 1;
      this.vx = this.facing * 0.5;
      this.settle('walk', 0);
      world.noise('hop');
      return;
    }
  }

  private swim(world: World, x: number): void {
    const deep = world.wet(x, this.foot - this.tall + 1);
    if (this.species === 'penguin') {
      world.find('swim');
      if (world.random() < 0.012) this.facing = this.facing === 1 ? -1 : 1;
      this.vx = this.facing * 0.32;
      this.vy = Math.sin(this.bored++ * 0.045) * 0.22 - (deep ? 0 : -0.05);
    } else {
      this.vx = this.facing * 0.1;
      this.vy = deep ? -0.25 : 0.04;
    }
    this.settle('walk', 0);
    const nx = Math.round(this.x + this.vx);
    if (world.firm(nx, this.foot - 1)) {
      // A bank low enough to climb, or back the other way.
      // Everybody tries harder each time, so that nobody is stuck in a mug for good.
      let up = 2;
      while (up < 3 + this.tries && up <= this.foot && world.firm(nx, this.foot - up)) up++;
      if (!world.firm(nx, this.foot - up) && !deep) {
        this.y -= up;
        this.x += this.vx;
        this.tries = 0;
      } else {
        this.facing = this.facing === 1 ? -1 : 1;
        this.tries++;
      }
    } else this.x += this.vx;
    const ny = Math.round(this.y + this.vy);
    if (!world.firm(x, ny) || this.vy < 0) this.y += this.vy;
    this.stride += Math.abs(this.vx);
    this.keepIn();
  }

  private drop(world: World): void {
    this.vy = Math.min(1.6, this.vy + GRAVITY);
    const steps = Math.ceil(Math.max(Math.abs(this.vy), Math.abs(this.vx), 1));
    for (let s = 0; s < steps; s++) {
      const x = this.x + this.vx / steps;
      if (world.firm(Math.round(x), this.foot - 1) || world.firm(Math.round(x), this.foot - 3)) this.vx *= -0.3;
      else this.x = x;
      const y = this.y + this.vy / steps;
      const column = Math.round(this.x);
      if (this.vy < 0 && world.firm(column, Math.round(y) - this.tall + 1)) this.vy = 0;
      else if (this.vy > 0 && world.firm(column, Math.round(y))) {
        this.y = Math.round(y) - 1;
        break;
      } else this.y = y;
    }
    this.keepIn();
  }

  private keepIn(): void {
    if (this.x < 1 || this.x > 190) {
      this.x = Math.max(1, Math.min(190, this.x));
      this.facing = this.x < 50 ? 1 : -1;
      this.vx = this.facing * Math.abs(this.vx) * 0.5;
    }
    this.y = Math.max(this.tall - 1, Math.min(127, this.y));
  }

  /** One row on, following the ground: over bumps, down slopes, and off the end of anything fast enough. */
  private travel(world: World): void {
    const x = Math.round(this.x);
    const under = world.at(x, this.foot + 1);
    const busy = this.mood !== 'walk';
    this.skating = this.species === 'folk' && under === M.ice;
    const slippery = under === M.ice ? 0.012 : under === M.snow ? 0.045 : 0.2;
    const stroll = busy ? 0 : STROLL[this.species] * (under === M.ice ? 3.4 : 1);
    const wanted = this.facing * stroll;
    if (Math.abs(this.vx) < Math.abs(wanted) || busy) this.vx += (wanted - this.vx) * (busy ? 0.15 : 0.1);
    else this.vx += (wanted - this.vx) * slippery;

    const from = x;
    this.x += this.vx;
    this.stride += Math.abs(this.vx);
    const to = Math.round(this.x);
    if (to === from) return;
    const way = to > from ? 1 : -1;
    // How far up or down the next step is.
    let up = 0;
    while (up <= 4 && world.firm(to, this.foot - up)) up++;
    if (up > 3 || !this.headroom(world, to, this.foot - up)) {
      this.x = from;
      this.vx = -this.vx * 0.3;
      this.facing = way === 1 ? -1 : 1;
      return;
    }
    if (up > 0) {
      this.y -= up;
      this.vx *= 1 - 0.12 * up;
      return;
    }
    let down = 0;
    while (down < 9 && !world.firm(to, this.foot + 1 + down)) down++;
    if (down === 0) return;
    const fast = Math.abs(this.vx) > SKIING;
    if (down <= 3) {
      this.y += down;
      if (under === M.snow || under === M.ice) this.vx = Math.max(-FASTEST, Math.min(FASTEST, this.vx + way * 0.085 * down));
      if (this.skiing) world.find('ski');
      return;
    }
    if (fast) {
      this.vy = -0.55;
      this.grounded = false;
    } else if (down >= 9 && world.random() < 0.8) {
      this.x = from;
      this.facing = way === 1 ? -1 : 1;
      this.vx = 0;
    }
  }

  private headroom(world: World, x: number, foot: number): boolean {
    for (let up = 1; up < this.tall - 1; up++) if (world.firm(x, foot - up) && world.at(x, foot - up) !== M.snow) return false;
    return true;
  }

  private decide(world: World, x: number): void {
    if (this.skating && Math.abs(this.vx) > 0.2) world.find('skate');
    if (this.sliding) world.find('slide');
    if (this.species === 'reindeer') {
      this.graze(world, x);
    }
    // Look where there is something to look at, but not on every tick.
    if (Math.abs(this.vx) > 0.25 || world.random() > 0.04) return;
    const heat = world.heatAt(x, this.foot - 2);
    if (heat > 0.5) {
      this.facing = world.heatAt(x + 6, this.foot - 2) > world.heatAt(x - 6, this.foot - 2) ? -1 : 1;
      return;
    }
    if (this.species !== 'folk') {
      if (world.random() < 0.12) this.settle('stand', 60 + world.random() * 160);
      else if (world.random() < 0.06) this.facing = this.facing === 1 ? -1 : 1;
      return;
    }
    if (heat > 0.05 && world.random() < 0.6) {
      this.facing = world.heatAt(x + 6, this.foot - 2) > world.heatAt(x - 6, this.foot - 2) ? 1 : -1;
      this.settle('warm', 200 + world.random() * 260);
      return;
    }
    if (this.sip(world, x) || this.carol(world, x) || this.aim(world, x)) return;
    const luck = world.random();
    if (luck < 0.05 && this.canBuild(world, x)) this.settle('build', BUILDING);
    else if (luck < 0.11) this.settle('stand', 50 + world.random() * 120);
    else if (luck < 0.15) this.facing = this.facing === 1 ? -1 : 1;
  }

  /** What a mood was for. */
  private finish(world: World, x: number): void {
    const was = this.mood;
    this.settle('walk', 0);
    if (was === 'build' && this.canBuild(world, x)) {
      const man = world.add('snowman', x + this.facing * 5, this.foot - 1);
      if (man) {
        man.facing = this.facing === 1 ? -1 : 1;
        world.find('snowman');
        world.noise('chime');
      }
      this.facing = this.facing === 1 ? -1 : 1;
    }
    if (was === 'aim') {
      const foe = this.foe(world);
      if (!foe) return;
      const far = foe.x - this.x;
      const flight = Math.max(10, Math.abs(far) / 0.9);
      // As hard as it takes to come down on them again.
      const vy = (foe.y - 3 - (this.y - 5)) / flight - 0.0225 * flight;
      world.throw({ kind: 'ball', x: this.x + this.facing * 2, y: this.y - 5, vx: far / flight, vy, life: 200, ink: 0xffffff, by: this });
      world.noise('hop');
    }
  }

  private canBuild(world: World, x: number): boolean {
    const men = world.beings.filter(({ species }) => species === 'snowman');
    if (men.length >= SNOWMEN || men.some((man) => Math.abs(man.x - x) < 24)) return false;
    for (let dx = 0; dx <= 7; dx++) {
      for (let down = 1; down <= 3; down++) if (world.at(x + dx * this.facing, this.foot + 1 + down) !== M.snow) return false;
      if (world.firm(x + dx * this.facing, this.foot - 2)) return false;
    }
    return true;
  }

  private sip(world: World, x: number): boolean {
    for (let dx = 1; dx <= 4; dx++) {
      for (let dy = -1; dy <= 5; dy++) {
        for (const way of [this.facing, -this.facing]) {
          if (world.at(x + dx * way, this.foot + dy) !== M.cocoa) continue;
          world.put(x + dx * way, this.foot + dy, M.air);
          this.facing = way === 1 ? 1 : -1;
          this.settle('drink', 150);
          world.find('drink');
          world.noise('slurp');
          return true;
        }
      }
    }
    return false;
  }

  private carol(world: World, x: number): boolean {
    let star = 0;
    for (let y = this.foot - 34; y < this.foot + 4 && !star; y += 1) for (let sx = x - 22; sx <= x + 22; sx += 2) if (world.inside(sx, y) && world.at(sx, y) === M.star) star = sx;
    if (!star) return false;
    const choir = world.beings.filter((other) => other.species === 'folk' && !other.frozen && other.grounded && Math.abs(other.x - star) < 24 && Math.abs(other.y - this.y) < 16);
    if (choir.length < 3 || world.random() > 0.35) return false;
    for (const singer of choir) singer.settle('sing', 420);
    world.find('sing');
    world.noise('sing');
    return true;
  }

  private foe(world: World): Being | undefined {
    return world.beings.find((other) => other !== this && other.species === 'folk' && !other.frozen && Math.sign(other.x - this.x) === this.facing && Math.abs(other.x - this.x) > 9 && Math.abs(other.x - this.x) < 38 && Math.abs(other.y - this.y) < 7);
  }

  private aim(world: World, x: number): boolean {
    if (world.at(x, this.foot + 1) !== M.snow || world.random() > 0.16 || !this.foe(world)) return false;
    this.settle('aim', 34);
    return true;
  }

  private graze(world: World, x: number): void {
    for (const dx of [0, 1, 2, 3]) {
      for (const dy of [-2, -1, 0, 1, 2]) {
        const place = x + dx * this.facing;
        if (world.at(place, this.foot + dy) !== M.popcorn) continue;
        world.put(place, this.foot + dy, M.air);
        this.flying = FLIGHT;
        this.vy = -0.4;
        this.vx = this.facing * 0.4;
        world.find('fly');
        world.noise('bell');
        return;
      }
    }
  }

  private fly(world: World): void {
    this.flying--;
    this.grounded = false;
    this.swimming = false;
    const cruise = 26 + this.look * 26 + Math.sin(this.flying * 0.03) * 6;
    this.vx += (this.facing * 0.65 - this.vx) * 0.03;
    this.vy += ((cruise - this.y) * 0.02 - this.vy) * 0.05;
    const nx = this.x + this.vx;
    if (this.facing === 1 ? nx > 185 : nx < 6) {
      this.facing = this.facing === 1 ? -1 : 1;
    } else if (world.firm(Math.round(nx) + this.facing * 3, this.foot - 3)) {
      // Not on every tick, or it would only shiver where there is no room.
      if (this.flying % 12 === 0) this.facing = this.facing === 1 ? -1 : 1;
      this.vx = this.facing * 0.2;
    } else this.x = nx;
    if (!world.firm(Math.round(this.x), Math.round(this.y + this.vy))) this.y += this.vy;
    else this.y -= 0.5;
    this.stride += 0.35;
    if (this.flying % 3 === 0) world.throw({ kind: 'spark', x: this.x - this.facing * 4, y: this.y - 2, vx: -this.vx * 0.2, vy: 0.05, life: 30 + world.random() * 20, ink: 0xffe28a });
    this.keepIn();
  }

  private snowman(world: World): void {
    const x = Math.round(this.x);
    if (this.vy < 0 || !world.firm(x, this.foot + 1)) this.drop(world);
    else {
      this.vx = this.vy = 0;
      if (world.firm(x, this.foot) && this.foot >= this.tall) this.y = this.foot - 1;
    }
    if (world.heatAt(x, this.foot - 3) > 0.1 || world.heatAt(x, this.foot) > 0.1) this.going++;
    if (this.going < 160) return;
    this.gone = true;
    world.find('puddle');
    for (let up = 0; up < 4; up++) for (const dx of [-1, 0, 1]) if (!world.firm(x + dx, this.foot - up)) world.put(x + dx, this.foot - up, M.water);
  }

  private rocket(world: World): void {
    const x = Math.round(this.x);
    if (this.going === 0) {
      if (this.vy < 0 || !world.firm(x, this.foot + 1)) this.drop(world);
      else {
        this.vx = this.vy = 0;
        if (world.firm(x, this.foot) && this.foot >= this.tall) this.y = this.foot - 1;
      }
      const spark = this.fuse(world, x);
      if (!spark) return;
      if (spark === 'lights') world.find('fuse');
      this.going = 1;
      this.vx = this.vy = 0;
      world.noise('whoosh');
      return;
    }
    this.going++;
    if (this.going < 26) {
      if (this.going % 2 === 0) this.trail(world);
      return;
    }
    this.vy = Math.max(-1.7, this.vy - 0.09);
    this.x += Math.sin(this.going * 0.3 + this.look * 6) * 0.12;
    this.y += this.vy;
    this.trail(world);
    const top = this.foot - this.tall;
    if (top > 14 + this.look * 26 && !world.firm(Math.round(this.x), top)) return;
    this.gone = true;
    world.burst(this.x, Math.max(2, top));
  }

  private trail(world: World): void {
    world.throw({ kind: 'spark', x: this.x, y: this.y + 1, vx: (world.random() - 0.5) * 0.3, vy: 0.3 + world.random() * 0.4, life: 12 + world.random() * 16, ink: 0xffb347 });
  }

  /** Whatever is lighting it, if anything is. */
  private fuse(world: World, x: number): 'fire' | 'lights' | null {
    if (world.heatAt(x, this.foot) > 0.45) return 'fire';
    for (let up = -1; up < this.tall; up++) {
      for (let dx = -2; dx <= 2; dx++) {
        if (world.alight(x + dx, this.foot - up)) return 'fire';
        if (world.glowing(x + dx, this.foot - up)) return 'lights';
      }
    }
    return null;
  }
}
