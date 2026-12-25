import { Glove } from './hand';
import { LATE, PARTIES, type Party } from './parties';
import { follow, Run, SECONDS, type Phase, type Setup } from './run';
import { Noises } from './sound';
import { Stage, WORDS, type Scene } from './stage';
import { BLANK, isIn, isOpen, letIn, readBook, SAVED_AS, type Book } from './store';
import { orderFor, type Task } from './task';
import { EVERY, TASKS } from './tasks';

/** The clock's own step. Every run is made of these, however fast the screen is. */
const STEP = 1 / 120;
const MUTED_AS = 'second-hand:muted';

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

const view = find<HTMLCanvasElement>('#view');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const stage = new Stage(view, find('#spot'));
const glove = new Glove();
const noises = new Noises(read(MUTED_AS) !== 'yes');
const [beginButton, nextButton, slow, stopped, drawer] = [find<HTMLButtonElement>('#begin'), find<HTMLButtonElement>('#next'), find<HTMLInputElement>('#slow'), find<HTMLDialogElement>('#stopped'), find<HTMLDialogElement>('#drawer')];

let book: Book = readBook(read(SAVED_AS));
let run: Run | null = null;
let chosen = 0;
let midnight: Scene['midnight'] = null;
let phase: Phase | null = null;
let tocks = 0;
let onNext: () => void = () => undefined;

const keep = (changes: Partial<Book>): void => {
  // Whatever another tab has added is kept.
  const saved = readBook(read(SAVED_AS));
  const now = saved === BLANK ? book : saved;
  book = {
    best: book.best.map((best, i) => Math.max(best, now.best[i] ?? 0, changes.best?.[i] ?? 0)),
    late: Math.max(book.late, now.late, changes.late ?? 0),
    met: [...new Set([...book.met, ...now.met, ...(changes.met ?? [])])],
    slow: changes.slow ?? book.slow,
    held: book.held || now.held || (changes.held ?? false),
  };
  save(SAVED_AS, JSON.stringify(book));
};
const tell = (news: string): void => {
  find('#news').textContent = news;
};

function show(which: 'title' | 'run' | 'result'): void {
  document.body.dataset.stage = which;
  find<HTMLElement>('#title').hidden = which !== 'title';
  find<HTMLElement>('#result').hidden = which !== 'result';
}

function showTitle(): void {
  noises.cutSong();
  run = null;
  midnight = null;
  phase = null;
  show('title');
  const waiting = PARTIES.findIndex((_, i) => !isIn(book, i));
  if (!isOpen(book, chosen)) chosen = 0;
  if (waiting >= 0 && isOpen(book, waiting)) chosen = waiting;
  fillParties();
}

function fillParties(): void {
  beginButton.textContent = `Bring in ${PARTIES[chosen]!.year}`;
  find('#about').textContent = PARTIES[chosen]!.about;
  find('#parties').replaceChildren(...PARTIES.map((party, i) => {
    const item = document.createElement('li');
    const button = document.createElement('button');
    const name = document.createElement('b');
    const score = document.createElement('span');
    button.type = 'button';
    button.disabled = !isOpen(book, i);
    button.classList.toggle('in', isIn(book, i));
    if (i === chosen) button.setAttribute('aria-current', 'true');
    name.textContent = String(party.year);
    score.textContent = button.disabled ? 'Not yet' : book.best[i] ? `${book.best[i]} of ${SECONDS}` : `Needs ${party.need}`;
    button.append(name, score);
    button.addEventListener('click', () => {
      chosen = i;
      start({ mode: 'party', party });
    });
    item.append(button);
    return item;
  }));
  const late = find<HTMLButtonElement>('#late');
  late.hidden = !isIn(book, PARTIES.length - 1);
  late.textContent = book.late ? `After hours (best: ${book.late})` : 'After hours';
  find<HTMLButtonElement>('#open-drawer').hidden = book.met.length === 0;
  slow.checked = book.slow;
}

/** Whether the hand is showing how it's done, by itself. */
let showing = false;
/** The records as they stood when this countdown began. */
let before = { best: 0, late: 0 };

