import { drawFold, drawPile, weave, type Cloth } from './cloth';
import { act, bounds, key, lay, look, past, pickUp, place, turnOver, wholes, type Bounds, type Crease, type Facet, type Lift, type Look, type Move, type Pile, type Slant, type Spot } from './fold';
import { height, met, printed, width, type Goal, type Print } from './goals';
import { JOBS, type Job } from './jobs';
import { lost } from './lost';
import { drawMangle, drawNight, TALL, upright, WHEEL, WIDE } from './mangle';
import { MOTIFS, type Pen } from './motifs';
import { Laundry } from './sound';
import { doneCount, finish, isAllDone, isDone, isOpen, LOST_AFTER, neatCount, readTickets, SAVED_AS, SOUND_AS, unread, type Tickets } from './store';
import { BEATS, LINES } from './tune';

type Stage = 'title' | 'fold' | 'mangle' | 'night';

function find<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Missing ${selector}`);
  return element;
}
function read(name: string): string | null {
  try {
    return localStorage.getItem(name);
  } catch {
    return null;
  }
}
function write(name: string, text: string): void {
  try {
    localStorage.setItem(name, text);
  } catch {
    // It’ll be forgotten, that’s all.
  }
}

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const table = find<HTMLCanvasElement>('#table');
const pen: Pen = table.getContext('2d')!;
const news = find<HTMLElement>('#news');
const aloud = find<HTMLElement>('#aloud');
const said = find<HTMLElement>('#said');
const button = (id: string): HTMLButtonElement => find<HTMLButtonElement>(`#${id}`);
const laundry = new Laundry(read(SOUND_AS) !== 'off');

let tickets: Tickets = readTickets(read(SAVED_AS));
let stage: Stage = 'title';

/** The job on the table. */
let job: Job = JOBS[tickets.at]!;
let cloth: Cloth;
/** Every way it’s lain, and how it got from each to the next. */
let past_: { readonly pile: Pile; readonly by: Move | null }[] = [];
const now = (): Pile => past_.at(-1)!.pile;
const count = (): number => past_.filter(({ by }) => by?.kind === 'fold').length;
let flapOnly = false;

const save = (): void => write(SAVED_AS, JSON.stringify(tickets));
const isLost = (): boolean => !JOBS.includes(job);

// ——— Drawing ———

/** Where the middle of the cloth is, and how big a square is, in CSS pixels. */
interface View {
  x: number;
  y: number;
  size: number;
}
let view: View = { x: 0, y: 0, size: 60 };
let aim: View = view;
let room = { wide: 1, tall: 1, dots: 1 };

interface Candidate {
  readonly crease: Crease;
  readonly by?: Spot;
  readonly lift: Lift;
}
/** Something that’s being folded, by hand or on its own. */
let swing: { fold: Candidate; turned: number; goal: number; seconds: number; then?: () => void } | null = null;
/** The cloth going over, all of it. */
let rolling: { from: Pile; to: Pile; turned: number } | null = null;
/** The crease that’s been chosen with the keys, or by a hint. */
let pointer: Candidate | null = null;
let hold: { id: number; from: Spot } | null = null;

const boundsView = ({ left, top, right, bottom }: Bounds, wide: number, tall: number): View => {
  const across = Math.max(right - left, wide);
  const down = Math.max(bottom - top, tall);
  const size = Math.min((room.wide - 24) / across, (room.tall - 24) / down, 190);
  return { x: (left + right) / 2, y: (top + bottom) / 2, size };
};
function settle(jump = false): void {
  // Something small’s brought closer, but not so much that it seems to grow.
  aim = boundsView(bounds(now()), width(job.print) * 0.68, height(job.print) * 0.68);
  const flat = boundsView({ left: 0, top: 0, right: width(job.print), bottom: height(job.print) }, 0, 0).size;
  aim.size = Math.min(aim.size, flat * 1.45);
  if (jump || calm.matches) view = { ...aim };
  wake();
}
const toTable = (event: { clientX: number; clientY: number }): Spot => {
  const box = table.getBoundingClientRect();
  return { x: (event.clientX - box.left - room.wide / 2) / view.size + view.x, y: (event.clientY - box.top - room.tall / 2) / view.size + view.y };
};

