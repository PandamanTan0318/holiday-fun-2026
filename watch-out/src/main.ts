import { Sound } from './audio';
import { type Column, column, COLUMNS, FREE, LATE, MANY, says, verdict, WELCOME } from './brenda';
import { between, Drive, LOOSE, type News, type Reins, type Spot } from './drive';
import { type Lesson, lesson, outing } from './lessons';
import { better, licensed, NEW, readRecord, type Record_, type Result, SAVED_AS, SOUND_AS, STICK_AS } from './store';
import { SEEN, WHERE } from './sights';
import { COURSE, type LessonId, type Light, LIGHTS, MOST_MINORS, SIGHTS } from './syllabus';
import { World } from './world';

const find = <T extends Element = HTMLElement>(selector: string): T => {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Missing ${selector}`);
  return element;
};
/** Storage can be switched off, or full. */
const kept = (key: string): string | null => {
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
    // It is remembered until the page closes.
  }
};

type Going = LessonId | 'free';
const FREE_LIGHT: Light = 'dusk';
/** How far a finger goes for full lock, in CSS pixels. */
const REACH = 64;
/** A press shorter than this, that goes nowhere, is a drop. */
const TAP = 220;

const canvas = find<HTMLCanvasElement>('#world');
const paused = find<HTMLDialogElement>('#paused');
const report = find<HTMLDialogElement>('#report');
const pin = find('#pin');
const stick = find('#stick');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const fingers = matchMedia('(pointer: coarse)');

let record: Record_ = readRecord(kept(SAVED_AS));
let pull = kept(STICK_AS) === 'pull';
const sound = new Sound(kept(SOUND_AS) !== 'off');
const parkedOut = (): Drive => new Drive(World.FRONT, []);

let world: World | undefined;
let drive = parkedOut();
let going: Going | undefined;
let plan: Lesson | undefined;
let waiting = false;
let light: Light = 'afternoon';
let faults: Record<Column, number> = { houses: 0, trees: 0, ground: 0, misses: 0 };
let ending = 0;
/** When it was over, without the bit where they fly off. */
let took: number | undefined;
let pinned: string | undefined;

const driving = (): boolean => document.body.dataset.stage === 'driving';
const running = (): boolean => driving() && !paused.open && !report.open;
const write = (selector: string, text: string): void => {
  const element = find(selector);
  if (element.textContent !== text) element.textContent = text;
};
const clock = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
const minorsIn = (n: number): string => (n === 0 ? 'No minors' : n === 1 ? '1 minor' : `${n} minors`);

/* What Brenda says */
let queue: { text: string; hold: number; step: number | undefined; matters: boolean }[] = [];
/** Whether she is saying something that matters, and for how long she has been. */
let told = false;
let said = 0;
let quiet = 0;
/** What `matters` waits its turn. Anything else is only said if she isn’t talking. */
function speak(text: string, hold = 2.4, matters = false, step?: number): void {
  if (matters || (quiet <= 0 && !queue.length)) queue.push({ text, hold, step, matters });
}
function talk(dt: number): void {
  quiet -= dt;
  said += dt;
  // No use telling anybody about a barn that is behind them.
  queue = queue.filter(({ step }) => step === undefined || step === drive.now);
  if (queue.some(({ step }) => step)) quiet = Math.min(quiet, 2.4);
  if (quiet > 0 || !queue.length) return;
  const { text, hold, matters } = queue.shift()!;
  told = matters;
  said = 0;
  write('#says', text);
  quiet = hold;
  const brenda = find('#brenda');
  brenda.classList.remove('talking');
  void brenda.offsetWidth;
  brenda.classList.add('talking');
}

/* The front page */
function list(): void {
  const next = COURSE.find(({ id }) => !record.passed[id])?.id;
  find('#lessons').replaceChildren(
    ...COURSE.map(({ id, name, about }) => {
      const item = document.createElement('li');
      const button = document.createElement('button');
      const result = record.passed[id];
      button.type = 'button';
      button.dataset.lesson = id;
      button.classList.toggle('next', id === next);
      const title = document.createElement('b');
      title.textContent = name;
      const words = document.createElement('span');
      words.textContent = about;
      button.append(title, ' ', words);
      if (result) {
        const mark = document.createElement('em');
        mark.textContent = result.minors ? minorsIn(result.minors) : 'Clean sheet';
        button.append(' ', mark);
      }
      button.addEventListener('click', () => start(id));
      item.append(button);
      return item;
    }),
  );
  const seen = record.seen.length;
  write('#free span', seen || record.drops ? `${seen} of ${SIGHTS.length} odd things found. Most chimneys: ${record.drops}.` : 'Every chimney open, ten odd things to find, nobody marking.');
}
const titleLight = (): Light => (licensed(record) ? 'aurora' : 'afternoon');
function home(): void {
  settleFree();
  fresh();
  const was = going;
  going = undefined;
  drive = parkedOut();
  document.body.dataset.stage = 'title';
  light = titleLight();
  world?.clear();
  world?.light(light);
  world?.relight(new Set());
  sound.playing = false;
  loose();
  list();
  (was === 'free' ? find('#free') : was ? find(`[data-lesson="${was}"]`) : find('h1')).focus({ preventScroll: true });
  if (was) document.activeElement?.scrollIntoView({ block: 'nearest' });
}

/* A second press meant for a button that has gone does nothing to what came instead. */
let changed = -Infinity;
const fresh = (): void => void (changed = performance.now());
const settled = (): boolean => performance.now() - changed > 400;
addEventListener(
  'click',
  (event) => {
    if (settled()) return;
    event.preventDefault();
    event.stopPropagation();
  },
  true,
);
addEventListener(
  'keydown',
  (event) => {
    // One press of Enter is one press, however long it is held.
    if (event.code === 'Enter' && event.repeat && event.target instanceof HTMLButtonElement) event.preventDefault();
  },
  true,
);

/* Driving */
function start(what: Going): void {
  if (!world) return;
  settleFree();
  fresh();
  void sound.wake();
  sound.playing = true;
  going = what;
  plan = what === 'free' ? outing() : lesson(what);
  drive = new Drive(plan.start, plan.steps);
  light = what === 'free' ? FREE_LIGHT : COURSE.find(({ id }) => id === what)!.light;
  faults = { houses: 0, trees: 0, ground: 0, misses: 0 };
  waiting = true;
  ending = 0;
  took = undefined;
  pinned = undefined;
  loose();
  world.clear();
  world.light(light);
  world.relight(new Set());
  document.body.dataset.stage = 'driving';
  find('#light').hidden = what !== 'free';
  find('#clock').hidden = !plan.limit;
  find('#minors').hidden = what === 'free';
  world.behind(drive);
  queue = [];
  quiet = 0;
  speak(what === 'free' ? FREE : WELCOME[what], 4.6, true);
  const first = drive.step?.say;
  if (first) speak(first, 4.6, true, 0);
  hints();
  find('#dash').focus({ preventScroll: true });
}
function hints(): void {
  const touch = fingers.matches;
  const climb = pull ? 'Pull back to climb.' : 'Up is up.';
  write('#how', touch ? `Drag anywhere to steer. ${climb} Tap, or press Drop, to let a parcel go. Hold Whoa to slow down.` : `Arrow keys or drag to steer. ${climb} Space or a click drops a parcel. Hold Shift for giddy up and X for whoa.`);
  write('#keys', waiting ? (touch ? 'Drag to steer. Touch to move off.' : 'Steer with the arrow keys, or drag. Press any of them to move off.') : '');
}
/** The best drive out so far is worth keeping, however it ends. */
function settleFree(): void {
  if (going !== 'free' || drive.delivered.size <= record.drops) return;
  record = { ...record, drops: drive.delivered.size };
  save();
}
const save = (): void => keep(SAVED_AS, JSON.stringify(record));

function hear(news: News): void {
  if (!world || !going) return;
  const line = says(news);
  const col = column(news);
  switch (news.kind) {
    case 'gate':
      sound.gate();
      if (line && drive.gate % 4 === 2) speak(line);
      break;
    case 'dropped':
      sound.letGo();
      break;
    case 'home':
      sound.home();
      world.delivered(news.target.id, news.at);
      if (line) speak(line, 1.8);
      break;
    case 'missed':
      sound.missed();
      world.burst(news.at, news.stuff === 'sea' ? '#9fc6de' : '#ffffff', 14);
      if (line) speak(line);
      break;
    case 'bump':
    case 'brush':
      sound.bump(news.kind === 'brush' || news.stuff === 'ground' || news.stuff === 'sea');
      world.burst(news.at, news.kind === 'brush' ? '#5f9a86' : news.stuff === 'sea' ? '#9fc6de' : '#ffffff');
      if (!calm.matches) navigator.vibrate?.(news.kind === 'brush' ? 20 : 60);
      if (line) {
        // Instructions get a moment to be read. Chatter doesn’t.
        if (!queue.length && !(told && said < 2.2)) quiet = 0;
        speak(line, 2.6);
      }
      break;
    case 'parked':
      sound.parked();
      world.burst(drive, '#ffffff', 16);
      if (line) speak(line, 3, true);
      break;
    case 'fast':
      if (line && !queue.length) speak(line, 3, true, drive.now);
      break;
    case 'turned':
      if (line) speak(line, 3);
      break;
    case 'step':
      if (drive.step?.say) speak(drive.step.say, 4.4, true, drive.now);
      break;
    case 'done':
      ending = 1.5;
      took = drive.time;
      break;
  }
  if (col && 'minor' in news && news.minor) faults[col]++;
}

function look(): void {
  if (going !== 'free') return;
  for (const { id, name, line } of SIGHTS) {
    if (record.seen.includes(id) || between(WHERE[id](drive.time), drive) > SEEN) continue;
    record = { ...record, seen: [...record.seen, id] };
    save();
    sound.found();
    speak(`${name}. ${line}`, 5, true);
  }
}

/** The one thing to head for. It doesn’t change its mind over a pace or two. */
function heading(): { at: Spot; name: string } | undefined {
  const { step } = drive;
  if (!step || drive.pad) return undefined;
  if (step.kind === 'gates') return { at: step.gates[drive.gate]!, name: '' };
  if (step.kind === 'park') return { at: { ...step.pad, y: step.pad.y + 3 }, name: step.pad.name };
  const open = drive.wanted.filter(({ id }) => !drive.parcels.some(({ to }) => to?.id === id)).map((target) => ({ target, at: target.at(drive.time), far: between(target.at(drive.time), drive) }));
  if (!open.length) return undefined;
  const nearest = open.reduce((a, b) => (b.far < a.far ? b : a));
  const same = open.find(({ target }) => target.id === pinned);
  const chosen = same && same.far < nearest.far * 1.35 + 8 ? same : nearest;
  pinned = chosen.target.id;
  return { at: { ...chosen.at, y: chosen.at.y + 5 }, name: chosen.target.name };
}
function point(): void {
  const to = driving() && !waiting ? heading() : undefined;
  pin.hidden = !to || !world;
  if (!to || !world) return;
  const { x, y, ahead } = world.onScreen(to.at);
  const { clientWidth: w, clientHeight: h } = canvas;
  const [mx, top, bottom] = [54, Math.min(170, h * 0.3), h - Math.min(150, h * 0.3)];
  const inside = ahead && x > mx && x < w - mx && y > top - 60 && y < bottom + 60;
  let [px, py] = [x, y];
  let turn = 0;
  if (!inside) {
    const [cx, cy] = [w / 2, (top + bottom) / 2];
    let [dx, dy] = [x - cx, y - cy];
    // Behind you is mirrored, and always round to one side.
    if (!ahead) [dx, dy] = [-dx, 0];
    if (!ahead && Math.abs(dx) < 1) dx = 1;
    const scale = Math.min((w / 2 - mx) / Math.max(1e-3, Math.abs(dx)), (bottom - top) / 2 / Math.max(1e-3, Math.abs(dy)));
    [px, py] = [cx + dx * scale, cy + dy * scale];
    turn = Math.atan2(dy, dx) - Math.PI / 2;
  }
  pin.classList.toggle('away', !inside);
  pin.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px)`;
  pin.style.setProperty('--turn', `${turn.toFixed(3)}rad`);
  const far = Math.round(between(to.at, drive) / 5) * 5;
  write('#pin span', to.name ? `${to.name}, ${far}` : inside ? '' : `${far}`);
  // Its words stay on the screen when it is at the side.
  const room = find('#pin span').offsetWidth / 2 + 8;
  pin.style.setProperty('--shift', `${(Math.max(0, room - px) - Math.max(0, px + room - w)).toFixed(1)}px`);
}

