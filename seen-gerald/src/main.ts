import { Sound } from './audio';
import { Camera } from './camera';
import { eveningOf } from './evenings';
import { describe } from './looks';
import { GERALD, SUNDAYS } from './lost';
import { Market, type Person } from './market';
import { CAROUSEL, PLACES, placeAt, PROPS, type Point } from './places';
import { quip, THINGS, TOO_SOON } from './quips';
import { BOOK_AS, candles, furthest, isDone, MUTED_AS, NEW_NIGHT, readBook, type Book } from './store';
import { View } from './view';
import { drawWreath } from './wreath';

/** How far a press may slide and still be a tap, in CSS pixels. */
const SLIP = 9;
/** How long a found ticket and its person stay before they go. */
const FOUND_MS = 3400;
const SPEECH_MS = 3200;
/** How long the keyboard has to rest before anyone is described. */
const SETTLE_MS = 350;

function find<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Missing ${selector}`);
  return element;
}
function make<K extends keyof HTMLElementTagNameMap>(tag: K, text = ''): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  element.textContent = text;
  return element;
}
function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // Storage can be blocked.
  }
}
function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Nothing to be done: the evening lasts as long as the page.
  }
}

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const canvas = find<HTMLCanvasElement>('#market');
const bubble = find<HTMLElement>('#bubble');
const news = find<HTMLElement>('#news');
const desk = find<HTMLElement>('#desk');
const tickets = find<HTMLOListElement>('#wanted');
const onward = find<HTMLButtonElement>('#onward');
const evenings = find<HTMLDialogElement>('#evenings');
const homeSafe = find<HTMLDialogElement>('#home-safe');
const camera = new Camera();
const view = new View(canvas);
const sound = new Sound(read(MUTED_AS) !== 'yes');

let book: Book = readBook(read(BOOK_AS));
let market = new Market(eveningOf(book.at), book.at);
/** Things that are to happen in a moment, but not if the evening changes first. */
let pending = new Set<number>();
function soon(act: () => void, ms: number): void {
  const timer = window.setTimeout(() => {
    pending.delete(timer);
    act();
  }, ms);
  pending.add(timer);
}

const nameOf = (number: number): string => SUNDAYS[number - 1]?.name ?? `Evening ${number}`;
const reading = (): boolean => evenings.open || homeSafe.open;

// --- Drawing ------------------------------------------------------------

/** With reduced motion, only what changes is drawn. */
let awakeUntil = 0;
const stir = (ms = 400): void => void (awakeUntil = Math.max(awakeUntil, performance.now() + ms));

function arrange(): void {
  const { clientWidth: wide, clientHeight: high } = canvas;
  if (!wide || !high) return;
  view.resize(wide, high);
  // Whatever the tickets leave free. They are along the bottom, or down the side.
  const box = (onward.hidden ? tickets : onward).getBoundingClientRect();
  const aside = getComputedStyle(tickets).flexDirection === 'column';
  const free = box.width > 0 && !aside ? box.top - 6 : high;
  camera.frame = { left: 0, top: 0, right: aside ? desk.getBoundingClientRect().left - 4 : wide, bottom: Math.max(high * 0.4, free) };
  camera.keepIn();
  stir();
}
/** A new size empties the canvas, so it waits until just before the next drawing. */
let resized = false;
const watcher = new ResizeObserver(() => {
  resized = true;
  stir();
});
watcher.observe(canvas);
watcher.observe(tickets);

let lantern: Point | null = null;
let sighting = false;
/** Whoever is being shown, wherever they get to. */
let ring: (() => Point) | null = null;
/** Keep up with them, until somebody takes the camera elsewhere. */
let following = false;

const middle = (): Point => ({ x: camera.x, y: camera.y });

let previous = performance.now();
let pushed: Point = { x: 0, y: 0 };
function frame(now: number): void {
  requestAnimationFrame(frame);
  // The first frame can be stamped earlier than the script that asked for it.
  const seconds = Math.max(0, Math.min(0.05, (now - previous) / 1000));
  previous = now;
  if (resized) {
    resized = false;
    arrange();
  }
  if (pushed.x || pushed.y) {
    camera.pan(-pushed.x * seconds * 620, -pushed.y * seconds * 620);
    settled();
    stir();
  }
  if (ring && following && !calm.matches) camera.goTo(ring(), Math.max(camera.zoom, 1.1), false);
  camera.advance(seconds);
  const far = Math.hypot(CAROUSEL.x - camera.x, CAROUSEL.y - camera.y);
  sound.play(Math.max(0, 1 - far / 1500), Math.max(-1, Math.min(1, (CAROUSEL.x - camera.x) / 900)), market.evening.twist !== 'dark' || market.finished);
  if (calm.matches && market.calmDown(seconds)) stir(100);
  if (calm.matches && now > awakeUntil) return;
  if (!calm.matches) market.advance(seconds);
  view.draw(market, camera, calm.matches ? 9 : seconds, {
    lantern: lantern && !sighting ? camera.toWorld(lantern) : middle(),
    ring: ring?.() ?? null,
    sight: sighting ? middle() : null,
    calm: calm.matches,
  });
  if (view.stale) stir(100);
  placeBubble();
}

// --- Speech -------------------------------------------------------------

let resting = 0;
let speaker: (() => Point) | null = null;
let hush = 0;
function say(text: string, from: () => Point, good = false, ms = SPEECH_MS): void {
  speaker = from;
  bubble.textContent = text;
  bubble.classList.toggle('good', good);
  bubble.hidden = true;
  void bubble.offsetWidth; // Start the animation over.
  bubble.hidden = false;
  news.textContent = text;
  clearTimeout(resting);
  clearTimeout(hush);
  hush = window.setTimeout(quiet, Math.max(ms, text.length * 55));
  stir();
}
function quiet(): void {
  clearTimeout(hush);
  speaker = null;
  bubble.hidden = true;
}
function placeBubble(): void {
  if (!speaker) return;
  const at = camera.toScreen(speaker());
  const { frame } = camera;
  bubble.style.visibility = at.x < -20 || at.x > frame.right + 20 || at.y < -30 || at.y > frame.bottom + 20 ? 'hidden' : 'visible';
  const { offsetWidth: wide, offsetHeight: high } = bubble;
  const left = Math.min(canvas.clientWidth - wide - 8, Math.max(8, at.x - wide / 2));
  const below = at.y - high - 14 < 4;
  const top = below ? at.y + 76 * camera.zoom + 12 : at.y - high - 14;
  bubble.classList.toggle('below', below);
  bubble.style.setProperty('--lean', `${Math.min(wide / 2 - 22, Math.max(22 - wide / 2, at.x - left - wide / 2))}px`);
  bubble.style.transform = `translate(${left}px, ${top}px)`;
}
const above = (person: Person) => (): Point => ({ x: person.x, y: person.y - (person.look.build === 'child' ? 58 : 76) });

// --- Tickets ------------------------------------------------------------

interface Ticket {
  readonly id: string;
  readonly element: HTMLLIElement;
  leaving: boolean;
}
let shown: Ticket[] = [];

/** One claim ticket. Its button first says where, and then shows it. */
function ticketFor(id: string, name: string, plea: string, where: (() => string) | null, show: () => void): Ticket {
  const element = make('li');
  const line = make('div');
  line.className = 'hint';
  const told = make('span');
  const button = make('button', where ? 'Any idea where?' : 'Show me');
  button.type = 'button';
  button.setAttribute('aria-label', `${button.textContent} ${name}`);
  let asked = !where;
  button.addEventListener('click', () => {
    if (asked) return show();
    asked = true;
    told.textContent = where!();
    news.textContent = told.textContent;
    button.textContent = 'Show me';
    button.setAttribute('aria-label', `Show me ${name}`);
  });
  line.append(told, button);
  element.append(make('h2', name), make('p', plea), line);
  return { id, element, leaving: false };
}

function lookNear(who: () => Point): void {
  const at = who();
  // Not quite the middle, or there would be nothing left to find.
  const [dx, dy] = [((at.x * 7) % 90) - 45, ((at.y * 5) % 50) - 25];
  ring = () => ({ x: who().x + dx, y: who().y - 28 + dy });
  following = true;
  camera.goTo(ring(), Math.max(camera.zoom, 1.1), calm.matches);
  stir();
}

function wantedNow(): { id: string; make: () => Ticket }[] {
  if (market.geraldWanted) {
    const { sightings } = market;
    const id = `gerald ${sightings}`;
    return [{ id, make: () => ticketFor(id, GERALD.name, sightings ? GERALD.hints[sightings - 1]! : GERALD.plea, sightings ? null : () => `Somebody saw him ${PLACES[placeAt(market.gerald)].name}.`, () => lookNear(() => market.dens[sightings]!)) }];
  }
  return market.wanted.map(({ id, name, plea, place }) => ({
    id,
    make: () => ticketFor(id, name, plea, () => `Last seen ${PLACES[place].name}.`, () => {
      const person = market.whereIs(id);
      if (person) lookNear(() => person);
    }),
  }));
}

/** Put out a ticket for everyone who is wanted, in the places of those who are not any more. */
function deal(): void {
  const wanted = wantedNow();
  const hadFocus = tickets.contains(document.activeElement);
  const next = shown.filter(({ id, leaving }) => leaving || wanted.some((each) => each.id === id));
  for (const each of wanted) {
    if (next.some(({ id }) => id === each.id)) continue;
    const gap = shown.findIndex((ticket) => !next.includes(ticket) && !ticket.leaving);
    if (next.length >= 3) continue;
    const ticket = each.make();
    if (gap >= 0) next.splice(gap, 0, ticket);
    else next.push(ticket);
  }
  shown = next;
  // Only what changed is touched, so that what stays does not arrive again.
  for (const child of [...tickets.children]) if (!shown.some(({ element }) => element === child)) child.remove();
  shown.forEach(({ element }, i) => {
    if (tickets.children[i] !== element) tickets.insertBefore(element, tickets.children[i] ?? null);
  });
  onward.hidden = !market.finished;
  tickets.hidden = market.finished;
  onward.textContent = `On to ${market.number < SUNDAYS.length ? `the ${nameOf(market.number + 1)}` : 'another evening'}`;
  if (hadFocus && !tickets.contains(document.activeElement)) canvas.focus({ preventScroll: true });
  find('#pickles span').textContent = `${market.pickles.filter(({ found }) => found).length} of ${market.pickles.length}`;
  find('#open-evenings span').textContent = `${nameOf(market.number)}, ${market.foundCount} of ${market.evening.lost.length} found`;
  arrange();
}

// --- Asking people ------------------------------------------------------

const asked = new Map<number | string, number>();
const turnOf = (who: number | string): number => {
  const turn = asked.get(who) ?? 0;
  asked.set(who, turn + 1);
  return turn;
};

function save(): void {
  const night = {
    found: market.evening.lost.filter(({ id }) => market.isFound(id)).map(({ id }) => id),
    sightings: market.sightings,
    pickles: market.pickles.flatMap(({ found }, i) => (found ? [i] : [])),
  };
  book = { at: market.number, nights: { ...book.nights, [market.number]: night } };
  write(BOOK_AS, JSON.stringify(book));
}

function foundPerson(person: Person): void {
  const lost = person.lost!;
  ring = null;
  sound.make('found');
  say(lost.found, above(person), true, FOUND_MS);
  save();
  const ticket = shown.find(({ id }) => id === lost.id);
  if (ticket) {
    ticket.leaving = true;
    ticket.element.classList.add('found');
    ticket.element.querySelector('p')!.textContent = 'Found! They’re on their way to the booth.';
    if (ticket.element.contains(document.activeElement)) canvas.focus({ preventScroll: true });
  }
  find('#open-evenings span').textContent = `${nameOf(market.number)}, ${market.foundCount} of ${market.evening.lost.length} found`;
  soon(() => {
    market.sendHome(lost.id);
    if (ticket) ticket.leaving = false;
    deal();
    stir();
    if (market.geraldWanted && !market.sightings) news.textContent = `${GERALD.name}. ${GERALD.plea}`;
  }, FOUND_MS);
  stir(3000);
}

function foundGerald(): void {
  if (!market.spotGerald(calm.matches)) return;
  ring = null;
  save();
  if (!market.finished) {
    sound.make('bark');
    sound.make('run');
    const from = { ...market.dens[market.sightings - 1]! };
    say(GERALD.hints[market.sightings - 1]!, () => ({ x: from.x, y: from.y - 44 }), true);
    deal();
    return;
  }
  sound.make('bark');
  sound.make('cheer');
  view.celebrate();
  deal();
  const { gerald } = market;
  const close = Math.max(camera.least, Math.min(camera.zoom, 0.95));
  // Him, and as much of the tree as there is room for.
  camera.goTo({ x: gerald.x, y: gerald.y - Math.min(200, ((camera.frame.bottom - camera.frame.top) * 0.3) / close) }, close, calm.matches);
  say(GERALD.caught[market.loot], () => ({ x: gerald.x, y: gerald.y - 44 }), true, 5200);
  stir(6000);
  soon(showHomeSafe, 5600);
}

function ask(at: Point, slack: number): void {
  const who = market.at(at, slack);
  if (who === 'gerald') {
    if (market.finished) {
      sound.make('bark');
      say('Gerald is sorry. Gerald would do it again.', () => ({ x: market.gerald.x, y: market.gerald.y - 44 }));
    } else foundGerald();
    return;
  }
  if (!who) {
    const thing = [...PROPS].reverse().find(({ kind, x, y, wide, high }) => THINGS[kind] && Math.abs(x - at.x) < wide && at.y < y + 4 && at.y > y - high);
    if (!thing) return quiet();
    const lines = THINGS[thing.kind]!;
    sound.make('poke');
    say(lines[turnOf(`${thing.x} ${thing.y}`) % lines.length]!, () => ({ x: thing.x, y: Math.max(thing.y - thing.high, at.y - 60) }));
    return;
  }
  if (!('look' in who)) {
    who.found = true;
    sound.make('pickle');
    save();
    deal();
    const count = market.pickles.filter(({ found }) => found).length;
    say(count === market.pickles.length ? 'That’s every pickle on the premises!' : `A glass pickle! ${count} of ${market.pickles.length}.`, () => ({ x: who.x, y: who.y - 16 }), true);
    return;
  }
  if (market.spot(who)) return foundPerson(who);
  sound.make('poke');
  who.joy = Math.max(who.joy, 0.42);
  if (who.lost) say(market.isFound(who.lost.id) ? who.lost.found : TOO_SOON, above(who));
  else say(quip(who, market.evening.twist, turnOf(who.id)), above(who));
}

// --- Evenings -----------------------------------------------------------

function open(number: number): void {
  owed = false;
  for (const timer of pending) clearTimeout(timer);
  pending = new Set();
  quiet();
  ring = null;
  asked.clear();
  market = new Market(eveningOf(number), number);
  market.restore(book.nights[number] ?? NEW_NIGHT);
  view.forget();
  view.settle();
  shown = [];
  tickets.replaceChildren();
  tickets.scrollLeft = 0;
  book = { ...book, at: number };
  write(BOOK_AS, JSON.stringify(book));
  deal();
  lookAtBooth(true);
}
function lookAtBooth(now: boolean): void {
  camera.goTo({ x: 1500, y: 1210 }, canvas.clientWidth < 700 ? 0.8 : 1, now);
  stir();
}
function go(number: number): void {
  open(number);
  sound.make('open');
  evenings.close();
  homeSafe.close();
  canvas.focus({ preventScroll: true });
  news.textContent = `${nameOf(number)}. ${market.evening.about}`;
  soon(() => say(market.evening.about, () => ({ x: 1500, y: 1140 }), true, 4200), 500);
}

function showEvenings(): void {
  const last = furthest(book);
  const numbers = [...SUNDAYS.keys()].map((i) => i + 1);
  // Past the Sundays, the newest few are enough.
  for (let number = Math.max(SUNDAYS.length + 1, last - 5); number <= last; number++) numbers.push(number);
  find('#list').replaceChildren(
    ...numbers.map((number) => {
      const { about, lost } = eveningOf(number);
      const button = make('button');
      button.type = 'button';
      button.disabled = number > last;
      if (number === market.number) button.setAttribute('aria-current', 'true');
      const found = book.nights[number]?.found.length ?? 0;
      button.append(make('strong', nameOf(number)), make('em', isDone(book, number) ? 'All home' : number > last ? 'Not yet' : found ? `${found} of ${lost.length}` : ''), make('span', number > last ? 'Find everybody the Sunday before first.' : about));
      button.addEventListener('click', () => {
        if (number === market.number) evenings.close();
        else go(number);
      });
      return button;
    }),
  );
  evenings.showModal();
}

let owed = false;
function showHomeSafe(): void {
  owed = evenings.open;
  if (reading()) return;
  const { number } = market;
  const pen = find<HTMLCanvasElement>('#wreath').getContext('2d')!;
  pen.setTransform(1, 0, 0, 1, 0, 0);
  pen.clearRect(0, 0, 520, 260);
  pen.setTransform(2, 0, 0, 2, 0, 0);
  drawWreath(pen, candles(book), market.loot);
  const pickles = market.pickles.filter(({ found }) => found).length;
  const left = market.pickles.length - pickles;
  find('#home-safe-title').textContent = number === SUNDAYS.length ? 'Merry Christmas, everybody’s home' : 'Everybody’s home';
  find('#tally').textContent = `${number <= SUNDAYS.length ? `That’s the ${['first', 'second', 'third', 'last'][number - 1]} candle lit.` : 'Same again tomorrow.'} ${left ? `There ${left === 1 ? 'is a glass pickle' : `are ${left} glass pickles`} still out there, if you want to stay a while.` : 'You found every pickle, too.'}`;
  find('#next').textContent = onward.textContent;
  homeSafe.showModal();
}

evenings.addEventListener('close', () => {
  if (owed) showHomeSafe();
});
find('#open-evenings').addEventListener('click', showEvenings);
onward.addEventListener('click', () => go(market.number + 1));
find('#next').addEventListener('click', () => go(market.number + 1));

// --- Buttons and keys ---------------------------------------------------

function mute(): void {
  const on = sound.toggle();
  find('#sound').setAttribute('aria-pressed', String(on));
  write(MUTED_AS, on ? 'no' : 'yes');
}
find('#sound').setAttribute('aria-pressed', String(sound.audible));
find('#sound').addEventListener('click', mute);
const zoom = (factor: number, about?: Point): void => {
  following = false;
  camera.zoomBy(factor, about);
  stir();
};
find('#nearer').addEventListener('click', () => zoom(1.35));
find('#further').addEventListener('click', () => zoom(1 / 1.35));

const ARROWS: Readonly<Record<string, Point>> = { ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 }, ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 } };
const down = new Set<string>();
function push(): void {
  pushed = [...down].reduce((sum, key) => ({ x: sum.x + ARROWS[key]!.x, y: sum.y + ARROWS[key]!.y }), { x: 0, y: 0 });
}
/** Say who is in the middle, once it stops moving. */
function settled(): void {
  clearTimeout(resting);
  resting = window.setTimeout(() => {
    const who = market.at(middle(), 16);
    const place = PLACES[placeAt(middle())].name;
    news.textContent = who === 'gerald' ? 'A sausage dog in antlers' : !who ? `Nobody, ${place}` : 'look' in who ? `${describe(who.look)}, ${place}` : 'A glass pickle';
  }, SETTLE_MS);
}

canvas.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (ARROWS[event.key]) {
    event.preventDefault();
    camera.hold();
    following = false;
    sighting = true;
    down.add(event.key);
    push();
  } else if (event.key === ' ' || event.key === 'Enter') {
    event.preventDefault();
    if (event.repeat) return;
    sighting = true;
    ask(middle(), 16);
  }
  stir();
});
addEventListener('keyup', (event) => {
  // Nobody hears of a key let go while Command is held.
  if (event.key === 'Meta') down.clear();
  if (down.delete(event.key) || event.key === 'Meta') push();
});
canvas.addEventListener('blur', () => {
  down.clear();
  push();
  sighting = false;
  stir();
});
canvas.addEventListener('focus', () => {
  sighting = canvas.matches(':focus-visible') && !holding.size;
  stir();
});
addEventListener('keydown', (event) => {
  // Enter held a moment too long would press whatever gets the focus next.
  if (event.repeat && event.key === 'Enter' && event.target instanceof HTMLButtonElement) event.preventDefault();
  if (event.ctrlKey || event.metaKey || event.altKey || reading()) return;
  if (event.key === '+' || event.key === '=') zoom(1.2);
  else if (event.key === '-' || event.key === '_') zoom(1 / 1.2);
  else if (event.key.toLowerCase() === 'm' && !event.repeat) mute();
}, true);

// --- Pointers -----------------------------------------------------------

const holding = new Map<number, Point>();
/** Where the first finger went down, for as long as it could be a tap. */
let tap: Point | null = null;
let speed: Point = { x: 0, y: 0 };
let moved = 0;

const pointOf = (event: PointerEvent | WheelEvent): Point => ({ x: event.clientX, y: event.clientY });

canvas.addEventListener('pointerdown', (event) => {
  if (event.button !== 0 || holding.size >= 2) return;
  canvas.setPointerCapture(event.pointerId);
  sighting = false;
  camera.hold();
  following = false;
  tap = holding.size ? null : pointOf(event);
  holding.set(event.pointerId, pointOf(event));
  lantern = pointOf(event);
  speed = { x: 0, y: 0 };
  moved = performance.now();
  stir();
});
canvas.addEventListener('pointermove', (event) => {
  const to = pointOf(event);
  if (event.pointerType === 'mouse' || holding.has(event.pointerId)) lantern = to;
  if (market.evening.twist === 'dark') stir();
  const from = holding.get(event.pointerId);
  if (!from) return;
  if (tap && Math.hypot(to.x - tap.x, to.y - tap.y) <= SLIP) return;
  tap = null;
  canvas.classList.add('held');
  const other = [...holding].find(([id]) => id !== event.pointerId)?.[1];
  holding.set(event.pointerId, to);
  if (other) {
    const [before, after] = [Math.hypot(from.x - other.x, from.y - other.y), Math.hypot(to.x - other.x, to.y - other.y)];
    camera.pan((to.x - from.x) / 2, (to.y - from.y) / 2);
    if (before > 8 && after > 8) camera.zoomBy(after / before, { x: (to.x + other.x) / 2, y: (to.y + other.y) / 2 });
  } else {
    camera.pan(to.x - from.x, to.y - from.y);
    const now = performance.now();
    const seconds = Math.max(0.004, (now - moved) / 1000);
    moved = now;
    speed = { x: speed.x * 0.6 + ((to.x - from.x) / seconds) * 0.4, y: speed.y * 0.6 + ((to.y - from.y) / seconds) * 0.4 };
  }
  stir();
});
function release(event: PointerEvent, dropped: boolean): void {
  if (!holding.delete(event.pointerId)) return;
  if (holding.size) return;
  canvas.classList.remove('held');
  if (tap && !dropped) {
    sound.wake();
    ask(camera.toWorld(tap), (event.pointerType === 'mouse' ? 3 : 11) / camera.zoom);
  } else if (!dropped && !calm.matches && performance.now() - moved < 60) camera.fling(speed.x, speed.y);
  tap = null;
  stir();
}
canvas.addEventListener('pointerup', (event) => release(event, false));
canvas.addEventListener('pointercancel', (event) => release(event, true));
canvas.addEventListener('lostpointercapture', (event) => release(event, true));
canvas.addEventListener('wheel', (event) => {
  event.preventDefault();
  sighting = false;
  // Lines and pages, on some mice.
  const unit = event.deltaMode === 1 ? 18 : event.deltaMode === 2 ? 300 : 1;
  zoom(Math.exp(-Math.max(-240, Math.min(240, event.deltaY * unit)) * (event.ctrlKey ? 0.008 : 0.0016)), pointOf(event));
}, { passive: false });

// --- Coming and going ---------------------------------------------------

document.addEventListener('visibilitychange', () => {
  sound.pause(document.hidden);
  down.clear();
  push();
});
addEventListener('pointerup', () => sound.wake());
calm.addEventListener('change', () => {
  market.hurry();
  stir();
});
// Signs are painted into pictures, which have to wait for the lettering.
void Promise.all([document.fonts.load('20px Ranchers'), document.fonts.ready]).finally(() => {
  view.forget();
  arrange();
});

arrange();
open(book.at);
if (market.foundCount === 0) soon(() => say('Lost somebody? So has everybody.', () => ({ x: 1500, y: 1140 }), true, 4200), 900);
else if (market.finished) quiet();
requestAnimationFrame(frame);
