import { ACES } from './aces';
import { Sound } from './audio';
import { partridge as drawPartridge } from './figures';
import { clamp, TAU } from './geometry';
import type { Hole } from './hole';
import { HOLES, LIMIT, PAR, ROUND } from './holes';
import { against, called, CARD_AS, isOpen, mark, MUTED_AS, newRound, readCard, total, upNext, type Card } from './store';
import { Commentator } from './talk';
import { BALLS, View, type Aim } from './view';
import { calling, STEP, World, type Happening } from './world';

function find<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing #${id}`);
  return element as T;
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
    // It is still a game, only one that forgets.
  }
}

/** Under this much, letting go puts the putter down again. */
const LEAST = 0.05;
/** How long the ball lies in the cup before the card comes out. */
const GLOAT = 1.7;
const CONFETTI = ['#e2432f', '#f4b633', '#fff4df', '#57b9ff', '#f39aa5'];

const canvas = find<HTMLCanvasElement>('course');
const dialog = find<HTMLDialogElement>('card');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const view = new View(canvas);
const sound = new Sound(read(MUTED_AS) !== 'yes');
const partridge = new Commentator();

let card: Card = readCard(read(CARD_AS));
/** What is being played, or nothing in the clubhouse. */
let world: World | null = null;
let day = 0;
/** In a round, or only trying a hole. */
let inRound = false;
let player = 0;
/** The partridge is showing how it is done. */
let demo = false;
let demoAim = 0;
let finished = 0;
let aim: Aim = { angle: 0, power: 0.5 };
/** Aiming with a pointer, or from the keyboard. */
let drag: { id: number; x: number; y: number } | null = null;
let keyed = false;
let talking = 0;
let quiet = 0;
let ticked = 0;
let wasCalling = -1;
let wasLie = 'still';

// --- What the partridge says ---

function say(text: string | null, seconds = 3.4): void {
  if (!text) return;
  find('caption').textContent = text;
  talking = Math.min(2, 0.4 + text.length / 34);
  quiet = seconds;
}

// --- Getting about ---

function setScene(scene: 'clubhouse' | 'play'): void {
  document.body.dataset.scene = scene;
  find('clubhouse').hidden = scene !== 'clubhouse';
  find('play').hidden = scene !== 'play';
  canvas.tabIndex = scene === 'play' ? 0 : -1;
  scrollTo(0, 0);
}

function fit(): void {
  if (!world) return;
  const { left, top, width, height } = find('green').getBoundingClientRect();
  const words = ['sign', 'strokes', 'leave', 'corner'].map((id) => find(id).getBoundingClientRect());
  view.fit({ x: left, y: top, width, height }, Math.min(2, devicePixelRatio || 1), words);
}

function start(hole: number, showing = false): void {
  day = hole;
  demo = showing;
  world = new World(HOLES[hole]!);
  finished = 0;
  drag = null;
  keyed = false;
  wasLie = 'still';
  wasCalling = -1;
  demoAim = 0;
  if (dialog.open) dialog.close();
  setScene('play');
  const { cup, tee, name, verse, hint } = HOLES[hole]!;
  aim = { angle: Math.atan2(cup.y - tee.y, cup.x - tee.x), power: 0.5 };
  find('number').textContent = hole < ROUND ? String(hole + 1) : '19';
  find('name').textContent = name;
  find('verse').textContent = verse;
  document.body.classList.toggle('dark', hole >= 9);
  count();
  view.show(HOLES[hole]!);
  fit();
  say(demo ? 'Hold my headset.' : hint, 9);
  canvas.focus({ preventScroll: true });
}

function count(): void {
  const { strokes } = world!;
  const whose = inRound && card.playing!.scores.length > 1 ? `${BALLS[player]!.name}: ` : '';
  const ball = document.createElement('i');
  ball.style.background = BALLS[ballOf()]!.body;
  find('strokes').replaceChildren(ball, demo ? 'The partridge' : whose + (strokes === 0 ? `Par ${HOLES[day]!.par}` : strokes === 1 ? '1 stroke' : `${strokes} strokes`));
}

const ballOf = (): number => (demo ? 3 : inRound ? player : 0);

function carryOn(): void {
  const turn = card.playing && upNext(card.playing);
  if (!turn) {
    toClubhouse();
    return;
  }
  inRound = true;
  player = turn.player;
  start(turn.hole);
}

