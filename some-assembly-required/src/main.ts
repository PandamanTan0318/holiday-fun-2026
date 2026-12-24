import { NOISES, Sound } from './audio';
import { Contraption, HANDLE } from './contraption';
import { Dial } from './dial';
import { CAST } from './figures';
import { height, MOMENTS, motion, NOTCHES, plain, wrap, type Cam } from './machine';
import { blankOwn, build, finished, MUTED_AS, OWN_AS, read, readOwn, SAVED_AS, write, writeOwn, type Own, type Quarter, type Saved } from './store';
import { motionsOf, TOYS, type Toy } from './toys';
import { drum, TUNE_IDS, TUNES, type Drum } from './tunes';

const find = <T extends Element>(selector: string, from: ParentNode = document): T => {
  const found = from.querySelector<T>(selector);
  if (!found) throw new Error(`Missing ${selector}`);
  return found;
};
/** Seconds for one turn of the handle, on the bench and on the shelf. */
const TURN = 5.4;
const SLOW_TURN = 9;
const MOST_UNDOS = 60;

const keep = {
  get(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string): void {
    try {
      localStorage.setItem(key, value);
    } catch {
      // Full, or blocked. It still works until the page is closed.
    }
  },
};

const still = matchMedia('(prefers-reduced-motion: reduce)');
const sound = new Sound(keep.get(MUTED_AS) !== '1');
const dom = {
  shelf: find<HTMLElement>('#shelf'),
  bench: find<HTMLElement>('#bench'),
  begin: find<HTMLButtonElement>('#begin'),
  leave: find<HTMLButtonElement>('#leave'),
  sound: find<HTMLButtonElement>('#sound'),
  name: find<HTMLElement>('#name'),
  letter: find<HTMLElement>('#letter'),
  from: find<HTMLElement>('#from'),
  wishes: find<HTMLElement>('#wishes'),
  choices: find<HTMLElement>('#choices'),
  status: find<HTMLElement>('#status'),
  next: find<HTMLButtonElement>('#next'),
  clue: find<HTMLButtonElement>('#clue'),
  keep: find<HTMLButtonElement>('#keep'),
  copy: find<HTMLButtonElement>('#copy'),
  contraption: find<SVGSVGElement>('#contraption'),
  run: find<HTMLButtonElement>('#run'),
  wheels: find<HTMLElement>('#wheels'),
  undo: find<HTMLButtonElement>('#undo'),
  blank: find<HTMLButtonElement>('#blank'),
};

let saved: Saved = read(keep.get(SAVED_AS));
let own: Own = readOwn(keep.get(OWN_AS)) ?? blankOwn();
/** Somebody else's toy, from a link. Nothing done to it is saved until it is kept. */
let guest: Own | null = null;

const camsOf = (toy: Toy): readonly Cam[] => (toy.id === 'own' ? (guest ?? own).quarters.map(({ cam }) => cam) : (saved[toy.id]?.cams ?? toy.wheels.map(plain)));

// ---------------------------------------------------------------- the shelf

interface Exhibit {
  readonly toy: () => Toy;
  readonly button: HTMLButtonElement;
  model: Contraption | null;
  turns: number;
  seen: boolean;
  lively: boolean;
}
const exhibits: Exhibit[] = [];
const seen = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    const exhibit = exhibits.find(({ button }) => button === entry.target);
    if (exhibit) exhibit.seen = entry.isIntersecting;
  }
  wind();
});

function exhibit(id: string, toy: () => Toy): void {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'exhibit';
  button.dataset.toy = id;
  button.innerHTML = '<svg viewBox="0 6 680 634" aria-hidden="true"></svg><span class="label"><b></b> <span class="state"></span></span>';
  const made: Exhibit = { toy, button, model: null, turns: Math.random(), seen: false, lively: false };
  button.addEventListener('click', () => go(id));
  for (const [on, off] of [['pointerenter', 'pointerleave'], ['focus', 'blur']] as const) {
    button.addEventListener(on, () => {
      made.lively = true;
    });
    button.addEventListener(off, () => {
      made.lively = false;
    });
  }
  exhibits.push(made);
  dom.shelf.append(button);
  seen.observe(button);
}
for (const toy of TOYS) exhibit(toy.id, () => toy);
exhibit('own', () => build(own));

/** Whether a toy on the shelf has anything to show for itself. */
const works = (toy: Toy): boolean => (toy.id === 'own' ? own.quarters.some(({ cam }) => cam.some((v) => v !== cam[0])) : saved[toy.id]?.done === true);