function dash(): void {
  const { step } = drive;
  let job = 'All done';
  if (step?.kind === 'gates') job = `Wreath ${drive.gate + 1} of ${step.gates.length}`;
  if (step?.kind === 'drops') job = `${step.targets.length - drive.wanted.length} of ${step.targets.length} delivered`;
  if (step?.kind === 'park') job = `Park on ${step.pad.name}`.replace('on the driving', 'at the driving');
  write('#job', job);
  const idle = step?.kind !== 'drops';
  if (idle && document.activeElement === find('#drop')) find('#dash').focus({ preventScroll: true });
  find('#drop').classList.toggle('idle', idle);
  write('#minors', minorsIn(drive.minors));
  if (plan?.limit) {
    const left = Math.max(0, plan.limit - drive.time);
    write('#clock', `Sunrise in ${clock(Math.ceil(left))}`);
    find('#clock').classList.toggle('soon', left < 45);
  }
}

/* The form at the end */
function tally(n: number): string {
  if (!n) return '<span>none</span>';
  let marks = '';
  for (let i = 0; i < Math.min(n, 25); i++) {
    const five = Math.floor(i / 5) * 40;
    marks += i % 5 === 4 ? `<path d="M${five + 1} 19 ${five + 31} 5"/>` : `<path d="M${five + 5 + (i % 5) * 7} ${3 + (i % 2)} ${five + 3 + (i % 5) * 7} ${21 - (i % 3)}"/>`;
  }
  return `<svg viewBox="0 0 ${Math.ceil(Math.min(n, 25) / 5) * 40} 24" aria-hidden="true">${marks}</svg><span>${n}</span>`;
}
function finish(late: boolean): void {
  if (!going) return;
  const free = going === 'free';
  const many = going === 'test' && drive.minors > MOST_MINORS;
  const passed = !late && !many;
  const result: Result = { minors: drive.minors, seconds: Math.round(took ?? drive.time) };
  if (free) settleFree();
  else if (going !== 'free' && passed && better(result, record.passed[going])) {
    record = { ...record, passed: { ...record.passed, [going]: result } };
    save();
  }
  loose();
  sound.playing = false;
  sound.stamp(passed);
  const at = COURSE.findIndex(({ id }) => id === going);
  const next = COURSE[at + 1];
  write('#report-name', free ? 'A drive' : COURSE[at]!.name);
  const stamp = find('#stamp');
  stamp.textContent = free ? 'Everybody!' : !passed ? 'Not today' : going === 'test' ? 'Full licence' : drive.minors ? 'Passed' : 'Clean sheet';
  stamp.classList.toggle('bad', !passed);
  find('#report table').hidden = free;
  find('#faults').innerHTML = (Object.keys(COLUMNS) as Column[]).map((key) => `<tr><th scope="row">${COLUMNS[key]}</th><td>${tally(faults[key])}</td></tr>`).join('');
  write('#took', `Time taken: ${clock(took ?? drive.time)}`);
  write('#remark', free ? 'Every chimney there is. You know he’s going to want his job back.' : late ? LATE : many ? MANY : verdict(going as LessonId, drive.minors));
  const go = find('#next');
  go.textContent = !passed ? 'Try again' : next && !free ? `Next: ${next.name}` : 'Go for a drive';
  go.onclick = () => {
    report.close('next');
    start(!passed ? going! : next && !free ? next.id : 'free');
  };
  find('#again').hidden = !passed;
  // It opens on its title, so that somebody still pressing Space reads it first.
  fresh();
  report.showModal();
  report.scrollTop = 0;
}
find('#again').addEventListener('click', () => {
  report.close('again');
  if (going) start(going);
});
find('#back').addEventListener('click', () => {
  report.close('back');
  home();
});
// Escape puts the form away too, and there is nothing behind it to go back to.
report.addEventListener('cancel', (event) => {
  event.preventDefault();
  if (!settled()) return;
  report.close('back');
  home();
});