function toClubhouse(): void {
  world = null;
  demo = false;
  inRound = false;
  if (dialog.open) dialog.close();
  document.body.classList.remove('dark');
  setScene('clubhouse');
  paintBackdrop();
  listHoles();
  paintPictures();
  find('title').focus({ preventScroll: true });
}

/** Woods in the morning, with a clearing for the clubhouse. */
function paintBackdrop(): void {
  const dots = Math.min(2, devicePixelRatio || 1);
  view.backdrop(dots);
  const perch = find<HTMLCanvasElement>('perch');
  const { width, height } = perch.getBoundingClientRect();
  perch.width = width * dots;
  perch.height = height * dots;
  const pen = perch.getContext('2d')!;
  const size = (height * dots) / 9;
  pen.setTransform(size, 0, 0, size, perch.width / 2 - size * 0.4, perch.height - size * 0.6);
  drawPartridge(pen, 1, 0);
}

// --- The clubhouse ---

const holes = HOLES.map((hole, i) => {
  const item = document.createElement('li');
  const button = document.createElement('button');
  button.type = 'button';
  const picture = document.createElement('canvas');
  picture.setAttribute('aria-hidden', 'true');
  const number = document.createElement('span');
  number.className = 'day';
  number.textContent = i < ROUND ? String(i + 1) : '19';
  const name = document.createElement('strong');
  name.textContent = hole.name;
  const best = document.createElement('span');
  best.className = 'best';
  const verse = document.createElement('small');
  verse.textContent = hole.verse;
  button.append(picture, number, name, best, verse);
  button.addEventListener('click', () => {
    sound.wake();
    inRound = false;
    start(i);
  });
  item.append(button);
  find('holes').append(item);
  return { hole, button, picture, best, verse };
});

function listHoles(): void {
  holes.forEach(({ hole, button, best, verse }, i) => {
    const strokes = card.best[i]!;
    const open = isOpen(card, i);
    button.disabled = !open;
    best.hidden = strokes === 0;
    best.textContent = strokes === 1 ? 'In one!' : `Best ${strokes}`;
    verse.textContent = open ? hole.verse : 'Opens once you’ve played all twelve';
  });
  const turn = card.playing && upNext(card.playing);
  find('carry-on').hidden = !turn;
  if (turn) find('carry-on').textContent = `Carry on from hole ${turn.hole + 1}`;
  // With a round to go back to, starting another is the lesser button.
  find('carry-on').classList.toggle('plain', !turn);
  find('start').classList.toggle('plain', !!turn);
  find('start').textContent = turn ? 'Start a new round' : 'Play a round';
  find('record').textContent = card.round ? `Best round: ${card.round}, ${against(card.round, PAR)}` : '';
}

/** Paint the little pictures one at a time, so that the page opens at once. */
function paintPictures(): void {
  // Out of sight they have no size, so the rest wait until somebody is back.
  if (world || unpainted.length === 0) return;
  const { hole, picture } = unpainted.shift()!;
  const { width, height } = picture.getBoundingClientRect();
  const small = new View(picture);
  const still = new World(hole);
  while (still.time < 1.7) still.step();
  small.show(hole);
  small.fit({ x: width * 0.04, y: height * 0.13, width: width * 0.92, height: height * 0.8 }, Math.min(2, devicePixelRatio || 1));
  small.draw(still, { ball: 0, aim: null, calm: true, talking: 0 });
  clearTimeout(painting);
  painting = setTimeout(paintPictures);
}
let painting: ReturnType<typeof setTimeout> | undefined;
const unpainted = [...holes];

find<HTMLFormElement>('tee-off').addEventListener('submit', (event) => {
  event.preventDefault();
  sound.wake();
  const players = Number(new FormData(event.target as HTMLFormElement).get('players'));
  card = { ...card, playing: newRound(clamp(players || 1, 1, 4)) };
  save(CARD_AS, JSON.stringify(card));
  carryOn();
});
find('carry-on').addEventListener('click', () => {
  sound.wake();
  carryOn();
});

// --- The end of a hole ---

/** Write the score down at once, in case somebody leaves while the gallery is still cheering. */
function finish(): void {
  letGo();
  finished = 0.001;
  const { strokes, done } = world!;
  const hole = HOLES[day]!;
  if (demo) return;
  const score = Math.min(strokes, LIMIT);
  card = mark(card, day, score, inRound);
  save(CARD_AS, JSON.stringify(card));
  last = { score, sunk: done, remark: partridge.result(score, hole.par, done) };
  say(last.remark, 9);
}
let last = { score: 0, sunk: true, remark: '' };

