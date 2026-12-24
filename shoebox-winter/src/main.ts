import { Sound } from './audio';
import { Being } from './beings';
import { FINDS, FOUND_AS, readFinds, type FindId } from './finds';
import { fromLink, toLink } from './link';
import { kindOf, NATURE, TOOLS, type Tool } from './matter';
import { Picture } from './picture';
import { build, SCENES, type SceneId } from './scenes';
import { mix, poseOf } from './sprites';
import { BEFORE_AS, BOX_AS, MUTED_AS, OWN_AS, pack, POSTED_AS, unpack } from './store';
import { HIGH, WIDE, type World } from './world';

const TICK = 1000 / 60;
const SIZES = [2, 4, 7] as const;
const NOTICE_MS = 4200;
const SAVE_MS = 5000;
/** Lights that have to be glowing under the lid for it to count. */
const GLOWING = 12;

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
    // Nothing to be done: the box lasts as long as the page.
  }
}
const seed = (): number => Math.floor(Math.random() * 2 ** 31);

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const stage = find<HTMLElement>('#stage');
const canvas = find<HTMLCanvasElement>('#stage canvas');
const notice = find<HTMLElement>('#notice');
const slip = find<HTMLDialogElement>('#slip');
const boxes = find<HTMLDialogElement>('#boxes');
const sound = new Sound(read(MUTED_AS) !== 'yes');
const picture = new Picture(canvas);
const found = new Set<FindId>(readFinds(read(FOUND_AS)));

const kept = unpack(read(BOX_AS), seed());
let world: World = kept ?? build('valley', seed());
/** The box before this one, for changing one's mind. */
let before = read(BEFORE_AS);
/** The visitor's own box, while they look at what came by link. */
let own = read(OWN_AS);
/** Whether the open box is still just as it came by link. Anything else counts as the visitor's own. */
let posted = read(POSTED_AS) === 'yes';
let tool: Tool = TOOLS[0]!;
let size: number = SIZES[1];
let lid = false;
let paused = false;

// --- Tools --------------------------------------------------------------

/** A little heap of the thing itself. */
function swatch(canvas: HTMLCanvasElement, { id, matter }: Tool): void {
  const pen = canvas.getContext('2d')!;
  const [wide, high] = [canvas.width, canvas.height];
  const dot = (x: number, y: number, ink: number): void => {
    pen.fillStyle = `#${ink.toString(16).padStart(6, '0')}`;
    pen.fillRect(x, y, 1, 1);
  };
  if (id === 'folk' || id === 'penguin' || id === 'reindeer' || id === 'rocket') {
    const being = new Being(id, 0, 0, 0.62);
    being.grounded = true;
    const { rows, ink } = poseOf(being, 0);
    rows.forEach((row, y) => [...row].forEach((letter, x) => letter !== '.' && dot(x + Math.floor((wide - row.length) / 2), y + high - 1 - rows.length, ink(letter))));
    return;
  }
  const middle = (wide - 1) / 2;
  if (id === 'star' || id === 'seed' || id === 'scissors') {
    const art = {
      star: ['....y....', '....y....', '...yyy...', 'yyyyyyyyy', '..yyyyy..', '..yyyyy..', '.yy...yy.'],
      seed: ['....n....', '...nnn...', '..nnnnn..', '...nnn...', '..nnnnn..', '.nnnnnnn.', '....e....', '....e....'],
      scissors: ['k.....k', 'kk...kk', '.kk.kk.', '..kkk..', '.rr.rr.', 'r..r..r', '.rr.rr.'],
    }[id];
    const inks: Record<string, number> = { y: 0xffc61a, n: 0x237552, e: 0x8a5a2c, k: 0x6f6b86, r: 0xe2412f };
    art.forEach((row, y) => [...row].forEach((letter, x) => letter !== '.' && dot(x + Math.floor((wide - row.length) / 2), y + 1, inks[letter]!)));
    return;
  }
  const nature = NATURE[matter!]!;
  const liquid = kindOf(matter!) === 'liquid';
  for (let x = 0; x < wide; x++) {
    let top = high - 2 - Math.floor((1 - ((x - middle) / (middle + 1)) ** 2) * (high - 3));
    let bottom = high - 2;
    if (id === 'lights') top = bottom = 3 + Math.round(Math.sin((x / (wide - 1)) * Math.PI) * 4);
    else if (liquid) top = 4;
    else if (nature.kind === 'fixed') [top, bottom] = x > 0 && x < wide - 1 ? [2, high - 2] : [high, 0];
    for (let y = top; y <= bottom; y++) {
      const ink = nature.inks[id === 'lights' ? x % 5 : (x * 7 + y * 5 + ((x * y) % 3)) % nature.inks.length]!;
      dot(x, y, id === 'match' ? nature.inks[Math.min(2, Math.floor(Math.abs(x - middle) / 2 + (high - y) / 7))]! : liquid && y === top ? mix(ink, 0xffffff, 0.5) : ink);
    }
  }
}

