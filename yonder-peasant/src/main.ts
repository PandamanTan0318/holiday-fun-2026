import { Sound } from './audio';
import { HIGH, WIDE, paint, type Easel } from './easel';
import { drawMap } from './map';
import { cover, looks, picture, snowing } from './pictures';
import { offers, opening, play, ways, type Line, type Turn } from './play';
import { SAVED_AS, SOUND_AS, readTape, type Tape } from './store';
import { MOST, ROOMS, START, has, isOut, score, type State, type Way } from './world';

function find<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Missing ${selector}`);
  return element;
}
const recall = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const keep = (key: string, value: string): void => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Private windows can refuse. The game still plays.
  }
};

const calm = matchMedia('(prefers-reduced-motion: reduce)');
/** Something with a keyboard, where the typing line can have the focus without anything popping up. */
const typist = matchMedia('(hover: hover) and (pointer: fine)');
const small = matchMedia('(max-width: 899px), (max-height: 639px)');

const log = find<HTMLElement>('#log');
const line = find<HTMLInputElement>('#line');
const menu = find<HTMLElement>('#menu');
const paper = find<HTMLElement>('#paper');
const unfold = find<HTMLButtonElement>('#unfold');
const sound = new Sound(recall(SOUND_AS) !== 'off');

let tape: Tape = readTape(recall(SAVED_AS));
let state: State = tape.state ?? START;
let before: State[] = [];
let typed: string[] = [];
let back = 0;
let draft = '';

// ---------------------------------------------------------------- The picture

const canvas = find<HTMLCanvasElement>('#picture');
const pen = canvas.getContext('2d')!;
const image = pen.createImageData(WIDE, HIGH);
const flakes = Array.from({ length: 70 }, (_, i) => ({ x: (i * 97) % WIDE, y: (i * 53) % HIGH, fast: 3 + (i % 4) * 1.5 }));
let easel: Easel = cover();
let shown = '';
let beat = 0;
let snow = 30;

function draw(): void {
  paint(easel, image, calm.matches ? 0 : beat);
  if (!calm.matches && easel.finished)
    for (const flake of flakes.slice(0, snow)) {
      flake.y += flake.fast * 0.5;
      flake.x += Math.sin(flake.y / 14 + flake.fast) * 0.7 - 0.4;
      if (flake.y >= HIGH) flake.y = 0;
      flake.x = (flake.x + WIDE) % WIDE;
      const at = (Math.floor(flake.y) * WIDE + Math.floor(flake.x)) * 4;
      image.data.set([248, 246, 255], at);
    }
  pen.putImageData(image, 0, 0);
}
/** A new room is drawn a shape at a time. A change in the same one just happens. */
function show(): void {
  const now = looks(state);
  if (now === shown) return;
  const same = shown.split(' ')[0] === state.at;
  shown = now;
  easel = picture(state);
  snow = snowing(state);
  if (same || calm.matches) easel.work(Infinity);
  draw();
}
setInterval(() => {
  if (document.hidden || calm.matches) return;
  beat++;
  easel.work(9);
  draw();
}, 90);
calm.addEventListener('change', () => {
  easel.work(Infinity);
  draw();
});

// ---------------------------------------------------------------- The words

/** Text with its {pressable} words made into buttons. */
function write({ kind, text }: Line): HTMLElement {
  const row = document.createElement(kind === 'place' ? 'h2' : 'p');
  row.className = kind;
  text.split('\n').forEach((part, i) => {
    if (i) row.append(document.createElement('br'));
    let at = 0;
    for (const found of part.matchAll(/\{([^}|]+)(?:\|([^}]+))?\}/g)) {
      row.append(part.slice(at, found.index));
      const word = document.createElement('button');
      word.type = 'button';
      word.className = 'word';
      word.textContent = found[1]!;
      word.dataset.word = found[2] ?? found[1]!;
      row.append(word);
      at = found.index + found[0].length;
    }
    row.append(part.slice(at));
  });
  return row;
}
function print(lines: readonly Line[], from?: HTMLElement): void {
  const rows = lines.map(write);
  rows.forEach((row, i) => row.style.setProperty('--i', String(Math.min(i, 8))));
  log.append(...rows);
  while (log.children.length > 160) log.firstElementChild!.remove();
  // Start reading at the start, if it is too long to see at once.
  const top = from ?? rows[0];
  if (!top) return;
  const start = top.offsetTop - 6;
  log.scrollTop = start;
}

function refresh(): void {
  const open = ways(state);
  for (const button of document.querySelectorAll<HTMLButtonElement>('#ways button')) button.classList.toggle('no', !open[button.dataset.way as Way]);
  drawMap(state, find('#lines'), find('#dashes'), find('#rooms'), (to) => {
    fold();
    submit(to === state.at ? 'look' : `go to ${ROOMS[to].names[0]}`);
  });
  find('#tally').textContent = `${score(state)} out of ${MOST}. ${state.turns} ${state.turns === 1 ? 'turn' : 'turns'}.`;
  sound.weather(isOut(state.at));
  show();
}
function save(): void {
  // Another tab may have done better.
  const other = readTape(recall(SAVED_AS));
  const mine = state.end === 'dine' ? score(state) : 0;
  tape = { state, best: Math.max(tape.best, other.best, mine), ends: [...new Set([...other.ends, ...tape.ends, ...(state.end ? [state.end] : [])])] };
  keep(SAVED_AS, JSON.stringify(tape));
}

const HELP: readonly Line[] = [
  { kind: 'meta', text: 'Type what you want to do. LOOK, LOOK AT, TAKE, GIVE, SHOW, PUT, READ, TALK TO and ASK will get you a long way, and so will being nice. To get about, use NORTH, SOUTH, EAST, WEST, UP and DOWN, or just N, S, E, W, U and D. GO TO KITCHEN works once you’ve been there.' },
  { kind: 'meta', text: 'INVENTORY says what you’re carrying, SCORE says how you’re doing, HINT asks the minstrel, UNDO takes it back and RESTART starts again. Or press any word that’s lit up.' },
];

function submit(text: string): void {
  const said = text.trim();
  if (!said || document.body.dataset.stage !== 'play') return;
  shut();
  void sound.wake();
  const echo = write({ kind: 'typed', text: '' });
  echo.textContent = `> ${said}`;
  log.append(echo);
  if (typed.at(-1) !== said) typed = [...typed.slice(-49), said];
  back = 0;
  const was = state;
  const turn: Turn = play(state, said);
  state = turn.state;
  // Asking for a hint or a look is not something to take back.
  if (state.turns !== was.turns || state.at !== was.at) before = [...before.slice(-99), was];
  let lines = turn.lines;
  if (turn.aside === 'undo') {
    const last = before.at(-1);
    if (last && state !== was) lines = [...lines, { kind: 'meta', text: 'One thing at a time. UNDO by itself takes back the last lot.' }];
    else if (last) {
      before = before.slice(0, -1);
      state = last;
      lines = [{ kind: 'meta', text: 'You go back a bit, and nobody notices.' }, { kind: 'place', text: ROOMS[state.at].name }, { kind: 'text', text: ROOMS[state.at].look(state) }];
    } else lines = [{ kind: 'meta', text: 'There’s nothing to take back.' }];
  } else if (turn.aside === 'restart') {
    before = [...before, state];
    state = START;
    lines = [{ kind: 'meta', text: 'You rewind the tape. (UNDO, if you didn’t mean to.)' }, ...opening()];
  } else if (turn.aside === 'help') lines = [...lines, ...HELP];
  else if (turn.aside === 'map') {
    if (small.matches) open();
    lines = [...lines, { kind: 'meta', text: 'It’s on the squared paper.' }];
  }
  print(lines, echo);
  save();
  refresh();
  if (state.end && !was.end) {
    if (state.end === 'dine') sound.carol();
    else sound.title();
  } else if (!turn.aside) {
    sound.enter();
    if (state.at !== was.at) sound.step(isOut(state.at));
    if (score(state) > score(was)) sound.score();
  }
  rest();
}
/** Somewhere for the focus to be, without a keyboard popping up. */
function rest(): void {
  if (small.matches && !paper.hidden) return;
  if (typist.matches) line.focus({ preventScroll: true });
  else if (!document.activeElement || document.activeElement === document.body || !document.activeElement.checkVisibility()) log.focus({ preventScroll: true });
}
/** A held Enter would press whatever comes next, and a double press on Play would press a word. */
let opened = -Infinity;
addEventListener('keydown', (event) => event.repeat && event.key === 'Enter' && event.preventDefault(), true);
addEventListener('click', (event) => {
  if (event.detail > 0 && performance.now() - opened < 400) {
    event.preventDefault();
    event.stopPropagation();
  }
}, true);

find<HTMLFormElement>('#ask').addEventListener('submit', (event) => {
  event.preventDefault();
  const text = line.value;
  line.value = '';
  submit(text);
});
line.addEventListener('keydown', (event) => {
  if (event.isComposing) return;
  if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
    event.preventDefault();
    if (!back) draft = line.value;
    back = Math.max(0, Math.min(typed.length, back + (event.key === 'ArrowUp' ? 1 : -1)));
    line.value = back ? typed.at(-back)! : draft;
    line.setSelectionRange(line.value.length, line.value.length);
  }
});
line.addEventListener('input', () => sound.key());
/** Start typing anywhere and it goes on the line. */
document.addEventListener('keydown', (event) => {
  if (document.body.dataset.stage !== 'play' || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
  if (event.key.length !== 1 || event.key === ' ' || document.activeElement === line || !menu.hidden || !paper.hidden && small.matches) return;
  line.focus({ preventScroll: true });
});

// ---------------------------------------------------------------- Pressing words

let from: HTMLElement | null = null;
let scrolled = 0;
function shut(): void {
  if (menu.contains(document.activeElement)) from?.focus({ preventScroll: true });
  menu.hidden = true;
  from?.setAttribute('aria-expanded', 'false');
  from = null;
}
function offer(word: HTMLElement): void {
  const again = from === word && !menu.hidden;
  shut();
  if (again) return;
  const what = word.dataset.word!;
  const list = offers(state, what);
  if (list.length < 2) {
    submit(list[0] ?? `look at ${what}`);
    return;
  }
  from = word;
  word.setAttribute('aria-expanded', 'true');
  menu.replaceChildren(
    ...list.map((text) => {
      const item = document.createElement('button');
      item.type = 'button';
      item.setAttribute('role', 'menuitem');
      item.textContent = text;
      item.addEventListener('click', () => submit(text));
      return item;
    }),
  );
  menu.hidden = false;
  scrolled = log.scrollTop;
  const box = word.getBoundingClientRect();
  const { offsetWidth: wide, offsetHeight: high } = menu;
  const below = box.bottom + 6 + high <= innerHeight;
  menu.style.left = `${Math.max(8, Math.min(innerWidth - wide - 8, box.left - 8))}px`;
  menu.style.top = `${below ? box.bottom + 6 : Math.max(8, box.top - high - 6)}px`;
  menu.querySelector('button')!.focus({ preventScroll: true });
}
log.addEventListener('click', (event) => {
  const word = (event.target as Element).closest<HTMLElement>('.word');
  if (word) offer(word);
  // A press on the story means "let me type", unless something is being selected or scrolled.
  else if (typist.matches && getSelection()?.isCollapsed !== false) line.focus({ preventScroll: true });
});
log.addEventListener('scroll', () => {
  if (!menu.hidden && Math.abs(log.scrollTop - scrolled) > 4) shut();
});
menu.addEventListener('keydown', (event) => {
  const items = [...menu.querySelectorAll('button')];
  const at = items.indexOf(document.activeElement as HTMLButtonElement);
  const to = { ArrowDown: at + 1, ArrowUp: at - 1 + items.length, Home: 0, End: items.length - 1 }[event.key];
  if (to !== undefined) {
    event.preventDefault();
    items[to % items.length]!.focus();
  } else if (event.key === 'Tab') {
    event.preventDefault();
    const word = from;
    shut();
    word?.focus();
  }
});
document.addEventListener('pointerdown', (event) => {
  const on = event.target as Element;
  if (!menu.hidden && !menu.contains(on) && !(from && from.contains(on))) shut();
});
let wide = innerWidth;
addEventListener('resize', () => {
  // A phone's keyboard going away only changes the height.
  if (innerWidth !== wide) shut();
  wide = innerWidth;
});
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  if (!menu.hidden) {
    const word = from;
    shut();
    word?.focus();
  } else if (small.matches && !paper.hidden) {
    fold();
    unfold.focus();
  }
});

for (const [way, label] of [['north', 'N'], ['south', 'S'], ['east', 'E'], ['west', 'W'], ['up', 'Up'], ['down', 'Down']] as const) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.setAttribute('aria-label', `Go ${way}`);
  button.dataset.way = way;
  button.addEventListener('click', () => submit(way));
  find('#ways').append(button);
}
for (const button of document.querySelectorAll<HTMLButtonElement>('#quick button')) button.addEventListener('click', () => submit(button.dataset.type!));

// ---------------------------------------------------------------- The map

function open(): void {
  paper.hidden = false;
  if (small.matches) find<HTMLElement>('#set').inert = true;
  unfold.setAttribute('aria-expanded', 'true');
  if (small.matches) find<HTMLElement>('#fold').focus();
}
/** On a big screen it stays where it is. */
function fold(): void {
  find<HTMLElement>('#set').inert = false;
  if (!small.matches) return;
  paper.hidden = true;
  unfold.setAttribute('aria-expanded', 'false');
}
const arrange = (): void => {
  if (document.body.dataset.stage !== 'play') return;
  paper.hidden = small.matches;
  find<HTMLElement>('#set').inert = false;
  unfold.setAttribute('aria-expanded', 'false');
  rest();
};
small.addEventListener('change', arrange);
unfold.addEventListener('click', () => (paper.hidden ? open() : fold()));
find('#fold').addEventListener('click', () => {
  fold();
  unfold.focus();
});

// ---------------------------------------------------------------- Loading

const begin = find<HTMLButtonElement>('#begin');
const fresh = find<HTMLButtonElement>('#fresh');
function label(): void {
  const going = tape.state && !tape.state.end && tape.state.turns > 0;
  begin.textContent = going ? 'Carry on' : tape.ends.length ? 'Play it again' : 'Press PLAY';
  fresh.hidden = !going;
  if (tape.best) find('#ready').textContent = `Your best so far is ${tape.best} out of ${MOST}.${tape.best < MOST ? ' There are still things that you haven’t tried.' : ' You’re the Best Page in the Book.'}`;
}
function start(on: boolean): void {
  // Another tab may have got further.
  tape = readTape(recall(SAVED_AS));
  const going = tape.state && !tape.state.end ? tape.state : null;
  if (!on && going) before = [going];
  state = on && going ? going : START;
  opened = performance.now();
  document.body.dataset.stage = 'play';
  find<HTMLElement>('#loader').hidden = true;
  find<HTMLElement>('#inlay').hidden = true;
  find<HTMLElement>('#game').hidden = false;
  arrange();
  void sound.wake().then(() => sound.title());
  print(on ? [{ kind: 'meta', text: 'You pick it up where you left it.' }, { kind: 'place', text: ROOMS[state.at].name }, { kind: 'text', text: ROOMS[state.at].look(state) }, ...(has(state, 'told') || state.at !== 'solar' ? [] : [opening().at(-1)!])] : opening());
  save();
  refresh();
  rest();
}
begin.addEventListener('click', () => start(!fresh.hidden));
fresh.addEventListener('click', () => start(false));

const speaker = find<HTMLButtonElement>('#sound');
speaker.setAttribute('aria-pressed', String(sound.on));
speaker.addEventListener('click', () => {
  sound.set(!sound.on);
  speaker.setAttribute('aria-pressed', String(sound.on));
  keep(SOUND_AS, sound.on ? 'on' : 'off');
});
document.addEventListener('visibilitychange', () => (document.hidden ? sound.rest() : sound.again()));
addEventListener('pagehide', () => sound.rest());
addEventListener('pageshow', () => sound.again());

label();
if (calm.matches) easel.work(Infinity);
draw();
