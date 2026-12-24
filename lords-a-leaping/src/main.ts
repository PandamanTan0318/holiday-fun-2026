import { COURSES } from './dishes';
import { drawIcon } from './figures';
import { House, type Lord, LORDS, type Order, RATE, replay } from './house';
import { CONCLUSIONS, PEERS, WOES } from './lords';
import { Noises } from './sound';
import { Stage } from './stage';
import { bits, entry, merge, type Minutes, nextUp, open, reached, readMinutes, record, SAVED_AS, SOUND_AS, washedUp } from './store';
import { TITLES, titled, type TitleId } from './titles';

const find = <T extends HTMLElement = HTMLElement>(selector: string): T => document.querySelector<T>(selector)!;
const make = <K extends keyof HTMLElementTagNameMap>(tag: K, text = '', kind = ''): HTMLElementTagNameMap[K] => {
  const made = document.createElement(tag);
  if (text) made.textContent = text;
  if (kind) made.className = kind;
  return made;
};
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
    // Then it’s only for this evening.
  }
};

/** What the lords on the title page have been told to do. */
const DEMO: readonly Order[] = [{ tick: 387, lord: 0, title: 'rolls' }];
/** How many times faster hurrying is. */
const HURRY = 4;

const canvas = find<HTMLCanvasElement>('#dish');
const stage = new Stage(canvas);
const noises = new Noises(read(SOUND_AS) !== 'off');
const still = matchMedia('(prefers-reduced-motion: reduce)');

let minutes: Minutes = readMinutes(read(SAVED_AS));
let at = nextUp(minutes);
let house = new House(COURSES[0]!);
let playing = false;
let paused = false;
let fast = false;
let chosen: TitleId | null = null;
/** Set once the result of this sitting has been read out. */
let risen = false;
let endsIn = 0;
/** The pointer that’s held down on the dish. Everything waits while it is. */
let held: number | null = null;
let byKeys = false;

const course = (): (typeof COURSES)[number] => COURSES[at]!;
const present = ({ state }: Lord): boolean => state !== 'waiting' && state !== 'home' && state !== 'gone';

function save(): void {
  minutes = merge(readMinutes(read(SAVED_AS)), minutes);
  write(SAVED_AS, JSON.stringify(minutes));
}
function tell(words: string): void {
  find('#news').textContent = words;
}
function icon(id: TitleId): HTMLCanvasElement {
  const small = make('canvas');
  small.width = small.height = 138;
  small.setAttribute('aria-hidden', 'true');
  const pen = small.getContext('2d')!;
  pen.scale(3.45, 3.45);
  drawIcon(pen, id);
  return small;
}

// Dialogs. A press that was meant for whatever was here before doesn’t count.
let shown = 0;
function show(id: string): void {
  const dialog = find<HTMLDialogElement>(id);
  if (dialog.open) return;
  dialog.showModal();
  dialog.scrollTop = 0;
  dialog.querySelector('h2')?.focus({ preventScroll: true });
  shown = performance.now();
}
const shut = (id: string): void => find<HTMLDialogElement>(id).close();
const early = (): boolean => performance.now() - shown < 350;
const busy = (): boolean => document.querySelector('dialog[open]') !== null;

function count(): void {
  const { home, gone } = house;
  const { quorum } = course();
  const pips = find('#pips');
  pips.replaceChildren(...PEERS.map((_, i) => {
    const pip = make('i', '', i < home ? 'in' : i >= LORDS - gone ? 'gone' : '');
    if (i < quorum) pip.classList.add('mark');
    return pip;
  }));
  pips.setAttribute('aria-label', `${home} in, ${gone} gone, ${LORDS - home - gone} to come`);
  find('#tally').textContent = home >= quorum ? `${home} in. That’s a quorum.` : `${home} in, ${quorum} wanted`;
  const rise = find('#rise');
  rise.hidden = home < quorum && !house.over;
  rise.textContent = house.over ? 'Read the result' : 'The House will rise';
}
function honours(): void {
  if (chosen && house.left[chosen] <= 0) chosen = null;
  for (const button of document.querySelectorAll<HTMLButtonElement>('.honour')) {
    const id = button.dataset.id as TitleId;
    const left = house.left[id];
    button.querySelector('b')!.textContent = String(left);
    button.setAttribute('aria-pressed', String(chosen === id));
    button.setAttribute('aria-disabled', String(left <= 0));
    button.setAttribute('aria-label', `${titled(id).name}, ${left} left`);
  }
  const title = chosen && titled(chosen);
  find('#does').textContent = title ? `${title.name}. ${title.does}` : 'Choose an honour, then tap a lord.';
}
function choose(id: TitleId): void {
  if (house.left[id] <= 0) return noises.no();
  chosen = id;
  honours();
}
function press(id: string, on: boolean): void {
  find(id).setAttribute('aria-pressed', String(on));
}
function clock(): void {
  press('#pause', paused);
  press('#fast', fast);
}

