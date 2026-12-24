import { bestPounce, causeOf, itemise, SONG } from './claim';
import { HALLS, PAWS, pawsFor, type Hall } from './halls';
import { Romp, type Happening } from './romp';
import { LEAP, POUNCES, STEP } from './size';
import { Noises } from './sound';
import { Stage, type Aim, type Caught } from './stage';
import { bestIn, claim, lodging, open, pounds, readFile, SAVED_AS, SOUND_AS } from './store';
import { kind } from './things';

const find = <T extends Element = HTMLElement>(selector: string): T => document.querySelector<T>(selector)!;
/** Private windows can say no. */
function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
/** Says whether it worked. If not, it’ll be remembered until the page is closed. */
function write(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

const view = find<HTMLCanvasElement>('#view');
const stage = new Stage(view);
const noises = new Noises(read(SOUND_AS) !== 'off');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
stage.calm = calm.matches;
calm.addEventListener('change', () => (stage.calm = calm.matches));

let file = readFile(read(SAVED_AS));
/** False once a claim couldn’t be saved, because then this page knows better than the last save. */
let saving = true;
/** Another window may have been wrecking things too. */
function refresh(): void {
  const saved = saving ? read(SAVED_AS) : null;
  if (saved !== null) file = readFile(saved);
}
let at = lodging(file);
let hall: Hall = HALLS[at]!;
let romp = new Romp(hall.room, hall.cat);
let caught: Caught | null = null;
/** How far a finger has pulled back, from where it went down. */
let drag: { id: number; x: number; y: number; dx: number; dy: number } | null = null;
/** Aiming by keyboard: an angle from straight right, going up, and how hard. */
let keyed: { angle: number; hard: number } | null = null;
/** Seconds of everything going slowly, for the one thing they asked you not to touch. */
let slow = 0;
/** Pounces it’s taken to learn how this works. */
let learnt = Object.keys(file.halls).length > 0;

const dialogs = [find<HTMLDialogElement>('#halls'), find<HTMLDialogElement>('#claim')] as const;
const [homes, form] = dialogs;
const playing = (): boolean => document.body.dataset.stage === 'romp' && !caught && !dialogs.some((dialog) => dialog.open);

// ------------------------------------------------------------------ The panel
function text(selector: string, words: string): void {
  const element = find(selector);
  if (element.textContent !== words) element.textContent = words;
}
function paws(got: number): HTMLElement {
  const row = document.createElement('span');
  row.className = 'paws';
  row.append(...PAWS.map((_, i) => {
    const paw = document.createElement('b');
    paw.classList.toggle('got', i < got);
    return paw;
  }));
  return row;
}
function panel(): void {
  text('#hall-name', hall.name);
  text('#note', `“${hall.note}”`);
  find('#mischief').replaceChildren(...hall.mischief.map((one) => {
    const item = document.createElement('li');
    item.textContent = one.text;
    return item;
  }));
  find('#song').replaceChildren(...SONG.map((word) => {
    const span = document.createElement('span');
    span.textContent = word;
    return span;
  }));
  find('#bar').querySelectorAll('b').forEach((paw, i) => (paw.style.left = `${PAWS[i]! * 100}%`));
  score();
}
function score(): void {
  const got = pawsFor(romp.ruin, romp.worth);
  text('#ruin', pounds(romp.ruin));
  const bar = find('#bar');
  bar.style.setProperty('--done', String(romp.ruin / romp.worth));
  bar.setAttribute('aria-label', `${Math.floor((romp.ruin / romp.worth) * 100)}% wrecked, ${got} of 3 paws`);
  bar.querySelectorAll('b').forEach((paw, i) => paw.classList.toggle('got', i < got));
  const song = find('#song');
  song.setAttribute('aria-label', `${POUNCES - romp.pounces} pounces left`);
  [...song.children].forEach((word, i) => word.classList.toggle('sung', i < romp.pounces));
  const report = romp.report();
  const items = find('#mischief').children;
  hall.mischief.forEach((one, i) => {
    // Some of them can still be spoilt, so they only count at the end.
    items[i]!.classList.toggle('got', bestIn(file, hall).mischief.includes(one.id) || one.done(report));
  });
  find<HTMLButtonElement>('#finish').disabled = romp.pounces === 0 || romp.over;
  // Nobody gets out of filling in the form.
  find<HTMLButtonElement>('#restart').disabled = find<HTMLButtonElement>('#open-halls').disabled = !!caught;
}
function hint(): void {
  let words = '';
  if (!learnt && playing()) {
    if (romp.pounces === 0) words = drag || keyed ? 'Now let go' : matchMedia('(pointer: coarse)').matches ? 'Drag back anywhere, like a catapult, and let go' : 'Drag back anywhere, like a catapult, and let go. Or use the arrow keys and Space.';
    else if (romp.pounces < 4 && romp.puffs === 0 && romp.puffable) words = 'Tap in the air to puff up';
  }
  if (keyed && !learnt && romp.pounces === 0) words = 'Arrows aim. Space pounces.';
  text('#hint', words);
}

// ------------------------------------------------------------------ Going somewhere
function start(where: number, quiet = false): void {
  at = where;
  hall = HALLS[at]!;
  romp = new Romp(hall.room, hall.cat);
  caught = drag = keyed = null;
  slow = 0;
  stage.open(hall);
  panel();
  if (quiet) return;
  document.body.dataset.stage = 'romp';
  for (const dialog of dialogs) if (dialog.open) dialog.close();
  stage.fit();
  view.setAttribute('aria-label', `${hall.name}. ${hall.note}`);
  view.focus({ preventScroll: true });
  find('#side').scrollTop = 0;
  scrollTo(0, 0);
  noises.verse();
  hint();
}
function leave(): void {
  if (caught || romp.pounces === 0) return;
  romp.finish();
  drag = keyed = null;
  // The button’s about to be disabled.
  view.focus({ preventScroll: true });
  caught = { shout: hall.shout, since: 0 };
  noises.door();
  text('#news', `Somebody’s at the door. “${hall.shout}”`);
  hint();
  score();
}

// ------------------------------------------------------------------ The claim
function fill(): void {
  refresh();
  const report = romp.report();
  const got = pawsFor(report.ruin, report.worth);
  const done = hall.mischief.filter((one) => one.done(report)).map(({ id }) => id);
  const before = bestIn(file, hall);
  const cause = causeOf(hall, file.claims);
  const last = at === HALLS.length - 1;
  file = claim(file, hall, got, report.ruin, done);
  saving = write(SAVED_AS, JSON.stringify(file));
  learnt = true;

  text('#who', hall.owner);
  text('#where', hall.name);
  text('#cause', report.ruin > 0 ? cause : 'Nothing happened. We’re as surprised as you are.');
  text('#present', last ? 'YES!' : 'No');
  text('#sum', pounds(report.ruin));
  find('#items').replaceChildren(...itemise(report.log).map(({ text, price, dear }) => {
    const row = document.createElement('tr');
    row.classList.toggle('dear', dear);
    const what = document.createElement('td');
    what.textContent = text;
    const cost = document.createElement('td');
    cost.textContent = pounds(price);
    row.append(what, cost);
    return row;
  }));
  const stamp = find('#stamp');
  stamp.setAttribute('aria-label', got ? `Paid. ${got} of 3 paws` : 'Refused');
  stamp.replaceChildren(got ? 'Paid' : 'Refused', paws(got));

  const best = bestPounce(report);
  const verdicts = [
    `Only ${Math.floor((report.ruin / report.worth) * 100)}% of it. They’ve decided to keep her.`,
    'They’ve asked around for somebody who wants a cat.',
    'They’ve asked around quite urgently.',
    'They’ve left the cat a suitcase.',
  ];
  text('#verdict', last && got ? (got === 3 ? 'They’re singing about her.' : 'They’ve given her a small helmet.') : verdicts[got]!);
  const extras: [string, boolean][] = hall.mischief.map((one) => [one.text, done.includes(one.id) || before.mischief.includes(one.id)]);
  find('#extras').replaceChildren(...extras.map(([words, did]) => {
    const item = document.createElement('li');
    item.classList.toggle('got', did);
    item.textContent = words;
    if (did) item.append(Object.assign(document.createElement('span'), { className: 'unseen', textContent: ', done' }));
    return item;
  }));
  find('#boast').hidden = best.ruin === 0;
  text('#boast', `Best pounce: ${pounds(best.ruin)}`);

  const advert = find('#advert');
  const moving = got > 0 || before.paws > 0;
  advert.hidden = !moving;
  advert.querySelector('h3')!.textContent = last ? 'No advert' : 'Free to good home';
  advert.querySelector('p')!.textContent = last ? 'Every morning in Valhalla, everything is mended and put back where it was. Every evening it all gets smashed again. Nobody here has ever written an advert. She’s home.' : hall.advert;
  const next = find('#next');
  const again = find('#again');
  next.hidden = !moving && !last;
  next.textContent = last ? 'It’s morning. Everything’s mended.' : `On to ${HALLS[at + 1]!.name.replace(/^The/, 'the')}`;
  again.hidden = last;
  again.className = moving ? 'plain' : 'big';
  form.showModal();
  shown = performance.now();
  form.scrollTop = 0;
  find('#claim-name').focus({ preventScroll: true });
  if (got) noises.stamp(stage.calm ? 0 : 0.7);
}
let shown = 0;
/** A tap meant for the door shouldn’t press whatever turns up in its place. */
const meant = (): boolean => performance.now() - shown > 400;
/** Closing a form any other way is as good as having another go. */
form.addEventListener('close', () => {
  if (caught) start(at);
});

function list(): void {
  refresh();
  find('#homes').replaceChildren(...HALLS.map((one, i) => {
    const item = document.createElement('li');
    const button = document.createElement('button');
    const best = bestIn(file, one);
    const can = open(file, i);
    button.type = 'button';
    button.className = 'home';
    button.disabled = !can;
    button.style.setProperty('--wall', one.wall);
    if (i === at && document.body.dataset.stage === 'romp') button.setAttribute('aria-current', 'true');
    const name = document.createElement('strong');
    // The last one is a surprise.
    name.textContent = can ? one.name : i === HALLS.length - 1 ? 'Somewhere else' : one.name;
    button.append(name);
    if (can) {
      const got = paws(best.paws);
      got.setAttribute('role', 'img');
      got.setAttribute('aria-label', `${best.paws} of 3 paws`);
      const more = document.createElement('span');
      more.textContent = best.ruin ? `${pounds(best.ruin)}, and ${best.mischief.length} of 3 extras` : 'Nothing broken yet';
      button.append(got, more);
    } else {
      const more = document.createElement('span');
      more.textContent = 'Hasn’t answered the advert yet';
      button.append(more);
    }
    button.addEventListener('click', () => start(i));
    item.append(button);
    return item;
  }));
  text('#tally', file.total ? `${pounds(file.total)} of damage in ${file.claims === 1 ? 'one claim' : `${file.claims.toLocaleString('en-GB')} claims`}.` : 'No claims so far.');
  // Closing it goes back to wherever the focus was, and that’s better on the game than on the button.
  if (document.body.dataset.stage === 'romp') view.focus({ preventScroll: true });
  homes.showModal();
  find('#halls-name').focus({ preventScroll: true });
}

// ------------------------------------------------------------------ Pouncing
/** A pull this long is as hard as she can go, in CSS pixels. */
const most = (): number => Math.min(190, Math.max(90, view.clientWidth * 0.26));
const DEAD = 14;
function aim(): Aim | null {
  if (!romp.ready || caught) return null;
  if (drag) {
    const long = Math.hypot(drag.dx, drag.dy);
    if (long < DEAD) return null;
    const speed = (Math.min(long, most()) / most()) * LEAP;
    return { vx: (-drag.dx / long) * speed, vy: (-drag.dy / long) * speed };
  }
  return keyed && { vx: Math.cos(keyed.angle) * keyed.hard * LEAP, vy: -Math.sin(keyed.angle) * keyed.hard * LEAP };
}
function go(): void {
  const way = aim();
  if (!way || !romp.pounce(way.vx, way.vy)) return;
  const said = SONG[romp.pounces - 1]!;
  const { x, y } = romp.cat.getPosition();
  stage.say(romp.pounces === POUNCES ? 'laaa!' : said, x * 100, y * 100 - 60, 62, '#c5ec5a');
  noises.sing(romp.pounces - 1);
  score();
}
view.addEventListener('pointerdown', (event) => {
  // A thumb resting on the panel makes this the second finger, and that’s fine.
  if (event.button !== 0 || drag) return;
  if (caught) {
    if (!event.isPrimary) return;
    // They can be hurried along.
    if (caught.since > 0.8) caught.since = Infinity;
    return;
  }
  if (!playing()) return;
  view.focus({ preventScroll: true });
  keyed = null;
  if (romp.puffable && !romp.ready) romp.puff();
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY, dx: 0, dy: 0 };
  view.setPointerCapture(event.pointerId);
  hint();
});
view.addEventListener('pointermove', (event) => {
  if (event.pointerId !== drag?.id) return;
  drag.dx = event.clientX - drag.x;
  drag.dy = event.clientY - drag.y;
});
view.addEventListener('pointerup', (event) => {
  if (event.pointerId !== drag?.id) return;
  drag.dx = event.clientX - drag.x;
  drag.dy = event.clientY - drag.y;
  if (playing()) go();
  drag = null;
  hint();
});
for (const type of ['pointercancel', 'lostpointercapture'] as const) view.addEventListener(type, (event) => {
  if (event.pointerId !== drag?.id) return;
  drag = null;
  hint();
});
view.addEventListener('contextmenu', (event) => event.preventDefault());

addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.altKey || event.metaKey || dialogs.some((dialog) => dialog.open)) return;
  if (event.key.toLowerCase() === 'm' && !event.repeat) return void find('#sound').click();
  if (document.body.dataset.stage !== 'romp') return;
  if (event.key.toLowerCase() === 'r' && !event.repeat && !caught) return start(at);
  if (event.key === 'Escape' && drag) {
    drag = null;
    return hint();
  }
  const onButton = event.target instanceof Element && event.target.closest('button, a');
  if (event.key === ' ' || event.key === 'Enter') {
    if (onButton) return;
    event.preventDefault();
    if (event.repeat) return;
    if (caught) caught.since = caught.since > 0.8 ? Infinity : caught.since;
    else if (romp.puffable && !romp.ready) romp.puff();
    else if (romp.ready) {
      keyed ??= { angle: 0.9, hard: 0.8 };
      go();
    }
    hint();
    return;
  }
  const turn = { ArrowLeft: 1, ArrowRight: -1 }[event.key] ?? 0;
  const more = { ArrowUp: 1, ArrowDown: -1 }[event.key] ?? 0;
  if ((!turn && !more) || caught) return;
  event.preventDefault();
  drag = null;
  if (!keyed) keyed = { angle: 0.9, hard: 0.8 };
  else {
    keyed.angle += turn * (event.shiftKey ? 0.02 : 0.07);
    keyed.hard = Math.min(1, Math.max(0.2, keyed.hard + more * 0.05));
  }
  hint();
});

