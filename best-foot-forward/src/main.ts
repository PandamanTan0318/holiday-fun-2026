import { Picture, type Loose, type Puff } from './draw';
import { fortune, HOUSES, longWay } from './houses';
import { Sound } from './sound';
import { answered, count, MARKS, readWalked, SOUND_AS, WALKED_AS, type Walked } from './store';
import { heightAt } from './street';
import { begin, behind, GIFTS, gustAt, letGo, lift, TICK, tick, type Gift, type Walker } from './walk';

const find = <T extends Element = HTMLElement>(selector: string): T => document.querySelector<T>(selector)!;
const read = (key: string): string | null => {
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
    // It's only for next time.
  }
};
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const canvas = find<HTMLCanvasElement>('#view');
const picture = new Picture(canvas);
const sound = new Sound();
let walked: Walked = readWalked(read(WALKED_AS));
function save(next: Walked): void {
  walked = next;
  keep(WALKED_AS, JSON.stringify(walked));
}
const today = (): number => {
  const now = new Date();
  return now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
};

type Stage = 'title' | 'walk' | 'end';
let stage: Stage = 'title';
/** Which door, or null for the long way home. */
let house: number | null = 0;
let walker: Walker = begin(HOUSES[0]!.street());
/** What was on the tray at the last lamp. */
let atLamp: Gift[] = [...GIFTS];
let steps = 0;
/** Times running that something's been in the way. */
let stubs = 0;
/** Whether this is the furthest along the long way they've been. */
let best = false;
let falls = 0;
let rung = 0;
let open = 0;
/** Seconds since they fell over, or got there. */
let since = 0;
let time = 0;
let loose: Loose[] = [];
let puffs: Puff[] = [];
const cats = new Map<object, number>();

const full = (which: number | null): number => (which === null ? 0.4 : which / 8);
function set(which: number | null): void {
  if (which !== house) falls = 0;
  house = which;
  walker = begin(which === null ? longWay(today()) : HOUSES[which]!.street(), 0, GIFTS, full(which));
  atLamp = [...GIFTS];
  [steps, rung, open, since] = [0, 0, 0, 0];
  [best, stubs] = [false, 0];
  loose = [];
  puffs = [];
  cats.clear();
  keys.clear();
  drag = null;
  sound.again();
  picture.follow(walker, 0);
}
function show(next: Stage): void {
  stage = next;
  document.body.dataset.stage = next;
  canvas.tabIndex = next === 'walk' ? 0 : -1;
  find('#title').hidden = next !== 'title';
  find('#end').hidden = next !== 'end';
  if (next === 'title') listDoors();
}
function start(which: number | null): void {
  sound.wake();
  set(which);
  show('walk');
  say(which === null ? 'It’s different every day, and it’s the same for everybody. Mind how you go.' : HOUSES[which]!.tip, 7500);
  canvas.focus({ preventScroll: true });
}

let saying = 0;
function say(text: string, long = 4000): void {
  find('#says').textContent = text;
  clearTimeout(saying);
  if (text) saying = window.setTimeout(() => (find('#says').textContent = ''), long);
}

/** The first door that hasn't been answered, or the last there is. */
const next = (): number => {
  const first = walked.doors.findIndex((each, i) => each === null && i < walked.open);
  return first < 0 ? walked.open - 1 : first;
};
const all = (): boolean => walked.doors.every((each) => each !== null);
function listDoors(): void {
  const fresh = walked.doors.every((each) => each === null) && walked.open === 1;
  find('#go').textContent = fresh ? 'Step out' : all() ? 'Up the Brae again' : `On to ${HOUSES[next()]!.who.split(', ').at(-1)!.replace(/^T/, 't')}`;
  find('#long').textContent = walked.far ? `The long way home (best ${walked.far} m)` : 'The long way home';
  find('#houses').replaceChildren(
    ...HOUSES.map(({ who }, i) => {
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'door';
      button.disabled = i >= walked.open;
      const marks = walked.doors[i] ?? null;
      const label = document.createElement('span');
      label.textContent = who;
      const got = document.createElement('small');
      got.textContent = button.disabled ? 'Further up' : marks === null ? 'Waiting' : `${count(marks)} of 3`;
      button.append(label, got);
      if (marks !== null) button.dataset.done = '';
      button.addEventListener('click', () => start(i));
      item.append(button);
      return item;
    }),
  );
}

