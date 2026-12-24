import { Sound } from './audio';
import { CLIP, paintCat, paintFloor, paintKnot, paintPaw } from './board';
import { Game } from './game';
import type { Point } from './geometry';
import { HOUSE, paintHouse } from './house';
import { BOARD, BOXES, specOf } from './knots';
import { afterSolving, boxAfter, GOLD_AS, HOUSE_AS, KNOT_AS, MUTED_AS, readGold, readKnot, readProgress, writeGold, writeKnot, type Progress } from './store';

/** How long the light takes to run round before the house is shown. */
const PARTY_MS = 1400;
const PAW_MS = 700;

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

function write(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // It still plays, and forgets.
  }
}

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const floor = find<HTMLElement>('#floor');
const board = find<HTMLCanvasElement>('#board');
const peek = find<HTMLCanvasElement>('#peek canvas');
const card = find<HTMLDialogElement>('#card');
const big = find<HTMLCanvasElement>('#card canvas');
const status = find('#status');
const sound = new Sound(read(MUTED_AS) === '1');
const rug = document.createElement('canvas');
// Not painted yet, whatever size the board turns out to be.
rug.width = 0;

let progress: Progress = readProgress(read(HOUSE_AS));
let gold = readGold(read(GOLD_AS));
let game = open(boxAfter(progress));
let chosen: number | null = null;
let held: { pointer: number; clip: number; dx: number; dy: number; from: Point } | null = null;
/** The clip that the arrow keys are walking along. However many steps it takes, that is one tug. */
let walking: number | null = null;
let solvedAt: number | null = null;
/** Whether the box just solved puts a new string up, and is not one done over again. */
let hanging = true;
let showing: ReturnType<typeof setTimeout> | undefined;
/** The string that has just gone up, and since when its bulbs have been coming on. */
let fresh: { box: number; at: number } | null = null;
let paw: { to: Point; at: number } | null = null;

function open(box: number): Game {
  const saved = readKnot(read(KNOT_AS));
  const next = new Game(box, saved?.box === box ? saved : undefined);
  // A knot saved already solved would never be let go of again.
  return next.solved ? new Game(box) : next;
}

function save(): void {
  // Another tab has moved on: leave its half-done box alone.
  if (game.box < boxAfter(readProgress(read(HOUSE_AS)))) return;
  write(KNOT_AS, writeKnot({ box: game.box, clips: game.clips, tugs: game.tugs, cat: game.cat }));
}

/** Drop the half-done knot, unless another tab has since saved one of its own. */
function forget(): void {
  const saved = readKnot(read(KNOT_AS));
  if (!saved || saved.box === game.box) write(KNOT_AS, null);
}

function label(): void {
  const { name, nails } = specOf(game.box);
  const house = game.box < BOXES.length;
  find('#box-name').textContent = house ? `Box ${game.box + 1} of ${BOXES.length}` : `From the shed, no. ${game.box - BOXES.length + 1}`;
  find('#box-for').textContent = house ? `For ${name}` : 'For the sheer fun of it';
  find('#nails').toggleAttribute('hidden', nails === 0);
  count();
}

function count(): void {
  find('#caught').textContent = game.caught === 0 ? 'All free!' : game.caught === 1 ? '1 wire caught' : `${game.caught} wires caught`;
  find('#tugs').textContent = game.tugs === 1 ? '1 tug' : `${game.tugs} tugs`;
  const aim = find('#aim');
  // There is no gold in the shed.
  aim.toggleAttribute('hidden', game.box >= BOXES.length);
  aim.textContent = game.cat > 0 ? 'No gold with the cat’s help' : game.tugs > game.par ? `Gold was ${game.par} tugs` : `Gold in ${game.par} tugs`;
  find<HTMLButtonElement>('#undo').disabled = !game.undoable || solvedAt !== null;
}

/** After any change to where the clips are. */
function changed(before: number): void {
  if (game.caught < before && !game.solved) sound.free(game.caught);
  count();
  repaint();
}

/** A clip has been let go: count it, unless it is still the same tug, keep it, and see if that did it. */
function settle(tugged = true): void {
  if (tugged) game.tugs++;
  count();
  save();
  if (!game.solved || solvedAt !== null) return;
  solvedAt = performance.now();
  held = null;
  chosen = null;
  // Whether it is a string the house did not have yet.
  hanging = game.box >= boxAfter(progress);
  progress = afterSolving(readProgress(read(HOUSE_AS)), game.box);
  write(HOUSE_AS, JSON.stringify(progress));
  if (game.box < BOXES.length && game.golden) {
    // Another tab may have earned some, too.
    gold = readGold(read(GOLD_AS)).map((is, box) => is || gold[box]! || box === game.box);
    write(GOLD_AS, writeGold(gold));
  }
  forget();
  count();
  status.textContent = 'Every wire is free!';
  sound.solved();
  showing = setTimeout(() => show(true), calm.matches ? 300 : PARTY_MS);
  repaint();
}

