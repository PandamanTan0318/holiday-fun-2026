import { dog, portrait, type Face, type Pen } from './draw';
import { FAMILY, PICTURES, type Picture, type Who } from './family';
import { lookOf } from './looks';
import { allIn, cross, empty, happy, put, spotsOf, granted, wantsOf, type Places } from './places';
import { drawShot, figure, headOf, HIGH, photograph, spotAt, WIDE } from './scene';
import { CALM, Eyes, GENTLE, lagIn } from './shutter';
import { Sounds } from './sound';
import { crossIn, everybody, goodSoFar, isGood, isLast, readAlbum, SAVED_AS, takenSoFar, type Album, type Taken } from './store';
import { blinked, captionOf, unhappy } from './words';

const MUTED_AS = 'everybody-in:muted';
const ROWS = ['Back row', 'Settee', 'Rug'] as const;
/** What they say while the timer’s going. */
const CHATTER = ['Is it on?', 'It’s counting.', 'Which bit do we look at?', 'The phone, Grandad.', 'I am looking at the phone.', 'Budge up. Let her in.', 'Has everybody got a drink?', 'Shh.', 'Happy New Year, love.', 'Cheese!'] as const;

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
function save(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false; // It lasts as long as the page is open.
  }
}

const scene = find<HTMLCanvasElement>('#scene');
const [frame, spots, queue, words, actions, flash, timer, dialog] = [find<HTMLElement>('#frame'), find<HTMLElement>('#spots'), find<HTMLElement>('#queue'), find<HTMLElement>('#words'), find<HTMLElement>('#actions'), find<HTMLElement>('#flash'), find<HTMLElement>('#timer'), find<HTMLDialogElement>('#album')];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const sounds = new Sounds(read(MUTED_AS) !== 'yes');
const opening = words.innerHTML;

type Stage = 'title' | 'place' | 'ready' | 'timer' | 'look';
let stage: Stage = 'title';
let album: Album = readAlbum(read(SAVED_AS));
let saving = true;
let picture: Picture = PICTURES[0]!;
let places: Places = empty(picture);
/** Whoever’s about to be put somewhere, and whoever’s talking. */
let chosen: Who | null = null;
let shown: Who | null = null;
let carried: Who | null = null;
/** In the last one, whether they’ve told you to get in. */
let called = false;
let eyes: Eyes | null = null;
let misses = 0;
let since = 0;
let taken: Taken | null = null;
let still: HTMLCanvasElement | null = null;
let seconds = 0;
let count = 0;
/** Pictures half arranged, by year. */
const drafts = new Map<number, Places>();

const people = (): readonly Who[] => everybody(picture).filter((who) => who !== 'jean' || called);
const voice = (who: Who): number => {
  const age = picture.year - FAMILY[who].born;
  if (who === 'dog') return 330;
  const high = ['nan', 'mum', 'doreen', 'susan', 'anita', 'maya', 'edie', 'jean'].includes(who);
  return age < 4 ? 420 : age < 14 ? 300 : high ? 205 : 112;
};

function say(...lines: readonly (string | { text: string; kind: string })[]): void {
  words.replaceChildren(
    ...lines.filter((line) => line !== '').map((line) => {
      const p = document.createElement('p');
      p.textContent = typeof line === 'string' ? line : line.text;
      if (typeof line !== 'string') p.className = line.kind;
      return p;
    }),
  );
}

type Action = readonly [label: string, act: () => void, big: boolean, off?: boolean];
let offeredAt = 0;
function offer(...offered: readonly Action[]): void {
  const had = actions.contains(document.activeElement);
  const same = offered.map(([label]) => label).join() === [...actions.children].map((button) => button.textContent).join();
  if (!same) offeredAt = performance.now();
  actions.replaceChildren(
    ...offered.map(([label, act, big, off]) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = big ? 'big' : 'plain';
      button.textContent = label;
      button.disabled = off ?? false;
      button.addEventListener('click', () => {
        // A press meant for the button that was here before.
        if (performance.now() - offeredAt < 250) return;
        sounds.wake();
        act();
      });
      return button;
    }),
  );
  if (had) (actions.querySelector<HTMLButtonElement>('button:enabled') ?? queue.querySelector('button'))?.focus({ preventScroll: true });
}