/** Where they'd got to is kept however they leave. */
function measure(): void {
  if (house !== null || stage !== 'walk') return;
  const far = metres();
  if (far <= walked.far) return;
  best = true;
  save({ ...walked, far });
}
const brought = (): Gift[] => walker.tray.filter(({ on }) => on).map(({ gift }) => gift);
const earned = (which: number): boolean[] => {
  const { bells, steps: fewest } = HOUSES[which]!;
  return [brought().length === GIFTS.length, walker.time <= bells, steps <= fewest];
};
function finish(): void {
  measure();
  say('');
  show('end');
  const marks = find('#marks');
  marks.replaceChildren();
  const add = (text: string, got: boolean): void => {
    const item = document.createElement('li');
    item.className = got ? 'got' : '';
    const unseen = document.createElement('span');
    unseen.className = 'unseen';
    unseen.textContent = got ? 'Yes: ' : 'No: ';
    item.append(unseen, text);
    marks.append(item);
  };
  find('#on').hidden = false;
  if (house === null) {
    const far = metres();
    find('#who').textContent = `${far} metres`;
    find('#hello').textContent = walker.state === 'home' ? 'That’s all the way home. Nobody’s ever done that. There isn’t even a card for it.' : far < 10 ? 'It’s a long way, and that wasn’t much of it.' : 'And then you had a sit down.';
    find('#fortune').textContent = best ? 'It’s the furthest you’ve got.' : `The furthest you’ve got is ${walked.far}.`;
    find('#bye').textContent = 'There’ll be another way home tomorrow.';
    find('#on').textContent = 'Set off again';
    find('#again').hidden = true;
  } else {
    const { who, steps: fewest, hello, bye } = HOUSES[house]!;
    const got = earned(house);
    const last = house === HOUSES.length - 1;
    find('#who').textContent = last ? 'It’s your house' : who;
    find('#hello').textContent = last
      ? 'You’d been over everybody’s doorstep but your own, so they came round the back. All of them. They’ve been standing in the dark for twenty minutes, and Wee Isla’s had to be held.'
      : `“${hello}”`;
    find('#fortune').textContent = last ? `${fortune(brought()).replace('They’ll be', 'You’ll be').replace('they’ll have to make their own', 'you’ll have to make your own')} Nobody should have to be their own first foot.` : fortune(brought());
    find('#bye').textContent = last ? 'They’ve made a dumpling.' : `“${bye}”`;
    MARKS.forEach((text, i) => add(i === 2 ? `${text}: ${steps} steps${got[2] ? '' : `, and it can be done in ${fewest}`}` : text, got[i]!));
    find('#on').textContent = last ? 'The long way home' : `On to ${HOUSES[house + 1]!.who.split(', ').at(-1)!.replace(/^T/, 't')}`;
    find('#again').hidden = false;
  }
  find('#end').scrollTop = 0;
  find('#who').focus({ preventScroll: true });
}
const metres = (): number => Math.max(0, Math.floor(walker.hip.x / 100));

function happenings(): void {
  for (const each of walker.said) {
    if (each.kind === 'down') {
      if (each.on === 'water') continue;
      sound.tread(each.on, each.hard);
      if (each.moved > 8) steps++;
      stubs = each.stubbed ? stubs + 1 : 0;
      if (stubs === 2) say('It’s in the way. Lift your foot higher, and then over.');
      if (each.on === 'snow' && !calm.matches) for (let i = 0; i < 5; i++) puff(walker.feet[each.foot].x + 6, walker.feet[each.foot].y + 2, '#fffaf0', 60, 2.4);
    } else if (each.kind === 'dropped') {
      const { x, y } = Picture.tray(walker, each.x);
      loose.push({ gift: each.gift, x, y, vx: walker.hip.vx + each.way * 70 + Math.random() * 40 - 20, vy: walker.state === 'fallen' ? 190 + Math.random() * 120 : 30, turn: 0 });
      sound.drop(each.gift);
      if (walker.state === 'walking') say({ coal: 'There goes the coal.', shortbread: 'That was the shortbread.', salt: 'That was the salt. Throw some over your shoulder. Oh, you have.', ginger: 'And that was the ginger wine.' }[each.gift]);
    } else if (each.kind === 'cat') {
      sound.cat();
      for (const thing of walker.awake) if (!cats.has(thing)) cats.set(thing, time);
    } else if (each.kind === 'sheep') sound.sheep();
    else if (each.kind === 'splash') {
      sound.splash();
      for (let i = 0; i < (calm.matches ? 0 : 16); i++) puff(each.x, heightAt(walker.street, each.x) + 26, '#9fdcea', 190, 3.4);
    } else if (each.kind === 'fell') {
      sound.fall();
      since = 0;
      falls++;
      measure();
    } else if (each.kind === 'lamp') {
      atLamp = walker.tray.filter(({ on }) => on).map(({ gift }) => gift);
      if (house !== null) say('That’s a lamp. If you go over, you’ll start from here.');
    } else if (each.kind === 'arrived') {
      since = 0;
      measure();
      // Now, in case they don't wait for the door.
      if (house !== null) save(answered(walked, house, earned(house).reduce((sum, each, i) => sum + (each ? 1 << i : 0), 0)));
      sound.welcome(house === null || house === HOUSES.length - 1);
      say('');
      drag = null;
    }
  }
  walker.said.length = 0;
}
function puff(x: number, y: number, colour: string, fast: number, size: number): void {
  puffs.push({ x, y, vx: (Math.random() - 0.5) * fast * 1.6, vy: Math.random() * fast, left: 0.6, colour, size: size * (0.6 + Math.random() * 0.8) });
}
/** Up again, from the last lamp. */
function getUp(): void {
  const { lamp, time: before, street } = walker;
  if (lamp <= 0) {
    set(house);
    return;
  }
  walker = begin(street, lamp, atLamp, full(house));
  walker.lamp = lamp;
  walker.time = before;
  since = 0;
  loose = [];
  keys.clear();
  drag = null;
}

