import { applause, gasps, own } from './crowd';
import { letters, report } from './paper';
import { met, REQUESTS } from './requests';
import { BOX, cleanName, counts, EMPTY, KEPT_MOST, mainly, NAME_MOST, OWN_MOST, partners, POTS, SIZES, SLOTS, type Pot, type Shell, type Size } from './shells';
import { add, BAR, BARS, CUES_MOST, fromText, LONG, shellOf, STEP, STEPS, toText, type Cue, type Show } from './show';
import { RISE, Sky } from './sky';
import { Sound } from './sound';
import { BEST_AS, freeId, readShow, SHOW_AS, SOUND_AS, SPARE_AS, spareToText } from './store';

const find = <T extends Element = HTMLElement>(selector: string): T => document.querySelector<T>(selector)!;
function make(tag: string, kind: string, ...inside: (string | Node)[]): HTMLElement {
  const thing = document.createElement(tag);
  if (kind) thing.className = kind;
  thing.append(...inside);
  return thing;
}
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
const sound = new Sound();
const canvas = find<HTMLCanvasElement>('#sky');
let sky: Sky | null = null;
try {
  sky = new Sky(canvas);
} catch {
  document.body.classList.add('dark');
}
if (sky) sky.still = calm.matches;
calm.addEventListener('change', () => sky && (sky.still = calm.matches));

let show: Show = readShow(read(SHOW_AS), read(SPARE_AS));
/** The show as it was before it was cleared. */
let wiped: Show | null = null;
/** Somebody else's, off a link. What you light over it isn't kept, unless you ask to change it. */
let visiting = false;
function save(next: Show): void {
  show = next;
  if (!visiting) {
    keep(SHOW_AS, toText(show));
    keep(SPARE_AS, spareToText(show.own));
  }
  tidy();
}
let picked = 'colonel';
const inHand = (): Shell => shellOf(show, picked) ?? BOX[0]!;

// The show's clock, in seconds of tune. Null is nobody playing.
let clock: number | null = null;
let from = 0;
/** The first half beat that's being played, this time. */
let starts = 0;
let lit = new Set<Cue>();
/** The last few that were lit by hand, newest last. */
let undo: Cue[] = [];
let chosen: Cue | null = null;
let gasping: ReturnType<typeof gasps> = [];
let gasped = 0;

const thud = (shell: Shell): void => {
  const tally = counts(shell);
  sound.bang(shell.size, tally[9]! > 6, tally[8]! > 6);
};
function fire(shell: Shell, x: number, y: number, rise: number): void {
  if (sky) sky.launch(shell, x, y, rise, () => thud(shell));
  else setTimeout(() => thud(shell), rise * 1000);
  sound.rise(rise);
}
/** Somebody's touched the sky. While the band's playing, it's kept. */
function touch(x: number, y: number): void {
  sound.wake();
  if (chosen) {
    chosen = null;
    tidy();
  }
  if (clock === null || visiting) return fire(inHand(), x, y, 0.55);
  const at = Math.max(starts, Math.ceil((clock + 0.42) / STEP));
  if (at >= STEPS) {
    say('The band’s finished. That one’s just for you.');
    return fire(inHand(), x, y, 0.55);
  }
  if (show.cues.length >= CUES_MOST) return say('That’s every firework in the county.');
  const next = add(show, { at, x, y, shell: picked });
  const cue = next.cues.at(-1);
  if (next === show || !cue) return;
  lit.add(cue);
  undo.push(cue);
  fire(inHand(), cue.x, cue.y, at * STEP - clock);
  save(next);
  gasping = gasps(show);
}
const yours = (): Show => readShow(read(SHOW_AS), read(SPARE_AS));
/** Theirs becomes yours, next to all the shells you've packed. */
function adopt(): void {
  const both = readShow(toText(show), read(SPARE_AS));
  if (both.own.length > KEPT_MOST) return say('There’s no room on your shelf for theirs. Throw some of yours away first.', 5000);
  leave();
  picked = 'colonel';
  save(both);
  showShelf();
  say('It’s yours now. Change what you like.');
  find('#go').focus({ preventScroll: true });
}
const PITCH = find('#pitch').textContent;
/** Forgets what was going on in the last show. */
function leave(): void {
  visiting = false;
  if (location.hash) history.replaceState(null, '', location.pathname);
  forget();
}
function forget(): void {
  undo = [];
  chosen = null;
  wiped = null;
  from = 0;
  say('');
}
function backToMine(): void {
  // The Back button goes to theirs again.
  if (location.hash) history.pushState(null, '', location.pathname);
  leave();
  picked = 'colonel';
  show = yours();
  find('#pitch').textContent = PITCH;
  find('#light').textContent = 'Light the touchpaper';
  showShelf();
  tidy();
}

