import { IDS, kindOf, LIGHTS, NOISES, PUPPETS, SETS, TALL, WIDE, type Id } from './cast';
import { Critic, MOST_ROSES, review } from './critic';
import { Director, type Hint } from './director';
import { Film, type Event as Shot } from './film';
import { VIEW } from './house';
import { PLAYS, type Play, type Reaction } from './plays';
import { Sound } from './audio';
import { ACT, middle, Stage, type Happening } from './stage';
import { isOpen, MUTED_AS, readRoses, ROSES_AS } from './store';
import { View } from './view';

/** How far a press may slide and still be a tap, in CSS pixels. */
const SLIP = 7;
/** Seconds for the curtain to open or shut. */
const CURTAIN = 1.3;
/** Seconds of bowing. */
const BOWS = 5.2;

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
    // It still works, for now.
  }
}

/** The empty stage: everybody is there, and nobody has a script. */
const EMPTY: Play = {
  id: 'empty',
  title: 'The Empty Stage',
  boast: 'No script. The whole cast. Whatever you like.',
  set: 'kitchen',
  light: 'amber',
  cast: Object.fromEntries(IDS.map((id, i) => [id, 120 + ((i * 230) % 580)])),
  lines: [],
};

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const canvas = find<HTMLCanvasElement>('#stage');
const theatre = find<HTMLElement>('#theatre');
const foyer = find<HTMLElement>('#foyer');
const paper = find<HTMLDialogElement>('#paper');
const castList = find<HTMLElement>('#cast');
const say = find<HTMLElement>('#say');
const direction = find<HTMLElement>('#direction');
const sceneryButton = find<HTMLButtonElement>('#scenery');
const curtainButton = find<HTMLButtonElement>('#ring-down');
const sound = new Sound(read(MUTED_AS) !== '1');
let roses = { ...readRoses(read(ROSES_AS)) };

/** Playing: a show, or the empty stage. Bowing: it is over. Film: watching it back. */
type Part = 'opening' | 'playing' | 'bowing' | 'closing' | 'film';
interface Show {
  readonly play: Play;
  readonly stage: Stage;
  readonly view: View;
  readonly director: Director | null;
  readonly critic: Critic;
  readonly film: Film;
  part: Part;
  /** Seconds since this part began. */
  since: number;
  filmed: boolean;
}
let show: Show | null = null;
/** The last whole show, for watching again. */
let kept: { play: Play; film: Film; roses: number } | null = null;
/** Which puppet each finger has, and where it has it. */
const hands = new Map<number, { id: Id; dx: number; dy: number; x: number; y: number; moved: boolean; from: Element }>();
/** Which arrow keys are down, and for whom. */
const arrows = new Set<string>();
let steered: Id | null = null;
let nudged = '';
/** A pointer has already done what the click after it would do. */
let handled = false;
/** Seconds until the prompt book is itself again. */
let aside = 0;

// ---- The foyer ----

const POSTERS: Readonly<Record<string, readonly { id: Id; x: number; flip?: boolean; up?: number }[]>> = {
  dinner: [{ id: 'granny', x: 88 }, { id: 'pudding', x: 182 }, { id: 'snowman', x: 290, flip: true }],
  star: [{ id: 'pip', x: 84 }, { id: 'star', x: 186, up: 30 }, { id: 'moon', x: 286, flip: true, up: 62 }],
  nutcracker: [{ id: 'clara', x: 66 }, { id: 'nutcracker', x: 160 }, { id: 'mouse', x: 300, flip: true }],
  roof: [{ id: 'reindeer', x: 76, up: 62 }, { id: 'santa', x: 222 }, { id: 'cat', x: 312, flip: true }],
  goose: [{ id: 'goose', x: 190 }],
  empty: [{ id: 'slipper', x: 196 }],
};
const posterView = new View(document.createElement('canvas'), new Stage());