function showShelf(): void {
  const next = TOYS.findIndex(({ id }) => !saved[id]?.done);
  exhibits.forEach((made, i) => {
    const toy = made.toy();
    if (!made.model || toy.id === 'own') made.model = new Contraption(find<SVGSVGElement>('svg', made.button), toy);
    made.model.paint(toy.id === 'own' || works(toy));
    made.model.carve(camsOf(toy));
    made.model.pose(camsOf(toy), made.turns);
    find('b', made.button).textContent = toy.name;
    const state = toy.id === 'own' ? 'Any four figures, any four cams' : works(toy) ? 'Sold' : i === next ? 'Next on the list' : saved[toy.id] ? 'Half made' : `For ${toy.from[0]!.toLowerCase() === 'a' && toy.from[1] === ' ' ? toy.from[0]!.toLowerCase() + toy.from.slice(1) : toy.from}`;
    find('.state', made.button).textContent = state;
    made.button.classList.toggle('next', i === next);
    made.button.classList.toggle('sold', toy.id !== 'own' && works(toy));
  });
  const count = finished(saved);
  dom.begin.textContent = next < 0 ? 'Make one of your own' : count ? `Next: ${TOYS[next]!.name}` : 'Start with the robin';
  dom.begin.dataset.toy = next < 0 ? 'own' : TOYS[next]!.id;
}
dom.begin.addEventListener('click', () => go(dom.begin.dataset.toy!));

// ---------------------------------------------------------------- the bench

interface Job {
  toy: Toy;
  model: Contraption;
  cams: readonly Cam[];
  wheel: number;
  turns: number;
  /** How far the handle has gone round since the cams last changed. */
  proof: number;
  /** Every wish is met as it is now. */
  right: boolean;
  met: boolean[];
  drum: Drum;
  undos: (readonly Cam[])[];
  /** It starts by itself the first time a cam is cut. */
  touched: boolean;
  heights: number[];
}
let job: Job | null = null;
let running = false;

const dial = new Dial(find<SVGSVGElement>('#dial svg'), find<HTMLElement>('#notches'), {
  begin() {
    if (!job) return;
    sound.wake();
    job.undos.push(job.cams);
    if (job.undos.length > MOST_UNDOS) job.undos.shift();
  },
  carve(notch, level) {
    if (!job || job.cams[job.wheel]![notch] === level) return;
    sound.whittle(level);
    change(job.cams.map((cam, i) => (i === job!.wheel ? cam.map((v, k) => (k === notch ? level : v)) : cam)));
  },
  end() {
    if (!job) return;
    // A press that cut nothing is not worth undoing.
    if (job.undos.at(-1) === job.cams) job.undos.pop();
    else {
      if (!job.touched && !still.matches) setRunning(true);
      job.touched = true;
      save();
    }
    showUndo();
  },
});

function change(cams: readonly Cam[]): void {
  if (!job) return;
  job.cams = cams;
  job.proof = 0;
  job.model.carve(cams);
  showWheel();
  check();
  pose();
  wind();
}

function showWheel(): void {
  if (!job) return;
  const { toy, wheel, cams } = job;
  const { name, fast = false } = toy.wheels[wheel]!;
  dial.show(cams[wheel]!, name, fast, toy.parts.filter(({ cam }) => cam === wheel).map(({ ahead = 0 }) => ahead));
  job.model.choose(toy.wheels.length > 1 ? wheel : null);
  dom.wheels.querySelectorAll('button').forEach((button, i) => button.setAttribute('aria-pressed', String(i === wheel)));
}

function save(): void {
  if (!job) return;
  const { toy, cams } = job;
  if (toy.id === 'own') {
    const quarters = (guest ?? own).quarters.map((quarter, i) => ({ ...quarter, cam: cams[i]! }));
    setOwn({ ...(guest ?? own), quarters });
    return;
  }
  // Another tab may have finished something since.
  saved = { ...read(keep.get(SAVED_AS)), ...done(saved), [toy.id]: { cams, done: saved[toy.id]?.done === true } };
  keep.set(SAVED_AS, write(saved));
}
const done = (all: Saved): Saved => Object.fromEntries(Object.entries(all).filter(([, progress]) => progress.done));

function setOwn(to: Own): void {
  if (guest) {
    guest = to;
    return;
  }
  own = to;
  keep.set(OWN_AS, writeOwn(own));
}

