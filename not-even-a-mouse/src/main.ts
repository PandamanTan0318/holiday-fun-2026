import { Sound } from './audio';
import { ROOMS } from './rooms';
import { beside, lookouts, parcels, read as readPlan, santa, step, STILL, type Action, type Face, type Room, type State, type Turn } from './rules';
import type { Answer, Question } from './scout';
import { MUTED_AS, open, read, SAVED_AS, together, visited, type Saved } from './store';
import { caughtLine, finished, wayName } from './talk';
import { World } from './world';

const find = <T extends Element = HTMLElement>(what: string): T => document.querySelector<T>(what)!;
const body = document.body;
const floor = find('#floor');
const news = find('#news');
const [waitKey, backKey, againKey, hintKey] = ['#wait', '#back', '#again', '#hint'].map((key) => find<HTMLButtonElement>(key)) as [HTMLButtonElement, HTMLButtonElement, HTMLButtonElement, HTMLButtonElement];
/** The shortest time between steps while a key is held, in milliseconds. */
const PACE = 175;
const SWIPE = 26;

const store = {
  get(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string): void {
    try {
      localStorage.setItem(key, value);
    } catch {
      // Private windows forget, and that is fine.
    }
  },
};

const icon = {
  hole: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#ffcf66" d="M3 21V12a9 9 0 0 1 18 0v9z"/><path fill="#2b1a35" d="M7 21v-8a5 5 0 0 1 10 0v8z"/></svg>',
  cheese: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#ffcf66" d="M2 13 17 4q5 3 5 9z"/><path fill="#f0b13f" d="M2 13h20v7H2z"/><circle cx="8" cy="16.5" r="1.8" fill="#c98624"/><circle cx="16" cy="17" r="1.4" fill="#c98624"/></svg>',
  feet: '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="#f3a5b0"><ellipse cx="8" cy="9" rx="3.2" ry="4.4"/><circle cx="4.5" cy="3.8" r="1.5"/><circle cx="8" cy="2.7" r="1.5"/><circle cx="11.5" cy="3.8" r="1.5"/><ellipse cx="16" cy="19" rx="3.2" ry="4.4"/><circle cx="12.5" cy="13.8" r="1.5"/><circle cx="16" cy="12.7" r="1.5"/><circle cx="19.5" cy="13.8" r="1.5"/></g></svg>',
  star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#ffcf66" d="m12 2 3 6.7 7.2.8-5.4 4.9 1.5 7.200L12 18l-6.3 3.6 1.5-7.200L1.8 9.5 9 8.700z"/></svg>',
};

let saved: Saved = read(store.get(SAVED_AS));
const sound = new Sound(store.get(MUTED_AS) !== 'yes');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let world: World | null = null;

/** The room we are in, and every state it has been in since we came. */
let number = -1;
let room: Room | null = null;
let past: State[] = [];
let timesCaught = 0;

const now = (): State => past.at(-1)!;
const place = () => ROOMS[number]!;

// The front of the house.

const doors = ROOMS.map((_, i) => {
  const item = document.createElement('li');
  const button = document.createElement('button');
  button.type = 'button';
  button.addEventListener('click', () => enter(i));
  item.append(button);
  find('#rooms').append(item);
  return button;
});
/** The room to go to from the front door: the first that isn't done. */
const upNext = (): number => {
  const next = ROOMS.findIndex(({ id }) => !saved[id]);
  return next < 0 ? 0 : next;
};

