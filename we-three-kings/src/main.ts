import { BACK, face, GRAN, thingArt } from './art';
import { dealOut, isClear, isFree, isStuck, isUp, movesIn, play, solve, start, turn, type Deal, type Move, type State } from './game';
import { ENDING, LAST, NIGHTS, type Night } from './nights';
import { LOST, type Card } from './pack';
import { Sounds } from './sound';
import { doneSoFar, matchesIn, merge, readTin, SAVED_AS, type Tin } from './store';
import { hint, JAMMY, LAST_ONE, matchesWon, NO_WAY, odd, running, seen, STUCK, tookBack, wontGo } from './words';

const MUTED_AS = 'we-three-kings:muted';
/** How tall a card is, for how wide. */
const RATIO = 1.4;
/** Twelfth Night, cleared, with somebody gone off before the end of it. */
const GAP_AS = 'we-three-kings:gap';
const GAP = { x: 3, y: 1.1 };
const KING: Card = { rank: 12, suit: 'hearts', kind: 'card' };
const HATS = ['#e0524a', '#f0b52e', '#4f9a6a', '#5b8fc9', '#d978a8', '#ef8a3c'];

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
function save(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // It lasts as long as the page is open.
  }
}

const [felt, says, acts, nights, tally, aloud] = [find<HTMLElement>('#felt'), find<HTMLElement>('#says'), find<HTMLElement>('#acts'), find<HTMLElement>('#nights'), find<HTMLElement>('#tally'), find<HTMLElement>('#aloud')];
const lid = find<HTMLDialogElement>('#lid');
const sounds = new Sounds(read(MUTED_AS) !== 'yes');
find('#face').innerHTML = GRAN;

type Stage = 'title' | 'play' | 'end';
type Mood = 'plain' | 'glad' | 'cross';
let stage: Stage = 'title';
let tin: Tin = readTin(read(SAVED_AS));
let night: Night = NIGHTS[Math.min(doneSoFar(tin), LAST)]!;
let deal: Deal | null = null;
/** How the table’s been, oldest first, and what was done to get from each to the next. */
let past: State[] = [];
let moves: Move[] = [];
/** Nothing’s been taken back, and nobody’s been asked. */
let fair = true;
let chat = 0;
let timer = 0;
let deals = 0;

/* The cards. Every one is on the table the whole time, and slides about on it. */

let laid: HTMLButtonElement[] = [];
let held: HTMLElement[] = [];
let first: HTMLElement | null = null;
let king: HTMLButtonElement | null = null;
let space: HTMLElement | null = null;
const deck = document.createElement('button');
deck.type = 'button';
deck.id = 'deck';

interface Spot {
  readonly x: number;
  readonly y: number;
}
let [wide, left, top] = [60, 0, 0];
let measured = '';
const size = (): string => `${stage === 'title'} ${felt.clientWidth} ${felt.clientHeight}`;
let [deckAt, pileAt]: [Spot, Spot] = [{ x: 0, y: 0 }, { x: 0, y: 0 }];
function measure(): void {
  measured = size();
  const [across, down] = [felt.clientWidth - 16, felt.clientHeight - 16];
  const playing = stage !== 'title';
  const [xs, bottom] = [night.places.map(({ x }) => x), Math.max(...night.places.map(({ y }) => y)) + 1];
  const [start, long] = [Math.min(...xs), Math.max(...xs) - Math.min(...xs) + 1];
  const [side, foot] = playing ? [1.5, 1.15] : [0, 0];
  // Upright, the pack always goes underneath, so that it doesn’t hop about.
  const beside = playing && innerHeight > innerWidth ? 0 : Math.min(across / (long + side), down / (bottom * RATIO), 132);
  const below = Math.min(across / long, down / ((bottom + foot) * RATIO), 132);
  wide = Math.max(beside, below);
  const [extraWide, extraTall] = beside >= below ? [side, 0] : [0, foot];
  left = (felt.clientWidth - (long + extraWide) * wide) / 2 - start * wide;
  top = (felt.clientHeight - (bottom + extraTall) * wide * RATIO) / 2;
  if (beside >= below) [deckAt, pileAt] = [{ x: start + long + 0.45, y: bottom / 2 - 1.1 }, { x: start + long + 0.45, y: bottom / 2 + 0.1 }];
  else [deckAt, pileAt] = [{ x: start + long / 2 - 1.1, y: bottom + 0.15 }, { x: start + long / 2 + 0.1, y: bottom + 0.15 }];
  felt.style.setProperty('--w', `${wide * 0.95}px`);
}
function put(element: HTMLElement, { x, y }: Spot, z: number, up = true, lean = 0): void {
  element.style.transform = `translate(${left + (x + 0.025) * wide}px, ${top + y * wide * RATIO}px) rotate(${lean}deg)`;
  element.style.zIndex = String(z);
  element.classList.toggle('up', up);
}
function made<T extends HTMLElement>(element: T, card: Card, shown = false): T {
  element.classList.add('card');
  // Nobody can turn a biscuit face down.
  element.classList.toggle('odd', shown);
  element.innerHTML = `<span class="turn"><span class="front">${face(card, night.things)}</span><span class="back">${BACK}</span></span>`;
  return element;
}
const isOdd = (card: Card): boolean => card.kind !== 'card' || night.things.some((thing) => LOST[thing].rank === card.rank && LOST[thing].suit === card.suit);
const now = (): State => past.at(-1)!;