/** Open the card with the house on it. `won` after a box, or else just to look. */
function show(won: boolean): void {
  if (card.open) return;
  const finished = progress.hung === BOXES.length;
  const replay = won && !hanging;
  const title = find('#card-title');
  const words = find('#card-words');
  if (!won) {
    title.textContent = 'The house so far';
    words.textContent = progress.hung === 0 ? 'Dark as a coal hole. Untangle something.' : `${progress.hung} of ${BOXES.length} strings are up.`;
  } else if (replay) {
    title.textContent = game.golden ? 'Gold!' : 'Untangled again';
    words.textContent = `${game.tugs === 1 ? '1 tug' : `${game.tugs} tugs`} for ${specOf(game.box).name}. ${game.golden ? 'You can’t do better than that.' : aimFor(game)}`;
  } else if (game.box === BOXES.length - 1) {
    title.textContent = 'Merry Christmas!';
    words.textContent = 'Every string is up. The neighbours can see it from here, and possibly from space.';
  } else if (game.box < BOXES.length) {
    title.textContent = 'Lit!';
    words.textContent = `That one goes on ${specOf(game.box).name}${game.golden ? ', and it’s a gold one' : ''}. ${BOXES.length - progress.hung} to go.`;
  } else {
    title.textContent = 'Another one done';
    words.textContent = 'It goes back in the shed, where it will tangle itself again by next year.';
  }
  const next = find<HTMLButtonElement>('#next');
  next.textContent = !won ? 'Back to the knot' : replay ? 'Back to where you were' : !finished ? 'Open the next box' : 'Rummage in the shed';
  // Out of an old box without having to finish it.
  find('#return').toggleAttribute('hidden', won || game.box >= boxAfter(progress));
  find('#again').toggleAttribute('hidden', !finished);
  find('#card').setAttribute('data-won', String(won));
  listStrings();
  fresh = won && game.box < BOXES.length ? { box: game.box, at: performance.now() } : null;
  card.showModal();
  repaint();
}

const aimFor = ({ cat, par }: Game): string => (cat > 0 ? 'The cat did her bit, so it isn’t gold.' : `Do it in ${par} for a gold one.`);

/** A button for each string, to untangle any that are up once more. */
function listStrings(): void {
  const open = boxAfter(progress);
  find('#strings').replaceChildren(...BOXES.map(({ name }, box) => {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = String(box + 1);
    button.disabled = box > open;
    button.classList.toggle('gold', gold[box]);
    button.title = `${name[0]!.toUpperCase()}${name.slice(1)}`;
    button.setAttribute('aria-label', `Box ${box + 1}, ${name}${box > open ? ', not yet' : gold[box] ? ', gold' : ''}`);
    if (box === game.box) button.setAttribute('aria-current', 'true');
    button.addEventListener('click', () => {
      // The one that is already out stays as it is.
      if (box !== game.box || solvedAt !== null) goTo = box;
      card.close();
    });
    item.append(button);
    return item;
  }));
}
/** The box to open when the card closes, if one was picked. */
let goTo: number | null = null;

function start(box: number): void {
  clearTimeout(showing);
  solvedAt = null;
  held = null;
  chosen = null;
  walking = null;
  paw = null;
  game = open(box);
  label();
  status.textContent = `${find('#box-name').textContent}. ${game.caught} wires caught.`;
  repaint();
}

card.addEventListener('close', () => {
  again.textContent = AGAIN;
  delete again.dataset.sure;
  if (solvedAt !== null || goTo !== null) {
    const box = goTo ?? boxAfter(progress);
    goTo = null;
    start(box);
    board.focus({ preventScroll: true });
  }
  repaint();
});
find('#next').addEventListener('click', () => card.close());
find('#return').addEventListener('click', () => {
  goTo = boxAfter(progress);
  card.close();
});
const again = find<HTMLButtonElement>('#again');
const AGAIN = again.textContent;
again.addEventListener('click', (event) => {
  // The second half of a double-click is not a second thought.
  if (event.detail > 1) return;
  // It undoes everything, so it asks once.
  if (!again.dataset.sure) {
    again.dataset.sure = 'yes';
    again.textContent = 'Press again to take it all down';
    return;
  }
  progress = { hung: 0, shed: 0 };
  write(HOUSE_AS, null);
  write(KNOT_AS, null);
  write(GOLD_AS, null);
  gold = readGold(null);
  solvedAt = null;
  card.close();
  start(0);
});
find('#peek').addEventListener('click', () => {
  if (!held) show(solvedAt !== null);
});

