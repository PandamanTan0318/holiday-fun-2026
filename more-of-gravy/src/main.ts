import { Sound } from './audio';
import { CARDS, type Spirit } from './cards';
import type { Mood } from './figures';
import type { Happening, Haunt, Meters } from './haunt';
import type { KeepsakeId } from './keepsakes';
import { KEEPSAKES } from './keepsakes';
import { trinket } from './emblems';
import { CROWN_RELIGHT, FAINT_NERVE } from './haunt';
import { MISERS, QUIRKS, type MiserId } from './misers';
import { buy, CALLS, choose, haunting, knock, leave, practise, startNight, stopAt, thank, throwOut, walkOn, type Night, type Stop } from './night';
import { drawRoom, SPOTS } from './room';
import { BOOK_AS, join, MUTED_AS, NIGHT_AS, readBook, readNight, record, type Book } from './store';
import { bookSheet, cardButton, coldAbout, company, deckSheet, helpSheet, step, title } from './views';
import { foretell, HAUNTINGS, TERMS, type Term } from './words';

const find = <T extends Element = HTMLElement>(what: string, inside: ParentNode = document): T => {
  const found = inside.querySelector<T>(what);
  if (!found) throw new Error(`No ${what}`);
  return found;
};
const read = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key: string, value: string | null): void => {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Private windows may refuse. The night still works, it is only forgotten.
  }
};

const stage = find('#stage');
const said = find('#said');
const paper = find<HTMLDialogElement>('#paper');
const deckKey = find<HTMLButtonElement>('#deck');
const soundKey = find<HTMLButtonElement>('#sound');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const sound = new Sound(read(MUTED_AS) !== 'yes');

let night: Night | null = null;
let book: Book = readBook(read(BOOK_AS));
let cold = book.cold;
let haunt: Haunt | null = null;

/** What the picture and the meters show, which trails behind what has happened. */
interface Shown extends Record<keyof Meters, number> {
  mood: Mood;
  self: Mood;
  helped: boolean;
}
let shown: Shown | null = null;
/** They are having their go, so cards have to wait. */
let theirs = false;
/** The card a finger has lifted, to be read before it is played. */
let lifted: number | null = null;
/** Counts visits to the screen, so that what was still being told stops when you leave. */
let telling = 0;
let queue: Promise<void> = Promise.resolve();
/** How many lines of each kind have been said, and how many cards since the last answer. */
const spoke = new Map<readonly string[], number>();
let quiet = 1;
/** When this screen opened, when the last click or run of clicks began, and what pressed. */
let opened = 0;
let began = 0;
let pointer = '';

const wait = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, calm.matches ? Math.min(ms, 120) : ms));
const keeps = ((): boolean => {
  write('more-of-gravy:try', 'yes');
  const kept = read('more-of-gravy:try') === 'yes';
  write('more-of-gravy:try', null);
  return kept;
})();
/** The night as this tab last saved or found it. */
let kept: string | null = null;
/** Whether that is still what is put away. Another tab may have started a night since, or got further with this one. */
const current = (): boolean => !keeps || read(NIGHT_AS) === kept;
function save(fresh = false): void {
  if (!night || !(fresh || current())) return;
  kept = night.stage.at === 'morning' || night.stage.at === 'dark' ? null : JSON.stringify(night);
  write(NIGHT_AS, kept);
}

function show(html: string, focus = true): void {
  telling++;
  opened = performance.now();
  theirs = false;
  lifted = null;
  stage.innerHTML = html;
  deckKey.hidden = !night || ['morning', 'dark'].includes(night.stage.at);
  scrollTo(0, 0);
  if (focus) stage.querySelector<HTMLElement>('[tabindex="-1"]')?.focus({ preventScroll: true });
}

function toTitle(focus = true): void {
  night = null;
  haunt = null;
  sound.playing = false;
  document.body.dataset.at = 'title';
  book = join(book, readBook(read(BOOK_AS)));
  show(title(book, readNight(read(NIGHT_AS))), focus);
}

function toCompany(): void {
  night = null;
  haunt = null;
  sound.playing = false;
  document.body.dataset.at = 'company';
  cold = Math.min(cold, book.cold);
  show(company(book, cold));
}