function showCard(): void {
  const { score, sunk, remark } = last;
  const hole = HOLES[day]!;
  const round = inRound ? card.playing : null;
  const turn = round && upNext(round);
  const over = !!round && !turn;
  const alone = !round || round.scores.length === 1;
  let heading = sunk ? called(score, hole.par) : 'Picked up';
  let words = remark;
  if (over) {
    const totals = round.scores.map(total);
    const least = Math.min(...totals);
    const winners = BALLS.filter((_, i) => totals[i] === least);
    heading = alone ? `Round in ${least}` : winners.length > 1 ? 'A draw!' : `${winners[0]!.name} wins!`;
    words = `${against(least, PAR).replace(/^./, (letter) => letter.toUpperCase())}. ${partridge.round(least - PAR)}`;
  } else if (!alone) {
    heading = `${BALLS[player]!.name}: ${heading}`;
  }
  find('result').textContent = heading;
  find('remark').textContent = words;
  find('table').replaceChildren(...(round ? round.scores.map((row, i) => table(row, alone ? 'Your card' : BALLS[i]!.name, alone ? null : BALLS[i]!.body)) : []));
  const nineteenth = isOpen(card, ROUND);
  const next = find('next');
  if (turn) next.textContent = !alone && turn.player > 0 ? `${BALLS[turn.player]!.name}’s turn` : `On to hole ${turn.hole + 1}`;
  else if (day < ROUND - 1 && !round) next.textContent = `On to hole ${day + 2}`;
  else if (day < ROUND && nineteenth) next.textContent = 'To the nineteenth hole';
  else next.textContent = 'Back to the clubhouse';
  find('again').hidden = !!round;
  find('home').hidden = next.textContent === 'Back to the clubhouse';
  find('show').hidden = (sunk && score === 1) || hole.par === 1 || over;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}

function table(row: readonly number[], name: string, colour: string | null): HTMLTableElement {
  const made = document.createElement('table');
  const title = made.createCaption();
  if (colour) {
    const ball = document.createElement('i');
    ball.style.background = colour;
    title.append(ball);
  }
  const sum = total(row);
  title.append(row.length ? `${name}: ${sum}, ${against(sum, row.length * 3)}` : name);
  for (const from of [0, ROUND / 2]) {
    const numbers = made.insertRow();
    const strokes = made.insertRow();
    for (let hole = from; hole < from + ROUND / 2; hole++) {
      const heading = document.createElement('th');
      heading.scope = 'col';
      heading.textContent = String(hole + 1);
      numbers.append(heading);
      const cell = strokes.insertCell();
      const score = row[hole];
      cell.textContent = score ? String(score) : '';
      if (score) cell.className = score === 1 ? 'ace' : score < HOLES[hole]!.par ? 'under' : '';
    }
  }
  return made;
}

find('next').addEventListener('click', () => {
  if (inRound && card.playing && upNext(card.playing)) carryOn();
  else if (!inRound && day < ROUND - 1) start(day + 1);
  else if (day < ROUND && isOpen(card, ROUND)) {
    inRound = false;
    start(ROUND);
  } else toClubhouse();
});
find('again').addEventListener('click', () => start(day));
find('show').addEventListener('click', () => start(day, true));
find('home').addEventListener('click', toClubhouse);
find('leave').addEventListener('click', () => {
  if (demo) showCard();
  else toClubhouse();
});
// Escape puts the card away, and there is nothing behind it to play.
dialog.addEventListener('cancel', (event) => {
  event.preventDefault();
  toClubhouse();
});

// --- Putting ---

const canAim = (): boolean => !!world && !demo && !dialog.open && world.lie !== 'sunk' && finished === 0;

function putt(): void {
  if (!world?.ready || !canAim()) return;
  world.putt(aim.angle, aim.power);
  count();
}

function letGo(): void {
  drag = null;
  canvas.classList.remove('aiming');
}

