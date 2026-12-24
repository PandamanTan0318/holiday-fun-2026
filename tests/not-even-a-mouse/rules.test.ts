import { describe, expect, it } from 'vitest';
import { FACES, lookouts, name, parcels, read, solve, step, STILL, type Action, type Plan, type State } from '../../not-even-a-mouse/src/rules';

/** Play a string of U, R, D, L and dots, and show every state on the way. */
function play(plan: Plan, moves: string): State[] {
  const room = read(plan);
  const states = [room.start];
  for (const move of moves) {
    const turn = step(room, states.at(-1)!, 'URDL.'.indexOf(move) as Action);
    if (!turn) throw new Error(`No way ${move} after ${states.length - 1} steps`);
    states.push(turn.state);
  }
  return states;
}
const end = (plan: Plan, moves: string): State => play(plan, moves).at(-1)!;

describe('the mouse', () => {
  it('brings the presents and goes home', () => {
    expect(end({ map: ['@.1'] }, 'RRL')).toMatchObject({ given: 1, won: false });
    expect(end({ map: ['@.1'] }, 'RRLL').won).toBe(true);
  });

  it('can’t go through walls, furniture or anybody', () => {
    const room = read({ map: ['@A', 'c1'] });
    for (const face of FACES) expect(step(room, room.start, face)).toBeNull();
    expect(step(room, room.start, STILL)).not.toBeNull();
  });

  it('does nothing more once it is caught or home', () => {
    const plan = { map: ['@..<', '1...'] };
    const caught = end(plan, 'R');
    expect(caught.caught).toEqual({ by: 'child', which: 0 });
    expect(step(read(plan), caught, STILL)).toBeNull();
  });
});

describe('baubles', () => {
  it('roll until something stops them, and that is where the noise is', () => {
    const room = read({ map: ['@o..A', '1....'] });
    const turn = step(room, room.start, 1)!;
    expect(turn).toMatchObject({ noise: 3, pushed: 0 });
    expect(turn.state).toMatchObject({ mouse: 1, baubles: [3] });
  });

  it('don’t budge when there is no room', () => {
    const room = read({ map: ['@oA', '1..'] });
    expect(step(room, room.start, 1)).toBeNull();
  });
});

describe('the cat', () => {
  const plan = { map: ['@~...', '1AAA.', '....c'] };

  it('gets up at a noise, walks there from the next turn, and sleeps when it can get no nearer', () => {
    const states = play(plan, 'RLD...');
    expect(states.map(({ cats }) => [cats[0]!.at, cats[0]!.after])).toEqual([[14, null], [14, 1], [9, 1], [4, 1], [3, 1], [2, 1], [1, null]]);
  });

  it('sees straight ahead on its way', () => {
    expect(end(plan, 'RL.').caught).toEqual({ by: 'cat', which: 0 });
  });

  it('is blind while it sleeps', () => {
    expect(end({ map: ['@.1', '...', '.c.'] }, 'RRLL').won).toBe(true);
  });

  it('goes back to sleep beside what it can’t reach', () => {
    const states = play({ map: ['@o.A.', '1AAA.', '...Ac'] }, 'RL....');
    expect(states.at(-1)!.cats[0]).toMatchObject({ after: null });
  });
});

describe('children', () => {
  it('turn to a noise, whichever way is further, and stay so', () => {
    const states = play({ map: ['@1.....', '~......', 'A.....<', '.......'] }, 'DU.');
    expect(states.map(({ children }) => children[0]!.face)).toEqual([3, 3, 3, 3]);
    const up = play({ map: ['@~.', '1A.', '.A.', '.>.'] }, 'R');
    expect(up.at(-1)!.children[0]!.face).toBe(0);
  });

  it('can’t see into a slipper, past furniture, or past a cat', () => {
    expect(end({ map: ['@u.<', '1...'] }, 'R').caught).toBeNull();
    expect(end({ map: ['@.A<', '1...'] }, 'R').caught).toBeNull();
    expect(end({ map: ['@.c<', '1...'] }, 'R').caught).toBeNull();
    expect(end({ map: ['@.o<', '1...'] }, 'R').caught).not.toBeNull();
  });
});