function drawTable(): void {
  pen.save();
  pen.translate(room.wide / 2, room.tall / 2);
  pen.scale(view.size, view.size);
  pen.translate(-view.x, -view.y);
  if (rolling) {
    const { from, to, turned } = rolling;
    const by = Math.cos(turned * Math.PI);
    const box = bounds(from);
    const middle = (box.left + box.right) / 2;
    pen.translate(middle, 0);
    pen.scale(Math.max(0.02, Math.abs(by)), 1);
    pen.translate(-middle, 0);
    drawPile(pen, cloth, (by > 0 ? from : to).facets);
  } else if (swing) drawFold(pen, cloth, swing.fold.lift, swing.fold.crease, swing.turned);
  else drawPile(pen, cloth, now().facets);
  if (pointer && !swing && !rolling) drawPointer(pointer);
  pen.restore();
}
/** A dashed line where the crease would go, and an arrow for which way. */
function drawPointer({ crease, lift }: Candidate): void {
  const box = bounds(now());
  const lifted = bounds({ ...now(), facets: lift.lift });
  const n = { '|': [1, 0], '-': [0, 1], '/': [Math.SQRT1_2, Math.SQRT1_2], '\\': [Math.SQRT1_2, -Math.SQRT1_2] }[crease.slant] as [number, number];
  const far = crease.slant === '|' || crease.slant === '-' ? crease.at : crease.at * Math.SQRT1_2;
  const along: [number, number] = [-n[1], n[0]];
  // Through the middle of what’s being picked up.
  const middle = { x: (lifted.left + lifted.right) / 2, y: (lifted.top + lifted.bottom) / 2 };
  const off = middle.x * n[0] + middle.y * n[1] - far;
  const foot = { x: middle.x - n[0] * off, y: middle.y - n[1] * off };
  const reach = Math.max(box.right - box.left, box.bottom - box.top) * 1.2;
  pen.save();
  pen.beginPath();
  pen.rect(box.left - 0.25, box.top - 0.25, box.right - box.left + 0.5, box.bottom - box.top + 0.5);
  pen.clip();
  pen.lineCap = 'round';
  for (const [colour, wide] of [['#26345a', 0.09], ['#fffaf0', 0.05]] as const) {
    pen.strokeStyle = colour;
    pen.lineWidth = wide;
    pen.setLineDash([0.16, 0.14]);
    pen.beginPath();
    pen.moveTo(foot.x - along[0] * reach, foot.y - along[1] * reach);
    pen.lineTo(foot.x + along[0] * reach, foot.y + along[1] * reach);
    pen.stroke();
  }
  pen.restore();
  pen.save();
  const long = Math.max(0.5, Math.min(0.9, Math.abs(off) + 0.3));
  const angle = Math.atan2(-n[1] * crease.side, -n[0] * crease.side);
  pen.translate(foot.x, foot.y);
  pen.rotate(angle);
  pen.lineCap = pen.lineJoin = 'round';
  for (const [colour, wide] of [['#26345a', 0.17], ['#eda81f', 0.09]] as const) {
    pen.strokeStyle = colour;
    pen.lineWidth = wide;
    pen.beginPath();
    pen.moveTo(-long, 0.08);
    pen.quadraticCurveTo(0, -0.45, long, 0);
    pen.moveTo(long - 0.3, -0.24);
    pen.lineTo(long, 0);
    pen.lineTo(long - 0.36, 0.1);
    pen.stroke();
  }
  pen.restore();
}

/** Fits the mangle’s picture in the stage, and says how. */
function fitMangle(): { scale: number; x: number; y: number } {
  const scale = Math.min(room.wide / WIDE, room.tall / TALL);
  return { scale, x: (room.wide - WIDE * scale) / 2, y: (room.tall - TALL * scale) / 2 };
}

// ——— The mangle ———

let crank = { beat: 0, to: BEATS, turning: false, round: 0 };
/** The line of the tune this job gets. The mangle always picks up where it left off. */
let tune = 0;
let clock = 0;
let sinceTurned = 9;
let nextCry = 0;
let cries = 0;
const angleOf = (beat: number): number => (beat / 3) * Math.PI * 2;
const isThrough = (): boolean => crank.beat >= crank.to;
/** What’s being sung: which of the four lines, at a beat counted from the start of the tune. */
function sing(from: number, to: number): void {
  for (let l = Math.floor(from / BEATS); l <= Math.floor(to / BEATS); l += 1) {
    const line = LINES[((l % LINES.length) + LINES.length) % LINES.length]!;
    line.notes.forEach(({ at, long, pitch }) => {
      const when = l * BEATS + at;
      if (when >= from && when < to) laundry.squeak(pitch, long * 0.34);
    });
    line.bass.forEach((pitch, bar) => {
      const when = l * BEATS + 1 + bar * 3;
      if (when >= from && when < to) laundry.clunk(pitch);
    });
  }
}
function wind(beats: number): void {
  if (isThrough() || beats <= 0) return;
  const before = crank.beat;
  crank.beat = Math.min(crank.to, crank.beat + beats);
  sing(tune * BEATS + before, tune * BEATS + crank.beat);
  sinceTurned = 0;
  cries = 0;
  if (stage === 'night') lyrics();
  if (isThrough()) (stage === 'night' ? lullaby : throughIt)();
  wake();
}

// ——— The clock ———

let ticking = false;
let previous = 0;
function wake(): void {
  if (ticking) return;
  ticking = true;
  previous = performance.now();
  requestAnimationFrame(frame);
}
function frame(time: number): void {
  const seconds = Math.max(0, Math.min(0.05, (time - previous) / 1000));
  previous = time;
  clock += seconds;
  const busy = advance(seconds);
  draw();
  if (busy) requestAnimationFrame(frame);
  else ticking = false;
}
/** Moves things on, and says whether they’re still moving. */
function advance(seconds: number): boolean {
  let busy = false;
  if (swing) {
    const step = calm.matches ? 1 : seconds / swing.seconds;
    swing.turned = swing.turned < swing.goal ? Math.min(swing.goal, swing.turned + step) : Math.max(swing.goal, swing.turned - step);
    if (swing.turned === swing.goal) {
      const { then } = swing;
      if (then) {
        swing = null;
        then();
        busy = true;
      }
    } else busy = true;
  }
  if (rolling) {
    rolling.turned = calm.matches ? 1 : rolling.turned + seconds / 0.32;
    if (rolling.turned >= 1) rolling = null;
    busy = true;
  }
  if (!hold && (Math.abs(aim.x - view.x) + Math.abs(aim.y - view.y) > 0.004 || Math.abs(aim.size - view.size) > 0.2)) {
    const near = calm.matches ? 1 : 1 - Math.exp(-seconds * 9);
    view = { x: view.x + (aim.x - view.x) * near, y: view.y + (aim.y - view.y) * near, size: view.size + (aim.size - view.size) * near };
    busy = true;
  }
  if (stage === 'title' && !calm.matches) {
    crank.beat += seconds * 0.9;
    busy = true;
  }
  if (stage === 'mangle' || stage === 'night') {
    if (crank.turning && !isThrough()) {
      wind(seconds * 2.7);
      busy = true;
    }
    if (stage === 'night') {
      sinceTurned += seconds;
      if (!isPeaceful() && clock > nextCry) {
        laundry.cry();
        // It gets tired, a bit, if nobody comes.
        cries += 1;
        nextCry = clock + Math.min(6, 1.2 + cries * 0.3);
      }
      busy ||= !calm.matches || !isThrough();
    }
  }
  return busy;
}
function draw(): void {
  pen.setTransform(room.dots, 0, 0, room.dots, 0, 0);
  pen.clearRect(0, 0, room.wide, room.tall);
  if (stage === 'fold') {
    drawTable();
    return;
  }
  const { scale, x, y } = fitMangle();
  pen.translate(x, y);
  pen.scale(scale, scale);
  if (stage === 'night') drawNight(pen, angleOf(crank.beat), cloth, now(), isPeaceful() ? 1 : 0, calm.matches ? 0 : clock);
  else if (stage === 'title') drawMangle(pen, angleOf(crank.beat), { cloth: banner.cloth, pile: banner.pile, round: 0, through: calm.matches ? 0.6 : Math.min(1.15, (crank.beat % 9) / 6) });
  else drawMangle(pen, angleOf(crank.beat), { cloth, pile: now(), round: crank.round, through: 0.08 + 0.92 * (crank.beat / crank.to) });
}
const banner = (() => {
  const print: Print = { front: ['h*ph*'] };
  return { print, pile: lay(5, 1), cloth: weave(print, { front: '#f6efdf', back: '#d43d2a', trim: '#d43d2a', ground: 'stripes' }, 120) };
})();