/** See which wishes are met, and where the first unmet one goes wrong. */
function check(): void {
  if (!job || job.toy.wishes.length === 0) return;
  const { toy, cams } = job;
  const motions = motionsOf(toy, (part, fast) => motion(part, cams[part.cam]!, fast));
  const verdicts = toy.wishes.map((wish) => wish.check(motions));
  const before = job.met;
  job.met = verdicts.map(({ ok }) => ok);
  const right = job.met.every(Boolean);
  const wrong = verdicts.find(({ ok, wrong }) => !ok && wrong.length > 0)?.wrong ?? [];
  [...dom.wishes.children].forEach((item, i) => {
    item.classList.toggle('met', job!.met[i]);
    find('.unseen', item).textContent = job!.met[i] ? 'Done: ' : 'Not yet: ';
  });
  job.model.svg.querySelectorAll('.pip').forEach((pip, i) => pip.classList.toggle('wrong', wrong.includes(i)));
  const fast = toy.wheels[job.wheel]!.fast;
  dial.trouble(new Set(wrong.map((moment) => (fast ? moment % NOTCHES : Math.floor(moment / 2)))));
  if (right && !job.right) say('That’s everything on the list. Now give it one whole turn.');
  else if (!right && job.right) say(wrong.length ? 'Not any more. The red hours are where it goes wrong.' : 'Not any more. Have another look at the list.');
  else if (!right && job.met.some((met, i) => met && !before[i])) say(`${job.met.filter(Boolean).length} of ${job.met.length} done.`);
  job.right = right;
}

function say(text: string, thanks = false): void {
  dom.status.textContent = text;
  dom.status.classList.toggle('thanks', thanks);
}

function finish(): void {
  if (!job) return;
  const { toy, cams } = job;
  const first = !saved[toy.id]?.done;
  saved = { ...read(keep.get(SAVED_AS)), ...done(saved), [toy.id]: { cams, done: true } };
  keep.set(SAVED_AS, write(saved));
  job.model.paint(true);
  dom.bench.classList.add('finished');
  say(toy.thanks, true);
  if (first) sound.cheer();
  showNext();
}

function showNext(): void {
  const next = TOYS.find(({ id }) => !saved[id]?.done);
  const isDone = job !== null && saved[job.toy.id]?.done === true;
  dom.next.hidden = !isDone;
  dom.next.textContent = next ? `Next: ${next.name}` : 'Make one of your own';
  dom.next.dataset.toy = next?.id ?? 'own';
  dom.clue.hidden = isDone || job?.toy.id === 'own';
}
dom.next.addEventListener('click', () => go(dom.next.dataset.toy!));

dom.clue.addEventListener('click', () => {
  if (!job) return;
  const i = job.met.findIndex((met) => !met);
  say(i < 0 ? 'It’s all there. Turn the handle once round.' : job.toy.wishes[i]!.clue);
});

function showUndo(): void {
  // Never disabled, because that would drop the focus of whoever pressed it.
  dom.undo.setAttribute('aria-disabled', String(!job?.undos.length));
  dom.blank.setAttribute('aria-disabled', String(!job || job.cams[job.wheel]!.every((v) => v === 2)));
}
dom.undo.addEventListener('click', undo);
function undo(): void {
  if (!job || dial.busy) return;
  const cams = job.undos.pop();
  if (!cams) return;
  // Go to the cam it changes, or it would look as if nothing happened.
  const changed = cams.findIndex((cam, i) => cam !== job!.cams[i]);
  if (changed >= 0) job.wheel = changed;
  change(cams);
  save();
  showUndo();
}
dom.blank.addEventListener('click', () => {
  if (!job || dial.busy || job.cams[job.wheel]!.every((v) => v === 2)) return;
  job.undos.push(job.cams);
  change(job.cams.map((cam, i) => (i === job!.wheel ? plain() : cam)));
  save();
  showUndo();
});

function pickWheel(wheel: number): void {
  if (!job || dial.busy) return;
  job.wheel = wheel;
  showWheel();
  check();
  pose();
  showUndo();
}

