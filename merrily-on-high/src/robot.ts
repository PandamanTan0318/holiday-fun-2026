import type { Ball } from './physics';
import type { Game } from './rules';
import { MIDDLE, RIGHT } from './table';

/** How long it thinks ahead, in seconds. */
const AHEAD = 0.75;

/** What a flip is worth, going by the first thing worth hitting. */
function worth(game: Game, side: 0 | 1, wait: number): number {
  let value = 0;
  const lit = game.job;
  const world = game.world.fork();
  let flipped = false;
  world.ears = {
    hit(part) {
      if (!flipped || value) return;
      if (part.startsWith('bell')) value = lit === 'bells' ? 8 : 2;
      else if (part.startsWith('panel')) value = lit === 'panels' ? 8 : game.panels[Number(part[5])] ? 1 : 4;
    },
    cross(line, up) {
      if (!flipped) return;
      if (line === 'top') value = Math.max(value, lit === 'stairs' || game.last || game.merrily || !lit ? 9 : 5);
      else if (line === 'door') value = Math.max(value, lit ? 3 : 9);
      else if (up && line === 'leftLane') value = Math.max(value, lit === 'key' || lit === 'laps' ? 9 : 4);
      else if (up && line === 'rightLane') value = Math.max(value, lit === 'laps' ? 9 : 4);
    },
    gone: () => (value = -1),
    flip: () => undefined,
  };
  const step = 1 / 1000;
  for (let t = 0; t < wait; t += step) world.step(step);
  flipped = true;
  world.flippers[side].up = true;
  for (let t = 0; t < AHEAD && value >= 0; t += step) {
    if (t > 0.14) world.flippers[side].up = false;
    world.step(step);
  }
  return value;
}

/** Plays the table by itself: before a game starts, and in the tests. `skill` runs from 0 to 1. */
export class Robot {
  private hold = [0, 0];
  private due = 0;
  private pull = 0;

  constructor(private readonly skill: number, private readonly random: () => number) {}

  /** Call this about sixty times a second. */
  play(game: Game, seconds: number): void {
    const { world } = game;
    if (world.waiting() && (game.stage === 'waiting' || game.stage === 'playing')) {
      this.pull += seconds;
      if (this.pull > 0.8) {
        this.pull = 0;
        game.launch(this.random());
      }
    }
    for (const side of [0, 1] as const) {
      this.hold[side] = Math.max(0, this.hold[side]! - seconds);
      if (this.hold[side] === 0 && world.flippers[side].up) game.flip(side, false);
    }
    this.due -= seconds;
    if (this.due > 0) return;
    for (const ball of world.balls) {
      const side = ball.x < MIDDLE ? 0 : 1;
      if (this.hold[side]! > 0 || !this.near(ball)) continue;
      const now = worth(game, side, 0);
      // Flip if this is as good as it gets, or if there is no time left.
      const later = Math.max(worth(game, side, 0.03), worth(game, side, 0.06), worth(game, side, 0.1));
      if (now < 0 || (now < later && this.random() < 0.6 + this.skill * 0.4) || (now === 0 && ball.y < 798)) continue;
      // Nobody is this good. The rest of the time it is a bit early or a bit late.
      if (this.random() > this.skill) {
        this.due = 0.02 + this.random() * 0.09;
        if (this.random() < 0.5) continue;
      }
      this.hold[side] = 0.16;
      game.flip(side, true);
    }
  }
  private near(ball: Ball): boolean {
    return ball.wire === null && ball.x < RIGHT && ball.y > 735 && ball.y < 850 && ball.x > 120 && ball.x < 344 && ball.vy > -100;
  }
}
