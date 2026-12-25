import { carArt, lidArt, ROUND } from './car';
import { covers, fits, grumbles, settle, size, squares, type Grumble, type Packed, type Square } from './boot';
import { about, advice, moan, plate, sentence, thingSign, UNIT } from './signs';
import { Sound } from './sound';
import { ALONE, DONE_AS, HAPPY, readDone, seenOff, SOUND_AS, strangerOff, waiting } from './store';
import { JOBS, stranger, today, type Job } from './street';
import { THINGS, type ThingId } from './things';

const find = <T extends Element>(selector: string): T => document.querySelector<T>(selector)!;
const [body, board, scene, pavement, car, lid, landing, things] = [document.body, find<HTMLElement>('#board'), find<HTMLElement>('#scene'), find<HTMLElement>('#pavement'), find<HTMLElement>('#car'), find<HTMLElement>('#lid'), find<HTMLElement>('#landing'), find<HTMLElement>('#things')];
const says = find<HTMLElement>('#says');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const sound = new Sound();

function load(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function save(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // They'll still have been seen off, just not remembered.
  }
}

let done = readDone(load(DONE_AS));
/** Which door, or null for the stranger. */
let door: number | null = 0;
let day = today();
let job: Job = JOBS[0]!;
let packed: Packed[] = [];
/** How things on the pavement are turned. */
let turnedTo = new Map<ThingId, number>();
let chosen: ThingId | null = null;
let helped = false;
let stage: 'title' | 'packing' | 'leaving' | 'letter' = 'title';
let timer = 0;
/** What the chosen thing was last heard to be upset about. */
let told = '';
/** Whether anything's gone in yet. */
let begun = false;
/** When this boot was opened. */
let opened = 0;
/** What was in the last boot, for anyone who pops back to it. */
let left: { door: number | null; day: number; packed: Packed[]; turnedTo: Map<ThingId, number>; helped: boolean } | null = null;
const short = matchMedia('(max-height: 460px)');
/** What's in somebody's hands. `x` and `y` are where its corner is, in squares of the boot. */
let held: { id: ThingId; turn: number; x: number; y: number; from: Packed | null; keyed: boolean; grab: Square } | null = null;
let press: { id: ThingId; pointer: number; x: number; y: number } | null = null;

const buttons = new Map<ThingId, HTMLButtonElement>();
/** Where the boot is on the board, and how big a square is. */
let room = { x: 0, y: 0, cell: 40 };
const spots = new Map<ThingId, { x: number; y: number; cell: number }>();

const turnOf = (id: ThingId): number => (held?.id === id ? held.turn : (packed.find((each) => each.id === id)?.turn ?? turnedTo.get(id) ?? 0));
const isIn = (id: ThingId): boolean => packed.some((each) => each.id === id);
const say = (words: string): void => {
  says.textContent = words;
};
const others = (): Packed[] => packed.filter(({ id }) => id !== held?.id);

