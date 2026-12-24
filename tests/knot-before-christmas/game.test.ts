import { describe, expect, it } from 'vitest';
import { Game } from '../../knot-before-christmas/src/game';
import { BOARD, BOXES, MARGIN } from '../../knot-before-christmas/src/knots';
import { afterSolving, boxAfter, readKnot, readProgress, writeKnot } from '../../knot-before-christmas/src/store';

describe('a game', () => {
  it('is solved by putting every clip home', () => {
    const game = new Game(3);
    expect(game.solved).toBe(false);
    game.knot.home.forEach((at, i) => game.move(i, at));
    expect(game.solved).toBe(true);
    expect(game.help()).toBeNull();
  });

  it('keeps clips on the board and nails where they are', () => {
    const game = new Game(8);
    const nail = game.knot.nailed.indexOf(true);
    expect(game.move(nail, { x: 0, y: 0 })).toBe(false);
    const loose = game.knot.nailed.indexOf(false);
    game.move(loose, { x: -500, y: 5000 });
    expect(game.clips[loose]).toEqual({ x: MARGIN, y: BOARD - MARGIN });
    expect(game.move(99, { x: 0, y: 0 })).toBe(false);
  });

  it.each([0, 5, 8, 11, 30])('can be finished by the cat alone: box %i', (box) => {
    const game = new Game(box);
    for (let i = 0; i < game.clips.length && !game.solved; i++) expect(game.help()).not.toBeNull();
    expect(game.solved).toBe(true);
  });

  it('measures how far along the string each wire is', () => {
    const depths = new Game(2).depths();
    expect(Math.min(...depths)).toBe(0);
    expect(depths.every(Number.isFinite)).toBe(true);
  });

  it('takes up where it was left', () => {
    const first = new Game(4);
    first.move(0, { x: 123, y: 456 });
    first.tugs = 3;
    const saved = readKnot(writeKnot({ box: 4, clips: first.clips, tugs: first.tugs }))!;
    const again = new Game(4, saved);
    expect(again.clips[0]).toEqual({ x: 123, y: 456 });
    expect(again.tugs).toBe(3);
    // A saved knot of the wrong size is not this one.
    expect(new Game(5, saved).tugs).toBe(0);
  });
});

describe('what is kept', () => {
  it.each(['', 'null', '7', '[]', '{"hung":-1}', '{"hung":99}', '{"hung":"2"}'])('starts afresh from %j', (text) => {
    expect(readProgress(text)).toEqual({ hung: 0, shed: 0 });
  });

  it.each(['', '{}', '{"box":1,"tugs":0}', '{"box":1,"tugs":0,"clips":[[1]]}', '{"box":1,"tugs":0,"clips":[["1",2]]}', '{"box":-1,"tugs":0,"clips":[]}'])('ignores the knot %j', (text) => {
    expect(readKnot(text)).toBeNull();
  });

  it('counts the shed only once the house is done', () => {
    expect(readProgress('{"hung":3,"shed":9}')).toEqual({ hung: 3, shed: 0 });
    expect(readProgress('{"hung":12,"shed":9}')).toEqual({ hung: 12, shed: 9 });
  });

  it('goes through the house, then on into the shed', () => {
    let progress = readProgress(null);
    for (let box = 0; box < BOXES.length + 2; box++) {
      expect(boxAfter(progress)).toBe(box);
      progress = afterSolving(progress, box);
    }
    expect(progress).toEqual({ hung: 12, shed: 2 });
    // An older tab finishing an earlier box takes nothing down.
    expect(afterSolving(progress, 0)).toEqual(progress);
    expect(afterSolving(progress, 12)).toEqual(progress);
  });
});
