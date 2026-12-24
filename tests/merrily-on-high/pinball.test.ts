import { describe, expect, it } from 'vitest';
import { dice, SLOPE, World, type Ears } from '../../merrily-on-high/src/physics';
import { Robot } from '../../merrily-on-high/src/robot';
import { Game, type News } from '../../merrily-on-high/src/rules';
import { deserves, EMPTY, initials, join, LINES, readTower } from '../../merrily-on-high/src/store';
import { mirror, WIDE } from '../../merrily-on-high/src/table';
import { BELFRY, FLOORS, wanted } from '../../merrily-on-high/src/tower';
import { GLORIA } from '../../merrily-on-high/src/tune';

/** Everything that one flip can hit first, for a ball that rolls down to the flipper. */
function shots(slope: keyof typeof SLOPE, side: 0 | 1): Set<string> {
  const found = new Set<string>();
  for (let wait = 660; wait < 1100; wait += 4) {
    let first = '';
    let live = false;
    const ears: Ears = {
      hit: (part) => { if (live && part !== 'wall' && part !== 'rubber') first ||= part; },
      cross: (line, up) => { if (live && up && line !== 'key') first ||= line; },
      gone: () => (first ||= 'gone'),
      flip: () => undefined,
    };
    const world = new World(ears, () => 0.5);
    world.slope = SLOPE[slope];
    world.add(side ? mirror(69) : 69, 660, 0, 150);
    for (let i = 0; i < wait; i++) world.step();
    if (world.balls.length === 0) break;
    live = true;
    world.flippers[side].up = true;
    for (let i = 0; i < 1500 && !first; i++) world.step();
    found.add(first);
  }
  return found;
}

describe('the table', () => {
  it.each(['proper', 'gentle'] as const)('has a flip for every shot on the %s slope', (slope) => {
    const left = shots(slope, 0);
    const right = shots(slope, 1);
    for (const shot of ['stairs', 'door', 'rightLane', 'bell0', 'bell1', 'bell2']) expect(left, `left flipper, ${shot}`).toContain(shot);
    for (const shot of ['stairs', 'door', 'leftLane', 'bell0', 'bell1', 'bell2']) expect(right, `right flipper, ${shot}`).toContain(shot);
    expect([...left].filter((shot) => /panel[4-7]/.test(shot)).length).toBeGreaterThan(1);
    expect([...right].filter((shot) => /panel[0-3]/.test(shot)).length).toBeGreaterThan(1);
  });

  it.each(['proper', 'gentle'] as const)('gets a ball out of the lane however weakly it is launched, %s', (slope) => {
    for (const pull of [0, 0.2, 0.4, 0.6, 0.8, 1]) {
      const game = new Game(0, 0, slope, 3);
      game.advance(100);
      expect(game.launch(pull)).toBe(true);
      game.advance(2500);
      expect(game.world.balls.every((ball) => ball.x < 452), `pull ${pull}`).toBe(true);
    }
  });

  it('keeps five balls on the table, whatever the flippers do', () => {
    const random = dice(8);
    const world = new World(undefined, random);
    for (let i = 0; i < 60_000; i++) {
      if (i % 400 === 0 && world.balls.length < 5) world.add(180 + random() * 140, 100, 0, 0);
      if (i % 90 === 0) for (const flipper of world.flippers) flipper.up = random() < 0.5;
      world.step();
      for (const { x, y } of world.balls) if (!(x > 0 && x < WIDE && y > 0 && y < 900)) throw new Error(`ball at ${x}, ${y}`);
    }
  });
});

/** Play to the end, and say what happened. */
function play(game: Game, skill: number, seed: number, minutes = 25): News[] {
  const robot = new Robot(skill, dice(seed));
  const news: News[] = [];
  for (let i = 0; i < minutes * 3600 && game.stage !== 'over'; i++) {
    robot.play(game, 1 / 60);
    game.advance(i % 3 ? 17 : 16);
    news.push(...game.news);
    game.news = [];
  }
  return news;
}