function measure(): void {
  const box = table.getBoundingClientRect();
  if (!box.width || !box.height) return;
  room = { wide: box.width, tall: box.height, dots: Math.min(2.5, devicePixelRatio || 1) };
  table.width = Math.round(room.wide * room.dots);
  table.height = Math.round(room.tall * room.dots);
  if (stage === 'fold') settle(true);
  wake();
  // Setting the size wipes it, so don’t leave it blank until the next frame.
  draw();
}

// ——— What’s showing ———

const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const listed = (things: readonly string[]): string => (things.length < 2 ? things.join('') : `${things.slice(0, -1).join(', ')} and ${things.at(-1)!}`);
const called = (what: string): string => {
  const name = MOTIFS[what]?.name ?? `letter ${what}`;
  return /^[A-Z]/.test(name) ? name : `${/^[aeiou]/.test(name) ? 'an' : 'a'} ${name}`;
};
const CORNERS: Readonly<Record<string, string>> = { '0,1': 'top right', '1,2': 'bottom right', '2,3': 'bottom left', '0,3': 'top left' };
/** A square of the table with more than one thing on it, or part of one. */
function slanting(view: Look, print: Print, x: number, y: number): string {
  const parts = new Map<string, number[]>();
  for (const side of [0, 1, 2, 3]) {
    const seen = view.quarters.get(`${x},${y},${side}`);
    const letter = seen && printed(print, seen.square, seen.front);
    const what = !seen ? 'table' : letter !== '.' ? `part of ${called(letter!)}` : seen.front ? 'plain' : 'the back';
    parts.set(what, [...(parts.get(what) ?? []), side]);
  }
  if (parts.size === 1) return [...parts.keys()][0]!;
  return `cut slantwise: ${[...parts].map(([what, sides]) => `${what}${CORNERS[sides.join()] ? ` ${CORNERS[sides.join()]}` : ''}`).join(' and ')}`;
}
/** What’s where, square by square. */
function plan(pile: Pile, print: Print): string {
  const view = look(pile);
  const { left, top, right, bottom } = bounds(pile);
  const squares = new Map(wholes(view).whole.map((seen) => [`${seen.x},${seen.y}`, seen]));
  return Array.from({ length: bottom - top }, (_, row) => {
    const cells = Array.from({ length: right - left }, (_, column) => {
      const [x, y] = [left + column, top + row];
      const seen = squares.get(`${x},${y}`);
      if (!seen) return slanting(view, print, x, y);
      const what = printed(print, seen.square, seen.front);
      const way = ['', ' on its right side', ' upside down', ' on its left side'][seen.turn]!;
      return what === '.' ? (seen.front ? 'plain' : 'the back') : `${called(what)}${way}`;
    });
    return `Row ${row + 1}: ${cells.join(', ')}.`;
  }).join(' ').slice(0, -1);
}
/** One side in words, for anybody who can’t see it. */
function describe(pile: Pile, print: Print): string {
  const shown = look(pile);
  const { whole, peeking } = wholes(shown);
  const tally = new Map<string, number>();
  const letters: string[] = [];
  for (const seen of [...whole].sort((a, b) => a.y - b.y || a.x - b.x)) {
    const what = printed(print, seen.square, seen.front);
    if (MOTIFS[what]) tally.set(what, (tally.get(what) ?? 0) + 1);
    else if (what !== '.') letters.push(what);
  }
  const parts = [...tally].map(([what, many]) => `${NUMBERS[many] ?? many} ${many === 1 ? MOTIFS[what]!.name : MOTIFS[what]!.many}`);
  if (letters.length) parts.unshift(`the letters ${letters.join(' ')}`);
  const bits = new Set(peeking.map((seen) => printed(print, seen.square, seen.front)).filter((what) => what !== '.'));
  for (const what of bits) parts.push(`part of ${MOTIFS[what] ? called(what) : `a letter ${what}`}`);
  return parts.length ? listed(parts) : 'nothing but plain cloth';
}
const isMet = (goal: Goal): boolean => met(goal, now(), job.print);

