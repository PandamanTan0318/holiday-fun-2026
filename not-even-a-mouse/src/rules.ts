/** What a room is, and what happens in it when a mouse takes a step. Nothing here is left to chance. */

/** Up, right, down, left. */
export type Face = 0 | 1 | 2 | 3;
/** A step in a direction, or 4 to keep still. */
export type Action = Face | 4;
export const STILL = 4;
export const FACES = [0, 1, 2, 3] as const satisfies readonly Face[];
const DX = [0, 1, 0, -1] as const;
const DY = [-1, 0, 1, 0] as const;

export interface Plan {
  /**
   * The floor, a character to a square. Capitals are furniture, and a rectangle of the same
   * letter is one piece. `@` is home and `1` to `3` are the other mouse holes. `*` cheese,
   * `~` creaky board, `o` bauble, `u` slipper, `c` cat. `^>v<` is a child looking that way,
   * and `nesw` a carpet sweeper going that way.
   */
  readonly map: readonly string[];
  /** Corners of the way Father Christmas walks. */
  readonly walk?: readonly (readonly [number, number])[];
  /** Where he leaves a parcel behind him. */
  readonly leaves?: readonly (readonly [number, number])[];
}

/** A plan with every square numbered, row by row. */
export interface Room {
  readonly wide: number;
  readonly tall: number;
  readonly solid: readonly boolean[];
  readonly creaky: readonly boolean[];
  readonly slipper: readonly boolean[];
  readonly home: number;
  readonly doors: readonly number[];
  readonly cheese: number | null;
  readonly walk: readonly number[];
  readonly leaves: ReadonlySet<number>;
  readonly start: State;
}

export interface Cat {
  readonly at: number;
  readonly face: Face;
  /** The square a noise came from. Asleep if there was none. */
  readonly after: number | null;
}
export interface Walker {
  readonly at: number;
  readonly face: Face;
}
export type Creature = 'cat' | 'child' | 'sweeper' | 'santa';
export interface Caught {
  readonly by: Creature;
  readonly which: number;
}

export interface State {
  readonly mouse: number;
  readonly baubles: readonly number[];
  /** A bit for each door that has its present. */
  readonly given: number;
  readonly cheese: boolean;
  readonly cats: readonly Cat[];
  readonly children: readonly Walker[];
  readonly sweepers: readonly Walker[];
  /** How far along his walk Father Christmas is. At its length, he has gone. */
  readonly santa: number;
  readonly caught: Caught | null;
  readonly won: boolean;
}

export interface Turn {
  readonly state: State;
  /** Where the last noise came from. */
  readonly noise: number | null;
  /** Which bauble was pushed. */
  readonly pushed: number | null;
}

/** The square next to `at`, or -1 past a wall. */
export function beside(room: Room, at: number, face: Face): number {
  const x = (at % room.wide) + DX[face];
  const y = Math.floor(at / room.wide) + DY[face];
  return x < 0 || y < 0 || x >= room.wide || y >= room.tall ? -1 : y * room.wide + x;
}

/** The way from one square to another, whichever way is further. A tie goes to `now`, or else sideways. */
export function towards(room: Room, from: number, to: number, now: Face): Face {
  const x = (to % room.wide) - (from % room.wide);
  const y = Math.floor(to / room.wide) - Math.floor(from / room.wide);
  const across: Face = x > 0 ? 1 : 3;
  const along: Face = y > 0 ? 2 : 0;
  if (Math.abs(x) === Math.abs(y)) return now === along ? along : across;
  return Math.abs(x) > Math.abs(y) ? across : along;
}

const VACUUMS = 'nesw';
const LOOKS = '^>v<';

export function read(plan: Plan): Room {
  const wide = plan.map[0]!.length;
  const tall = plan.map.length;
  const squares = [...plan.map.join('')];
  if (squares.length !== wide * tall) throw new Error('The rows are not all as long as each other');
  const where = (mark: string): number[] => squares.flatMap((square, i) => (square === mark ? [i] : []));
  const facing = (marks: string): Walker[] => squares.flatMap((square, i) => (marks.includes(square) ? [{ at: i, face: marks.indexOf(square) as Face }] : []));
  const square = ([x, y]: readonly [number, number]): number => y * wide + x;

  const walk: number[] = [];
  for (const corner of plan.walk ?? []) {
    const to = square(corner);
    if (walk.length === 0) walk.push(to);
    while (walk.at(-1) !== to) {
      const from = walk.at(-1)!;
      const x = Math.sign((to % wide) - (from % wide));
      const y = Math.sign(Math.floor(to / wide) - Math.floor(from / wide));
      if (x && y) throw new Error('Father Christmas does not walk diagonally');
      walk.push(from + x + y * wide);
    }
  }
  const home = where('@')[0];
  if (home === undefined) throw new Error('Nobody lives here');
  return {
    wide,
    tall,
    solid: squares.map((one) => /[A-Z]/.test(one)),
    creaky: squares.map((one) => one === '~'),
    slipper: squares.map((one) => one === 'u'),
    home,
    doors: ['1', '2', '3'].flatMap(where),
    cheese: where('*')[0] ?? null,
    walk,
    leaves: new Set((plan.leaves ?? []).map(square)),
    start: {
      mouse: home,
      baubles: where('o'),
      given: 0,
      cheese: false,
      cats: where('c').map((at) => ({ at, face: 2, after: null })),
      children: facing(LOOKS),
      sweepers: facing(VACUUMS),
      santa: 0,
      caught: null,
      won: false,
    },
  };
}