function start(setup: Pick<Setup, 'mode' | 'party' | 'only'>, demo = false): void {
  showing = demo;
  noises.wake();
  noises.cutSong();
  before = { best: book.best[PARTIES.indexOf(setup.party)] ?? 0, late: book.late };
  for (const dialog of [drawer, stopped]) if (dialog.open) dialog.close();
  glove.walkX = glove.walkY = 0;
  keysDown.clear();
  glove.letGo();
  glove.move(0, 0, true);
  glove.forget();
  midnight = null;
  phase = null;
  run = new Run({ ...setup, chance: Math.random, slow: book.slow, unmet: TASKS.map(({ id }) => id).filter((id) => !book.met.includes(id)), leap: setup.party.year === PARTIES.at(-1)!.year }, glove, (cue) => noises.cue(cue));
  show('run');
  // So that Space is the hand's, not the button's that was pressed to get here.
  view.focus({ preventScroll: true });
}

/** Whatever changes when one phase gives way to the next. */
function turn(now: Run): void {
  phase = now.phase;
  tocks = 0;
  const last = now.marks.at(-1);
  switch (now.phase) {
    case 'count':
      noises.bar(now.leaping ? 0 : now.at, last?.done ?? true, now.setup.mode === 'late' ? Math.min(1.8, now.pace) : 1);
      break;
    case 'order':
      tell(`${now.leaping ? 'One more' : now.setup.mode === 'party' ? WORDS[now.at] : now.at + 1}. ${orderFor(now.task, now.party)}`);
      break;
    case 'after':
      if (!now.leaping) noises.ruling(now.verdict ?? false);
      else noises.chorus(true);
      if (!showing) {
        // As it happens, for anybody who leaves before the end.
        const midnightStruck = now.setup.mode === 'party' && now.at === SECONDS;
        keep({
          best: midnightStruck ? PARTIES.map((party) => (party === now.setup.party ? now.done : 0)) : [],
          late: now.setup.mode === 'late' ? now.done : 0,
        });
      }
      if (!showing) keep({ met: [now.task.id].filter((id) => EVERY.some((task) => task.id === id)), held: now.leaping });
      break;
    case 'over':
      finish(now);
  }
}

function finish(now: Run): void {
  const { mode, party, only } = now.setup;
  const well = mode === 'practice' ? now.done > 0 : now.passed;
  const struck = now.marks.at(-1)?.done ?? false;
  midnight = { done: mode === 'party' ? now.done : 0, well, struck: mode === 'party' && struck };
  const i = PARTIES.indexOf(party);
  const last = i === PARTIES.length - 1;
  let head: string;
  let sum: string;
  let next: string;
  const again = find<HTMLElement>('#again');
  again.hidden = false;
  again.textContent = 'Same again';
  if (mode === 'party') {
    const better = now.done > before.best;
    // The hand in the last second has already set the song going.
    if (!now.leaping) noises.chorus(well);
    head = well ? (last ? `Happy ${party.year}!` : `It’s ${party.year}!`) : `It’s still ${party.year - 1}.`;
    const score = `${now.done} of the ${SECONDS} seconds went right`;
    sum = well
      ? now.done === SECONDS ? `Every second went right. The clock’s insufferable about it.` : `${score}.${better && now.done > party.need ? ' That’s your best yet.' : ''}`
      : `${score}, and it takes ${party.need} to get a new year in. The old one’s staying until you do.`;
    if (well && last) sum += book.held ? ' The big hand says thank you. The clock can’t sleep now, so it’s keeping going.' : '';
    if (!well) {
      next = 'Try that midnight again';
      onNext = () => start(now.setup);
      again.hidden = true;
    } else if (last) {
      next = 'Stay for after hours';
      onNext = () => start({ mode: 'late', party: LATE });
    } else {
      const coming = PARTIES[i + 1]!;
      next = `On to ${coming.year}`;
      onNext = () => {
        chosen = i + 1;
        start({ mode: 'party', party: coming });
      };
    }
  } else if (mode === 'late') {
    const best = before.late;
    noises.chorus(false);
    head = `${now.done} ${now.done === 1 ? 'second' : 'seconds'} after hours`;
    sum = now.done > best && best > 0 ? `That’s your longest yet. It was ${best}.` : best > now.done ? `Your longest is ${best}.` : 'Three slips, and the clock’s nodded off at last.';
    next = 'Again';
    onNext = () => start(now.setup);
    again.hidden = true;
  } else {
    head = showing ? 'Like that' : well ? 'That’s the way' : 'Not quite';
    sum = only!.how;
    next = showing ? 'Now you' : 'Once more';
    onNext = () => start(now.setup);
    again.textContent = 'Show me how';
  }
  find('#verdict').textContent = head;
  find('#sum').textContent = sum;
  nextButton.textContent = next;
  const report = mode === 'party' ? now.marks : mode === 'late' ? now.marks.filter(({ done }) => !done) : [];
  find('#report').replaceChildren(...report.map(({ task, done }) => {
    const item = document.createElement('li');
    item.classList.toggle('undone', !done);
    const said = document.createElement('span');
    said.textContent = done ? task.done : task.undone;
    item.append(said);
    return item;
  }));
  show('result');
  // A tap meant for the last second must not press what has just appeared.
  freshUntil = performance.now() + 450;
  find<HTMLElement>('#result').scrollTop = 0;
  find<HTMLElement>('#verdict').focus({ preventScroll: true });
  tell('');
}
let freshUntil = 0;
find('#result').addEventListener('click', (event) => {
  if (performance.now() >= freshUntil) return;
  event.preventDefault();
  event.stopPropagation();
}, true);