function drawFoyer(): void {
  const list = find('#bills');
  list.replaceChildren();
  for (const play of [...PLAYS, EMPTY]) {
    const open = isOpen(roses, play.id);
    const item = document.createElement('li');
    const bill = document.createElement('button');
    bill.type = 'button';
    bill.className = 'bill';
    bill.id = `bill-${play.id}`;
    bill.disabled = !open;
    const picture = document.createElement('canvas');
    picture.width = 380;
    picture.height = 270;
    picture.setAttribute('aria-hidden', 'true');
    const cast = POSTERS[play.id]!;
    if (cast.length) posterView.portrait(picture, cast, cast.length === 1 ? 1.75 : 1.12);
    const title = document.createElement('strong');
    title.textContent = play.title;
    const boast = document.createElement('span');
    boast.textContent = open ? play.boast : 'Opens once the other four have been put on.';
    bill.append(title, picture, boast);
    const count = roses[play.id];
    if (count) {
      const stamp = document.createElement('em');
      stamp.textContent = count === MOST_ROSES ? `All ${count} roses` : `${count} of ${MOST_ROSES} roses`;
      bill.append(stamp);
    }
    bill.addEventListener('click', () => {
      sound.wake();
      openShow(play);
    });
    item.append(bill);
    list.append(item);
  }
}

function toFoyer(focus?: string): void {
  hands.clear();
  letGoOfKeys();
  show = null;
  drawFoyer();
  theatre.hidden = true;
  foyer.hidden = false;
  document.body.dataset.scene = 'foyer';
  sound.play(false, 'amber', false);
  (focus ? document.querySelector<HTMLElement>(`#bill-${focus}`) : null)?.focus();
}

// ---- A show ----

function openShow(play: Play, film?: Film): void {
  if (paper.open) paper.close('stay');
  hands.clear();
  letGoOfKeys();
  const stage = new Stage();
  stage.set = film?.set ?? play.set;
  stage.light = film?.light ?? play.light;
  const view = new View(canvas, stage);
  show = {
    play,
    stage,
    view,
    director: !film && play.lines.length ? new Director(play, stage) : null,
    critic: new Critic(),
    film: film ?? new Film(stage.set, stage.light),
    part: 'opening',
    since: 0,
    filmed: !!film,
  };
  foyer.hidden = true;
  theatre.hidden = false;
  aside = 0;
  film?.rewind();
  document.body.dataset.scene = film ? 'film' : play === EMPTY ? 'empty' : 'play';
  canvas.width = 0;
  view.resize();
  view.strike();
  drawCast(play);
  drawLamps();
  sceneryButton.hidden = play !== EMPTY || !!film;
  curtainButton.textContent = film ? 'Leave the stalls' : play === EMPTY ? 'Back to the foyer' : 'Bring down the curtain';
  tell(play.title, play === EMPTY && !film ? 'Drag puppets on from below. Tap them, shake them, drop them.' : '');
  sound.curtain();
  scrollTo(0, 0);
  curtainButton.focus({ preventScroll: true });
}

function tell(words: string | readonly string[], what: string): void {
  say.replaceChildren(
    ...(typeof words === 'string' ? [words] : words).map((text) => {
      const line = document.createElement('span');
      line.textContent = `${text} `;
      return line;
    }),
  );
  say.classList.toggle('title', typeof words === 'string');
  direction.textContent = what;
  fit();
}

/** Set in smaller type when the page is too small for the words. */
function fit(): void {
  const book = find<HTMLElement>('#book');
  let size = 1;
  do book.style.setProperty('--fit', String(size));
  while (book.scrollHeight > book.clientHeight + 1 && (size -= 0.05) > 0.6);
}