let saying = 0;
function say(text: string, long = 3200): void {
  const line = find('#says');
  line.textContent = text;
  clearTimeout(saying);
  if (long) saying = window.setTimeout(() => (line.textContent = ''), long);
}

function strikeUp(at = from): void {
  sound.wake();
  document.body.dataset.stage = 'show';
  shutBench();
  sky?.clear();
  chosen = null;
  undo = [];
  lit = new Set(show.cues.filter((cue) => cue.at * STEP < at - 0.01));
  starts = Math.round(at / STEP);
  clock = at - (at ? 0.9 : 1.6);
  gasping = gasps(show);
  gasped = gasping.filter((gasp) => gasp.at * STEP < at).length;
  sound.strikeUp(at ? at : -2 * STEP);
  if (!show.cues.length && !visiting) say('Tap the sky, in time if you can. Whatever you light is kept.', 6000);
  tidy();
  canvas.focus({ preventScroll: true });
}
function stop(): void {
  if (clock === null) return;
  clock = null;
  sound.stopBand();
  tidy();
}
function finish(): void {
  from = 0;
  stop();
  const claps = applause(show);
  sound.clap(1.5 + Math.min(4, claps / 14));
  showPaper(claps);
}

/** What the crowd says, floating up from the quay. */
function gasp(loud: number, word: string, x: number): void {
  sound.ooh(loud, /a/i.test(word[0] ?? ''));
  const text = make('span', `loud-${loud}`, word);
  text.style.left = `${4 + x * 92}%`;
  text.style.translate = `${-x * 100}%`;
  find('#gasps').append(text);
  setTimeout(() => text.remove(), 1900);
}

let previous = performance.now();
let idle = 0;
/** Resizing a canvas empties it, so that waits for the next time it's drawn. */
let outgrown = false;
function frame(now: number): void {
  requestAnimationFrame(frame);
  if (outgrown) sky?.fit();
  outgrown = false;
  const since = (now - previous) / 1000;
  const seconds = Math.max(0, Math.min(0.1, since));
  previous = now;
  if (document.hidden) return;
  // Arriving and coming back to the page don't count.
  if (since < 3 && now > 1500) sky?.keepUp(since);
  if (clock !== null) {
    clock += seconds;
    sound.play(clock);
    for (const cue of show.cues) {
      const wait = cue.at * STEP - clock;
      if (lit.has(cue) || wait > RISE) continue;
      lit.add(cue);
      const shell = shellOf(show, cue.shell);
      if (shell && wait > -0.3) fire(shell, cue.x, cue.y, Math.max(0.05, wait));
    }
    while (gasped < gasping.length && gasping[gasped]!.at * STEP + 0.25 < clock) {
      const { at, loud, word } = gasping[gasped++]!;
      gasp(loud, word, show.cues.find((cue) => cue.at === at)?.x ?? 0.5);
    }
    showBar();
    if (clock >= LONG) finish();
  } else if (document.body.dataset.stage === 'title' && !document.querySelector('dialog[open]')) {
    // Somebody's testing them, over by the pier.
    idle -= seconds;
    if (idle < 0) {
      idle = 1.7 + Math.random() * 1.6;
      const shell = BOX[Math.floor(Math.random() * BOX.length)]!;
      sky?.launch(shell, 0.08 + Math.random() * 0.84, 0.35 + Math.random() * 0.5);
    }
  }
  drawLine();
  sky?.draw(seconds);
}