/** Puts a dish on the table with the lid still on. */
function serve(which: number, speech = true): void {
  at = which;
  house = new House(course());
  risen = false;
  paused = fast = false;
  endsIn = 1.2;
  stage.target = null;
  held = null;
  stage.serve(course(), at);
  stage.paper = minutes.hats;
  document.body.dataset.stage = 'sitting';
  playing = !speech;
  find('#name').textContent = course().name;
  canvas.setAttribute('aria-label', `${course().name}: a dish with ten lords on it`);
  const offered = TITLES.filter(({ id }) => course().titles[id]);
  chosen = offered[0]!.id;
  const lost = find('#honours').contains(document.activeElement);
  find('#honours').replaceChildren(...offered.map(({ id, short }) => {
    const item = make('li');
    const button = make('button', '', 'honour');
    button.type = 'button';
    button.dataset.id = id;
    button.append(icon(id), make('span', short), make('b'));
    button.addEventListener('click', () => choose(id));
    item.append(button);
    return item;
  }));
  if (lost) canvas.focus({ preventScroll: true });
  tell('Choose an honour, then tap a lord.');
  honours();
  count();
  clock();
  scrollTo(0, 0);
  if (!speech) return;
  find('#served').textContent = `Dish ${at + 1} of ${COURSES.length}, on ${course().on}`;
  find('#opening-name').textContent = course().name;
  find('#speech').textContent = course().opening;
  // Only the ones that weren’t offered last time need explaining.
  const met = new Set(COURSES.slice(0, at).flatMap(({ titles }) => Object.keys(titles)));
  const fresh = offered.filter(({ id }) => !met.has(id));
  find('#offered').replaceChildren(...fresh.map(({ id, name, does }) => {
    const item = make('li');
    const words = make('span');
    words.append(make('strong', `${name}. `), does);
    item.append(icon(id), words);
    return item;
  }));
  find('#wanted').textContent = `${course().quorum} of the ten make a quorum.`;
  show('#opening');
  find('#serve').focus({ preventScroll: true });
}
function begin(): void {
  if (playing) return;
  playing = true;
  noises.fanfare();
}

function give(lord: Lord): void {
  const { name } = PEERS[lord.id]!;
  if (house.over) return;
  if (lord.state === 'sealed') {
    house.relieve(lord.id);
    noises.dub();
    tell(`${name} has sent the seal home.`);
    return;
  }
  if (!chosen) {
    tell('Choose an honour first.');
    return noises.no();
  }
  const why = house.refuses(lord, chosen);
  if (why) {
    tell(`${name}: ${why}`);
    return noises.no();
  }
  const title = titled(chosen);
  house.give(lord.id, chosen);
  noises.dub();
  tell(`Arise, ${name}, ${title.name}.`);
  honours();
}
/** Everybody before now, as they were, and then nothing after. */
function takeBack(seconds: number): void {
  if (!playing || house.tick === 0) return;
  const until = Math.max(0, house.tick - Math.round(seconds * RATE));
  house = replay(course(), house.orders.filter(({ tick }) => tick < until), until);
  house.news = [];
  risen = false;
  endsIn = 1.2;
  stage.target = null;
  if (!chosen) chosen = TITLES.find(({ id }) => house.left[id] > 0)?.id ?? null;
  honours();
  count();
  tell(`${seconds === 5 ? 'Five' : 'Ten'} seconds struck from the record.`);
}

