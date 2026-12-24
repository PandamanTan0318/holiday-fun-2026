import { Sound } from './audio';
import { SOCKS } from './beasts';
import { roman, yan } from './count';
import { Field } from './field';
import { angel, initial, rabbit, shepherds, snail } from './figures';
import { dice, Flock, STEP, type News, type Wish } from './flock';
import { blank, PAGES, type Line, type Page, type Speaker } from './pages';
import { folded, next, pegged, readBook, SAVED_AS, socks, SOUND_AS, wrote, type Book } from './store';
import { LONG } from './tune';
import { paintVines } from './vines';

const find = <T extends Element>(selector: string): T => {
  const found = document.querySelector<T>(selector);
  if (!found) throw new Error(`No ${selector}`);
  return found;
};
const load = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const save = (key: string, value: string): void => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // It'll have to be remembered by the dog.
  }
};

const { body } = document;
const canvas = find<HTMLCanvasElement>('#snow');
const frame = find<HTMLElement>('#frame');
const story = find<HTMLElement>('#story');
const speech = find<HTMLElement>('#speech');
const tally = find<HTMLElement>('#tally');
const done = find<HTMLDialogElement>('#done');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const NAMES: Record<Speaker, string> = { angel: 'The angel', coll: 'Coll', gib: 'Gib', daw: 'Daw', mak: 'Mak' };

const sound = new Sound(load(SOUND_AS) !== 'off');
const field = new Field(canvas);
let book: Book = readBook(load(SAVED_AS));

/** What is open: a page by its number, or a blank one by its. */
type Place = { readonly page: number } | { readonly blank: number };
let place: Place | null = null;
let page: Page = PAGES[0]!;
let flock: Flock | null = null;
/** The end of the page, which takes its time. Counts down to the card. */
let ending: number | null = null;
let singing = false;