function help(): void {
  if (solvedAt !== null || held || paw) return;
  const before = game.caught;
  const clip = game.help();
  if (clip === null) return;
  walking = null;
  paw = { to: game.clips[clip]!, at: performance.now() };
  chosen = clip;
  sound.meow();
  status.textContent = 'The cat bats a clip into place.';
  changed(before);
  settle();
}

function undo(): void {
  if (solvedAt !== null || held || paw) return;
  const before = game.caught;
  walking = null;
  chosen = game.undo() ?? chosen;
  changed(before);
  save();
  status.textContent = game.caught === 1 ? '1 wire caught.' : `${game.caught} wires caught.`;
}

function restart(): void {
  if (solvedAt !== null) return;
  forget();
  start(game.box);
}

find('#cat').addEventListener('click', () => {
  sound.wake();
  help();
});
find('#restart').addEventListener('click', restart);
const undoButton = find<HTMLButtonElement>('#undo');
undoButton.addEventListener('click', () => {
  undo();
  // The button has just gone out under the finger that pressed it.
  if (undoButton.disabled) board.focus({ preventScroll: true });
});

const mute = find<HTMLButtonElement>('#sound');
function toggleSound(): void {
  sound.muted = !sound.muted;
  write(MUTED_AS, sound.muted ? '1' : null);
  mute.setAttribute('aria-pressed', String(!sound.muted));
  sound.wake();
}
mute.setAttribute('aria-pressed', String(!sound.muted));
mute.addEventListener('click', toggleSound);

/** Where on the board an event is. */
function spot(event: PointerEvent): Point {
  const { left, top, width, height } = board.getBoundingClientRect();
  return { x: ((event.clientX - left) / width) * BOARD, y: ((event.clientY - top) / height) * BOARD };
}

board.addEventListener('pointerdown', (event) => {
  // One hand at a time.
  if (held || solvedAt !== null || event.button !== 0) return;
  sound.wake();
  const at = spot(event);
  // A finger gets the nearest loose clip within 26 CSS pixels.
  const reach = Math.max(CLIP * 1.6, (26 * BOARD) / board.getBoundingClientRect().width);
  let best: number | null = null;
  let near = reach;
  game.clips.forEach((clip, i) => {
    const far = Math.hypot(clip.x - at.x, clip.y - at.y);
    if (far < near && !game.knot.nailed[i]) [best, near] = [i, far];
  });
  if (best === null) return;
  const clip = game.clips[best]!;
  held = { pointer: event.pointerId, clip: best, dx: clip.x - at.x, dy: clip.y - at.y, from: clip };
  chosen = best;
  walking = null;
  board.setPointerCapture(event.pointerId);
  event.preventDefault();
  repaint();
});
board.addEventListener('pointermove', (event) => {
  if (held?.pointer !== event.pointerId) return;
  const at = spot(event);
  const before = game.caught;
  game.move(held.clip, { x: at.x + held.dx, y: at.y + held.dy });
  changed(before);
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
  board.addEventListener(type, (event) => {
    if (held?.pointer !== event.pointerId) return;
    const { clip, from } = held;
    held = null;
    chosen = null;
    if (moved(clip, from)) {
      game.remember(clip, from);
      settle();
    }
    repaint();
  });
}

const moved = (clip: number, from: Point): boolean => game.clips[clip]!.x !== from.x || game.clips[clip]!.y !== from.y;

const ARROWS: Record<string, readonly [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

board.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey || held || solvedAt !== null) return;
  const arrow = ARROWS[event.key];
  if (event.key === ' ' || event.key === 'Enter') {
    event.preventDefault();
    sound.wake();
    const loose = [...game.clips.keys()].filter((i) => !game.knot.nailed[i]);
    const now = chosen === null ? -1 : loose.indexOf(chosen);
    const step = event.shiftKey ? -1 : 1;
    const next = now < 0 ? (event.shiftKey ? loose.length - 1 : 0) : (now + step + loose.length) % loose.length;
    chosen = loose[next]!;
    walking = null;
    const caught = game.knot.wires.filter(([a, b], w) => (a === chosen || b === chosen) && game.tangles.wires[w]).length;
    status.textContent = `Clip ${next + 1} of ${loose.length}, ${caught} of its wires caught.`;
    repaint();
  } else if (arrow && chosen !== null) {
    event.preventDefault();
    const stride = event.shiftKey ? 10 : 40;
    const from = game.clips[chosen]!;
    const before = game.caught;
    game.move(chosen, { x: from.x + arrow[0] * stride, y: from.y + arrow[1] * stride });
    if (!moved(chosen, from)) return;
    const setsOff = walking !== chosen;
    if (setsOff) game.remember(chosen, from);
    walking = chosen;
    changed(before);
    status.textContent = game.caught === 1 ? '1 wire caught.' : `${game.caught} wires caught.`;
    settle(setsOff);
  }
});

