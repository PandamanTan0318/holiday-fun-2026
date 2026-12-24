import '../style.css';
import { ART } from './art';
import { Sound } from './audio';
import { angel, at, certain, poor, sheep, W } from './ink';
import { PAGES, TALL, WIDE, type Line, type Spot, type Thing } from './pages';
import { GROUNDS, place } from './places';
import { ALL_WORDS, begin, isDone, isReady, isShown, play, solve, type Move, type State } from './rules';
import { isOpen, join, nextPage, readBook, SAVED_AS, type Book } from './store';
import { WORDS } from './words';

const find = <T extends Element = HTMLElement>(what: string, inside: ParentNode = document): T => inside.querySelector<T>(what)!;
const cover = find('#cover');
const pageView = find('#page');
const stage = find('#stage');
const sheet = find('#sheet');
const title = find('#title');
const speech = find('#speech');
const wordBox = find('#word');
const means = find('#means');
const pocket = find('#pocket');
const undo = find<HTMLButtonElement>('#undo');
const again = find<HTMLButtonElement>('#again');
const ask = find<HTMLButtonElement>('#ask');
const goOn = find<HTMLButtonElement>('#on');
const soundKey = find<HTMLButtonElement>('#sound');
const paper = find<HTMLDialogElement>('#paper');
const still = matchMedia('(prefers-reduced-motion: reduce)');

const SOUND_AS = 'first-no-l:sound';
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
    // Storage is off or full. The book still works, it just forgets.
  }
};

let book: Book = readBook(read(SAVED_AS));
const sound = new Sound(read(SOUND_AS) !== 'off');
let index = 0;
let state: State = begin(PAGES[0]!);
let past: State[] = [];
let held: string | null = null;
/** How often Poor has been asked since anything last changed. */
let asked = 0;
let slips = 0;
let ended = false;
/** When this page was opened. */
let opened = 0;
let scale = 1;

const svg = (what: string, view: string, name = ''): string => `<svg class="${name}" viewBox="${view}" aria-hidden="true">${what}</svg>`;
const picture = (word: string): string => svg(ART[word]!, '-100 -200 200 200');
const page = () => PAGES[index]!;
/** How big a page of this shape could be drawn. The tags hang a little below it. */
const roomFor = ([w, h]: readonly [number, number]): number => Math.min(stage.clientWidth / w, (stage.clientHeight - title.offsetHeight) / (h + 34));
const isTall = (): boolean => roomFor(TALL) > roomFor(WIDE);

function save(more: Partial<Book>): void {
  book = join(join(readBook(read(SAVED_AS)), book), { words: more.words ?? [], pages: more.pages ?? [] });
  write(SAVED_AS, JSON.stringify(book));
  tally();
}
function tally(): void {
  find('#tally').textContent = String(book.words.length);
  find('#book').setAttribute('aria-label', `Words: ${book.words.length} of ${ALL_WORDS.length} found`);
}

function announce(text: string): void {
  const said = find('#said');
  // The same words twice in a row are only read out again if they change.
  said.textContent = said.textContent === text ? `${text}\u00a0` : text;
}

function say(...lines: readonly (Line | string)[]): void {
  speech.classList.remove('intro');
  speech.replaceChildren(...lines.map((line) => {
    const one = document.createElement('span');
    if (typeof line === 'string') {
      one.className = 'aside';
      one.textContent = line;
    } else {
      const who = document.createElement('b');
      who.textContent = line[0];
      who.className = line[0].toLowerCase();
      one.append(who, ` ${line[1]}`);
    }
    return one;
  }));
}
const spoken = (line: Line | string): string => (typeof line === 'string' ? line : `${line[0]}: ${line[1]}`);

// ---- The picture ----

