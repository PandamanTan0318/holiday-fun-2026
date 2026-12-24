import { LEAD, Sound } from './audio';
import { STORY } from './days';
import { cowsBy, DAYS, delivery, ORDINALS, totalBy } from './gifts';
import { QUIPS } from './quips';
import { BEAT, Scene } from './scene';
import { dayOf, ENDINGS_AS, MUTED_AS, readEndings, readPlace, START, STORY_AS, writePlace, type Place } from './store';
import { ENDINGS, endingOf, marksOf, openEndings, replyOn, type EndingId } from './story';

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
    // Then it lasts as long as the page is open.
  }
}

/** An element with text or other elements in it. */
function make<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, ...inside: (Node | string)[]): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.append(...inside);
  return element;
}
function button(className: string, text: string, press: () => void): HTMLButtonElement {
  const element = make('button', className, text);
  element.type = 'button';
  // The second press of a double click would land on whatever comes next.
  element.addEventListener('click', (event) => {
    if (event.detail < 2) press();
  });
  return element;
}

const canvas = find<HTMLCanvasElement>('#stage canvas');
const desk = find<HTMLElement>('#desk');
const article = find<HTMLElement>('article');
const rail = find<HTMLElement>('nav');
const tally = find<HTMLElement>('#tally');
const quip = find<HTMLElement>('#quip');
const album = find<HTMLDialogElement>('#album');
const soundButton = find<HTMLButtonElement>('#sound');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

const scene = new Scene(canvas);
const sound = new Sound(read(MUTED_AS) !== 'yes');
let place = readPlace(read(STORY_AS));
/** Where the reader was before going back to an earlier day. Forgotten once they write a different letter. */
let ahead: Place | null = null;
let found = readEndings(JSON.stringify([...readEndings(read(ENDINGS_AS)), place.ending]));
/** Sounds that are still to come. */
let timers: number[] = [];

const signed = (text: string, by: string): HTMLParagraphElement => make('p', 'sign', `${text} ${by}`.trim());

function morning(day: number): Node[] {
  const { morning: story, letter, replies } = STORY[day - 1]!;
  const before = replyOn(place.sent, day - 1);
  const love = make('div', 'card love', make('p', '', letter), signed('', 'Your true love'));
  if (before) love.append(make('p', '', `PS. ${before.ps}`));
  const answers = replies.length
    ? replies.map((reply, i) => button('', reply.says, () => send(i)))
    : openEndings(place.sent).map((ending) => button('', ending.says, () => finish(ending.id)));
  return [
    make('h2', '', `On the ${ORDINALS[day - 1]!} day`),
    make('p', 'came', `${delivery(day).replaceAll('a-', 'a-\u2060')}.`),
    make('p', '', story),
    love,
    make('h3', '', replies.length ? 'You write back:' : 'Your last letter:'),
    make('ul', 'replies', ...answers.map((answer) => make('li', '', answer))),
  ];
}

function evening(day: number): Node[] {
  const { says, then } = replyOn(place.sent, day)!;
  return [
    make('h2', '', 'That evening'),
    make('div', 'card mine', make('p', '', says), signed('', 'From number 12')),
    make('p', 'ended', then),
    make('div', 'row', button('main', day === DAYS - 1 ? 'Go to bed, if you can find it' : 'Go to bed', sleep)),
  ];
}

function theEnd(id: EndingId): Node[] {
  const { title, says, then } = endingOf(id);
  const left = ENDINGS.length - found.length;
  return [
    make('div', 'card mine', make('p', '', says), signed('', 'From number 12')),
    make('h2', '', title),
    ...then.map((text) => make('p', 'ended', text)),
    make('p', 'came', left ? `You’ve found ${found.length} of the ${ENDINGS.length} endings. You can go back to any day and write a different letter.` : 'That’s every ending there is. The panda would like a lie-down.'),
    make('div', 'row', button('main', 'Start again', restart), button('plain', 'See the endings', showAlbum)),
  ];
}

