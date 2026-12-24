import { Band, VOICES, type VoiceName } from './audio';
import { compose } from './compose';
import { tradeName } from './houses';
import { MOODS } from './moods';
import { Scene, type Hit } from './scene';
import { decodeSong, encodeSong } from './share';
import {
  cellPitch, chordPitches, cloneSong, DARK, emptySong, getCell, HAT, holdFrom, LIT, mod, nextChord, pitchName, ROWS, setCell,
  shopAt, stepCount, stepsPerShop, voicesAt, type Cell, type Song,
} from './song';
import { arrange, firstStep, readPage, SONGBOOK } from './songs';
import { Transport } from './transport';

const STORE = 'singing-street:song';
const LINK = '#carol=';
const OWN = 'own';
/** How far across the screen the view keeps the sleigh. Clear of the title. */
const SLEIGH_AT = 0.38;

function find<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Missing ${selector}`);
  return element;
}

const canvas = find<HTMLCanvasElement>('#street');
const playButton = find<HTMLButtonElement>('#play');
const songSelect = find<HTMLSelectElement>('#song');
const tempoInput = find<HTMLInputElement>('#tempo');
const undoButton = find<HTMLButtonElement>('#undo');
const toast = find<HTMLElement>('#toast');
const cursorNote = find<HTMLElement>('#cursor');

const calmQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const scene = new Scene(canvas, () => calmQuery.matches);

// --- The street that is showing ---------------------------------------------

interface Snapshot {
  readonly song: Song;
  readonly choice: string;
}

let song: Song = arrange(readPage(SONGBOOK[0]!));
/** Which entry of the list is chosen: a number in the songbook, or `own`. */
let choice = '0';
const past: Snapshot[] = [];
let transport = new Transport(song.tempo);

function readStore(): Snapshot | null {
  try {
    const saved = localStorage.getItem(STORE);
    if (!saved) return null;
    const [savedChoice = OWN, text = ''] = saved.split(' ');
    const savedSong = decodeSong(text);
    return savedSong && { song: savedSong, choice: SONGBOOK[Number(savedChoice)] ? savedChoice : OWN };
  } catch {
    return null;
  }
}

function save(): void {
  try {
    localStorage.setItem(STORE, `${choice} ${encodeSong(song)}`);
  } catch {
    // Storage can be blocked. The street still works, it just forgets.
  }
  // An old link in the address bar would undo this change on a reload.
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
}

function readLink(): Song | null {
  return location.hash.startsWith(LINK) ? decodeSong(location.hash.slice(LINK.length)) : null;
}

function remember(): void {
  past.push({ song: cloneSong(song), choice });
  if (past.length > 60) past.shift();
  undoButton.disabled = false;
}

/** Swap in a whole street and send the sleigh to where the tune starts. */
function show(next: Song, nextChoice: string, start = 0): void {
  const wasPlaying = transport.isPlaying;
  if (wasPlaying) pause();
  song = next;
  choice = nextChoice;
  songSelect.value = choice;
  tempoInput.value = String(song.tempo);
  transport = new Transport(song.tempo, start);
  cursor = { step: 0, row: 4 };
  scene.camera = start - scene.visibleSteps * SLEIGH_AT;
  scene.settle();
  following = true;
  if (wasPlaying) play();
}

// --- Sound -------------------------------------------------------------------

let band: Band | null = null;
let voice: VoiceName = 'carolers';

/** Sound needs a press first, so the band is only made when asked for. */
function wakeBand(): Band | null {
  if (!band) {
    try {
      band = new Band();
    } catch {
      say('This browser has no sound, but you can still watch them sing.');
    }
  }
  band?.wake();
  return band;
}

const clock = (): number => (band ? band.now : performance.now() / 1000);
/** Clock time to page time, for the pictures that go with a sound. */
const toPage = (time: number): number => performance.now() + (time - clock()) * 1000;

function playStep(step: number, time: number): void {
  const here = mod(step, stepCount(song));
  const singers = voicesAt(song, here);
  const seconds = holdFrom(song, here) * transport.stepLength;
  for (const { row, pitch } of singers) {
    band?.sing(voice, pitch, row, time, seconds, singers.length);
    scene.sing(song, here, row, toPage(time), Math.min(seconds, voice === 'cats' ? 0.8 : 3) * 850);
  }
  const wide = stepsPerShop(song);
  if (here % wide === 0) {
    const shop = shopAt(song, here);
    const pitches = chordPitches(song, song.chords[shop] ?? 0);
    if (pitches.length > 0) {
      band?.hum(pitches, time, wide * transport.stepLength);
      scene.hum(shop, toPage(time), wide * transport.stepLength * 800);
    }
  }
  if (here % 2 === 0) band?.jingle(time, here % song.stepsPerBar === 0);
}

function tick(): void {
  if (!transport.isPlaying) return;
  // Hidden pages only wake about once a second, so they plan further ahead.
  const ahead = document.hidden ? 1.6 : 0.14;
  for (const { step, time } of transport.due(clock(), ahead)) playStep(step, time);
}

function play(): void {
  wakeBand();
  transport.play(clock());
  following = true;
  showPlaying();
}

function pause(): void {
  transport.pause(clock());
  band?.hush();
  scene.hush();
  showPlaying();
}

function togglePlay(): void {
  if (transport.isPlaying) pause();
  else play();
}

function showPlaying(): void {
  playButton.setAttribute('aria-pressed', String(transport.isPlaying));
  find<HTMLElement>('#play span').textContent = transport.isPlaying ? 'Pause' : 'Play';
}

/** Let someone be heard as their light goes on, unless a carol is playing. */
function audition(step: number, row: number): void {
  const cell = getCell(song, step, row);
  if (cell === DARK || transport.isPlaying) return;
  const player = wakeBand();
  player?.sing(voice, cellPitch(song, row, cell), row, clock() + 0.01, 0.45);
  scene.sing(song, step, row, performance.now(), 420);
}

// --- Changing the street -------------------------------------------------------

function light(step: number, row: number, cell: Cell): void {
  if (getCell(song, step, row) === cell) return;
  setCell(song, step, row, cell);
  audition(step, row);
}

const flipped = (step: number, row: number): Cell => (getCell(song, step, row) === DARK ? LIT : DARK);
const hatted = (step: number, row: number): Cell => (getCell(song, step, row) === HAT ? LIT : HAT);

function changeShop(shop: number): void {
  remember();
  const chord = nextChord(song, song.chords[shop] ?? 0);
  song.chords[shop] = chord;
  if (!transport.isPlaying) {
    const player = wakeBand();
    player?.hush();
    player?.hum(chordPitches(song, chord), clock() + 0.01, 0.9);
    scene.hum(shop, performance.now(), 800);
  }
  say(tradeName(chord));
  save();
}

let toastTimer = 0;
function say(text: string): void {
  toast.textContent = text;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => (toast.textContent = ''), 2600);
}

// --- Pointer: mice paint and drag, fingers tap and swipe --------------------------

interface Gesture {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly camera: number;
  readonly hit: Hit;
  /** What dragging does. `wait` means it may still be a tap. */
  mode: 'wait' | 'pan' | 'paint' | 'done';
  readonly brush: Cell;
  readonly touch: boolean;
  timer: number;
  last: { x: number; at: number };
  speed: number;
}

let gesture: Gesture | null = null;
let pointer: Hit | null = null;
let cursor = { step: 0, row: 4 };
let showCursor = false;
let following = true;
let drift = 0;

/** The page time of the last press, move, scroll or key on the street. */
let lastTouched = 0;
const PATIENCE = 8000;

/** Stop following the sleigh, until the street has been left alone a while. */
function lookAway(): void {
  following = false;
}
for (const type of ['pointerdown', 'pointermove', 'wheel', 'keydown'] as const) {
  canvas.addEventListener(type, () => (lastTouched = performance.now()), { passive: true });
}

canvas.addEventListener('pointerdown', (event) => {
  if (gesture || event.button > 2) return;
  showCursor = false;
  drift = 0;
  const hit = scene.hit(event.offsetX, event.offsetY, song);
  const touch = event.pointerType !== 'mouse';
  const hats = event.button === 2 || event.shiftKey;
  const brush = hit.kind !== 'window' ? LIT : hats ? hatted(hit.step, hit.row) : flipped(hit.step, hit.row);
  gesture = {
    id: event.pointerId, x: event.clientX, y: event.clientY, camera: scene.camera, hit, touch, brush, timer: 0,
    mode: 'wait', last: { x: event.clientX, at: event.timeStamp }, speed: 0,
  };
  canvas.setPointerCapture(event.pointerId);
  if (hit.kind === 'window' && !touch) {
    gesture.mode = 'paint';
    remember();
    light(hit.step, hit.row, brush);
  } else if (hit.kind === 'window') {
    const held = gesture;
    held.timer = window.setTimeout(() => {
      if (held.mode !== 'wait') return;
      held.mode = 'done';
      remember();
      light(hit.step, hit.row, hatted(hit.step, hit.row));
      say(getCell(song, hit.step, hit.row) === HAT ? 'Party hat on: a semitone higher' : 'Party hat off');
      save();
    }, 480);
  }
});

canvas.addEventListener('pointermove', (event) => {
  const hit = scene.hit(event.offsetX, event.offsetY, song);
  if (!gesture) {
    pointer = event.pointerType === 'mouse' ? hit : null;
    canvas.className = pointer?.kind ?? '';
    return;
  }
  if (event.pointerId !== gesture.id) return;
  if (gesture.mode === 'paint') {
    pointer = hit;
    if (hit.kind === 'window') light(hit.step, hit.row, gesture.brush);
    return;
  }
  const moved = event.clientX - gesture.x;
  if (gesture.mode === 'wait' && Math.hypot(moved, event.clientY - gesture.y) > 8) {
    window.clearTimeout(gesture.timer);
    gesture.mode = 'pan';
    pointer = null;
    canvas.className = 'dragging';
    lookAway();
  }
  if (gesture.mode === 'pan') {
    scene.camera = gesture.camera - moved / scene.pixelsPerStep;
    const elapsed = event.timeStamp - gesture.last.at;
    if (elapsed > 0) gesture.speed = (gesture.last.x - event.clientX) / scene.pixelsPerStep / elapsed;
    gesture.last = { x: event.clientX, at: event.timeStamp };
  }
});

function endGesture(event: PointerEvent): void {
  if (!gesture || event.pointerId !== gesture.id) return;
  const { mode, hit, brush, timer, speed, last } = gesture;
  window.clearTimeout(timer);
  gesture = null;
  canvas.className = '';
  if (mode === 'paint') save();
  if (mode === 'pan' && event.timeStamp - last.at < 60 && !calmQuery.matches) drift = speed * 1000;
  if (mode !== 'wait' || event.type === 'pointercancel') return;
  if (hit.kind === 'window') {
    remember();
    light(hit.step, hit.row, brush);
    save();
  } else if (hit.kind === 'shop') {
    changeShop(hit.shop);
  }
}
canvas.addEventListener('pointerup', endGesture);
canvas.addEventListener('pointercancel', endGesture);
canvas.addEventListener('pointerleave', () => {
  if (!gesture) pointer = null;
});
canvas.addEventListener('contextmenu', (event) => event.preventDefault());
canvas.addEventListener(
  'wheel',
  (event) => {
    if (event.ctrlKey) return;
    event.preventDefault();
    const lines = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 30 : 1;
    const travel = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    scene.camera += (travel * lines) / scene.pixelsPerStep;
    drift = 0;
    lookAway();
  },
  { passive: false },
);

// --- Keyboard ----------------------------------------------------------------

function describeCursor(): string {
  const { step, row } = cursor;
  const bar = Math.floor(step / song.stepsPerBar) + 1;
  if (row < 0) return `House ${bar}, ${tradeName(song.chords[shopAt(song, step)] ?? 0)}`;
  const cell = getCell(song, step, row);
  const state = cell === DARK ? 'dark' : cell === HAT ? 'singing in a party hat' : 'singing';
  return `House ${bar}, window ${(step % song.stepsPerBar) + 1}, ${pitchName(cellPitch(song, row, cell))}, ${state}`;
}

function moveCursor(across: number, up: number): void {
  const stride = cursor.row < 0 ? stepsPerShop(song) : 1;
  cursor = {
    step: mod(cursor.step + across * stride, stepCount(song)),
    row: Math.min(ROWS - 1, Math.max(-1, cursor.row + up)),
  };
  // Bring the cursor into view, whichever way round the street is shorter.
  const total = stepCount(song);
  const margin = Math.min(3, scene.visibleSteps / 4);
  const middle = scene.camera + scene.visibleSteps / 2;
  const at = cursor.step + Math.round((middle - cursor.step) / total) * total;
  if (at < scene.camera + margin || at + stride > scene.camera + scene.visibleSteps - margin) {
    scene.camera = at - scene.visibleSteps / 2;
    lookAway();
  }
}

canvas.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const moves: Record<string, readonly [number, number]> = {
    ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1],
  };
  const move = moves[event.key];
  if (move) moveCursor(...move);
  else if (event.key === 'Enter') {
    if (event.repeat) return;
    if (cursor.row < 0) changeShop(shopAt(song, cursor.step));
    else {
      remember();
      light(cursor.step, cursor.row, flipped(cursor.step, cursor.row));
      save();
    }
  } else if (event.key.toLowerCase() === 'h' && cursor.row >= 0 && !event.repeat) {
    remember();
    light(cursor.step, cursor.row, hatted(cursor.step, cursor.row));
    save();
  } else return;
  event.preventDefault();
  showCursor = true;
  cursorNote.textContent = describeCursor();
});
canvas.addEventListener('focus', () => {
  showCursor = canvas.matches(':focus-visible');
  if (!showCursor) return;
  if (cursor.step < scene.camera || cursor.step > scene.camera + scene.visibleSteps) {
    cursor = { ...cursor, step: mod(Math.ceil(scene.camera + 2), stepCount(song)) };
  }
  cursorNote.textContent = describeCursor();
});
canvas.addEventListener('blur', () => (showCursor = false));

window.addEventListener('keydown', (event) => {
  if (event.key === ' ' && !event.repeat && (event.target === document.body || event.target === canvas)) {
    event.preventDefault();
    togglePlay();
  } else if ((event.ctrlKey || event.metaKey) && !event.shiftKey && event.key.toLowerCase() === 'z') {
    event.preventDefault();
    undo();
  }
});

// --- Controls ------------------------------------------------------------------

songSelect.append(
  ...SONGBOOK.map((page, index) => new Option(page.title, String(index))),
  new Option('Your own carol', OWN),
);
songSelect.addEventListener('change', () => {
  const page = SONGBOOK[Number(songSelect.value)];
  remember();
  if (page) {
    show(arrange(readPage(page)), songSelect.value, firstStep(page));
    say(page.origin);
  } else {
    show(blank(), OWN);
    say('An empty street. Light a window, or hold one down for a party hat.');
  }
  save();
});

for (const name of VOICES) {
  const label = document.createElement('label');
  const input = document.createElement('input');
  input.type = 'radio';
  input.name = 'voice';
  input.value = name;
  input.checked = name === voice;
  input.addEventListener('change', () => (voice = name));
  const text = document.createElement('span');
  text.textContent = name[0]!.toUpperCase() + name.slice(1);
  label.append(input, text);
  find('#voices').append(label);
}

const blank = (): Song => {
  const { bars, stepsPerBar, mode, key, low, tempo, mood } = song;
  return emptySong({ bars, stepsPerBar, mode, key, low, tempo, mood });
};

function undo(): void {
  const last = past.pop();
  // A button that switches itself off would drop the keyboard's place.
  if (past.length === 0 && document.activeElement === undoButton) canvas.focus();
  undoButton.disabled = past.length === 0;
  if (!last) return;
  if (last.choice === choice && last.song.cells.length === song.cells.length && last.song.mood === song.mood) {
    song = last.song;
    tempoInput.value = String(song.tempo);
    transport.setTempo(clock(), song.tempo);
  } else show(last.song, last.choice);
  save();
}

playButton.addEventListener('click', togglePlay);
undoButton.addEventListener('click', undo);
tempoInput.addEventListener('input', () => {
  song.tempo = Number(tempoInput.value);
  transport.setTempo(clock(), song.tempo);
});
tempoInput.addEventListener('change', save);
find('#dark').addEventListener('click', () => {
  remember();
  song = blank();
  choice = OWN;
  songSelect.value = OWN;
  band?.hush();
  scene.hush();
  say('Everyone has gone to bed.');
  save();
});
find('#write').addEventListener('click', () => {
  remember();
  const seed = Math.floor(Math.random() * 2 ** 31);
  show(arrange(compose(seed, Math.floor(Math.random() * MOODS.length))), OWN);
  save();
  if (!transport.isPlaying) play();
  say('A brand new carol');
});
find('#share').addEventListener('click', () => {
  const link = `${location.origin}${location.pathname}${LINK}${encodeSong(song)}`;
  const copied = navigator.clipboard?.writeText(link) ?? Promise.reject(new Error('No clipboard'));
  copied.then(
    () => say('Link copied. It opens this street.'),
    () => {
      history.replaceState(null, '', link);
      say('The link is in the address bar, ready to copy.');
    },
  );
});
window.addEventListener('hashchange', () => {
  const linked = readLink();
  if (!linked) return;
  remember();
  show(linked, OWN);
});

// --- Getting going ---------------------------------------------------------------

function layout(): void {
  const title = find('#title').getBoundingClientRect();
  const home = find('#home').getBoundingClientRect();
  const controls = find('#controls').getBoundingClientRect();
  // On wide screens the sleigh can fly beside the title instead of under it.
  const top = innerWidth > 1200 ? title.bottom * 0.6 : Math.max(title.bottom, home.bottom);
  scene.resize(innerWidth, innerHeight, devicePixelRatio, top, innerHeight - controls.top);
}

let lastFrame = performance.now();
function frame(now: number): void {
  requestAnimationFrame(frame);
  const elapsed = Math.min(0.1, Math.max(0, (now - lastFrame) / 1000));
  lastFrame = now;
  tick();
  const position = transport.position(clock());

  if (Math.abs(drift) > 0.05 && !gesture) {
    scene.camera += drift * elapsed;
    drift *= Math.exp(-elapsed * 3.2);
  }
  if (now - lastTouched > PATIENCE) following = true;
  if (following && transport.isPlaying && !gesture) {
    const total = stepCount(song);
    const ideal = position - scene.visibleSteps * SLEIGH_AT;
    const target = ideal + Math.round((scene.camera - ideal) / total) * total;
    if (!calmQuery.matches) scene.camera += (target - scene.camera) * (1 - Math.exp(-elapsed * 3));
    else if (Math.abs(target - scene.camera) > scene.visibleSteps * 0.45) scene.camera = target + scene.visibleSteps * 0.26;
  }
  scene.draw({ song, position, playing: transport.isPlaying, cats: voice === 'cats', pointer, cursor: showCursor ? cursor : null }, performance.now());
}

const linked = readLink();
const saved = readStore();
layout();
if (linked) show(linked, OWN);
else if (saved) show(saved.song, saved.choice, SONGBOOK[Number(saved.choice)] ? firstStep(SONGBOOK[Number(saved.choice)]!) : 0);
else show(song, choice);
window.addEventListener('resize', layout);
new ResizeObserver(layout).observe(find('#controls'));
void document.fonts.ready.then(layout);
window.setInterval(tick, 25);
requestAnimationFrame(frame);