let ticked = 0;
function refresh(speak: string | null = null): void {
  const right = job.goals.map(isMet);
  find('#goals').replaceChildren(...job.goals.map(({ says }, i) => {
    const item = document.createElement('li');
    item.classList.toggle('met', right[i]);
    item.append(says);
    const mark = document.createElement('span');
    mark.className = 'unseen';
    mark.textContent = right[i] ? ' (done)' : ' (not yet)';
    item.append(mark);
    return item;
  }));
  const good = right.filter(Boolean).length;
  const ready = good === right.length;
  if (ready && ticked < right.length) laundry.done();
  else if (good > ticked) laundry.tick();
  ticked = good;
  const used = count();
  find('#folds').textContent = `${used} ${used === 1 ? 'fold' : 'folds'}. ${isLost() ? 'We did it in' : 'It can be done in'} ${job.best}.`;
  button('press').setAttribute('aria-disabled', String(!ready));
  for (const id of ['undo', 'shake']) button(id).setAttribute('aria-disabled', String(past_.length < 2));
  if (speak !== null) announce(`${speak} On top: ${isLost() ? plan(now(), job.print) : describe(now(), job.print)}. ${job.goals.some(({ under }) => under) ? `Underneath: ${describe(turnOver(now()), job.print)}. ` : ''}${good} of ${right.length} done.`);
}

// ——— Folding ———

/** Says it, even if it’s what was said last. */
const announce = (text: string): void => {
  aloud.textContent = aloud.textContent === text ? `${text}\u00a0` : text;
};
const tell = (text: string): void => {
  news.textContent = text;
};
function commit(move: Move, speak: string): void {
  const next = act(now(), move);
  if (!next) return;
  past_.push({ pile: next, by: move });
  pointer = null;
  settle();
  refresh(speak);
}
const isIdle = (): boolean => stage === 'fold' && !swing?.then && !rolling && !document.querySelector('dialog[open]');
function foldNow({ crease, by, lift }: Candidate, from = 0): void {
  const move: Move = { kind: 'fold', crease, ...(by && { by }) };
  pointer = null;
  if (!from) laundry.lift();
  tell('');
  swing = {
    fold: { crease, lift, ...(by && { by }) }, turned: from, goal: 1, seconds: 0.36,
    then: () => {
      laundry.land();
      commit(move, 'Folded.');
    },
  };
  wake();
}
function turn(): void {
  if (!isIdle()) return;
  letGo();
  const from = now();
  commit({ kind: 'turn' }, 'Turned over.');
  rolling = { from, to: now(), turned: 0 };
  laundry.shake();
  tell('');
  wake();
}
function undo(): void {
  if (!isIdle() || past_.length < 2) return;
  letGo();
  pointer = null;
  const { by, pile } = past_.pop()!;
  if (by?.kind === 'fold') {
    const lift = pickUp(now(), by.crease, by.by)!;
    swing = { fold: { crease: by.crease, lift }, turned: 1, goal: 0, seconds: 0.3, then: () => undefined };
    laundry.lift();
  } else rolling = { from: pile, to: now(), turned: 0 };
  tell('');
  settle();
  refresh('Taken back.');
}
function shake(speak = 'Shaken out flat.'): void {
  if (!isIdle() || past_.length < 2) return;
  letGo();
  past_.length = 1;
  pointer = null;
  swing = null;
  laundry.shake();
  tell('');
  settle();
  refresh(speak);
}

const DIAGONAL = Math.SQRT1_2;
/** The eight ways to pull, clockwise from right. */
const WAYS: readonly { readonly slant: Slant; readonly side: 1 | -1; readonly x: number; readonly y: number; readonly says: string }[] = [
  { slant: '|', side: -1, x: 1, y: 0, says: 'left side over to the right' },
  { slant: '/', side: -1, x: DIAGONAL, y: DIAGONAL, says: 'top left corner down to the right' },
  { slant: '-', side: -1, x: 0, y: 1, says: 'top down over the bottom' },
  { slant: '\\', side: 1, x: -DIAGONAL, y: DIAGONAL, says: 'top right corner down to the left' },
  { slant: '|', side: 1, x: -1, y: 0, says: 'right side over to the left' },
  { slant: '/', side: 1, x: -DIAGONAL, y: -DIAGONAL, says: 'bottom right corner up to the left' },
  { slant: '-', side: 1, x: 0, y: -1, says: 'bottom up over the top' },
  { slant: '\\', side: -1, x: DIAGONAL, y: -DIAGONAL, says: 'bottom left corner up to the right' },
];
const candidate = (crease: Crease, by?: Spot): Candidate | null => {
  const lift = pickUp(now(), crease, by);
  return lift && { crease, lift, ...(by && { by }) };
};
/** The fold that would bring what’s at `from` closest to `to`. */
function dragged(from: Spot, to: Spot): Candidate | null {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (Math.hypot(dx, dy) * view.size < 14) return null;
  const way = WAYS.reduce((best, one) => (one.x * dx + one.y * dy > best.x * dx + best.y * dy ? one : best));
  const { slant, side } = way;
  const start = past({ slant, at: 0 }, from.x, from.y);
  const middle = past({ slant, at: 0 }, (from.x + to.x) / 2, (from.y + to.y) / 2);
  // The crease can’t be behind where it was picked up.
  const at = side === 1 ? Math.min(Math.ceil(start) - 1, Math.round(middle)) : Math.max(Math.floor(start) + 1, Math.round(middle));
  return candidate({ slant, at, side }, flapOnly ? from : undefined);
}
const same = (a: Candidate | null, b: Candidate | null): boolean => a === b || (!!a && !!b && a.crease.slant === b.crease.slant && a.crease.at === b.crease.at && a.crease.side === b.crease.side);
function letGo(): void {
  hold = null;
  table.classList.remove('held');
  if (swing && !swing.then) swing = null;
}