function to(next: Stage): void {
  letGo();
  stage = next;
  document.body.dataset.stage = next;
  timer.hidden = next !== 'timer';
  find('#under').textContent = next === 'look' && taken ? captionOf(picture, taken) : '';
  find('#year').textContent = next === 'title' ? '' : String(picture.year);
}

/* Putting people in places. */

function open(at: Picture): void {
  picture = at;
  places = drafts.get(at.year) ?? album[at.year]?.places ?? empty(at);
  called = places.includes('jean');
  [chosen, shown, carried, taken, still, misses] = [null, null, null, null, null, 0];
  makeSpots();
  arrange();
}

function makeSpots(): void {
  spots.replaceChildren(
    ...spotsOf(picture).map((_, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.style.left = `${(spotAt(picture, i).x / WIDE) * 100}%`;
      button.addEventListener('click', (event) => press(i, event.detail === 0));
      grabbable(button, () => places[i] ?? null);
      return button;
    }),
  );
}

/** How high up a spot’s head is, which depends whose it is. */
function headAt(i: number): number {
  const who = places[i];
  return who ? headOf(picture, i, who) : spotAt(picture, i).head;
}

function arrange(): void {
  to('place');
  refresh();
}

function refresh(): void {
  const all = spotsOf(picture);
  [...spots.children].forEach((button, i) => {
    const who = places[i] ?? null;
    const { row, at } = all[i]!;
    const upset = who !== null && cross(picture, places, who).length > 0;
    // You can get hold of somebody on the rug by more than their head.
    const low = who !== null && row === 2;
    (button as HTMLElement).style.top = `${((headAt(i) + (low ? 22 : 8)) / HIGH) * 100}%`;
    button.className = [low ? 'low' : '', who ? 'full' : 'empty', who && who === chosen ? 'chosen' : '', upset && who !== carried ? 'cross' : ''].join(' ');
    button.setAttribute('aria-label', `${ROWS[row]}, ${at + 1} of ${picture.rows[row]}: ${who ? `${FAMILY[who].name}${upset ? ', not happy' : ''}` : 'empty'}`);
  });
  const waiting = people().filter((who) => !places.includes(who));
  queue.replaceChildren(
    ...waiting.map((who) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.classList.toggle('chosen', who === chosen);
      button.setAttribute('aria-pressed', String(who === chosen));
      const canvas = document.createElement('canvas');
      canvas.width = 164;
      canvas.height = 136;
      const pen = canvas.getContext('2d')!;
      pen.scale(2, 2);
      pen.translate(41, 40);
      const face: Face = { mood: 0.5, eyes: 1, look: 0 };
      if (who === 'dog') {
        pen.translate(0, 58);
        pen.scale(0.86, 0.86);
        dog(pen, picture.year, face, 0);
      } else {
        pen.scale(0.82, 0.82);
        portrait(pen, lookOf(who, picture.year), face);
      }
      button.append(canvas, who === 'dog' ? 'Dog' : FAMILY[who].name);
      button.addEventListener('click', (event) => {
        if (carried || (dragged && event.detail > 0)) return;
        sounds.pick();
        chosen = chosen === who ? null : who;
        shown = chosen;
        refresh();
        // With the keyboard, the next thing to do is pick somewhere.
        if (event.detail > 0) return;
        if (!chosen) queue.querySelectorAll('button')[waiting.indexOf(who)]?.focus({ preventScroll: true });
        else (spots.querySelector<HTMLButtonElement>('.empty') ?? spots.querySelector('button'))?.focus({ preventScroll: true });
      });
      grabbable(button, () => who);
      return button;
    }),
  );
  talk();
  const ready = allIn(picture, places) && (!called || places.includes('jean'));
  if (isLast(picture)) offer(['Start the timer', called ? startTimer : callYou, true, !ready]);
  else offer(['Say cheese', cheese, true, !ready]);
}