function layOut(): void {
  if (!deal) return;
  laid = deal.cards.map((card, i) => {
    const button = made(document.createElement('button'), card, isOdd(card));
    button.type = 'button';
    button.dataset.at = String(i);
    button.addEventListener('click', () => tap(i));
    return button;
  });
  held = deal.hand.map((card) => made(document.createElement('div'), card));
  first = made(document.createElement('div'), deal.first);
  [king, space] = [null, null];
  for (const element of [...held, first]) element.setAttribute('aria-hidden', 'true');
  felt.replaceChildren(...laid, deck, ...held, first);
}
function render(): void {
  measure();
  if (!deal || !first) {
    felt.replaceChildren(...night.places.map((place, i) => {
      const card = document.createElement('div');
      card.className = 'card';
      card.innerHTML = `<span class="turn"><span class="back">${BACK}</span></span>`;
      put(card, place, i, false);
      return card;
    }));
    return;
  }
  const state = now();
  const lean = (n: number): number => ((n * 37) % 9) - 4;
  put(first, pileAt, 100, true, 1);
  held.forEach((element, i) => {
    if (i >= state.turned) put(element, { x: deckAt.x, y: deckAt.y - Math.min(4, deal!.hand.length - i) * 0.012 }, 60 - i, false);
  });
  laid.forEach((button, i) => {
    const [free, up, gone] = [isFree(deal!, state, i), isUp(deal!, state, i), state.gone[i]!];
    if (!gone) put(button, night.places[i]!, i, up);
    button.tabIndex = free && stage === 'play' ? 0 : -1;
    button.setAttribute('aria-disabled', String(!free));
    button.classList.toggle('free', free);
    button.classList.toggle('gone', gone);
    button.toggleAttribute('data-jam', state.jam.includes(i));
    const card = deal!.cards[i]!;
    const jam = state.jam.includes(i);
    if (button.dataset.drawn !== String(jam)) {
      button.dataset.drawn = String(jam);
      button.querySelector('.front')!.innerHTML = face(card, night.things, jam);
    }
    if (gone) button.setAttribute('aria-hidden', 'true');
    else button.removeAttribute('aria-hidden');
    button.setAttribute('aria-label', `${up || isOdd(card) ? seen(card, night.things) : 'A card, face down'}${(up || isOdd(card)) && jam ? ', with jam on' : ''}${free ? '' : ', covered'}`);
  });
  // The pile, in the order it went down.
  let turned = 0;
  moves.forEach((move, n) => {
    if (move === 'turn') put(held[turned++]!, pileAt, 101 + n, true, lean(n));
    else if (past[n + 1]!.gone[move] && !past[n]!.gone[move]) put(laid[move]!, pileAt, 101 + n, true, lean(n));
  });
  const more = deal.hand.length - state.turned;
  put(deck, deckAt, 61);
  deck.classList.toggle('none', !more);
  deck.setAttribute('aria-disabled', String(!more || stage !== 'play'));
  deck.tabIndex = stage === 'play' ? 0 : -1;
  deck.setAttribute('aria-label', `Turn one over. ${more} left. On the pile: ${seen(state.top, night.things)}`);
  deck.innerHTML = `<b>${more}</b>`;
  if (space) put(space, GAP, 1);
  if (king) put(king, king.dataset.on ? pileAt : GAP, king.dataset.on ? 900 : 90, true, king.dataset.on ? 2 : -3);
  const { run, matches } = state;
  tally.innerHTML = `<b>${matchesWon(matches)}</b><span aria-hidden="true">${'<i></i>'.repeat(Math.min(run, 13))}</span>`;
}