table.addEventListener('pointerdown', (event) => {
  if (event.button !== 0) return;
  if (stage === 'mangle' || stage === 'night') {
    grabHandle(event);
    return;
  }
  if (!isIdle() || hold) return;
  const from = toTable(event);
  if (!look(now()).quarters.has(place(from.x, from.y))) return;
  hold = { id: event.pointerId, from };
  pointer = null;
  table.setPointerCapture(event.pointerId);
  table.classList.add('held');
  wake();
});
table.addEventListener('pointermove', (event) => {
  if (stage === 'mangle' || stage === 'night') {
    moveHandle(event);
    return;
  }
  if (hold?.id !== event.pointerId) return;
  const next = dragged(hold.from, toTable(event));
  if (same(next, swing?.fold ?? null)) return;
  if (next) laundry.lift();
  // Held just off the table, so you can see it hasn’t been let go of.
  swing = next && { fold: next, turned: calm.matches ? 0.93 : 0, goal: 0.93, seconds: 0.24 };
  wake();
});
table.addEventListener('pointerup', (event) => {
  if (grip?.id === event.pointerId) dropHandle();
  if (hold?.id !== event.pointerId) return;
  const next = dragged(hold.from, toTable(event));
  const from = same(next, swing?.fold ?? null) ? (swing?.turned ?? 0) : 0;
  const wasFlap = flapOnly && !next && Math.hypot(toTable(event).x - hold.from.x, toTable(event).y - hold.from.y) * view.size > 40;
  letGo();
  if (next) foldNow(next, from);
  else if (wasFlap) tell('That bit won’t come up on its own. It’s joined on.');
  wake();
});
for (const kind of ['pointercancel', 'lostpointercapture'] as const) {
  table.addEventListener(kind, (event) => {
    if (grip?.id === event.pointerId) dropHandle();
    if (hold?.id !== event.pointerId) return;
    letGo();
    wake();
  });
}

// With the keys: which way to pull, and how far along.
let way = 4;
let along = 0;
/** Somewhere on the topmost flap that a crease would take with it. */
function topmost(crease: Crease): Candidate | null {
  const pile = now();
  for (const facet of [...pile.facets].reverse()) {
    const by = spotsOf(facet).find(({ x, y }) => past(crease, x, y) * crease.side > 0 && candidate(crease, { x, y }));
    if (by) return candidate(crease, by);
  }
  return null;
}
function spotsOf(facet: Facet): Spot[] {
  return [...look({ ...now(), facets: [facet] }).quarters.keys()].map((name) => {
    const [x, y, side] = name.split(',').map(Number) as [number, number, number];
    return { x: x + [0.5, 0.83, 0.5, 0.17][side]!, y: y + [0.17, 0.5, 0.83, 0.5][side]! };
  });
}
/** Everywhere the crease could go for one way of pulling, from the edge that’s picked up. */
function optionsFor(which: number): Candidate[] {
  const { slant, side } = WAYS[which]!;
  const { left, top, right, bottom } = bounds(now());
  const [from, to] = { '|': [left, right], '-': [top, bottom], '/': [left + top, right + bottom], '\\': [left - bottom, right - top] }[slant] as [number, number];
  return Array.from({ length: Math.max(0, to - from - 1) }, (_, i) => ({ slant, at: side === 1 ? to - 1 - i : from + 1 + i, side }))
    .map((crease) => (flapOnly ? topmost(crease) : candidate(crease)))
    .filter((one) => one !== null);
}
function choose(): void {
  const { says } = WAYS[way]!;
  const options = optionsFor(way);
  along = Math.max(0, Math.min(options.length - 1, along));
  pointer = options[along] ?? null;
  const which = `${flapOnly ? 'Just the flap, ' : ''}${says}`;
  aloud.textContent = pointer ? `${which}, crease ${along + 1} of ${options.length}.` : `${which}: it won’t go.`;
  tell(aloud.textContent);
  wake();
}
table.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey || stage !== 'fold') return;
  const name = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  const turnBy = { ArrowLeft: -1, ArrowRight: 1 }[name];
  const moveBy = { ArrowUp: 1, ArrowDown: -1 }[name];
  if (turnBy === undefined && moveBy === undefined && !['Enter', ' ', 'f', 't', 'u', 's', 'h', 'Escape'].includes(name)) return;
  event.preventDefault();
  if (!isIdle() || (event.repeat && turnBy === undefined && moveBy === undefined)) return;
  if (name === 'Escape') {
    letGo();
    pointer = null;
    wake();
  } else if (turnBy !== undefined || moveBy !== undefined) {
    letGo();
    if (pointer) {
      way = (way + (turnBy ?? 0) + 8) % 8;
      along = turnBy ? 0 : along + moveBy!;
    }
    choose();
  } else if (name === 'Enter' || name === ' ') {
    if (pointer) foldNow(pointer);
    else choose();
  } else if (name === 'f') {
    if (!button('flap').hidden) setFlap(!flapOnly);
    if (pointer) choose();
    else if (!button('flap').hidden) sayFlap();
  } else if (name === 't') turn();
  else if (name === 'u') undo();
  else if (name === 's') shake();
  else help();
});

function sayFlap(): void {
  const text = flapOnly ? 'Now you’ll pick up only what’s under your finger, and whatever’s joined to it or lying on it.' : 'Now you’ll pick up every layer.';
  tell(text);
  announce(text);
}
function setFlap(on: boolean): void {
  flapOnly = on;
  button('flap').setAttribute('aria-pressed', String(on));
  letGo();
}