beginButton.addEventListener('click', () => start({ mode: 'party', party: PARTIES[chosen]! }));
nextButton.addEventListener('click', () => onNext());
find('#again').addEventListener('click', () => {
  if (run) start(run.setup, run.setup.mode === 'practice');
});
find('#back').addEventListener('click', () => {
  showTitle();
  beginButton.focus({ preventScroll: true });
});
find('#late').addEventListener('click', () => start({ mode: 'late', party: LATE }));
slow.addEventListener('change', () => keep({ slow: slow.checked }));

find('#open-drawer').addEventListener('click', () => {
  const party: Party = PARTIES[chosen]!;
  const known = EVERY.filter(({ id }) => book.met.includes(id));
  find('#drawer-about').textContent = known.length < EVERY.length ? `${known.length} of ${EVERY.length} jobs met so far. The rest turn up at the parties.` : 'All of them. Nothing at a party can surprise you now.';
  find('#jobs').replaceChildren(...known.map((task: Task) => {
    const item = document.createElement('li');
    const button = document.createElement('button');
    const name = document.createElement('b');
    button.type = 'button';
    name.textContent = orderFor(task, party);
    button.append(name, task.how);
    button.addEventListener('click', () => start({ mode: 'practice', party, only: task }));
    item.append(button);
    return item;
  }));
  drawer.showModal();
  find<HTMLElement>('#drawer-name').focus();
  drawer.scrollTop = 0;
});
find('#drawer .shut').addEventListener('click', () => drawer.close());

const soundButton = find<HTMLButtonElement>('#sound');
const showSound = (): void => soundButton.setAttribute('aria-pressed', String(noises.playing));
soundButton.addEventListener('click', () => {
  noises.playing = !noises.playing;
  noises.wake();
  save(MUTED_AS, noises.playing ? 'no' : 'yes');
  showSound();
  // Space goes back to being the hand's.
  if (running()) view.focus({ preventScroll: true });
});
showSound();

// Stopping the clock.
const running = (): boolean => run !== null && run.phase !== 'over' && document.body.dataset.stage === 'run';
function stop(): void {
  if (!running() || stopped.open) return;
  glove.letGo();
  keysDown.clear();
  glove.walkX = glove.walkY = 0;
  noises.rest(true);
  stopped.showModal();
  find<HTMLElement>('#carry-on').focus();
}
stopped.addEventListener('close', () => {
  noises.rest(false);
  if (running()) view.focus({ preventScroll: true });
});
find('#stop').addEventListener('click', stop);
find('#carry-on').addEventListener('click', () => {
  noises.wake();
  stopped.close();
});
find('#give-up').addEventListener('click', () => {
  stopped.close();
  showTitle();
  beginButton.focus({ preventScroll: true });
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stop();
});
for (const dialog of [stopped, drawer]) {
  // Its padding is part of it, and what's outside isn't.
  const outside = (event: MouseEvent): boolean => {
    const box = dialog.getBoundingClientRect();
    return event.target === dialog && (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom);
  };
  let began = false;
  dialog.addEventListener('pointerdown', (event) => {
    began = outside(event);
  });
  // Only once the tap is over, or the end of it would press what's underneath.
  dialog.addEventListener('click', (event) => {
    if (began && outside(event)) dialog.close();
  });
}