/** Whoever’s been picked says what they want, or else it’s what’s going on this year. */
function talk(): void {
  if (!shown || (shown === 'jean' && !called)) {
    say(picture.story, { text: picture.camera, kind: 'camera' });
    return;
  }
  const age = picture.year - FAMILY[shown].born;
  const { name, is } = FAMILY[shown];
  const p = document.createElement('p');
  const b = document.createElement('b');
  b.textContent = name;
  p.append(b, shown === 'dog' ? '' : shown === 'jean' ? `, ${age}` : `, ${age || 'not one yet'}, ${is}`);
  if (shown === 'jean') say('They’re all looking at you.');
  else {
    say(...wantsOf(picture, shown).map(({ wish, says }) => {
      const got = granted(picture, places, shown!, wish);
      return { text: `“${says}”`, kind: got === true ? 'done' : got === false ? 'cross' : '' };
    }));
  }
  words.prepend(p);
}

function settle(who: Who, at: number | null): void {
  places = put(places, who, at);
  drafts.set(picture.year, places);
  chosen = null;
  shown = who;
  if (at !== null) sounds.settle(voice(who), cross(picture, places, who).length ? -1 : happy(picture, places, who) ? 1 : 0);
  refresh();
}

function press(i: number, keys: boolean): void {
  if (carried || (dragged && !keys)) return;
  if (chosen) {
    settle(chosen, i);
    if (keys) (queue.querySelector('button') ?? actions.querySelector<HTMLButtonElement>('button:enabled'))?.focus({ preventScroll: true });
    return;
  }
  const there = places[i];
  if (!there) return;
  sounds.pick();
  chosen = shown = there;
  refresh();
}

/* Or carrying them there. */

let dragged = false;
const ghost = document.createElement('canvas');
ghost.id = 'carried';

/** The spot under a finger, if there is one. */
function under(x: number, y: number): number {
  const box = frame.getBoundingClientRect();
  const unit = box.width / WIDE;
  const [px, py] = [(x - box.left) / unit, (y - box.top) / unit];
  let best = -1;
  let least = 74;
  spotsOf(picture).forEach((_, i) => {
    const far = Math.hypot(px - spotAt(picture, i).x, (py - headAt(i) - 14) * 1.1);
    if (far < least) [best, least] = [i, far];
  });
  return best;
}

/** The finger that’s got hold of somebody. There’s only ever one. */
let grip: { readonly id: number; readonly x: number; readonly y: number; readonly who: Who } | null = null;

function grabbable(button: HTMLElement, whose: () => Who | null): void {
  button.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || grip) return;
    dragged = false;
    const who = whose();
    if (!who) return;
    grip = { id: event.pointerId, x: event.clientX, y: event.clientY, who };
    button.setPointerCapture(event.pointerId);
  });
}

/** Put whoever’s being carried back where they were. */
function letGo(): void {
  grip = null;
  if (!carried) return;
  ghost.remove();
  carried = chosen = null;
  for (const spot of spots.children) spot.classList.remove('target');
}

function drop(): void {
  const had = carried;
  letGo();
  if (had) refresh();
}

// On the window, because the button somebody was picked up by may have gone.
addEventListener('pointermove', (event) => {
  if (!grip || event.pointerId !== grip.id) return;
  if (!event.buttons) {
    // Let go of somewhere we couldn’t see it.
    drop();
    return;
  }
  if (!carried) {
    if (Math.hypot(event.clientX - grip.x, event.clientY - grip.y) < 8) return;
    dragged = true;
    carried = chosen = shown = grip.who;
    lift(grip.who);
    talk();
  }
  ghost.style.left = `${event.clientX}px`;
  ghost.style.top = `${event.clientY}px`;
  const target = under(event.clientX, event.clientY);
  [...spots.children].forEach((spot, i) => spot.classList.toggle('target', i === target));
});
addEventListener('pointerup', (event) => {
  if (!grip || event.pointerId !== grip.id) return;
  const who = carried;
  letGo();
  if (!who) return;
  const target = under(event.clientX, event.clientY);
  const box = frame.getBoundingClientRect();
  const outside = event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom;
  if (target >= 0) settle(who, target);
  else if (outside) settle(who, null);
  else refresh();
});
addEventListener('pointercancel', (event) => {
  if (event.pointerId === grip?.id) drop();
});

