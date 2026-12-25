import { Printer, type Boom, type Chip, type Says } from './draw';
import { findCalled, FINDS, LAST, WRAPPED } from './finds';
import { findSvg, INK, mix, PAPER } from './lino';
import { kitFrom, crackerCosts, GRADES, hardGoing, mapCosts, MOST_CRACKERS, NAUGHTY, nextOrder, OPEN_ORDERS, pays, TOOLS, weigh, type Tool } from './shop';
import { lay, PIES, Pit, SHAFT, type News, type Way } from './pit';
import { Colliery } from './sound';
import { fresh, readBook, SAVED_AS, SOUND_AS, wanted, writeBook, type Book } from './store';
import { COALS, STRATA, stratumAt, TOPS } from './strata';
import { AFTER, ENDING, GRUMBLES, KNOCKED, PUGH, SLEPT } from './words';

const find = <T extends Element = HTMLElement>(query: string): T => document.querySelector<T>(query)!;
const make = (tag: string, text = '', className = ''): HTMLElement => {
  const element = document.createElement(tag);
  element.textContent = text;
  element.className = className;
  return element;
};
function keep(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Private windows can refuse. It plays just as well, once.
  }
}
function kept(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
const pounds = (money: number): string => `£${money.toLocaleString('en-GB')}`;
const lumpsOf = (count: number, kind: number): string => `${count} ${COALS[kind]!.name}`;
const newSeed = (): number => Math.floor(Math.random() * 1e9);

const canvas = find<HTMLCanvasElement>('#pit');
const printer = new Printer(canvas);
const band = new Colliery(kept(SOUND_AS) !== 'off');
const still = matchMedia('(prefers-reduced-motion: reduce)');
const narrow = matchMedia('(max-width: 760px)');
const touch = matchMedia('(pointer: coarse)');

type Stage = 'title' | 'top' | 'ride' | 'down';
let stage: Stage = 'title';
let book: Book = readBook(kept(SAVED_AS)) ?? fresh(newSeed());
const dugAlready = (from: Book): Pit => new Pit(lay(from.seed), kitFrom(from.levels), from.pieces ? { pieces: from.pieces, seen: from.seen, deepest: from.deepest } : undefined);
let pit = dugAlready(book);

/** The cage, on its way somewhere. */
let ride: { readonly from: number; readonly to: number; readonly long: number; time: number; readonly then: () => void } | null = null;
let cage = 0;
let camera = { x: SHAFT, y: -2 };
let settled = false;
let time = 0;
let shake = 0;
let puffed = 0;
let struck = 0;
let chips: Chip[] = [];
let says: Says[] = [];
let booms: Boom[] = [];
/** What came up on this trip that’s for the museum. */
let foundNow: string[] = [];
let dirty = false;
let sinceSaved = 0;

/** When this stage started. A second tap meant for the last one doesn’t press anything here. */
let shownAt = 0;
const tooSoon = (): boolean => performance.now() - shownAt < 400;
function show(next: Stage): void {
  stage = next;
  document.body.dataset.stage = next;
  shownAt = performance.now();
  // Whatever’s pressed on the way down counts once she’s there.
  if (next !== 'down') letGo();
}
function save(): void {
  dirty = false;
  sinceSaved = 0;
  const underway = stage === 'down';
  book = { ...book, pieces: pit.pieces, seen: pit.seen, deepest: pit.deepest, sack: underway ? [...pit.sack] : null, coins: underway ? pit.coins : 0, crackers: underway ? pit.crackers : book.crackers };
  if (book.trips > 0 || underway || book.found.length > 0) keep(SAVED_AS, writeBook(book));
}

// ---- What’s on the page, over the pit ----

let signGone = 0;
let foundGone = 0;
let tipGone = 0;
const tipped = new Set<string>();
function sign(stratum: number): void {
  const { name, when, says: warns, ink } = STRATA[stratum]!;
  const board = find('#sign');
  board.style.setProperty('--stratum', ink);
  find('#sign b').textContent = name;
  find('#sign span').textContent = `${when}. ${warns}`;
  board.classList.add('shows');
  signGone = time + 5.2;
  aloud(book.trips === 0 && stratum === 0 ? `${name}. ${warns} ${howTo()}` : `${name}. ${when}. ${warns}`);
}
function aloud(text: string): void {
  find('#aloud').textContent = text;
}
const howTo = (): string => (touch.matches ? 'Hold your finger where you want to dig.' : 'Hold an arrow key to dig, or hold the mouse where you want to go.');
/** Each of these is only ever shown once. */
function tip(id: string, text: string): void {
  if (tipped.has(id)) return;
  tipped.add(id);
  find('#tip').textContent = text;
  find('#tip').classList.add('shows');
  find('#found').classList.remove('shows');
  foundGone = 0;
  tipGone = time + 5.5;
  if (id !== 'how') aloud(text);
}
function clearNotices(): void {
  for (const id of ['#sign', '#found', '#tip']) find(id).classList.remove('shows');
  signGone = 0;
  foundGone = 0;
  tipGone = 0;
}
function say(x: number, y: number, text: string): void {
  says.push({ x, y: y - says.filter((other) => other.left > 1 && Math.abs(other.x - x) < 2 && Math.abs(other.y - y) < 0.6).length * 0.45, text, left: 1.3 });
}
function scatter(x: number, y: number, colours: readonly string[], count: number, wild = 1): void {
  for (let i = 0; i < count && chips.length < 160; i += 1) {
    chips.push({ x: x + (Math.random() - 0.5) * 0.6, y: y + (Math.random() - 0.5) * 0.6, vx: (Math.random() - 0.5) * 6 * wild, vy: (-Math.random() * 5 - 0.5) * wild, left: 0.35 + Math.random() * 0.35, colour: colours[i % colours.length]!, size: 0.04 + Math.random() * 0.08, turn: Math.random() * 6 });
  }
}
const pie = (whole: boolean): string => `<svg viewBox="0 0 24 24" class="${whole ? '' : 'gone'}" aria-hidden="true"><path fill="${INK}" d="M1 10C1 5 6 3 12 3s11 2 11 7l-4 11H5z"/><path fill="#e5a520" d="M3 10c1-4 4-5 9-5s8 1 9 5z"/><path fill="${PAPER}" d="m12 5 1 1.8 2 .2-1.5 1.4.4 2L12 9.5l-1.9.9.4-2L9 7l2-.2zM7 13h1.5l.7 5.5H8zM11.2 13h1.6v5.5h-1.6zM15.5 13H17l-1 5.5h-1.2z"/></svg>`;
const shown: Record<string, string> = {};
/** Changes something on the page only if it’s different. */
function change(key: string, value: string, how: () => void): void {
  if (shown[key] === value) return;
  shown[key] = value;
  how();
}
function gauges(): void {
  const { tea, home, kit, load, pies, crackers } = pit;
  const late = tea < home;
  const low = !late && tea < home + 9;
  change('tea', `${Math.round((tea / kit.flask) * 200)}`, () => (find('#tea-left').style.width = `${(Math.max(0, tea) / kit.flask) * 100}%`));
  change('meter', `${Math.round((tea / kit.flask) * 20)}/${home}`, () => {
    find('#tea').setAttribute('aria-valuenow', `${Math.round((tea / kit.flask) * 100)}`);
    find('#tea').setAttribute('aria-valuetext', `${Math.round(tea)} of ${kit.flask}, and ${home} wanted for the way up`);
  });
  change('home', `${home}/${kit.flask}`, () => (find('#tea-home').style.left = `${Math.min(100, (home / kit.flask) * 100)}%`));
  change('late', `${late}${low}`, () => {
    find('#tea').className = `gauge ${late ? 'late' : low ? 'low' : ''}`;
    find('#bell').classList.toggle('late', late);
    find('#bell').textContent = late ? 'Ring, and nod off' : 'Ring for the cage';
    if (late) aloud('There’s not enough tea left for the way up.');
    else if (low && tipped.has('low')) aloud('The tea’s getting low.');
  });
  change('load', `${load}/${kit.sack}`, () => {
    find('#load-says').textContent = `${load} of ${kit.sack}`;
    find('#load').classList.toggle('full', load >= kit.sack);
    if (load >= kit.sack && tipped.has('full')) aloud('The sack’s full.');
  });
  change('pies', `${pies}`, () => {
    find('#pies').innerHTML = Array.from({ length: PIES }, (_, i) => pie(i < pies)).join('');
    find('#pies').setAttribute('aria-label', `${pies} of ${PIES} mince pies left`);
  });
  change('crackers', `${crackers}`, () => {
    find('#cracker').hidden = crackers === 0;
    find('#cracker-left').textContent = `× ${crackers}`;
  });
  if (low) tip('low', 'That red line’s how much tea you need to stay awake on the way up.');
  if (load >= kit.sack) tip('full', 'The sack’s full. Ring for the cage.');
}

// ---- The top ----

function fillOrders(): void {
  let { orders, named } = book;
  while (orders.length < OPEN_ORDERS) {
    named += 1;
    orders = [...orders, nextOrder(book.seed, named, book.deepest, orders)];
  }
  book = { ...book, orders, named };
}
let pressed = { id: '', at: 0 };
/** Buttons are swapped for the next thing once they’re pressed, so a double click would take both. */
function twice(id: string, event: MouseEvent): boolean {
  const again = event.detail > 1 && pressed.id === id && performance.now() - pressed.at < 400;
  if (!again) pressed = { id, at: performance.now() };
  return again;
}
function spend(money: number, then: Partial<Book>): void {
  if (book.money < money) return;
  book = { ...book, ...then, money: book.money - money };
  band.till();
  save();
  drawTop();
}
interface Stock {
  readonly id: string;
  readonly name: string;
  readonly about: string;
  readonly costs: number | null;
  readonly buy: () => void;
}
const BETTER: Readonly<Record<Tool, (now: number, next: number) => string>> = {
  drill: (now, next) => `Digs ${(next / now).toFixed(1).replace('.0', '')} times harder than what she’s got.`,
  flask: (now, next) => `Keeps her going ${Math.round((next / now - 1) * 100)}% longer.`,
  sack: (now, next) => `Holds ${next} lumps. She’s got room for ${now}.`,
  lamp: () => 'Lets her see further.',
};
function stock(): Stock[] {
  const things: Stock[] = TOOLS.map((tool) => {
    const level = book.levels[tool];
    const [now, next] = [GRADES[tool][level]!, GRADES[tool][level + 1]];
    if (!next) return { id: tool, name: now.name, about: 'There isn’t a better one.', costs: null, buy: () => undefined };
    return { id: tool, name: next.name, about: BETTER[tool](now.does, next.does), costs: next.costs, buy: () => spend(next.costs, { levels: { ...book.levels, [tool]: level + 1 } }) };
  });
  if (book.deepest >= 2) {
    const costs = crackerCosts(book.deepest);
    const full = book.crackers >= MOST_CRACKERS;
    things.push({ id: 'cracker', name: 'A cracker', about: full ? `She’s got ${book.crackers}, and that’s plenty.` : `Goes through stone, and leaves the coal. ${book.crackers ? `She’s got ${book.crackers}.` : 'Light it, then run.'}`, costs: full ? null : costs, buy: () => spend(costs, { crackers: book.crackers + 1 }) });
  }
  if (book.trips >= 3) {
    const stratum = Number(find<HTMLSelectElement>('#stop').value) || 0;
    const spots = wanted(book, stratum);
    const costs = mapCosts(stratum);
    things.push({
      id: 'map', name: `A map of ${STRATA[stratum]!.name}`, about: spots.length ? 'Marks where there’s something for the museum. Choose which Christmas at the bottom.' : 'There’s nothing more to mark there. Choose another Christmas at the bottom.', costs: spots.length ? costs : null,
      buy: () => spend(costs, { marks: [...book.marks, spots[Math.floor(Math.random() * spots.length)]!] }),
    });
  }
  return things;
}
function drawTop(): void {
  const focused = document.activeElement instanceof HTMLElement ? document.activeElement.dataset.id : undefined;
  find('#money').textContent = `${pounds(book.money)} in the tin${book.trips ? `. ${book.trips} ${book.trips === 1 ? 'trip' : 'trips'} down` : ''}`;
  find('#list-name').textContent = book.ended ? 'The list' : 'The naughty list';
  const orders = find('#orders');
  orders.replaceChildren();
  book.orders.forEach((order, i) => {
    const [who, did] = NAUGHTY[order.who]!;
    const row = make('li');
    row.append(make('b', who), make('p', book.ended ? 'It’s cold out.' : `${did[0]!.toUpperCase()}${did.slice(1)}.`), make('p', `${order.got ? `${order.got} of ` : ''}${lumpsOf(order.wants, order.kind)}, and ${pounds(pays(order))} extra for the lot`, 'wants'));
    const off = make('button', book.ended ? 'Later' : 'Let off', 'plain') as HTMLButtonElement;
    off.type = 'button';
    off.dataset.id = `order${i}`;
    off.setAttribute('aria-label', book.ended ? `Leave ${who} until later` : `Let ${who} off`);
    off.addEventListener('click', (event) => {
      if (twice(`order${i}`, event)) return;
      const rest = book.orders.filter((other) => other !== order);
      const next = nextOrder(book.seed, book.named + 1, book.deepest, book.orders);
      book = { ...book, named: book.named + 1, orders: [...rest.slice(0, i), next, ...rest.slice(i)] };
      aloud(book.ended ? `${who} can wait.` : `${who}’s been let off.`);
      save();
      drawTop();
    });
    row.append(off);
    orders.append(row);
  });
  const stop = find<HTMLSelectElement>('#stop');
  const chosen = Math.min(book.stop, book.deepest);
  stop.replaceChildren(...STRATA.slice(0, book.deepest + 1).map(({ name, when }, s) => {
    const option = document.createElement('option');
    option.value = `${s}`;
    option.textContent = `${s ? when : 'The top'}: ${name}${hardGoing(book.levels, s) ? ' (hard going)' : ''}`;
    option.selected = s === chosen;
    return option;
  }));
  find('#going').classList.toggle('only', book.deepest === 0);
  const stores = find('#stores');
  stores.replaceChildren();
  for (const { id, name, about, costs, buy } of stock()) {
    const row = make('li');
    row.append(make('b', name), make('p', about));
    if (costs !== null) {
      const button = make('button', pounds(costs), 'plain') as HTMLButtonElement;
      button.type = 'button';
      button.dataset.id = id;
      button.setAttribute('aria-label', `Buy ${name}, ${pounds(costs)}`);
      const dear = costs > book.money;
      button.setAttribute('aria-disabled', `${dear}`);
      button.addEventListener('click', (event) => {
        if (id !== 'cracker' && twice(id, event)) return;
        if (book.money < costs) aloud(`That’s ${pounds(costs - book.money)} more than there is in the tin.`);
        else buy();
      });
      row.append(button);
    }
    stores.append(row);
  }
  const inside = book.found.length;
  find('#open-museum').textContent = inside ? `Museum: ${inside} of ${FINDS.length}` : 'Museum';
  find('#open-new').hidden = !book.ended;
  if (focused) (find(`[data-id='${focused}']`) ?? find('#top-name'))?.focus({ preventScroll: true });
}

type Ended = 'home' | 'asleep' | 'hurt' | 'left' | 'end';
/** Weighs what’s come up, and pays for it. */
function settle(how: Ended, sack: readonly number[], coins: number, deeper: boolean): void {
  const { orders, done, sold, paid } = weigh(sack, book.orders);
  const lumps = sack.reduce((sum, count) => sum + count, 0);
  const trips = book.trips + 1;
  book = { ...book, orders, money: book.money + sold + paid + coins, done: book.done + done.length, trips, heap: book.heap + lumps, sack: null, coins: 0 };
  if (how === 'end') book = { ...book, ended: true, best: book.best ? Math.min(book.best, trips) : trips };
  if (deeper) {
    let stop = book.deepest;
    while (stop > 0 && hardGoing(book.levels, stop)) stop -= 1;
    book = { ...book, stop };
  }
  fillOrders();
  const words = book.ended ? AFTER : GRUMBLES;
  find('#pugh').textContent = how === 'asleep' ? SLEPT : how === 'hurt' ? KNOCKED : deeper && how !== 'end' ? PUGH[book.deepest]! : words[(trips + book.done) % words.length]!;
  const report = find('#report');
  report.replaceChildren();
  for (const id of foundNow) {
    const thing = findCalled(id);
    const row = make('li');
    row.innerHTML = findSvg(thing);
    const text = make('p');
    text.append(make('b', `${thing.name}. `), thing.label);
    row.append(text);
    report.append(row);
  }
  for (const order of done) report.append(make('li', `${NAUGHTY[order.who]![0]}: all there. ${pounds(pays(order))} extra.`, 'best'));
  const given = lumps - sack.reduce((sum, count, kind) => sum + Math.max(0, count - (sent(kind, orders, done) - before(kind))), 0);
  if (lumps > 0) report.append(make('li', `${lumps} ${lumps === 1 ? 'lump' : 'lumps'} of coal, ${pounds(sold)}.${given ? ` ${given === lumps ? 'All' : given} went to the list.` : ''}`));
  if (coins > 0) report.append(make('li', `${pounds(coins)} in ${spares ? 'chocolate coins, and things the museum’s already got' : 'chocolate coins'}.`));
  if (!report.children.length && how !== 'end') report.append(make('li', 'Nothing in the sack this time.'));
  if (how === 'end') report.append(make('li', `Bottom of the pit in ${trips} trips.${book.best < trips ? ` The best is ${book.best}.` : ''}`, 'best'));
  foundNow = [];
}
/** Whether anything came up that’s in the museum already. */
let spares = false;
let gotBefore: number[] = [];
const before = (kind: number): number => gotBefore[kind] ?? 0;
const sent = (kind: number, orders: Book['orders'], done: Book['orders']): number => [...orders, ...done].filter((order) => order.kind === kind).reduce((sum, { got }) => sum + got, 0);

function arriveAtTop(): void {
  cage = 0;
  show('top');
  save();
  drawTop();
  find('#top .scroll').scrollTop = 0;
  find('#top-name').focus({ preventScroll: true });
  aloud(find('#pugh').textContent ?? '');
}
/** Up she comes, one way or another. */
function goUp(how: Ended): void {
  if (stage !== 'down') return;
  if (how === 'asleep' || how === 'hurt') pit.spill();
  const row = pit.y;
  const deeper = pit.deepest > lastDeepest;
  book = { ...book, crackers: pit.crackers, deepest: pit.deepest };
  const sack = [...pit.sack];
  const coins = pit.coins;
  gotBefore = COALS.map((_, kind) => sent(kind, book.orders, []));
  settle(how, sack, coins, deeper);
  show('ride');
  save();
  clearNotices();
  band.bell();
  travel(row, 0, () => {
    arriveAtTop();
    band.band(how === 'end');
  });
}
function travel(from: number, to: number, then: () => void): void {
  cage = still.matches ? to : from;
  ride = { from: cage, to, long: still.matches ? 0.4 : 0.5 + Math.sqrt(Math.abs(to - from)) * 0.16, time: 0, then };
}
let lastDeepest = 0;
function goDown(): void {
  if (stage !== 'top' || tooSoon()) return;
  const stop = Math.min(Number(find<HTMLSelectElement>('#stop').value) || 0, book.deepest);
  book = { ...book, stop };
  pit.kit = kitFrom(book.levels);
  lastDeepest = pit.deepest;
  foundNow = [];
  spares = false;
  chips = [];
  says = [];
  booms = [];
  show('ride');
  band.bell();
  travel(0, TOPS[stop]!, () => {
    pit.lower(stop, book.crackers);
    show('down');
    canvas.focus({ preventScroll: true });
    save();
    if (book.trips === 0) {
      sign(0);
      tip('how', howTo());
    } else aloud(`${STRATA[stop]!.name}.`);
  });
}

// ---- What’s happening down there ----

const HURTS = { pudding: 'Pudding!', gas: 'Sprouts!', cracker: 'Bang!', boar: 'Boar!' } as const;
function hear(news: News): void {
  const { x, y } = news;
  const stratum = STRATA[stratumAt(Math.max(1, Math.round(y)))]!;
  switch (news.is) {
    case 'dug':
      dirty = true;
      scatter(x, y, [stratum.ink, PAPER, INK], 7);
      break;
    case 'coal':
      band.coal(news.kind);
      break;
    case 'full':
      say(x, y, 'Sack’s full');
      break;
    case 'step':
      band.step();
      break;
    case 'thud':
      band.thud();
      if (stage === 'down' && pit.at(x, y) === 's' && Math.abs(x - pit.x) + Math.abs(y - pit.y) === 1) scatter((x + pit.x) / 2, (y + pit.y) / 2, [PAPER], 3);
      break;
    case 'smell':
      band.chirp(true);
      break;
    case 'hot':
      band.tea();
      say(x, y, 'Hot wassail!');
      break;
    case 'coins':
      band.coins();
      say(x, y, pounds(Math.round(4 * stratum.hard ** 1.6)));
      break;
    case 'lights':
      band.lights();
      break;
    case 'find': {
      if (book.found.includes(news.id)) {
        // It’s a new pit, and there’s one in the museum already.
        const worth = Math.round(25 * stratum.hard ** 1.7);
        pit.coins += worth;
        spares = true;
        band.coins();
        say(x, y, `Another one! ${pounds(worth)}`);
        break;
      }
      const thing = findCalled(news.id);
      band.find();
      foundNow.push(news.id);
      book = { ...book, found: [...book.found, news.id], marks: book.marks.filter((spot) => pit.pieces[spot] === 'f') };
      find('#found .art').innerHTML = findSvg(thing);
      find('#found b').textContent = thing.name;
      find('#found div span').textContent = thing.label;
      find('#found').classList.add('shows');
      for (const id of ['#tip', '#sign']) find(id).classList.remove('shows');
      tipGone = 0;
      signGone = 0;
      foundGone = time + 7;
      aloud(`For the museum: ${thing.name}. ${thing.label}`);
      save();
      break;
    }
    case 'stop':
      sign(stratumAt(y));
      band.chirp(false);
      save();
      break;
    case 'fizz':
      band.fizz();
      break;
    case 'bang':
      booms.push({ x, y, left: 0.45 });
      shake = 1;
      scatter(x, y, [stratum.ink, PAPER, '#e5a520'], 30, 2.4);
      band.bang();
      dirty = true;
      break;
    case 'wobble':
      if (Math.abs(y - pit.y) < 9) band.wobble();
      break;
    case 'land':
      if (Math.abs(y - pit.y) < 9) {
        band.land();
        shake = Math.max(shake, 0.35);
        scatter(x, y + 0.4, ['#4a2318', PAPER], 6);
      }
      break;
    case 'puff':
      band.puff();
      break;
    case 'charge':
      band.grunt();
      break;
    case 'crack':
      band.crack();
      scatter(x, y, ['#ffffff', '#cfe6ee', stratum.ink], 18, 1.4);
      break;
    case 'ouch':
      band.ouch();
      shake = Math.max(shake, 0.7);
      say(pit.x, pit.y - 0.5, HURTS[news.by]);
      aloud(`${HURTS[news.by]} ${pit.pies} of ${PIES} mince pies left.`);
      break;
    case 'fined':
      band.tut();
      say(x, y - 0.6, news.lumps ? `Fined ${news.lumps} for merriment` : 'Watch it');
      if (news.lumps) aloud(`Fined ${news.lumps} ${news.lumps === 1 ? 'lump' : 'lumps'} for merriment.`);
      break;
    case 'tired':
      goUp('asleep');
      break;
    case 'out':
      goUp('hurt');
      break;
    case 'up':
      goUp('home');
      break;
    case 'tree':
      // Long enough to look up at it.
      if (!book.ended && !tree.open && !gazing) {
        gazing = still.matches ? 0.6 : 1.8;
        clearNotices();
        band.lights();
      }
      break;
  }
}

// ---- The bottom ----

const tree = find<HTMLDialogElement>('#tree');
let beat = 0;
/** Seconds left of just looking at it. */
let gazing = 0;
function openTree(): void {
  beat = 0;
  turned = performance.now();
  letGo();
  clearNotices();
  drawBeat();
  tree.showModal();
}
function drawBeat(): void {
  const { text, button } = ENDING[beat]!;
  find('#tree-says').textContent = text;
  find('#tree-next').textContent = button;
  const art = find('#tree-art');
  if (beat < 2) art.innerHTML = findSvg({ art: WRAPPED });
  else if (beat === 2) art.innerHTML = `<svg viewBox="0 0 48 48"><path fill="${PAPER}" d="m2 31 9-20 19-8 15 15 1 17-14 11-20-1z"/><path fill="#17161a" d="m6 30 8-17 15-6 12 12 1 15-11 8-17-1z"/><path fill="${PAPER}" d="m14 16 14-5-8 12zM30 21l9 0-7 13zM18 27l8-2-3 11z"/></svg>`;
  find('#tree-says').focus();
}
let turned = 0;
find('#tree-next').addEventListener('click', () => {
  // A second tap meant for the last page doesn’t skip this one.
  if (performance.now() - turned < 350) return;
  turned = performance.now();
  if (beat < ENDING.length - 1) {
    beat += 1;
    band.lights();
    drawBeat();
    return;
  }
  if (!book.found.includes(LAST)) {
    book = { ...book, found: [...book.found, LAST] };
    foundNow.push(LAST);
  }
  goUp('end');
  tree.close();
});
// A browser will shut it anyway if Escape’s pressed enough.
tree.addEventListener('cancel', (event) => event.preventDefault());
tree.addEventListener('close', () => {
  if (stage === 'down') tree.showModal();
});

// ---- The museum ----

const museum = find<HTMLDialogElement>('#museum');
find('#open-museum').addEventListener('click', () => {
  const inside = book.found.length;
  find('#museum-says').textContent = inside === 0 ? 'It’s empty. Dig something up.' : inside === FINDS.length ? 'That’s everything. Mr Pugh’s thinking of charging.' : `${inside} of ${FINDS.length}. The rest’s still down there.`;
  const cases = find('#cases');
  cases.replaceChildren();
  STRATA.forEach(({ name, when, ink }, s) => {
    const reached = s <= book.deepest || FINDS.some((thing) => thing.in === s && book.found.includes(thing.id));
    if (!reached) return;
    const heading = make('h3', `${name}, ${s ? when : 'just now'}`);
    heading.style.color = mix(ink, INK, 0.35);
    const shelf = make('ul');
    for (const thing of FINDS.filter((other) => other.in === s)) {
      const card = make('li');
      if (book.found.includes(thing.id)) {
        card.innerHTML = findSvg(thing);
        card.append(make('b', thing.name), make('p', thing.label));
      } else {
        const gap = make('span', '?', 'gap');
        gap.setAttribute('role', 'img');
        gap.setAttribute('aria-label', 'Not found yet');
        card.append(gap);
      }
      shelf.append(card);
    }
    cases.append(heading, shelf);
  });
  museum.showModal();
  museum.scrollTop = 0;
  find('#museum-name').focus({ preventScroll: true });
});
find('#museum .shut').addEventListener('click', () => museum.close());
for (const dialog of [museum, find<HTMLDialogElement>('#new')]) dialog.addEventListener('click', (event) => {
  const { left, right, top, bottom } = dialog.getBoundingClientRect();
  const outside = event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom;
  if (event.target === dialog && outside) dialog.close();
});

const another = find<HTMLDialogElement>('#new');
find('#open-new').addEventListener('click', () => {
  another.showModal();
  find('#new-name').focus();
});
find('#new-no').addEventListener('click', () => another.close());
find('#new-yes').addEventListener('click', () => {
  another.close();
  const { found, best, done, heap } = book;
  book = { ...fresh(newSeed()), found, best, done, heap };
  pit = dugAlready(book);
  fillOrders();
  find('#report').replaceChildren();
  find('#pugh').textContent = 'A nice fresh bit of ground. Mind the grass.';
  save();
  drawTop();
  find('#top .scroll').scrollTop = 0;
  find('#top-name').focus();
});

// ---- Buttons, keys and fingers ----

find('#begin').addEventListener('click', () => {
  const { sack, coins } = book;
  fillOrders();
  if (sack) {
    // The page was shut with her still down there. Mr Pugh’s had her brought up.
    gotBefore = COALS.map((_, kind) => sent(kind, book.orders, []));
    settle('left', sack, coins, false);
    find('#pugh').textContent = 'There you are. We hauled you up while you were out. You’ve still got your sack.';
  } else find('#pugh').textContent = book.trips === 0 && book.found.length === 0 ? PUGH[0]! : 'Back again? It’s all as you left it.';
  arriveAtTop();
});
find('#down').addEventListener('click', goDown);
find('#stop').addEventListener('change', () => {
  book = { ...book, stop: Number(find<HTMLSelectElement>('#stop').value) || 0 };
  drawTop();
});
const ring = (): void => {
  if (stage !== 'down' || tree.open || gazing || tooSoon()) return;
  goUp(pit.ring());
};
const light = (): void => {
  if (stage === 'down' && !tree.open && !gazing && pit.light()) tip('light', 'Lit! Get away from it.');
};
find('#bell').addEventListener('click', ring);
find('#cracker').addEventListener('click', () => {
  light();
  canvas.focus({ preventScroll: true });
});
const sound = find('#sound');
sound.setAttribute('aria-pressed', `${band.playing}`);
sound.addEventListener('click', () => {
  band.playing = !band.playing;
  sound.setAttribute('aria-pressed', `${band.playing}`);
  keep(SOUND_AS, band.playing ? 'on' : 'off');
  if (band.playing) band.chirp(false);
});

const KEYS: Readonly<Record<string, Way>> = {
  ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 }, ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 },
  KeyA: { x: -1, y: 0 }, KeyD: { x: 1, y: 0 }, KeyW: { x: 0, y: -1 }, KeyS: { x: 0, y: 1 },
};
/** Keys that are down, with the newest last. */
let keys: string[] = [];
/** A key pressed and let go between two frames still counts once. */
let tapped: Way | null = null;
let finger: { readonly id: number; x: number; y: number; across: boolean } | null = null;
function letGo(): void {
  keys = [];
  tapped = null;
  finger = null;
}
addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.altKey || event.metaKey || (stage !== 'down' && stage !== 'ride') || tree.open) return;
  const way = KEYS[event.code];
  if (way) {
    event.preventDefault();
    // One that was already down before the cage left still counts.
    if (event.repeat && keys.includes(event.code)) return;
    keys = [...keys.filter((key) => key !== event.code), event.code];
    if (stage === 'down' && !event.repeat) tapped = way;
  } else if (!event.repeat && event.code === 'KeyB') ring();
  else if (!event.repeat && event.code === 'KeyC') light();
});
addEventListener('keyup', (event) => (keys = keys.filter((key) => key !== event.code)));
addEventListener('blur', letGo);
// Holding Enter down doesn’t buy the shop.
find('#top').addEventListener('keydown', (event) => event.repeat && event.key === 'Enter' && event.target instanceof HTMLButtonElement && event.preventDefault());
canvas.addEventListener('pointerdown', (event) => {
  if ((stage !== 'down' && stage !== 'ride') || finger || event.button !== 0) return;
  finger = { id: event.pointerId, x: event.clientX, y: event.clientY, across: false };
  try {
    canvas.setPointerCapture(event.pointerId);
  } catch {
    // It’s already been let go.
  }
  if (stage === 'down') tapped = pointed();
});
canvas.addEventListener('pointermove', (event) => {
  if (finger?.id === event.pointerId) finger = { ...finger, x: event.clientX, y: event.clientY };
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) canvas.addEventListener(type, (event) => {
  if (finger?.id === event.pointerId) finger = null;
});
canvas.addEventListener('contextmenu', (event) => event.preventDefault());

/** Which way the finger is from her. */
function pointed(): Way | null {
  if (!finger) return null;
  const { x, y } = pit.spot;
  const at = printer.onPage(camera, x, y);
  const box = canvas.getBoundingClientRect();
  const [dx, dy] = [(finger.x - box.left - at.x) / printer.size, (finger.y - box.top - at.y) / printer.size];
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 0.55) return null;
  const across = finger.across ? Math.abs(dx) * 1.25 > Math.abs(dy) : Math.abs(dx) > Math.abs(dy) * 1.25;
  finger.across = across;
  const ways: Way[] = [{ x: Math.sign(dx) as Way['x'], y: 0 }, { x: 0, y: Math.sign(dy) as Way['y'] }];
  const [first, second] = across ? [ways[0]!, ways[1]!] : [ways[1]!, ways[0]!];
  // Round a stone, if the finger’s far enough that way to mean it.
  const blocked = pit.at(pit.x + first.x, pit.y + first.y) === 's' && !(pit.y + first.y === 0 && pit.x === SHAFT);
  return blocked && Math.abs(across ? dy : dx) > 0.6 ? second : first;
}

