import { describe, expect, it } from 'vitest';
import { ROOMS } from '../../not-even-a-mouse/src/rooms';
import { lookouts, read, solve, step } from '../../not-even-a-mouse/src/rules';
import { pieces } from '../../not-even-a-mouse/src/scenery';
import { TALL } from '../../not-even-a-mouse/src/furniture';

describe.each(ROOMS.map((room) => [room.name, room] as const))('%s', (_, { plan, look, best, thanks }) => {
  const room = read(plan);

  it('can be done, in the steps it says and no fewer', () => {
    const way = solve(room, room.start);
    expect(way).toHaveLength(best);
    let state = room.start;
    for (const action of way!) state = step(room, state, action)!.state;
    expect(state.won).toBe(true);
  });

  it('has a cheese that somebody could get', () => {
    expect(solve(room, room.start, true)).toBeTruthy();
  });

  it('is furnished, with nothing tall in front of anything', () => {
    for (const { kind, y } of pieces(plan, look)) if (TALL.has(kind)) expect(y).toBe(0);
    const letters = new Set(plan.map.join('').match(/[A-Z]/g));
    expect(Object.keys(look.pieces).sort()).toEqual([...letters].sort());
  });

  it('has its mouse holes in walls, a word of thanks for each, and nobody looking at the door', () => {
    expect(thanks).toHaveLength(room.doors.length);
    for (const at of [room.home, ...room.doors]) expect(at < room.wide || at % room.wide === 0 || at % room.wide === room.wide - 1).toBe(true);
    expect(lookouts(room, room.start).some(({ seen }) => seen.includes(room.home))).toBe(false);
  });
});

it('the nursery can’t be done as quickly without hiding in a slipper, or if nobody looked', () => {
  const { plan, best } = ROOMS.find(({ id }) => id === 'nursery')!;
  const room = read(plan);
  const without = solve({ ...room, slipper: room.slipper.map(() => false) }, room.start);
  expect(without?.length ?? Infinity).toBeGreaterThan(best);
  const blind = { ...room, solid: room.solid.map((one, at) => one || room.start.children.some((child) => child.at === at)) };
  expect(solve(blind, { ...room.start, children: [] })!.length).toBeLessThan(best);
});

it('every room has its own name', () => {
  expect(new Set(ROOMS.map(({ id }) => id)).size).toBe(15);
  expect(new Set(ROOMS.map(({ name }) => name)).size).toBe(15);
});