function drawCast(play: Play): void {
  castList.replaceChildren();
  const ids = IDS.filter((id) => id in play.cast);
  castList.classList.toggle('many', ids.length > 5);
  castList.classList.toggle('four', ids.length === 4);
  castList.style.setProperty('--across', String(Math.min(7, ids.length)));
  for (const id of ids) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.puppet = id;
    const picture = document.createElement('canvas');
    picture.width = 132;
    picture.height = 132;
    picture.setAttribute('aria-hidden', 'true');
    const scale = Math.min(0.95, 118 / kindOf(id).tall);
    show!.view.portrait(picture, [{ id, x: id === 'santa' ? 76 : id === 'moon' ? 84 : id === 'mouse' ? 72 : 64 }], id === 'reindeer' || id === 'snowman' || id === 'nutcracker' ? scale * 0.94 : scale);
    const name = document.createElement('span');
    name.textContent = kindOf(id).name;
    button.append(picture, name);
    button.addEventListener('pointerdown', (event) => {
      if (event.button === 0) take(event, id, button);
    });
    button.addEventListener('click', (event) => {
      if (!isRepeat(event)) poke(id);
    });
    button.addEventListener('blur', letGoOfKeys);
    castList.append(button);
  }
  markCast();
}

let marked = '';
function markCast(): void {
  if (!show) return;
  const { stage } = show;
  const now = IDS.map((id) => (stage.get(id).on ? 1 : 0)).join('');
  if (now === marked && castList.querySelector('[data-on]')) return;
  marked = now;
  for (const button of castList.querySelectorAll<HTMLElement>('[data-puppet]')) {
    const id = button.dataset.puppet as Id;
    const { on } = stage.get(id);
    button.dataset.on = String(on);
    button.setAttribute('aria-label', `${PUPPETS[id].name}, ${on ? 'on the stage' : 'in the wings'}`);
  }
}

function drawLamps(): void {
  for (const button of document.querySelectorAll<HTMLElement>('[data-light]')) button.setAttribute('aria-pressed', String(button.dataset.light === show?.stage.light));
}

/** Whether the puppeteer can do anything at the moment. */
const live = (): boolean => !!show && !show.filmed && show.part === 'playing' && !paper.open;
const mine = (id: Id): boolean => !!show && id in show.play.cast;

/** Whether this click is the end of a press that has been dealt with. */
function isRepeat(event: MouseEvent): boolean {
  const repeat = handled && event.detail > 0;
  handled = false;
  return repeat;
}

/** On it comes, or if it is on, it acts. */
function poke(id: Id): void {
  if (!show || !live()) return;
  sound.wake();
  if (show.stage.get(id).on) show.stage.act(id);
  else show.stage.enter(id, show.play.cast[id] ?? WIDE / 2, 190);
}

// ---- Hands ----

function take(event: PointerEvent, id: Id, from: Element): void {
  if (!show || !live() || [...hands.values()].some((hand) => hand.id === id)) return;
  sound.wake();
  handled = from !== canvas;
  const at = show.view.at(event.clientX, event.clientY);
  const actor = show.stage.get(id);
  // From the bench it is held by its middle, and from the stage by wherever it was taken.
  const grip = from === canvas ? { dx: actor.x - at.x, dy: actor.y - at.y } : { dx: 0, dy: kindOf(id).tall / 2 };
  hands.set(event.pointerId, { id, ...grip, x: event.clientX, y: event.clientY, moved: false, from });
  try {
    from.setPointerCapture(event.pointerId);
  } catch {
    // It has already been lifted.
  }
}

function drag(event: PointerEvent): void {
  const hand = hands.get(event.pointerId);
  if (!hand || !show) return;
  if (!live()) return drop(event);
  const already = hand.moved;
  hand.moved ||= Math.hypot(event.clientX - hand.x, event.clientY - hand.y) > SLIP;
  if (!hand.moved) return;
  // The play has taken them out of this hand, and they are not to be pulled back.
  if (already && !show.stage.get(hand.id).held) return void hands.delete(event.pointerId);
  const { x, y } = show.view.at(event.clientX, event.clientY);
  show.stage.hold(hand.id, { x: x + hand.dx, y: y + hand.dy });
}

function drop(event: PointerEvent): void {
  const hand = hands.get(event.pointerId);
  if (!hand) return;
  hands.delete(event.pointerId);
  if (hand.moved && show) show.stage.letGo(hand.id, show.view.at(event.clientX, event.clientY).y > TALL + 10);
  else if (event.type === 'pointerup') poke(hand.id);
}