/* Pulling over */
function hold(): void {
  if (!running() || ending) return;
  loose();
  hints();
  sound.rest();
  paused.showModal();
}
paused.addEventListener('close', () => {
  void sound.wake();
  fresh();
  if (driving()) find('#dash').focus({ preventScroll: true });
  last = performance.now();
});
find('#hold').addEventListener('click', hold);
find('#on').addEventListener('click', () => paused.close());
find('#over').addEventListener('click', () => {
  paused.close();
  if (going) start(going);
});
find('#leave').addEventListener('click', () => {
  paused.close();
  home();
});
const pulling = find<HTMLInputElement>('#pull');
pulling.checked = pull;
pulling.addEventListener('change', () => {
  pull = pulling.checked;
  keep(STICK_AS, pull ? 'pull' : 'push');
  hints();
});

/* The reins */
const keys = new Set<string>();
const LEFT = ['ArrowLeft', 'KeyA'];
const RIGHT = ['ArrowRight', 'KeyD'];
const HIGHER = ['ArrowUp', 'KeyW'];
const LOWER = ['ArrowDown', 'KeyS'];
const FASTER = ['ShiftLeft', 'ShiftRight', 'KeyE'];
const SLOWER = ['KeyX', 'KeyQ'];
const ALL = [LEFT, RIGHT, HIGHER, LOWER, FASTER, SLOWER].flat();
const held = (codes: readonly string[]): number => (codes.some((code) => keys.has(code)) ? 1 : 0);
let drag: { id: number; x: number; y: number; at: number; moved: boolean; dx: number; dy: number } | undefined;
const pedals = { whoa: false, gee: false };