// ---- Every frame ----

function aim(): { x: number; y: number } {
  const { size, wide, high } = printer;
  if (stage === 'down') return printer.steer(pit.spot.x, pit.spot.y);
  if (stage === 'ride') {
    const under = printer.steer(SHAFT, cage);
    return cage < 3 ? { x: under.x, y: Math.min(under.y, cage - 0.6) } : under;
  }
  const panel = find(stage === 'title' ? '#title' : '#top').getBoundingClientRect();
  const beside = stage === 'top' && panel.top <= 1;
  const [x, y] = beside ? [panel.left / 2, high * 0.8] : [wide / 2, panel.top];
  return { x: SHAFT - (x - wide / 2) / size, y: 0.8 - (y - high / 2) / size };
}
let last = 0;
function frame(now: number): void {
  requestAnimationFrame(frame);
  const seconds = Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;
  if (document.hidden) return;
  printer.fit();
  time += seconds;
  if (ride) {
    ride.time += seconds;
    const through = Math.min(1, ride.time / ride.long);
    const eased = through * through * (3 - 2 * through);
    cage = ride.from + (ride.to - ride.from) * eased;
    if (through >= 1) {
      const { then } = ride;
      ride = null;
      then();
    }
  } else if (gazing > 0) {
    gazing = Math.max(0, gazing - seconds);
    if (gazing === 0) openTree();
  } else if (stage === 'down' && !tree.open) {
    const held = keys.length ? KEYS[keys.at(-1)!]! : pointed();
    pit.advance(seconds, held ?? tapped);
    if (pit.going || held) tapped = null;
    if (pit.going?.digs && pit.going.time >= struck) {
      struck = pit.going.time + 0.24;
      if (pit.at(pit.going.x, pit.going.y) !== 's') {
        band.dig(stratumAt(pit.y));
        if (pit.going.time > 0.1) scatter((pit.x + pit.going.x) / 2, (pit.y + pit.going.y) / 2, [STRATA[stratumAt(pit.y)]!.ink, PAPER], 2);
      }
    } else if (!pit.going?.digs || pit.going.time + 0.3 < struck) struck = 0;
    const heard = pit.heard();
    // Falling asleep right by the tree doesn’t count.
    const there = !book.ended && heard.some((news) => news.is === 'tree');
    for (const news of heard) if (!there || (news.is !== 'tired' && news.is !== 'out')) hear(news);
    if (stage === 'down') gauges();
    sinceSaved += seconds;
    if (dirty && sinceSaved > 5 && stage === 'down') save();
  }
  puffed += ((pit.smells && stage === 'down' ? 1 : 0) - puffed) * Math.min(1, seconds * 10);
  shake = Math.max(0, shake - seconds * 3);
  if (signGone && time > signGone) find('#sign').classList.remove('shows');
  if (foundGone && time > foundGone) find('#found').classList.remove('shows');
  if (tipGone && time > tipGone) find('#tip').classList.remove('shows');
  for (const chip of chips) {
    chip.left -= seconds;
    chip.vy += 16 * seconds;
    chip.x += chip.vx * seconds;
    chip.y += chip.vy * seconds;
    chip.turn += chip.vx * seconds * 3;
  }
  chips = still.matches ? [] : chips.filter(({ left }) => left > 0);
  for (const word of says) {
    word.left -= seconds;
    word.y -= seconds * 0.7;
  }
  says = says.filter(({ left }) => left > 0);
  for (const boom of booms) boom.left -= seconds;
  booms = booms.filter(({ left }) => left > 0);
  const to = aim();
  const follow = settled && !still.matches ? 1 - Math.exp(-seconds * (stage === 'ride' ? 12 : 7)) : 1;
  camera = { x: camera.x + (to.x - camera.x) * follow, y: camera.y + (to.y - camera.y) * follow };
  settled = true;
  printer.draw({
    pit, camera, time, down: stage === 'down', cage, riding: stage !== 'down', puffed, shake, chips, says, booms, marks: book.marks, heap: book.heap, still: still.matches, ended: book.ended,
  });
}
addEventListener('resize', () => (settled = false));
narrow.addEventListener('change', () => (settled = false));
const leave = (): void => {
  if (stage === 'down') save();
};
addEventListener('pagehide', leave);
document.addEventListener('visibilitychange', () => {
  letGo();
  if (document.hidden) leave();
});
if (book.trips > 0 || book.sack || book.found.length > 0) find('#begin').textContent = 'Keep digging';
show('title');
requestAnimationFrame((now) => {
  last = now;
  frame(now);
});