/** What they asked for. Where there's no room for that and the signs' words, it's the words once there's something to choose. */
function bubble(): void {
  const ask = find<HTMLElement>('#ask');
  ask.style.height = '';
  if (short.matches && !begun) {
    // As tall as what they asked for, whichever's in it, so that nothing moves between one tap and the next.
    ask.textContent = `“${job.ask}”`;
    ask.style.height = `${ask.offsetHeight}px`;
  }
  const rules = short.matches && chosen ? advice(chosen).map(({ words }) => words).join('. ') : '';
  ask.textContent = rules || `“${job.ask}”`;
  ask.classList.toggle('blank', short.matches && begun && !rules);
  board.classList.toggle('begun', begun);
}
/** Leaves as much room under the board as the most particular thing needs, so that choosing it doesn't move anything. */
function reserve(): void {
  const all = find<HTMLElement>('#chosen');
  all.style.minHeight = '0';
  const most = Math.max(...job.things.map((id) => {
    label(id);
    return Math.ceil(all.getBoundingClientRect().height);
  }));
  all.style.minHeight = `${most}px`;
  label(chosen);
}
function label(id: ThingId | null): void {
  find('#name').textContent = id ? THINGS[id].name : '';
  find('#is').textContent = (id && about(id)) || '';
  find('#advice').innerHTML = id ? advice(id).map(({ sign, words }) => `<li>${sign}${words}</li>`).join('') : '';
}
/** Finds room for the car, and for everything that isn't in it. */
function measure(): void {
  bubble();
  const [bounds, view, ground] = [board.getBoundingClientRect(), scene.getBoundingClientRect(), pavement.getBoundingClientRect()];
  const [left, top] = [bounds.left + board.clientLeft, bounds.top + board.clientTop];
  const [w, h] = [job.boot[0]!.length, job.boot.length];
  const ask = find<HTMLElement>('#ask').getBoundingClientRect();
  // It's over the car, or under the pavement on a short screen.
  const above = !short.matches;
  const over = above && ask.height ? ask.height + 14 : 4;
  const across = w + ROUND.left + ROUND.right;
  const down = h + ROUND.top + ROUND.bottom;
  const cell = Math.max(12, Math.min((view.width - 12) / across, (view.height - over - 4) / down, 92));
  room = { cell, x: view.left - left + (view.width - w * cell) / 2, y: view.top - top + over + Math.max(0, (view.height - over - down * cell) * 0.6) + ROUND.top * cell };

  const out = job.things.filter((id) => !isIn(id) && held?.id !== id);
  const label = find<HTMLElement>('#left').offsetHeight + 4;
  const [wide, tall] = [ground.width - 20, ground.height - label - 8 - (above ? 0 : ask.height + 8)];
  spots.clear();
  for (let small = Math.min(cell, 74); ; small -= 1) {
    let [x, y, row] = [0, 0, 0];
    const flow: [ThingId, number, number][] = [];
    for (const id of out) {
      const [sw, sh] = size(id, turnOf(id));
      if (x && x + sw * small > wide) [x, y, row] = [0, y + row + 9, 0];
      flow.push([id, x, y]);
      x += sw * small + 12;
      row = Math.max(row, sh * small);
    }
    if (y + row > tall && small > 8) continue;
    for (const [id, sx, sy] of flow) spots.set(id, { x: ground.left - left + 10 + sx, y: ground.top - top + label + sy, cell: small });
    return;
  }
}
function place(id: ThingId): void {
  const button = buttons.get(id)!;
  const turn = turnOf(id);
  const inBoot = packed.find((each) => each.id === id);
  const spot = held?.id === id ? { x: room.x + held.x * room.cell, y: room.y + held.y * room.cell, cell: room.cell } : inBoot ? { x: room.x + inBoot.x * room.cell, y: room.y + inBoot.y * room.cell, cell: room.cell } : spots.get(id)!;
  const [w, h] = size(id, turn);
  button.style.width = `${w * spot.cell}px`;
  button.style.height = `${h * spot.cell}px`;
  button.style.transform = `translate(${spot.x}px, ${spot.y}px)`;
  if (button.dataset.turn !== String(turn)) {
    button.dataset.turn = String(turn);
    const [cx, cy] = squares(id, turn)[0]!;
    button.innerHTML = `<svg viewBox="0 0 ${w * UNIT} ${h * UNIT}" aria-hidden="true">${thingSign(id, turn)}<g class="cross" transform="translate(${cx * UNIT + 2} ${cy * UNIT + 1})"><path d="M10 0 21 19H-1z" fill="#fff" stroke="#c4161c" stroke-width="3.5" stroke-linejoin="round"/><path d="M10 6v6M10 15v.6" stroke="#16181a" stroke-width="2.8" stroke-linecap="round"/></g></svg>`;
  }
}
const upset = (): Grumble[] =>
  // Nobody minds being apart until the other one's in too.
  grumbles(job.boot, others()).filter(({ rule, other }) => rule !== 'beside' || isIn(other!));
