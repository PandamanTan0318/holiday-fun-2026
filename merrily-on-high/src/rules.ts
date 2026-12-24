import { dice, HELP, SLOPE, World, type Ball, type Line, type Slope } from './physics';
import { BALL, type Part, type Spot } from './table';
import { FLOORS, wanted } from './tower';

export const BALLS = 3;
export const POINTS = { bell: 100, sling: 10, panel: 500, word: 5000, high: 300, highs: 3000, lap: 1000, key: 100, stairs: 2000, door: 1500, bat: 2500, jackpot: 10_000, note: 1000, floor: 15_000, clapper: 100_000, mouse: 500 } as const;
/** The bonus at the end of a ball, for each thing worth counting. */
const BONUS = 500;
const SAVED_FOR = 14;
/** Seconds between good shots that still count as one after another. */
const RUN_ON = 6;
const TILT = 2.6;

export type News =
  | { kind: 'score'; points: number }
  | { kind: 'bell'; bell: number; ball: Spot }
  | { kind: 'sling' | 'panel' | 'word' | 'high' | 'mouse'; which: number }
  | { kind: 'thud'; hard: number }
  | { kind: 'flip' | 'highs' | 'door' | 'out' | 'stairs' | 'lap' | 'key' | 'landing' | 'launch' | 'saved' | 'tilt' | 'nudge' | 'merrily' | 'merrilyOver' | 'extra' | 'clapper' | 'over' | 'ready' }
  | { kind: 'jackpot' | 'run'; points: number }
  | { kind: 'bat'; which: number }
  | { kind: 'note'; note: number }
  | { kind: 'floor' | 'fixed'; floor: number }
  | { kind: 'bonus'; points: number; times: number };

export interface Bat extends Spot {
  readonly home: Spot;
  phase: number;
  sorted: boolean;
}
export type Stage = 'waiting' | 'playing' | 'bonus' | 'over';

/** One game: the score, the lamps, and which floor of the tower is being put right. */
export class Game {
  readonly world: World;
  score = 0;
  /** Which ball it is, from 1. */
  ball = 1;
  stage: Stage = 'waiting';
  time = 0;

  /** Which letters are lit. */
  panels: boolean[] = Array<boolean>(8).fill(false);
  high: boolean[] = [false, false, false, false];
  times = 1;
  /** Worth counting at the end of the ball. */
  counted = 0;
  /** The mouse on the left and the cat on the right, who throw a lost ball back. */
  helpers: [boolean, boolean] = [true, true];
  /** Seconds left in which a lost ball comes straight back. */
  safe = 0;
  again = false;
  private hadExtra = false;

  /** Whether the floor's job has been asked for yet. */
  asked = false;
  done = 0;
  bats: Bat[] = [];
  /** More than one ball because DING and DONG are both spelt. */
  merrily = false;
  tilted = false;
  private shaken = 0;
  private lastGood = -99;
  private run = 0;
  private toServe = 0;
  private serveIn = 0;
  private pause = 0;
  /** What has happened since anybody last looked. */
  news: News[] = [];
  private readonly random: () => number;

  constructor(
    public floor = 0,
    public year = 0,
    slope: Slope = 'proper',
    seed = 1,
  ) {
    this.random = dice(seed);
    this.world = new World({ hit: (part, hard, ball) => this.hit(part, hard, ball), cross: (line, up, speed, ball) => this.cross(line, up, speed, ball), gone: () => this.gone(), flip: () => undefined }, this.random);
    this.world.slope = SLOPE[slope];
    this.world.help = HELP[slope];
    this.world.add();
  }

  private say(news: News): void {
    this.news.push(news);
  }
  private give(points: number): void {
    if (this.tilted || this.stage === 'over') return;
    this.score += points;
    this.say({ kind: 'score', points });
  }
  get job() {
    return this.asked ? FLOORS[this.floor]!.job : null;
  }
  get want(): number {
    return wanted(this.floor, this.year);
  }
  /** Every note is sung, and only the stairs are left. */
  get last(): boolean {
    return this.job === 'gloria' && this.done >= this.want;
  }

  flip(side: 0 | 1, up: boolean): void {
    const flipper = this.world.flippers[side];
    if (this.tilted || this.stage === 'over') up = false;
    if (flipper.up === up) return;
    flipper.up = up;
    if (!up) return;
    this.say({ kind: 'flip' });
    // Lit letters move along with the flippers.
    if (side) this.high.unshift(this.high.pop()!);
    else this.high.push(this.high.shift()!);
  }
  /** Let go of the plunger. `pull` is from 0 to 1. */
  launch(pull: number): boolean {
    const ball = this.world.waiting();
    if (!ball || this.stage === 'over' || this.stage === 'bonus') return false;
    ball.vy = -(1200 + 820 * Math.min(1, Math.max(0, pull))) * Math.sqrt(this.world.slope / SLOPE.proper);
    ball.y -= 2;
    if (this.stage === 'waiting') {
      this.stage = 'playing';
      this.safe = SAVED_FOR;
    }
    this.say({ kind: 'launch' });
    return true;
  }
  nudge(): void {
    // With no ball on the table there is nothing to nudge, and tilting then would cancel the one on its way.
    if (this.stage !== 'playing' || this.tilted || this.world.balls.length === 0) return;
    this.world.nudge((this.random() < 0.5 ? -1 : 1) * (60 + this.random() * 50), 110);
    this.shaken += 1;
    this.say({ kind: 'nudge' });
    if (this.shaken <= TILT) return;
    this.tilted = true;
    this.safe = 0;
    this.toServe = 0;
    this.merrily = false;
    this.world.flippers[0].up = this.world.flippers[1].up = false;
    this.say({ kind: 'tilt' });
  }

