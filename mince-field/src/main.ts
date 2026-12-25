import { ANIMALS, BANG, hills, HOLLY, icon, LINE, PIE, strokes } from './art';
import { clearing, says, sees, think, type Field, type Kind } from './field';
import { Noise } from './sound';
import { fieldOf, finished, KEPT_AS, NEW, readKept, SOUND_AS, type Here, type Kept } from './store';
import { advice, BANGS, BLURB, COUNTS, ENDING, LAST, NAMES, RULES, SIZES, STOPS, type Free } from './words';

const $ = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;
const read = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key: string, value: string): void => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // It’ll be forgotten, then.
  }
};
function make<K extends keyof HTMLElementTagNameMap>(tag: K, with_: Partial<HTMLElementTagNameMap[K]> = {}, ...inside: readonly (Node | string)[]): HTMLElementTagNameMap[K] {
  const made = Object.assign(document.createElement(tag), with_);
  made.append(...inside);
  return made;
}
/** Only ever for pictures that were drawn here. */
const drawn = (svg: string, className: string): HTMLElement => make('span', { className, innerHTML: svg });
const noise = new Noise(read(SOUND_AS) !== 'off');
const still = matchMedia('(prefers-reduced-motion: reduce)');

let kept: Kept = readKept(read(KEPT_AS));
let field: Field = fieldOf({ stop: 0, here: null });
let here: Here = { size: null, seed: 0, open: [], holly: [], bangs: [] };
let squares: HTMLButtonElement[] = [];
/** Whoever’s being listened to, and what the shepherd’s pointing at. */
let asked: number | null = null;
let near: number | null = null;
let told: readonly number[] = [];
let marked: readonly number[] = [];
let sprig = false;
let turned = -Infinity;
let holding: ReturnType<typeof setTimeout> | undefined;
let held = false;
let leaving: ReturnType<typeof setTimeout> | undefined;
const save = (some: Partial<Kept>): void => {
  kept = { ...kept, ...some };
  write(KEPT_AS, JSON.stringify(kept));
};