const tools = find<HTMLElement>('#tools');
for (const each of TOOLS) {
  const label = document.createElement('label');
  const radio = document.createElement('input');
  radio.type = 'radio';
  radio.name = 'tool';
  radio.value = each.id;
  radio.checked = each === tool;
  radio.addEventListener('change', () => (tool = each));
  const picture = document.createElement('canvas');
  picture.width = 13;
  picture.height = 10;
  picture.setAttribute('aria-hidden', 'true');
  swatch(picture, each);
  const name = document.createElement('span');
  name.textContent = each.name;
  label.append(radio, picture, name);
  tools.append(label);
}
for (const [i, radio] of [...document.querySelectorAll<HTMLInputElement>('#sizes input')].entries()) {
  radio.addEventListener('change', () => (size = SIZES[i]!));
}

// --- Notices and finds --------------------------------------------------

const reading = (): boolean => slip.open || boxes.open;
const waiting: { title: string; text: string }[] = [];
let clearing = 0;

function tell(title: string, text: string, now = false): void {
  if (now) {
    clearTimeout(clearing);
    clearing = 0;
    waiting.unshift({ title, text });
  } else waiting.push({ title, text });
  if (!clearing) nextNotice();
}

function nextNotice(): void {
  if (reading()) {
    // Behind a dialog, nobody would see it.
    clearing = window.setTimeout(nextNotice, 500);
    return;
  }
  const next = waiting.shift();
  notice.classList.toggle('shown', !!next);
  clearing = next ? window.setTimeout(nextNotice, waiting.length > 3 ? NOTICE_MS / 2 : NOTICE_MS) : 0;
  if (!next) return;
  const title = document.createElement('strong');
  title.textContent = next.title;
  notice.replaceChildren(title, ` ${next.text}`);
}

function count(): void {
  find('#found').textContent = `${found.size} of ${FINDS.length}`;
}

function discover(id: FindId): void {
  if (found.has(id)) return;
  found.add(id);
  write(FOUND_AS, [...found].join(' '));
  count();
  const { name, tells } = FINDS.find((entry) => entry.id === id)!;
  tell(name, found.size === FINDS.length ? `${tells} And that’s everything on the slip.` : tells);
  sound.play('chime');
}

function openSlip(): void {
  find('#slip ol').replaceChildren(
    ...FINDS.map(({ id, name, hint, tells }) => {
      const line = document.createElement('li');
      const title = document.createElement('strong');
      const got = found.has(id);
      line.className = got ? 'got' : '';
      title.textContent = got ? name : 'Not yet';
      line.append(title, ` ${got ? tells : hint}`);
      return line;
    }),
  );
  slip.showModal();
}

// --- Buttons ------------------------------------------------------------

function press(button: string, act: () => void): void {
  find<HTMLButtonElement>(button).addEventListener('click', act);
}
function show(button: string, on: boolean): void {
  find(button).setAttribute('aria-pressed', String(on));
}

function putLid(on: boolean): void {
  lid = on;
  show('#lid', on);
  document.body.classList.toggle('lidded', on);
}
function shake(): void {
  if (paused || world.upended) return;
  world.shake();
  sound.play('splat');
  if (calm.matches) return;
  stage.classList.remove('shaken');
  void stage.offsetWidth; // Start the animation over.
  stage.classList.add('shaken');
}
function pause(on: boolean): void {
  paused = on;
  show('#pause', on);
}
function mute(): void {
  const on = sound.toggle();
  show('#sound', on);
  write(MUTED_AS, on ? 'no' : 'yes');
}

function setPosted(is: boolean): void {
  if (is !== posted) write(POSTED_AS, is ? 'yes' : 'no');
  posted = is;
}

/** Put `next` in the place of the box, which can then be brought back. */
function swapBox(next: World, byPost = false): void {
  if (byPost && !posted) {
    // A box put away earlier makes room, but is not thrown out.
    if (unpack(own, 0)) before = own;
    own = pack(world);
  } else before = pack(world);
  write(OWN_AS, own ?? '');
  write(BEFORE_AS, before ?? '');
  setPosted(byPost);
  world = next;
  show('#snowing', world.snowing);
  pause(false);
  save();
  boxes.close();
}