// The strip: the whole show, a bar at a time.
const line = find<HTMLCanvasElement>('#line');
let lineDrawn = '';
let lineShow = show;
function drawLine(): void {
  const ratio = Math.min(devicePixelRatio || 1, 2);
  const [wide, high] = [line.clientWidth, line.clientHeight];
  if (!wide) return;
  const at = clock === null ? from : Math.max(0, clock);
  if (show !== lineShow) lineDrawn = '';
  lineShow = show;
  const key = [wide, high, ratio, clock === null ? from : Math.round(at * 30), show.cues.length, show.cues.at(-1)?.at, show.own.length, chosen && `${chosen.at} ${chosen.x} ${chosen.y}`].join();
  if (key === lineDrawn) return;
  lineDrawn = key;
  line.width = Math.round(wide * ratio);
  line.height = Math.round(high * ratio);
  const pen = line.getContext('2d')!;
  pen.scale(ratio, ratio);
  const across = (step: number): number => 8 + (step / STEPS) * (wide - 16);
  for (let bar = 0; bar <= BARS; bar++) {
    pen.fillStyle = bar % 4 ? '#8a1710' : '#ffd21f';
    pen.fillRect(across(bar * BAR) - (bar % 4 ? 0.5 : 1), bar % 4 ? high * 0.3 : 0, bar % 4 ? 1 : 2, bar % 4 ? high * 0.4 : high);
  }
  for (const cue of show.cues) {
    const shell = shellOf(show, cue.shell);
    if (!shell) continue;
    pen.fillStyle = POTS[mainly(shell)]!.colour;
    pen.strokeStyle = cue === chosen ? '#fff8e2' : '#5a0d08';
    pen.lineWidth = cue === chosen ? 3 : 1;
    pen.beginPath();
    pen.arc(across(cue.at), high - 7 - cue.y * (high - 14), 3.2 + shell.size * 1.1, 0, Math.PI * 2);
    pen.fill();
    pen.stroke();
  }
  pen.fillStyle = '#fff8e2';
  const x = across(Math.min(STEPS, at / STEP));
  pen.fillRect(x - 1.5, 0, 3, high);
  pen.beginPath();
  pen.moveTo(x - 7, 0);
  pen.lineTo(x + 7, 0);
  pen.lineTo(x, 9);
  pen.fill();
}
const barNow = (): number => Math.min(BARS, Math.floor((clock === null ? from : Math.max(0, clock)) / STEP / BAR) + 1);
function showBar(): void {
  const bar = String(barNow());
  if (line.getAttribute('aria-valuenow') === bar) return;
  line.setAttribute('aria-valuenow', bar);
  line.setAttribute('aria-valuetext', `Bar ${bar}`);
}
line.addEventListener('pointerdown', (event) => {
  if (clock !== null) return;
  const box = line.getBoundingClientRect();
  const [x, y] = [event.clientX - box.left, event.clientY - box.top];
  let best = 15;
  let nearest: Cue | null = null;
  for (const cue of show.cues) {
    const far = Math.hypot(8 + (cue.at / STEPS) * (box.width - 16) - x, box.height - 7 - cue.y * (box.height - 14) - y);
    if (far < best) [best, nearest] = [far, cue];
  }
  chosen = nearest;
  seek(nearest ? Math.floor(nearest.at / BAR) : Math.floor(((x - 8) / (box.width - 16)) * BARS));
});
function seek(bar: number): void {
  from = Math.max(0, Math.min(BARS - 1, bar)) * BAR * STEP;
  showBar();
  tidy();
}
line.addEventListener('keydown', (event) => {
  const by = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[event.key];
  if (by === undefined || clock !== null) return;
  event.preventDefault();
  chosen = null;
  seek(barNow() - 1 + by);
});