function rise(): void {
  if (risen) return show('#result');
  risen = true;
  count();
  stage.target = null;
  held = null;
  const lords = house.lords.filter(({ state }) => state === 'home').map(({ id }) => id);
  const { quorum, id } = course();
  const before = entry(minutes, course());
  minutes = record(minutes, course(), lords, house.given);
  save();
  const carried = lords.length >= quorum;
  const full = lords.length === LORDS;
  if (carried) noises.verse();
  find('#verdict').textContent = full ? 'A full House' : carried ? 'The ayes have it' : 'No quorum';
  const honoursGiven = `${house.given} ${house.given === 1 ? 'honour' : 'honours'}`;
  const fewer = full && before.fewest > 0 && house.given < before.fewest;
  find('#reckoning').textContent = full
    ? `All ten in, for ${honoursGiven}.${fewer ? ` The fewest before was ${before.fewest}.` : before.fewest && before.fewest < house.given ? ` It’s been done with ${before.fewest}.` : ''}`
    : carried
      ? `${lords.length} in, for ${honoursGiven}. This is what they concluded.`
      : `${lords.length || 'Nobody'} in, and it takes ${quorum}.`;
  find('#reached').replaceChildren(...lords.map((lord) => conclusion(id, lord)));
  const next = find('#next');
  const last = at === COURSES.length - 1;
  next.textContent = !carried ? 'Try again' : last ? (minutes.letter ? 'Back to the first dish' : 'There’s a letter for you') : 'Next dish';
  find('#again').hidden = !carried;
  show('#result');
}
function conclusion(id: (typeof COURSES)[number]['id'], lord: number, known = true): HTMLLIElement {
  const item = make('li', '', known ? '' : 'absent');
  item.append(make('b', PEERS[lord]!.name), known ? CONCLUSIONS[id][lord]! : 'hasn’t concluded anything yet.');
  return item;
}

find('#begin').addEventListener('click', () => {
  noises.verse();
  serve(nextUp(minutes));
});
find('#serve').addEventListener('click', () => !early() && shut('#opening'));
find('#opening').addEventListener('close', () => {
  begin();
  canvas.focus({ preventScroll: true });
});
find('#next').addEventListener('click', () => {
  if (early()) return;
  shut('#result');
  if (house.home < course().quorum) return serve(at, false);
  if (at < COURSES.length - 1) return serve(at + 1);
  if (minutes.letter) return serve(0);
  show('#letter');
});
find('#again').addEventListener('click', () => {
  if (early()) return;
  shut('#result');
  serve(at, false);
});
find('#rethink').addEventListener('click', () => {
  if (early()) return;
  shut('#result');
  takeBack(10);
  paused = true;
  clock();
  tell('Ten seconds struck from the record. Press play when you’re ready.');
});
// Escape is the same as wanting to look at the dish a bit longer.
find('#result').addEventListener('close', () => {
  if (!house.over) {
    risen = false;
    endsIn = 1.2;
  }
  canvas.focus({ preventScroll: true });
});
find('#fold').addEventListener('click', () => !early() && shut('#letter'));
find('#letter').addEventListener('close', () => {
  minutes = { ...minutes, letter: true, hats: true };
  save();
  serve(0);
});

find('#back').addEventListener('click', () => takeBack(5));
find('#restart').addEventListener('click', () => serve(at, false));
find('#clerk').addEventListener('click', () => tell(course().hint));
find('#rise').addEventListener('click', rise);
find('#pause').addEventListener('click', () => {
  paused = !paused;
  clock();
});
find('#fast').addEventListener('click', () => {
  fast = !fast;
  clock();
});
const sound = (): void => {
  press('#sound', noises.playing);
  write(SOUND_AS, noises.playing ? 'on' : 'off');
};
// After a press with a finger or a mouse, the keys belong to the dish again.
find('main').addEventListener('click', (event) => {
  if (event.detail > 0 && !busy() && document.body.dataset.stage === 'sitting') canvas.focus({ preventScroll: true });
});
addEventListener('storage', ({ key, newValue }) => {
  if (key !== SAVED_AS) return;
  minutes = merge(minutes, readMinutes(newValue));
  stage.paper = minutes.hats;
});
find('#sound').addEventListener('click', () => {
  noises.playing = !noises.playing;
  sound();
});
press('#sound', noises.playing);