function lift(who: Who): void {
  const unit = frame.getBoundingClientRect().width / WIDE;
  const sharp = Math.min(2, devicePixelRatio || 1);
  [ghost.width, ghost.height] = [110 * unit * sharp, 230 * unit * sharp];
  ghost.style.width = `${110 * unit}px`;
  const pen = ghost.getContext('2d')!;
  pen.scale(unit * sharp, unit * sharp);
  pen.translate(55, who === 'dog' ? 130 : 226);
  figure(pen, picture.year, who, 0, { mood: 0.2, eyes: 1, look: 0 }, 0);
  document.body.append(ghost);
}

/* Taking it. */

function cheese(): void {
  chosen = shown = null;
  eyes = new Eyes(people(), Math.random, misses >= 2 || calm.matches ? GENTLE : CALM);
  since = seconds;
  taken = still = null;
  to('ready');
  queue.replaceChildren();
  const lag = lagIn(picture.year);
  const upset = crossIn(picture, places);
  say(misses ? 'Again. Everybody keep still.' : 'Press when nobody’s blinking.', lag ? 'It’s digital, so press a little bit before that.' : '', upset.length ? { text: unhappy(picture, { places, shut: [] }), kind: 'cross' } : '');
  offer(['Press', snap, true], ['Move somebody', arrange, false]);
}

let snapping = 0;
function snap(): void {
  if (stage !== 'ready' || snapping) return;
  snapping = window.setTimeout(() => {
    snapping = 0;
    if (stage === 'ready' && eyes) finish(eyes.shut(seconds - since));
  }, lagIn(picture.year) * 1000);
}

function finish(shut: readonly Who[]): void {
  taken = { places, shut };
  const upset = crossIn(picture, places);
  still = photograph(picture, places, shut, (who) => (upset.includes(who) ? -1 : 1));
  sounds.shutter(picture.year);
  flash.classList.remove('off');
  void flash.offsetWidth;
  flash.classList.add('off');
  to('look');
  if (shut.length) misses++;
  const good = isGood(picture, taken);
  const keep: Action = ['Put it in the album', keepIt, good];
  say(good ? (isLast(picture) ? 'That’s the one. That’s everybody.' : 'Everybody in, and everybody looking. That’s the one.') : { text: unhappy(picture, taken), kind: '' }, blinked(taken));
  if (good) offer(keep, ['One more', isLast(picture) ? startTimer : cheese, false]);
  else offer(...(shut.length ? [['One more', cheese, true] as Action] : []), ...(upset.length ? [['Move somebody', arrange, !shut.length] as Action] : []), keep);
}

function keepIt(): void {
  if (!taken) return;
  sounds.kept(isGood(picture, taken));
  keep({ [picture.year]: taken });
  drafts.delete(picture.year);
  const next = PICTURES.find(({ year }) => !album[year]);
  if (next && !isLast(picture)) open(next);
  else {
    title();
    openAlbum();
  }
}

function keep(changes: Album): void {
  // Another tab may have taken some too.
  album = { ...album, ...(saving ? readAlbum(read(SAVED_AS)) : {}), ...changes };
  saving = save(SAVED_AS, JSON.stringify(album));
}

/* The last one. */

function callYou(): void {
  called = true;
  shown = null;
  refresh();
  say('“Where are you going?”', '“There’s a gap. What did you think the gap was for?”', '“Get in!”');
  chosen = 'jean';
  queue.querySelector('button')?.classList.add('chosen');
  // Pressed from the keyboard, so the gap’s next.
  if (queue.contains(document.activeElement)) spots.querySelector<HTMLButtonElement>('.empty')?.focus({ preventScroll: true });
  sounds.settle(200, 1);
}

function startTimer(): void {
  chosen = shown = null;
  taken = still = null;
  eyes = null;
  count = 10;
  since = seconds;
  to('timer');
  queue.replaceChildren();
  timer.textContent = '10';
  say(`“${CHATTER[0]}”`);
  sounds.beep(false);
  offer(['Stop the timer', arrange, false]);
}