function showHouse(): void {
  ROOMS.forEach(({ id, name, best }, i) => {
    const button = doors[i]!;
    const visit = saved[id];
    const isOpen = open(saved, i);
    button.disabled = !isOpen;
    button.innerHTML = `<span class="label"><span>${isOpen ? name : 'Not yet'}</span><span class="marks">${visit?.cheese ? icon.cheese : ''}${visit && visit.steps <= best ? icon.star : ''}</span></span>`;
    const deeds = !visit ? (isOpen ? 'Not done yet' : 'Not open yet') : `Done in ${visit.steps} steps${visit.steps <= best ? ', which is as few as can be' : ''}${visit.cheese ? ', and the cheese found' : ''}`;
    button.setAttribute('aria-label', `${name}. ${deeds}.`);
  });
  const done = ROOMS.filter(({ id }) => saved[id]).length;
  const cheese = ROOMS.filter(({ id }) => saved[id]?.cheese).length;
  const quick = ROOMS.filter(({ id, best }) => (saved[id]?.steps ?? Infinity) <= best).length;
  const all = done === ROOMS.length;
  find('#tally').hidden = done === 0;
  find('#tally').textContent = all
    ? cheese === done && quick === done
      ? 'Every room, every cheese, and not a step wasted. Go to bed, you marvellous mouse.'
      : `Every mouse has a present. ${cheese} of ${ROOMS.length} cheeses found, and ${quick} of ${ROOMS.length} rooms done in the fewest steps.`
    : `${done} of ${ROOMS.length} rooms done.`;
  find('#begin').textContent = done === 0 ? 'Start in the attic' : all ? 'Go round again' : `Next: ${ROOMS[upNext()]!.name}`;
  photograph();
}

const photos = new Map<string, string>();
let film: number[] = [];
/** Take a picture of one room at a time, so that the page never stops. */
function photograph(): void {
  film = ROOMS.flatMap((_, i) => (open(saved, i) ? [i] : []));
  requestAnimationFrame(snap);
}
function snap(): void {
  if (body.dataset.view !== 'house' || !world) return;
  const next = film.shift();
  if (next === undefined) return void (body.dataset.pictures = 'done');
  const { id, plan, look } = ROOMS[next]!;
  const lit = saved[id] !== undefined;
  const key = `${id} ${lit}`;
  let photo = photos.get(key);
  if (!photo) {
    photo = world.portrait(plan, readPlan(plan), look, lit, 390, 241);
    photos.set(key, photo);
  }
  doors[next]!.style.backgroundImage = `url(${photo})`;
  requestAnimationFrame(snap);
}

function goHouse(): void {
  const from = number;
  body.dataset.view = 'house';
  find('#house').hidden = false;
  find('#room').hidden = true;
  find('#leave').hidden = true;
  number = -1;
  room = null;
  asked++;
  letGo();
  document.title = 'Not Even a Mouse';
  showHouse();
  (doors[from] ?? find('#title h1')).focus();
}

// Inside a room.

function enter(which: number): void {
  if (!world || !open(saved, which)) return;
  sound.wake();
  number = which;
  const { plan, look, name, line } = place();
  room = readPlan(plan);
  body.dataset.view = 'room';
  find('#house').hidden = true;
  find('#room').hidden = false;
  find('#leave').hidden = false;
  document.title = `${name} · Not Even a Mouse`;
  find('#name').textContent = name;
  find('#line').textContent = line;
  scrollTo(0, 0);
  world.open(plan, room, look);
  timesCaught = 0;
  begin();
  measure();
  floor.focus({ preventScroll: true });
}

/** Whether the news is only a hint, which a step makes old. */
let hinted = false;

function begin(): void {
  past = [room!.start];
  asked++;
  world!.show(now());
  tell(place().tip);
  refresh();
}

function tell(text: string, loud = false): void {
  // The same words again are still news.
  if (news.textContent === text) news.textContent = '';
  news.textContent = text;
  news.classList.toggle('loud', loud);
}