/** The next thing to do, from here if it’s on the way and from flat if it isn’t. */
function help(): void {
  if (!isIdle()) return;
  if (ticked === job.goals.length) {
    tell('That’s it! It’s ready for the mangle.');
    return;
  }
  // The proper way goes through these. Anywhere else, it’s quicker to start again.
  const steps = [lay(width(job.print), height(job.print))];
  for (const move of job.way) steps.push(act(steps.at(-1)!, move)!);
  let at = steps.map(key).lastIndexOf(key(now()));
  let text = '';
  if (at < 0) {
    shake('Shaken out, to start again.');
    text = 'Let’s start from flat. ';
    at = 0;
  }
  const move = job.way[at];
  if (!move) return;
  if (move.kind === 'turn') text += at === 0 ? 'Turn it over first.' : 'Now turn it over.';
  else {
    // The same crease, wherever the cloth’s got to on the table.
    const here = bounds(now());
    const there = bounds(steps[at]!);
    const dx = here.left - there.left;
    const dy = here.top - there.top;
    const { slant, side } = move.crease;
    const crease: Crease = { slant, side, at: move.crease.at + past({ slant, at: 0 }, dx, dy) };
    setFlap(!!move.by && !button('flap').hidden);
    pointer = candidate(crease, move.by && { x: move.by.x + dx, y: move.by.y + dy });
    way = WAYS.findIndex((one) => one.slant === slant && one.side === side);
    along = Math.max(0, optionsFor(way).findIndex((one) => one.crease.at === crease.at));
    const left = job.way.slice(at + 1).filter(({ kind }) => kind === 'fold').length;
    text += `${move.by ? 'Just the flap: fold' : 'Fold'} the ${WAYS[way]!.says}, along the dotted line.${left ? '' : ' That’s the last one.'}`;
  }
  tell(text);
  announce(text);
  wake();
}

// ——— Going from place to place ———

function go(next: Stage): void {
  stage = next;
  document.body.dataset.stage = next;
  letGo();
  pointer = null;
  swing = null;
  rolling = null;
  crank.turning = false;
  if (next === 'fold') {
    table.tabIndex = 0;
    table.setAttribute('role', 'application');
    table.setAttribute('aria-label', 'The cloth');
    table.setAttribute('aria-describedby', 'keys');
  } else {
    table.removeAttribute('tabindex');
    table.setAttribute('role', 'img');
    table.removeAttribute('aria-describedby');
    table.setAttribute('aria-label', next === 'night' ? 'A baby in a patchwork cot, hung between two laundry baskets' : 'An iron mangle with two wooden rollers and a red wheel');
  }
  measure();
}
const weaveNow = (): Cloth => weave(job.print, job.dye, Math.min(260, Math.round(150 * Math.min(2, devicePixelRatio || 1))));

/** When this job was put on the table. The second half of a double tap isn’t meant for what’s turned up under it. */
let startedAt = 0;
find('#tools').addEventListener('click', (event) => {
  if (performance.now() - startedAt < 350) event.stopPropagation();
}, { capture: true });
function start(next: Job): void {
  job = next;
  if (!isLost()) {
    tickets = { ...tickets, at: JOBS.indexOf(job) };
    save();
  }
  cloth = weaveNow();
  past_ = [{ pile: lay(width(job.print), height(job.print)), by: null }];
  ticked = 0;
  way = 4;
  along = 0;
  const at = JOBS.indexOf(job);
  // The flap’s kept back until there’s a use for it.
  button('flap').hidden = !isLost() && at < JOBS.findIndex(({ id }) => id === 'reunion');
  setFlap(false);
  find('#count').textContent = isLost() ? 'Lost property' : `Ticket ${at + 1} of ${JOBS.length}`;
  find('#who').textContent = job.who;
  find('#what').textContent = job.what;
  find('#asks').textContent = job.asks;
  tell(job.tip ?? '');
  photograph();
  startedAt = performance.now();
  go('fold');
  settle(true);
  refresh();
  aloud.textContent = `On the table: ${isLost() ? plan(now(), job.print) : describe(now(), job.print)}.`;
  find<HTMLElement>('#who').focus({ preventScroll: true });
  scrollTo(0, 0);
}
/** For lost property: how it was when it was found. */
function photograph(): void {
  const photo = find<HTMLCanvasElement>('#photo');
  const goal = job.goals.find((one) => 'like' in one);
  photo.hidden = !goal;
  if (!goal || !('like' in goal)) return;
  photo.width = photo.height = 300;
  photo.setAttribute('role', 'img');
  photo.setAttribute('aria-label', `The photograph. ${plan(goal.like, job.print)}`);
  const shot = photo.getContext('2d')!;
  const { left, top, right, bottom } = bounds(goal.like);
  const size = 260 / Math.max(right - left, bottom - top);
  shot.translate(150, 150);
  shot.scale(size, size);
  shot.translate(-(left + right) / 2, -(top + bottom) / 2);
  drawPile(shot, cloth, goal.like.facets);
}

function press(): void {
  if (!isIdle()) return;
  const wrong = job.goals.filter((goal) => !isMet(goal));
  if (wrong.length) {
    const text = `Not yet. Still wanted: ${listed(wrong.map(({ says }) => says.charAt(0).toLowerCase() + says.slice(1)))}.`;
    tell(text);
    announce(text);
    return;
  }
  crank = { ...crank, beat: 0, to: BEATS, round: upright(now(), job.print) };
  tune = (isLost() ? tickets.found : JOBS.indexOf(job)) % LINES.length;
  said.replaceChildren('In it goes. Hold the button, or take hold of the wheel and turn it.');
  button('handle').hidden = false;
  button('next').hidden = button('again').hidden = true;
  go('mangle');
  button('handle').focus();
}