canvas.addEventListener('pointerdown', (event) => {
  if (event.button !== 0 || !show) return;
  sound.wake();
  const at = show.view.at(event.clientX, event.clientY);
  const spare = event.pointerType === 'touch' ? 16 : 4;
  const id = show.view.who(at, spare);
  if (id && live()) {
    if (mine(id)) return take(event, id, canvas);
    if (id === 'goose') {
      show.stage.act('goose', true);
      direction.textContent = 'The goose does not take direction.';
      aside = 2.2;
      return;
    }
    return show.stage.act(id, true);
  }
  if (live() && show.view.audience.shush(at.x, at.y)) show.critic.shush();
});
for (const type of ['pointermove', 'pointerup', 'pointercancel'] as const) addEventListener(type, (event) => (type === 'pointermove' ? drag(event) : drop(event)));
addEventListener('lostpointercapture', (event) => drop(event));

// ---- Keys and buttons ----

const ARROWS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
function letGoOfKeys(): void {
  arrows.clear();
  if (steered) show?.stage.steer(steered, 0, 0);
  steered = null;
}
function steerByKeys(): void {
  if (!steered || !show) return;
  const has = (key: string): number => (arrows.has(key) ? 1 : 0);
  // The last key pressed wins, so that a dance is a matter of alternating.
  const across = nudged === 'ArrowLeft' && has('ArrowLeft') ? -1 : nudged === 'ArrowRight' && has('ArrowRight') ? 1 : has('ArrowRight') - has('ArrowLeft');
  show.stage.steer(steered, across, has('ArrowDown') - has('ArrowUp'));
}
addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.key.toLowerCase() === 'm' && !event.repeat) return toggleSound();
  // A key held down does one thing, and not the next one as well.
  if (event.repeat && ['Enter', ' ', 'Escape'].includes(event.key)) return event.preventDefault();
  if (event.key === 'Escape' && show && !paper.open) {
    event.preventDefault();
    return leave();
  }
  if (event.key.toLowerCase() === 's' && live()) {
    show!.view.audience.shushAnybody();
    return show!.critic.shush();
  }
  const id = (document.activeElement as HTMLElement | null)?.dataset.puppet as Id | undefined;
  if (!id) return;
  if (!ARROWS.includes(event.key)) return;
  event.preventDefault();
  if (!live() || event.repeat) return;
  if (!show!.stage.get(id).on) return poke(id);
  arrows.add(event.key);
  steered = id;
  nudged = event.key;
  steerByKeys();
});
addEventListener('keyup', (event) => {
  if (!arrows.delete(event.key)) return;
  steerByKeys();
  if (!arrows.size) steered = null;
});
addEventListener('blur', letGoOfKeys);

/** On the way down, because a second finger never makes a click. */
function onPress(button: HTMLElement, press: () => void): void {
  const now = (): void => {
    sound.wake();
    if (live()) press();
  };
  button.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    handled = true;
    now();
  });
  button.addEventListener('click', (event) => {
    if (!isRepeat(event)) now();
  });
}
for (const light of LIGHTS) onPress(find(`[data-light=${light}]`), () => show!.stage.shine(light));
for (const noise of NOISES) onPress(find(`[data-noise=${noise}]`), () => show!.stage.makeNoise(noise));

function toggleSound(): void {
  const on = sound.toggle();
  save(MUTED_AS, on ? '0' : '1');
  find('#sound').setAttribute('aria-pressed', String(on));
}
find('#sound').setAttribute('aria-pressed', String(sound.audible));
find('#sound').addEventListener('click', toggleSound);

function leave(): void {
  if (!show) return;
  const { play, filmed, part } = show;
  // Once it is over, this is only a quicker way to the reviews.
  if (kept && (filmed || part === 'bowing' || part === 'closing')) return showPaper();
  toFoyer(play.id);
}
curtainButton.addEventListener('click', leave);
sceneryButton.addEventListener('click', () => {
  if (!live()) return;
  const { stage, view } = show!;
  stage.set = SETS[(SETS.indexOf(stage.set) + 1) % SETS.length]!;
  stage.grown = stage.set === 'ballroom';
  view.strike();
  sound.curtain();
});