function show(): void {
  const out = job.things.length - packed.length;
  find('#left').textContent = out ? `Still on the pavement: ${out}` : 'Nothing left on the pavement';
  measure();
  const cross = new Map(upset().map((each) => [each.id, each]));
  for (const id of job.things) {
    place(id);
    const button = buttons.get(id)!;
    button.classList.toggle('held', held?.id === id);
    button.classList.toggle('keyed', held?.id === id && held.keyed);
    button.classList.toggle('chosen', chosen === id);
    button.classList.toggle('upset', cross.has(id));
    const rules = [about(id), ...advice(id).map(({ words }) => words)].filter(Boolean).join('. ');
    const where = held?.id === id ? 'in your hands' : isIn(id) ? 'in the boot' : 'on the pavement';
    button.setAttribute('aria-label', `${THINGS[id].name}, ${where}${rules ? `. ${rules}` : ''}${cross.has(id) ? `. ${moan(cross.get(id)!)}` : ''}`);
  }
  const scale = room.cell / UNIT;
  for (const [layer, z] of [[car, ''], [lid, '20']] as const) {
    const svg = layer.firstElementChild as SVGElement;
    svg.style.left = `${room.x}px`;
    svg.style.top = `${room.y}px`;
    svg.setAttribute('width', String(job.boot[0]!.length * room.cell));
    svg.setAttribute('height', String(job.boot.length * room.cell));
    layer.style.zIndex = z;
  }
  const view = scene.getBoundingClientRect();
  const bounds = board.getBoundingClientRect();
  board.style.setProperty('--far', `${view.left - bounds.left - board.clientLeft + view.width / 2}px ${view.top - bounds.top - board.clientTop + view.height * 0.31}px`);
  drawLanding(scale);
  find('#shut').setAttribute('aria-disabled', String(out > 0));
  find('#turn').setAttribute('aria-disabled', String(!chosen));
  tell(cross);
}
function tell(cross: ReadonlyMap<ThingId, Grumble>): void {
  label(chosen);
  const own = chosen && cross.get(chosen);
  // Once is enough, however often it's drawn.
  const now = own && !held ? moan(own) : '';
  if (now && now !== told) say(now);
  told = now;
}

/** The nearest place to where it's held that it would go, if there is one. */
function nearest(): Packed | null {
  if (!held) return null;
  let best: Packed | null = null;
  let far = 1.3;
  for (let y = Math.floor(held.y) - 1; y <= Math.ceil(held.y) + 1; y++)
    for (let x = Math.floor(held.x) - 1; x <= Math.ceil(held.x) + 1; x++) {
      const away = Math.hypot(x - held.x, y - held.y);
      const spot: Packed = { id: held.id, turn: held.turn, x, y };
      if (away < far && fits(job.boot, others(), spot)) [best, far] = [spot, away];
    }
  return best;
}
function drawLanding(scale: number): void {
  const spot = nearest();
  const rest = spot && settle(job.boot, [...others(), spot]).at(-1)!;
  landing.innerHTML = rest ? `<svg style="left:${room.x + rest.x * room.cell}px;top:${room.y + rest.y * room.cell}px" width="${UNIT * scale}" height="${UNIT * scale}" viewBox="0 0 ${UNIT} ${UNIT}" opacity=".75">${plate(squares(rest.id, rest.turn), 1, '#ffd100', 9)}${plate(squares(rest.id, rest.turn), 5, '#262b31', 6)}</svg>` : '';
}