// The handle: a dial of twelve hours with the crank on top.
function drawHandle(): void {
  const spot = (i: number, of: number, r: number) => {
    const a = (i / of) * Math.PI * 2;
    return `${(Math.sin(a) * r).toFixed(1)}" ${'cy'}="${(-Math.cos(a) * r).toFixed(1)}`;
  };
  const group = find<SVGGElement>('[data-dial]', dom.contraption);
  group.innerHTML = `<circle class="face" r="62"/>${Array.from({ length: MOMENTS }, (_, i) => `<circle class="pip" r="${i % 2 ? 2.2 : 4}" cx="${spot(i, MOMENTS, 53)}"/>`).join('')}
    <g class="crank"><path d="M0 0V${-HANDLE.reach + 8}"/><circle class="knob" cy="${-HANDLE.reach + 8}" r="15"/><circle class="axle" r="8"/></g><circle class="grip" r="72"/>`;
  group.setAttribute('tabindex', '0');
  group.setAttribute('role', 'slider');
  group.setAttribute('aria-label', 'The handle');
  group.setAttribute('aria-valuemin', '1');
  group.setAttribute('aria-valuemax', '12');
}

const handle = { pointer: null as number | null, angle: 0 };
const angleAt = (event: PointerEvent): number => {
  const matrix = dom.contraption.getScreenCTM();
  if (!matrix) return 0;
  const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
  return Math.atan2(point.x - HANDLE.x, HANDLE.y - point.y);
};
dom.contraption.addEventListener('pointerdown', (event) => {
  if (!job || event.button !== 0 || handle.pointer !== null) return;
  const target = event.target as Element;
  if (target.closest('[data-dial]')) {
    event.preventDefault();
    sound.wake();
    setRunning(false);
    handle.pointer = event.pointerId;
    handle.angle = angleAt(event);
    dom.contraption.setPointerCapture(event.pointerId);
    return;
  }
  const wheel = target.closest<SVGElement>('[data-wheel]');
  if (wheel) pickWheel(Number(wheel.dataset.wheel));
});
dom.contraption.addEventListener('pointermove', (event) => {
  if (event.pointerId !== handle.pointer) return;
  const angle = angleAt(event);
  const by = wrap(angle - handle.angle + Math.PI, Math.PI * 2) - Math.PI;
  handle.angle = angle;
  turn(by / (Math.PI * 2));
});
const letGo = (event: PointerEvent) => {
  if (event.pointerId === handle.pointer) handle.pointer = null;
};
dom.contraption.addEventListener('pointerup', letGo);
dom.contraption.addEventListener('pointercancel', letGo);
dom.contraption.addEventListener('lostpointercapture', letGo);
dom.contraption.addEventListener('keydown', (event) => {
  if (!(event.target as Element).closest('[data-dial]') || event.ctrlKey || event.altKey || event.metaKey) return;
  const by = event.key === 'ArrowRight' || event.key === 'ArrowUp' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? -1 : 0;
  if (!by || !job) return;
  event.preventDefault();
  sound.wake();
  setRunning(false);
  const hour = Math.round(job.turns * NOTCHES) + by;
  turn(hour / NOTCHES - job.turns);
});

/** Turn the handle, and let whatever is on the way be heard. */
function turn(by: number): void {
  if (!job || !Number.isFinite(by)) return;
  const from = job.turns;
  job.turns += by;
  job.proof = Math.max(0, job.proof + by);
  if (by > 0) {
    const last = Math.floor(from * MOMENTS);
    const now = Math.floor(job.turns * MOMENTS);
    // After a long gap, only the latest note.
    for (let i = Math.max(last + 1, now - 1); i <= now; i++) job.drum[wrap(i, job.drum.length)]!.forEach((pitch) => sound.pluck(pitch));
  }
  if (Math.floor(from * NOTCHES) !== Math.floor(job.turns * NOTCHES)) sound.tick();
  const { toy, heights } = job;
  toy.parts.forEach((part, i) => {
    const high = height(part, job!.cams[part.cam]!, toy.wheels[part.cam]!.fast === true, job!.turns);
    const before = heights[i] ?? high;
    const make = NOISES[part.figure];
    if (make && by > 0 && (make.when === 'up' ? before < 3 && high >= 3 : before > 1 && high <= 1)) sound.make(make.noise, i);
    heights[i] = high;
  });
  pose();
  if (job.right && job.proof >= 1 && !dial.busy && !dom.bench.classList.contains('finished')) finish();
}