// The shelf.
function thumb(shell: Shell): string {
  return `<svg viewBox="-1.1 -1.1 2.2 2.2" aria-hidden="true"><circle r="1.08" fill="#0b2140"/>${shell.stars.map((pot, i) => (pot ? `<circle cx="${SLOTS[i]!.x.toFixed(2)}" cy="${(-SLOTS[i]!.y).toFixed(2)}" r=".078" fill="${POTS[pot]!.colour}"/>` : '')).join('')}</svg>`;
}
function showShelf(): void {
  const buttons = [...BOX, ...show.own].map((shell, i) => {
    const button = make('button', `tile${own(shell) ? ' own' : ''}`) as HTMLButtonElement;
    button.type = 'button';
    button.innerHTML = thumb(shell);
    button.append(make('span', '', shell.name));
    button.dataset.shell = shell.id;
    if (i < 9) button.title = `${shell.name} (${i + 1})`;
    button.addEventListener('click', () => {
      sound.wake();
      sound.tick();
      take(shell.id);
    });
    return make('li', '', button);
  });
  const more = make('button', 'tile more') as HTMLButtonElement;
  more.type = 'button';
  more.innerHTML = '<svg viewBox="-1.1 -1.1 2.2 2.2" aria-hidden="true"><circle r="1.02" fill="none" stroke="currentColor" stroke-width=".11" stroke-dasharray=".28 .2"/><path d="M0-.5V.5M-.5 0H.5" stroke="currentColor" stroke-width=".18" stroke-linecap="round"/></svg>';
  more.append(make('span', '', 'Pack your own'));
  more.id = 'pack';
  more.addEventListener('click', () => {
    sound.wake();
    if (visiting) return say('This is their show. Keep it first, or go back to yours.');
    stop();
    if (show.own.length >= OWN_MOST) return say(`The shelf only holds ${OWN_MOST} of your own. Throw one away first.`);
    const shell: Shell = { id: freeId(show.own), name: `Number ${show.own.length + 1}`, round: true, size: 1, stars: EMPTY };
    save({ ...show, own: [...show.own, shell] });
    showShelf();
    take(shell.id);
    openBench();
  });
  find('#box').replaceChildren(make('li', '', more), ...buttons.reverse().slice(0, show.own.length), ...buttons.reverse().slice(0, BOX.length));
  showTaken();
}
function showTaken(): void {
  for (const tile of document.querySelectorAll<HTMLElement>('.tile[data-shell]')) tile.setAttribute('aria-pressed', String(tile.dataset.shell === picked));
}
function take(id: string): void {
  picked = id;
  showTaken();
  tidy();
  if (!find('#bench').hidden) {
    if (own(inHand())) openBench();
    else {
      shutBench();
      document.querySelector<HTMLElement>(`.tile[data-shell="${picked}"]`)?.focus({ preventScroll: true });
    }
  }
}

/** Everything that depends on what's going on. */
function tidy(): void {
  showBar();
  const playing = clock !== null;
  const { length } = show.cues;
  find('#go').textContent = playing ? 'Stop' : from ? `Play from bar ${barNow()}` : length ? 'Put on the show' : 'Strike up the band';
  const back = find<HTMLButtonElement>('#back');
  back.textContent = chosen ? `Take out ${shellOf(show, chosen.shell)?.name ?? 'it'}` : 'Take one back';
  back.disabled = !chosen && !undo.length && !length;
  find('#repack').hidden = visiting || playing || !own(inHand()) || !find('#bench').hidden;
  back.hidden = visiting;
  find('#wipe').hidden = visiting || playing || !length;
  find('#send').hidden = visiting || playing || !length;
  find('#send-too').hidden = !length;
  if (visiting) find('#adopt').textContent = yours().cues.length ? 'Keep it instead of mine' : 'Keep it';
  for (const id of ['#adopt', '#mine']) find(id).hidden = !visiting || playing;
  const done = met(show).length;
  find('#open-requests').textContent = `Requests: ${done} of ${REQUESTS.length}`;
  document.body.classList.toggle('playing', playing);
}