function tickTimer(): void {
  const left = 10 - Math.floor((seconds - since) / 0.95);
  if (left === count) return;
  count = left;
  if (left <= 0) {
    finish([]);
    return;
  }
  timer.textContent = String(left);
  sounds.beep(left < 3);
  say(`“${CHATTER[10 - left]!}”`);
}

/* The album. */

function title(): void {
  const next = PICTURES.find(({ year }) => !album[year]);
  picture = next ?? PICTURES[PICTURES.length - 1]!;
  places = next ? empty(picture) : album[picture.year]!.places;
  [chosen, shown, carried, taken, still] = [null, null, null, null, null];
  to('title');
  queue.replaceChildren();
  words.innerHTML = opening;
  const first = !takenSoFar(album);
  if (next) offer([first ? 'Start in 1956' : `Carry on in ${next.year}`, () => open(next), true], ...(first ? [] : [['Look at the album', openAlbum, false] as Action]));
  else offer(['Look at the album', openAlbum, true]);
}

const prints = new Map<number, { key: string; canvas: HTMLCanvasElement }>();
function printOf(at: Picture): HTMLCanvasElement {
  const shot = album[at.year]!;
  const key = JSON.stringify(shot);
  const had = prints.get(at.year);
  if (had?.key === key) return had.canvas;
  const upset = crossIn(at, shot.places);
  const canvas = photograph(at, shot.places, shot.shut, (who) => (upset.includes(who) ? -1 : 1));
  prints.set(at.year, { key, canvas });
  return canvas;
}

/** What’s written on it, which changes when you look closer. */
function relabel(closer: boolean): void {
  const all = takenSoFar(album) === PICTURES.length;
  const good = goodSoFar(album);
  const next = PICTURES.find(({ year }) => !album[year]);
  dialog.classList.toggle('closer', closer);
  const lost = saving ? '' : ' This browser won’t keep it once you close the page, though.';
  find('#album-note').textContent = (closer
    ? 'You were in every one of them.'
    : all
      ? `Seventy years. ${good === PICTURES.length ? 'Everybody’s happy and nobody’s blinking, in all eight.' : `Everybody’s happy and nobody’s blinking in ${good} of the eight.`} There’s something else in them, though.`
      : takenSoFar(album) ? 'Press one to take it again.' : 'Nothing in it yet.') + lost;
  find<HTMLElement>('#closer').hidden = !all;
  find('#closer').textContent = closer ? 'Step back' : 'Look in the mirror';
  dialog.querySelectorAll('.caption').forEach((caption, i) => {
    const at = PICTURES[i]!;
    const shot = album[at.year];
    const age = at.year - FAMILY.jean.born;
    caption.textContent = closer ? `You, ${age}.${isLast(at) ? ' Nobody’s holding the camera.' : ''}` : shot ? captionOf(at, shot) : at === next ? `${at.year}. Not taken yet.` : String(at.year);
  });
}

function fillAlbum(): void {
  const waiting: [HTMLElement, Picture][] = [];
  const next = PICTURES.find(({ year }) => !album[year]);
  find('#photos').replaceChildren(
    ...PICTURES.map((at) => {
      const shot = album[at.year];
      const item = document.createElement('li');
      item.className = shot ? '' : 'none';
      const button = document.createElement('button');
      button.type = 'button';
      button.disabled = !shot && at !== next;
      button.addEventListener('click', () => {
        dialog.close();
        open(at);
      });
      const [print, caption] = [document.createElement('span'), document.createElement('span')];
      [print.className, caption.className] = ['print', 'caption'];
      if (shot && prints.get(at.year)?.key === JSON.stringify(shot)) print.append(printOf(at));
      else if (shot) waiting.push([print, at]);
      button.append(print, caption);
      item.append(button);
      return item;
    }),
  );
  relabel(dialog.classList.contains('closer'));
  // One at a time, because a slow phone takes a while over each.
  const develop = (): void => {
    const one = waiting.shift();
    if (!one?.[0].isConnected || !album[one[1].year]) return;
    one[0].append(printOf(one[1]));
    requestAnimationFrame(develop);
  };
  requestAnimationFrame(develop);
}