function choose(id: ThingId | null): void {
  if (chosen !== id) say('');
  chosen = id;
}
function take(id: ThingId, keyed: boolean, grab: Square): void {
  const from = packed.find((each) => each.id === id) ?? null;
  choose(id);
  say('');
  const turn = turnOf(id);
  const [w] = size(id, turn);
  held = { id, turn, keyed, grab, from, x: from?.x ?? Math.floor((job.boot[0]!.length - w) / 2), y: from ? from.y : -1 };
  packed = others();
  sound.lift();
  if (keyed) say(`You’ve got ${sentence(id)}.`);
}
/** Lets go. It goes in if there's room for it. */
function letGo(over: boolean): void {
  if (!held) return;
  const { id, turn, from } = held;
  const spot = over ? nearest() : null;
  const before = packed;
  const minded = minding();
  if (spot) {
    held = null;
    packed = settle(job.boot, [...before, spot]);
    sound.thump(squares(id, 0).length);
    begun = true;
    show();
    report(id, minded);
  } else if (over) {
    sound.no();
    const full = `There’s no room for ${sentence(id)} there.`;
    if (held.keyed) {
      say(full);
      return shake(id);
    }
    held = null;
    // Back where it came from, as long as it came from there.
    if (from) packed = [...before, from];
    else turnedTo.set(id, turn);
    show();
    say(full);
    shake(id);
  } else {
    held = null;
    turnedTo.set(id, turn);
    packed = settle(job.boot, before);
    show();
    report(null, minded);
  }
}
const minding = (): Set<string> => new Set(upset().map(moan));
/** What to say once something's in: who's just been upset by it, or that it's time to go. */
function report(id: ThingId | null, minded: ReadonlySet<string>): void {
  const all = upset();
  const last = packed.length === job.things.length;
  const news = all.find((each) => each.id === id) ?? all.find((each) => !minded.has(moan(each))) ?? (last ? all[0] : undefined);
  say(news ? moan(news) : last ? 'That’s everything. Shut the boot.' : '');
}
function shake(id: ThingId): void {
  const button = buttons.get(id)!;
  button.classList.remove('shake');
  void button.offsetWidth;
  button.classList.add('shake');
}
function turnIt(id: ThingId): void {
  const next = (turnOf(id) + 1) % 4;
  const minded = minding();
  if (held?.id === id) {
    const [w, h] = size(id, held.turn);
    // Round the middle for the keys, or round where it's held.
    const [gx, gy] = held.grab;
    held.grab = [h - gy, gx];
    if (!held.keyed) [held.x, held.y] = [held.x + gx - held.grab[0], held.y + gy - held.grab[1]];
    else [held.x, held.y] = [Math.round(held.x + (w - h) / 2), Math.round(held.y + (h - w) / 2)];
    held.turn = next;
    if (held.keyed) keepNear();
  } else {
    const at = packed.find((each) => each.id === id);
    if (at) {
      const rest = packed.filter((each) => each.id !== id);
      const spots = [-2, -1, 0, 1, 2].flatMap((dy) => [-2, -1, 0, 1, 2].map((dx): Packed => ({ id, turn: next, x: at.x + dx, y: at.y + dy })));
      const far = (each: Packed) => Math.hypot(each.x - at.x, each.y - at.y);
      const spot = spots.sort((a, b) => far(a) - far(b)).find((each) => fits(job.boot, rest, each));
      if (!spot) {
        say('There’s no room to turn it in there.');
        sound.no();
        shake(id);
        return;
      }
      packed = settle(job.boot, [...rest, spot]);
    } else turnedTo.set(id, next);
  }
  sound.turn();
  show();
  if (held?.keyed) whereabouts();
  else if (!held) report(isIn(id) ? id : null, minded);
}
/** Says where the keys have got something to. */
function whereabouts(): void {
  if (held) say(`${held.x + 1} across, ${held.y < 0 ? 'above the boot' : `${held.y + 1} down`}. ${nearest() ? 'It fits.' : 'It doesn’t fit.'}`);
}
/** Hands can't take something further than the edge of the car. */
function keepNear(): void {
  if (!held) return;
  const [w, h] = size(held.id, held.turn);
  held.x = Math.max(0, Math.min(job.boot[0]!.length - w, held.x));
  held.y = Math.max(-1, Math.min(job.boot.length - h, held.y));
}