// ---- The reviews ----

let notice: ReturnType<typeof review> | null = null;
function showPaper(): void {
  if (!kept || !notice) return;
  const { play, roses: count } = kept;
  letGoOfKeys();
  hands.clear();
  find('#headline').textContent = notice.headline;
  find('#notice').textContent = play.title;
  find('#column').replaceChildren(
    ...[...notice.body, ...(notice.advice ? [notice.advice] : [])].map((text) => {
      const line = document.createElement('p');
      line.textContent = text;
      return line;
    }),
  );
  find('#tally').textContent = count === MOST_ROSES ? `All ${count} roses. There are none left in town.` : `${count} of ${MOST_ROSES} roses thrown.`;
  const next = nextPlay(play);
  const button = find<HTMLButtonElement>('#next');
  button.hidden = !next;
  if (next) button.textContent = `Next: ${next.title}`;
  if (!paper.open) paper.showModal();
}

/** The first that has not been put on, looking from this one onwards. */
function nextPlay(after: Play): Play | null {
  const from = PLAYS.indexOf(after) + 1;
  return [...PLAYS.slice(from), ...PLAYS.slice(0, from)].find(({ id }) => !roses[id] && isOpen(roses, id)) ?? null;
}
find('#next').addEventListener('click', () => {
  const next = kept && nextPlay(kept.play);
  if (next) openShow(next);
});
find('#again').addEventListener('click', () => {
  if (kept) openShow(kept.play);
});
find('#watch').addEventListener('click', () => {
  if (kept) openShow(kept.play, kept.film);
});
paper.addEventListener('close', () => {
  if (paper.returnValue !== 'stay') toFoyer(kept?.play.id);
  paper.returnValue = '';
});

// ---- Every frame ----

/** What can be seen and heard of something that happened. */
function perform(what: Happening): void {
  const { view, stage } = show!;
  switch (what.type) {
    case 'act': return sound.voice(what.id);
    case 'bite': return sound.voice('goose');
    case 'thump':
    case 'bump': return sound.knock(what.type === 'thump');
    case 'strain': return sound.voice(what.id);
    case 'noise':
      if (what.noise === 'thunder') view.thunder();
      return sound.noise(what.noise);
    case 'light':
      stage.light = what.light;
      return drawLamps();
    case 'grow':
      stage.grown = true;
      return;
    default:
  }
}

function react(reaction: Reaction): void {
  show!.view.audience.react(reaction);
  sound.react(reaction);
}

let hinted = '';
function point(hint: Hint | null): void {
  const { view, stage } = show!;
  view.pointer = null;
  if (hint?.to) view.pointer = hint.to;
  else if (hint?.puppet && stage.get(hint.puppet).on) view.pointer = middle(stage.get(hint.puppet));
  const now = JSON.stringify([hint?.puppet, hint?.light, hint?.noise]);
  if (now === hinted) return;
  hinted = now;
  for (const button of document.querySelectorAll<HTMLElement>('#bench [data-puppet], #bench [data-light], #bench [data-noise]')) {
    const { puppet, light, noise } = button.dataset;
    button.classList.toggle('wanted', !!hint && ((!!puppet && puppet === hint.puppet) || (!!light && light === hint.light) || (!!noise && noise === hint.noise)));
  }
}

function begin(part: Part): void {
  show!.part = part;
  show!.since = 0;
}

