import { Quaternion } from 'three';
import { cast, skin } from './lump';
import { echoes, LAST, LAST_OMENS, MONTHS, OMENS, SPIEL, verdict, type LastName, type OmenName } from './omens';
import { paintFront } from './paint';
import { Room } from './room';
import { SHAPES, type ShapeName } from './shapes';
import { Sounds } from './sound';
import { BLANK, readAlmanac, SAVED_AS, type Almanac } from './store';
import { comesUp, isThere, isUpsideDown, nearest, push, warmth, type Side } from './turn';

const MUTED_AS = 'tin-omens:muted';
/** Seconds from the ladle coming in to the tin being out of the water. */
const POUR = 3.4;
const RISE = 0.66;
/** A moment with no fireworks in the window. */
const DARK = 2.3;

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

const [stage, table] = [find<HTMLElement>('#stage'), find<HTMLCanvasElement>('#table')];
const pen = table.getContext('2d')!;
const [speech, actions, dialog] = [find<HTMLElement>('#speech'), find<HTMLElement>('#actions'), find<HTMLDialogElement>('#almanac')];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const sounds = new Sounds(read(MUTED_AS) !== 'yes');
const opening = speech.innerHTML;

let saving = true;
let book: Almanac = readAlmanac(read(SAVED_AS));
type Stage = 'title' | 'wait' | 'pour' | 'look' | 'found' | 'told';
let now: Stage = 'title';
/** The month being poured. After December comes Mummo’s. */
let month = 0;
let seen: Side[] = [];
let turn = new Quaternion();
let moving: { from: Quaternion; to: Quaternion; at: number; long: number } | null = null;
let poured = 1;
let heat = 0;
let shade = 1;
let sure = 0;
let near = 0;
let asked = 0;
let step = 0;
let hush = 0;
let shown = 0;

const clamp = (value: number, from = 0, to = 1): number => Math.min(to, Math.max(from, value));
const hers = (): boolean => month >= MONTHS.length;
const shapesNow = (): { front: ShapeName; side: ShapeName } => (hers() ? LAST : MONTHS[month]!);
const unseen = (): Side[] => (['front', 'side'] as const).filter((side) => !seen.includes(side));
const upper = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);
const bare = (name: string): string => name.replace(/^an? /, '');

function keep(changes: Partial<Almanac>): void {
  // Another tab may have got further.
  const other = readAlmanac(read(SAVED_AS));
  const { kept, last } = other === BLANK || !saving ? book : other;
  book = { kept, last, ...changes, found: [...new Set([...book.found, ...other.found, ...(changes.found ?? [])])], years: Math.max(changes.years ?? book.years, other.years) };
  saving = save(SAVED_AS, JSON.stringify(book));
}

function say(...lines: readonly (string | { name: string })[]): void {
  speech.replaceChildren(
    ...lines.map((line) => {
      const p = document.createElement('p');
      if (typeof line === 'string') p.textContent = line;
      else {
        const b = document.createElement('b');
        b.textContent = line.name;
        p.append(b);
      }
      return p;
    }),
  );
}

type Action = readonly [label: string, act: () => void, plain?: boolean];
function offer(...offered: readonly Action[]): void {
  const had = actions.contains(document.activeElement);
  shown = performance.now();
  actions.replaceChildren(
    ...offered.map(([label, act, plain]) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = plain ? 'plain' : 'big';
      button.textContent = label;
      button.addEventListener('click', () => {
        // A press meant for the button that was here before.
        if (performance.now() - shown < 300) return;
        sounds.wake();
        act();
      });
      return button;
    }),
  );
  if (had) (actions.querySelector('button') ?? table).focus({ preventScroll: true });
}

function to(stage: Stage): void {
  now = stage;
  document.body.dataset.stage = stage;
  document.body.dataset.mood = stage === 'found' || stage === 'told' ? 'pleased' : '';
  find<HTMLElement>('#lean').hidden = stage !== 'look';
  const label = find<HTMLElement>('#month');
  label.hidden = stage === 'title';
  const { finnish, name, means } = MONTHS[month] ?? { finnish: 'Mummo’s', name: 'The last one in the box', means: '' };
  label.querySelector('b')!.textContent = finnish;
  label.querySelector('span')!.textContent = means ? `${name}, ${means}` : name;
}

function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