/** Bring the counts and the keys up to date. */
function refresh(): void {
  const state = now();
  const { doors: holes, cheese } = room!;
  const given = holes.filter((_, i) => state.given & (1 << i)).length;
  const steps = past.length - 1;
  const visit = saved[place().id];
  hinted = false;
  find('#todo').innerHTML =
    `<li>${icon.hole}<span><span class="unseen">Presents given: </span>${given} of ${holes.length}</span></li>` +
    (cheese === null ? '' : `<li>${icon.cheese}<span>${state.cheese ? 'Cheese!' : 'Cheese<span class="more">, if you like</span>'}</span></li>`) +
    `<li>${icon.feet}<span>${steps} ${steps === 1 ? 'step' : 'steps'}${visit ? `<span class="more">, best ${visit.steps}</span>` : ''}</span></li>`;
  const over = state.won;
  // Focus must not be lost along with the key it was on.
  const focused = find('#keys').contains(document.activeElement) || find('#after').contains(document.activeElement);
  find('#keys').hidden = over;
  find('#after').hidden = !over;
  enable(backKey, past.length > 1);
  enable(againKey, past.length > 1);
  enable(waitKey, !state.caught);
  enable(hintKey, !state.caught);
  backKey.classList.toggle('now', state.caught !== null);
  if (over) {
    const next = following();
    find('#next').textContent = next === null ? 'See the whole house' : `Next: ${ROOMS[next]!.name}`;
    find('#next').focus();
  } else if (focused && !find('#keys').contains(document.activeElement)) floor.focus({ preventScroll: true });
}
const enable = (key: HTMLButtonElement, on: boolean): void => key.setAttribute('aria-disabled', String(!on));

function act(action: Action): void {
  if (!room || !world || now().won) return;
  if (now().caught) {
    tell('Too late for that. Take it back, and try something else.', true);
    return;
  }
  const before = now();
  const turn = step(room, before, action);
  if (!turn) {
    if (action !== STILL) world.bump(action);
    sound.bump();
    murmur('Something is in the way.');
    return;
  }
  asked++;
  thinking = false;
  if (hinted) tell('');
  past.push(turn.state);
  world.show(turn.state, turn, action === STILL ? null : action);
  if (action === STILL) sound.still();
  else sound.tiptoe(number, past.length - 1);
  hear(turn, before);
  const { state } = turn;

  if (state.caught) {
    world.caught(state);
    sound.caught(state.caught.by);
    tell(caughtLine(state.caught, timesCaught++), true);
    navigator.vibrate?.(60);
  } else if (state.won) {
    const steps = past.length - 1;
    const visit = saved[place().id];
    // Another tab may have been busy in the meantime.
    saved = visited(together(saved, read(store.get(SAVED_AS))), place().id, { steps, cheese: state.cheese });
    store.set(SAVED_AS, JSON.stringify(saved));
    world.finish();
    sound.home();
    tell(ending(finished(steps, place().best, state.cheese, visit?.steps ?? null)), true);
  } else if (state.given !== before.given) {
    const door = room.doors.findIndex((_, i) => (state.given ^ before.given) & (1 << i));
    const left = state.given !== (1 << room.doors.length) - 1;
    tell(place().thanks[door]! + (left ? '' : ' That’s everybody. Home!'));
  } else if (state.cheese !== before.cheese) {
    tell('Cheese. You eat the lot, standing up.');
  } else murmur(progress(turn, action, before));
  refresh();
}

/** A step, for those who can't see it. */
function progress({ state, noise }: Turn, action: Action, before: State): string {
  const woken = state.cats.some(({ after }, i) => after !== null && before.cats[i]!.after === null);
  const slept = state.cats.some(({ after }, i) => after === null && before.cats[i]!.after !== null);
  return [action === STILL ? 'Still.' : `${capital(wayName(action))}.`, noise === null ? '' : 'A noise!', woken ? 'A cat wakes up.' : '', slept ? 'A cat goes back to sleep.' : ''].join(' ').trim();
}
const capital = (word: string): string => word.charAt(0).toUpperCase() + word.slice(1);
function murmur(text: string): void {
  find('#around').textContent = find('#around').textContent === text ? `${text}\u00a0` : text;
}

function ending(line: string): string {
  return number === ROOMS.length - 1 && ROOMS.every(({ id }) => saved[id]) ? `${line} That’s every mouse in the house. Merry Christmas.` : line;
}