/** Show wherever the night has got to. */
function go(): void {
  if (!night) return toTitle();
  save();
  haunt = haunting(night);
  document.body.dataset.at = night.stage.at;
  sound.playing = night.stage.at !== 'dark';
  if (haunt) openVisit();
  else {
    sound.thaw = night.stage.at === 'morning' ? 1 : (night.thawed.length / CALLS) * 0.9;
    show(step(night, book));
  }
}

// ---- A visit ----

const tag = (term: Term, value: string | number, name: string = TERMS[term][0]): string => `<button type="button" class="tag ${term}" data-act="term" data-value="${term}" title="${TERMS[term][1]}"><b>${value}</b> ${name}</button>`;

function openVisit(): void {
  const { who } = haunt!.visit;
  const { name, trade, quirk, lines } = MISERS[who];
  shown = settle();
  show(`<section id="visit" class="${who}">
    <h2 class="unseen" tabindex="-1">Haunting ${name}</h2>
    <div id="scene"><svg viewBox="0 0 680 452" aria-hidden="true"></svg><p id="bubble" aria-hidden="true"></p><p id="hint"></p></div>
    <div id="them"><p class="who"><strong>${name}</strong> <span>${trade}</span></p>
      <div class="meter frosty" title="${TERMS.frost[1]}"><span></span><b></b></div>
      <div class="meter frighty" title="${TERMS.fright[1]}"><span></span><b></b></div>
      <p id="next"></p>
      <div id="tags"></div>
      ${quirk ? `<p class="quirk"><b>${QUIRKS[quirk].name}.</b> ${QUIRKS[quirk].about}</p>` : ''}</div>
    <div id="me"><div id="wisps"></div><div id="mine"></div><ul id="haunts"></ul><ul id="keepsakes"></ul></div>
    <div id="hand" role="group" aria-label="Your cards"></div>
    <button id="end" type="button" class="main" data-act="end">End turn</button>
  </section>`);
  const { over, turn } = haunt!.visit;
  if (over) shown.mood = shown.self = over === 'thawed' ? 'thawed' : 'scared';
  paint();
  hand();
  if (!over) said.textContent = `${turn === 1 ? `${lines.hello} ` : ''}${warning()}`;
  if (!over && turn === 1) say(lines.hello);
  else if (over) say(over === 'thawed' ? lines.thaw : lines.out);
}

/** The truth, as it stands. */
function settle(mood: Mood = 'cross'): Shown {
  return { ...haunt!.meters, mood, self: 'doubt', helped: haunt!.visit.helped };
}
const warning = (): string => `${haunt!.coming.name} next: ${foretell(haunt!.coming, haunt!)}.`;

/** How they look when nothing in particular is going on. */
function resting(): Mood {
  const { visit } = haunt!;
  const now = shown!;
  if (now.frost <= 0) return 'thawed';
  if (now.fright * 2 >= now.nerve) return 'scared';
  if (now.doubt >= 5) return 'doubt';
  return now.frost * 3 <= visit.frostMax ? 'soft' : 'cross';
}