function begin(at: number | null, on = today()): void {
  door = at;
  day = on;
  job = at === null ? stranger(day) : JOBS[at]!;
  packed = [];
  turnedTo = new Map();
  chosen = held = press = null;
  helped = begun = false;
  opened = performance.now();
  clearTimeout(timer);
  stage = 'packing';
  board.classList.remove('shut', 'away');
  const [w, h] = [job.boot[0]!.length * UNIT, job.boot.length * UNIT];
  car.innerHTML = `<svg id="body" viewBox="0 0 ${w} ${h}" aria-hidden="true">${carArt(job.boot, job.look)}</svg>`;
  lid.innerHTML = `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${lidArt(job.boot, job.look)}</svg>`;
  buttons.clear();
  things.replaceChildren(
    ...job.things.map((id, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'thing';
      button.dataset.thing = id;
      button.setAttribute('aria-describedby', 'keys');
      buttons.set(id, button);
      // They've been put down any old how. Whatever has to be a way up is put down that way up.
      turnedTo.set(id, THINGS[id].up ? 0 : (i * 3 + 1) % 4);
      return button;
    }),
  );
  find('#whose').textContent = `${job.door}: ${job.who}`;
  find('#ask').textContent = `“${job.ask}”`;
  say(at === 0 && done.jobs[0] === null ? 'Drag things into the boot. Tap one to choose it, and again to turn it.' : '');
  if (left && left.door === door && (door !== null || left.day === day)) {
    ({ packed, turnedTo, helped } = left);
    begun = packed.length > 0;
  }
  left = null;
  told = '';
  sound.park();
  look();
  reserve();
  show();
  const ask = find<HTMLElement>('#ask');
  ask.focus();
  // There's no room for it on small screens once something's packed.
  if (document.activeElement !== ask) find<HTMLElement>('#whose').focus();
}
/** Shows the right screen. */
function look(): void {
  body.dataset.stage = stage;
  find<HTMLElement>('#title').hidden = stage !== 'title';
  find<HTMLElement>('#letter').hidden = stage !== 'letter';
  const covered = stage === 'title' || stage === 'letter';
  board.inert = covered || stage === 'leaving';
  find<HTMLElement>('footer').inert = covered || stage === 'leaving';
  find('main').scrollTop = 0;
}
function lights(marks: number | null): string {
  return marks === null ? '' : `<span class="stars" role="img" aria-label="${marks & HAPPY ? 'Nobody upset' : 'Somebody upset'}${marks & ALONE ? ', and all your own work' : ''}">${marks & HAPPY ? '★' : '☆'}${marks & ALONE ? '★' : '☆'}</span>`;
}
function openTitle(): void {
  clearTimeout(timer);
  if (stage === 'packing') {
    putBack();
    left = { door, day, packed, turnedTo, helped };
  }
  const first = body.dataset.stage === 'title';
  sound.park();
  held = press = null;
  stage = 'title';
  board.classList.remove('shut', 'away');
  const next = waiting(done);
  find('#whose').textContent = '';
  find('#go').textContent = next === 0 ? 'Start with No. 1' : next < JOBS.length ? `Next, ${JOBS[next]!.door}` : 'Start again at No. 1';
  find('#doors').innerHTML = JOBS.map(({ door: number, who }, i) => `<li><button type="button" data-door="${i}"${i > next ? ' disabled' : ''}><b>${number}</b><span>${i > next && i === JOBS.length - 1 ? 'There isn’t a No. 24' : who}</span>${lights(done.jobs[i]!)}</button></li>`).join('');
  find('#stranger').textContent = done.day === today() ? 'Pack today’s stranger again' : 'There’s a stranger at the end of the road';
  look();
  if (!first) find<HTMLElement>('#go').focus();
}

function shut(): void {
  const out = job.things.filter((id) => !isIn(id));
  if (held || out.length) {
    say(out.length === 1 ? `Not without ${sentence(out[0]!)}.` : `There are still ${out.length} things on the pavement.`);
    sound.no();
    out.forEach(shake);
    return;
  }
  choose(null);
  press = null;
  stage = 'leaving';
  const cross = grumbles(job.boot, packed);
  const marks = cross.length ? 0 : HAPPY | (helped ? 0 : ALONE);
  done = door === null ? strangerOff(done, day) : seenOff(done, door, marks);
  save(DONE_AS, JSON.stringify(done));
  show();
  look();
  say('');
  board.classList.add('shut');
  sound.shut();
  sound.drive(!cross.length);
  void board.offsetWidth;
  board.classList.add('away');
  timer = window.setTimeout(() => letter(cross), calm.matches ? 1500 : 3400);
}
const ORDINARY = ['Well, we got here.', 'We’re here, more or less.', 'We’ve arrived, and we’d like to talk to you about it.'];
function letter(cross: readonly Grumble[]): void {
  stage = 'letter';
  const upsetThings = [...new Set(cross.map(({ id }) => id))];
  const lines = cross.length ? [ORDINARY[job.things.length % ORDINARY.length]!, ...upsetThings.slice(0, 4).map((id) => THINGS[id].sorry ?? moan(cross.find((each) => each.id === id)!)), ...(upsetThings.length > 4 ? ['We could go on.'] : [])] : [job.thanks];
  find('#from').textContent = `${job.to}, ${job.miles.toLocaleString('en-GB')} miles`;
  find('#words').replaceChildren(
    ...[...lines, job.who].map((words, i, all) => {
      const line = document.createElement(i === all.length - 1 ? 'b' : 'p');
      line.textContent = words;
      return line;
    }),
  );
  const tick = (yes: boolean) => `<svg viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="14" fill="${yes ? '#00693c' : '#c4161c'}"/><path d="${yes ? 'm8 15 5 6L22 9' : 'M7 15h16'}" stroke="#fff" stroke-width="4" fill="none"/></svg>`;
  find('#marks').innerHTML = `<li>${tick(!cross.length)}${!cross.length ? 'Nobody upset' : `${upsetThings.length} upset`}</li><li>${tick(!helped)}${!helped ? 'All your own work' : 'You had a hand'}</li>`;
  const next = door === null ? JOBS.length : door + 1;
  find('#next').textContent = next < JOBS.length ? `Next, ${JOBS[next]!.door}` : door === null ? 'Back to the close' : 'That’s everybody';
  look();
  find<HTMLElement>('#from').focus();
  sound.post();
}
/** Puts one thing where it goes, and takes out whatever's in the way of it. */
function lendAHand(): void {
  // The second half of a double click on the button that got here.
  if (held || performance.now() - opened < 400) return;
  const same = (a: Packed, b: Packed) => a.id === b.id && a.x === b.x && a.y === b.y && covers(a).join(' ') === covers(b).join(' ') && (!THINGS[a.id].up || a.turn === b.turn);
  const wrong = job.answer.findIndex((right) => !packed.some((each) => same(each, right)));
  if (wrong < 0) return say('It’s all just as it should be. Shut the boot.');
  if (packed.length === job.things.length && !upset().length) return say('Nobody’s upset, and it’s all in. Shut the boot.');
  const right = job.answer[wrong]!;
  helped = true;
  const mine = new Set(covers(right).map(String));
  const settled = job.answer.slice(0, wrong);
  const keep = packed.filter((each) => each.id !== right.id && !covers(each).some((square) => mine.has(String(square))));
  // What's right goes first, so that it stays put.
  packed = settle(job.boot, [...settled, right, ...keep.filter((each) => !settled.some(({ id }) => id === each.id))]);
  choose(right.id);
  sound.thump(squares(right.id, 0).length);
  begun = true;
  show();
  told = '';
  if (packed.length === job.things.length) report(right.id, new Set());
  else say(`${THINGS[right.id].name.replace(/ \(.*/, '')}: that goes there.`);
}