find('#go').addEventListener('click', (event) => {
  // Twice in a hurry would start it and stop it.
  if (event.detail > 1) return;
  if (clock === null) strikeUp();
  else stop();
});
find('#adopt').addEventListener('click', adopt);
find('#mine').addEventListener('click', () => {
  backToMine();
  find('#go').focus({ preventScroll: true });
});
let tookOut = 0;
find('#back').addEventListener('click', (event) => {
  // One press takes out the one that was chosen. The second half of a double click would take out another.
  if (event.detail > 1 && performance.now() - tookOut < 500) return;
  if (chosen) tookOut = performance.now();
  const gone = chosen ?? undo.pop() ?? show.cues.at(-1);
  if (!gone) return;
  undo = undo.filter((cue) => cue !== gone);
  chosen = null;
  sound.tick();
  save({ ...show, cues: show.cues.filter((cue) => cue !== gone) });
  gasping = gasps(show);
  if (clock !== null) gasped = gasping.filter((each) => each.at < starts || each.at * STEP + 0.25 < clock!).length;
  if (find<HTMLButtonElement>('#back').disabled) find('#go').focus({ preventScroll: true });
});
find('#wipe').addEventListener('click', () => {
  forget();
  wiped = show;
  save({ ...show, cues: [] });
  const again = make('button', 'label', 'Put it back') as HTMLButtonElement;
  again.addEventListener('click', () => {
    if (wiped) save({ ...show, cues: [...wiped.cues, ...show.cues].slice(0, CUES_MOST) });
    wiped = null;
    say('');
    find('#go').focus();
  });
  clearTimeout(saying);
  find('#says').replaceChildren('All cleared. ', again);
  saying = window.setTimeout(() => (find('#says').textContent = ''), 9000);
  find('#go').focus({ preventScroll: true });
});
async function send(): Promise<void> {
  const link = `${location.origin}${location.pathname}#show=${toText(show)}`;
  try {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: 'Stand Well Back', url: link });
    else {
      await navigator.clipboard.writeText(link);
      tell('There’s a link to your show ready to paste.');
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return;
    // It can't be put in the address bar: this would open as somebody else's show next time.
    const field = make('input', '') as HTMLInputElement;
    field.readOnly = true;
    field.value = link;
    field.setAttribute('aria-label', 'The link');
    tell('This is the link. Copy it, and send it to them.', field);
    field.select();
  }
}
function tell(text: string, field?: HTMLElement): void {
  const line = find(find<HTMLDialogElement>('#paper').open ? '#oohs' : '#says');
  if (line.id === 'says') say(text, field ? 20000 : 5000);
  else line.textContent = text;
  if (field) line.append(field);
}
find('#send').addEventListener('click', () => void send());
find('#send-too').addEventListener('click', () => void send());

// Touching the sky.
let cross = { x: 0.5, y: 0.6 };
const spotOf = (clientX: number, clientY: number): [number, number] => {
  const box = canvas.getBoundingClientRect();
  return [(clientX - box.left) / box.width, ((clientY - box.top) / box.height - Sky.LOW) / (Sky.HIGH - Sky.LOW)];
};
canvas.addEventListener('pointerdown', (event) => {
  if (event.button !== 0 || document.body.dataset.stage === 'title') return;
  const [x, y] = spotOf(event.clientX, event.clientY);
  find('#cross').hidden = true;
  if (y < -0.35) return say(['Stand well back.', 'Not at people.', 'Up. Aim up.'][Math.floor(Math.random() * 3)]!);
  touch(Math.max(0.02, Math.min(0.98, x)), Math.max(0, Math.min(1, y)));
});
function showCross(): void {
  const mark = find('#cross');
  mark.hidden = false;
  mark.style.left = `${cross.x * 100}%`;
  mark.style.top = `${(Sky.LOW + (Sky.HIGH - Sky.LOW) * cross.y) * 100}%`;
}
canvas.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey || document.body.dataset.stage === 'title') return;
  const move = { ArrowLeft: [-0.04, 0], ArrowRight: [0.04, 0], ArrowUp: [0, 0.08], ArrowDown: [0, -0.08] }[event.key];
  if (move) {
    cross = { x: Math.max(0.04, Math.min(0.96, cross.x + move[0]!)), y: Math.max(0, Math.min(1, cross.y + move[1]!)) };
    showCross();
  } else if (event.key === ' ' || event.key === 'Enter') {
    if (event.repeat) return event.preventDefault();
    showCross();
    touch(cross.x, cross.y);
  } else return;
  event.preventDefault();
});
canvas.addEventListener('blur', () => (find('#cross').hidden = true));
addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey || document.querySelector('dialog[open]') || document.body.dataset.stage === 'title') return;
  if (event.target instanceof HTMLInputElement || find('#shell').contains(event.target as Node)) return;
  if (!find('#bench').hidden) {
    if (/^\d$/.test(event.key)) choosePot(Number(event.key), find('#pots').contains(event.target as Node));
    return;
  }
  const shell = /^[1-9]$/.test(event.key) ? BOX[Number(event.key) - 1] : undefined;
  if (shell) take(shell.id);
});