describe('hoovers', () => {
  it('go straight on, and spend a turn turning round', () => {
    const states = play({ map: ['@..', '1A.', 'e..'] }, '.....');
    expect(states.map(({ sweepers: [one] }) => [one!.at, one!.face])).toEqual([[6, 1], [7, 1], [8, 1], [8, 3], [7, 3], [6, 3]]);
  });

  it('sweep up whoever is in front', () => {
    expect(end({ map: ['1AAA', '@..w'] }, 'R.').caught).toEqual({ by: 'sweeper', which: 0 });
  });
});

describe('Father Christmas', () => {
  const plan: Plan = { map: ['1.....', '@AAAA.', '......'], walk: [[1, 0], [5, 0], [5, 2]], leaves: [[2, 0]] };

  it('leaves parcels behind him, and goes', () => {
    const room = read(plan);
    const states = play(plan, '........');
    expect(parcels(room, states[1]!)).toEqual([]);
    expect(parcels(room, states[2]!)).toEqual([2]);
    expect(states.at(-1)!.santa).toBe(room.walk.length);
  });

  it('waits for a cat to get out of his way', () => {
    const states = play({ map: ['1A.c..', '@.....'], walk: [[2, 0], [5, 0]] }, '...');
    expect(states.at(-1)!.santa).toBe(0);
  });
});

it('states with the same name have the same future', () => {
  const room = read({ map: ['..2o.@', '..c.C.', '.AA...', '*BBD.1', '.BBD..'] });
  const known = new Map<string, string>([[name(room.start), '']]);
  const states = [room.start];
  for (let i = 0; i < states.length && i < 3000; i++) {
    const futures = ([0, 1, 2, 3, STILL] as const).map((action) => {
      const next = step(room, states[i]!, action)?.state;
      return next ? `${name(next)}${next.caught ? 'x' : ''}${next.won ? '!' : ''}` : '-';
    });
    const id = name(states[i]!);
    if (known.get(id)) expect(futures.join()).toBe(known.get(id));
    known.set(id, futures.join());
    for (const action of [0, 1, 2, 3, STILL] as const) {
      const next = step(room, states[i]!, action)?.state;
      if (next && !next.caught && !next.won && !known.has(name(next))) {
        known.set(name(next), '');
        states.push(next);
      }
    }
  }
  expect(states.length).toBeGreaterThan(100);
});

it('the solver says when there is no way, and when it gave up', () => {
  const shut = read({ map: ['@A1'] });
  expect(solve(shut, shut.start)).toBeNull();
  const far = read({ map: ['@........1'] });
  expect(solve(far, far.start, false, 4)).toBeUndefined();
  expect(solve(far, far.start)).toHaveLength(18);
});

it('nobody is caught except in the light or by being bumped into', () => {
  const room = read({ map: ['.>...2..', '3o.D..uu', '...DFF..', '.B...H.1', '...EEE..', '.*....~c', '@.ACC.o.', '.GGCC...'], walk: [[2, 0], [2, 5], [6, 5], [6, 2]], leaves: [[2, 2], [2, 4]] });
  let seed = 7;
  const roll = (): number => (seed = (seed * 48271) % 2147483647) / 2147483647;
  let caught = 0;
  for (let game = 0; game < 400; game++) {
    let state = room.start;
    for (let i = 0; i < 60 && !state.caught && !state.won; i++) state = step(room, state, Math.floor(roll() * 5) as Action)?.state ?? state;
    if (!state.caught) continue;
    caught++;
    const lit = lookouts(room, state).some(({ seen }) => seen.includes(state.mouse));
    const bumped = [...state.cats, ...state.sweepers].some(({ at }) => at === state.mouse) || room.walk[state.santa] === state.mouse;
    expect(lit || bumped).toBe(true);
  }
  expect(caught).toBeGreaterThan(50);
});