/* Gran. */

/** Fade out the bottom while there’s more to read. */
function fade(): void {
  says.classList.toggle('more', says.scrollTop + says.clientHeight < says.scrollHeight - 3);
}
says.addEventListener('scroll', fade, { passive: true });
new ResizeObserver(fade).observe(says);
function say(lines: readonly string[] | string, mood: Mood = 'plain', title = ''): void {
  document.body.dataset.mood = mood;
  const all = (typeof lines === 'string' ? [lines] : lines).map((line) => {
    const p = document.createElement('p');
    p.textContent = line;
    return p;
  });
  if (title) {
    const h2 = document.createElement('h2');
    h2.textContent = title;
    all.unshift(h2);
  }
  says.replaceChildren(...all);
  says.scrollTop = 0;
  fade();
}
type Offer = readonly [label: string, act: () => void, key?: string];
let offeredAt = 0;
function offer(...offered: readonly Offer[]): void {
  const had = acts.contains(document.activeElement);
  if (offered.map(([label]) => label).join() !== [...acts.children].map(({ textContent }) => textContent).join()) offeredAt = performance.now();
  acts.replaceChildren(...offered.map(([label, act, key], i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    if (key) {
      button.setAttribute('aria-keyshortcuts', key);
      button.title = `${label} (${key})`;
    }
    button.className = i || stage === 'play' ? '' : 'big';
    button.addEventListener('click', () => {
      // A press meant for whatever was there before.
      if (performance.now() - offeredAt < 300) return;
      sounds.wake();
      act();
    });
    return button;
  }));
  if (had) acts.querySelector('button')!.focus({ preventScroll: true });
}
function to(next: Stage): void {
  stage = next;
  document.body.dataset.stage = next;
}

/* The twelve nights. */

function showNights(): void {
  nights.replaceChildren(...NIGHTS.map((one, i) => {
    const [li, button] = [document.createElement('li'), document.createElement('button')];
    button.type = 'button';
    button.disabled = i > doneSoFar(tin);
    button.setAttribute('aria-pressed', String(one === night));
    const win = tin[one.id];
    button.setAttribute('aria-label', `${one.date}${win ? `, done${win.fair ? ', fair and square' : ''}` : ''}`);
    button.innerHTML = `${i < 7 ? 25 + i : i - 6}<span>${win ? (win.fair ? '★' : '✓') : ''}</span>`;
    button.addEventListener('click', () => {
      choose(one);
      nights.querySelectorAll('button')[i]!.focus({ preventScroll: true });
    });
    li.append(button);
    return li;
  }));
}
function forget(): void {
  clearTimeout(timer);
  timer = 0;
  [deal, past, moves] = [null, [], []];
  delete document.body.dataset.stuck;
}
function choose(one: Night): void {
  forget();
  night = one;
  to('title');
  find<HTMLElement>('#face').style.setProperty('--hat', HATS[NIGHTS.indexOf(one) % HATS.length]!);
  const win = tin[one.id];
  const lines = one.id === 'jan-5' && win ? ['We’ve got all four kings now, and a beermat over. Same again?'] : one.gran;
  say([...lines, ...(win ? [`Your best is ${matchesWon(win.matches)}.`] : [])], 'plain', `${one.date}: ${one.shape}`);
  tally.textContent = doneSoFar(tin) ? `${matchesWon(matchesIn(tin))} won` : '';
  showNights();
  if (one.id === 'jan-5' && !win && read(GAP_AS)) {
    say(['The table’s clear, and I’m still waiting for that purse.'], 'plain', `${one.date}: ${one.shape}`);
    offer(['Pass her the purse', resume], ['Deal', begin]);
  } else offer(['Deal', begin], ...(one.things.length > 1 ? [['Look in the lid', openLid, 'L'] as Offer] : []));
  render();
}