// The bench.
let pot: Pot = 1;
let how: 'one' | 'two' | 'six' = 'six';
let aim = 63;
function change(part: Partial<Shell>): void {
  const old = inHand();
  if (!own(old)) return;
  save({ ...show, own: show.own.map((shell) => (shell.id === old.id ? { ...shell, ...part } : shell)) });
  lineDrawn = '';
}
const shellBox = find<SVGSVGElement>('#shell');
shellBox.innerHTML = `<circle r="1.12" fill="#8d5f3a"/><circle r="1.12" fill="none" stroke="#6b4526" stroke-width=".05"/><circle r="1.05" fill="#2b2320"/>${SLOTS.map(({ x, y }, i) => `<circle data-slot="${i}" cx="${x.toFixed(3)}" cy="${(-y).toFixed(3)}" r=".073"/>`).join('')}<circle id="aim" r=".1" fill="none" stroke="#fff8e2" stroke-width=".025"/>`;
const holes = [...shellBox.querySelectorAll<SVGCircleElement>('[data-slot]')];
function showShell(): void {
  const { stars } = inHand();
  holes.forEach((hole, i) => {
    const kind = stars[i]!;
    hole.setAttribute('fill', kind ? POTS[kind]!.colour : '#4a3c36');
  });
  const { x, y } = SLOTS[aim]!;
  const ring = find<SVGCircleElement>('#aim');
  ring.setAttribute('cx', String(x));
  ring.setAttribute('cy', String(-y));
}
function openBench(): void {
  const shell = inHand();
  document.body.classList.add('packing');
  find('#bench').hidden = false;
  find<HTMLInputElement>('#name').value = shell.name;
  showShell();
  showChoices();
  find('#bench').scrollTop = 0;
  find('#bench-name').focus({ preventScroll: true });
  tidy();
}
function shutBench(): void {
  if (find('#bench').hidden) return;
  find('#bench').hidden = true;
  document.body.classList.remove('packing');
  showShelf();
  tidy();
}
function packAt(at: number, put: Pot): void {
  const old = inHand();
  const stars = [...old.stars];
  const places = partners(at, how);
  if (places.every((place) => stars[place] === put)) return;
  for (const place of places) stars[place] = put;
  sound.pop(put);
  change({ stars });
  showShell();
}
/** What a drag's putting in. A press on a star of the same sort takes it out again. */
let putting: Pot | null = null;
const slotAt = (event: PointerEvent): number | null => {
  const box = shellBox.getBoundingClientRect();
  const [x, y] = [((event.clientX - box.left) / box.width) * 2.28 - 1.14, 1.14 - ((event.clientY - box.top) / box.height) * 2.28];
  let [best, nearest]: [number, number | null] = [0.13, null];
  SLOTS.forEach((slot, i) => {
    const far = Math.hypot(slot.x - x, slot.y - y);
    if (far < best) [best, nearest] = [far, i];
  });
  return nearest;
};
shellBox.addEventListener('pointerdown', (event) => {
  if (event.button !== 0) return;
  const at = slotAt(event);
  if (at === null) return;
  shellBox.setPointerCapture(event.pointerId);
  putting = inHand().stars[at] === pot ? 0 : pot;
  aim = at;
  packAt(at, putting);
});
shellBox.addEventListener('pointermove', (event) => {
  if (putting === null) return;
  const at = slotAt(event);
  if (at !== null) packAt((aim = at), putting);
});
for (const over of ['pointerup', 'pointercancel']) shellBox.addEventListener(over, () => (putting = null));
shellBox.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[event.key];
  if (way) {
    const here = SLOTS[aim]!;
    let best = 9;
    SLOTS.forEach(({ x, y }, i) => {
      const along = (x - here.x) * way[0]! + (y - here.y) * way[1]!;
      const off = Math.abs((x - here.x) * way[1]!) + Math.abs((y - here.y) * way[0]!);
      if (along > 0.05 && along + off * 2 < best) [best, aim] = [along + off * 2, i];
    });
  } else if (event.key === ' ' || event.key === 'Enter') packAt(aim, inHand().stars[aim] === pot ? 0 : pot);
  else if (/^\d$/.test(event.key)) {
    pot = Number(event.key) as Pot;
    showChoices();
  } else return;
  event.preventDefault();
  showShell();
  const { x, y } = SLOTS[aim]!;
  find('#shell-at').textContent = `${Math.abs(y) < 0.1 ? 'Middle' : y > 0 ? 'Upper' : 'Lower'} ${Math.abs(x) < 0.1 ? 'centre' : x > 0 ? 'right' : 'left'}, ${Math.hypot(x, y) > 0.8 ? 'at the edge, ' : ''}${POTS[inHand().stars[aim]!]!.name.toLowerCase()}`;
});