let drawnTall = false;
function drawSheet(): void {
  const tall = isTall();
  drawnTall = tall;
  sheet.classList.toggle('tall', tall);
  const [w, h] = tall ? TALL : WIDE;
  sheet.style.width = `${w}px`;
  sheet.style.height = `${h}px`;
  const focused = document.activeElement?.closest<HTMLElement>('.thing')?.dataset.thing;
  const cast = page().cast[tall ? 'tall' : 'wide'];
  const people = [certain(), poor(), sheep()].map((what, i) => {
    const spot = cast[i];
    return spot ? at(spot[0], spot[1], what, spot[2]) : '';
  }).join('');
  sheet.innerHTML = svg(place(page().id, tall) + people, `0 0 ${w} ${h}`, 'place');
  for (const thing of page().things) {
    const button = document.createElement('button');
    const [x, y, size]: Spot = thing[tall ? 'tall' : 'wide'];
    button.type = 'button';
    button.className = 'thing';
    button.dataset.thing = thing.id;
    button.style.cssText = `left:${x - 100 * size}px;top:${y - 200 * size}px;width:${200 * size}px;height:${200 * size}px`;
    button.append(document.createElement('span'), document.createElement('span'));
    button.children[0]!.className = 'art';
    button.children[1]!.className = 'tag';
    button.addEventListener('click', () => pick(thing.id));
    sheet.append(button);
  }
  const [sky, soil] = GROUNDS[page().id]!;
  stage.style.background = `linear-gradient(${sky} 60%, ${soil} 60%)`;
  drawThings();
  if (ended) parade();
  fit();
  if (focused) buttonOf(focused)?.focus({ preventScroll: true });
}

const buttonOf = (id: string): HTMLButtonElement | null => sheet.querySelector(`[data-thing="${id}"]`);

function drawThings(changed?: string): void {
  for (const thing of page().things) {
    const button = buttonOf(thing.id);
    if (!button) continue;
    const word = state.words[thing.id]!;
    const shown = isShown(thing, state.words);
    if (shown && button.hidden && changed) button.classList.add('arriving');
    button.hidden = !shown;
    button.setAttribute('aria-pressed', String(held === thing.id));
    if (button.dataset.word === word) continue;
    button.dataset.word = word;
    button.setAttribute('aria-label', word);
    button.children[0]!.innerHTML = picture(word);
    button.children[1]!.innerHTML = word.replace('L', '<i>L</i>');
    if (thing.id === changed) {
      button.classList.remove('changing', 'arriving');
      void button.offsetWidth;
      button.classList.add('changing');
    }
  }
}

function fit(): void {
  if (pageView.hidden) return;
  if (isTall() !== drawnTall) return drawSheet();
  const [w, h] = drawnTall ? TALL : WIDE;
  const top = title.offsetHeight;
  const room = stage.clientHeight - top;
  scale = roomFor([w, h]);
  sheet.style.transform = `translate(${(stage.clientWidth - w * scale) / 2}px, ${top + Math.max(0, room - (h + 34) * scale) * 0.6}px) scale(${scale})`;
  stage.style.setProperty('--edge', `${stage.clientWidth / 2 / scale + 160}px`);
  stage.style.setProperty('--tag', `${Math.max(27, 12 / scale)}px`);
}

// ---- The word in hand ----

function pick(id: string): void {
  if (ended) return;
  sound.wake();
  sound.tap();
  held = id;
  drawThings();
  drawWord();
  const word = state.words[id]!;
  announce(`${word}. ${WORDS[word]!.means}`);
}

function drawWord(): void {
  const word = held ? state.words[held]! : '';
  wordBox.replaceChildren();
  wordBox.hidden = !word;
  wordBox.style.setProperty('--n', String(Math.max(4, word.length)));
  means.textContent = word ? WORDS[word]!.means : '';
  pageView.classList.toggle('holding', !!word);
  const canPut = !word.includes('L') && state.pocket > 0;
  const gap = (where: number): void => {
    if (!canPut || !word) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'gap';
    button.dataset.gap = String(where);
    button.setAttribute('aria-label', where === word.length ? 'Put an L at the end' : where === 0 ? 'Put an L at the front' : `Put an L between the ${word[where - 1]} and the ${word[where]}`);
    button.addEventListener('click', (event) => event.detail < 2 && change(where));
    wordBox.append(button);
  };
  [...word].forEach((letter, where) => {
    gap(where);
    const tile = document.createElement(letter === 'L' ? 'button' : 'span');
    tile.className = 'tile';
    tile.textContent = letter;
    if (tile instanceof HTMLButtonElement) {
      tile.type = 'button';
      tile.classList.add('ell');
      tile.setAttribute('aria-label', 'Take the L out');
      tile.addEventListener('click', (event) => event.detail < 2 && change('take'));
    }
    wordBox.append(tile);
  });
  gap(word.length);
  drawPocket();
}