find('#open-dishes').addEventListener('click', () => {
  minutes = merge(readMinutes(read(SAVED_AS)), minutes);
  find('#menu').replaceChildren(...COURSES.map((dish, i) => {
    const item = make('li');
    const button = make('button', '', 'dish');
    button.type = 'button';
    const small = make('canvas');
    small.width = 400;
    small.height = 225;
    small.setAttribute('aria-hidden', 'true');
    Stage.miniature(small, dish, i);
    const { best, fewest } = entry(minutes, dish);
    const ready = open(minutes, i);
    button.disabled = !ready;
    button.classList.toggle('full', best === LORDS);
    button.append(small, make('strong', dish.name), make('span', !ready ? 'Not served yet' : best === LORDS ? `Full House, ${fewest} given` : best ? `${best} in, ${dish.quorum} wanted` : `${dish.quorum} wanted`));
    button.addEventListener('click', () => {
      if (early()) return;
      shut('#dishes');
      serve(i);
    });
    item.append(button);
    return item;
  }));
  const hats = find('#hats');
  hats.hidden = !minutes.letter;
  hats.querySelector('input')!.checked = minutes.hats;
  show('#dishes');
});
find('#hats input').addEventListener('change', (event) => {
  minutes = { ...minutes, hats: (event.target as HTMLInputElement).checked };
  stage.paper = minutes.hats;
  save();
});
find('#open-minutes').addEventListener('click', () => {
  minutes = merge(readMinutes(read(SAVED_AS)), minutes);
  const total = COURSES.length * LORDS;
  const sum = reached(minutes);
  find('#sum').textContent = sum ? `${sum} of ${total} conclusions reached, none of them sound.` : 'Nobody has concluded anything yet. Get a lord to the door, and it’ll be written down here.';
  const known = COURSES.filter((dish) => entry(minutes, dish).in);
  find('#book').replaceChildren(...known.flatMap((dish) => {
    const seen = entry(minutes, dish).in;
    const list = make('ol');
    list.append(...PEERS.map((_, lord) => conclusion(dish.id, lord, (seen & (1 << lord)) > 0)));
    return [make('h3', `${dish.name}, ${bits(seen)} of ${LORDS}`), list];
  }));
  show('#minutes');
});
for (const id of ['#dishes', '#minutes']) {
  const dialog = find<HTMLDialogElement>(id);
  dialog.querySelector('.shut')!.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => document.body.dataset.stage === 'sitting' && canvas.focus({ preventScroll: true }));
  dialog.addEventListener('click', (event) => {
    // Pressing a button with a key counts as a click in the corner of the window.
    if (event.target !== dialog || early()) return;
    const { left, right, top, bottom } = dialog.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) dialog.close();
  });
}

/** Whoever’s nearest, and would rather somebody who can have what’s on offer. */
function nearest(event: PointerEvent): number | null {
  const { x, y } = stage.where(event.clientX, event.clientY);
  const unit = canvas.getBoundingClientRect().width / 408;
  const reach = Math.max(15, (event.pointerType === 'mouse' ? 18 : 34) / unit);
  let best: number | null = null;
  let least = reach;
  for (const lord of house.lords) {
    if (!present(lord)) continue;
    const able = lord.state === 'sealed' || (chosen !== null && house.refuses(lord, chosen) === null);
    // In a crowd, whoever’s in front.
    const far = Math.hypot(lord.x - x, lord.y - 8 - y) + (able ? 0 : 7) - lord.x * lord.way * 0.001;
    if (far < least) {
      least = far;
      best = lord.id;
    }
  }
  return best;
}
canvas.addEventListener('pointerdown', (event) => {
  if (!playing || held !== null || event.button !== 0) return;
  held = event.pointerId;
  byKeys = false;
  canvas.setPointerCapture(event.pointerId);
  stage.target = nearest(event);
});
canvas.addEventListener('pointermove', (event) => {
  if (!playing || (held === null ? event.pointerType !== 'mouse' : held !== event.pointerId)) return;
  byKeys = false;
  stage.target = nearest(event);
});
canvas.addEventListener('pointerup', (event) => {
  if (held !== event.pointerId) return;
  held = null;
  const id = nearest(event);
  if (id !== null) give(house.lords[id]!);
  if (event.pointerType !== 'mouse') stage.target = null;
});
const letGo = (event: PointerEvent): void => {
  if (held === event.pointerId) held = null;
  if (held === null && !byKeys) stage.target = null;
};
canvas.addEventListener('pointercancel', letGo);
canvas.addEventListener('lostpointercapture', (event) => held === event.pointerId && letGo(event));
canvas.addEventListener('pointerleave', letGo);