function choices(where: string, options: readonly (readonly [label: string, on: boolean, take: () => void])[]): void {
  const box = find(where);
  const legend = box.querySelector('legend')!;
  box.replaceChildren(
    legend,
    ...options.map(([label, on, choose], i) => {
      const button = make('button', 'choice', label) as HTMLButtonElement;
      button.type = 'button';
      button.setAttribute('aria-pressed', String(on));
      button.addEventListener('click', () => {
        choose();
        sound.tick();
        showChoices();
        box.querySelectorAll('button')[i]?.focus();
      });
      return button;
    }),
  );
}
function showChoices(): void {
  showPots();
  const shell = inHand();
  choices('#how', [['One at a time', how === 'one', () => (how = 'one')], ['Both sides', how === 'two', () => (how = 'two')], ['All round', how === 'six', () => (how = 'six')]]);
  choices('#throw', [['As a ball', shell.round, () => change({ round: true })], ['Flat, as a picture', !shell.round, () => change({ round: false })]]);
  choices('#size', SIZES.map((name, i) => [name, shell.size === i, () => change({ size: i as Size })] as const));
}
function showPots(): void {
  find('#pots').replaceChildren(
    ...POTS.map(({ name, what, colour }, i) => {
      const button = make('button', 'pot', make('i', i ? '' : 'none'), make('span', '', name)) as HTMLButtonElement;
      button.type = 'button';
      button.title = what;
      button.setAttribute('role', 'radio');
      button.setAttribute('aria-checked', String(pot === i));
      button.tabIndex = pot === i ? 0 : -1;
      button.style.setProperty('--colour', colour);
      button.addEventListener('click', () => choosePot(i));
      return button;
    }),
  );
}
function choosePot(at: number, follow = true): void {
  pot = ((at + POTS.length) % POTS.length) as Pot;
  sound.pop(pot);
  const inPots = find('#pots').contains(document.activeElement);
  showPots();
  if (inPots) follow = true;
  if (follow) find('#pots').querySelectorAll('button')[pot]?.focus();
}
find('#pots').addEventListener('keydown', (event) => {
  const by = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[event.key];
  if (!by) return;
  event.preventDefault();
  choosePot(pot + by);
});
find<HTMLInputElement>('#name').maxLength = NAME_MOST;
find('#name').addEventListener('input', () => change({ name: cleanName(find<HTMLInputElement>('#name').value) }));
find('#try').addEventListener('click', () => {
  sound.wake();
  const shell = inHand();
  if (shell.stars.every((each) => !each)) return say('There’s nothing in it. It’ll go up, and that’s all it’ll do.');
  // Wherever the bench isn't.
  const bench = find('#bench').getBoundingClientRect();
  const beside = bench.width < innerWidth * 0.8;
  const [x, y] = beside ? [(bench.right + (innerWidth - bench.right) / 2) / innerWidth, 0.6] : [0.5, 0.86];
  fire(shell, x, y, 0.6);
});
find('#empty').addEventListener('click', () => {
  change({ stars: EMPTY });
  sound.pop(0);
  showShell();
});
find('#bin').addEventListener('click', () => {
  const { id } = inHand();
  // Or the show would come back without it.
  wiped = null;
  say('');
  save({ cues: show.cues.filter(({ shell }) => shell !== id), own: show.own.filter((shell) => shell.id !== id) });
  undo = undo.filter(({ shell }) => shell !== id);
  chosen = null;
  picked = 'colonel';
  shutBench();
  find('#pack').focus();
});
find('#shut-bench').addEventListener('click', () => {
  shutBench();
  document.querySelector<HTMLElement>(`.tile[data-shell="${picked}"]`)?.focus();
});
find('#repack').addEventListener('click', openBench);

// Buttons move up when others go, so the second half of a double click can land on one that nobody meant.
let pressed: EventTarget | null = null;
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