let painted = '';
function paint(): void {
  if (!haunt || !night || !shown) return;
  const { visit } = haunt;
  const now = shown;
  const picture = drawRoom({ who: visit.who, mood: now.mood, self: now.self, frost: now.frost / visit.frostMax, candle: now.candle / night.candleMax, hauntings: visit.hauntings, links: CALLS - night.thawed.length, helped: now.helped });
  const svg = find<SVGSVGElement>('#scene svg');
  if (picture !== painted || !svg.firstChild) svg.innerHTML = painted = picture;
  sound.thaw = 1 - now.frost / visit.frostMax;

  const bar = (which: string, part: number, text: string): void => {
    const meter = find(`#them .${which}`);
    find('span', meter).style.width = `${Math.max(0, Math.min(1, part)) * 100}%`;
    find('b', meter).textContent = text;
  };
  bar('frosty', now.frost / visit.frostMax, `Frost ${now.frost} of ${visit.frostMax}`);
  bar('frighty', now.fright / now.nerve, `Fright ${now.fright}, faints at ${now.nerve}`);
  find('#them .frighty').classList.toggle('close', now.fright >= now.nerve - 3);
  const tags = [now.doubt ? tag('doubt', now.doubt) : '', now.homesick ? tag('homesick', now.homesick) : '', now.drowsy ? tag('drowsy', now.drowsy) : '', now.cross ? tag('cross', `+${now.cross}`) : ''].join('');
  swap('#tags', tags);
  const over = theirs ? null : visit.over;
  swap('#next', visit.over ? '' : `<b>${haunt.coming.name}</b> next: ${foretell(haunt.coming, haunt)}`);
  swap('#wisps', `${Array.from({ length: Math.max(3, visit.wisps) }, (_, i) => `<svg viewBox="0 0 24 30" aria-hidden="true" class="${i < visit.wisps ? '' : 'spent'}"><path d="M12 2q14 14 8 21q-8 9 -16 0Q-2 14 12 2z"/></svg>`).join('')}<span class="unseen">${visit.wisps} ${visit.wisps === 1 ? 'wisp' : 'wisps'} left</span>`);
  swap('#mine', `${tag('candle', `${now.candle}<small>/${night.candleMax}</small>`)}${now.shelter ? tag('shelter', now.shelter) : ''}`);
  swap('#haunts', Object.entries(visit.hauntings).map(([id, n]) => { const haunting = HAUNTINGS[id as keyof typeof HAUNTINGS]; return `<li title="${haunting.about(n)}"><b>${haunting.name}</b> <span>${haunting.about(n)}</span></li>`; }).join(''));
  swap('#keepsakes', night.keepsakes.map((id: KeepsakeId) => `<li title="${KEEPSAKES[id].name}: ${KEEPSAKES[id].about}">${trinket(id)}</li>`).join(''));
  const end = find<HTMLButtonElement>('#end');
  end.textContent = over === 'thawed' ? 'Leave quietly' : over ? 'Drift off' : 'End turn';
  end.setAttribute('aria-disabled', String(theirs));
  end.classList.toggle('ready', !!over || !visit.hand.some((card) => haunt!.canPlay(card)));
}

/** Only touch what has changed, so that focus and hover stay put. */
const swaps = new WeakMap<Element, string>();
function swap(where: string, html: string): void {
  const place = find(where);
  if (swaps.get(place) === html) return;
  swaps.set(place, html);
  const held = place.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.value : undefined;
  place.innerHTML = html;
  if (held !== undefined) (place.querySelector<HTMLElement>(`[data-value="${held}"]`) ?? find('#end')).focus({ preventScroll: true });
}

function hint(): void {
  const { visit } = haunt!;
  const he = MISERS[visit.who];
  let text = '';
  if (visit.over) text = '';
  else if (lifted !== null) text = 'Tap it again to play it.';
  else if (!book.thawed.length && !theirs) {
    if (visit.turn === 1) text = visit.fright ? 'Now be kind. Every bit of Fright makes your Warm cards stronger.' : 'Rattle your chain first. A frightened miser feels every kind word more.';
    else if (visit.turn === 2) text = 'Shelter keeps huffs off your candle. Look at what’s coming next to see how much you need.';
    else if (visit.turn === 3) text = `Don’t overdo it. At ${visit.nerve} Fright ${he.name} will faint, and you’ll have to start again.`;
  }
  find('#hint').textContent = text;
}

function hand(focusAt?: number): void {
  const place = find('#hand');
  const cards = haunt!.visit.over ? [] : haunt!.visit.hand;
  if (lifted !== null && !cards.some(({ key }) => key === lifted)) lifted = null;
  place.innerHTML = cards.map((card) => cardButton(card, 'play', card.key, haunt!)).join('');
  place.classList.toggle('waiting', theirs);
  spread();
  lift(lifted);
  hint();
  if (focusAt !== undefined) (place.children[Math.min(focusAt, cards.length - 1)] as HTMLElement | undefined ?? find('#end')).focus({ preventScroll: true });
}

function lift(key: number | null): void {
  lifted = key;
  for (const card of find('#hand').children) card.classList.toggle('lifted', (card as HTMLElement).dataset.value === String(key));
}

/** Overlap the cards when there is no room for them side by side. */
function spread(): void {
  const place = document.querySelector<HTMLElement>('#hand');
  const first = place?.firstElementChild as HTMLElement | null;
  if (!place || !first) return;
  const { length } = place.children;
  const gap = length > 1 ? Math.min(8, Math.floor((place.clientWidth - 8 - first.offsetWidth * length) / (length - 1))) : 0;
  place.style.setProperty('--gap', `${gap}px`);
  [...place.children].forEach((card, i) => (card as HTMLElement).style.setProperty('--lean', String(i - (length - 1) / 2)));
}