function drawPocket(): void {
  const count = state.pocket;
  pocket.innerHTML = `<span>Pocket</span>${'<i class="tile">L</i>'.repeat(count)}${count ? '' : '<em>empty</em>'}`;
  pocket.setAttribute('aria-label', count === 1 ? 'One L in the pocket' : `${count || 'No'} Ls in the pocket`);
  undo.disabled = past.length === 0;
  again.disabled = past.length === 0;
}

const NEVER = [
  (word: string) => `${word}? There’s no such thing.`,
  (word: string) => `Certain has never heard of ${/^[AEIOU]/.test(word) ? 'an' : 'a'} ${word}, and Certain has heard of everything.`,
  (word: string) => `${word}. Poor says it aloud a few times. It doesn’t help.`,
  (word: string) => `Nothing in the world is called ${/^[AEIOU]/.test(word) ? 'an' : 'a'} ${word}.`,
];

function change(gap: Move['gap']): void {
  if (!held || ended) return;
  sound.wake();
  const id = held;
  const outcome = play(page(), state, { thing: id, gap });
  if (!outcome.ok) {
    const why = outcome.say ?? NEVER[slips++ % NEVER.length]!(outcome.word);
    say(why);
    announce(why);
    sound.nope();
    if (!still.matches) wordBox.animate([0, -9, 8, -5, 3, 0].map((x) => ({ transform: `translateX(${x}px)` })), 320);
    return;
  }
  const taking = gap === 'take';
  const from = taking ? wordBox.querySelector('.ell') : pocket.querySelector('.tile:last-child');
  const start = from?.getBoundingClientRect();
  past.push(state);
  arrive(outcome.state, id);
  const to = taking ? pocket.querySelector<HTMLElement>('.tile:last-child') : wordBox.querySelector<HTMLElement>('.ell');
  if (start && to) fly(start, to);
  sound[taking ? 'take' : 'put']();
}

function fly(from: DOMRect, to: HTMLElement): void {
  if (still.matches) return;
  const end = to.getBoundingClientRect();
  const letter = document.createElement('i');
  letter.className = 'tile flying';
  letter.textContent = 'L';
  letter.style.cssText = `left:${end.left}px;top:${end.top}px;width:${end.width}px;height:${end.height}px;font-size:${getComputedStyle(to).fontSize}`;
  document.body.append(letter);
  const [x, y] = [from.left - end.left, from.top - end.top];
  const flight = letter.animate(
    [
      { transform: `translate(${x}px, ${y}px) scale(${from.width / end.width})` },
      { transform: `translate(${x / 2}px, ${y / 2 - 60}px) rotate(-24deg) scale(1.3)` },
      { transform: 'none' },
    ],
    { duration: 380, easing: 'ease-in-out' },
  );
  to.style.visibility = 'hidden';
  flight.onfinish = flight.oncancel = () => {
    letter.remove();
    to.style.visibility = '';
  };
}

/** Everything that follows from the page being different from how it was. */
function arrive(next: State, changed?: string): void {
  const wasDone = isDone(page(), state);
  state = next;
  asked = 0;
  const here = page().things.filter((thing) => isShown(thing, state.words));
  if (held && !here.some((thing) => thing.id === held)) held = null;
  drawThings(changed ?? '');
  // The button that was pressed is about to go, and the focus should not go with it.
  const hadFocus = wordBox.contains(document.activeElement);
  drawWord();
  if (hadFocus) (wordBox.querySelector('button') ?? (held ? buttonOf(held) : null))?.focus({ preventScroll: true });
  save({ words: here.map((thing) => state.words[thing.id]!) });

  const done = isDone(page(), state);
  const word = changed ? state.words[changed]! : '';
  const line = word ? WORDS[word]!.says : undefined;
  const lines: (Line | string)[] = line ? [line] : [];
  if (done && !wasDone) {
    save({ pages: [page().id] });
    lines.push(page().outro);
    if (index < PAGES.length - 1) sound.phrase(index);
  } else if (!done && isReady(page(), state)) {
    lines.push(['Certain', 'That’s everything. But we need an L to take with us, or what are we here for?']);
  }
  pageView.classList.toggle('done', done);
  goOn.hidden = !done || index === PAGES.length - 1;
  ask.hidden = done;
  say(...lines);
  announce([word && `${word}. ${WORDS[word]!.means}`, ...lines.map(spoken), pocket.getAttribute('aria-label')].filter(Boolean).join(' '));
  if (done && index === PAGES.length - 1) finish();
}