/** Where Father Christmas is, if he is in the room. */
export function santa(room: Room, state: State): Walker | null {
  const at = room.walk[state.santa];
  if (at === undefined) return null;
  const next = room.walk[state.santa + 1];
  const last = room.walk[state.santa - 1];
  const face = FACES.find((one) => (next !== undefined ? beside(room, at, one) === next : last !== undefined && beside(room, last, one) === at));
  return { at, face: face ?? 2 };
}

/** The parcels Father Christmas has left so far. */
export const parcels = (room: Room, state: State): number[] => room.walk.slice(0, state.santa).filter((at) => room.leaves.has(at));

/** Whether something big stands here. Nobody sees past it. */
function tall(room: Room, state: State, at: number): boolean {
  if (at < 0 || room.solid[at]) return true;
  if (state.cats.some((cat) => cat.at === at) || state.children.some((child) => child.at === at)) return true;
  if (room.walk.length === 0) return false;
  const passed = room.walk.indexOf(at);
  return passed === state.santa || (passed >= 0 && passed < state.santa && room.leaves.has(at));
}

/** Whether anything stands here that can't be walked through. */
export function blocked(room: Room, state: State, at: number): boolean {
  return tall(room, state, at) || state.baubles.includes(at) || state.sweepers.some((sweeper) => sweeper.at === at);
}

/** Every square that somebody at `at` sees. Baubles, slippers and sweepers are too low to hide behind. */
export function sight(room: Room, state: State, { at, face }: Walker): number[] {
  const seen: number[] = [];
  for (let next = beside(room, at, face); !tall(room, state, next); next = beside(room, next, face)) seen.push(next);
  return seen;
}

/** Everybody with their eyes open, and what they see. */
export function lookouts(room: Room, state: State): { readonly by: Creature; readonly which: number; readonly at: number; readonly face: Face; readonly seen: number[] }[] {
  const him = santa(room, state);
  return [
    ...state.cats.flatMap((cat, which) => (cat.after === null ? [] : [{ by: 'cat' as const, which, at: cat.at, face: cat.face }])),
    ...state.children.map((child, which) => ({ by: 'child' as const, which, ...child })),
    ...(him ? [{ by: 'santa' as const, which: 0, ...him }] : []),
  ].map((one) => ({ ...one, seen: sight(room, state, one) }));
}

/** The next step of a cat on its way to a noise, or nothing once it is as near as it can get. */
export function prowl(room: Room, state: State, cat: Cat): Face | null {
  if (cat.after === null) return null;
  const { wide } = room;
  const free = (at: number): boolean => at >= 0 && !room.slipper[at] && !blocked(room, state, at);
  const spread = (from: number): Map<number, number> => {
    const steps = new Map([[from, 0]]);
    for (const at of steps.keys()) {
      for (const face of FACES) {
        const next = beside(room, at, face);
        if (free(next) && !steps.has(next)) steps.set(next, steps.get(at)! + 1);
      }
    }
    return steps;
  };
  const goal = cat.after;
  const far = (at: number): number => Math.abs((at % wide) - (goal % wide)) + Math.abs(Math.floor(at / wide) - Math.floor(goal / wide));
  let best = cat.at;
  let steps = 0;
  for (const [at, count] of spread(cat.at)) {
    if (far(at) < far(best) || (far(at) === far(best) && (count < steps || (count === steps && at < best)))) {
      best = at;
      steps = count;
    }
  }
  if (best === cat.at) return null;
  const back = spread(best);
  const ways = [cat.face, ...FACES].filter((face) => {
    const next = beside(room, cat.at, face);
    return free(next) && back.get(next) === steps - 1;
  });
  return ways[0] ?? null;
}