function begin(): void {
  const found = Boolean(tin['jan-5']);
  lay(dealOut(night, Math.random, night.id !== 'jan-5' || found));
}
function lay(next: Deal): void {
  forget();
  deal = next;
  past = [start(deal)];
  fair = true;
  to('play');
  say(NIGHTS.indexOf(night) ? 'Off you go, then. Look in the lid if you forget what’s what.' : 'Off you go, then. One up or one down from the one that’s face up, or turn one over off the pack.');
  offerPlay();
  layOut();
  render();
  // They start off on the pack, and go out one at a time.
  const ends = laid.map((button) => button.style.transform);
  const from = deck.style.transform;
  for (const button of laid) {
    button.style.transition = 'none';
    button.style.transform = from;
  }
  void felt.offsetWidth;
  laid.forEach((button, i) => {
    button.style.transition = '';
    button.style.transitionDelay = `${i * 28}ms`;
    button.style.transform = ends[i]!;
  });
  const run = ++deals;
  setTimeout(() => {
    if (run !== deals) return;
    settle();
  }, 400 + laid.length * 28);
  sounds.deal(Math.min(24, laid.length));
  aloud.textContent = `On the pile: ${seen(deal.first, night.things)}`;
  focusOn();
}
function offerPlay(): void {
  offer(['Take it back', back, 'U'], ['Ask Gran', ask, 'A'], ['The lid', openLid, 'L'], ['Deal again', begin, 'R']);
}

/** Everything where it ought to be, with no sliding. */
function redraw(): void {
  felt.classList.add('still');
  render();
  void felt.offsetWidth;
  felt.classList.remove('still');
}
/** Whatever’s still waiting to be dealt goes now. */
function settle(): void {
  for (const button of laid) {
    if (!button.style.transitionDelay) continue;
    button.style.transitionDelay = '';
    for (const animation of button.getAnimations()) animation.finish();
  }
}

/** Somewhere sensible to be, once whatever you were on has gone. */
function focusOn(near?: number): void {
  const free = laid.filter((button) => button.classList.contains('free'));
  if (!free.length) return deck.focus({ preventScroll: true });
  const at = near === undefined ? { x: 0, y: 9 } : night.places[near]!;
  const far = (button: HTMLElement): number => {
    const { x, y } = night.places[Number(button.dataset.at)]!;
    return Math.hypot(x - at.x, y - at.y);
  };
  free.sort((one, two) => far(one) - far(two))[0]!.focus({ preventScroll: true });
}

function did(next: State, move: Move): void {
  settle();
  past.push(next);
  moves.push(move);
  felt.querySelectorAll('.look').forEach((element) => element.classList.remove('look'));
  render();
}
function tap(i: number): void {
  if (stage !== 'play' || !deal || timer) return;
  const state = now();
  if (!isFree(deal, state, i)) return;
  const card = deal.cards[i]!;
  const next = play(deal, state, i);
  if (!next) {
    sounds.no();
    say(wontGo(card, state.top, night.things), 'cross');
    const turning = laid[i]!.firstElementChild!;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) turning.animate([{ translate: '0' }, { translate: '-7%' }, { translate: '7%' }, { translate: '-4%' }, { translate: '0' }], 260);
    return;
  }
  const held = document.activeElement === laid[i];
  did(next, i);
  chat++;
  const jammed = !next.gone[i];
  sounds.card(next.run);
  if (jammed) sounds.jam();
  else if (card.kind === 'dog') sounds.dog();
  else if (card.kind === 'cracker') sounds.bang();
  if (card.kind === 'cracker') bang();
  const cheer = running(next.run, chat);
  if (card.kind !== 'card') say(odd(card), 'glad');
  else if (cheer) say(cheer, 'glad');
  else if (jammed) say(JAMMY);
  else if (document.body.dataset.mood === 'cross') say('That’s it.');
  aloud.textContent = jammed ? '' : `${seen(card, night.things)} on the pile`;
  if (held && !jammed) focusOn(i);
  after();
}
function draw(): void {
  if (stage !== 'play' || !deal || timer) return;
  const next = turn(deal, now());
  if (!next) return;
  did(next, 'turn');
  sounds.turn();
  aloud.textContent = seen(next.top, night.things);
  if (next.turned === deal.hand.length) say(LAST_ONE);
  after();
}
function after(): void {
  const state = now();
  if (isClear(state)) {
    // Kept straight away, in case anybody’s in a hurry.
    if (awaited()) save(GAP_AS, JSON.stringify({ matches: state.matches, fair }));
    else keep();
    timer = window.setTimeout(cleared, 650);
    return;
  }
  const stuck = isStuck(deal!, state);
  document.body.toggleAttribute('data-stuck', stuck);
  if (stuck) say(STUCK[chat % 2]!, 'cross');
}
function back(): void {
  if (stage !== 'play' || timer || past.length < 2) return;
  settle();
  past.pop();
  const move = moves.pop()!;
  fair = false;
  delete document.body.dataset.stuck;
  felt.querySelectorAll('.look').forEach((element) => element.classList.remove('look'));
  render();
  sounds.turn();
  say(tookBack(moves.length + chat));
  aloud.textContent = `Taken back. On the pile: ${seen(now().top, night.things)}`;
  if (move !== 'turn' && document.activeElement === deck) laid[move]!.focus({ preventScroll: true });
}
function ask(): void {
  if (stage !== 'play' || !deal || timer) return;
  fair = false;
  const way = solve(deal, now(), 40000);
  if (!way) return say(NO_WAY, 'cross');
  const move = way[0]!;
  chat++;
  const element = move === 'turn' ? deck : laid[move]!;
  felt.querySelectorAll('.look').forEach((one) => one.classList.remove('look'));
  element.classList.add('look');
  say(hint(move === 'turn', movesIn(deal, now()).length > 0, chat));
  aloud.textContent = move === 'turn' ? 'She’s looking at the pack.' : `She’s looking at ${seen(deal.cards[move]!, night.things)}.`;
}
function bang(): void {
  const burst = document.createElement('div');
  burst.className = 'burst';
  burst.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 22; i++) {
    const bit = document.createElement('i');
    bit.style.cssText = `--a:${i * 16.4}deg;--far:${2 + (i % 4) * 0.7};background:${HATS[i % HATS.length]!}`;
    burst.append(bit);
  }
  burst.style.transform = `translate(${left + (pileAt.x + 0.5) * wide}px, ${top + (pileAt.y + 0.5) * wide * RATIO}px)`;
  felt.append(burst);
  setTimeout(() => burst.remove(), 1000);
}