press('#lid', () => putLid(!lid));
press('#shake', shake);
press('#pause', () => pause(!paused));
press('#sound', mute);
press('#snowing', () => {
  world.snowing = !world.snowing;
  show('#snowing', world.snowing);
});
press('#open-slip', () => {
  letGo();
  openSlip();
});
press('#open-boxes', () => {
  letGo();
  find('#posting').textContent = '';
  find<HTMLButtonElement>('#back').hidden = !unpack(before, 0);
  find<HTMLButtonElement>('#mine').hidden = !unpack(own, 0);
  boxes.showModal();
});
press('#back', () => {
  const last = unpack(before, seed());
  if (last) swapBox(last);
});
press('#mine', () => {
  const mine = unpack(own, seed());
  own = null;
  if (mine) swapBox(mine);
});
find('#scenes').append(
  ...SCENES.map(({ id, name, about }) => {
    const button = document.createElement('button');
    button.type = 'button';
    const title = document.createElement('strong');
    title.textContent = name;
    const text = document.createElement('span');
    text.textContent = about;
    button.append(title, text);
    button.addEventListener('click', () => open(id));
    return button;
  }),
);
function open(id: SceneId): void {
  swapBox(build(id, seed()));
}

press('#send', () => void send());
async function send(): Promise<void> {
  const posting = find('#posting');
  const link = `${location.href.split('#')[0]}#box=${await toLink(pack(world))}`;
  try {
    await navigator.clipboard.writeText(link);
    posting.textContent = 'Link copied. Whoever opens it gets this box, just as it is now.';
  } catch {
    // Not allowed to copy, so put it where it can be copied by hand.
    history.replaceState(null, '', link);
    posting.textContent = 'Copy the address of this page to send this box.';
  }
}

/** A box that somebody sent by link. */
async function receive(): Promise<void> {
  const code = /^#box=(.+)$/.exec(location.hash)?.[1];
  if (!code) return;
  history.replaceState(null, '', location.pathname + location.search);
  const sent = unpack(await fromLink(code), seed());
  if (!sent) {
    tell('Damaged in the post.', 'Part of that link is missing. Here’s your own box instead.', true);
    return;
  }
  letGo();
  swapBox(sent, true);
  tell('Somebody sent you a box.', 'Yours is safe. It’s under Other boxes.', true);
}

// Enter held a moment too long would press whatever gets the focus next.
addEventListener('keydown', (event) => {
  if (event.repeat && event.key === 'Enter' && event.target instanceof HTMLButtonElement) event.preventDefault();
}, true);
addEventListener('keydown', (event) => {
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || reading()) return;
  const act = { l: () => putLid(!lid), s: shake, p: () => pause(!paused), m: mute }[event.key.toLowerCase()];
  act?.();
});

// --- Hands in the box ---------------------------------------------------

interface Hand {
  x: number;
  y: number;
}
/** Every finger that is pouring. */
const hands = new Map<number, Hand>();
let hover: Hand | null = null;
/** Where the arrow keys have got to. */
const aim: Hand = { x: WIDE / 2, y: 30 };
let aiming = false;
let pouring = false;

function place(event: PointerEvent): Hand {
  const box = canvas.getBoundingClientRect();
  return { x: ((event.clientX - box.left) / box.width) * WIDE - 0.5, y: ((event.clientY - box.top) / box.height) * HIGH - 0.5 };
}

const reach = (): number => (tool.way === 'pour' ? size : 1);

function use(from: Hand, to: Hand): void {
  setPosted(false);
  if (tool.way === 'thread') {
    world.thread(Math.round(from.x), Math.round(from.y), Math.round(to.x), Math.round(to.y));
    return;
  }
  if (tool.way !== 'pour') return;
  const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / Math.max(1, size * 0.7)));
  for (let s = 1; s <= steps; s++) world.pour(from.x + ((to.x - from.x) * s) / steps, from.y + ((to.y - from.y) * s) / steps, size, tool.matter!);
}

function putDown({ x, y }: Hand): void {
  setPosted(false);
  const [cx, cy] = [Math.round(x), Math.round(y)];
  if (tool.id === 'star') world.star(cx, cy);
  else if (tool.id === 'seed') world.seed(cx, cy);
  else if (tool.id === 'folk' || tool.id === 'penguin' || tool.id === 'reindeer' || tool.id === 'rocket') {
    if (world.add(tool.id, cx, cy + 3)) sound.play('hop');
    else tell('No room.', 'It’s only a shoebox. Take somebody out first.', true);
  }
}