// Feet, by hand.
let drag: { id: number; x: number; y: number } | null = null;
canvas.addEventListener('pointerdown', (event) => {
  sound.wake();
  if (event.button !== 0 || stage !== 'walk' || drag) return;
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
  canvas.setPointerCapture(event.pointerId);
  // The foot that's been pressed, or else the one at the back.
  const box = canvas.getBoundingClientRect();
  const { x, y } = picture.place(event.clientX - box.left, event.clientY - box.top);
  const far = walker.feet.map((foot) => Math.hypot(foot.x + 6 - x, foot.y + 12 - y));
  const near = far[0]! < far[1]! ? 0 : 1;
  lift(walker, far[near]! < 34 ? near : behind(walker));
});
canvas.addEventListener('pointermove', (event) => {
  if (!drag || event.pointerId !== drag.id) return;
  if (walker.held === null) lift(walker);
  if (walker.held !== null) pull((event.clientX - drag.x) / picture.scale, (drag.y - event.clientY) / picture.scale);
  [drag.x, drag.y] = [event.clientX, event.clientY];
});
for (const over of ['pointerup', 'pointercancel'] as const) {
  canvas.addEventListener(over, (event) => {
    if (drag?.id !== event.pointerId) return;
    drag = null;
    if (!keys.size) letGo(walker);
  });
}
function pull(dx: number, dy: number): void {
  const { want } = walker;
  const foot = walker.feet[walker.held!];
  // It never gets far ahead of the foot, so turning back is felt at once.
  want.x = Math.max(foot.x - 70, Math.min(foot.x + 70, want.x + dx));
  want.y = Math.max(foot.y - 40, Math.min(foot.y + 70, want.y + dy));
}
const WAYS: Readonly<Record<string, readonly [number, number]>> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1], a: [-1, 0], d: [1, 0], w: [0, 1], s: [0, -1] };
const keys = new Set<string>();
const nameOf = (event: KeyboardEvent): string => (event.key.length === 1 ? event.key.toLowerCase() : event.key);
canvas.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey || !(nameOf(event) in WAYS) || stage !== 'walk') return;
  event.preventDefault();
  sound.wake();
  // Still held after getting up counts too.
  if (walker.state === 'walking') keys.add(nameOf(event));
});
const up = (name: string): void => {
  if (keys.delete(name) && !keys.size && !drag) letGo(walker);
};
addEventListener('keyup', (event) => up(nameOf(event)));
const dropAll = (): void => {
  keys.clear();
  drag = null;
  letGo(walker);
};
addEventListener('blur', dropAll);
canvas.addEventListener('blur', () => [...keys].forEach(up));
function press(dt: number): void {
  if (!keys.size) return;
  const ways = [...keys].map((key) => WAYS[key]!);
  const [dx, dy] = [Math.sign(ways.reduce((sum, [x]) => sum + x, 0)), Math.sign(ways.reduce((sum, [, y]) => sum + y, 0))];
  if (walker.held === null) {
    // Backwards, it's the front foot that goes.
    lift(walker, dx < 0 ? ((1 - behind(walker)) as 0 | 1) : behind(walker));
    if (walker.held === null) return;
    walker.want.y += 20;
  }
  pull(dx * 250 * dt, dy * 230 * dt);
}

/** Keeps the walking where there isn't a card. */
function shift(part: number): void {
  const card = document.querySelector<HTMLElement>('.card:not([hidden])');
  if (!card) return picture.cover(0, 0, part);
  const { left, top, width } = card.getBoundingClientRect();
  if (width > innerWidth * 0.7) picture.cover(0, innerHeight - top, part);
  else picture.cover(innerWidth - left, 0, part);
}