const TALLIES: Partial<Record<EndingId, string>> = {
  returned: 'One left',
  walruses: 'Meanwhile, at your true love’s house',
  'twenty-one': '363 at number 21, and one at yours',
};

let tallied = '';
function count(): void {
  const { ending } = place;
  const day = dayOf(place);
  const special = ending && TALLIES[ending];
  const presents = totalBy(Math.min(day, DAYS)) - scene.waiting;
  const key = special || String(presents);
  if (key === tallied) return;
  tallied = key;
  tally.hidden = false;
  if (special) tally.replaceChildren(special);
  else {
    const cows = cowsBy(Math.min(day, DAYS));
    tally.replaceChildren(make('b', '', String(presents)), ` present${presents === 1 ? '' : 's'}${cows && !scene.waiting ? `, and ${cows} cows` : ''}`);
  }
}

function describe(): string {
  const { ending } = place;
  if (ending) return ending === 'walruses' ? 'Your true love’s house, full of waltzing walruses.' : `Your house, the way it ends in “${endingOf(ending).title}”.`;
  const total = totalBy(dayOf(place));
  return `Your house, with its front off and ${total} present${total === 1 ? '' : 's'} in it.`;
}

/** Show the page and the house for where the story is. */
function show({ arrive = false, focus = true } = {}): void {
  timers.forEach(clearTimeout);
  timers = [];
  sound.hush();
  quip.hidden = true;
  const day = dayOf(place);
  const { ending } = place;
  desk.classList.toggle('evening', place.evening || ending !== null);
  article.replaceChildren(...(ending ? theEnd(ending) : place.evening ? evening(day) : morning(day)));
  if (ahead) {
    const back = ahead;
    const where = back.ending ? 'the end' : `day ${dayOf(back)}`;
    article.append(button('plain', `Never mind, go back to ${where}`, () => {
      place = back;
      ahead = null;
      show();
    }));
  }
  article.scrollTop = 0;
  const heading = article.querySelector('h2')!;
  heading.tabIndex = -1;
  // What was pressed has gone, so go on from the top of what replaced it.
  if (focus) heading.focus({ preventScroll: true });
  drawRail();

  const coming = scene.show({ day, marks: marksOf(place.sent), ending }, arrive);
  canvas.setAttribute('aria-label', describe());
  tallied = '';
  count();
  wake();
  if (ending === 'concert') strikeUp();
  if (!arrive) return;
  sound.doorbell();
  let last = -Infinity;
  for (const { name, after } of coming) {
    // Any closer together and it is only a noise.
    if (after - last < 0.17) continue;
    last = after;
    timers.push(window.setTimeout(() => sound.voice(name), after * 1000));
  }
}

function strikeUp(): void {
  scene.cue(LEAD);
  sound.concert(BEAT);
}

function drawRail(): void {
  const furthest = dayOf(ahead ?? place);
  const now = dayOf(place);
  rail.replaceChildren(
    ...Array.from({ length: DAYS }, (_, i) => {
      const day = i + 1;
      const key = button('', String(day), () => visit(day));
      key.setAttribute('aria-label', `Day ${day}`);
      key.disabled = day > furthest;
      if (day === now) key.setAttribute('aria-current', 'step');
      return key;
    }),
  );
}

/** Go to the morning of a day that has been. Nothing is lost until another letter is sent. */
function visit(day: number): void {
  const base = ahead ?? place;
  if (day === dayOf(place) && !place.evening && !place.ending) return;
  if (day === dayOf(base) && !base.evening && !base.ending) {
    place = base;
    ahead = null;
  } else {
    place = { sent: base.sent.slice(0, day - 1), evening: false, ending: null };
    ahead = base;
  }
  show();
}

function go(next: Place, arrive = false): void {
  place = next;
  // Sending the same letters again is only reading them again.
  const again = ahead && !next.ending && next.sent.length <= ahead.sent.length && next.sent.every((choice, i) => choice === ahead?.sent[i]);
  if (!again || writePlace(next) === writePlace(ahead!)) {
    ahead = null;
    write(STORY_AS, writePlace(place));
  }
  show({ arrive });
}