/* ---- The field ---- */
const place = (at: number): string => `Row ${Math.floor(at / field.wide) + 1}, square ${(at % field.wide) + 1}`;
const has = { open: (at: number) => here.open.includes(at), holly: (at: number) => here.holly.includes(at), bang: (at: number) => here.bangs.includes(at) };
const over_ = (): boolean => finished(field, here.open);
function label(at: number): string {
  const who = field.who[at];
  if (has.open(at) && who) return `${place(at)}: ${NAMES[who].toLowerCase()}, ${says(field, at)}`;
  if (has.bang(at)) return `${place(at)}: a pie that’s gone off`;
  if (over_()) return `${place(at)}: a pie`;
  return `${place(at)}: ${has.holly(at) ? 'holly' : 'snow'}`;
}
function sow(): void {
  $('play').style.setProperty('--wide', String(field.wide));
  $('play').style.setProperty('--high', String(field.high));
  squares = field.pies.map((_, at) => {
    const button = make('button', { type: 'button', tabIndex: field.clear[0] === at ? 0 : -1 });
    button.dataset.at = String(at);
    return button;
  });
  $('field').replaceChildren(...squares);
  $('who').replaceChildren(...[...new Set(field.who)].flatMap((kind) => (kind ? [make('li', {}, drawn(icon(ANIMALS[kind]), 'face'), reach(kind), make('span', {}, COUNTS[kind]))] : [])));
}
/** A little plan of what somebody’s counting. */
function reach(kind: Kind): HTMLElement {
  const size = { wide: 5, high: 5 };
  const all = sees(size, kind, 12);
  return drawn(`<svg viewBox="0 0 50 50" aria-hidden="true">${Array.from({ length: 25 }, (_, i) => `<rect x="${(i % 5) * 10 + 1}" y="${Math.floor(i / 5) * 10 + 1}" width="8" height="8" rx="1.500" fill="${i === 12 ? LINE : all.includes(i) ? '#c2412d' : '#e2dac6'}"/>`).join('')}</svg>`, 'reach');
}
const shown = new Map<HTMLButtonElement, string>();
function refresh(): void {
  const done = over_();
  const to = near ?? asked;
  const seen = to !== null && has.open(to) ? new Set(sees(field, field.who[to]!, to)) : null;
  squares.forEach((button, at) => {
    const who = field.who[at];
    const state = has.open(at) ? `open ${who!}` : has.bang(at) ? 'bang' : done ? 'pie' : has.holly(at) ? 'holly' : 'snow';
    if (shown.get(button) !== state) {
      const was = shown.get(button);
      shown.set(button, state);
      const snow = `<svg class="dabs" viewBox="0 0 40 40" aria-hidden="true"><path d="${strokes(at + 1, 3, 4, 30, 32, 6, 9, -0.35)}" stroke="#c3cdd1" stroke-width="1.300" fill="none"/></svg>`;
      const grass = `<svg class="dabs" viewBox="0 0 40 40" aria-hidden="true"><path d="${strokes(at + 90, 2, 3, 34, 34, 13, 8, -1.2)}" stroke="#b3a56e" stroke-width="1.100" fill="none"/></svg>`;
      button.innerHTML = state.startsWith('open') ? `${grass}${icon(ANIMALS[who!], 'animal')}` : state === 'bang' ? grass + icon(BANG, 'thing') : state === 'pie' ? grass + icon(PIE, 'thing') : state === 'holly' ? snow + icon(HOLLY, 'thing') : snow;
      if (state.startsWith('open')) button.append(make('b', { className: says(field, at) === 'lots' ? 'lots' : '' }, says(field, at)));
      button.className = state;
      if (was && !still.matches) button.classList.add('new');
    }
    button.classList.toggle('seen', !!seen?.has(at));
    button.classList.toggle('asked', (to === at && !!seen) || told.includes(at));
    button.classList.toggle('marked', marked.includes(at));
    button.setAttribute('aria-label', label(at) + (marked.includes(at) ? ', marked by the shepherd' : told.includes(at) ? ', one to listen to' : ''));
  });
  const left = field.pies.filter(Boolean).length - here.holly.length - here.bangs.length;
  $('left').textContent = done ? 'All clear' : left < 0 ? `${-left} too much holly` : `${left} ${left === 1 ? 'pie' : 'pies'} to find`;
  $('boots').setAttribute('aria-pressed', String(!sprig));
  $('sprig').setAttribute('aria-pressed', String(sprig));
}
function say(words: string): void {
  $('said').textContent = words;
  $('heard').textContent = words;
}
const keep = (some: Partial<Here>): void => {
  here = { ...here, ...some };
  save(here.size ? { out: here } : { here });
};
function clear(at: number): void {
  if (over_() || has.bang(at)) return;
  if (has.open(at)) {
    asked = asked === at ? null : at;
    refresh();
    return say(asked === null ? '' : `${NAMES[field.who[at]!]}, ${says(field, at)}. ${COUNTS[field.who[at]!]}`);
  }
  if (has.holly(at)) return say('There’s holly on that one. Take it off first, if you’re sure.');
  marked = [];
  told = [];
  asked = null;
  if (field.pies[at]) {
    // It’s one less to worry about.
    keep({ bangs: [...here.bangs, at] });
    if (!here.size) save({ bangs: kept.bangs + 1 });
    noise.bang();
    refresh();
    if (!still.matches) {
      $('field').classList.remove('shaken');
      void $('field').offsetWidth;
      $('field').classList.add('shaken');
    }
    return say(BANGS[(here.bangs.length * 3 + at) % BANGS.length]!);
  }
  const fresh = clearing(field, new Set(here.open), at);
  keep({ open: [...here.open, ...fresh], holly: here.holly.filter((each) => !fresh.includes(each)) });
  noise.step(fresh.length);
  refresh();
  say(over_() ? 'All clear.' : fresh.length > 1 ? `That’s ${fresh.length} squares clear.` : '');
  if (over_()) {
    $('play').inert = true;
    leaving = setTimeout(finish, still.matches ? 300 : 1500);
  } else if (!$('said').textContent) $('heard').textContent = label(at);
}
function plant(at: number): void {
  if (over_() || has.open(at) || has.bang(at)) return;
  keep({ holly: has.holly(at) ? here.holly.filter((each) => each !== at) : [...here.holly, at] });
  marked = marked.filter((each) => each !== at);
  if (!marked.length) told = [];
  noise.holly();
  refresh();
  $('said').textContent = '';
  $('heard').textContent = label(at);
}
/** Works out what could be known from here, and points at the first bit that isn’t yet. */
function ask(): void {
  if (over_()) return;
  noise.ask();
  asked = null;
  told = [];
  const wrong = here.holly.filter((at) => !field.pies[at]);
  if (wrong.length) {
    marked = wrong.slice(0, 1);
    refresh();
    return say('Somebody’s put holly where there isn’t a pie. It’s marked. I’m not saying who.');
  }
  const known: (boolean | null)[] = field.pies.map((_, at) => (has.open(at) ? false : has.bang(at) ? true : null));
  for (;;) {
    const next = think(field, known, here.open);
    if (!next) return say('I’m a shepherd, not a baker.');
    const fresh = next.pies.filter((at) => !has.holly(at));
    if (next.safe.length || fresh.length) {
      marked = next.safe.length ? next.safe : fresh;
      told = next.from;
      refresh();
      const where = (list: readonly number[]): string => list.map((at) => place(at).toLowerCase()).join('; ');
      const words = advice(told.map((at) => field.who[at]!), next.safe.length > 0, marked.length);
      say(words);
      $('heard').textContent = `${words} ${told.length ? `Listen to ${where(told)}. ` : ''}Marked: ${where(marked)}.`;
      return;
    }
    for (const at of next.pies) known[at] = true;
  }
}