canvas.addEventListener('pointerdown', (event) => {
  sound.wake();
  if (event.button !== 0 || !canAim()) return;
  // A second finger is somebody changing their mind.
  if (drag) {
    if (drag.id !== event.pointerId) letGo();
    return;
  }
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
  aim = { ...aim, power: 0 };
  keyed = false;
  canvas.setPointerCapture(event.pointerId);
  canvas.classList.add('aiming');
});
canvas.addEventListener('pointermove', (event) => {
  if (drag?.id !== event.pointerId) return;
  const dx = drag.x - event.clientX;
  const dy = drag.y - event.clientY;
  const reach = clamp(Math.min(innerWidth, innerHeight) * 0.36, 90, 230);
  const power = Math.min(1, Math.hypot(dx, dy) / reach);
  const way = view.bearing(dx, dy);
  aim = { power, angle: power > 0.01 ? Math.atan2(way.y, way.x) : aim.angle };
  const notch = Math.round(power * 12);
  if (notch !== ticked) sound.tick(power);
  ticked = notch;
});
canvas.addEventListener('pointerup', (event) => {
  if (drag?.id !== event.pointerId) return;
  letGo();
  if (aim.power >= LEAST) putt();
});
for (const event of ['pointercancel', 'lostpointercapture'] as const) {
  canvas.addEventListener(event, ({ pointerId }) => {
    if (drag?.id === pointerId) letGo();
  });
}
canvas.addEventListener('contextmenu', (event) => {
  if (drag) event.preventDefault();
});

canvas.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey || !canAim()) return;
  const fine = event.shiftKey ? 0.2 : 1;
  const turn = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
  const harder = { ArrowUp: 1, ArrowDown: -1 }[event.key];
  if (turn) aim = { ...aim, angle: (aim.angle + turn * 0.045 * fine) % TAU };
  else if (harder) aim = { ...aim, power: clamp(aim.power + harder * 0.04 * fine, LEAST, 1) };
  else if (event.key === ' ' || event.key === 'Enter') {
    event.preventDefault();
    if (event.repeat || drag) return;
    sound.wake();
    if (keyed) putt();
  } else return;
  event.preventDefault();
  if (!keyed) aim = { ...aim, power: Math.max(aim.power, 0.3) };
  keyed = true;
  clearTimeout(telling);
  telling = setTimeout(tellAim, 500);
});

/** The aim in words, for whoever cannot see it. */
function tellAim(): void {
  if (!world || !keyed) return;
  const { ball, hole } = world;
  const cup = Math.atan2(hole.cup.y - ball.y, hole.cup.x - ball.x);
  const off = Math.round((Math.atan2(Math.sin(aim.angle - cup), Math.cos(aim.angle - cup)) / TAU) * 360);
  find('aimed').textContent = `Aiming ${off === 0 ? 'at the hole' : `${Math.abs(off)} degrees ${off < 0 ? 'left' : 'right'} of the hole`}, power ${Math.round(aim.power * 100)}%`;
}
let telling: ReturnType<typeof setTimeout> | undefined;

addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
  if (event.key.toLowerCase() === 'm') toggleSound();
  else if (event.key === 'Escape' && drag) letGo();
});

function toggleSound(): void {
  sound.set(!sound.on);
  find('sound').setAttribute('aria-pressed', String(sound.on));
  save(MUTED_AS, sound.on ? 'no' : 'yes');
}
find('sound').setAttribute('aria-pressed', String(sound.on));
find('sound').addEventListener('click', toggleSound);

// --- What happens on the course ---

const SHOUTS: Partial<Record<Happening['what'], readonly string[]>> = {
  turtle: ['bonk'],
  hen: ['Voilà!', 'Allez!', 'Et hop!'],
  squawk: ['Bof!'],
  cow: ['Moo!', 'MOO', 'moo?'],
  lord: ['Oof!', 'I say!', 'Steady!'],
  lady: ['Ooh!', 'La!', 'My foot!'],
  splash: ['Splosh!'],
  board: ['All aboard'],
  pop: ['Pop!'],
  dud: ['Hm.'],
  jump: ['Wheee!'],
  egg: ['Tock'],
};

function react(happening: Happening): void {
  sound.play(happening);
  const { what, at: where } = happening;
  const force = 'force' in happening ? happening.force : 1;
  const shouts = SHOUTS[what];
  if (shouts && force > 0.08) view.say(shouts[Math.floor(Math.random() * shouts.length)]!, where, what === 'egg' || what === 'dud' ? 4 : 5.5);
  if (!calm.matches) {
    if (what === 'knock' && force > 0.25) view.burst(where, 5, ['#ffffff', '#e3e9f1'], 12);
    if (what === 'splash') view.burst(where, 26, ['#d6f0f4', '#8fc7dc', '#ffffff'], 22);
    if (what === 'drum') view.burst(where, 7, ['#f4b633', '#fff4df'], 20, 6);
    if (what === 'hen' || what === 'squawk') view.burst(where, 8, ['#fff4df', '#e3cfae'], 12, 6, 0.3);
    if (what === 'pear') view.burst(where, 8, ['#3f9a78', '#24695c', '#ffffff'], 12, 14, 0.5);
  }
  if (what === 'pear' || (what === 'thud' && world!.hole.tree === where)) view.shake();
  if (what === 'ring' && happening.count > 0) view.say(['Five', 'gold', 'rings', '(ba-dum', 'bum bum!)'][happening.count - 1]!, where, 6);
  if (what === 'drum' && happening.count === 12) say('Twelve! That’s the whole song on one ball!');
  if (what === 'sunk') celebrate(world!.hole, where);
  if (what === 'splash' || what === 'out') count();
  // One remark at a time, and news before chat.
  const news = what === 'splash' || what === 'out' || what === 'board' || what === 'hen' || what === 'lip' || what === 'pear';
  if (what !== 'sunk' && what !== 'putt' && !demo && (quiet < 1.6 || news)) say(partridge.on(what));
}

