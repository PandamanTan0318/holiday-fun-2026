import { Sound } from './audio';
import { bare, Icings, paintCookie, paintOrder, shrink, SPRINKLE_COLORS, type Mark, type Spot, type Sprinkle } from './cookie';
import { ALL_ICINGS, ALL_SHAPES, dayOf, DAYS, latest, mostCoins, queueFor, readStars, SHIFT, starsFor, withStars, type Stars } from './days';
import { coverMatch, FEW_AT, FROSTED_AT, ICING_COLORS, judge, LOADS_AT, sprinklesMatch, toppingMatch, TOPPINGS, type Cover, type Icing, type Order, type Piece, type Sprinkles, type Topping } from './orders';
import { says, type Mood } from './people';
import { BOARD, SHAPE_NAMES, trace, type ShapeName } from './shapes';
import { paintShop } from './shop';
import { BEST_AS, DAYS_AS, MUTED_AS } from './store';

/** How close the sample points for coverage are, in board units. */
const STEP = 4;
/** How many sprinkles a shake of the jar scatters, and how far the jar moves between shakes. */
const SHAKE = 5;
const SHAKE_EVERY = 44;
/** Most sprinkles, and most of each topping, that a cookie can take. */
const MOST_SPRINKLES = 60;
const MOST_TOPPINGS = 9;
/** How many steps can be taken back. */
const MEMORY = 40;
/** After a verdict: how long they stand there with it, and how long until the next order. */
const REACT_MS = 1000;
const NEXT_MS = 1800;
const COVER_TEXT: Record<Cover, string> = { dabs: 'just a few dabs of icing', frosted: 'frosted all over' };
const SPRINKLE_TEXT: Record<Sprinkles, string> = { none: 'no sprinkles', few: 'a few sprinkles', loads: 'loads of sprinkles' };
const COUNTS = ['no', 'one', 'two', 'three', 'four'];

type Jar = 'sprinkles' | Topping;