function loose(): void {
  keys.clear();
  drag = undefined;
  pedals.whoa = pedals.gee = false;
  stick.classList.remove('on');
  for (const id of ['#whoa', '#gee']) {
    find(id).classList.remove('held');
    find(id).setAttribute('aria-pressed', 'false');
  }
}
function reins(): Reins {
  const bend = (n: number): number => Math.sign(n) * Math.min(1, Math.abs(n)) ** 1.35;
  let turn = held(RIGHT) - held(LEFT);
  let up = held(HIGHER) - held(LOWER);
  if (drag) {
    turn += bend(drag.dx / REACH);
    up -= bend(drag.dy / REACH);
  }
  return { turn, climb: pull ? -up : up, pace: Math.sign(held(FASTER) + Number(pedals.gee) - held(SLOWER) - Number(pedals.whoa)) };
}
function moveOff(): void {
  if (!waiting || !running()) return;
  waiting = false;
  hints();
}
function letGo(): void {
  if (!running() || waiting || ending) return;
  for (const news of dropNow()) hear(news);
}
const dropNow = (): News[] => (drive.drop() ? [{ kind: 'dropped' }] : []);

addEventListener('keydown', (event) => {
  // A Mac never says when a key held with Command comes up again.
  if (event.key === 'Meta') loose();
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.code === 'KeyM' && !event.repeat) return toggleSound();
  if (!running()) return;
  if (event.code === 'Escape' || event.code === 'KeyP') {
    event.preventDefault();
    if (!event.repeat) hold();
    return;
  }
  if (event.code === 'Space') {
    // Unless they have tabbed to a button to press it.
    if (event.target instanceof HTMLElement && event.target.matches('button:focus-visible, a:focus-visible')) return;
    event.preventDefault();
    if (event.repeat) return;
    if (waiting) moveOff();
    else letGo();
    return;
  }
  if (!ALL.includes(event.code)) return;
  event.preventDefault();
  keys.add(event.code);
  moveOff();
});
addEventListener('keyup', (event) => {
  keys.delete(event.code);
  if (event.code === 'Space' && running() && !(event.target instanceof HTMLElement && event.target.matches('button:focus-visible, a:focus-visible'))) event.preventDefault();
});
addEventListener('blur', loose);