canvas.addEventListener('pointerdown', (event) => {
  if (event.button !== 0) return;
  const hand = place(event);
  canvas.setPointerCapture(event.pointerId);
  hands.set(event.pointerId, hand);
  aiming = false;
  if (tool.way === 'place') putDown(hand);
  else use(hand, hand);
});
canvas.addEventListener('pointermove', (event) => {
  const to = place(event);
  hover = event.pointerType === 'mouse' ? to : null;
  if (hover && !pouring) aiming = false;
  if (hover && event.buttons === 0) hands.delete(event.pointerId);
  const from = hands.get(event.pointerId);
  if (!from) return;
  use(from, to);
  hands.set(event.pointerId, to);
});
for (const end of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) canvas.addEventListener(end, (event) => hands.delete(event.pointerId));
canvas.addEventListener('pointerleave', () => (hover = null));
canvas.addEventListener('contextmenu', (event) => event.preventDefault());

const ARROWS: Record<string, readonly [number, number]> = { ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, -3], ArrowDown: [0, 3] };
canvas.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const step = ARROWS[event.key];
  if (step) {
    const from = { ...aim };
    aim.x = Math.max(0, Math.min(WIDE - 1, aim.x + step[0]));
    aim.y = Math.max(0, Math.min(HIGH - 1, aim.y + step[1]));
    aiming = true;
    if (pouring) use(from, aim);
  } else if (event.key === ' ' || event.key === 'Enter') {
    aiming = true;
    if (!event.repeat) {
      if (tool.way === 'place') putDown(aim);
      else pouring = true;
    }
  } else return;
  event.preventDefault();
});
canvas.addEventListener('keyup', (event) => {
  if (event.key === ' ' || event.key === 'Enter') pouring = false;
});
canvas.addEventListener('focus', () => (aiming = canvas.matches(':focus-visible')));
canvas.addEventListener('blur', () => (aiming = pouring = false));

function letGo(): void {
  hands.clear();
  pouring = false;
}

// --- Time ---------------------------------------------------------------

function save(): void {
  write(BOX_AS, pack(world));
}

function step(): void {
  if (tool.way === 'pour') {
    for (const hand of hands.values()) use(hand, hand);
    if (pouring) use(aim, aim);
  } else if (tool.way === 'thread' && pouring) use(aim, aim);
  if (paused || reading()) return;
  world.step();
  if (lid && world.tick % 20 === 0 && world.lit() >= GLOWING) world.find('dark');
}

let last = performance.now();
let owed = 0;
let saved = last;
function frame(now: number): void {
  requestAnimationFrame(frame);
  owed = Math.min(owed + now - last, TICK * 4);
  last = now;
  while (owed >= TICK) {
    step();
    owed -= TICK;
  }
  for (const id of world.finds.splice(0)) discover(id);
  for (const noise of world.noises.splice(0)) sound.play(noise);
  const dark = lid ? 1 : 0;
  picture.dark = calm.matches || Math.abs(dark - picture.dark) < 0.02 ? dark : picture.dark + (dark - picture.dark) * 0.09;
  const at = aiming ? aim : hover;
  picture.draw(world, at && { ...at, radius: reach() });
  if (now - saved > SAVE_MS) {
    saved = now;
    save();
  }
}

/** As large as fits. In whole device pixels to a cell, unless that would waste much of a small screen. */
function fit(): void {
  const room = find('#room').getBoundingClientRect();
  const dots = devicePixelRatio || 1;
  const most = Math.max(1, Math.min((room.width * dots) / WIDE, (room.height * dots) / HIGH));
  const scale = most < 4 ? most : Math.floor(most);
  const [width, height] = [Math.floor(WIDE * scale), Math.floor(HIGH * scale)];
  canvas.style.width = `${width / dots}px`;
  canvas.style.height = `${height / dots}px`;
  picture.resize(width, height);
}

document.addEventListener('visibilitychange', () => {
  sound.pause(document.hidden);
  if (document.hidden) {
    letGo();
    save();
  }
});
addEventListener('pagehide', save);
addEventListener('blur', letGo);
addEventListener('resize', fit);
for (const dialog of [slip, boxes]) {
  dialog.addEventListener('click', (event) => {
    const box = dialog.getBoundingClientRect();
    const outside = event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom;
    if (event.target === dialog && outside) dialog.close();
  });
}
new ResizeObserver(fit).observe(find('#room'));
show('#sound', sound.audible);
show('#snowing', world.snowing);
count();
if (!kept) tell('The fire’s gone out.', 'There’s a match on the label. The tree could do with a star, too.');
fit();
requestAnimationFrame(frame);
addEventListener('hashchange', () => void receive());
void receive();