function find<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Missing ${selector}`);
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
    // Storage can be blocked, and the shift still counts.
  }
}

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const board = find<HTMLCanvasElement>('#board');
const pen = board.getContext('2d')!;
const scene = find<HTMLCanvasElement>('#scene');
const notice = find<HTMLElement>('#notice');
const customer = find<HTMLElement>('#customer');
const wants = find<HTMLElement>('#wants');
const checks = find<HTMLElement>('#checks');
const meter = find<HTMLElement>('#patience');
const news = find<HTMLElement>('#news');
const dialog = find<HTMLDialogElement>('#shift');
const jars = [...document.querySelectorAll<HTMLButtonElement>('#jars button')];
const sound = new Sound(read(MUTED_AS) === '1');
const icings = new Icings();

let shape: ShapeName = 'star';
let icing: Icing = 'pink';
/** What is in hand instead of the icing bag, if anything. */
let jar: Jar | null = null;
let marks: Mark[] = [];
/** What the cookie was before each thing done to it, the latest last. */
let past: { shape: ShapeName; marks: Mark[] }[] = [];
/** Whether each board unit is inside the cookie, and the sample points inside it. */
let inside = new Uint8Array(BOARD * BOARD);
let samples: number[] = [];
/** The keyboard's cursor on the board. */
const cursor = { x: BOARD / 2, y: BOARD / 2 };
/** The press that is under way: which finger, where it last did something, and whether Undo knows of it. */
let press: { id: number; from: Spot; noted: boolean } | null = null;
let landedAt = 0;

let stars: Stars = readStars(read(DAYS_AS));
let day = dayOf(latest(stars));
let orders: Order[] = [];
let index = 0;
let patience = 1;
let coins = 0;
let happy = 0;
let over = false;
let busy = false;
/** Nobody starts tapping their foot until something has been touched. */
let begun = false;
let turning: ReturnType<typeof setTimeout> | undefined;
let verdictAt = -Infinity;
let arrivedFrom = -Infinity;
let mood: Mood = 'happy';
let dirty = true;

/** Work out where the cookie is, for the shape on the tray. */
const scratch = document.createElement('canvas');
scratch.width = scratch.height = BOARD;
const measuring = scratch.getContext('2d', { willReadFrequently: true })!;
function findCookie(): void {
  measuring.clearRect(0, 0, BOARD, BOARD);
  measuring.beginPath();
  trace(measuring, shape);
  measuring.fill();
  const data = measuring.getImageData(0, 0, BOARD, BOARD).data;
  inside = new Uint8Array(BOARD * BOARD);
  samples = [];
  for (let at = 0; at < inside.length; at++) if (data[at * 4 + 3]! > 127) inside[at] = 1;
  for (let y = STEP / 2; y < BOARD; y += STEP) {
    for (let x = STEP / 2; x < BOARD; x += STEP) if (inside[y * BOARD + x]) samples.push(y * BOARD + x);
  }
}

const onCookie = ({ x, y }: Spot): boolean => x >= 0 && y >= 0 && x < BOARD && y < BOARD && inside[Math.floor(y) * BOARD + Math.floor(x)] === 1;
const sprinkleCount = (): number => marks.reduce((sum, mark) => sum + (mark.kind === 'sprinkles' ? mark.drops.length : 0), 0);
const toppingCount = (kind: Topping): number => marks.filter((mark) => mark.kind === 'topping' && mark.topping === kind).length;

function remember(): void {
  past.push({ shape, marks: [...marks] });
  if (past.length > MEMORY) past.shift();
}

/** Put a cookie on the board as it was after `next`. */
function lay(next: ShapeName, done: readonly Mark[]): void {
  if (next !== shape) {
    shape = next;
    findCookie();
  }
  marks = [...done];
  icings.clear();
  for (const mark of marks) {
    if (mark.kind !== 'icing') continue;
    mark.points.forEach((point, i) => icings.pipe(mark.icing, mark.points[Math.max(0, i - 1)]!, point));
  }
  changed();
}

function undo(): void {
  if (busy || over || press) return;
  const before = past.pop();
  if (before) lay(before.shape, before.marks);
}

function wipe(): void {
  if (busy || over || press || marks.length === 0) return;
  remember();
  lay(shape, []);
}

/** What the cookie looks like now, as the customer would judge it. */
function measure(): Piece {
  return {
    shape,
    ...icings.count(samples),
    sprinkles: sprinkleCount(),
    toppings: Object.fromEntries(TOPPINGS.map((kind) => [kind, toppingCount(kind)])) as Record<Topping, number>,
  };
}

/** Shake the sprinkle jar over a point. Only the ones that land on the cookie stay. */
function shake(over: Spot): boolean {
  const drops: Sprinkle[] = [];
  for (let i = 0; i < SHAKE && sprinkleCount() + drops.length < MOST_SPRINKLES; i++) {
    const angle = Math.random() * Math.PI * 2;
    const reach = Math.sqrt(Math.random()) * 34;
    const at = { x: over.x + Math.cos(angle) * reach, y: over.y + Math.sin(angle) * reach };
    if (onCookie(at)) drops.push({ ...at, angle: Math.random() * Math.PI, color: SPRINKLE_COLORS[Math.floor(Math.random() * SPRINKLE_COLORS.length)]! });
  }
  sound.rattle();
  if (drops.length === 0) return false;
  marks.push({ kind: 'sprinkles', drops });
  landedAt = performance.now();
  return true;
}

function place(kind: Topping, at: Spot): boolean {
  if (!onCookie(at) || toppingCount(kind) >= MOST_TOPPINGS) return false;
  marks.push({ kind: 'topping', topping: kind, at });
  landedAt = performance.now();
  sound.plop(kind === 'ball');
  return true;
}

/** Use whatever is in hand at one spot. Returns whether that did anything. */
function dab(at: Spot): boolean {
  begin();
  remember();
  let did = true;
  if (jar === 'sprinkles') did = shake(at);
  else if (jar) did = place(jar, at);
  else {
    marks.push({ kind: 'icing', icing, points: [at] });
    icings.pipe(icing, at, at);
    sound.squeeze();
  }
  if (!did) past.pop();
  return did;
}

function changed(): void {
  dirty = true;
  drawTray();
  tellChecks();
}

function setJar(next: Jar | null): void {
  jar = next;
  drawTray();
}

function drawTray(): void {
  for (const button of jars) button.setAttribute('aria-pressed', String(button.dataset.jar === jar));
  choose('#cookies', shape);
  choose('#icings', icing);
  find<HTMLButtonElement>('#undo').toggleAttribute('disabled', past.length === 0);
}

/** Tick one of a row of choices, which is also the one that Tab goes to. */
function choose(group: string, value: string): void {
  for (const button of document.querySelectorAll<HTMLButtonElement>(`${group} button`)) {
    const on = button.dataset.value === value;
    button.setAttribute('aria-checked', String(on));
    button.tabIndex = on ? 0 : -1;
  }
}

/** Put out the cutters, bags and jars that the shop has today. */
function stock(): void {
  const row = (group: string, values: readonly string[], all: readonly string[], face: (value: string) => Element, pick: (value: string) => void): void => {
    const items = all.filter((value) => values.includes(value)).map((value) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.role = 'radio';
      button.dataset.value = value;
      const word = document.createElement('span');
      word.textContent = value;
      if (value === 'man') button.setAttribute('aria-label', SHAPE_NAMES.man);
      button.append(face(value), word);
      button.addEventListener('click', () => pick(value));
      return button;
    });
    find(group).replaceChildren(...items);
  };
  row('#cookies', day.shapes, ALL_SHAPES, (value) => {
    const small = document.createElement('canvas');
    small.width = small.height = 88;
    shrink(small, bare(value as ShapeName));
    return small;
  }, (value) => {
    if (busy || over || press || value === shape) return;
    begin();
    remember();
    lay(value as ShapeName, []);
  });
  row('#icings', day.icings, ALL_ICINGS, (value) => {
    const blob = document.createElement('i');
    blob.style.setProperty('--ice', ICING_COLORS[value as Icing]);
    return blob;
  }, (value) => {
    icing = value as Icing;
    setJar(null);
  });
  for (const button of jars) {
    const kind = button.dataset.jar as Jar;
    button.hidden = kind !== 'sprinkles' && !day.toppings.includes(kind);
  }
}

for (const group of ['#cookies', '#icings']) {
  find<HTMLElement>(group).addEventListener('keydown', (event) => {
    const way = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[event.key];
    if (!way || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    const all = [...document.querySelectorAll<HTMLButtonElement>(`${group} button`)];
    const next = all[(all.indexOf(event.target as HTMLButtonElement) + way + all.length) % all.length]!;
    next.focus();
    next.click();
  });
}

const say = (text: string): void => {
  notice.textContent = text;
};

function showOrder(): void {
  const order = orders[index]!;
  const { topping } = order;
  const list = [`${order.icing} icing`, COVER_TEXT[order.cover], SPRINKLE_TEXT[order.sprinkles]];
  if (topping) list.push(`${COUNTS[topping.count]} ${topping.kind === 'button' ? 'chocolate button' : 'silver ball'}${topping.count === 1 ? '' : 's'}`);
  customer.textContent = `${order.customer}, ${index + 1} of ${SHIFT}`;
  wants.textContent = `Wants a ${SHAPE_NAMES[order.shape]} with ${list.slice(0, -1).join(', ')}, and ${list.at(-1)}.`;
  paintOrder(find<HTMLCanvasElement>('#picture'), order);
  patience = 1;
  showPatience();
}

/** Tick off what is right about the cookie so far, and say what is missing. */
function tellChecks(): void {
  const order = orders[index];
  if (!order || over) return;
  const piece = measure();
  const { cover, sprinkles, topping } = order;
  const put = topping ? piece.toppings![topping.kind] : 0;
  const list: [boolean, string, string][] = [
    [piece.shape === order.shape, SHAPE_NAMES[order.shape], ''],
    [piece.icing === order.icing, `${order.icing} icing`, ''],
    [coverMatch(cover, piece.coverage), cover === 'dabs' ? 'a few dabs' : 'all over', cover === 'frosted' ? `${Math.floor((piece.coverage / FROSTED_AT) * 100)}%` : piece.coverage > 0.2 ? 'too much' : ''],
    [sprinklesMatch(sprinkles, piece.sprinkles), SPRINKLE_TEXT[sprinkles], sprinkles === 'loads' ? `${piece.sprinkles} of ${LOADS_AT}` : piece.sprinkles > (sprinkles === 'few' ? FEW_AT.most : 0) ? 'too many' : ''],
  ];
  if (topping) list.push([toppingMatch(topping, piece.toppings), topping.kind === 'button' ? 'buttons' : 'silver balls', put > topping.count ? 'too many' : put === topping.count ? 'only those' : `${put} of ${topping.count}`]);
  checks.replaceChildren(...list.map(([right, what, hint]) => {
    const item = document.createElement('li');
    item.className = right ? 'right' : '';
    const word = document.createElement('span');
    word.className = 'unseen';
    word.textContent = right ? 'Right: ' : 'Not yet: ';
    item.append(word, what);
    if (!right && hint) {
      const more = document.createElement('small');
      more.textContent = ` ${hint}`;
      item.append(more);
    }
    return item;
  }));
}

function showPatience(): void {
  find<HTMLElement>('#patience i').style.transform = `scaleX(${patience})`;
  meter.setAttribute('aria-valuenow', String(Math.round(patience * 100)));
  meter.classList.toggle('low', patience < 0.25);
}

function begin(): void {
  begun = true;
  news.hidden = true;
  sound.wake();
}

/** Whoever is at the counter goes, and the next one comes up. */
function finish(feeling: Mood): void {
  busy = true;
  press = null;
  mood = feeling;
  verdictAt = performance.now();
  arrivedFrom = verdictAt + REACT_MS;
  dirty = true;
  turning = setTimeout(next, NEXT_MS);
}

function next(): void {
  index++;
  say('');
  if (index >= SHIFT) {
    endShift();
    return;
  }
  busy = false;
  mood = 'happy';
  sound.door();
  // Undo goes out, and must not take the keyboard with it.
  if (document.activeElement === find('#undo')) board.focus({ preventScroll: true });
  past = [];
  lay(shape, []);
  showOrder();
  tellChecks();
}

function serve(): void {
  const order = orders[index];
  if (!order || busy || over || dialog.open) return;
  begin();
  press = null;
  const piece = measure();
  const verdict = judge(order, piece, patience);
  const missed = [verdict.icing ? '' : 'the icing', verdict.cover ? '' : 'the cover', verdict.sprinkles ? '' : 'the sprinkles', verdict.topping === false ? 'the toppings' : ''].filter(Boolean);
  const perfect = verdict.coins > 0 && missed.length === 0;
  coins += verdict.coins;
  if (verdict.coins) happy++;
  find('#coins').textContent = String(coins);
  if (perfect) say(`+${verdict.coins} coins. ${says(order.customer, 'delight')}`);
  else if (verdict.coins) say(`+${verdict.coins} coins. Missed: ${missed.join(', ')}.`);
  else say(piece.shape === order.shape ? `${order.customer} shakes their head. Not quite.` : `${order.customer} wanted a ${SHAPE_NAMES[order.shape]}, not a ${SHAPE_NAMES[piece.shape]}.`);
  if (verdict.coins) sound.coins(verdict.coins);
  else sound.grumble();
  keepsake(verdict.coins);
  finish(perfect ? 'delighted' : verdict.coins ? 'happy' : 'cross');
}

/** A little picture of what was served, for the end of the shift. */
function keepsake(earned: number | null): void {
  const item = document.createElement('li');
  if (earned !== null) {
    drawBoard(0, false);
    const small = document.createElement('canvas');
    small.width = small.height = 144;
    small.setAttribute('aria-hidden', 'true');
    shrink(small, board);
    dirty = true;
    item.append(small);
  }
  const word = document.createElement('span');
  word.textContent = earned === null ? 'Walked out' : earned === 1 ? '1 coin' : `${earned} coins`;
  item.append(word);
  find('#served').append(item);
}

/** Customers wait while the shop has the shift going. */
function tick(): void {
  if (busy || over || !begun || dialog.open || document.hidden) return;
  patience = Math.max(0, patience - 0.1 / day.wait);
  showPatience();
  const feeling: Mood = patience > 0.6 ? 'happy' : patience > 0.25 ? 'waiting' : 'cross';
  if (feeling !== mood) {
    mood = feeling;
    dirty = true;
  }
  if (patience > 0) return;
  const { customer: who } = orders[index]!;
  say(`${who} left without a cookie. ${says(who, 'huff')}`);
  sound.grumble();
  keepsake(null);
  finish('cross');
}

function endShift(): void {
  over = true;
  busy = false;
  customer.textContent = 'The shop is shut.';
  wants.textContent = '';
  checks.replaceChildren();
  patience = 0;
  showPatience();
  const earned = starsFor(coins, mostCoins(orders));
  const before = Number(read(BEST_AS)) || 0;
  if (coins > before) write(BEST_AS, String(coins));
  // Another tab may have got further.
  const saved = readStars(read(DAYS_AS));
  stars = withStars(saved.length >= stars.length ? saved : stars, day.number, earned);
  write(DAYS_AS, JSON.stringify(stars));
  find('#shift-title').textContent = 'Shift over';
  showStars(earned);
  const served = find('#served').querySelectorAll('canvas').length;
  find('#summary').textContent = `You served ${served} of ${SHIFT} customers and took ${coins} coins. ${happy === SHIFT ? 'Everybody' : happy === 0 ? 'Nobody' : happy} went home happy. Best shift: ${Math.max(coins, before)}.`;
  sound.closing(earned);
  openCard(true);
}

function showStars(count: number): void {
  const row = find<HTMLElement>('#stars');
  row.setAttribute('aria-label', `${count} of 3 stars`);
  row.replaceChildren(...[1, 2, 3].map((n) => {
    const star = document.createElement('i');
    star.className = n <= count ? 'won' : '';
    return star;
  }));
}

/** The card with the days on it: at the end of a shift, or to pick another day. */
function openCard(done: boolean): void {
  for (const id of ['#stars', '#served', '#summary', '#again']) find(id).toggleAttribute('hidden', !done);
  find('#back').toggleAttribute('hidden', done);
  if (!done) find('#shift-title').textContent = 'All the days';
  const tomorrow = find<HTMLButtonElement>('#tomorrow');
  const further = done && day.number < latest(stars);
  tomorrow.hidden = !further;
  tomorrow.textContent = `Open up for day ${day.number + 1}`;
  const open = latest(stars);
  find('#calendar').replaceChildren(...Array.from({ length: Math.max(DAYS, open) }, (_, i) => i + 1).filter((n) => n <= DAYS || n > open - 3).map((n) => {
    const button = document.createElement('button');
    button.type = 'button';
    const got = stars[n - 1] ?? 0;
    button.disabled = n > open;
    button.setAttribute('aria-label', `Day ${n}${n > open ? ', not yet' : got ? `, ${got} of 3 stars` : ''}`);
    if (n === day.number) button.setAttribute('aria-current', 'date');
    const number = document.createElement('b');
    number.textContent = String(n);
    const dots = document.createElement('span');
    dots.textContent = '★'.repeat(got);
    button.append(number, dots);
    button.addEventListener('click', () => openDay(n));
    return button;
  }));
  press = null;
  dialog.showModal();
  (done ? (further ? tomorrow : find<HTMLButtonElement>('#again')) : find<HTMLButtonElement>('#back')).focus({ preventScroll: true });
  dialog.scrollTop = 0;
}

function openDay(number: number): void {
  day = dayOf(number);
  startShift();
  dialog.close();
  board.focus({ preventScroll: true });
}

function startShift(): void {
  clearTimeout(turning);
  orders = queueFor(day, Math.random);
  index = 0;
  coins = 0;
  happy = 0;
  over = busy = begun = false;
  mood = 'happy';
  verdictAt = arrivedFrom = -Infinity;
  past = [];
  jar = null;
  if (!day.icings.includes(icing)) icing = 'pink';
  find('#coins').textContent = '0';
  find('#served').replaceChildren();
  find('#day').textContent = `Day ${day.number}`;
  news.textContent = day.news;
  news.hidden = false;
  say('');
  stock();
  showOrder();
  lay(day.shapes.includes(shape) ? shape : 'star', []);
}

function position(event: PointerEvent): Spot {
  const box = board.getBoundingClientRect();
  return { x: ((event.clientX - box.left) * BOARD) / box.width, y: ((event.clientY - box.top) * BOARD) / box.height };
}

board.addEventListener('pointerdown', (event) => {
  // A second finger waits for the first to lift.
  if (event.button !== 0 || busy || over || press) return;
  board.setPointerCapture(event.pointerId);
  const at = position(event);
  Object.assign(cursor, at);
  press = { id: event.pointerId, from: at, noted: dab(at) };
  changed();
});
board.addEventListener('pointermove', (event) => {
  if (event.pointerId !== press?.id || busy || over) return;
  const at = position(event);
  Object.assign(cursor, at);
  const { from } = press;
  if (jar === 'sprinkles') {
    if (Math.hypot(at.x - from.x, at.y - from.y) < SHAKE_EVERY) return;
    // The first ones to land may come after a start beside the cookie.
    if (press.noted) shake(at);
    else press.noted = dab(at);
  } else if (!jar) {
    const line = marks.at(-1);
    if (line?.kind !== 'icing') return;
    line.points.push(at);
    icings.pipe(line.icing, from, at);
    sound.squeeze();
  } else return;
  press.from = at;
  dirty = true;
  checkSoon();
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
  board.addEventListener(type, (event) => {
    if (event.pointerId !== press?.id) return;
    press = null;
    changed();
  });
}

let checking = false;
/** Counting the icing takes a moment, so not for every move. */
function checkSoon(): void {
  if (checking) return;
  checking = true;
  setTimeout(() => {
    checking = false;
    if (!busy) tellChecks();
  }, 200);
}

board.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const step = event.shiftKey ? 4 : 10;
  const move = ({ ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] } as Record<string, [number, number]>)[event.key];
  if (move) {
    cursor.x = Math.min(BOARD, Math.max(0, cursor.x + move[0]));
    cursor.y = Math.min(BOARD, Math.max(0, cursor.y + move[1]));
    dirty = true;
  } else if (event.key === ' ' || event.key === 'Enter') {
    if (!busy && !over && !press) {
      dab({ ...cursor });
      changed();
    }
  } else return;
  event.preventDefault();
});
for (const type of ['focus', 'blur']) board.addEventListener(type, () => (dirty = true));

// A held Enter must not go on to press whatever button gets the focus next.
addEventListener('keydown', (event) => {
  if (event.repeat && (event.key === 'Enter' || event.key === ' ') && event.target instanceof HTMLButtonElement) event.preventDefault();
}, true);
addEventListener('keydown', (event) => {
  if (event.altKey || event.repeat || dialog.open) return;
  const key = event.key.toLowerCase();
  if (event.ctrlKey || event.metaKey) {
    if (key !== 'z' || event.shiftKey) return;
    event.preventDefault();
    undo();
  } else if (key === 'z') undo();
  else if (key === 'm') toggleSound();
  else if (key === 's') {
    const round: (Jar | null)[] = [null, 'sprinkles', ...day.toppings];
    if (!press) setJar(round[(round.indexOf(jar) + 1) % round.length]!);
  }
});

for (const button of jars) {
  button.addEventListener('click', () => {
    if (press) return;
    const kind = button.dataset.jar as Jar;
    setJar(jar === kind ? null : kind);
  });
}
find('#undo').addEventListener('click', () => {
  undo();
  // The button has just gone out under the finger that pressed it.
  if (past.length === 0) board.focus({ preventScroll: true });
});
find('#clear').addEventListener('click', wipe);
find('#serve').addEventListener('click', serve);
find('#again').addEventListener('click', () => openDay(day.number));
find('#tomorrow').addEventListener('click', () => openDay(day.number + 1));
find('#back').addEventListener('click', () => dialog.close());
find('#day').addEventListener('click', () => {
  if (!busy) openCard(false);
});
// Once the shift is over there is no shop to go back to, so another day has to be picked.
dialog.addEventListener('close', () => {
  if (over) startShift();
});

const mute = find<HTMLButtonElement>('#sound');
function toggleSound(): void {
  sound.muted = !sound.muted;
  write(MUTED_AS, sound.muted ? '1' : '0');
  mute.setAttribute('aria-pressed', String(!sound.muted));
  sound.wake();
}
mute.setAttribute('aria-pressed', String(!sound.muted));
mute.addEventListener('click', toggleSound);

function drawBoard(falling: number, pointing: boolean): void {
  pen.setTransform(1, 0, 0, 1, 0, 0);
  pen.clearRect(0, 0, board.width, board.height);
  pen.scale(board.width / BOARD, board.height / BOARD);
  paintCookie(pen, { shape, icings, marks, falling });
  if (!pointing) return;
  pen.beginPath();
  pen.arc(cursor.x, cursor.y, 14, 0, Math.PI * 2);
  pen.lineWidth = 4;
  pen.strokeStyle = 'rgb(31 122 214 / 85%)';
  pen.stroke();
}

function drawShop(now: number): void {
  const ratio = Math.min(devicePixelRatio || 1, 2);
  const [width, height] = [Math.round(scene.clientWidth * ratio), Math.round(scene.clientHeight * ratio)];
  if (!width || !height) return;
  if (scene.width !== width || scene.height !== height) [scene.width, scene.height] = [width, height];
  const still = calm.matches;
  const gone = busy && now - verdictAt > REACT_MS;
  const way = still ? 1 : Math.max(0, Math.min(1, (now - arrivedFrom) / (NEXT_MS - REACT_MS)));
  paintShop(scene.getContext('2d')!, width, height, {
    queue: orders.slice(index + (gone ? 1 : 0)).map(({ customer: name }) => name),
    mood,
    arrival: gone || !busy ? way : 1,
    leaving: gone && !still ? { name: orders[index]!.customer, mood, way } : null,
    time: still ? 1 : now / 1000,
    shapes: day.shapes,
  });
}

let shopAt = 0;
let fell = false;
function frame(now: number): void {
  requestAnimationFrame(frame);
  if (dialog.open) return;
  const falling = calm.matches ? 0 : Math.max(0, 1 - (now - landedAt) / 170) * 46;
  if (dirty || falling || fell) drawBoard(falling, document.activeElement === board && board.matches(':focus-visible'));
  fell = falling > 0;
  // Thirty a second is plenty for the shop. When nothing should move, it is only drawn after a change.
  if (dirty || (!calm.matches && now - shopAt > 30)) {
    drawShop(now);
    shopAt = now;
  }
  dirty = false;
}
new ResizeObserver(() => (dirty = true)).observe(scene);

findCookie();
startShift();
setInterval(tick, 100);
requestAnimationFrame(frame);