// ---- Pages ----

function open(at: number): void {
  index = at;
  state = begin(page());
  past = [];
  held = null;
  asked = 0;
  ended = false;
  opened = performance.now();
  sound.hush();
  cover.hidden = true;
  pageView.hidden = false;
  pageView.dataset.page = page().id;
  pageView.classList.remove('ended', 'done');
  undo.hidden = again.hidden = false;
  document.body.classList.add('reading');
  find('#name').textContent = `${index + 1}. ${page().name}`;
  find('#task').textContent = page().task;
  goOn.hidden = true;
  goOn.textContent = 'Go on';
  ask.hidden = false;
  drawWord();
  say(...page().intro);
  speech.classList.add('intro');
  drawSheet();
  save({ words: page().things.filter((thing) => isShown(thing, state.words)).map((thing) => state.words[thing.id]!) });
  announce([page().task, ...page().intro.map(spoken)].join(' '));
  find('#name').focus({ preventScroll: true });
  if (!still.matches) sheet.animate([{ opacity: 0 }, { opacity: 1 }], 450);
}

function finish(): void {
  ended = true;
  held = null;
  drawThings();
  drawWord();
  sound.nowell();
  pageView.classList.add('ended');
  find('#task').textContent = 'Good news, with every letter in it.';
  const found = book.words.length;
  means.textContent = found === ALL_WORDS.length
    ? `You found all ${ALL_WORDS.length} words. There’s nothing left that an L could do for you.`
    : `You found ${found} of the ${ALL_WORDS.length} words. The rest are in there somewhere, one L away.`;
  announce(`${WORDS.NOEL!.means} ${spoken(page().outro)} ${means.textContent}`);
  undo.hidden = again.hidden = true;
  goOn.hidden = false;
  goOn.textContent = 'Close the book';
  goOn.focus({ preventScroll: true });
  parade();
}

/** Everything that has been found, walking past under the sign. */
function parade(): void {
  const row = document.createElement('div');
  row.id = 'parade';
  row.setAttribute('aria-hidden', 'true');
  const marchers = book.words.filter((word) => !['NOE', 'NOEL', 'LEND', 'END', 'WORD', 'FLAKE'].includes(word));
  row.style.setProperty('--long', `${marchers.length * 1.5 + 12}s`);
  row.style.setProperty('--wide', `${marchers.length * 150}px`);
  row.innerHTML = marchers.map((word) => `<span>${picture(word)}</span>`).join('');
  sheet.append(row);
}

function showCover(): void {
  sound.hush();
  pageView.hidden = true;
  cover.hidden = false;
  document.body.classList.remove('reading');
  const begun = book.pages.length > 0;
  const all = book.pages.length === PAGES.length;
  find('#start').textContent = all ? 'Read it again' : begun ? 'Carry on' : 'Begin';
  find('#chapters').hidden = !begun;
}

// ---- The words found so far ----

function showBook(): void {
  const parts = PAGES.map((one, i) => {
    const known = isOpen(book, i);
    const words = one.things.flatMap((thing) => thing.forms).map((word) =>
      book.words.includes(word)
        ? `<li><span class="little">${picture(word)}</span><b>${word.replace('L', '<i>L</i>')}</b><span>${WORDS[word]!.means}</span></li>`
        : `<li class="blank"><b aria-label="A word not found yet, ${word.length} letters">${'_ '.repeat(word.length).trim()}</b></li>`).join('');
    return `<section><h3>${known ? `${i + 1}. ${one.name}` : `${i + 1}. A page further on`}</h3>${known ? `<button class="soft" type="button" data-open="${i}" aria-label="Open page ${i + 1}, ${one.name}">Open this page</button><ul>${words}</ul>` : ''}</section>`;
  }).join('');
  paper.innerHTML = `<form method="dialog"><h2 id="paper-name">${book.words.length} of ${ALL_WORDS.length} words</h2><button class="soft">Close</button></form><div class="scroll" tabindex="0" role="region" aria-label="Words found">${parts}</div>`;
  for (const button of paper.querySelectorAll<HTMLButtonElement>('[data-open]')) {
    button.addEventListener('click', () => {
      paper.close();
      sound.wake();
      open(Number(button.dataset.open));
    });
  }
  paper.showModal();
}