function say(line: string): void {
  const bubble = document.querySelector('#bubble');
  if (!bubble) return;
  bubble.replaceChildren(...line.split(' / ').flatMap((part, i) => (i ? [document.createElement('br'), part] : [part])).map((part) => (typeof part === 'string' ? part.replaceAll('*', '') : part)));
  bubble.classList.remove('pop');
  void (bubble as HTMLElement).offsetWidth;
  bubble.classList.add('pop');
}
function pick(lines: readonly string[]): string {
  const count = spoke.get(lines) ?? 0;
  spoke.set(lines, count + 1);
  return lines[count % lines.length]!;
}

/** Something small floats up from where it happened. */
function float(where: keyof typeof SPOTS, text: string, kind: string): void {
  const scene = document.querySelector('#scene');
  const matrix = scene?.querySelector('svg')?.getScreenCTM();
  if (!scene || !matrix) return;
  const box = scene.getBoundingClientRect();
  const spot = new DOMPoint(SPOTS[where].x + (Math.random() - 0.5) * 70, SPOTS[where].y).matrixTransform(matrix);
  const bit = document.createElement('span');
  bit.className = `float ${kind}`;
  bit.textContent = text;
  bit.style.left = `${spot.x - box.left}px`;
  bit.style.top = `${spot.y - box.top}px`;
  bit.setAttribute('aria-hidden', 'true');
  scene.append(bit);
  setTimeout(() => bit.remove(), 1500);
}

/** Show and sound one thing, and say how long to look at it. */
function tell(event: Happening): number {
  const now = shown!;
  const { lines, name } = MISERS[haunt!.visit.who];
  switch (event.what) {
    case 'warm':
    case 'melt':
      now.frost -= event.n;
      now.mood = 'soft';
      now.self = 'soft';
      float('miser', `−${event.n}`, 'warm');
      sound.warm(event.n);
      return 260;
    case 'fright':
      now.fright += event.n;
      now.mood = 'scared';
      now.self = 'huff';
      float('miser', `+${event.n} Fright`, 'fright');
      sound.chain(event.n);
      return 260;
    case 'soaked':
      now.doubt = Math.max(0, now.doubt - event.n);
      now.mood = 'doubt';
      float('miser', 'Doubted', 'doubt');
      return 220;
    case 'clear':
      now.doubt = Math.max(0, now.doubt - event.n);
      float('miser', `−${event.n} Doubt`, 'doubt');
      return 160;
    case 'doubt':
      now.doubt += event.n;
      now.mood = 'doubt';
      float('miser', `+${event.n} Doubt`, 'doubt');
      sound.bah();
      return 300;
    case 'freeze':
      now.frost += event.n;
      float('miser', `+${event.n} Frost`, 'frost');
      sound.frost();
      return 300;
    case 'homesick':
      now.homesick += event.n;
      now.mood = 'soft';
      float('miser', `+${event.n} Homesick`, 'homesick');
      sound.warm(1);
      return 160;
    case 'drowsy':
      now.drowsy += event.n;
      float('miser', 'Drowsy', 'homesick');
      return 160;
    case 'cross':
      now.cross += event.n;
      now.mood = 'cross';
      float('miser', 'Crosser', 'fright');
      sound.bah();
      return 260;
    case 'shelter':
      now.shelter += event.n;
      float('candle', `+${event.n} Shelter`, 'shelter');
      return 120;
    case 'relight':
      now.candle += event.n;
      float('candle', `+${event.n}`, 'warm');
      sound.relight();
      return 260;
    case 'burn':
      now.candle = Math.max(0, now.candle - event.n);
      float('candle', `−${event.n}`, 'fright');
      sound.huff(event.n);
      return 260;
    case 'huff':
      now.candle = Math.max(0, now.candle - event.n);
      now.shelter = Math.max(0, now.shelter - event.kept);
      now.mood = 'huff';
      now.self = event.n ? 'scared' : 'doubt';
      if (event.n) {
        float('candle', `−${event.n}`, 'fright');
        sound.huff(event.n);
      } else {
        float('candle', 'Sheltered', 'shelter');
        sound.kept();
      }
      return 460;
    case 'move':
      say(pick(event.move.huff ? lines.huff : lines.doubt));
      return 420;
    case 'nuisance':
      float('ghost', event.n > 1 ? `${event.n} nuisances` : 'A nuisance', 'doubt');
      return 300;
    case 'quirk':
      float('miser', QUIRKS[event.quirk].name, 'doubt');
      return 200;
    case 'unheard':
      float('miser', 'Eh?', 'doubt');
      say('WHAT? SPEAK UP!');
      sound.chain(1);
      return 260;
    case 'faint':
      now.fright = 0;
      now.nerve += FAINT_NERVE;
      now.mood = 'faint';
      say(lines.faint);
      float('miser', 'Fainted', 'fright');
      sound.faint();
      return 1300;
    case 'scrooge':
      now.helped = true;
      now.doubt = 0;
      now.self = 'thawed';
      say(SCROOGE);
      sound.strike(1);
      return 2200;
    case 'crown':
      now.candle = Math.min(CROWN_RELIGHT, night!.candleMax);
      float('candle', 'Still lit!', 'warm');
      sound.relight();
      return 700;
    case 'again':
      float('ghost', 'And again', 'warm');
      return 200;
    case 'thawed':
      now.mood = 'thawed';
      now.self = 'thawed';
      say(lines.thaw);
      sound.thawed();
      said.textContent = `${name} thawed. ${lines.thaw}`;
      return 500;
    case 'out':
      now.candle = 0;
      now.mood = 'cross';
      now.self = 'scared';
      say(lines.out);
      sound.snuffed();
      said.textContent = `Your candle’s out. ${lines.out}`;
      return 900;
    case 'turn': {
      const { nerve, frost, fright, doubt, shelter, homesick, drowsy, cross, candle } = event;
      Object.assign(now, { nerve, frost, fright, doubt, shelter, homesick, drowsy, cross, candle });
      return 0;
    }
    case 'played':
      if (CARDS[event.id].suit === 'nuisance') float('ghost', 'Good riddance', 'shelter');
      return 0;
    case 'haunt':
      return 120;
    case 'draw':
    case 'wisps':
      return 0;
  }
}

