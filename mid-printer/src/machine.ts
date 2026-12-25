/** The Midwinter 4000. Everything that can be the matter with it, and everything you can do about it. */
export const INKS = ['soot', 'holly', 'star', 'berry'] as const;
export type Ink = (typeof INKS)[number];
export type Door = 'a' | 'b' | 'c' | 'tray';
export const DOORS: readonly Door[] = ['a', 'b', 'c', 'tray'];
export type Way = 'left' | 'right';
export type Paper = 'a4' | 'letter' | 'mine';

export interface Sheet {
  /** Which side its corner’s showing. */
  readonly way: Way;
  /** Turns of the knob before it can be taken hold of. */
  readonly turns: number;
}
export interface Menu {
  readonly at: number;
  /** What it’s being changed to, digit by digit for the code. */
  readonly digits: readonly number[] | null;
}
export interface Machine {
  readonly on: boolean;
  readonly open: Door | null;
  readonly paper: Paper | null;
  /** What the tray’s been told it’s got in it. */
  readonly guide: 'a4' | 'letter';
  /** Pulls of tinsel left in the fan. */
  readonly tinsel: number;
  readonly latches: readonly boolean[];
  readonly serial: number;
  readonly slots: readonly (Ink | null)[];
  /** On the shelf, with the one you touched last at the end. */
  readonly out: readonly Ink[];
  readonly lumps: Readonly<Record<Ink, number>>;
  readonly jam: readonly Sheet[];
  /** How full the tray on top is. It’s called Heaven. */
  readonly heaven: number;
  readonly dark: number;
  readonly loud: boolean;
  /** What it wants before it’ll print anything, and what it’s been told. */
  readonly code: string | null;
  readonly told: string | null;
  readonly lonely: boolean;
  readonly menu: Menu | null;
  /** It doesn’t say what’s wrong until somebody presses Go. */
  readonly tried: boolean;
}
export const FULL = 6;
export const FINE: Machine = {
  on: true, open: null, paper: 'a4', guide: 'a4', tinsel: 0, latches: [], serial: 7, slots: INKS, out: [], lumps: { soot: 0, holly: 0, star: 0, berry: 0 },
  jam: [], heaven: 0, dark: 3, loud: false, code: null, told: null, lonely: false, menu: null, tried: false,
};
/** Which way the latches go, true for up, by the last number on the serial plate. */
export const latched = (serial: number): readonly boolean[] => (serial <= 3 ? [false, true, false] : serial <= 6 ? [true, true, false] : [false, false, true]);
const same = (a: readonly unknown[], b: readonly unknown[]): boolean => a.length === b.length && a.every((each, i) => each === b[i]);
/** The latches only matter while it’s locked for travelling. */
export const locked = (it: Machine): boolean => it.latches.length > 0 && !same(it.latches, latched(it.serial));

export type Trouble = 'door' | 'tray' | 'guide' | 'fan' | 'drum' | 'lumps' | 'gone' | 'jam' | 'heaven' | 'code' | 'letter';
/** The first thing that’s the matter, in the order that it notices. */
export function trouble(it: Machine): Trouble | null {
  if (it.open) return 'door';
  if (!it.paper) return 'tray';
  if (it.paper !== 'mine' && it.paper !== it.guide) return 'guide';
  if (it.tinsel) return 'fan';
  if (locked(it)) return 'drum';
  if (it.slots.some((ink) => ink && it.lumps[ink])) return 'lumps';
  if (it.slots.includes(null)) return 'gone';
  if (it.jam.length) return 'jam';
  if (it.heaven >= FULL) return 'heaven';
  if (it.code && it.told !== it.code) return 'code';
  if (it.lonely && it.paper !== 'mine') return 'letter';
  return null;
}
export type Print = 'good' | 'blank' | 'colours';
/** What would come out. It doesn’t think that a blank one’s anything to do with it. */
export const comesOut = (it: Machine): Print => (it.dark === 0 ? 'blank' : same(it.slots, INKS) ? 'good' : 'colours');

export type Noise = 'click' | 'door' | 'heave' | 'rattle' | 'clean' | 'paper' | 'no' | 'on' | 'off' | 'beep' | 'print' | 'turn';
export interface Did {
  readonly it: Machine;
  readonly noise: Noise;
  /** What happened, if it’s not plain from looking. */
  readonly said?: string;
  readonly print?: Print;
}
export const MENU = ['darkness', 'language', 'code', 'about', 'leave'] as const;
/** Pages it’ll tell you about itself. */
export const ABOUT = 5;