const point = (event: PointerEvent): Square => {
  const bounds = board.getBoundingClientRect();
  return [(event.clientX - bounds.left - board.clientLeft - room.x) / room.cell, (event.clientY - bounds.top - board.clientTop - room.y) / room.cell];
};
things.addEventListener('pointerdown', (event) => {
  const id = (event.target as Element).closest<HTMLElement>('.thing')?.dataset.thing as ThingId | undefined;
  sound.wake();
  if (!id || stage !== 'packing' || press || event.button > 0) return;
  if (held) {
    if (!held.keyed) return;
    putBack();
  }
  press = { id, pointer: event.pointerId, x: event.clientX, y: event.clientY };
  try {
    things.setPointerCapture(event.pointerId);
  } catch {
    // The finger's gone already.
  }
});
things.addEventListener('pointermove', (event) => {
  if (!press || event.pointerId !== press.pointer || stage !== 'packing') return;
  if (!held) {
    if (Math.hypot(event.clientX - press.x, event.clientY - press.y) < 7) return;
    const { id } = press;
    const button = buttons.get(id)!.getBoundingClientRect();
    const [w, h] = size(id, turnOf(id));
    take(id, false, [((press.x - button.left) / button.width) * w, ((press.y - button.top) / button.height) * h]);
  }
  follow(event);
});
function follow(event: PointerEvent): void {
  if (!held) return;
  const [x, y] = point(event);
  // Above a finger, where it can be seen.
  [held.x, held.y] = [x - held.grab[0], y - held.grab[1] - (event.pointerType === 'touch' ? 0.6 : 0)];
  show();
}
const overCar = (): boolean => {
  if (!held) return false;
  const [w, h] = size(held.id, held.turn);
  const [x, y] = [held.x + w / 2, held.y + h / 2];
  return x > -0.5 && y > -1.2 && x < job.boot[0]!.length + 0.5 && y < job.boot.length + 0.7;
};
things.addEventListener('pointerup', (event) => {
  if (!press || event.pointerId !== press.pointer) return;
  const { id } = press;
  press = null;
  if (held) {
    follow(event);
    letGo(overCar());
  } else if (chosen === id) turnIt(id);
  else {
    choose(id);
    show();
  }
});
/** Puts back whatever's in somebody's hands, just as it was. */
function putBack(): void {
  if (!held) return;
  if (held.from) packed = [...packed, held.from];
  else turnedTo.set(held.id, held.turn);
  held = null;
  show();
}
things.addEventListener('pointercancel', (event) => {
  if (event.pointerId !== press?.pointer) return;
  press = null;
  putBack();
});
things.addEventListener('contextmenu', (event) => event.preventDefault());
things.addEventListener('click', (event) => {
  // Only from a keyboard or a screen reader. Fingers and mice have been dealt with.
  const id = (event.target as Element).closest<HTMLElement>('.thing')?.dataset.thing as ThingId | undefined;
  if (event.detail || !id || press || stage !== 'packing') return;
  sound.wake();
  if (held?.id === id) return letGo(true);
  putBack();
  take(id, true, [0, 0]);
  keepNear();
  show();
});
things.addEventListener('focusout', () => {
  if (!held?.keyed || stage !== 'packing') return;
  putBack();
  say('Back where it was.');
});
things.addEventListener('focusin', (event) => {
  const id = (event.target as HTMLElement).dataset.thing as ThingId;
  if (press || held || id === chosen || !(event.target as Element).matches(':focus-visible')) return;
  choose(id);
  show();
});
addEventListener('keydown', (event) => {
  // Holding Enter down shouldn't pick something up and put it down, or press whatever's come up next, for as long as it's held.
  if (event.repeat && event.key === 'Enter') event.preventDefault();
  if (stage !== 'packing' || event.ctrlKey || event.metaKey || event.altKey) return;
  const way = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, Square | undefined>)[event.key];
  if (event.key.toLowerCase() === 'r') {
    if (chosen && !event.repeat) turnIt(chosen);
  } else if (event.key === 'Escape' && held) {
    const { id, turn } = held;
    press = held = null;
    turnedTo.set(id, turn);
    packed = settle(job.boot, packed);
    say('Back on the pavement.');
    show();
  } else if (way && held?.keyed) {
    event.preventDefault();
    held.x += way[0];
    held.y += way[1];
    keepNear();
    show();
    whereabouts();
  }
});
things.addEventListener(
  'wheel',
  (event) => {
    if (!held || held.keyed || event.timeStamp - wheeled < 160) return;
    wheeled = event.timeStamp;
    turnIt(held.id);
  },
  { passive: true },
);
let wheeled = 0;