function start(room: Room): void {
  const flat = matchMedia('(pointer: coarse)');

  function title(): void {
    month = 0;
    to('title');
    speech.innerHTML = opening;
    room.load(skin(cast('swan', 'key', seeded(5))));
    turn = new Quaternion();
    [poured, heat, shade, sure, near] = [1, 0, 1, 0, 0];
    const next = MONTHS[book.kept.length];
    if (book.last) offer(['Read the almanac', () => openAlmanac()], ['Another year', again, true]);
    else offer([!book.kept.length ? 'Sit down by the bucket' : next ? `Carry on with ${next.name}` : 'Sit down again', () => wait(book.kept.length)]);
  }

  function wait(at: number): void {
    month = at;
    seen = [];
    poured = 0;
    [heat, shade, sure, near] = [0, 0, 0, 0];
    moving = null;
    to('wait');
    if (hers()) {
      say('That’s your year done. And there’s one left in the box.', 'That’s mine. My eyes aren’t up to shadows any more, so you’ll have to read it to me.');
      offer(['Pour Mummo’s', pour]);
    } else {
      say(SPIEL[month]!);
      offer([`Pour ${MONTHS[month]!.name}`, pour]);
    }
  }

  function pour(): void {
    to('pour');
    offer();
    table.focus({ preventScroll: true });
    say('Mind your sleeves.');
    const chance = seeded(month * 1009 + book.years * 77 + 11);
    const { front, side } = shapesNow();
    room.load(skin(cast(front, side, chance)));
    turn = comesUp(hers() ? 4 : month, Math.random);
    [poured, heat, shade, asked, step] = [0, 1, 0, 0, 0];
    sounds.pour(calm.matches ? 0 : POUR * 0.3);
    if (calm.matches) poured = 0.85;
  }

  function look(): void {
    to('look');
    [sure, step, hush] = [0, 0, 4];
    if (seen.length) say('There’s something else in it, is there? Go on, then. I’ve got all night.');
    else if (hers()) say('Turn it for me. I can feel it’s got corners.');
    else if (month === 0) say(flat.matches ? 'Drag the tin to turn it, and watch the wall.' : 'Drag the tin to turn it, or use the arrow keys. Watch the wall.', 'It’s two things at once. It always is. You only need the one.');
    else if (month === 2) say('This one’s come out crooked. You’ll have to lean it as well.', flat.matches ? 'Two fingers, or the round arrows.' : 'Use Q and E, or the round arrows.');
    else say('Now, then. What’s that?');
    offer(['Ask Mummo', ask, true]);
  }

  function ask(): void {
    const close = nearest(turn, unseen());
    if (!close) return;
    hush = 6;
    if (asked++ % 2 === 0) {
      const name = shapesNow()[close.side];
      say(name === 'suitcase' || name === 'chair' ? LAST_OMENS[name].riddle : OMENS[name].riddle);
      offer(['Ask her to turn it', ask, true]);
      return;
    }
    say('Give it here. There. A bit more like that.');
    offer(['Ask Mummo', ask, true]);
    moving = { from: turn.clone(), to: turn.clone().slerp(close.turn, 0.62), at: 0, long: 0.9 };
  }

  function got(side: Side, there: Quaternion): void {
    letGo();
    const leaned = find('#lean').contains(document.activeElement);
    seen.push(side);
    moving = { from: turn.clone(), to: there.clone(), at: 0, long: 0.5 };
    sounds.found();
    to('found');
    const name = shapesNow()[side];
    const more = unseen().length > 0;
    if (name === 'suitcase' || name === 'chair') {
      say({ name: `It’s ${LAST_OMENS[name].name}.` }, 'Well? What is it? Don’t tell me it’s a lump.');
      const tells = seen.map((one): Action => [LAST_OMENS[LAST[one]].tell, () => tell(LAST[one])]);
      offer(...tells, ...(more ? [['See what else it is', look, true] as Action] : []));
      if (leaned) actions.querySelector('button')?.focus({ preventScroll: true });
      return;
    }
    const isNew = !book.found.includes(name);
    keep({ found: [...book.found, name] });
    say({ name: `${upper(OMENS[name].name)}.${isNew ? '' : ' Again.'}` }, OMENS[name].says);
    const keeps = seen.map((one): Action => {
      const omen = MONTHS[month]![one];
      return [`Keep the ${bare(OMENS[omen].name)}`, () => choose(omen)];
    });
    offer(...keeps, ...(more ? [['See what else it is', look, true] as Action] : []));
    if (leaned) actions.querySelector('button')?.focus({ preventScroll: true });
  }

  function choose(omen: OmenName): void {
    sounds.kept();
    keep({ kept: [...book.kept.slice(0, month), omen], last: null });
    wait(month + 1);
  }

  function tell(name: LastName): void {
    sounds.kept();
    keep({ last: name });
    to('told');
    say(...LAST_OMENS[name].says);
    offer(['Open the almanac', () => openAlmanac()]);
  }

  function again(): void {
    if (dialog.open) dialog.close();
    keep({ kept: [], last: null, years: book.years + 1 });
    wait(0);
  }

  function openAlmanac(): void {
    fillAlmanac();
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    find<HTMLElement>('#almanac-title').focus({ preventScroll: true });
  }
  find('#open-almanac').addEventListener('click', openAlmanac);
  find('#again').addEventListener('click', again);
  for (const shut of document.querySelectorAll('[data-shut]')) shut.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const { left, right, top, bottom } = dialog.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    // Nothing's left to do but look at it again, or start again.
    if (now === 'told' && book.last) title();
  });

  // Turning it.
  const held = new Map<number, { x: number; y: number }>();
  const keys = new Set<string>();
  let leaning = 0;
  const reach = (): number => Math.max(90, room.plan.lump.size * 1.5);
  table.addEventListener('pointerdown', (event) => {
    if ((now !== 'look' && now !== 'pour') || event.button !== 0 || held.size > 1) return;
    held.set(event.pointerId, { x: event.clientX, y: event.clientY });
    table.setPointerCapture(event.pointerId);
    table.classList.add('held');
    moving = null;
    table.focus({ preventScroll: true });
  });
  table.addEventListener('pointermove', (event) => {
    const was = held.get(event.pointerId);
    if (!was) return;
    held.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (now !== 'look') return;
    const [dx, dy] = [event.clientX - was.x, event.clientY - was.y];
    const other = [...held].find(([id]) => id !== event.pointerId)?.[1];
    if (other) {
      // Two fingers lean it, and still push it at half the pace.
      const before = Math.atan2(was.y - other.y, was.x - other.x);
      const after = Math.atan2(event.clientY - other.y, event.clientX - other.x);
      const round = Math.atan2(Math.sin(after - before), Math.cos(after - before));
      turn = push(turn, dx / reach() / 2, dy / reach() / 2, round);
    } else turn = push(turn, dx / reach(), dy / reach());
  });
  const drop = (event: PointerEvent): void => {
    held.delete(event.pointerId);
    if (!held.size) table.classList.remove('held');
  };
  for (const over of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) table.addEventListener(over, drop);

  for (const [id, way] of [['#lean-left', -1], ['#lean-right', 1]] as const) {
    const button = find<HTMLButtonElement>(id);
    button.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || now !== 'look') return;
      moving = null;
      leaning = way;
      // However short the press is.
      turn = push(turn, 0, 0, way * 0.03);
      button.setPointerCapture(event.pointerId);
    });
    for (const over of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) button.addEventListener(over, () => (leaning = 0));
    // From a keyboard or a screen reader, a press is a nudge.
    button.addEventListener('click', (event) => {
      if (event.detail === 0 && now === 'look') turn = push(turn, 0, 0, way * 0.12);
    });
    button.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  const KEYS = ['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'q', 'e'];
  let quick = 0;
  addEventListener('keydown', (event) => {
    // Held down, Enter would press whatever comes next as well.
    if (event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault();
    const key = event.key.toLowerCase();
    if (dialog.open || event.ctrlKey || event.metaKey || event.altKey || !KEYS.includes(key)) return;
    event.preventDefault();
    if (now !== 'look' || keys.has(key)) return;
    moving = null;
    keys.add(key);
    // A tap moves it a little, however short.
    nudge(key, 0.03);
  });
  addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
  const letGo = (): void => {
    keys.clear();
    held.clear();
    leaning = 0;
    table.classList.remove('held');
  };
  addEventListener('blur', letGo);
  const nudge = (key: string, by: number): void => {
    const way = key === 'arrowleft' || key === 'arrowup' || key === 'q' ? -by : by;
    if (key === 'q' || key === 'e') turn = push(turn, 0, 0, way);
    else if (key === 'arrowleft' || key === 'arrowright') turn = push(turn, way, 0);
    else turn = push(turn, 0, way);
  };

  function mutter(level: number, upsideDown: boolean): void {
    const lines = upsideDown ? ['That’s something, but it’s upside down.'] : MUTTERS[level]!;
    say(lines[Math.floor(Math.random() * lines.length)]!);
  }

  let last = 0;
  let seconds = 0;
  let slow = 0;
  let resting = false;
  let finest = 2;
  let stale = false;
  let drawnFor = 0;
  let drawn = '';
  function frame(time: number): void {
    requestAnimationFrame(frame);
    const passed = Math.min(0.15, (time - last) / 1000);
    last = time;
    if (document.hidden) return;
    // Changing the size empties the picture, so it’s only done when there’s about to be another.
    if (stale || devicePixelRatio !== drawnFor) fit();
    // An old machine gets a softer picture, so that the tin still turns when it’s told to.
    slow = passed > 0.045 ? slow + (passed > 0.09 ? 3 : 1) : Math.max(0, slow - 0.5);
    if (slow > 14 && finest > 0.5) {
      // A very slow one won’t manage the one in between either.
      finest = finest > 1 && passed < 0.09 ? 1 : 0.5;
      slow = 0;
      fit();
    }
    // If that’s still too much, it draws every other time, and has the rest for listening to whoever’s pressing things.
    resting = slow > 14 && !resting;
    slow = Math.min(slow, 30);
    seconds += passed;
    sounds.play();
    if (now === 'pour') {
      poured = Math.min(1, poured + passed / POUR);
      if (poured >= 1) look();
    }
    if (now !== 'wait' && now !== 'pour') heat = Math.max(0, heat - passed / 1.6);
    else if (poured > RISE) heat = Math.max(0.35, heat - passed / 1.8);
    shade += (clamp((poured - 0.8) / 0.2) - shade) * Math.min(1, passed * 5);
    if (now === 'title' && !calm.matches) turn = push(new Quaternion(), Math.sin(seconds * 0.35) * 0.9 + 0.35, Math.sin(seconds * 0.23) * 0.35);
    else if (now === 'title') turn = push(new Quaternion(), 0.5, 0.2);
    if (moving) {
      moving.at = Math.min(1, moving.at + passed / (calm.matches ? 0.01 : moving.long));
      const eased = moving.at * moving.at * (3 - 2 * moving.at);
      turn = moving.from.clone().slerp(moving.to, eased);
      if (moving.at >= 1) moving = null;
    }
    if (now === 'look') {
      quick = keys.size ? Math.min(1.5, quick + passed * 1.6) : 0.25;
      for (const key of keys) nudge(key, quick * passed);
      if (leaning) turn = push(turn, 0, 0, leaning * passed * 0.9);
      const close = nearest(turn, unseen());
      if (close) {
        near = warmth(close);
        const level = near > 0.62 ? 2 : near > 0.3 ? 1 : 0;
        hush -= passed;
        if (level > step) sounds.nearer(level * 2);
        if (hush <= 0 && (level !== step || isUpsideDown(close))) {
          mutter(level, isUpsideDown(close));
          hush = 5;
        }
        step = level;
        if (isThere(close) && !moving) got(close.side, close.turn);
      }
    } else if (now !== 'found') near += (0.15 - near) * Math.min(1, passed * 2);
    if (now === 'found') {
      sure += (1 - sure) * Math.min(1, passed * 3);
      near += (1 - near) * Math.min(1, passed * 4);
    }
    const flicker = calm.matches ? 0 : (Math.sin(seconds * 7.3) * 0.5 + Math.sin(seconds * 11.9 + 1) * 0.3 + Math.sin(seconds * 23.1) * 0.2) * (1.05 - near) * (0.6 + 0.4 * Math.sin(seconds * 0.9));
    if (resting) return;
    // With nothing moving, the last picture will do.
    if (calm.matches) {
      const picture = [...turn.toArray(), heat, poured, shade, near, sure, month, now === 'wait' ? 1 : 0].map((value) => value.toFixed(3)).join();
      if (picture === drawn) return;
      drawn = picture;
    } else drawn = '';
    room.draw({ turn, heat, risen: clamp((poured - RISE) / (1 - RISE)), shade, warmth: near, found: sure, flicker, seconds: calm.matches ? DARK : seconds });
    const sharp = table.width / room.plan.width;
    pen.setTransform(sharp, 0, 0, sharp, 0, 0);
    paintFront(pen, room.plan, { pour: now === 'pour' ? poured : 0, left: Math.max(0, MONTHS.length + 1 - month - (now === 'wait' || now === 'title' ? 0 : 1)), warmth: near, flicker, seconds, calm: calm.matches });
  }

  function fit(): void {
    stale = false;
    drawn = '';
    drawnFor = devicePixelRatio;
    const { width, height } = stage.getBoundingClientRect();
    if (width < 2 || height < 2) return;
    const sharp = Math.min(finest, devicePixelRatio || 1);
    [table.width, table.height] = [Math.round(width * sharp), Math.round(height * sharp)];
    room.size(width, height, sharp);
  }
  find('#room').addEventListener('webglcontextrestored', () => (stale = true));
  new ResizeObserver(() => (stale = true)).observe(stage);
  fit();
  document.addEventListener('visibilitychange', () => {
    sounds.rest(document.hidden);
    if (document.hidden) letGo();
  });
  const catchUp = (): void => {
    book = readAlmanac(read(SAVED_AS));
    // The year’s being told in another tab.
    if (now === 'title' || book.last || book.kept.length !== month) title();
    if (dialog.open) fillAlmanac();
  };
  addEventListener('storage', (event) => {
    if (event.key === SAVED_AS || event.key === null) catchUp();
  });
  // Come back to with the Back button, it’s missed whatever happened since.
  addEventListener('pageshow', (event) => {
    if (event.persisted && saving) catchUp();
  });
  // The box has writing on it.
  document.fonts.addEventListener('loadingdone', () => (stale = true));
  title();
  document.body.dataset.ready = '';
  requestAnimationFrame((time) => {
    last = time;
    frame(time);
  });
  if (import.meta.env.DEV) Object.assign(window, { tin: { dip: (to: number) => (poured = to), set: (q: Quaternion) => (turn = q), wait, push, Quaternion } });
}

const MUTTERS: readonly (readonly string[])[] = [
  ['No. That’s a lump.', 'That’s only tin.', 'That could be anything, so it’s nothing.', 'I had one like that in 1961. It was a lump as well.'],
  ['Hm. There’s a bit of something.', 'Slowly, now.', 'Don’t squint. Let it come to you.', 'That’s part of a something.'],
  ['Hold on. Just there.', 'Oh, nearly. The flame’s gone quiet.', 'It’s right there. A hair more.'],
];

/** A shape in ink, for the almanac. */
function picture(name: ShapeName): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 116;
  canvas.setAttribute('aria-hidden', 'true');
  const ink = canvas.getContext('2d')!;
  ink.fillStyle = '#26180f';
  const zoom = 1.42;
  for (let y = 0; y < 116; y++) for (let x = 0; x < 116; x++) if (SHAPES[name]((x / 58 - 1) * zoom, (y / 58 - 1) * zoom)) ink.fillRect(x, y, 1, 1);
  return canvas;
}