canvas.addEventListener('pointerdown', (event) => {
  if (!running() || event.button) return;
  // One finger steers. Another can tap to drop.
  if (drag) {
    letGo();
    return;
  }
  // The second half of a double press may hold on and steer, but it isn’t a tap.
  const early = !settled();
  void sound.wake();
  canvas.setPointerCapture(event.pointerId);
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY, at: waiting || early ? -Infinity : performance.now(), moved: false, dx: 0, dy: 0 };
  stick.style.translate = `${event.clientX}px ${event.clientY}px`;
  stick.style.setProperty('--x', '0px');
  stick.style.setProperty('--y', '0px');
  if (!early) moveOff();
});
canvas.addEventListener('pointermove', (event) => {
  if (drag?.id !== event.pointerId) return;
  const [x, y] = [event.clientX - drag.x, event.clientY - drag.y];
  const far = Math.hypot(x, y);
  if (far > 7) drag.moved = true;
  if (!drag.moved) return;
  moveOff();
  const most = far > REACH ? REACH / far : 1;
  drag.dx = x * most;
  drag.dy = y * most;
  stick.classList.add('on');
  stick.style.setProperty('--x', `${drag.dx}px`);
  stick.style.setProperty('--y', `${drag.dy}px`);
});
const lift = (event: PointerEvent): void => {
  if (drag?.id !== event.pointerId) return;
  if (event.type === 'pointerup' && !drag.moved && performance.now() - drag.at < TAP) letGo();
  drag = undefined;
  stick.classList.remove('on');
};
canvas.addEventListener('pointerup', lift);
canvas.addEventListener('pointercancel', lift);
canvas.addEventListener('lostpointercapture', lift);