// The post, and the paper.
for (const box of document.querySelectorAll('dialog')) {
  // The second half of a double click isn't meant for whatever's just opened under it.
  let opened = 0;
  new MutationObserver(() => (opened = performance.now())).observe(box, { attributeFilter: ['open'] });
  box.addEventListener('click', (event) => {
    if (event.detail < 2 || performance.now() - opened > 400) return;
    event.preventDefault();
    event.stopPropagation();
  }, { capture: true });
}
find('#open-requests').addEventListener('click', () => {
  stop();
  const done = met(show);
  find('#asked').replaceChildren(
    ...REQUESTS.map(({ id, from: who, asks, wants }) => {
      const ok = done.includes(id);
      return make('li', ok ? 'done' : '', make('b', '', who), make('p', '', asks), make('p', 'wants', `${ok ? 'Done: ' : ''}${wants}`));
    }),
  );
  find<HTMLDialogElement>('#requests').showModal();
  find('#requests-name').focus({ preventScroll: true });
});
find('#shut-requests').addEventListener('click', () => find<HTMLDialogElement>('#requests').close());
function showPaper(claps: number): void {
  const { headline, under, text } = report(show);
  find('#headline').textContent = headline;
  find('#under').textContent = under;
  find('#story').replaceChildren(...text.map((each) => make('p', '', each)));
  find('#letters').replaceChildren(...letters(show).map(({ done, text: each }) => make('li', done ? 'done' : '', make('span', 'unseen', done ? 'Request met. ' : 'Request not met. '), each)));
  const best = Number(read(BEST_AS)) || 0;
  find('#oohs').textContent = `Oohs and aahs: ${claps}. ${visiting ? '' : claps > best ? 'It’s the most there’ve ever been.' : `The most there’ve ever been is ${best}.`}`;
  if (!visiting && claps > best) keep(BEST_AS, String(claps));
  const paper = find<HTMLDialogElement>('#paper');
  paper.showModal();
  paper.scrollTop = 0;
  find('#headline').focus({ preventScroll: true });
}
let again = false;
find('#encore').addEventListener('click', () => {
  again = true;
  find<HTMLDialogElement>('#paper').close();
});
find('#shut-paper').addEventListener('click', () => find<HTMLDialogElement>('#paper').close());
find('#paper').addEventListener('close', () => {
  if (again) strikeUp(0);
  else find('#go').focus({ preventScroll: true });
  again = false;
});

const speaker = find<HTMLButtonElement>('#sound');
sound.on = read(SOUND_AS) !== 'off';
speaker.setAttribute('aria-pressed', String(sound.on));
speaker.addEventListener('click', () => {
  sound.set(!sound.on);
  speaker.setAttribute('aria-pressed', String(sound.on));
  keep(SOUND_AS, sound.on ? 'on' : 'off');
});
document.addEventListener('visibilitychange', () => sound.hush(document.hidden));
addEventListener('pointerdown', () => sound.wake(), { capture: true });

find('#light').addEventListener('click', () => {
  sound.wake();
  sky?.clear();
  document.body.dataset.stage = 'show';
  showShelf();
  tidy();
  if (visiting) return strikeUp(0);
  fire(inHand(), 0.5, 0.75, 0.9);
  say(sky ? 'Tap anywhere in the sky to let one off.' : 'This browser can’t draw the sky, but the band’s here.', 6000);
  canvas.focus({ preventScroll: true });
});
new ResizeObserver(() => (outgrown = true)).observe(canvas);
canvas.addEventListener('webglcontextlost', (event) => event.preventDefault());
canvas.addEventListener('webglcontextrestored', () => location.reload());

/** Somebody's show, if that's what the address is. */
function look(): void {
  const text = /^#show=(.+)$/.exec(location.hash)?.[1];
  const theirs = text ? fromText(text) : null;
  if (!theirs && !visiting) return;
  stop();
  for (const box of document.querySelectorAll('dialog')) box.close();
  shutBench();
  if (!theirs) return backToMine();
  forget();
  visiting = true;
  show = theirs;
  picked = 'colonel';
  document.body.dataset.stage = 'title';
  find('#pitch').textContent = `Somebody’s sent you their fireworks. ${theirs.cues.length === 1 ? 'There’s one of them' : `There are ${theirs.cues.length} of them`}, and a band. Yours will still be here afterwards.`;
  find('#light').textContent = 'Watch the show';
  showShelf();
  tidy();
}
addEventListener('hashchange', look);
showShelf();
tidy();
look();
requestAnimationFrame(frame);