function advance(seconds: number): void {
  const now = show!;
  const { stage, view, director, critic, film, play } = now;
  now.since += seconds;
  const shots: Shot[] = [];

  if (now.part === 'opening') {
    view.curtain = Math.max(0, 1 - Math.max(0, now.since - 0.7) / CURTAIN);
    if (view.curtain === 0) begin(now.filmed ? 'film' : 'playing');
  } else if (now.part === 'film') {
    film.pose(now.since, stage);
    for (const actor of stage.actors.values()) actor.acting = Math.max(0, actor.acting - seconds);
    for (const shot of film.upTo(now.since)) {
      if (shot.show === 'line') tell(shot.line.say, '');
      else if (shot.show === 'react') react(shot.react);
      else if (shot.show === 'end') theEnd(shot.roses);
      else {
        if (shot.what.type === 'act') stage.get(shot.what.id).acting = ACT;
        perform(shot.what);
      }
    }
    if (now.since > film.seconds) begin('closing');
  } else if (now.part === 'closing') {
    view.curtain = Math.min(1, now.since / CURTAIN);
    if (now.since > CURTAIN + 0.5) showPaper();
  } else {
    if (steered) steerByKeys();
    stage.tick(seconds);
    const happenings = stage.take();
    for (const what of happenings) {
      perform(what);
      shots.push({ show: 'happening', what });
    }
    if (aside > 0) {
      aside -= seconds;
      if (aside <= 0 && now.part === 'playing') direction.textContent = director?.line?.stage ?? '';
    }
    if (now.part === 'playing') {
      const mood = critic.watch(seconds, happenings, (what) => !!director?.asked(what));
      if (mood) {
        react(mood);
        shots.push({ show: 'react', react: mood });
      }
      for (const news of director?.tick(seconds, happenings) ?? []) {
        if (news.type === 'line') {
          tell(news.line.say, news.line.stage);
          shots.push({ show: 'line', line: news.line, number: news.number });
        } else if (news.type === 'met') {
          react(news.react);
          shots.push({ show: 'react', react: news.react });
        } else shots.push(...bow());
      }
    } else if (now.since > BOWS) begin('closing');
    if (play !== EMPTY) film.record(seconds, stage, shots);
    markCast();
    point(now.part === 'playing' ? (director?.hint() ?? null) : null);
  }
  view.advance(seconds);
}

/** Everybody back on, roses, and it is in the papers. */
function bow(): Shot[] {
  const { play, stage, critic, film } = show!;
  hands.clear();
  letGoOfKeys();
  begin('bowing');
  stage.calmDown();
  const everybody = IDS.filter((id) => stage.get(id).came && !kindOf(id).prop);
  for (const id of IDS) if (kindOf(id).prop) stage.remove(id);
  everybody.forEach((id, i) => stage.enter(id, WIDE * ((i + 0.7) / (everybody.length + 0.4)), 210));
  stage.shine('amber');
  kept = { play, film, roses: critic.roses };
  notice = review(play, critic);
  if (critic.roses > (roses[play.id] ?? 0)) roses = { ...roses, [play.id]: critic.roses };
  save(ROSES_AS, JSON.stringify(roses));
  theEnd(critic.roses);
  return [{ show: 'end', roses: critic.roses }];
}

function theEnd(count: number): void {
  show!.view.audience.throwRoses(count);
  tell('The End', '');
  react('cheer');
}

let previous = performance.now();
let bowed = false;
function frame(time: number): void {
  requestAnimationFrame(frame);
  const seconds = Math.min(0.1, Math.max(0, (time - previous) / 1000));
  previous = time;
  if (!show || document.hidden) return;
  if (paper.open) return;
  // In small steps, so that a slow computer has the same goose.
  for (let left = seconds; left > 1e-6 && !paper.open && show; left -= 1 / 60) advance(Math.min(left, 1 / 60));
  if (!show) return;
  // They all bow once they are in their places.
  if (show.part === 'bowing' && show.since > 2.6 && !bowed) {
    bowed = true;
    for (const id of IDS) if (show.stage.get(id).on) show.stage.act(id, true);
  } else if (show.part !== 'bowing') bowed = false;
  show.view.resize();
  show.view.draw(calm.matches);
  sound.play(show.part !== 'closing', show.stage.light, show.part === 'film' ? show.film.chaseAt(show.since) : show.stage.hunting);
}

addEventListener('resize', fit);
void document.fonts.ready.then(fit);
document.addEventListener('visibilitychange', () => sound.pause(document.hidden));
theatre.style.setProperty('--shape', String(VIEW.wide / VIEW.tall));
drawFoyer();
void document.fonts.load("italic 400 27px 'Old Standard TT'");
requestAnimationFrame(frame);