function step(way: 1 | -1): void {
  const row = house.lords.filter(present).sort((a, b) => a.x - b.x || a.id - b.id);
  if (!row.length) return;
  const now = row.findIndex(({ id }) => id === stage.target);
  const lord = row[now < 0 ? (way > 0 ? 0 : row.length - 1) : (now + way + row.length) % row.length]!;
  stage.target = lord.id;
  byKeys = true;
  tell(PEERS[lord.id]!.name);
}
addEventListener('keydown', (event) => {
  const on = event.target as HTMLElement;
  const button = on.closest<HTMLElement>('button, a, input');
  // Leaning on Enter shouldn’t press whatever turns up next.
  if (event.repeat && button && (event.key === 'Enter' || event.key === ' ')) return event.preventDefault();
  if (event.ctrlKey || event.altKey || event.metaKey || busy()) return;
  const key = event.key.toLowerCase();
  if (key === 'm' && !event.repeat) return find('#sound').click();
  if (document.body.dataset.stage !== 'sitting' || event.repeat) return;
  if (/^[1-8]$/.test(key)) document.querySelectorAll<HTMLButtonElement>('.honour')[Number(key) - 1]?.click();
  else if (key === 'arrowright' || key === 'arrowleft') step(key === 'arrowright' ? 1 : -1);
  else if (key === 'enter' && (!button || (byKeys && button.dataset.id === chosen))) {
    const lord = stage.target === null ? undefined : house.lords[stage.target];
    if (lord && present(lord)) give(lord);
  } else if (key === ' ' && !button) find('#pause').click();
  else if (key === 'f') find('#fast').click();
  else if (key === 'z' || key === 'backspace') takeBack(5);
  else if (key === 'r') find('#restart').click();
  else return;
  event.preventDefault();
});

function live(before: number): void {
  for (const happening of house.news) {
    stage.hear(happening, house);
    if (document.body.dataset.stage === 'sitting') {
      noises.hear(happening, house.home);
      const { what } = happening;
      if (what === 'fell' || what === 'wet' || what === 'singed' || what === 'over') tell(`${PEERS[happening.lord]!.name} ${WOES[what]}`);
      if (what === 'bump') tell(`${PEERS[happening.lord]!.name} has built stairs into a wall. If they’re too short, start further back.`);
    }
  }
  if (house.news.some(({ what }) => what === 'home' || what in WOES)) {
    count();
    if (document.body.dataset.stage === 'sitting' && before < course().quorum && house.home >= course().quorum) tell(`${house.home} in. That’s a quorum.`);
  }
  house.news = [];
}
let last = 0;
let owed = 0;
let time = 0;
function frame(now: number): void {
  const seconds = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  const title = document.body.dataset.stage === 'title';
  const moving = title || (playing && !paused && held === null && !busy());
  if (moving) {
    time += seconds;
    const before = house.home;
    owed += seconds * RATE * (fast && !title ? HURRY : 1);
    for (; owed >= 1; owed--) {
      if (title) for (const { tick, lord, title } of DEMO) if (tick === house.tick) house.give(lord, title!);
      house.step();
    }
    live(before);
    if (house.over) {
      endsIn -= seconds;
      if (endsIn <= 0) {
        if (title) house = new House(COURSES[0]!);
        else if (!risen) rise();
        if (title) endsIn = 1.2;
      }
    }
  }
  stage.calm = still.matches;
  stage.draw(house, moving ? seconds : 0, time);
  requestAnimationFrame(frame);
}

const fit = (): void => stage.resize(canvas.clientWidth, devicePixelRatio || 1);
new ResizeObserver(fit).observe(canvas);
stage.serve(COURSES[0]!, 0);
stage.paper = minutes.hats;
fit();
if (washedUp(minutes)) find('#begin').textContent = minutes.letter ? 'Be seated again' : 'Carry on';
void document.fonts?.load("700 12px 'Libre Caslon Text'").catch(() => undefined);
requestAnimationFrame(frame);