function openAlbum(): void {
  drop();
  if (stage === 'ready' || stage === 'timer') arrange();
  dialog.classList.remove('closer');
  fillAlbum();
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  find<HTMLElement>('#album-title').focus({ preventScroll: true });
}

find('#open-album').addEventListener('click', openAlbum);
find('#closer').addEventListener('click', () => {
  const closer = !dialog.classList.contains('closer');
  dialog.scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' });
  relabel(closer);
});
for (const shut of document.querySelectorAll('[data-shut]')) shut.addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (event) => {
  if (event.target !== dialog) return;
  const { left, right, top, bottom } = dialog.getBoundingClientRect();
  if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) dialog.close();
});

/* The picture itself. */

function draw(): void {
  const { width } = scene.getBoundingClientRect();
  if (width < 2) return;
  const wide = Math.round(Math.min(WIDE * 2, width * Math.min(2, devicePixelRatio || 1)));
  const high = Math.round((wide * HIGH) / WIDE);
  if (scene.width !== wide || scene.height !== high) [scene.width, scene.height] = [wide, high];
  const pen: Pen = scene.getContext('2d')!;
  if (still) {
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.drawImage(still, 0, 0, wide, high);
    return;
  }
  pen.setTransform(wide / WIDE, 0, 0, wide / WIDE, 0, 0);
  const all = everybody(picture);
  const posing = stage === 'ready' || stage === 'timer' || stage === 'title';
  drawShot(pen, {
    picture, places, seconds: calm.matches ? 0 : seconds, carried,
    face: (who) => {
      const n = all.indexOf(who);
      const upset = cross(picture, places, who).length > 0;
      const idle = calm.matches || (seconds + n * 1.37) % 4.3 > 0.16 ? 1 : 0;
      return {
        mood: upset ? -1 : posing || happy(picture, places, who) ? 1 : 0.2,
        eyes: stage === 'ready' && eyes ? eyes.open(who, seconds - since) : idle,
        look: posing || calm.matches ? 0 : Math.sin(seconds * 0.5 + n * 2.1) > 0.55 ? 1 : Math.sin(seconds * 0.43 + n * 1.3) < -0.6 ? -1 : 0,
      };
    },
  });
}

let last = 0;
function loop(time: number): void {
  requestAnimationFrame(loop);
  const passed = Math.min(0.1, (time - last) / 1000);
  last = time;
  if (document.hidden) return;
  seconds += passed;
  sounds.play();
  if (stage === 'timer') tickTimer();
  draw();
}

addEventListener('keydown', (event) => {
  // Held down, Enter would press whatever comes next as well.
  if (event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault();
  if (dialog.open || event.repeat) return;
  if (event.key === ' ' && stage === 'ready' && !(document.activeElement instanceof HTMLButtonElement)) {
    event.preventDefault();
    snap();
  }
  if (event.key === 'Escape' && stage === 'place' && chosen) {
    letGo();
    chosen = null;
    refresh();
  }
});
frame.addEventListener('click', () => {
  if (stage === 'ready' && performance.now() - offeredAt > 250) snap();
});
document.addEventListener('visibilitychange', () => sounds.rest(document.hidden));
const catchUp = (): void => {
  album = readAlbum(read(SAVED_AS));
  if (stage === 'title') title();
  if (dialog.open) fillAlbum();
};
addEventListener('storage', (event) => {
  if (event.key === SAVED_AS || event.key === null) catchUp();
});
addEventListener('pageshow', (event) => {
  if (event.persisted && saving) catchUp();
});

const soundButton = find<HTMLButtonElement>('#sound');
const showSound = (): void => soundButton.setAttribute('aria-pressed', String(sounds.playing));
soundButton.addEventListener('click', () => {
  sounds.playing = !sounds.playing;
  sounds.wake();
  save(MUTED_AS, sounds.playing ? 'no' : 'yes');
  showSound();
});
showSound();
title();
document.body.dataset.ready = '';
requestAnimationFrame((time) => {
  last = time;
  loop(time);
});