for (const id of ['whoa', 'gee'] as const) {
  const button = find(`#${id}`);
  const set = (on: boolean): void => {
    pedals[id] = on;
    button.classList.toggle('held', on);
    button.setAttribute('aria-pressed', String(on));
    if (on) moveOff();
  };
  button.addEventListener('pointerdown', (event) => {
    if (event.button || !settled()) return;
    button.setPointerCapture(event.pointerId);
    set(true);
  });
  for (const kind of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(kind, () => set(false));
  // From a keyboard or a screen reader, one press holds it and another lets go.
  button.addEventListener('click', (event) => event.detail === 0 && set(!pedals[id]));
}
find('#drop').addEventListener('pointerdown', (event) => {
  if (event.button || !settled()) return;
  if (waiting) moveOff();
  else letGo();
});
find('#drop').addEventListener('click', (event) => event.detail === 0 && (waiting ? moveOff() : letGo()));
for (const button of [canvas, find('#pedals')]) button.addEventListener('contextmenu', (event) => driving() && event.preventDefault());

/* The rest */
function toggleSound(): void {
  sound.on = !sound.on;
  // Not while pulled over. It comes back with the reins.
  if (sound.on && !paused.open) void sound.wake();
  else sound.rest();
  find('#sound').setAttribute('aria-pressed', String(sound.on));
  keep(SOUND_AS, sound.on ? 'on' : 'off');
}
find('#sound').setAttribute('aria-pressed', String(sound.on));
find('#sound').addEventListener('click', toggleSound);
// The mouse leaves a button behind it, and Space would press that instead of dropping.
for (const id of ['#sound', '#light', '#whoa', '#gee', '#drop']) find(id).addEventListener('click', (event) => event.detail > 0 && running() && find('#dash').focus({ preventScroll: true }));
find('#light').addEventListener('click', () => {
  light = LIGHTS[(LIGHTS.indexOf(light) + 1) % LIGHTS.length]!;
  world?.light(light);
});
find('#free').addEventListener('click', () => start('free'));
// Browsers only make clicks of the first finger, and that one is steering.
for (const key of document.querySelectorAll<HTMLElement>('header .key')) key.addEventListener('pointerup', (event) => event.pointerType === 'touch' && !event.isPrimary && key.click());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    hold();
    settleFree();
    sound.rest();
  } else if (!paused.open) void sound.wake();
});
addEventListener('pagehide', settleFree);
addEventListener('storage', (event) => {
  if (event.key !== SAVED_AS && event.key !== null) return;
  record = readRecord(kept(SAVED_AS));
  if (!driving()) list();
});