/* The end of a night. */

/** Whether there’s still a king of hearts to be found. */
const awaited = (): boolean => night.id === 'jan-5' && !tin['jan-5'];
function keep(): void {
  tin = merge(merge(tin, readTin(read(SAVED_AS))), { [night.id]: { matches: now().matches, fair } });
  save(SAVED_AS, JSON.stringify(tin));
}
function cleared(): void {
  timer = 0;
  const waiting = !past.length || awaited();
  lid.close();
  to('end');
  render();
  if (waiting) return gap();
  sounds.song(false);
  finish([...(night.after ? [night.after] : ['That’s the table clear.'])]);
}
function finish(lines: readonly string[]): void {
  const { matches } = now();
  say(lines, 'glad', `${matchesWon(matches)}${fair ? ', fair and square' : ''}`);
  const next = NIGHTS[NIGHTS.indexOf(night) + 1];
  offer(...(next ? [[next.date, () => choose(next)] as Offer] : []), ['Another hand', begin], ['Put the cards away', () => choose(night)]);
  acts.querySelector('button')!.focus({ preventScroll: true });
  aloud.textContent = 'The table’s clear.';
}
/** Twelfth Night. There’s one that isn’t there. */
function gap(): void {
  space = document.createElement('div');
  space.className = 'gap';
  felt.append(space);
  say(ENDING.gap);
  render();
  offer(['Pass her the purse', () => {
    king = made(document.createElement('button'), KING);
    king.type = 'button';
    king.id = 'king';
    king.classList.add('free');
    king.setAttribute('aria-label', 'The king of hearts');
    king.addEventListener('click', putOn);
    felt.append(king);
    render();
    say([...ENDING.purse, ...ENDING.after]);
    offer(['Put him on', putOn]);
  }]);
  acts.querySelector('button')!.focus({ preventScroll: true });
}
/** Back to where they were, near enough: a table that’s been cleared, and the matches it was worth. */
function resume(): void {
  forget();
  deal = dealOut(night, Math.random, false);
  past = [start(deal)];
  for (const move of solve(deal, now()) ?? []) {
    past.push(move === 'turn' ? turn(deal, now())! : play(deal, now(), move)!);
    moves.push(move);
  }
  const { matches } = now();
  fair = false;
  try {
    const kept = JSON.parse(read(GAP_AS) ?? '') as { matches?: unknown; fair?: unknown } | null;
    fair = kept?.fair === true;
    past.push({ ...past.pop()!, matches: typeof kept?.matches === 'number' ? kept.matches : matches, run: 0 });
  } catch {
    // It’ll have to be worth whatever this one is.
  }
  to('end');
  layOut();
  gap();
}
function putOn(): void {
  if (!king || king.dataset.on || stage !== 'end') return;
  sounds.wake();
  keep();
  sounds.song(true);
  finish(ENDING.done);
  space?.remove();
  space = null;
  // What she says next may move the table, so that first, and then he slides over.
  redraw();
  king.dataset.on = 'yes';
  king.tabIndex = -1;
  render();
}