const SCROOGE = 'Jacob! I saw your light. You sat up with me once. Budge over.';

/** For anybody who cannot see the picture. */
function sum(events: readonly Happening[]): void {
  const parts: string[] = [];
  const total = (what: string): number => events.reduce((all, event) => (event.what === what && 'n' in event ? all + event.n : all), 0);
  const frost = total('warm') + total('melt');
  if (frost) parts.push(`${frost} Frost melted, ${haunt!.visit.frost} left.`);
  if (total('fright')) parts.push(`${haunt!.visit.fright} Fright.`);
  if (events.some(({ what }) => what === 'faint')) parts.push('They fainted.');
  if (events.some(({ what }) => what === 'huff')) parts.push(`${total('huff')} off your candle, ${night!.candle} left.`);
  if (total('relight')) parts.push(`${total('relight')} back on your candle.`);
  if (events.some(({ what }) => what === 'crown')) parts.push(`It went out, and the paper crown lit it again. ${night!.candle} left.`);
  if (events.some(({ what }) => what === 'scrooge')) parts.push(`Ebenezer Scrooge has come in with a candle. ${SCROOGE}`);
  if (total('homesick')) parts.push(`${haunt!.visit.homesick} Homesick.`);
  if (total('drowsy')) parts.push(`${haunt!.visit.drowsy} Drowsy.`);
  if (total('doubt')) parts.push(`${haunt!.visit.doubt} Doubt.`);
  if (total('shelter')) parts.push(`${haunt!.visit.shelter} Shelter.`);
  if (events.some(({ what }) => what === 'turn')) parts.push(warning());
  const played = events.find((event) => event.what === 'played');
  if (played && !parts.length) parts.push(`${CARDS[played.id].name} played.`);
  // The same words twice running would not be read out again.
  const words = parts.join(' ');
  said.textContent = words === said.textContent ? `${words}\u00a0` : words;
}