/** It’s all the way through. */
function throughIt(): void {
  crank.turning = false;
  dropHandle();
  const used = count();
  const wasBest = tickets.folds[job.id];
  if (isLost()) tickets = { ...tickets, found: Math.max(tickets.found, basketNumber + 1) };
  else tickets = finish(tickets, job.id, used);
  save();
  laundry.done();
  const name = document.createElement('b');
  name.textContent = isLost() ? `${used} ${used === 1 ? 'fold' : 'folds'}. We did it in ${job.best}.` : `${used} ${used === 1 ? 'fold' : 'folds'}${used < job.best ? ', which we didn’t think could be done' : used === job.best ? ', and it can’t be done in fewer' : `. It can be done in ${job.best}`}.${wasBest !== undefined && used < wasBest ? ' Your best yet.' : ''}`;
  said.replaceChildren(isLost() ? job.thanks : `“${job.thanks}”`, name);
  aloud.textContent = said.textContent;
  button('handle').hidden = true;
  button('next').hidden = false;
  button('next').textContent = isLost() ? 'Another one' : job === JOBS.at(-1) ? 'See to the crying' : 'Next, please';
  button('again').hidden = false;
  // Not straight away, so that a finger that’s still on the handle doesn’t press it.
  readyAt = performance.now() + 350;
  button('next').focus({ preventScroll: true });
}
let readyAt = 0;
/** Whatever’s turning the handle hasn’t been let go of. By then the buttons have changed. */
let held = false;
const isTooSoon = (): boolean => held || performance.now() < readyAt;
// Letting go of Space presses whatever has the focus, just after this.
for (const kind of ['keyup', 'pointerup', 'pointercancel', 'blur'] as const) {
  addEventListener(kind, () => held && setTimeout(() => {
    held = false;
    // A finger’s click can come a good while after it’s lifted.
    readyAt = performance.now() + 350;
  }));
}
/** Which thing out of the lost property basket this is. */
let basketNumber = 0;
function rummage(number: number): void {
  basketNumber = number;
  start(lost(number));
}

function onward(): void {
  if (isTooSoon()) return;
  if (stage === 'night') {
    openTickets();
    return;
  }
  const letter = unread(tickets);
  if (letter) {
    find('#note-text').textContent = letter.text;
    find<HTMLDialogElement>('#note').showModal();
    find<HTMLElement>('#note-text').focus();
    return;
  }
  if (isLost()) rummage(basketNumber + 1);
  else if (job === JOBS.at(-1)) goodNight();
  else {
    // The next that’s still to do, going round if need be.
    const at = JOBS.indexOf(job);
    const order = [...JOBS.keys()].map((i) => (at + 1 + i) % JOBS.length);
    const next = order.find((i) => !isDone(tickets, i) && isOpen(tickets, i)) ?? (at + 1) % JOBS.length;
    start(JOBS[next]!);
  }
}

// ——— The end of the night ———

const isPeaceful = (): boolean => isThrough() || (crank.beat > 0 && sinceTurned < 1.1);
let sung = -1;
function goodNight(): void {
  job = JOBS.at(-1)!;
  cloth = weaveNow();
  past_ = [{ pile: job.way.reduce((pile, move) => act(pile, move)!, lay(width(job.print), height(job.print))), by: null }];
  crank = { ...crank, beat: 0, to: BEATS * LINES.length };
  tune = 0;
  sung = -1;
  sinceTurned = 9;
  nextCry = clock + 0.4;
  find('#count').textContent = 'Christmas morning';
  said.replaceChildren('It’s a Lowing! Seven pounds, two ounces, and nobody can hear themselves think. They’ve tried rocking. They’ve tried Mother. Somebody leans on the mangle, and it squeaks, and for a second it goes quiet.');
  aloud.textContent = said.textContent;
  button('handle').hidden = false;
  button('next').hidden = button('again').hidden = true;
  go('night');
  button('handle').focus({ preventScroll: true });
}
function lyrics(): void {
  const line = Math.min(LINES.length - 1, Math.floor(crank.beat / BEATS));
  if (line === sung) return;
  sung = line;
  said.replaceChildren(LINES[line]!.words);
  aloud.textContent = LINES[line]!.words;
}
function lullaby(): void {
  crank.turning = false;
  dropHandle();
  tickets = { ...tickets, asleep: true };
  save();
  const name = document.createElement('b');
  name.textContent = 'Dear Mangle, please don’t ever stop. Mrs Lowing (downstairs)';
  said.replaceChildren('And that’s the whole of the tune, at last. Everybody’s asleep but you. It’s Christmas Day.', name);
  aloud.textContent = said.textContent;
  button('handle').hidden = true;
  button('next').hidden = false;
  button('next').textContent = 'Hang up your apron';
  readyAt = performance.now() + 350;
  button('next').focus({ preventScroll: true });
}

// ——— The handle ———