/** Everything a turn sounds like. */
function hear({ state, noise, pushed }: Turn, before: State): void {
  if (noise !== null && pushed === null) sound.creak();
  if (pushed !== null) {
    const [from, to] = [before.baubles[pushed]!, state.baubles[pushed]!];
    const { wide } = room!;
    sound.clink(Math.abs((from % wide) - (to % wide)) + Math.abs(Math.floor(from / wide) - Math.floor(to / wide)));
  }
  if (!state.caught && state.cats.some(({ after }, i) => after !== null && before.cats[i]!.after === null)) sound.meow();
  if (state.given !== before.given) sound.given();
  if (state.cheese !== before.cheese) sound.munch();
}

function takeBack(): void {
  if (!room || past.length < 2 || now().won) return;
  asked++;
  const wasCaught = now().caught !== null;
  past.pop();
  world!.show(now());
  sound.back();
  tell(wasCaught ? 'It never happened. Now, where were you?' : 'One step back.');
  refresh();
}

function startAgain(): void {
  if (!room || past.length < 2) return;
  sound.back();
  begin();
}

/** Where to go from here: the room after this one, or else one that still needs doing. */
function following(): number | null {
  if (number + 1 < ROOMS.length && open(saved, number + 1)) return number + 1;
  return ROOMS.every(({ id }) => saved[id]) ? null : upNext();
}

function nextRoom(): void {
  const next = following();
  if (next === null) goHouse();
  else enter(next);
}

// Asking the way.

let scout: Worker | null = null;
let thinking = false;
/** Counts up whenever things change, so that an old answer can be told from a new one. */
let asked = 0;

function askTheWay(): void {
  if (!room || now().won || now().caught) return;
  tell('Have a think…');
  thinking = true;
  hinted = true;
  const id = ++asked;
  const question: Question = { id, room: number, state: now() };
  if (!scout) {
    scout = new Worker(new URL('./scout.ts', import.meta.url), { type: 'module' });
    scout.addEventListener('message', ({ data }: MessageEvent<Answer>) => showTheWay(data));
    scout.addEventListener('error', () => {
      scout = null;
      if (!thinking || !room) return;
      thinking = false;
      tell('No idea, sorry. It’s very dark.');
    });
  }
  scout.postMessage(question);
}

function showTheWay({ id, next }: Answer): void {
  if (id !== asked || !room) return;
  thinking = false;
  if (next === undefined) tell('It’s too far to see from here.');
  else if (next === null) tell('There’s no way to finish from here. Take a few steps back.');
  else if (next === STILL) tell('Keep still for a moment.');
  else {
    tell(`Go ${wayName(next)}.`);
    world!.point(beside(room, now().mouse, next as Face));
  }
  hinted = true;
}

// What is around the mouse, in words.

function lookAround(): void {
  if (!room) return;
  const state = now();
  const { mouse } = state;
  const { wide, tall } = room;
  const where = (at: number): string => {
    const x = (at % wide) - (mouse % wide);
    const y = Math.floor(at / wide) - Math.floor(mouse / wide);
    const parts = [y && `${Math.abs(y)} ${y < 0 ? 'up' : 'down'}`, x && `${Math.abs(x)} ${x < 0 ? 'left' : 'right'}`].filter(Boolean);
    return parts.length ? parts.join(' and ') : 'right here';
  };
  const seen = new Set(lookouts(room, state).flatMap((one) => one.seen));
  const free = ([0, 1, 2, 3] as const).filter((face) => {
    return step(room!, state, face) !== null;
  });
  const him = santa(room, state);
  const list = [
    `The room is ${wide} across and ${tall} down.`,
    free.length ? `You can go ${free.map((face) => wayName(face) + (room!.slipper[beside(room!, mouse, face)] ? ', into a slipper' : seen.has(beside(room!, mouse, face)) ? ', into somebody’s sight' : '') + (room!.creaky[beside(room!, mouse, face)] ? ', onto a creaky board' : '')).join('; ')}.` : 'There is no way to go.',
    ...room.doors.map((at, i) => `Mouse hole ${where(at)}, ${state.given & (1 << i) ? 'done' : 'waiting'}.`),
    `Home ${where(room.home)}.`,
    ...(room.cheese !== null && !state.cheese ? [`Cheese ${where(room.cheese)}.`] : []),
    ...state.cats.map(({ at, face, after }) => `Cat ${where(at)}, ${after === null ? 'asleep' : `awake and looking ${wayName(face)}`}.`),
    ...state.children.map(({ at, face }) => `Child with a torch ${where(at)}, looking ${wayName(face)}.`),
    ...state.sweepers.map(({ at, face }) => `Hoover ${where(at)}, going ${wayName(face)}.`),
    ...(him ? [`Father Christmas ${where(him.at)}, facing ${wayName(him.face)}.`] : []),
    ...parcels(room, state).map((at) => `Parcel ${where(at)}.`),
    ...state.baubles.map((at) => `Bauble ${where(at)}.`),
    ...room.slipper.flatMap((soft, at) => (soft ? [`Slipper ${where(at)}.`] : [])),
    ...room.creaky.flatMap((loose, at) => (loose ? [`Creaky board ${where(at)}.`] : [])),
  ];
  murmur(list.join(' '));
}