/* ---- Cards ---- */
addEventListener('click', (event) => {
  // The rest of a double click belongs to whatever was there for the first of it.
  if (event.detail > 1 && performance.now() - turned < 600) {
    event.preventDefault();
    event.stopPropagation();
  }
}, true);
addEventListener('keydown', (event) => {
  pressing = false;
  if (event.repeat && (event.key === 'Enter' || event.key === ' ') && event.target instanceof HTMLButtonElement) event.preventDefault();
}, true);
const button = (words: string, onclick: () => void, className = 'big'): HTMLButtonElement => make('button', { type: 'button', className, onclick }, words);
const para = (words: string, className = ''): HTMLElement => make('p', { className }, words);
const many = (number: number, one: string, more: string): string => `${number} ${number === 1 ? one : more}`;
function put(name: string, big: boolean, words: readonly HTMLElement[], ...buttons: readonly HTMLElement[]): void {
  turned = performance.now();
  $('card').replaceChildren(make(big ? 'h1' : 'h2', { id: 'card-name' }, name), make('div', { id: 'card-words' }, ...words), make('div', { className: 'row' }, ...buttons));
  $('over').hidden = false;
  $('play').inert = true;
  scrollTo(0, 0);
  $('card').focus({ preventScroll: true });
}
function road(): void {
  const stop = Math.min(kept.stop, STOPS.length);
  const { width, height } = $('hills').getBoundingClientRect();
  $('hills').innerHTML = hills(stop / STOPS.length, stop >= 5, width / Math.max(height, 1));
}
addEventListener('resize', road);
function title(): void {
  rest();
  here = { size: null, seed: 0, open: [], holly: [], bangs: [] };
  $('play').hidden = true;
  road();
  const { stop, done, crossed, clean, out } = kept;
  const middle = !!kept.here || (stop > 0 && stop <= LAST);
  const others = `You’ve been across ${many(crossed, 'other field', 'other fields')}, ${crossed === 1 ? (clean ? 'without a bang' : 'with a bang') : clean === crossed ? 'all without a bang' : clean ? `${clean} without a bang` : 'none without a bang'}.`;
  const frees = SIZES.map(({ id, name }) => button(name, () => wander(id), 'plain'));
  put(
    'The Mince Field',
    true,
    [
      ...(done ? [para('Mrs Pargeter’s pies are on a plate these days. Everybody else’s are still out there.')] : [para(BLURB), para(RULES)]),
      ...(crossed ? [para(others, 'small')] : []),
    ],
    ...(middle ? [button(done ? 'Carry on up to Mrs Pargeter’s' : 'Carry on', () => (kept.here ? enter(kept.here) : arrive()))] : done ? [] : [button('Set off', arrive)]),
    ...(done ? [...(out ? [button(`Back to ${SIZES.find(({ id }) => id === out.size)!.name.replace('A ', 'the ')}`, () => enter(out))] : []), ...frees] : []),
    ...(done && !middle ? [button('Go up to Mrs Pargeter’s again', again, 'plain')] : []),
  );
}
function again(): void {
  save({ stop: 0, here: null, bangs: 0 });
  arrive();
}
/** At the gate of the next one. */
function arrive(): void {
  const { name, words, meets } = STOPS[Math.min(kept.stop, LAST)]!;
  road();
  put(name, false, [para(words), ...(meets ? [make('div', { className: 'meet' }, drawn(icon(ANIMALS[meets]), 'face'), reach(meets), para(COUNTS[meets]))] : [])], button(meets && kept.stop ? `Hello, ${NAMES[meets].toLowerCase()}` : 'Go in', () => {
    enter({ size: null, seed: STOPS[Math.min(kept.stop, LAST)]!.seed, open: [], holly: [], bangs: [] });
  }));
}
function wander(size: Free): void {
  enter({ size, seed: Math.floor(Math.random() * 0xffffffff), open: [], holly: [], bangs: [] });
}
/** Nothing that was about to happen should happen now. */
function rest(): void {
  clearTimeout(leaving);
  clearTimeout(holding);
  held = false;
  near = null;
  asked = null;
  marked = [];
  told = [];
  $('field').classList.remove('shaken');
}
function enter(into: Here): void {
  rest();
  here = into;
  field = fieldOf({ stop: kept.stop, here });
  // The gate’s clear, and so’s wherever somebody’s been already.
  const open = new Set(here.open);
  for (const at of field.clear) for (const each of clearing(field, open, at)) open.add(each);
  keep({ open: [...open], holly: here.holly.filter((at) => !open.has(at)) });
  sprig = false;
  shown.clear();
  sow();
  road();
  $('where').textContent = here.size ? SIZES.find(({ id }) => id === here.size)!.name : STOPS[Math.min(kept.stop, LAST)]!.name;
  $('play').hidden = false;
  $('over').hidden = true;
  $('play').inert = false;
  turned = performance.now();
  refresh();
  say('');
  if (over_()) return finish();
  scrollTo(0, 0);
  squares[field.clear[0]!]!.focus({ preventScroll: true });
}
function finish(): void {
  const bangs = here.bangs.length;
  if (here.size) {
    const { size } = here;
    save({ out: null, crossed: kept.crossed + 1, clean: kept.clean + (bangs ? 0 : 1) });
    noise.sing(kept.crossed);
    return put(bangs ? 'You’re across' : 'Not a crumb', false, [para(bangs ? `${many(bangs, 'pie', 'pies')} went off. ${bangs > 2 ? 'You can see where you’ve been from the next village.' : 'It happens.'}` : 'Every pie’s still where it was, and so is everybody’s hat.')], button('Another one', () => wander(size)), button('Go home', title, 'plain'));
  }
  if (kept.stop >= LAST) return hello();
  const { after } = STOPS[kept.stop]!;
  noise.sing(kept.stop);
  put(bangs ? 'You’re across' : 'Not a crumb', false, [para(after), ...(bangs ? [para(`${many(bangs, 'pie', 'pies')} went off.`, 'small')] : [])], button('Up to the next one', () => {
    save({ stop: kept.stop + 1, here: null });
    arrive();
  }));
}
/** What it says, if you’re standing in the right place. */
function hello(): void {
  const plan = drawn(`<svg viewBox="0 0 ${field.wide * 10} ${field.high * 10}" role="img" aria-label="The garden from above. The pies spell HI.">${field.pies.map((pie, at) => (pie ? `<circle cx="${(at % field.wide) * 10 + 5}" cy="${Math.floor(at / field.wide) * 10 + 5}" r="4.300" fill="#d79a4b" stroke="${LINE}" stroke-width="1"/>` : '')).join('')}</svg>`, 'plan');
  put('Oh', false, [plan, ...ENDING.seen.map((each) => para(each))], button('Knock on the door', () => {
    noise.verse();
    put('Mrs Pargeter', false, ENDING.door.map((each) => para(each)), button('Take one', () => {
      const { bangs } = kept;
      save({ stop: STOPS.length, here: null, done: true });
      road();
      put('Thank you, Mrs Pargeter', false, [drawn(icon(PIE), 'plan pie'), ...ENDING.pie.map((each) => para(each)), para(bangs ? `${many(bangs, 'pie', 'pies')} went off on the way up.` : 'Nothing went off on the way up. She’s very impressed.', 'small')], button('Go home', title));
    }));
  }));
}