// A held Enter must not go on to press whatever button gets the focus next.
addEventListener('keydown', (event) => {
  if (event.repeat && (event.key === 'Enter' || event.key === ' ') && event.target instanceof HTMLButtonElement) event.preventDefault();
}, true);

addEventListener('keydown', (event) => {
  if (event.altKey || event.repeat || card.open) return;
  const key = event.key.toLowerCase();
  if (event.ctrlKey || event.metaKey) {
    if (key !== 'z' || event.shiftKey) return;
    event.preventDefault();
    undo();
  } else if (key === 'z') undo();
  else if (key === 'm') toggleSound();
  else if (key === 'h') {
    sound.wake();
    help();
  }
});

/** Fit a canvas to its box on the screen, returning its pen if it has a size. */
function fit(canvas: HTMLCanvasElement, wide: number, high: number): CanvasRenderingContext2D | null {
  const ratio = Math.min(devicePixelRatio || 1, 2);
  const width = Math.round(canvas.clientWidth * ratio);
  const height = Math.round(canvas.clientHeight * ratio);
  if (!width || !height) return null;
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const pen = canvas.getContext('2d');
  pen?.setTransform(width / wide, 0, 0, height / high, 0, 0);
  return pen;
}

function draw(now: number): void {
  const time = calm.matches ? 0 : now / 1000;
  const night = { hung: progress.hung, shed: progress.shed, time, gold };
  if (card.open) {
    const pen = fit(big, HOUSE.wide, HOUSE.high);
    const lit = fresh && !calm.matches ? { box: fresh.box, since: (now - fresh.at) / 1000 } : null;
    if (pen) paintHouse(pen, { ...night, fresh: lit });
    return;
  }
  const small = fit(peek, HOUSE.wide, HOUSE.high);
  if (small) paintHouse(small, night);
  const pen = fit(board, BOARD, BOARD);
  if (!pen) return;
  if (rug.width !== board.width) {
    rug.width = rug.height = board.width;
    const under = rug.getContext('2d');
    if (under) {
      under.scale(board.width / BOARD, board.width / BOARD);
      paintFloor(under);
    }
  }
  pen.drawImage(rug, 0, 0, BOARD, BOARD);
  const since = solvedAt === null ? null : calm.matches ? 99 : (now - solvedAt) / 1000;
  const eye = held ? held.clip : paw ? null : chosen;
  paintCat(pen, time, eye === null ? (paw?.to ?? null) : game.clips[eye]!);
  paintKnot(pen, game, { time, chosen, since });
  if (paw) {
    const part = (now - paw.at) / PAW_MS;
    if (part >= 1 || calm.matches) paw = null;
    else paintPaw(pen, paw.to, Math.sin(part * Math.PI));
  }
}

let queued = false;
let ticking = false;
/** Draw once soon, for when nothing is moving by itself. */
function repaint(): void {
  if (queued || ticking) return;
  queued = true;
  requestAnimationFrame((now) => {
    queued = false;
    draw(now);
  });
}
function tick(now: number): void {
  ticking = !calm.matches;
  draw(now);
  if (ticking) requestAnimationFrame(tick);
}

/** The board is the biggest square that fits the floor. */
new ResizeObserver(() => {
  const side = Math.floor(Math.min(floor.clientWidth, floor.clientHeight));
  board.style.width = board.style.height = `${side}px`;
  repaint();
}).observe(floor);
calm.addEventListener('change', () => {
  if (!calm.matches && !ticking) requestAnimationFrame(tick);
});
void document.fonts.ready.then(repaint);
label();
requestAnimationFrame(tick);