function perform(events: readonly Happening[], focusAt?: number): void {
  if (!events.length || !haunt) return;
  const turned = events.some(({ what }) => what === 'turn');
  const over = !!haunt.visit.over;
  const mine = telling;
  save();
  if (over && night) {
    if (haunt.visit.over === 'thawed') remember({ ...night, thawed: [...night.thawed, haunt.visit.who] });
  } else sum(events);
  theirs = turned || over;
  const after = settle();
  // A line for what you did, unless there is something better to say.
  let line = '';
  if (!turned && !over) {
    const lines = MISERS[haunt.visit.who].lines;
    const loud = events.find(({ what }) => what === 'warm' || what === 'fright');
    if (loud && !events.some(({ what }) => what === 'unheard' || what === 'scrooge') && quiet++ % 2 === 1) line = pick(loud.what === 'warm' ? lines.warm : lines.fright);
  }
  if (!theirs) hand(focusAt);
  else {
    lift(null);
    hint();
    // The card that was played goes, and the rest wait to be swept up.
    const played = events.find((event) => event.what === 'played');
    if (played) find('#hand').querySelector(`[data-value="${played.key}"]`)?.remove();
    spread();
    find('#hand').classList.add('waiting');
    if (!turned) hand();
  }
  queue = queue.then(async () => {
    if (line && mine === telling) say(line);
    for (const event of events) {
      if (mine !== telling || !shown) return;
      const look = tell(event);
      paint();
      if (look) await wait(look);
    }
    if (mine !== telling || !shown || !haunt) return;
    // More cards may have been played since, and those get told next.
    const { self } = shown;
    shown = after;
    shown.mood = resting();
    if (over) shown.self = self;
    if (turned || over) {
      theirs = false;
      hand(over ? undefined : focusAt);
    }
    paint();
    if (over && (document.activeElement === document.body || document.activeElement?.closest('#hand, #end, #visit h2'))) find('#end').focus({ preventScroll: true });
  });
}

function remember(at: Night): void {
  book = record(join(book, readBook(read(BOOK_AS))), at);
  write(BOOK_AS, JSON.stringify(book));
}

function playCard(key: number, byKeys: boolean): void {
  if (!haunt || theirs || haunt.visit.over) return;
  const at = haunt.visit.hand.findIndex((card) => card.key === key);
  const card = haunt.visit.hand[at];
  if (!card) return;
  if (!haunt.canPlay(card)) {
    find('#hint').textContent = `That costs ${haunt.cost(card)}, and you have ${haunt.visit.wisps} left.`;
    said.textContent = find('#hint').textContent;
    return;
  }
  lifted = null;
  sound.card();
  perform(haunt.play(key), byKeys ? at : undefined);
}

function endTurn(byKeys: boolean): void {
  if (!haunt || !night || theirs) return;
  if (haunt.visit.over) {
    const { over } = haunt.visit;
    const counts = current();
    leave(night);
    if (over === 'thawed' && night.stage.at === 'morning') {
      if (counts) remember(night);
      sound.morning();
    } else if (over === 'thawed') sound.strike(night.thawed.length);
    return go();
  }
  lifted = null;
  perform(haunt.endTurn(), byKeys ? 0 : undefined);
}

// ---- Everything that can be pressed ----

function open(html: string): void {
  paper.innerHTML = html;
  if (!paper.open) paper.showModal();
  paper.scrollTop = 0;
  find('h2', paper).focus();
}

function act(what: string, value: string, event: MouseEvent): void {
  const byKeys = event.detail === 0;
  const touch = !byKeys && pointer === 'touch';
  // The second half of a double click is not meant for a screen that the first half opened.
  if (event.detail > 1) {
    if (began <= opened) return;
  } else began = performance.now();
  switch (what) {
    case 'resume':
      kept = read(NIGHT_AS);
      night = readNight(kept);
      return go();
    case 'company':
      return toCompany();
    case 'home':
      return toTitle();
    case 'book':
      return open(bookSheet(book));
    case 'close':
      return paper.close();
    case 'set-out':
      night = startNight(value as Spirit, cold, Math.floor(Math.random() * 2 ** 31));
      save(true);
      sound.strike(3);
      return go();
    case 'term':
      find('#hint').textContent = `${TERMS[value as Term][0]}: ${TERMS[value as Term][1]}`;
      said.textContent = TERMS[value as Term][1];
      return;
    case 'play':
      if (touch && lifted !== Number(value)) {
        if (theirs) return;
        lift(Number(value));
        return hint();
      }
      return playCard(Number(value), byKeys);
    case 'end':
      return endTurn(byKeys);
  }
  if (!night) return;
  const steps: Record<string, () => boolean> = {
    knock: () => knock(night!, value as MiserId),
    thank: () => thank(night!, Number(value)),
    decline: () => thank(night!, null),
    stop: () => stopAt(night!, value as Stop),
    walk: () => walkOn(night!),
    tinker: () => practise(night!, Number(value)),
    barrow: () => throwOut(night!, Number(value)),
    buy: () => buy(night!, value as KeepsakeId),
    choose: () => choose(night!, Number(value)),
  };
  if (!steps[what]?.()) return;
  if (what === 'knock') sound.chain(6);
  else if (what === 'stop' && value === 'lamp') sound.relight();
  else sound.card();
  go();
}