export type Act =
  | { readonly do: 'power' | 'tinsel' | 'sheet' | 'heaven' | 'guide' | 'go' | 'menu' | 'up' | 'down' | 'ok' }
  | { readonly do: 'door'; readonly which: Door }
  | { readonly do: 'latch' | 'slot'; readonly at: number }
  | { readonly do: 'ink'; readonly ink: Ink }
  | { readonly do: 'knob'; readonly way: Way }
  | { readonly do: 'load'; readonly paper: Paper };

const no = (it: Machine, said: string): Did => ({ it, noise: 'no', said });
/** Does something to the printer. Nothing’s ever broken by trying. */
export function act(it: Machine, what: Act): Did {
  switch (what.do) {
    case 'power':
      return { it: { ...it, on: !it.on, menu: null, tried: false }, noise: it.on ? 'off' : 'on', said: it.on ? 'It’s off. It took it quite well.' : 'It’s on, and it’s having a think.' };
    case 'door':
      return { it: { ...it, open: it.open === what.which ? null : what.which, menu: null }, noise: 'door' };
    case 'tinsel': {
      if (!it.tinsel) return no(it, 'There’s nothing in the fan now.');
      if (it.on) return no(it, 'The fan’s still going, and it’s stronger than you are.');
      const tinsel = it.tinsel - 1;
      return { it: { ...it, tinsel }, noise: tinsel ? 'heave' : 'clean', said: tinsel ? 'Some of it’s come. There’s more.' : 'That’s all of it. Somebody had packed it in very neatly.' };
    }
    case 'latch': {
      if (what.at < 0 || what.at >= it.latches.length) return no(it, 'The latches are fine as they are.');
      const latches = it.latches.map((up, i) => (i === what.at ? !up : up));
      const next = { ...it, latches };
      return { it: next, noise: locked(next) ? 'click' : 'clean', ...(locked(next) ? {} : { said: 'Something heavy lets go, and the drum turns.' }) };
    }
    case 'slot': {
      const ink = it.slots[what.at];
      if (ink) return { it: { ...it, slots: it.slots.map((each, i) => (i === what.at ? null : each)), out: [...it.out, ink] }, noise: 'heave', ...(it.lumps[ink] ? { said: 'It’s out, and it’s gone solid.' } : {}) };
      const last = it.out.at(-1);
      if (ink === undefined || !last) return no(it, 'There’s nothing to put in it.');
      return { it: { ...it, slots: it.slots.map((each, i) => (i === what.at ? last : each)), out: it.out.slice(0, -1) }, noise: 'click' };
    }
    case 'ink': {
      if (!it.out.includes(what.ink)) return no(it, 'It isn’t out.');
      const out = [...it.out.filter((each) => each !== what.ink), what.ink];
      const lumps = it.lumps[what.ink];
      if (!lumps) return { it: { ...it, out }, noise: 'click' };
      return { it: { ...it, out, lumps: { ...it.lumps, [what.ink]: lumps - 1 } }, noise: lumps > 1 ? 'rattle' : 'clean', said: lumps > 1 ? 'It’s still got lumps in.' : 'It’s runny again.' };
    }
    case 'knob': {
      const [top, ...rest] = it.jam;
      if (!top) return { it, noise: 'turn' };
      if (what.way !== top.way) return { it: { ...it, jam: [{ ...top, turns: Math.min(4, top.turns + 1) }, ...rest] }, noise: 'turn', said: 'That’s taken it further in.' };
      return { it: { ...it, jam: [{ ...top, turns: Math.max(0, top.turns - 1) }, ...rest] }, noise: 'turn', ...(top.turns === 1 ? { said: 'There’s enough out to get hold of.' } : {}) };
    }
    case 'sheet': {
      const [top, ...rest] = it.jam;
      if (!top) return no(it, 'There’s nothing in there.');
      if (top.turns) return no(it, 'There’s only a corner. It’ll tear.');
      return { it: { ...it, jam: rest }, noise: rest.length ? 'paper' : 'clean', said: rest.length ? 'That’s one out. There’s another behind it.' : 'That’s the last of them.' };
    }
    case 'heaven':
      return it.heaven ? { it: { ...it, heaven: 0 }, noise: 'paper', said: 'Heaven’s empty.' } : no(it, 'There’s nothing in Heaven.');
    case 'load':
      return { it: { ...it, paper: what.paper }, noise: 'paper' };
    case 'guide':
      return { it: { ...it, guide: it.guide === 'a4' ? 'letter' : 'a4' }, noise: 'click' };
    case 'go': {
      if (!it.on) return no(it, 'It’s switched off.');
      const next = { ...it, menu: null, tried: true };
      if (trouble(next)) return { it: next, noise: 'beep' };
      const print = comesOut(next);
      return { it: { ...next, heaven: Math.min(FULL - 1, next.heaven + 1), tried: false }, noise: 'print', print };
    }
    default:
      return press(it, what.do);
  }
}
/** The buttons on the front, which all do something different depending on when you press them. */
function press(it: Machine, key: 'menu' | 'up' | 'down' | 'ok'): Did {
  if (!it.on) return no(it, 'It’s switched off.');
  const set = (some: Partial<Machine>, noise: Noise = 'beep'): Did => ({ it: { ...it, ...some }, noise });
  const { menu } = it;
  if (!menu || key === 'menu') return set({ menu: menu ? null : { at: 0, digits: null } });
  const { at, digits } = menu;
  const item = MENU[at]!;
  if (!digits) {
    if (key !== 'ok') return set({ menu: { at: (at + (key === 'down' ? 1 : MENU.length - 1)) % MENU.length, digits } });
    if (item === 'leave') return set({ menu: null });
    if (item === 'language') return set({ loud: !it.loud });
    return set({ menu: { at, digits: [item === 'darkness' ? it.dark : 0] } });
  }
  const last = digits.at(-1)!;
  const step = key === 'up' ? 1 : -1;
  if (item === 'code') {
    if (key !== 'ok') return set({ menu: { at, digits: [...digits.slice(0, -1), (last + step + 10) % 10] } });
    if (digits.length < 4) return set({ menu: { at, digits: [...digits, 0] } });
    const told = digits.join('');
    return { it: { ...it, told, menu: { at, digits: null } }, noise: told === it.code ? 'clean' : 'no', said: told === it.code ? 'It’s taken the code.' : it.code ? 'It says that isn’t the code.' : 'It says thank you, but it hadn’t asked.' };
  }
  if (key === 'ok') return set({ ...(item === 'darkness' ? { dark: last } : {}), menu: { at, digits: null } });
  if (item === 'darkness') return set({ menu: { at, digits: [Math.max(0, Math.min(5, last + step))] } });
  return set({ menu: { at, digits: [(last - step + ABOUT) % ABOUT] } });
}