/* ---- Hands ---- */
const field_ = $('field');
const which = (event: Event): number | null => {
  const at = (event.target as HTMLElement).closest<HTMLElement>('[data-at]')?.dataset.at;
  return at === undefined ? null : Number(at);
};
/** Whether it’s a finger or a pen that’s down, and not a mouse. */
let pressing = false;
let from: readonly [number, number] = [0, 0];
field_.addEventListener('pointerdown', (event) => {
  held = false;
  clearTimeout(holding);
  const at = which(event);
  pressing = event.pointerType !== 'mouse' && event.button === 0;
  if (at === null || !pressing || has.open(at) || has.bang(at)) return;
  from = [event.clientX, event.clientY];
  holding = setTimeout(() => {
    held = true;
    plant(at);
  }, 420);
});
for (const kind of ['pointerup', 'pointercancel', 'pointerleave'] as const) {
  field_.addEventListener(kind, () => {
    clearTimeout(holding);
    if (kind === 'pointercancel') held = false;
  });
}
field_.addEventListener('pointermove', (event) => {
  if (Math.hypot(event.clientX - from[0], event.clientY - from[1]) > 12) clearTimeout(holding);
});
field_.addEventListener('contextmenu', (event) => {
  event.preventDefault();
  const at = which(event);
  // A finger or a pen that’s held down has done its own, or is about to.
  if (at !== null && !pressing) plant(at);
});
field_.addEventListener('click', (event) => {
  const at = which(event);
  if (at === null) return;
  const was = held;
  held = false;
  if (was && event.detail) return;
  if (sprig && !has.open(at)) plant(at);
  else clear(at);
});
field_.addEventListener('focusin', (event) => {
  const at = which(event);
  for (const [i, each] of squares.entries()) each.tabIndex = i === at ? 0 : -1;
});
field_.addEventListener('pointerover', (event) => {
  const at = which(event);
  if (event.pointerType !== 'mouse') return;
  near = at !== null && has.open(at) ? at : null;
  refresh();
});
field_.addEventListener('pointerleave', (event) => {
  if (event.pointerType !== 'mouse') return;
  near = null;
  refresh();
});
field_.addEventListener('keydown', (event) => {
  const at = which(event);
  if (at === null || event.altKey || event.ctrlKey || event.metaKey) return;
  const way = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[event.key];
  if (way) {
    event.preventDefault();
    const [x, y] = [(at % field.wide) + way[0]!, Math.floor(at / field.wide) + way[1]!];
    if (x >= 0 && x < field.wide && y >= 0 && y < field.high) squares[y * field.wide + x]!.focus();
  } else if ((event.key === 'f' || event.key === 'F') && !event.repeat) plant(at);
});
$('boots').onclick = () => {
  sprig = false;
  refresh();
};
$('sprig').onclick = () => {
  sprig = true;
  refresh();
};
$('ask').onclick = ask;
const sound = $('sound');
const hush = (loud: boolean): void => {
  noise.playing = loud;
  sound.setAttribute('aria-pressed', String(loud));
  write(SOUND_AS, loud ? 'on' : 'off');
};
sound.setAttribute('aria-pressed', String(noise.playing));
sound.onclick = () => hush(!noise.playing);
addEventListener('keydown', (event) => {
  if (!event.altKey && !event.ctrlKey && !event.metaKey && !event.repeat && (event.key === 'm' || event.key === 'M')) hush(!noise.playing);
});
document.addEventListener('visibilitychange', () => noise.wait(document.hidden));
// Another tab’s been across. This one catches up.
addEventListener('storage', (event) => {
  if (event.key !== KEPT_AS && event.key !== null) return;
  const was = JSON.stringify(kept);
  kept = event.newValue === null ? NEW : readKept(event.newValue);
  if (JSON.stringify(kept) !== was) title();
});
title();