// The pointer. Only one finger is the hand.
let finger: number | null = null;
view.addEventListener('pointerdown', (event) => {
  if (!running() || showing || finger !== null || event.button !== 0) return;
  finger = event.pointerId;
  view.setPointerCapture(event.pointerId);
  glove.move(...stage.toDial(event.clientX, event.clientY), event.pointerType !== 'mouse');
  glove.press();
});
addEventListener('pointermove', (event) => {
  if (!running() || showing || stopped.open || (finger !== null && finger !== event.pointerId) || (finger === null && event.pointerType === 'touch')) return;
  glove.move(...stage.toDial(event.clientX, event.clientY));
});
const lift = (event: PointerEvent): void => {
  if (event.pointerId !== finger) return;
  finger = null;
  glove.letGo();
};
for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) view.addEventListener(name, lift);
view.addEventListener('contextmenu', (event) => {
  if (running()) event.preventDefault();
});

// The keys.
const keysDown = new Set<string>();
const LEANS: Readonly<Record<string, readonly [number, number]>> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] };
function lean(): void {
  const leans = [...keysDown].map((code) => LEANS[code] ?? [0, 0]);
  glove.walkX = Math.sign(leans.reduce((sum, [x]) => sum + x, 0));
  glove.walkY = Math.sign(leans.reduce((sum, [, y]) => sum + y, 0));
}
addEventListener('keydown', (event) => {
  // Held down from the last button, it must not press the next one.
  if (event.repeat && event.target instanceof HTMLButtonElement && (event.code === 'Enter' || event.code === 'Space')) event.preventDefault();
  if (event.code === 'Escape' && document.body.dataset.stage === 'result' && !event.repeat) {
    showTitle();
    beginButton.focus({ preventScroll: true });
    return;
  }
  if (event.ctrlKey || event.metaKey || event.altKey || !running() || stopped.open) return;
  if (event.code === 'Escape' || event.code === 'KeyP') {
    event.preventDefault();
    if (!event.repeat) stop();
    return;
  }
  if (showing) return;
  if (LEANS[event.code]) {
    event.preventDefault();
    keysDown.add(event.code);
    lean();
  } else if ((event.code === 'Space' || event.code === 'Enter') && !(event.target instanceof HTMLButtonElement || event.target instanceof HTMLAnchorElement)) {
    event.preventDefault();
    if (!event.repeat) glove.press();
  }
});
addEventListener('keyup', (event) => {
  if (keysDown.delete(event.code)) lean();
  if ((event.code === 'Space' || event.code === 'Enter') && finger === null) glove.letGo();
});
addEventListener('blur', () => {
  keysDown.clear();
  lean();
  if (finger === null) glove.letGo();
});

let previous = performance.now();
let owed = 0;
function frame(now: number): void {
  const seconds = Math.max(0, Math.min(0.05, (now - previous) / 1000));
  previous = now;
  if (run && running() && !stopped.open) {
    for (owed += seconds; owed >= STEP; owed -= STEP) {
      if (showing) follow(run, glove, STEP);
      run.step(STEP);
      if (run.phase !== phase) turn(run);
      if (run.phase === 'over') break;
    }
    if (run.phase === 'play' && run.limit !== Infinity) {
      // Eight to a task at first, and twice as many when it's nearly gone.
      const beat = Math.floor((1 - run.left) * 8 + Math.max(0, 0.375 - run.left) * 8);
      if (beat !== tocks) noises.tock((tocks = beat) % 2 === 0, run.left < 0.3);
    }
  } else owed = 0;
  stage.draw(now / 1000, seconds, { run, party: run?.party ?? PARTIES[chosen]!, midnight, calm: calm.matches });
  requestAnimationFrame(frame);
}

if (letIn(book) > 0) chosen = Math.min(letIn(book), PARTIES.length - 1);
showTitle();
requestAnimationFrame(frame);
void document.fonts.load('20px "Rammetto One"');
void document.fonts.load('600 16px Mitr');