let last = performance.now();
let slow = 0;
let shrinks = 0;
let pilot: ((drive: Drive) => Reins) | undefined;
function frame(now: number): void {
  requestAnimationFrame(frame);
  if (!world || document.hidden) return;
  const real = (now - last) / 1000;
  last = now;
  const dt = Math.min(0.1, Math.max(0, real));
  if (paused.open) return;
  if (running() && !waiting && !ending) {
    // Three seconds of being too slow is slow.
    slow = real > 0.036 && real < 0.5 ? slow + real : Math.max(0, slow - real);
    if (slow > 3 && shrinks < 3) {
      world.blur();
      slow = 0;
      shrinks++;
    }
  }
  if (driving() && !report.open) {
    if (!waiting) {
      // Once it is over the reindeer see themselves home.
      for (const news of drive.go(ending ? { ...LOOSE, climb: 0.35 } : pilot ? pilot(drive) : reins(), dt)) hear(news);
      look();
    }
    if (plan?.limit) world.dawn((drive.time / plan.limit) ** 2);
    talk(dt);
    dash();
    if (ending) {
      ending = Math.max(0, ending - dt);
      if (!ending) finish(false);
    } else if (plan?.limit && drive.time > plan.limit && !(drive.pad && drive.now === drive.steps.length - 1)) finish(true);
    else if (going === 'test' && drive.minors > MOST_MINORS) finish(false);
  }
  sound.air(drive.speed, dt, running() && !waiting && !drive.parked);
  paint(report.open ? dt * 0.3 : dt);
}
function paint(dt: number): void {
  if (!world) return;
  world.still = calm.matches;
  world.draw(drive, plan?.train ?? 0, dt, !driving(), innerWidth > 900 ? 0.22 : 0);
  point();
}

list();
hints();
// The words come up first. The mountains take a moment.
requestAnimationFrame(() =>
  setTimeout(() => {
    try {
      world = new World(canvas);
      light = titleLight();
      world.light(light);
      new ResizeObserver(() => world?.resize()).observe(canvas);
      new ResizeObserver(() => paused.open && paint(0)).observe(canvas);
      document.body.classList.add('ready');
    } catch (error) {
      console.warn(error);
      find('#broken').hidden = false;
      document.body.classList.add('broken');
      return;
    }
    last = performance.now();
    requestAnimationFrame(frame);
  }),
);
if (import.meta.env.DEV) Object.assign(window, { watchOut: { get drive() { return drive; }, get world() { return world; }, start, finish, fly: (how: typeof pilot) => (pilot = how), wipe: () => (record = NEW) } });