// Keys, fingers and buttons.

const KEYS: Readonly<Record<string, Action>> = {
  ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3, KeyW: 0, KeyD: 1, KeyS: 2, KeyA: 3,
};
let lastStep = 0;

addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  body.dataset.keys = '';
  // A key held down since the last room should not press the button that has just appeared.
  if (event.repeat && (event.code === 'Enter' || event.code === 'Space')) {
    event.preventDefault();
    return;
  }
  // What is printed on the key, or where it is if that isn't one of our letters.
  const printed = event.key.toLowerCase();
  const letter = /^[a-z]$/.test(printed) ? printed : event.code.replace('Key', '').toLowerCase();
  if (letter === 'm') return void (event.repeat || toggleSound());
  if (!room) return;
  const action = 'zrhl'.includes(letter) ? undefined : KEYS[event.code];
  if (action !== undefined) {
    event.preventDefault();
    sound.wake();
    if (event.repeat && (now().caught || event.timeStamp - lastStep < PACE)) return;
    lastStep = event.timeStamp;
    // Space should keep still after this, and not press the last key again.
    if (!now().won) floor.focus({ preventScroll: true });
    return act(action);
  }
  if (letter === 'z' || event.code === 'Backspace') {
    event.preventDefault();
    if (event.repeat && event.timeStamp - lastStep < PACE / 2) return;
    lastStep = event.timeStamp;
    return takeBack();
  }
  if (event.repeat) return;
  if (event.code === 'Space' && !(event.target instanceof HTMLButtonElement || event.target instanceof HTMLAnchorElement)) {
    event.preventDefault();
    if (now().won) nextRoom();
    else act(STILL);
  } else if (letter === 'r') startAgain();
  else if (letter === 'h') askTheWay();
  else if (letter === 'l') lookAround();
  else if (event.code === 'Escape') goHouse();
});

const towards = (across: number, down: number): Face => (Math.abs(across) > Math.abs(down) ? (across > 0 ? 1 : 3) : down > 0 ? 2 : 0);

let finger: { id: number; x: number; y: number; stepped: boolean } | null = null;
const letGo = (): void => void (finger = null);

