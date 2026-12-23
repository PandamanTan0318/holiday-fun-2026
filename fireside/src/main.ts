import { Sound } from './audio';
import { AGAIN, CAPTIONS, FINALE } from './captions';
import { Finds, FINDS, SAVED_AS, type Find } from './finds';
import { EDGE } from './room';
import { Scene, SPOTS, Stage, type PetName, type Spot } from './scene';
import { strikes, Yarn } from './toys';

const MUTED_AS = 'winters-nap:muted';
/** How long until the page is only a fire and some pets. */
const IDLE_MS = 5000;
/** At least this much of the room is always in view, in room units. */
const VIEW = { w: 620, h: 900 } as const;
/** More pixels than this cost more than they show. */
const MOST_PIXELS = 3_600_000;
/** How far a press may slide and still count as a click, in CSS pixels. */
const SLIP = 9;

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
    // The room works without a memory.
  }
}

const canvas = find<HTMLCanvasElement>('#room');
const pen = canvas.getContext('2d');
const spots = find<HTMLElement>('#spots');
const caption = find<HTMLElement>('#caption');
const tally = find<HTMLElement>('#tally');
const soundButton = find<HTMLButtonElement>('#sound');
const wideButton = find<HTMLButtonElement>('#wide');

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const sound = new Sound();
const finds = new Finds(read(SAVED_AS));
const scene = new Scene((noise, loud) => {
  if (noise === 'pop') sound.pop(loud);
  else sound[noise]();
});
const stage = new Stage();

/* The camera. Narrow screens see part of the room and can look around. */

const view = { scale: 1, w: 1600, h: 900, top: -610, ratio: 1 };
let camera = 0;
let aim = 0;
let drift = 0;
let touched = performance.now();

const reach = (): number => Math.max(0, EDGE - 20 - view.w / 2);
const within = (x: number): number => Math.min(reach(), Math.max(-reach(), x));

function measure(): void {
  const { clientWidth, clientHeight } = document.documentElement;
  if (!clientWidth || !clientHeight) return;
  view.scale = Math.min(clientWidth / VIEW.w, clientHeight / VIEW.h);
  view.w = clientWidth / view.scale;
  view.h = clientHeight / view.scale;
  // Tall screens show more floor and rather more wall.
  view.top = -610 - (view.h - VIEW.h) * 0.68;
  view.ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(MOST_PIXELS / (clientWidth * clientHeight)));
  canvas.width = Math.round(clientWidth * view.ratio);
  canvas.height = Math.round(clientHeight * view.ratio);
  aim = within(aim);
  camera = within(camera);
}

/* Finding things. */

const said = new Map<string, number>();
let hush = 0;

function say(text: string): void {
  caption.textContent = text;
  caption.classList.add('shown');
  clearTimeout(hush);
  hush = window.setTimeout(() => caption.classList.remove('shown'), 2600 + text.length * 45);
}

function sayNext(from: keyof typeof CAPTIONS): void {
  const turn = said.get(from) ?? 0;
  said.set(from, turn + 1);
  say(CAPTIONS[from][turn % CAPTIONS[from].length]!);
}

function showTally(): void {
  scene.lit = finds.count;
  tally.textContent = finds.complete ? 'Every bulb is lit' : `${finds.count} of ${FINDS.length} bulbs lit`;
}

function found(find: Find): void {
  if (!finds.add(find)) return;
  save(SAVED_AS, finds.toString());
  showTally();
  sound.jingle(finds.count);
  if (!finds.complete) return;
  // Let the last surprise finish first.
  setTimeout(() => {
    if (!finds.complete || scene.guestHere) return;
    scene.welcome(!calm.matches);
    sound.fanfare();
    say(FINALE);
    aim = within(300);
  }, 2600);
}

const isPet = (id: Spot['id']): id is PetName => id in scene.pets;

function press(id: Spot['id']): void {
  if (isPet(id)) {
    scene.pat(id);
    if (id === 'pudding') sound.woof();
    else if (id === 'fig') sound.woof(1.9);
    else {
      sound.purr();
      if (id === 'soot') sound.mew(0.8);
    }
    sayNext(id);
    found(id);
    return;
  }
  switch (id) {
    case 'treats':
      scene.treat();
      sayNext(id);
      break;
    case 'fire':
      sound.whoosh();
      sayNext(scene.feedFire() ? 'boots' : id);
      break;
    case 'yarn':
      scene.rollYarn();
      sayNext(id);
      break;
    case 'cookies':
      if (!scene.eatCookie()) {
        say('Somebody is baking more.');
        return;
      }
      sound.crunch();
      say(CAPTIONS.cookies[2 - scene.cookies]!);
      break;
    case 'kitten':
      scene.peek(2);
      sound.mew(1.7);
      sayNext(id);
      break;
    case 'clock': {
      const times = strikes(new Date().getHours());
      scene.strike(times);
      sound.chime(times);
      sound.squeak();
      sayNext(id);
      break;
    }
    case 'window':
      scene.passBy();
      sayNext(id);
      break;
    case 'tree':
      scene.nextShow();
      sound.jingle(7);
      sayNext(id);
      break;
    case 'portrait':
      if (scene.guestHere) {
        scene.farewell();
        finds.clear();
        save(SAVED_AS, '');
        showTally();
        say(AGAIN);
      } else {
        scene.blink();
        sayNext(id);
      }
      return;
    default: {
      const i = Number(id.slice(-1));
      scene.peek(i);
      sound.jingle(-5);
      say(CAPTIONS.stocking[Math.min(i, 2)]!);
      return;
    }
  }
  found(id);
}

