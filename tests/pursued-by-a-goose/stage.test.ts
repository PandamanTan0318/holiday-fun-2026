import { describe, expect, it } from 'vitest';
import { FLOOR, WIDE } from '../../pursued-by-a-goose/src/cast';
import { Film } from '../../pursued-by-a-goose/src/film';
import { readRoses, isOpen, putOn } from '../../pursued-by-a-goose/src/store';
import { Stage, type Happening } from '../../pursued-by-a-goose/src/stage';

function run(stage: Stage, seconds: number): Happening[] {
  for (let i = 0; i < seconds * 60; i++) stage.tick(1 / 60);
  return stage.take();
}
const types = (happenings: Happening[]) => happenings.map(({ type }) => type);

describe('the stage', () => {
  it('walks puppets on, and lets them drop', () => {
    const stage = new Stage();
    stage.enter('granny', 300);
    expect(types(run(stage, 3))).toEqual(['on']);
    expect(stage.get('granny')).toMatchObject({ on: true, x: 300, y: FLOOR });
    stage.hold('granny', { x: 300, y: 130 });
    run(stage, 1);
    expect(stage.get('granny').y).toBeCloseTo(130, 0);
    stage.letGo('granny');
    expect(types(run(stage, 3))).toContain('thump');
    expect(stage.get('granny').y).toBe(FLOOR);
  });

  it('leaves what flies where it was hung', () => {
    const stage = new Stage();
    stage.hold('moon', { x: 500, y: 180 });
    run(stage, 1);
    stage.letGo('moon');
    run(stage, 5);
    expect(stage.get('moon').y).toBeCloseTo(180, 0);
  });

  it.each([[{ x: -20, y: FLOOR }, false], [{ x: WIDE + 20, y: FLOOR }, false], [{ x: 300, y: FLOOR + 120 }, true]] as const)('takes a puppet off that is let go of at %j', (at, away) => {
    const stage = new Stage();
    stage.enter('cat', 300);
    run(stage, 3);
    stage.hold('cat', at);
    run(stage, 1);
    stage.letGo('cat', away);
    expect(types(run(stage, 1))).toEqual(['off']);
    expect(stage.get('cat').on).toBe(false);
  });

  it('knows a dance from a walk', () => {
    const stage = new Stage();
    stage.enter('clara', 300);
    run(stage, 3);
    for (let i = 0; i < 120; i++) {
      stage.hold('clara', { x: 200 + i * 3, y: FLOOR });
      stage.tick(1 / 60);
    }
    expect(types(stage.take())).not.toContain('shake');
    for (let i = 0; i < 120; i++) {
      stage.hold('clara', { x: 400 + Math.sin(i / 3) * 50, y: FLOOR });
      stage.tick(1 / 60);
    }
    expect(types(stage.take())).toContain('shake');
  });

  it('dances from the arrow keys, too', () => {
    const stage = new Stage();
    stage.enter('clara', 300);
    run(stage, 3);
    for (let i = 0; i < 12; i++) {
      stage.steer('clara', i % 2 ? 1 : -1, 0);
      for (let j = 0; j < 9; j++) stage.tick(1 / 60);
    }
    expect(types(stage.take())).toContain('shake');
  });

  it('drops whoever the arrow keys have lifted', () => {
    const stage = new Stage();
    stage.enter('clara', 300);
    run(stage, 3);
    stage.steer('clara', 0, -1);
    run(stage, 1);
    stage.steer('clara', 0, 0);
    expect(run(stage, 2)).toContainEqual({ type: 'thump', id: 'clara', scripted: false });
  });

  it('keeps hold of whoever is stuck', () => {
    const stage = new Stage();
    stage.enter('santa', 500);
    run(stage, 3);
    stage.pin('santa', { x: 560, y: 340 });
    stage.hold('santa', { x: 100, y: 100 });
    expect(types(run(stage, 2))).toContain('strain');
    expect(Math.abs(stage.get('santa').x - 560)).toBeLessThan(10);
    stage.unpin('santa');
    run(stage, 3);
    expect(stage.get('santa').y).toBe(FLOOR);
  });

  it('sends the goose after someone, and off again behind them', () => {
    const stage = new Stage();
    stage.enter('pip', 200);
    run(stage, 3);
    stage.loose('pip');
    expect(types(run(stage, 25))).toEqual(expect.arrayContaining(['on', 'bite', 'off']));
    expect(stage.get('pip').on).toBe(false);
    expect(stage.get('goose').on).toBe(false);
    expect(stage.hunting).toBe(false);
  });
});

describe('the film', () => {
  it('puts everybody back where they were', () => {
    const stage = new Stage();
    const film = new Film('pond', 'blue');
    stage.enter('cat', 300);
    let half = 0;
    for (let i = 0; i < 120; i++) {
      stage.tick(1 / 60);
      film.record(1 / 60, stage, stage.take().map((what) => ({ show: 'happening', what }) as const));
      if (i === 59) half = stage.get('cat').x;
    }
    const again = new Stage();
    film.pose(1, again);
    expect(again.get('cat').on).toBe(true);
    expect(Math.abs(again.get('cat').x - half)).toBeLessThan(12);
    expect(again.get('granny').on).toBe(false);
    // What happened at the very start is shown, and only once.
    expect(film.upTo(0.5)).toHaveLength(1);
    expect(film.upTo(9)).toHaveLength(0);
    film.rewind();
    expect(film.upTo(9)).toHaveLength(1);
  });
});

describe('the roses', () => {
  it('are read back', () => {
    const roses = readRoses('{"dinner":4,"star":10,"nonsense":3,"roof":99,"nutcracker":"2"}');
    expect(roses).toEqual({ dinner: 4, star: 10 });
    expect(putOn(roses)).toBe(2);
  });

  it.each([null, '', 'nonsense', '[]', '7', 'null'])('are none for %j', (text) => {
    expect(readRoses(text)).toEqual({});
  });

  it('open the last play once the other four have been put on', () => {
    expect(isOpen({ dinner: 3, star: 3, nutcracker: 3 }, 'goose')).toBe(false);
    expect(isOpen({ dinner: 3, star: 3, nutcracker: 3, roof: 3 }, 'goose')).toBe(true);
    expect(isOpen({}, 'dinner')).toBe(true);
  });
});