// Double clicks go through to whatever's come up in the button's place.
const press1 = (selector: string, act: () => void) =>
  find<HTMLElement>(selector).addEventListener('click', (event) => {
    if (event.detail > 1) return;
    sound.wake();
    act();
  });
find('#turn').addEventListener('click', () => {
  sound.wake();
  if (chosen) turnIt(chosen);
  else say('Tap something first.');
});
find('#hand').addEventListener('click', () => {
  sound.wake();
  lendAHand();
});
press1('#shut', shut);
press1('#go', () => {
  const next = waiting(done);
  begin(next < JOBS.length ? next : 0);
});
press1('#stranger', () => begin(null));
press1('#again', () => begin(door, day));
press1('#next', () => {
  if (door !== null && door + 1 < JOBS.length) begin(door + 1);
  else openTitle();
});
press1('#street', openTitle);
find<HTMLElement>('#doors').addEventListener('click', (event) => {
  const button = (event.target as Element).closest<HTMLButtonElement>('button');
  if (!button || event.detail > 1) return;
  sound.wake();
  begin(Number(button.dataset.door));
});
find('#sound').addEventListener('click', () => {
  sound.set(!sound.on);
  save(SOUND_AS, sound.on ? 'on' : 'off');
  find('#sound').setAttribute('aria-pressed', String(sound.on));
});
sound.on = load(SOUND_AS) !== 'off';
find('#sound').setAttribute('aria-pressed', String(sound.on));
document.addEventListener('visibilitychange', () => sound.hush(document.hidden));
new ResizeObserver(() => {
  if (stage === 'packing' || stage === 'leaving') show();
}).observe(board);
const again = () => {
  if (stage !== 'packing' && stage !== 'leaving') return;
  reserve();
  show();
};
addEventListener('resize', again);
void document.fonts.ready.then(again);
// And again if one turns up late.
document.fonts.addEventListener('loadingdone', again);
openTitle();