floor.addEventListener('pointerdown', (event) => {
  delete body.dataset.keys;
  if (finger || event.button !== 0) return;
  sound.wake();
  finger = { id: event.pointerId, x: event.clientX, y: event.clientY, stepped: false };
  floor.setPointerCapture(event.pointerId);
});
floor.addEventListener('pointermove', (event) => {
  if (!finger || event.pointerId !== finger.id || event.pointerType === 'mouse' || !room || now().caught) return;
  const [x, y] = [event.clientX - finger.x, event.clientY - finger.y];
  if (Math.max(Math.abs(x), Math.abs(y)) < SWIPE * (finger.stepped ? 1.7 : 1) || performance.now() - lastStep < PACE) return;
  // Keep dragging to keep going.
  Object.assign(finger, { x: event.clientX, y: event.clientY, stepped: true });
  lastStep = performance.now();
  act(towards(x, y));
});
floor.addEventListener('pointerup', (event) => {
  if (!finger || event.pointerId !== finger.id) return;
  const { stepped, x, y } = finger;
  letGo();
  if (stepped) return;
  const [across, down] = [event.clientX - x, event.clientY - y];
  // A flick can be over before the last step is.
  if (event.pointerType !== 'mouse' && Math.max(Math.abs(across), Math.abs(down)) >= SWIPE) {
    lastStep = performance.now();
    act(towards(across, down));
  } else press(event.clientX, event.clientY);
});
floor.addEventListener('pointercancel', (event) => {
  if (event.pointerId === finger?.id) letGo();
});

/** A press on the mouse keeps still, and anywhere else is a step that way. */
function press(x: number, y: number): void {
  if (!world || !room) return;
  const { mouse } = now();
  if (world.pick(x, y) === mouse) return act(STILL);
  const [fromX, fromY] = world.spot(mouse);
  act(towards(x - fromX, y - fromY));
}

const onPress = (key: HTMLElement, then: () => void): void =>
  key.addEventListener('click', (event) => {
    if (key.getAttribute('aria-disabled') === 'true') return;
    sound.wake();
    then();
    // After a press with a finger or a mouse, Space is for keeping still.
    if (event.detail > 0 && find('#keys').contains(key) && room && !now().won) floor.focus({ preventScroll: true });
  });
onPress(waitKey, () => act(STILL));
onPress(backKey, takeBack);
onPress(againKey, startAgain);
onPress(hintKey, askTheWay);
onPress(find('#next'), nextRoom);
onPress(find('#replay'), () => {
  begin();
  floor.focus({ preventScroll: true });
});
onPress(find('#begin'), () => enter(upNext()));
onPress(find('#leave'), goHouse);

function toggleSound(): void {
  sound.set(!sound.on);
  store.set(MUTED_AS, sound.on ? 'no' : 'yes');
  showSound();
}
const showSound = (): void => find('#sound').setAttribute('aria-pressed', String(sound.on));
find('#sound').addEventListener('click', toggleSound);
showSound();

document.addEventListener('visibilitychange', () => {
  if (document.hidden) sound.rest();
  else sound.again();
});
// Coming back with the browser's Back button can find an older page than what was saved since.
addEventListener('pageshow', ({ persisted }) => {
  if (!persisted) return;
  saved = read(store.get(SAVED_AS));
  if (!room) showHouse();
});

function measure(): void {
  if (!world || !room) return;
  const { left, top, right, bottom } = floor.getBoundingClientRect();
  if (right - left > 1 && bottom - top > 1) world.resize(innerWidth, innerHeight, { left, top, right, bottom });
}
new ResizeObserver(measure).observe(floor);
addEventListener('resize', measure);
find('#room').addEventListener('scroll', measure);

let last = 0;
function tick(time: number): void {
  requestAnimationFrame(tick);
  const seconds = Math.min(0.05, (time - last) / 1000);
  last = time;
  if (room) world!.advance(seconds);
}

async function start(): Promise<void> {
  try {
    world = new World(find<HTMLCanvasElement>('#scene'));
  } catch {
    // No WebGL.
    find('#title p').textContent = 'The house needs WebGL, which this browser has turned off.';
    find('#begin').hidden = true;
    find('#front').hidden = true;
    return;
  }
  world.still = calm.matches;
  calm.addEventListener('change', () => (world!.still = calm.matches));
  // The words in the room are painted with it.
  await document.fonts.load('700 20px "Cherry Swash"').catch(() => undefined);
  showHouse();
  requestAnimationFrame(tick);
  body.dataset.ready = '';
}
void start();