function pose(): void {
  if (!job) return;
  const { model, cams, turns, toy, wheel } = job;
  model.pose(cams, turns);
  dial.turn(wrap(turns, 1) * NOTCHES * (toy.wheels[wheel]!.fast ? 2 : 1));
  const group = find('[data-dial]', model.svg);
  find('.crank', group).setAttribute('transform', `rotate(${(wrap(turns, 1) * 360).toFixed(1)})`);
  const hour = wrap(Math.round(turns * NOTCHES), NOTCHES) || 12;
  if (group.getAttribute('aria-valuenow') !== String(hour)) {
    group.setAttribute('aria-valuenow', String(hour));
    group.setAttribute('aria-valuetext', `${hour} o’clock`);
  }
}

function setRunning(on: boolean): void {
  running = on;
  dom.run.setAttribute('aria-pressed', String(on));
  dom.run.textContent = on ? 'Stop' : 'Let it run';
  wind();
}
dom.run.addEventListener('click', () => {
  sound.wake();
  setRunning(!running);
});

function openBench(toy: Toy): void {
  const same = job?.toy.id === toy.id ? job : null;
  if (!same) setRunning(false);
  const isOwn = toy.id === 'own';
  job = {
    toy,
    model: new Contraption(dom.contraption, toy),
    cams: camsOf(toy),
    wheel: same?.wheel ?? 0,
    turns: same?.turns ?? 0,
    proof: 0,
    right: false,
    met: toy.wishes.map(() => false),
    drum: drum(toy.tune),
    undos: same?.undos ?? [],
    touched: same?.touched ?? false,
    heights: [],
  };
  const isDone = isOwn || saved[toy.id]?.done === true;
  job.model.carve(job.cams);
  job.model.paint(isDone);
  drawHandle();
  dom.bench.classList.toggle('finished', isDone);
  dom.bench.classList.toggle('own', isOwn);
  dom.name.textContent = guest && isOwn ? 'Somebody made you this' : toy.name;
  dom.letter.textContent = toy.letter;
  dom.from.textContent = toy.from;
  dom.wishes.replaceChildren(...toy.wishes.map(({ say }) => {
    const item = document.createElement('li');
    const state = document.createElement('span');
    state.className = 'unseen';
    item.append(state, say);
    return item;
  }));
  dom.wheels.replaceChildren(...toy.wheels.map(({ name, fast }, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = fast ? `${name} ×2` : name;
    button.addEventListener('click', () => {
      pickWheel(i);
      if (isOwn) showChoices();
    });
    return button;
  }));
  dom.wheels.hidden = toy.wheels.length < 2;
  dom.keep.hidden = !(isOwn && guest);
  dom.copy.hidden = !isOwn;
  dom.choices.hidden = !isOwn;
  say('');
  check();
  if (isDone && !isOwn) say(toy.thanks, true);
  else if (isOwn) say(guest ? 'Turn the handle. Change what you like: it’s only yours if you keep it.' : '');
  else if (!job.right) say('');
  showNext();
  showWheel();
  showUndo();
  if (isOwn) showChoices();
  pose();
}

/** Who stands where on a toy of your own, for the cam in the vice. */
function showChoices(): void {
  if (!job) return;
  const from = guest ?? own;
  const { wheel } = job;
  const quarter = from.quarters[wheel]!;
  const options = (names: readonly string[], chosen: number) => names.map((name, i) => `<option value="${i}"${i === chosen ? ' selected' : ''}>${name}</option>`).join('');
  dom.choices.innerHTML = `
    <label>On this cam <select id="who">${options(CAST.map(([, name]) => name), quarter.who)}</select></label>
    <label class="tick"><input id="fast" type="checkbox"${quarter.fast ? ' checked' : ''} /> Goes round twice as fast</label>
    <label class="tick"><input id="flip" type="checkbox"${quarter.flip ? ' checked' : ''} /> The wrong way up, like Derek</label>
    <label>The musical box plays <select id="tune">${options(TUNE_IDS.map((id) => TUNES[id].name), from.tune)}</select></label>`;
  const alter = (change: Partial<Quarter>, tune = from.tune) => {
    if (!job) return;
    const now = guest ?? own;
    setOwn({ tune, quarters: now.quarters.map((q, i) => (i === job!.wheel ? { ...q, ...change } : q)) });
    const focused = document.activeElement?.id;
    openBench(build(guest ?? own));
    if (focused) document.getElementById(focused)?.focus();
  };
  find<HTMLSelectElement>('#who').addEventListener('change', (event) => alter({ who: Number((event.target as HTMLSelectElement).value) }));
  find<HTMLInputElement>('#fast').addEventListener('change', (event) => alter({ fast: (event.target as HTMLInputElement).checked }));
  find<HTMLInputElement>('#flip').addEventListener('change', (event) => alter({ flip: (event.target as HTMLInputElement).checked }));
  find<HTMLSelectElement>('#tune').addEventListener('change', (event) => alter({}, Number((event.target as HTMLSelectElement).value)));
}