/* Everything else. */

function openLid(): void {
  if (lid.open) return;
  find('#list').innerHTML = night.things.map((thing) => {
    const { name, why, rank, suit } = LOST[thing];
    return `<li><span class="pair">${thingArt(thing)}${face({ rank, suit, kind: 'card' }, [])}</span><p><b>${name}</b> ${why}</p></li>`;
  }).join('') + (night.id === 'jan-5' && !tin['jan-5'] ? '<li><p><b>King of hearts</b> See beermat. (Can’t find beermat.)</p></li>' : '');
  lid.showModal();
  lid.scrollTop = 0;
}
const shutLid = (): void => lid.close();
find('#shut').addEventListener('click', shutLid);
lid.addEventListener('click', (event) => {
  const { left: x, right, top: y, bottom } = lid.getBoundingClientRect();
  // Outside it, on the dark bit. A press from the keyboard is at nought.
  if (event.target === lid && event.detail && (event.clientX < x || event.clientX > right || event.clientY < y || event.clientY > bottom)) shutLid();
});

deck.addEventListener('click', draw);
find('#leave').addEventListener('click', () => {
  choose(night);
  acts.querySelector('button')!.focus({ preventScroll: true });
});
const soundButton = find<HTMLButtonElement>('#sound');
soundButton.setAttribute('aria-pressed', String(sounds.playing));
soundButton.addEventListener('click', () => {
  sounds.playing = !sounds.playing;
  soundButton.setAttribute('aria-pressed', String(sounds.playing));
  save(MUTED_AS, sounds.playing ? 'no' : 'yes');
  if (sounds.playing) sounds.turn();
});

const ARROWS: Readonly<Record<string, readonly [x: number, y: number]>> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
/** The nearest card you could pick up, in that direction. */
function along([dx, dy]: readonly [number, number]): void {
  const on = document.activeElement;
  const spotOf = (element: Element): Spot => (element === deck ? deckAt : night.places[Number((element as HTMLElement).dataset.at)]!);
  const all: HTMLElement[] = [...laid.filter((button) => button.classList.contains('free')), deck];
  if (!on || !all.includes(on as HTMLElement)) return focusOn();
  const from = spotOf(on);
  let [best, nearest] = [null as HTMLElement | null, Infinity];
  for (const element of all) {
    const to = spotOf(element);
    const [ahead, aside] = [(to.x - from.x) * dx + (to.y - from.y) * dy, Math.abs((to.x - from.x) * dy) + Math.abs((to.y - from.y) * dx)];
    if (element === on || ahead < 0.05 || ahead + aside * 2 >= nearest) continue;
    [best, nearest] = [element, ahead + aside * 2];
  }
  best?.focus({ preventScroll: true });
}
addEventListener('keydown', (event) => {
  // Leaning on Enter isn’t playing a card over and over.
  if (event.repeat && event.key === 'Enter' && (felt.contains(document.activeElement) || acts.contains(document.activeElement))) event.preventDefault();
  if (event.ctrlKey || event.metaKey || event.altKey || lid.open) return;
  const key = event.key.toLowerCase();
  if (key === 'l' && night.things.length) openLid();
  if (stage !== 'play' || event.repeat && !ARROWS[event.key]) return;
  if (key === 'd') draw();
  else if (key === 'u') back();
  else if (key === 'a') ask();
  else if (key === 'r') begin();
  else if (ARROWS[event.key] && !says.contains(document.activeElement)) {
    event.preventDefault();
    along(ARROWS[event.key]!);
  }
});
document.addEventListener('visibilitychange', () => sounds.rest(document.hidden));
addEventListener('pageshow', () => sounds.rest(false));
let resizing = 0;
new ResizeObserver(() => {
  cancelAnimationFrame(resizing);
  resizing = requestAnimationFrame(() => {
    if (size() === measured) return;
    settle();
    redraw();
  });
}).observe(felt);

choose(night);
offeredAt = -1000;
document.body.dataset.ready = '';