export function dice(seed: number): () => number {
  let at = seed >>> 0;
  return () => {
    at = (at + 0x6d2b79f5) >>> 0;
    let mix = Math.imul(at ^ (at >>> 15), 1 | at);
    mix = (mix + Math.imul(mix ^ (mix >>> 7), 61 | mix)) ^ mix;
    return ((mix ^ (mix >>> 14)) >>> 0) / 4294967296;
  };
}
/** Everything that can be wrong with somebody else’s. */
export const WRONGS = ['tray', 'fan', 'drum', 'inks', 'order', 'snow', 'jam', 'heaven', 'code'] as const;
export type Wrong = (typeof WRONGS)[number];
/** Turns the alarm’s number round, which is what the note says to do. */
export const backwards = (code: string): string => [...code].reverse().join('');
export function broken(seed: number, wrongs: readonly Wrong[]): Machine {
  const roll = dice(seed);
  const any = (many: number): number => Math.floor(roll() * many);
  const serial = any(10);
  const right = latched(serial);
  const has = (wrong: Wrong): boolean => wrongs.includes(wrong);
  const mixed = [...INKS];
  // Everybody moves along by at least one, so that it can’t come out right.
  const along = 1 + any(3);
  const lumps = INKS.map(() => any(4));
  if (lumps.every((each) => !each)) lumps[any(4)] = 2;
  return {
    ...FINE,
    serial,
    paper: has('tray') ? null : 'a4',
    tinsel: has('fan') ? 3 + any(3) : 0,
    latches: has('drum') ? right.map((up, i) => (i === any(3) || roll() < 0.5 ? !up : up)).map((up, i, all) => (same(all, right) && i === 0 ? !up : up)) : [],
    slots: has('order') ? INKS.map((_, i) => mixed[(i + along) % 4]!) : INKS,
    lumps: has('inks') ? { soot: lumps[0]!, holly: lumps[1]!, star: lumps[2]!, berry: lumps[3]! } : FINE.lumps,
    dark: has('snow') ? 0 : 3,
    jam: has('jam') ? Array.from({ length: 1 + any(3) }, () => ({ way: roll() < 0.5 ? 'left' : 'right', turns: 2 + any(2) })) : [],
    heaven: has('heaven') ? FULL : any(3),
    code: has('code') ? String(1000 + any(9000)) : null,
  };
}
/** A call-out: a few things wrong at once, and more of them the longer you’ve been doing it. */
export function callOut(seed: number, done: number): Machine {
  const roll = dice(seed ^ 0x5eed);
  const bag = [...WRONGS];
  for (let i = bag.length - 1; i > 0; i -= 1) {
    const to = Math.floor(roll() * (i + 1));
    [bag[i], bag[to]] = [bag[to]!, bag[i]!];
  }
  return broken(seed, bag.slice(0, Math.min(6, 2 + Math.floor(done / 2))));
}