let previous = performance.now();
let owed = 0;
/** Resizing a canvas empties it, so that waits for the next time it's drawn. */
let outgrown = false;
function frame(now: number): void {
  requestAnimationFrame(frame);
  if (outgrown) {
    picture.fit();
    shift(1);
    picture.follow(walker, 0);
  }
  outgrown = false;
  const dt = Math.max(0, Math.min(0.05, (now - previous) / 1000));
  previous = now;
  if (document.hidden) return;
  time += dt;
  owed += dt;
  while (owed >= TICK) {
    owed -= TICK;
    if (stage === 'walk') press(TICK);
    if (stage !== 'end' || walker.state === 'fallen') tick(walker);
    if (walker.said.length) happenings();
  }
  // Things that have come off the tray.
  for (const each of loose) {
    each.vy -= 700 * dt;
    each.x += each.vx * dt;
    each.y += each.vy * dt;
    each.turn += (each.vx * dt) / 14;
    const floor = heightAt(walker.street, each.x);
    if (each.y > floor) continue;
    each.y = floor;
    each.vy = Math.abs(each.vy) < 90 ? 0 : -each.vy * 0.3;
    each.vx *= 0.6;
  }
  puffs = puffs.filter((each) => {
    each.vy -= 340 * dt;
    each.x += each.vx * dt;
    each.y += each.vy * dt;
    return (each.left -= dt) > 0;
  });
  if (stage === 'walk') during(dt);
  shift(dt && !calm.matches ? 1 - Math.exp(-dt * 5) : 1);
  picture.follow(walker, dt);
  const gust = walker.street.things.reduce((sum, thing) => (thing.kind === 'gust' && walker.hip.x > thing.x0 - 200 && walker.hip.x < thing.x1 ? gustAt(walker.time) * thing.push : sum), 0);
  sound.blow(gust);
  picture.draw({ walker, house, tint: house === null ? '#59636f' : HOUSES[house]!.tint, loose, puffs, open, last: house === HOUSES.length - 1, time, still: calm.matches, cats });
}
function during(dt: number): void {
  if (walker.state === 'walking') {
    if (house === null) {
      find('#bells-left').textContent = `${metres()} m`;
      return;
    }
    const { bells } = HOUSES[house]!;
    const strokes = Math.min(12, Math.floor((walker.time / bells) * 12));
    if (strokes > rung) {
      rung = strokes;
      sound.bell(strokes === 12);
      if (strokes === 12) say('That’s the bells stopped. They’ll still let you in.');
    }
    find('#bells-left').textContent = strokes < 12 ? `${12 - strokes} bell${strokes === 11 ? '' : 's'} left` : 'Late';
    return;
  }
  since += dt;
  if (walker.state === 'home') {
    open = Math.min(1, Math.max(0, (since - 0.35) / 0.7));
    if (since > 2.3) finish();
  } else if (since > 1.9) {
    if (house === null) return finish();
    const which = house;
    if (falls >= 3 && which + 1 >= walked.open && which + 1 < HOUSES.length) {
      save({ ...walked, open: which + 2 });
      say('Three times over. You can try the next door instead: it’s on the list of doors.', 7000);
    } else say(['Up you get.', 'Nobody saw. Well, the sheep did.', 'Try it with a shorter stride.', 'Both feet down, and get your breath back.'][(falls - 1) % 4]!);
    getUp();
  }
}

find('#go').addEventListener('click', () => start(all() ? 0 : next()));
find('#long').addEventListener('click', () => start(null));
find('#on').addEventListener('click', () => start(house === null || house === HOUSES.length - 1 ? null : house + 1));
find('#again').addEventListener('click', () => start(house));
const toDoors = (): void => {
  measure();
  dropAll();
  say('');
  const which = house ?? next();
  set(which);
  show('title');
  (find('#houses').querySelectorAll<HTMLElement>('button')[which] ?? find('#go')).focus({ preventScroll: true });
  find('#title').scrollTop = 0;
};
find('#list').addEventListener('click', toDoors);
find('#doors').addEventListener('click', toDoors);
// The second half of a double click isn't meant for whatever's come up under it.
let pressed: Element | null = null;
document.addEventListener(
  'click',
  (event) => {
    const button = (event.target as Element).closest('button');
    if (event.detail > 1 && button && button !== pressed) {
      event.preventDefault();
      event.stopPropagation();
    } else pressed = button;
  },
  { capture: true },
);

const speaker = find<HTMLButtonElement>('#sound');
sound.on = read(SOUND_AS) !== 'off';
speaker.setAttribute('aria-pressed', String(sound.on));
speaker.addEventListener('click', () => {
  sound.set(!sound.on);
  speaker.setAttribute('aria-pressed', String(sound.on));
  keep(SOUND_AS, sound.on ? 'on' : 'off');
  if (stage === 'walk') canvas.focus({ preventScroll: true });
});
document.addEventListener('visibilitychange', () => {
  sound.hush(document.hidden);
  if (document.hidden) dropAll();
});
addEventListener('pagehide', measure);
new ResizeObserver(() => (outgrown = true)).observe(canvas);

set(next());
show('title');
requestAnimationFrame(frame);