// ------------------------------------------------------------------ The buttons
find('#begin').addEventListener('click', () => start(at));
find('#restart').addEventListener('click', () => start(at));
find('#open-halls').addEventListener('click', list);
find('#finish').addEventListener('click', () => leave());
find('#again').addEventListener('click', () => meant() && start(at));
find('#next').addEventListener('click', () => meant() && start(Math.min(HALLS.length - 1, at === HALLS.length - 1 ? at : at + 1)));
homes.querySelector('.shut')!.addEventListener('click', () => homes.close());
homes.addEventListener('click', ({ target, clientX, clientY }) => {
  // Outside it, and not in its own padding.
  const { left, right, top, bottom } = homes.getBoundingClientRect();
  if (target === homes && (clientX < left || clientX > right || clientY < top || clientY > bottom)) homes.close();
});
const sound = find<HTMLButtonElement>('#sound');
sound.setAttribute('aria-pressed', String(noises.playing));
sound.addEventListener('click', (event) => {
  // After a mouse click, Space is for pouncing again.
  if (event.detail > 0 && document.body.dataset.stage === 'romp') view.focus({ preventScroll: true });
  noises.playing = !noises.playing;
  sound.setAttribute('aria-pressed', String(noises.playing));
  write(SOUND_AS, noises.playing ? 'on' : 'off');
});