describe('a game', () => {
  it('ends after three balls, and lasts about as long as it should', () => {
    const times: number[] = [];
    for (let seed = 1; seed <= 8; seed++) {
      const game = new Game(0, 0, 'proper', seed);
      play(game, 0.3, seed + 40);
      expect(game.stage).toBe('over');
      expect(game.score % 10).toBe(0);
      times.push(game.time);
    }
    times.sort((a, b) => a - b);
    expect(times[4]).toBeGreaterThan(60);
    expect(times[4]).toBeLessThan(420);
  });

  it.each(FLOORS.map((floor, i) => [floor.name, i] as const))('can put right: %s', (_, floor) => {
    for (let seed = 1; seed < 40; seed++) {
      const game = new Game(floor, 0, 'gentle', seed);
      const news = play(game, 0.9, seed, 4);
      if (news.some((one) => (floor === BELFRY ? one.kind === 'clapper' : one.kind === 'fixed' && one.floor === floor))) return;
    }
    throw new Error('never put right');
  });

  it('wants a note for every note of the Gloria', () => {
    expect(wanted(BELFRY, 0)).toBe(GLORIA.length);
    expect(wanted(BELFRY, 9)).toBe(GLORIA.length);
    expect(wanted(0, 1)).toBeGreaterThan(wanted(0, 0));
    expect(wanted(0, 50)).toBe(wanted(0, 4));
  });

  /** A game with its first ball out on the table. */
  function started(): Game {
    const game = new Game(0, 0, 'proper', 5);
    game.advance(50);
    game.launch(0.7);
    game.advance(1500);
    return game;
  }
  const lose = (game: Game) => {
    for (const ball of game.world.balls) Object.assign(ball, { x: 232, y: 870, vx: 0, vy: 300, wire: null, held: 0 });
    game.advance(120);
  };

  it('gives a ball lost early straight back, and not one lost later', () => {
    const game = started();
    lose(game);
    expect(game.stage).toBe('playing');
    game.advance(1600);
    expect(game.world.balls).toHaveLength(1);
    game.safe = 0;
    lose(game);
    expect(game.stage).toBe('bonus');
    game.advance(3000);
    expect([game.stage, game.ball]).toEqual(['waiting', 2]);
  });

  it('cannot be tilted while a saved ball is on its way back', () => {
    const game = started();
    game.nudge();
    game.nudge();
    lose(game);
    game.nudge();
    game.nudge();
    expect(game.tilted).toBe(false);
    game.advance(1600);
    expect(game.world.balls).toHaveLength(1);
  });

  it('tilts when shaken, and then the ball is lost without a bonus', () => {
    const game = started();
    for (let i = 0; i < 3; i++) game.nudge();
    expect(game.tilted).toBe(true);
    game.flip(0, true);
    expect(game.world.flippers[0].up).toBe(false);
    const { score } = game;
    lose(game);
    game.advance(2000);
    expect(game.score).toBe(score);
    expect([game.stage, game.ball, game.tilted]).toEqual(['waiting', 2, false]);
  });

  it('gives three balls for DING and DONG', () => {
    const game = started();
    game.panels = [true, true, true, true, true, true, true, false];
    game.world.ears.hit('panel7', 300, game.world.balls[0]!);
    expect(game.merrily).toBe(true);
    game.advance(3500);
    expect(game.world.balls.length).toBeGreaterThan(1);
    expect(game.panels.filter(Boolean).length).toBeLessThan(5);
  });
});

describe('what is saved', () => {
  it('survives damage', () => {
    for (const text of [null, '', '{', 'null', '[]', '7', '{"floor":99,"year":-1,"best":"x","board":7}']) expect(readTower(text)).toEqual(EMPTY);
    expect(readTower('{"floor":3,"year":1,"best":500,"board":[{"who":"<b>x","score":40},{"who":"","score":9},null,{"who":"MUM","score":90,"slope":"gentle"}]}')).toEqual({
      floor: 3, year: 1, best: 500, board: [{ who: 'MUM', score: 90, slope: 'gentle' }, { who: 'BX', score: 40, slope: 'proper' }],
    });
  });

  it('adds two tabs together, and never goes back down the tower', () => {
    const a = { floor: 5, year: 0, best: 10, board: [{ who: 'A', score: 10, slope: 'proper' as const }] };
    const b = { floor: 1, year: 1, best: 5, board: [{ who: 'B', score: 20, slope: 'proper' as const }, a.board[0]!] };
    expect(join(a, b)).toEqual({ floor: 1, year: 1, best: 10, board: [b.board[0], a.board[0]] });
    expect(join(a, b)).toEqual(join(b, a));
  });

  it('keeps the five best', () => {
    const board = Array.from({ length: 9 }, (_, i) => ({ who: 'ABC', score: (i + 1) * 10, slope: 'proper' as const }));
    const tower = join({ ...EMPTY, board }, EMPTY);
    expect(tower.board).toHaveLength(LINES);
    expect(deserves(tower, 50)).toBe(false);
    expect(deserves(tower, 60)).toBe(true);
    expect(deserves(EMPTY, 0)).toBe(false);
    expect(initials(' é-l.1z')).toBe('ÉL1');
  });
});