  /** One step of the clock, a thousandth of a second at a time inside. */
  advance(steps: number): void {
    for (let i = 0; i < steps; i++) {
      this.time += 0.001;
      if (this.stage === 'bonus') {
        this.pause -= 0.001;
        if (this.pause <= 0) this.next();
        continue;
      }
      if (this.stage === 'over') return;
      this.world.step();
      this.shaken = Math.max(0, this.shaken - 0.0004);
      if (this.stage === 'playing' && !this.world.waiting()) this.safe = Math.max(0, this.safe - 0.001);
      this.flutter();
      this.serve();
    }
  }

  /** Balls that come without being asked for launch themselves. */
  private serve(): void {
    if (this.toServe === 0) return;
    this.serveIn -= 0.001;
    if (this.serveIn > 0) return;
    if (this.world.balls.some((ball) => ball.x > 452)) return;
    this.world.add();
    this.launch(0.35 + this.random() * 0.6);
    this.toServe--;
    this.serveIn = 0.9;
  }
  private queue(balls: number): void {
    this.toServe += balls;
    this.serveIn = Math.max(this.serveIn, 0.6);
  }
  /** Balls on the table or on their way to it. */
  get inPlay(): number {
    return this.world.balls.length + this.toServe;
  }

  private flutter(): void {
    if (this.job !== 'bats') return;
    for (const [i, bat] of this.bats.entries()) {
      bat.phase += 0.001;
      const mutable = bat as { x: number; y: number };
      mutable.x = bat.home.x + Math.sin(bat.phase * 0.9 + i * 2) * 30;
      mutable.y = bat.home.y + Math.sin(bat.phase * 1.7 + i) * 14;
      if (bat.sorted) continue;
      for (const ball of this.world.balls) {
        if (ball.wire !== null || ball.held > 0 || Math.hypot(ball.x - bat.x, ball.y - bat.y) > BALL + 19) continue;
        bat.sorted = true;
        // Just enough of a knock to feel.
        ball.vx *= 0.85;
        ball.vy *= 0.85;
        this.say({ kind: 'bat', which: i });
        this.give(POINTS.bat);
        this.progress('bats', 1);
        break;
      }
    }
  }

  private hit(part: Part, hard: number, ball: Ball): void {
    if (this.tilted) return;
    if (part.startsWith('bell')) {
      const bell = Number(part[4]);
      this.say({ kind: 'bell', bell, ball: { x: ball.x, y: ball.y } });
      this.give(POINTS.bell * (this.job === 'bells' ? 5 : 1));
      this.progress('bells', 1);
      this.sing();
    } else if (part.startsWith('sling')) {
      if (hard < 70) return;
      this.say({ kind: 'sling', which: Number(part[5]) });
      this.give(POINTS.sling);
      this.sing();
    } else if (part.startsWith('panel')) {
      if (hard < 60) return;
      this.panel(Number(part[5]));
    } else if (hard > 160) this.say({ kind: 'thud', hard });
  }

  private panel(which: number): void {
    const fresh = !this.panels[which];
    this.panels[which] = true;
    this.say({ kind: 'panel', which });
    this.give(fresh ? POINTS.panel : POINTS.panel / 5);
    if (fresh) this.counted++;
    this.progress('panels', 1);
    this.sing();
    const word = which < 4 ? 0 : 1;
    const spelt = (side: number) => this.panels.slice(side * 4, side * 4 + 4).every(Boolean);
    if (!fresh || !spelt(word)) return;
    this.say({ kind: 'word', which: word });
    this.give(POINTS.word);
    this.helpers[word] = true;
    if (spelt(1 - word) && !this.merrily && this.job !== 'gloria') this.startMerrily();
    else if (spelt(1 - word)) this.panels.fill(false);
  }
  private startMerrily(): void {
    this.merrily = true;
    this.panels.fill(false);
    this.safe = Math.max(this.safe, 12);
    this.queue(2);
    this.say({ kind: 'merrily' });
  }