// ------------------------------------------------------------------ Time
function hear(happening: Happening): void {
  stage.hear(happening);
  switch (happening.type) {
    case 'smash':
      noises.smash(kind(happening.id).made, kind(happening.id).w * kind(happening.id).h);
      break;
    case 'spoil':
      if (happening.spoil.how === 'fell') noises.smash(kind(happening.spoil.id).made, 1);
      if (happening.spoil.dear && !stage.calm) slow = 0.7;
      break;
    case 'knock':
      noises.thud(happening.hard);
      break;
    case 'land':
      noises.thud(4);
      break;
    case 'bounce':
      noises.boing();
      break;
    case 'puff':
      noises.puff();
      break;
    case 'snap':
      noises.snap();
      break;
    default:
  }
}
let ready = true;
let told = 0;
function tell(): void {
  // Said once she’s landed, so that it isn’t said nine times on the way.
  if (romp.ready && !ready && romp.pounces > 0) {
    text('#news', `${pounds(romp.ruin - told)} of damage. ${POUNCES - romp.pounces} left.`);
    told = romp.ruin;
    hint();
  }
  if (romp.pounces === 0) told = 0;
  ready = romp.ready;
}

let before = 0;
let owed = 0;
function frame(now: number): void {
  requestAnimationFrame(frame);
  const seconds = Math.min(0.05, (now - before) / 1000);
  before = now;
  if (dialogs.some((dialog) => dialog.open)) return;
  const pace = slow > 0 ? 0.25 : 1;
  slow = Math.max(0, slow - seconds);
  owed += seconds * pace;
  let news = false;
  while (owed >= STEP) {
    owed -= STEP;
    if (!caught || caught.since < 0.6) romp.step();
    for (const happening of romp.news()) {
      hear(happening);
      news = true;
    }
  }
  stage.advance(seconds * pace);
  if (news) score();
  tell();
  if (caught) {
    caught.since += seconds;
    if (caught.since > 2.6) {
      caught.since = 1;
      stage.draw(romp, 0, null, caught);
      fill();
      return;
    }
  } else if (romp.over) leave();
  stage.draw(romp, caught ? 0 : owed, aim(), caught);
}

new ResizeObserver(() => {
  stage.fit();
  stage.draw(romp, 0, aim(), caught);
}).observe(view);
start(at, true);
stage.fit();
// The words in the picture need their letters.
void document.fonts.load('40px Rakkas').catch(() => undefined);
requestAnimationFrame((now) => {
  before = now;
  frame(now);
});