function askPoor(): void {
  sound.wake();
  const move = solve(page(), state)?.[0];
  if (!move) return;
  const word = state.words[move.thing]!;
  const thing: Thing = page().things.find((one) => one.id === move.thing)!;
  let line: Line;
  if (asked === 0) {
    line = ['Poor', thing.id === 'lend' ? 'I’ve looked at everything on the page. I haven’t looked at the name of it.' : `I keep looking at ${word === 'OW' ? 'whoever said OW' : `the ${word}`}.`];
  } else {
    const where = move.gap === 'take' ? 'There’s an L in it. I’d have that out.'
      : move.gap === 0 ? 'I’d put an L on the front of it.'
      : move.gap === word.length ? 'I’d put an L on the end of it.'
      : `I’d put an L in it, between the ${word[move.gap - 1]} and the ${word[move.gap]}.`;
    line = ['Poor', `The ${word}? ${where}`];
    if (held !== move.thing) {
      held = move.thing;
      drawThings();
      drawWord();
    }
  }
  asked++;
  say(line);
  announce(spoken(line));
}

// ---- Everything that can be pressed ----

find('#start').addEventListener('click', () => {
  sound.wake();
  open(nextPage(book));
});
find('#chapters').addEventListener('click', showBook);
find('#book').addEventListener('click', showBook);
paper.addEventListener('click', (event) => {
  if (event.target === paper) paper.close();
});
undo.addEventListener('click', () => {
  const before = past.pop();
  if (!before || ended) return;
  const changed = page().things.find((thing) => before.words[thing.id] !== state.words[thing.id])!.id;
  arrive(before, changed);
  if (undo.disabled) find('#name').focus({ preventScroll: true });
});
again.addEventListener('click', () => {
  if (ended) return;
  past = [];
  held = null;
  arrive(begin(page()));
  say(...page().intro);
  speech.classList.add('intro');
  find('#name').focus({ preventScroll: true });
});
// The second half of a double click on Go on should not count as a question.
ask.addEventListener('click', () => performance.now() - opened > 400 && askPoor());
goOn.addEventListener('click', () => {
  sound.wake();
  if (!ended) return open(index + 1);
  showCover();
  find('#start').focus();
});
const showSound = (): void => {
  soundKey.setAttribute('aria-pressed', String(sound.on));
};
soundKey.addEventListener('click', () => {
  sound.set(!sound.on);
  write(SOUND_AS, sound.on ? 'on' : 'off');
  showSound();
  sound.tap();
});
// A key held down should not press whatever takes the place of the button it pressed.
addEventListener('keydown', (event) => {
  if (event.repeat && (event.key === 'Enter' || event.key === ' ') && event.target instanceof HTMLButtonElement) event.preventDefault();
}, { capture: true });
document.addEventListener('visibilitychange', () => {
  document.body.classList.toggle('resting', document.hidden);
  if (document.hidden) sound.rest();
  else sound.again();
});
addEventListener('storage', (event) => {
  if (event.key !== SAVED_AS) return;
  book = join(book, readBook(event.newValue));
  tally();
  if (pageView.hidden) showCover();
});
const resized = new ResizeObserver(fit);
resized.observe(stage);
resized.observe(title);

cover.insertAdjacentHTML('afterbegin', svg(
  at(300, 330, angel(), 1.2) + at(120, 640, certain(), 1.15) + at(250, 655, poor(), 1.1) + at(400, 660, sheep(), 0.8), '0 0 520 680', 'crowd') + svg(
  `<path d="M-900 40Q0 -30 700 34T3000 10V400H-900z" fill="${W}"/>`, '0 0 1200 200', 'snow'));
showSound();
tally();
showCover();