function fillAlmanac(): void {
  const { kept, last, found, years } = book;
  const done = kept.length === MONTHS.length;
  const { title, line } = done ? verdict(kept) : { title: kept.length ? `As far as ${MONTHS[kept.length - 1]!.name}` : 'Nothing in it yet', line: 'The rest is still in the box.' };
  find('#almanac-title').textContent = title;
  find('#verdict').textContent = line;
  find('#months').replaceChildren(
    ...MONTHS.map(({ name }, i) => {
      const item = document.createElement('li');
      const words = document.createElement('div');
      const heading = document.createElement('b');
      heading.textContent = name;
      const omen = kept[i];
      words.append(heading, omen ? [OMENS[omen].book, ...echoes(kept, i)].join(' ') : 'Not poured yet.');
      item.append(omen ? picture(omen) : document.createElement('span'), words);
      item.classList.toggle('blank', !omen);
      return item;
    }),
  );
  const mine = find<HTMLElement>('#hers');
  mine.hidden = !last;
  mine.textContent = last ? LAST_OMENS[last].book : '';
  const all = Object.keys(OMENS).length;
  find('#count').textContent = `${found.length === all ? `You’ve seen all ${all} omens` : `You’ve seen ${found.length} of the ${all} omens`}${years ? `, over ${years + 1} years` : ''}.`;
  find<HTMLElement>('#again').hidden = !last;
}

const soundButton = find<HTMLButtonElement>('#sound');
const showSound = (): void => soundButton.setAttribute('aria-pressed', String(sounds.playing));
soundButton.addEventListener('click', () => {
  sounds.playing = !sounds.playing;
  sounds.wake();
  save(MUTED_AS, sounds.playing ? 'no' : 'yes');
  showSound();
});
showSound();

function light(): void {
  let room: Room;
  try {
    room = new Room(find('#room'));
  } catch {
    // No WebGL.
    document.body.dataset.stage = 'broken';
    find<HTMLElement>('#open-almanac').hidden = true;
    say('This browser can’t light the candle. It needs WebGL, and that’s turned off here.');
    return;
  }
  setTimeout(() => start(room));
}
// Making the room takes a while on a slow phone, so there’s something to read first.
requestAnimationFrame(() => setTimeout(light));