const outside = (box: Element, { clientX: x, clientY: y }: MouseEvent): boolean => {
  const { left, right, top, bottom } = box.getBoundingClientRect();
  return x < left || x > right || y < top || y > bottom;
};

let dragged = false;
/** The press began outside the open sheet of paper. */
let beside = false;
document.addEventListener('click', (event) => {
  sound.wake();
  if (dragged) {
    dragged = false;
    return;
  }
  const key = (event.target as Element).closest<HTMLElement>('[data-act]');
  if (key) act(key.dataset.act!, key.dataset.value ?? '', event);
  else if (event.target === paper && beside && outside(paper, event)) paper.close();
  else if (lifted !== null && haunt) {
    lift(null);
    hint();
  }
});

/** A card can also be thrown up at them. */
let drag: { id: number; card: HTMLElement; x: number; y: number } | null = null;
document.addEventListener('pointerdown', (event) => {
  pointer = event.pointerType;
  beside = outside(paper, event);
  if (!event.isPrimary || event.button !== 0) return;
  dragged = false;
  if (theirs) return;
  const card = (event.target as Element).closest<HTMLElement>('#hand .card');
  if (card) drag = { id: event.pointerId, card, x: event.clientX, y: event.clientY };
});
document.addEventListener('pointermove', (event) => {
  if (!drag || event.pointerId !== drag.id) return;
  const x = event.clientX - drag.x;
  const y = event.clientY - drag.y;
  if (!dragged && Math.hypot(x, y) < 12) return;
  dragged = true;
  drag.card.classList.add('dragging');
  drag.card.style.translate = `${x}px ${y}px`;
});
const drop = (event: PointerEvent): void => {
  if (!drag || event.pointerId !== drag.id) return;
  const { card, y } = drag;
  drag = null;
  if (!dragged) return;
  card.classList.remove('dragging');
  card.style.translate = '';
  // The click that may follow belongs to the drag. If none does, the next press clears this.
  setTimeout(() => (dragged = false), 0);
  if (event.type === 'pointerup' && y - event.clientY > 70 && card.isConnected) {
    sound.wake();
    playCard(Number(card.dataset.value), false);
  }
};
document.addEventListener('pointerup', drop);
document.addEventListener('pointercancel', drop);

document.addEventListener(
  'keydown',
  (event) => {
    // A key that is held down should not press whatever turns up next.
    if (event.repeat && (event.key === 'Enter' || event.key === ' ') && (event.target as Element).closest('button')) return event.preventDefault();
    if (event.ctrlKey || event.metaKey || event.altKey || event.repeat || paper.open) return;
    if (event.key.toLowerCase() === 'm') toggleSound();
    if (!haunt) return;
    if (/^\d$/.test(event.key)) {
      const card = haunt.visit.hand[(Number(event.key) + 9) % 10];
      sound.wake();
      if (card) playCard(card.key, true);
    } else if (event.key.toLowerCase() === 'e') {
      sound.wake();
      endTurn(true);
    } else if (event.key === 'Escape' && lifted !== null) {
      lift(null);
      hint();
    }
  },
  true,
);
document.addEventListener('change', (event) => {
  const picked = event.target as HTMLInputElement;
  if (picked.name !== 'cold') return;
  cold = Number(picked.value);
  find('#cold-about').textContent = coldAbout(cold);
});

function toggleSound(): void {
  sound.set(!sound.on);
  write(MUTED_AS, sound.on ? null : 'yes');
  soundKey.setAttribute('aria-pressed', String(sound.on));
}
soundKey.setAttribute('aria-pressed', String(sound.on));
soundKey.addEventListener('click', toggleSound);
find('#help').addEventListener('click', () => open(helpSheet()));
deckKey.addEventListener('click', () => night && open(deckSheet(night)));
document.addEventListener('visibilitychange', () => (document.hidden ? sound.rest() : sound.again()));
new ResizeObserver(spread).observe(stage);
toTitle(false);