function celebrate(hole: Hole, where: { x: number; y: number }): void {
  const strokes = world!.strokes;
  view.cheer();
  sound.cheer(strokes === 1 && hole.par > 1);
  sound.verse(hole.day);
  if (strokes === 1) view.say('Hole in one!', where, 9);
  if (calm.matches) return;
  if (strokes === 1) view.salute(CONFETTI);
  view.burst(where, strokes <= 2 ? 90 : 34, CONFETTI, strokes === 1 ? 46 : 32, 2, 0.6);
}

/** Once a step has brought the ball to rest, or to the end of the hole. */
function settle(): void {
  const now = world!;
  if (now.lie === wasLie) return;
  const stopped = now.lie === 'still' && wasLie === 'rolling' && now.strokes > 0;
  wasLie = now.lie;
  if (!stopped || demo || quiet > 1.8) return;
  const away = Math.hypot(now.ball.x - now.hole.cup.x, now.ball.y - now.hole.cup.y);
  say(partridge.on(away < 12 ? 'close' : 'short'));
}

function advance(seconds: number): void {
  const now = world!;
  behind = Math.min(0.1, behind + seconds);
  while (behind >= STEP) {
    behind -= STEP;
    // Once the ball has been picked up, nobody can knock it in.
    if (finished > 0 && !now.done) continue;
    now.step();
    settle();
    if (demo && now.strokes === 0) demonstrate(now);
  }
  for (const happening of now.happenings.splice(0)) react(happening);

  const { birds } = now.hole;
  if (birds) {
    const which = calling(birds.length, now.time);
    if (which >= 0 && which !== wasCalling && now.lie !== 'sunk') sound.call(which);
    wasCalling = which;
  }

  talking = Math.max(0, talking - seconds);
  quiet -= seconds;
  if (quiet < -18 && now.ready && !demo && !dialog.open) say(partridge.on('thinking'));

  if (finished > 0) {
    finished += seconds;
    if (finished > (now.done ? GLOAT : 0.7)) showCard();
  } else if (now.done) {
    finish();
  } else if (now.ready && now.strokes > 0 && (demo || now.strokes >= LIMIT)) {
    if (demo) say('It went in yesterday.');
    finish();
  }
}
let behind = 0;

function demonstrate(now: World): void {
  const { wait, angle, power } = ACES[day]!;
  demoAim++;
  if (demoAim === wait) now.putt(angle, power);
}

function shownAim(): Aim | null {
  if (demo) {
    const { wait, angle, power } = ACES[day]!;
    const drawn = clamp((demoAim - wait + 210) / 170, 0, 1);
    return world!.strokes === 0 && drawn > 0 ? { angle, power: power * drawn } : null;
  }
  if (!world!.ready || !canAim() || world!.strokes >= LIMIT) return null;
  return (drag && aim.power >= LEAST) || keyed ? aim : null;
}

let previous = performance.now();
function frame(now: number): void {
  const seconds = clamp((now - previous) / 1000, 0, 0.1);
  previous = now;
  if (world && !dialog.open) advance(seconds);
  if (world) {
    view.advance(seconds, world, calm.matches);
    view.draw(world, { ball: ballOf(), aim: shownAim(), calm: calm.matches, talking });
  }
  requestAnimationFrame(frame);
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) sound.rest();
  else sound.wake();
});
new ResizeObserver(() => {
  if (world) fit();
}).observe(find('green'));
addEventListener('resize', () => {
  if (world) fit();
  else paintBackdrop();
});

listHoles();
paintBackdrop();
void document.fonts.ready.then(paintPictures);
requestAnimationFrame(frame);