  private cross(line: Line, up: boolean, speed: number, ball: Ball): void {
    if (this.tilted) return;
    if (line.startsWith('high')) {
      if (up) return;
      const lane = Number(line[4]);
      const fresh = !this.high[lane];
      this.high[lane] = true;
      this.say({ kind: 'high', which: lane });
      this.give(POINTS.high);
      if (fresh) this.counted++;
      this.sing();
      if (!this.high.every(Boolean)) return;
      this.high.fill(false);
      this.times = Math.min(5, this.times + 1);
      this.say({ kind: 'highs' });
      this.give(POINTS.highs);
      if (this.times === 3 && !this.hadExtra) {
        this.hadExtra = true;
        this.again = true;
        this.say({ kind: 'extra' });
      }
    } else if (line === 'key') {
      const turns = Math.max(1, Math.min(14, Math.round(speed / 110)));
      this.say({ kind: 'key' });
      this.give(POINTS.key * turns);
      this.progress('key', turns);
    } else if (line === 'leftLane' || line === 'rightLane') {
      if (!up) return;
      this.say({ kind: 'lap' });
      this.good(POINTS.lap);
      this.progress('laps', 1);
      this.sing();
    } else if (line === 'stairs') this.say({ kind: 'stairs' });
    else if (line === 'top') this.landing();
    else if (line === 'door') {
      this.say({ kind: 'door' });
      this.good(POINTS.door);
      this.sing();
      this.ask();
    } else if (line === 'leftOut' || line === 'rightOut') {
      const side = line === 'leftOut' ? 0 : 1;
      if (up || !this.helpers[side]) return;
      this.helpers[side] = false;
      ball.vx = side ? -40 : 40;
      ball.vy = -1500 * Math.sqrt(this.world.slope / SLOPE.proper);
      this.say({ kind: 'mouse', which: side });
      this.give(POINTS.mouse);
    }
  }
  private landing(): void {
    this.say({ kind: 'landing' });
    this.good(POINTS.stairs);
    if (this.last) {
      this.hangClapper();
      return;
    }
    if (this.merrily) {
      const points = POINTS.jackpot * this.times;
      this.say({ kind: 'jackpot', points });
      this.give(points);
    }
    const asked = this.asked;
    this.ask();
    if (asked) this.progress('stairs', 1);
    this.sing();
  }
  /** A shot worth making. Several in a row are worth more each time. */
  private good(points: number): void {
    this.counted++;
    this.run = this.time - this.lastGood < RUN_ON ? this.run + 1 : 1;
    this.lastGood = this.time;
    this.give(points);
    if (this.run < 2) return;
    const extra = 1000 * Math.min(10, this.run);
    this.say({ kind: 'run', points: extra });
    this.give(extra);
  }

  /** Find out what is wrong on this floor. */
  private ask(): void {
    if (this.asked) return;
    this.asked = true;
    this.done = 0;
    if (this.job === 'bats')
      this.bats = [{ x: 120, y: 500 }, { x: 232, y: 455 }, { x: 344, y: 500 }, { x: 232, y: 560 }].map((home, i) => ({ ...home, home, phase: i, sorted: false }));
    this.say({ kind: 'floor', floor: this.floor });
    if (this.job !== 'gloria') return;
    this.safe = Math.max(this.safe, 14);
    if (this.inPlay < 2) this.queue(1);
  }
  private progress(job: string, by: number): void {
    if (this.job !== job || this.job === 'gloria' || this.stage !== 'playing') return;
    this.done = Math.min(this.want, this.done + by);
    if (this.done < this.want) return;
    const floor = this.floor;
    this.asked = false;
    this.done = 0;
    this.bats = [];
    this.floor++;
    this.say({ kind: 'fixed', floor });
    this.give(POINTS.floor * (floor + 1));
    this.counted += 5;
  }
  /** In the belfry, whatever is hit sings the next note. */
  private sing(): void {
    if (this.job !== 'gloria' || this.last || this.stage !== 'playing') return;
    this.say({ kind: 'note', note: this.done });
    this.done++;
    this.give(POINTS.note);
    if (this.last) this.say({ kind: 'ready' });
  }
  private hangClapper(): void {
    this.say({ kind: 'clapper' });
    this.give(POINTS.clapper * (this.year + 1));
    this.year++;
    this.floor = 0;
    this.asked = false;
    this.done = 0;
    this.counted += 10;
  }

  private gone(): void {
    if (this.safe > 0 && !this.tilted) {
      this.queue(1);
      this.say({ kind: 'saved' });
      return;
    }
    if (this.merrily && this.inPlay < 2) {
      this.merrily = false;
      this.say({ kind: 'merrilyOver' });
    }
    if (this.inPlay > 0) return;
    this.stage = 'bonus';
    this.world.flippers[0].up = this.world.flippers[1].up = false;
    this.say({ kind: 'out' });
    if (this.tilted) {
      this.pause = 1.6;
      return;
    }
    const points = BONUS * this.counted * this.times;
    this.say({ kind: 'bonus', points, times: this.times });
    this.give(points);
    this.pause = 2.6;
  }
  private next(): void {
    this.tilted = false;
    this.shaken = 0;
    this.safe = 0;
    this.counted = 0;
    this.times = 1;
    this.run = 0;
    this.high.fill(false);
    if (this.again) this.again = false;
    else if (this.ball === BALLS) {
      this.stage = 'over';
      this.say({ kind: 'over' });
      return;
    } else this.ball++;
    this.helpers = [true, true];
    this.stage = 'waiting';
    this.world.add();
  }
}