/** Take a turn. Nothing happens, and it isn't a turn, if there is no way through. */
export function step(room: Room, state: State, action: Action): Turn | null {
  if (state.won || state.caught) return null;
  let { mouse, given } = state;
  let baubles = state.baubles;
  let noise: number | null = null;
  let pushed: number | null = null;

  if (action !== STILL) {
    const next = beside(room, mouse, action);
    const bauble = baubles.indexOf(next);
    if (next < 0) return null;
    if (bauble >= 0) {
      // It rolls until something stops it, and that is what everybody hears.
      const free = (at: number): boolean => at >= 0 && !room.slipper[at] && !blocked(room, state, at);
      let at = next;
      while (free(beside(room, at, action))) at = beside(room, at, action);
      if (at === next) return null;
      baubles = baubles.map((one, i) => (i === bauble ? at : one));
      pushed = bauble;
      noise = at;
    } else if (blocked(room, state, next)) return null;
    mouse = next;
    if (noise === null && room.creaky[mouse]) noise = mouse;
  }

  const door = room.doors.indexOf(mouse);
  if (door >= 0) given |= 1 << door;
  const cheese = state.cheese || mouse === room.cheese;
  let now: State = { ...state, mouse, baubles, given, cheese };
  if (mouse === room.home && given === (1 << room.doors.length) - 1) return { state: { ...now, won: true }, noise, pushed };
  const caught = (by: Creature, which: number): Turn => ({ state: { ...now, caught: { by, which } }, noise, pushed });

  if (noise !== null) {
    const heard = noise;
    now = { ...now, children: now.children.map(({ at, face }) => ({ at, face: towards(room, at, heard, face) })) };
  }

  for (const [which, { at, face }] of now.sweepers.entries()) {
    const next = beside(room, at, face);
    const stuck = next < 0 || room.slipper[next] || blocked(room, now, next);
    const moved: Walker = stuck ? { at, face: ((face + 2) % 4) as Face } : { at: next, face };
    now = { ...now, sweepers: now.sweepers.map((one, i) => (i === which ? moved : one)) };
    if (moved.at === mouse) return caught('sweeper', which);
  }

  if (now.santa < room.walk.length) {
    const next = room.walk[now.santa + 1];
    if (next === undefined || !blocked(room, now, next)) now = { ...now, santa: now.santa + 1 };
    if (next === mouse) return caught('santa', 0);
  }

  for (const [which, cat] of now.cats.entries()) {
    let after = cat.after;
    let { at, face } = cat;
    if (noise !== null) {
      // It pricks up its ears now, and sets off next turn.
      after = noise;
      face = prowl(room, now, { at, face, after }) ?? towards(room, at, noise, face);
    } else if (after !== null) {
      const way = prowl(room, now, cat);
      if (way === null) after = null;
      else {
        at = beside(room, at, way);
        now = { ...now, cats: now.cats.map((one, i) => (i === which ? { at, face: way, after } : one)) };
        const on = prowl(room, now, { at, face: way, after });
        if (on === null) after = null;
        else face = on;
      }
    }
    // Whichever way it curls up makes no difference later.
    if (after === null) face = 2;
    now = { ...now, cats: now.cats.map((one, i) => (i === which ? { at, face, after } : one)) };
    if (at === mouse) return caught('cat', which);
  }

  if (!room.slipper[mouse]) {
    const watcher = lookouts(room, now).find(({ seen }) => seen.includes(mouse));
    if (watcher) return caught(watcher.by, watcher.which);
  }
  return { state: now, noise, pushed };
}

/** The same for two states exactly when the same things can happen next. */
export function name({ mouse, baubles, given, cheese, cats, children, sweepers, santa: along }: State): string {
  let text = `${mouse},${given},${cheese ? 1 : 0},${along}`;
  for (const at of [...baubles].sort((a, b) => a - b)) text += `,${at}`;
  for (const cat of cats) text += cat.after === null ? `;${cat.at}` : `;${cat.at}/${cat.face}/${cat.after}`;
  for (const { face } of children) text += `:${face}`;
  for (const { at, face } of sweepers) text += `.${at}/${face}`;
  return text;
}

/** The shortest way to finish from here: `null` if there is none, and `undefined` if that is still not clear after `most` states. */
export function solve(room: Room, from: State, cheese = false, most = 400_000): Action[] | null | undefined {
  const seen = new Set([name(from)]);
  const states: State[] = [from];
  const back: number[] = [-1];
  const took: Action[] = [STILL];
  for (let i = 0; i < states.length; i++) {
    if (states.length >= most) return undefined;
    for (const action of [0, 1, 2, 3, STILL] as const) {
      const turn = step(room, states[i]!, action);
      if (!turn || turn.state.caught) continue;
      if (turn.state.won) {
        if (cheese && !turn.state.cheese) continue;
        const way: Action[] = [action];
        for (let at = i; at > 0; at = back[at]!) way.push(took[at]!);
        return way.reverse();
      }
      const id = name(turn.state);
      if (seen.has(id)) continue;
      seen.add(id);
      states.push(turn.state);
      back.push(i);
      took.push(action);
    }
  }
  return null;
}