/* Every clickable thing is a real button, so that keys and screen readers work too. */

const buttons = new Map<Spot['id'], HTMLButtonElement>();
for (const spot of SPOTS) {
  const button = document.createElement('button');
  button.type = 'button';
  button.id = `spot-${spot.id}`;
  button.setAttribute('aria-label', spot.name);
  button.style.cssText = `left:${spot.x}px;top:${spot.y}px;width:${spot.w}px;height:${spot.h}px`;
  button.addEventListener('click', () => press(spot.id));
  button.addEventListener('focus', () => {
    // Bring it into view when it was reached with the keyboard.
    const middle = spot.x + spot.w / 2;
    if (button.matches(':focus-visible') && Math.abs(middle - camera) > view.w / 2 - spot.w / 2) aim = within(middle);
  });
  spots.append(button);
  buttons.set(spot.id, button);
}

/* Looking around, and being left alone. */

function stir(): void {
  touched = performance.now();
  document.body.classList.remove('idle');
}

let from: { x: number; aim: number } | null = null;
let dragged = false;
/** Whether this press only brings the faded controls back. */
let waking = false;

addEventListener('pointerdown', (event) => {
  waking = document.body.classList.contains('idle');
  stir();
  sound.start();
  if (event.button !== 0) return;
  from = { x: event.clientX, aim };
  dragged = false;
});
addEventListener('pointermove', (event) => {
  stir();
  const x = event.clientX / view.scale + camera - view.w / 2;
  const y = event.clientY / view.scale + view.top;
  scene.gaze = { x: Math.max(-1, Math.min(1, x / 420)), y: Math.max(-1, Math.min(1, (y - 40) / 260)) };
  if (!from || !reach()) return;
  const pull = event.clientX - from.x;
  if (Math.abs(pull) > SLIP) dragged = true;
  if (dragged) aim = camera = within(from.aim - pull / view.scale);
});
for (const event of ['pointerup', 'pointercancel'] as const) addEventListener(event, () => (from = null));
addEventListener(
  'click',
  (event) => {
    // A drag ends in a click as well, and nobody means to press a control they
    // cannot see. A key press has no pointer, so it always counts.
    const unseen = waking && !!(event.target as Element).closest('#controls');
    if ((dragged || unseen) && event.detail > 0) {
      event.preventDefault();
      event.stopPropagation();
    }
    dragged = false;
  },
  true,
);
addEventListener(
  'wheel',
  (event) => {
    stir();
    aim = within(aim + (event.deltaX + event.deltaY) / view.scale);
  },
  { passive: true },
);
addEventListener('keydown', (event) => {
  stir();
  sound.start();
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.key === 'm' || event.key === 'M') soundButton.click();
  else if (event.key === 'f' || event.key === 'F') wideButton.click();
  else if (event.key === 'ArrowLeft') aim = within(aim - 160);
  else if (event.key === 'ArrowRight') aim = within(aim + 160);
});

/* The controls. */

function showSound(): void {
  soundButton.setAttribute('aria-pressed', String(sound.audible));
}
sound.set(read(MUTED_AS) !== '1');
showSound();
soundButton.addEventListener('click', () => {
  save(MUTED_AS, sound.toggle() ? '0' : '1');
  sound.start();
  showSound();
});

let awake: WakeLockSentinel | null = null;
/** A screensaver is no use if the screen goes to sleep behind it. */
async function keepAwake(): Promise<void> {
  try {
    if (document.fullscreenElement && document.visibilityState === 'visible') awake = await navigator.wakeLock.request('screen');
    else {
      await awake?.release();
      awake = null;
    }
  } catch {
    // Not supported, or the battery is low.
  }
}
wideButton.hidden = !document.fullscreenEnabled;
wideButton.addEventListener('click', () => {
  void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => undefined);
});
document.addEventListener('fullscreenchange', () => {
  wideButton.setAttribute('aria-pressed', String(!!document.fullscreenElement));
  void keepAwake();
});
document.addEventListener('visibilitychange', () => {
  void keepAwake();
  // Quiet while nobody is looking at the fire.
  sound.pause(document.hidden);
});

function motion(): void {
  scene.calm = scene.fire.calm = calm.matches;
}
motion();
calm.addEventListener('change', motion);

showTally();
if (finds.complete) scene.welcome(false);
new ResizeObserver(measure).observe(document.documentElement);
measure();

let previous = performance.now();
function frame(now: number): void {
  const seconds = Math.min(0.05, Math.max(0, (now - previous) / 1000));
  previous = now;
  const idle = now - touched;
  if (idle > IDLE_MS && !document.activeElement?.matches(':focus-visible')) document.body.classList.add('idle');
  if (idle > IDLE_MS * 2) {
    // Left alone, the pets look at the fire, or at nothing much.
    scene.gaze = { x: Math.sin(now / 5300) * 0.7, y: Math.sin(now / 7100) * 0.4 };
    if (!calm.matches && reach()) {
      drift += seconds;
      aim = Math.sin(drift / 16) * reach() * 0.8;
    }
  }
  camera += (aim - camera) * (1 - Math.exp(-seconds * (idle > IDLE_MS * 2 ? 0.5 : 6)));
  scene.advance(seconds);

  const left = camera - view.w / 2;
  if (pen) stage.draw(pen, scene, left, view.top, view.w, view.h, view.scale * view.ratio, new Date());
  spots.style.transform = `scale(${view.scale}) translate(${-left}px, ${-view.top}px)`;
  const yarn = buttons.get('yarn');
  if (yarn) yarn.style.transform = `translateX(${scene.yarn.x - Yarn.HOME}px)`;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