dom.keep.addEventListener('click', () => {
  if (!guest) return;
  const mine = guest;
  guest = null;
  setOwn(mine);
  history.replaceState(null, '', '#own');
  openBench(build(own));
  say('It’s yours. It’ll be on the shelf.');
  dom.name.focus();
});
dom.copy.addEventListener('click', () => {
  const link = `${location.href.split('#')[0]}#own=${writeOwn(guest ?? own)}`;
  const told = () => say('Copied. Whoever opens the link gets the toy, handle and all.');
  const show = () => {
    say('Copy this: ');
    const field = document.createElement('input');
    field.readOnly = true;
    field.value = link;
    field.setAttribute('aria-label', 'Link to your toy');
    dom.status.append(field);
    field.select();
  };
  if (navigator.clipboard) navigator.clipboard.writeText(link).then(told, show);
  else show();
});

// ---------------------------------------------------------------- going between them

/** Put a toy, or the shelf, in the address, so that Back works. */
function go(to: string): void {
  const hash = to ? `#${to}` : '';
  if (location.hash === hash) route();
  else {
    history.pushState(null, '', hash || location.pathname + location.search);
    route();
  }
}

let last = '';
function route(): void {
  const to = decodeURIComponent(location.hash.slice(1));
  guest = to.startsWith('own=') ? readOwn(to.slice(4)) : null;
  const toy = to === 'own' || to.startsWith('own=') ? build(guest ?? own) : TOYS.find(({ id }) => id === to);
  document.body.dataset.view = toy ? 'bench' : 'shelf';
  dom.shelf.hidden = Boolean(toy);
  dom.bench.hidden = !toy;
  dom.leave.hidden = !toy;
  document.title = toy ? `${toy.name} – Some Assembly Required` : 'Some Assembly Required';
  if (toy) {
    job = null;
    openBench(toy);
    dom.name.focus({ preventScroll: true });
  } else {
    setRunning(false);
    job = null;
    showShelf();
    exhibits.find(({ button }) => button.dataset.toy === last)?.button.focus();
  }
  last = toy?.id ?? '';
  if (toy) scrollTo(0, 0);
  wind();
}
addEventListener('popstate', route);
addEventListener('hashchange', route);
dom.leave.addEventListener('click', () => go(''));

function showSound(): void {
  dom.sound.setAttribute('aria-pressed', String(sound.on));
}
function toggleSound(): void {
  sound.set(!sound.on);
  keep.set(MUTED_AS, sound.on ? '0' : '1');
  showSound();
}
dom.sound.addEventListener('click', toggleSound);

addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey) {
    if (event.key.toLowerCase() === 'z' && !event.shiftKey && !event.altKey && job && !(event.target instanceof HTMLSelectElement)) {
      event.preventDefault();
      undo();
    }
    return;
  }
  if (event.altKey || event.repeat || event.target instanceof HTMLSelectElement) return;
  if (event.key === 'Escape' && job) go('');
  else if (event.key.toLowerCase() === 'm') toggleSound();
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) sound.rest();
  else sound.again();
});

// ---------------------------------------------------------------- the clockwork

let frame = 0;
let then = 0;
function wind(): void {
  if (!frame) {
    then = 0;
    frame = requestAnimationFrame(step);
  }
}
function step(now: number): void {
  frame = 0;
  const seconds = then ? Math.min(0.1, (now - then) / 1000) : 0;
  then = now;
  let more = false;
  if (job) {
    if (running) {
      turn(seconds / TURN);
      more = true;
    }
  } else if (!still.matches) {
    for (const made of exhibits) {
      const toy = made.toy();
      if (!made.seen || !made.model || !works(toy)) continue;
      made.turns += seconds / (made.lively ? SLOW_TURN / 2 : SLOW_TURN);
      made.model.pose(camsOf(toy), made.turns);
      more = true;
    }
  }
  if (more) frame = requestAnimationFrame(step);
}
still.addEventListener('change', wind);

showSound();
route();
document.body.dataset.ready = '';