function send(choice: number): void {
  go({ sent: [...place.sent, choice], evening: true, ending: null });
  sound.post();
}

const sleep = (): void => go({ ...place, evening: false }, true);
function restart(): void {
  ahead = null;
  go(START, true);
}

function finish(id: EndingId): void {
  // Another tab may have found some too.
  found = readEndings(JSON.stringify([...readEndings(read(ENDINGS_AS)), ...found, id]));
  write(ENDINGS_AS, JSON.stringify(found));
  go({ ...place, ending: id });
  if (id !== 'concert') sound.post();
}

function showAlbum(): void {
  album.querySelector('ol')!.replaceChildren(
    ...ENDINGS.map(({ id, title, hint }) => (found.includes(id) ? make('li', 'found', title) : make('li', '', make('span', 'unseen', 'Not found yet: '), hint))),
  );
  album.showModal();
}

function toggleSound(): void {
  const on = sound.toggle();
  soundButton.setAttribute('aria-pressed', String(on));
  write(MUTED_AS, on ? 'no' : 'yes');
  if (on && place.ending === 'concert') strikeUp();
}

soundButton.setAttribute('aria-pressed', String(sound.audible));
soundButton.addEventListener('click', toggleSound);
addEventListener('keydown', (event) => {
  // A key held down would answer the next letter as well.
  if (event.repeat && (event.key === 'Enter' || event.key === ' ') && event.target instanceof HTMLButtonElement) event.preventDefault();
  if (event.key.toLowerCase() === 'm' && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey) toggleSound();
});

let quipTimer = 0;
let pokes = 0;
canvas.addEventListener('click', (event) => {
  const box = canvas.getBoundingClientRect();
  const x = event.clientX - box.left;
  const y = event.clientY - box.top;
  const who = scene.poke(x, y);
  quip.hidden = !who;
  if (!who) return;
  const lines = QUIPS[who.name];
  quip.textContent = lines[(who.look + pokes++) % lines.length]!;
  // Measured from the edge, where nothing squeezes it.
  quip.style.left = '0';
  // Above the pointer, and inside the picture.
  const half = quip.offsetWidth / 2;
  quip.style.left = `${Math.max(6, Math.min(box.width - half * 2 - 6, x - half))}px`;
  quip.style.top = `${Math.max(6, y - quip.offsetHeight - 26)}px`;
  sound.voice(who.name);
  clearTimeout(quipTimer);
  quipTimer = window.setTimeout(() => (quip.hidden = true), 2600);
});

let density = devicePixelRatio;
let running = false;
let previous = 0;
/** Whether the picture was last told to keep still. */
let rested = calm.matches;
function rest(): void {
  rested = calm.matches;
  scene.rest(rested);
}
function frame(now: number): void {
  // Chromium sometimes never says that this has changed, if it was looked at first.
  if (calm.matches !== rested) rest();
  // After a pause, such as a hidden tab, go on from where it was.
  scene.advance(Math.max(0, Math.min(0.05, (now - previous) / 1000)));
  previous = now;
  // Moved to another screen, or zoomed.
  if (density !== devicePixelRatio) {
    density = devicePixelRatio;
    scene.resize();
  }
  scene.draw();
  count();
  running = !calm.matches;
  if (running) requestAnimationFrame(frame);
}
/** Draw at least once, and keep going unless the reader asked for less motion. */
function wake(): void {
  if (running) return;
  running = true;
  previous = performance.now();
  requestAnimationFrame(frame);
}

function settle(): void {
  rest();
  wake();
}
calm.addEventListener('change', settle);
document.addEventListener('visibilitychange', () => {
  sound.pause(document.hidden);
  if (!document.hidden) return;
  timers.forEach(clearTimeout);
  timers = [];
});
new ResizeObserver(() => {
  scene.resize();
  // Resizing empties the canvas, and it would flash.
  scene.draw();
}).observe(canvas);
void document.fonts.load('400 20px Chango').then(() => {
  scene.refresh();
  wake();
}, () => undefined); // Then the signs are in another font.

rest();
scene.resize();
show({ arrive: place === START, focus: false });