const keep = (changed: Book): void => {
  book = changed;
  save(SAVED_AS, JSON.stringify(book));
};
const clock = (seconds: number): string => {
  const whole = Math.max(1, Math.round(seconds));
  return whole === 1 ? '1 second' : whole < 60 ? `${whole} seconds` : `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
};

// ---- What is said by the tub ----

let lines: Line[] = [];
let quiet = 0;
let tipped = false;
function utter([who, words]: Line): void {
  speech.textContent = words;
  speech.className = who === 'angel' ? 'from-angel' : '';
  story.dataset.says = who === 'angel' ? 'heaven' : 'folk';
  const name = document.createElement('span');
  name.className = 'spoken';
  name.textContent = `${NAMES[who]}: `;
  speech.prepend(name);
  for (const one of story.querySelectorAll<SVGElement>('.who')) one.classList.toggle('speaking', one.dataset.who === who);
  sound.mutter(who, words);
  quiet = 1.5 + words.length * 0.052;
  tipped = false;
}
function hush(): void {
  for (const one of story.querySelectorAll('.speaking')) one.classList.remove('speaking');
}
function tip(): void {
  hush();
  speech.textContent = page.tip;
  speech.className = 'tip';
  story.dataset.says = 'tip';
  tipped = true;
}
/** Say something about what has just happened, unless somebody is in the middle of a story. */
function quip(...said: Line[]): void {
  if (lines.length === 0 && ending === null) {
    lines = said;
    if (tipped) quiet = 0;
  }
}
function talk(seconds: number): void {
  if (quiet > 0) {
    quiet -= seconds;
    // The mouth stops before the words go.
    if (quiet < 0.9) hush();
    return;
  }
  const line = lines.shift();
  if (line) utter(line);
  else if (!tipped && ending === null) tip();
}

// ---- The page ----

function drawStory(): void {
  const found = book.pages.map(({ sock }) => sock);
  for (const folk of document.querySelectorAll('.folk')) folk.innerHTML = shepherds(found);
}

function open(to: Place): void {
  place = to;
  const number = 'page' in to ? to.page : -1;
  page = number >= 0 ? PAGES[number]! : blank((to as { blank: number }).blank, dice((to as { blank: number }).blank));
  // A sock that has been found is on the line.
  const kept = number >= 0 && book.pages[number]!.sock;
  const seed = number >= 0 ? number + 1 : (to as { blank: number }).blank + 100;
  flock = new Flock(kept ? { ...page, sock: undefined } : page, seed);
  ending = null;
  singing = false;
  wish = null;
  keys.clear();
  finger = null;
  sound.stop();
  if (done.open) done.close();
  body.dataset.stage = 'field';
  find<HTMLElement>('#book').hidden = true;
  find<HTMLElement>('#field').hidden = false;
  const name = find('#page-name');
  const numeral = document.createElement('i');
  numeral.textContent = number >= 0 ? `${roman(number + 1)}.` : '';
  name.replaceChildren(numeral, page.title);
  story.classList.remove('glory');
  story.classList.toggle('cold', false);
  story.classList.toggle('with-mak', (page.cradles ?? []).length > 0);
  drawStory();
  field.open(flock, seed, Math.max(0, number));
  measure();
  hush();
  lines = [...page.before];
  quiet = 0.7;
  tip();
  tipped = false;
  count();
  warmth();
  sound.page();
  canvas.focus({ preventScroll: true });
  scrollTo(0, 0);
}

function count(): void {
  if (!flock) return;
  const { counted, wanted } = flock;
  const words = document.createElement('b');
  words.textContent = counted ? `${yan(counted)}.` : 'None yet.';
  tally.replaceChildren(words, counted ? ` ${counted} of ${wanted} in` : ` ${wanted} to come in`);
}
let cold = false;
function warmth(): void {
  if (!flock) return;
  const left = Math.max(0, 1 - flock.time / page.warm);
  find<HTMLElement>('#water').style.setProperty('--warm', left.toFixed(3));
  const now = left === 0;
  const label = find('#warmth');
  const text = now ? 'Water’s cold' : left < 0.35 ? 'Water’s cooling' : 'Water’s warm';
  if (label.textContent !== text) label.textContent = text;
  if (now && !cold) quip(['coll', 'Water’s gone cold.'], ['gib', 'Keep going. It’s good for the wool.']);
  cold = now;
  story.classList.toggle('cold', now);
}

function hear(news: News): void {
  if (!flock) return;
  const { dog } = flock;
  switch (news.what) {
    case 'folded':
      field.say(yan(news.count), news.sheep, news.count % 5 === 0);
      sound.folded(news.count, news.sheep.kind);
      count();
      break;
    case 'bark':
      field.bark(dog);
      sound.bark();
      body.classList.remove('startled');
      void body.offsetWidth;
      body.classList.add('startled');
      break;
    case 'woken':
      field.say('Meh?', news.sheep);
      sound.bleat('ewe', 1.4);
      break;
    case 'spooked':
      field.say('Er. Baa?', news.sheep);
      sound.growl();
      break;
    case 'caught':
      field.say('Bother', news.sheep);
      sound.growl();
      quip(['gib', 'Big one’s off home, then.'], ['daw', 'It’s left its wool.']);
      break;
    case 'spilled':
      field.say('Wolf!', news.sheep, true);
      sound.growl();
      count();
      if (news.count) quip(['daw', 'They’ve all come out again.'], ['coll', 'It’ll be the smell of the big one.']);
      else quip(['gib', 'Big one’s been and gone.'], ['daw', 'It’s left its wool.']);
      break;
    case 'charging':
      sound.bleat('ram', 2.4);
      break;
    case 'broken':
      field.say('Crack!', dog);
      sound.thud(true);
      break;
    case 'butted':
      sound.thud();
      break;
    case 'tumble':
      field.say('Oof', dog);
      sound.tumble();
      quip(['daw', 'Dog’s having a lie-down.'], ['coll', 'All right for some.']);
      break;
    case 'cradle':
      if (news.held === 'cat') {
        field.say('A cat!', dog);
        sound.meow();
        quip(['mak', 'That’s the eldest.']);
      } else if (news.held === 'baby') {
        field.say('A baby!', dog);
        sound.waah();
        quip(['mak', 'I told you! Now look.']);
      } else {
        field.say('A sheep!', dog);
        sound.bleat('lamb', 2);
        quip(['mak', 'Well, I never.'], ['gib', 'It’s got its mother’s wool.']);
      }
      break;
    case 'sock':
      field.say('A sock!', dog);
      sound.sock();
      if (place && 'page' in place) {
        keep(pegged(book, place.page));
        drawStory();
        quip(['daw', 'That’s where that went.']);
      }
      break;
    case 'gone':
      break;
    case 'done':
      finish();
      break;
  }
}

function finish(): void {
  if (!flock || !place) return;
  hush();
  lines = [];
  if ('page' in place) keep(wrote(book, place.page, flock.time));
  else keep({ ...book, blanks: Math.max(book.blanks, place.blank) });
  if (page.folds[0]!.stable) {
    // What the whole book was about.
    singing = true;
    ending = LONG + 2.2;
    story.classList.add('glory');
    lines = [...page.after];
    quiet = 2.4;
    speech.textContent = '';
    speech.className = '';
    delete story.dataset.says;
    field.singing = LONG + 1;
    sound.sing();
  } else {
    ending = 1.5;
    field.singing = 1.4;
    sound.fanfare();
  }
}

function card(): void {
  if (!flock || !place) return;
  ending = null;
  hush();
  const { time, wanted } = flock;
  find('#done-name').textContent = singing ? 'And glory shone around' : `${yan(wanted)}. That’s all of them.`;
  const words = find('#last-words');
  words.replaceChildren(
    ...(singing ? [] : page.after).map(([who, said]) => {
      const line = document.createElement('p');
      const name = document.createElement('b');
      name.textContent = `${NAMES[who]}: `;
      line.append(name, said);
      return line;
    }),
  );
  const warm = Math.round(time * 100) / 100 <= page.warm;
  let reckoning = `You took ${clock(time)}, and the water was ${warm ? 'still warm' : 'stone cold'}.`;
  if (singing) {
    const found = socks(book);
    const line = document.createElement('p');
    line.textContent =
      found === PAGES.length
        ? 'They gave the baby a pair of socks. You’d found all twelve odd ones, so they had plenty to choose from, and no two of them matched.'
        : `They gave the baby a pair of socks. ${found === 0 ? 'There are twelve odd ones' : found === 11 ? 'There’s one odd one' : `There are ${PAGES.length - found} odd ones`} still out in the snow, if you fancy looking.`;
    words.append(line);
  } else if ('page' in place && page.sock && !book.pages[place.page]!.sock) reckoning += ' There’s still an odd sock out there somewhere.';
  find('#reckoning').textContent = reckoning;
  const last = 'page' in place && place.page === PAGES.length - 1;
  find('#on').textContent = last ? 'Try a blank page' : 'blank' in place ? 'Another blank page' : 'Turn the page';
  hold();
  done.showModal();
  find<HTMLElement>('#done-name').focus();
}

// ---- The book ----

const small = (which: number, found: boolean): string => {
  const [main, trim] = SOCKS[which]!;
  const d = 'M-4-14H4V-3Q12-3 11 2T5 4H-1Q-6 2-4-4Z';
  return `<svg viewBox="-8 -17 22 24" aria-hidden="true"><path d="${d}" fill="${found ? main : 'none'}" stroke="#33231a" stroke-width="1.6" ${found ? '' : 'stroke-dasharray="2 2.4" opacity=".55"'}/>${found ? `<path d="M-3-10.5H3M-3-5.5H3" stroke="${trim}" stroke-width="2.4"/>` : ''}</svg>`;
};

function contents(focus = false): void {
  const at = place;
  place = null;
  flock = null;
  ending = null;
  hush();
  sound.stop();
  if (done.open) done.close();
  body.dataset.stage = 'book';
  find<HTMLElement>('#field').hidden = true;
  find<HTMLElement>('#book').hidden = false;
  drawStory();
  const count = folded(book);
  const found = socks(book);
  find('#so-far').textContent =
    count === 0 && found === 0 ? 'Start anywhere. Every one with a number has an odd sock hidden on it.' : `${count} of ${PAGES.length} done, and ${found} of ${PAGES.length} odd socks found.`;
  const list = find('#pages');
  const buttons = PAGES.map(({ title, warm }, i) => {
    const { best, sock } = book.pages[i]!;
    return entry(roman(i + 1), title, best === null ? '' : clock(best), best !== null && best <= warm, small(i, sock), sock, () => open({ page: i }));
  });
  buttons.push(entry('', 'A blank page, new every time', book.blanks ? `${book.blanks} filled` : '', false, '', false, () => open({ blank: book.blanks + 1 })));
  list.replaceChildren(...buttons.map(({ item }) => item));
  const start = next(book);
  find('#begin').textContent = count === 0 ? 'Begin' : count === PAGES.length ? 'Read it again' : `Go on to page ${roman(start + 1)}`;
  measure();
  if (!focus) return;
  hold();
  const button = buttons[at && 'page' in at ? at.page : PAGES.length]!.button;
  button.focus({ preventScroll: true });
  button.scrollIntoView({ block: 'nearest' });
}
function entry(numeral: string, title: string, best: string, warm: boolean, picture: string, sock: boolean, press: () => void): { item: HTMLElement; button: HTMLButtonElement } {
  const item = document.createElement('li');
  const button = document.createElement('button');
  button.type = 'button';
  const part = (looks: string, text: string): HTMLElement => {
    const span = document.createElement('span');
    span.className = looks;
    span.textContent = text;
    return span;
  };
  button.append(part('numeral', numeral), part('name', title), part(warm ? 'best warm' : 'best', best));
  button.insertAdjacentHTML('beforeend', picture);
  button.setAttribute('aria-label', [numeral ? `Page ${numeral}` : '', title, best && (warm ? `${best}, still warm` : best), sock ? 'sock found' : ''].filter(Boolean).join(', '));
  button.addEventListener('click', () => {
    if (early()) return;
    void sound.wake().then(() => sound.page());
    press();
  });
  item.append(button);
  return { item, button };
}

// ---- The dog's orders ----

let wish: Wish = null;
let finger: number | null = null;
const keys = new Set<string>();
/** Until when a press is only the end of a double click on something that has gone. */
let held = 0;
const hold = (): void => {
  held = performance.now() + 450;
};
const early = (): boolean => performance.now() < held;
const playing = (): boolean => flock !== null && !done.open && body.dataset.stage === 'field';
const bark = (): void => {
  void sound.wake();
  if (playing() && ending === null) flock!.bark();
};
/** The end of the book can be cut short, but not by accident. */
const skip = (): boolean => {
  if (ending === null || !singing || ending > LONG - 1.5) return ending !== null;
  sound.stop();
  card();
  return true;
};

canvas.addEventListener('pointerdown', (event) => {
  if (!playing() || event.button !== 0) return;
  if (skip()) return;
  if (event.pointerType === 'mouse') {
    wish = { to: field.under(event.clientX, event.clientY) };
    bark();
    return;
  }
  void sound.wake();
  if (finger !== null) {
    bark();
    return;
  }
  finger = event.pointerId;
  canvas.setPointerCapture(event.pointerId);
  wish = { to: field.under(event.clientX, event.clientY) };
});
addEventListener('pointermove', (event) => {
  if (!playing() || keys.size) return;
  if (event.pointerType === 'mouse' ? true : event.pointerId === finger) wish = { to: field.under(event.clientX, event.clientY) };
});
for (const event of ['pointerup', 'pointercancel'] as const)
  addEventListener(event, ({ pointerId }) => {
    if (pointerId !== finger) return;
    finger = null;
    // Lifted off, the dog waits where it is.
    if (flock) wish = null;
  });
canvas.addEventListener('contextmenu', (event) => event.preventDefault());

const WAYS: Record<string, readonly [number, number]> = {
  ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1],
};
function steer(): void {
  let x = 0;
  let y = 0;
  for (const key of keys) {
    x += WAYS[key]![0];
    y += WAYS[key]![1];
  }
  wish = x || y ? { along: field.along(x, y) } : null;
}
addEventListener('keydown', (event) => {
  if (!playing() || event.ctrlKey || event.metaKey || event.altKey) return;
  if (WAYS[event.code]) {
    event.preventDefault();
    keys.add(event.code);
    steer();
    return;
  }
  // A button that was got to with the keyboard still wants its Space. One that was clicked doesn't.
  const on = document.activeElement;
  const wanted = on instanceof HTMLElement && on !== canvas && typed && on.matches('button, a');
  if (event.code !== 'Space' || wanted) return;
  event.preventDefault();
  if (event.repeat || skip()) return;
  bark();
});
addEventListener('keyup', (event) => {
  if (event.code === 'Space' && playing() && !typed) event.preventDefault();
  if (keys.delete(event.code)) steer();
});
const letGo = (): void => {
  if (keys.size) {
    keys.clear();
    wish = null;
  }
  if (finger !== null) wish = null;
  finger = null;
};
addEventListener('blur', letGo);
// Macs don't say when a key comes up while this one is down.
addEventListener('keydown', ({ key }) => key === 'Meta' && letGo());
/** Whether the last thing pressed was a key. Browsers change their minds about which button is in focus because of one. */
let typed = false;
addEventListener('pointerdown', () => (typed = false), true);
addEventListener('keydown', (event) => {
  if (event.key === 'Tab') typed = true;
  // One press of Enter is for one button.
  if (event.key === 'Enter' && event.repeat) event.preventDefault();
});

const press = (selector: string, does: () => void): void =>
  find<HTMLElement>(selector).addEventListener('click', () => {
    if (early()) return;
    void sound.wake();
    does();
  });
press('#begin', () => open({ page: next(book) }));
press('#contents', () => contents(true));
press('#again', () => place && open(place));
press('#once-more', () => place && open(place));
press('#shut', () => contents(true));
press('#on', () => {
  if (!place) return;
  if ('blank' in place) open({ blank: place.blank + 1 });
  else open(place.page + 1 < PAGES.length ? { page: place.page + 1 } : { blank: book.blanks + 1 });
});
// A second finger gets a pointerdown but never a click, and the first one is busy with the dog.
const barker = find<HTMLElement>('#bark');
let touched = false;
barker.addEventListener('pointerdown', ({ pointerType }) => {
  touched = pointerType !== 'mouse';
  if (touched && !skip()) bark();
});
barker.addEventListener('click', ({ detail }) => {
  if (!(touched && detail > 0) && !skip()) bark();
  touched = false;
});
done.addEventListener('cancel', (event) => {
  event.preventDefault();
  if (!early()) contents(true);
});
// Browsers only put up with being told not to close it so many times.
done.addEventListener('close', () => {
  if (body.dataset.stage === 'field' && flock?.done && ending === null) contents(true);
});
const speaker = find<HTMLButtonElement>('#sound');
speaker.setAttribute('aria-pressed', String(sound.on));
speaker.addEventListener('click', () => {
  sound.set(!sound.on);
  speaker.setAttribute('aria-pressed', String(sound.on));
  save(SOUND_AS, sound.on ? 'on' : 'off');
});

// ---- Paper ----

function measure(): void {
  let middle = Math.min(innerWidth, 1184);
  if (body.dataset.stage === 'field') {
    // Let the field be as wide as it likes before asking how wide that is.
    field.fit(frame.clientWidth, frame.clientHeight);
    const wide = canvas.getBoundingClientRect().width;
    const least = Math.min(frame.clientWidth, 620);
    middle = Math.max(wide, least);
    body.style.setProperty('--field', `${middle}px`);
  }
  body.classList.toggle('roomy', body.dataset.stage === 'field' && innerWidth - middle > 260 && innerHeight > 520);
  // On a phone on its side the field isn't in the middle, and there's no margin to speak of.
  paintVines(find('#vines'), innerHeight <= 480 && innerWidth > innerHeight ? innerWidth : middle + 24);
  if (flock) field.draw(calm.matches);
}
new ResizeObserver(measure).observe(frame);
addEventListener('resize', measure);
void document.fonts.ready.then(measure);

let before = performance.now();
let owed = 0;
function tick(now: number): void {
  requestAnimationFrame(tick);
  const seconds = Math.min(0.1, Math.max(0, (now - before) / 1000));
  before = now;
  if (!flock || done.open || document.hidden) return;
  owed += seconds;
  while (owed >= STEP) {
    owed -= STEP;
    flock.step(wish);
    for (const news of flock.heard()) hear(news);
  }
  if (ending === null) {
    warmth();
    if (Math.random() < seconds * 0.35) {
      const some = flock.sheep.filter(({ asleep, fold }) => !asleep && fold === null);
      const one = some[Math.floor(Math.random() * some.length)];
      if (one) sound.bleat(one.kind, 0.3 + one.fear);
    }
  } else {
    ending -= seconds;
    if (singing) field.glory = Math.min(1, field.glory + seconds / 3.5);
  }
  talk(seconds);
  field.advance(seconds);
  field.draw(calm.matches);
  if (ending !== null && ending <= 0) card();
}
document.addEventListener('visibilitychange', () => {
  letGo();
  if (document.hidden) sound.rest();
  else sound.again();
});

for (const heaven of document.querySelectorAll('.heaven')) heaven.innerHTML = angel();
find('#initial').innerHTML = initial();
find('#snail').innerHTML = snail();
find('#rabbit').innerHTML = rabbit();
contents();
requestAnimationFrame(tick);