/** Where the wheel is on the stage, in the canvas’s own pixels. */
function wheelAt(): Spot {
  const { scale, x, y } = fitMangle();
  return stage === 'night' ? { x: x + (470 + WHEEL.x / 2) * scale, y: y + (6 + WHEEL.y / 2) * scale } : { x: x + WHEEL.x * scale, y: y + WHEEL.y * scale };
}
let grip: { id: number; angle: number } | null = null;
const gripAngle = (event: PointerEvent): number => {
  const box = table.getBoundingClientRect();
  const wheel = wheelAt();
  return Math.atan2(event.clientY - box.top - wheel.y, event.clientX - box.left - wheel.x);
};
function grabHandle(event: PointerEvent): void {
  if (isThrough() || grip) return;
  const box = table.getBoundingClientRect();
  const wheel = wheelAt();
  const reach = WHEEL.r * fitMangle().scale * (stage === 'night' ? 0.5 : 1) + 34;
  if (Math.hypot(event.clientY - box.top - wheel.y, event.clientX - box.left - wheel.x) > reach) return;
  grip = { id: event.pointerId, angle: gripAngle(event) };
  table.setPointerCapture(event.pointerId);
}
function moveHandle(event: PointerEvent): void {
  if (grip?.id !== event.pointerId) return;
  const angle = gripAngle(event);
  let by = angle - grip.angle;
  if (by > Math.PI) by -= Math.PI * 2;
  if (by < -Math.PI) by += Math.PI * 2;
  grip.angle = angle;
  // It only goes one way, but it doesn’t mind which way you think that is.
  wind((Math.abs(by) / (Math.PI * 2)) * 3);
}
function dropHandle(): void {
  grip = null;
}
const handle = button('handle');
const startTurning = (): void => {
  if (isThrough()) return;
  crank.turning = true;
  wake();
};
const stopTurning = (): void => {
  crank.turning = false;
};
handle.addEventListener('pointerdown', (event) => {
  if (event.button !== 0) return;
  handle.setPointerCapture(event.pointerId);
  held = true;
  startTurning();
});
for (const kind of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur'] as const) handle.addEventListener(kind, stopTurning);
handle.addEventListener('contextmenu', (event) => event.preventDefault());
handle.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    if (event.repeat) return;
    held = true;
    startTurning();
  }
});
handle.addEventListener('keyup', stopTurning);
// Screen readers, switches and voices press buttons without holding them, so one press does the lot.
handle.addEventListener('click', (event) => {
  if (event.detail === 0) startTurning();
});

// ——— Buttons ———

button('begin').addEventListener('click', () => {
  if (isAllDone(tickets) && !tickets.asleep) goodNight();
  else if (isAllDone(tickets)) openTickets();
  else start(JOBS[isDone(tickets, tickets.at) ? [...JOBS.keys()].find((i) => !isDone(tickets, i) && isOpen(tickets, i))! : tickets.at]!);
});
button('undo').addEventListener('click', undo);
button('shake').addEventListener('click', () => shake());
button('over').addEventListener('click', turn);
button('flap').addEventListener('click', () => {
  if (!isIdle()) return;
  setFlap(!flapOnly);
  pointer = null;
  sayFlap();
  wake();
});
button('stuck').addEventListener('click', help);
button('press').addEventListener('click', press);
button('next').addEventListener('click', onward);
button('again').addEventListener('click', () => {
  if (isTooSoon()) return;
  start(job);
});
const sound = button('sound');
sound.setAttribute('aria-pressed', String(laundry.playing));
sound.addEventListener('click', () => {
  laundry.playing = !laundry.playing;
  sound.setAttribute('aria-pressed', String(laundry.playing));
  write(SOUND_AS, laundry.playing ? 'on' : 'off');
  laundry.tick();
});

const list = find<HTMLDialogElement>('#tickets');
function openTickets(): void {
  if (hold) letGo();
  crank.turning = false;
  const done = doneCount(tickets);
  const neat = neatCount(tickets);
  find('#tally').textContent = done ? `${done} of ${JOBS.length} folded, ${neat} of them in as few folds as it takes.` : 'Nothing folded yet. It’s early.';
  find('#jobs').replaceChildren(...JOBS.map(({ id, who, what, best }, at) => {
    const item = document.createElement('li');
    const row = document.createElement('button');
    row.type = 'button';
    const open = isOpen(tickets, at);
    const folded = tickets.folds[id];
    const name = document.createElement('b');
    name.textContent = open ? who : `Ticket ${at + 1}`;
    const about = document.createElement('span');
    about.textContent = open ? what : 'Not in yet';
    const mark = document.createElement('small');
    mark.textContent = folded === undefined ? '' : folded <= best ? `${folded} ${folded === 1 ? 'fold' : 'folds'} ★` : `${folded} folds, best ${best}`;
    row.append(name, mark, about);
    row.setAttribute('aria-disabled', String(!open));
    if (stage !== 'title' && !isLost() && job === JOBS[at]) row.setAttribute('aria-current', 'true');
    row.addEventListener('click', () => {
      if (!open) return;
      list.close();
      start(JOBS[at]!);
    });
    item.append(row);
    return item;
  }));
  find<HTMLElement>('#basket').hidden = done < LOST_AFTER;
  find('#basket-says').textContent = tickets.found ? `${tickets.found} folded and back on the shelf. There’s always more.` : 'There’s a basket of things nobody’s come back for, each with a photograph of how it was folded.';
  button('night').hidden = !isAllDone(tickets);
  list.showModal();
  list.scrollTop = 0;
  find<HTMLElement>('#tickets-name').focus({ preventScroll: true });
}
button('open-tickets').addEventListener('click', openTickets);
button('rummage').addEventListener('click', () => {
  list.close();
  rummage(tickets.found);
});
button('night').addEventListener('click', () => {
  list.close();
  goodNight();
});
list.querySelector('.shut')!.addEventListener('click', () => list.close());
list.addEventListener('click', (event) => {
  const { left, right, top, bottom } = list.getBoundingClientRect();
  if (event.target === list && (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom)) list.close();
});
const note = find<HTMLDialogElement>('#note');
button('pocket').addEventListener('click', () => note.close());
note.addEventListener('close', () => {
  const letter = unread(tickets);
  if (letter) tickets = { ...tickets, notes: [...tickets.notes, letter.after] };
  save();
  onward();
});

addEventListener('blur', stopTurning);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopTurning();
});
calm.addEventListener('change', wake);
new ResizeObserver(measure).observe(find('#stage'));

button('begin').textContent = isAllDone(tickets) ? (tickets.asleep ? 'Look through the tickets' : 'See to the crying') : doneCount(tickets) ? 'Back to work' : 'Clock on';
go('title');
void document.fonts.load("40px 'Chicle'").then(() => {
  // Letters printed before the font came are in the wrong one.
  if (stage !== 'title') cloth = weaveNow();
  wake();
}).catch(() => undefined);
