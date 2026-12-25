import { arrange, BEAT, REFRAIN, VERSE, type Sung } from './choir';
import { drawInside } from './church';
import { FISH, fishOf, LINES, lineFor, PARTS, RELICS, type Fish, type Note, type Part } from './fish';
import { drawFish, drawGloom, drawLake, drawNote, drawRelic, grain, NOTES, pane, portrait, roundPane, water, wire } from './glass';
import { Lake, type Event } from './lake';
import { Sound } from './sound';
import { CHOIR_AS, EMPTY, readBook, SOUND_AS, withOne, type Book } from './store';

const find = <T extends Element>(selector: string): T => document.querySelector<T>(selector)!;
const button = (id: string): HTMLButtonElement => find<HTMLButtonElement>(`#${id}`);
const body = document.body;
const view = find<HTMLCanvasElement>('#view');
const pen = view.getContext('2d')!;
const [says, tune, hummed, depth] = [find<HTMLElement>('#says'), find<HTMLElement>('#tune'), find<HTMLElement>('#hummed'), find<HTMLElement>('#depth')];
const [card, bookBox] = [find<HTMLDialogElement>('#card'), find<HTMLDialogElement>('#book')];
const [reel, up, down] = [button('reel'), button('up'), button('down')];
const service = find<HTMLElement>('#service');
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
    // They'll still sing, just not next time.
  }
}
let book: Book = readBook(load(CHOIR_AS));
function keep(change: Partial<Book>): void {
  book = { ...book, ...change };
  save(CHOIR_AS, JSON.stringify(book));
  count();
}
let lake = new Lake(book.choir.length, book.choir, book.relics);
let stage: 'title' | 'lake' | 'church' = 'title';
let time = 0;
/** Notes on their way up, and crosses for the wrong ones. */
let floats: { note: Note | null; x: number; y: number; age: number }[] = [];
/** Seconds the words at the bottom are to be left alone for. */
let hold = 0;
/** Who's being quoted down there, if they weren't happy with something. */
let cross = '';

const setText = (element: Element, words: string): void => {
  // Only when it's different, or it'd be read out again.
  if (element.textContent !== words) element.textContent = words;
};
function chips(notes: readonly Note[]): HTMLElement[] {
  return notes.map((note) => {
    const chip = document.createElement('span');
    chip.className = 'chip';
    chip.style.setProperty('--glass', NOTES[note]!);
    chip.textContent = String(note + 1);
    return chip;
  });
}
/** For anybody who's listening to the page instead of looking at it. */
const aloud = find<HTMLElement>('#aloud');
let tuneIs = '';
/** Whose tune it is, and how it goes. */
function showTune(fish: Fish | null): void {
  if (!fish) setText(aloud, '');
  const next = fish ? fish.id : '';
  if (fish) setText(aloud, `Somebody’s singing ${fish.call.map((note) => note + 1).join(', ')}.`);
  if (next === tuneIs) return;
  tuneIs = next;
  tune.replaceChildren(...(fish ? ['Somebody’s singing', ...chips(fish.call)] : []));
}
function say(words: string, seconds = 0): void {
  if (hold > 0 && !seconds) return;
  cross = '';
  setText(says, words);
  hold = seconds;
}
function count(): void {
  setText(find('#count'), `${book.choir.length}/${FISH.length}`);
  button('choir').setAttribute('aria-label', `The choir, ${book.choir.length} of ${FISH.length}`);
}

// ---- The lake

const partIs: Readonly<Record<Part, string>> = { soprano: 'sopranos', alto: 'altos', tenor: 'tenors', bass: 'basses' };
const NEXT = 'Let the line down, and listen.';

/** Everything that's being held down: which way the line's going, or `reel`, for each of them. */
const holding = new Map<string, -1 | 1 | 'reel'>();
function press(by: string, what: -1 | 1 | 'reel'): void {
  holding.delete(by);
  holding.set(by, what);
  heed();
}
function release(by: string): void {
  if (holding.delete(by)) heed();
}
/** The last thing pressed wins, for as long as it's held. */
function heed(): void {
  lake.reeling = !!lake.fight && [...holding.values()].includes('reel');
  lake.going = lake.fight || lake.coming ? 0 : ([...holding.values()].filter((each) => each !== 'reel').at(-1) ?? 0);
}
function letGo(): void {
  holding.clear();
  lake.going = 0;
  lake.reeling = false;
  for (const each of [up, down, reel]) each.classList.remove('lit');
}
function toLake(): void {
  stage = 'lake';
  body.dataset.stage = stage;
  find<HTMLElement>('#title').hidden = true;
  service.hidden = true;
  sound.stop();
  singing = null;
  letGo();
  hold = 0;
  showTune(null);
  say(book.choir.length < FISH.length ? NEXT : book.sung ? 'It’s very quiet down there. They’re all in the choir.' : 'They’re all in the choir, and waiting. The way to the church is in the book, up there.');
  measure();
  down.focus({ preventScroll: true });
}

function heard(event: Event): void {
  const who = 'from' in event && event.from ? lake.swimmers.find(({ fish }) => fish.id === event.from) : undefined;
  switch (event.kind) {
    case 'note':
      if (event.from === null) {
        floats.push({ note: event.note, x: 0, y: lake.hook, age: 0 });
        sound.hum(event.note);
      } else if (who) {
        floats.push({ note: event.note, x: who.x + who.way * who.fish.look.long * 0.5, y: who.y - who.fish.look.tall * 0.3, age: 0 });
        const near = 1 - Math.abs(who.y - lake.hook) / 6;
        if (near > 0) sound.sing(who.fish.part, event.note, 0.5, near);
      }
      break;
    case 'call':
      // A complaint stays with the tune that it's about.
      if (!cross || cross === event.from) showTune(fishOf(event.from));
      if (!book.heard.includes(event.from)) keep({ heard: withOne(book.heard, event.from) });
      say(book.choir.length || book.fussed.length ? '' : 'Sing it back, with the numbers.');
      break;
    case 'huff':
      if (!who) break;
      floats.push({ note: null, x: who.x, y: who.y - who.fish.look.tall * 0.7, age: 0 });
      showTune(who.fish);
      say(`“${who.fish.huff ?? ''}”`, 6);
      cross = event.from;
      if (!book.fussed.includes(event.from)) keep({ fussed: withOne(book.fussed, event.from) });
      break;
    case 'coming':
      showTune(null);
      letGo();
      say('Somebody’s coming!', 1);
      break;
    case 'hooked':
      sound.bite();
      say(book.choir.length < 2 ? 'Got one! Reel it in, but let go whenever it pulls.' : 'Got one!', 1);
      fighting(true);
      break;
    case 'tug':
      sound.tug();
      setText(aloud, 'Let go!');
      break;
    case 'snap':
      sound.snap();
      fighting(false);
      down.focus({ preventScroll: true });
      say('The line’s gone, and so has the fish. It’ll be back once it’s stopped sulking.', 5);
      break;
    case 'landed':
      sound.splash();
      fighting(false);
      welcome(fishOf(event.from));
      break;
    case 'relic':
      sound.clunk();
      treasure(event.relic);
      break;
    case 'end':
      say(book.choir.length < 12 ? `That’s all the line there is. There’ll be more once the ${partIs[PARTS[Math.floor(book.choir.length / 4)]!]} are full.` : 'That’s the bottom.', 4);
      ended = says.textContent;
      break;
    case 'ease':
      setText(aloud, 'Reel it in.');
  }
}
function fighting(on: boolean): void {
  letGo();
  setText(aloud, '');
  body.classList.toggle('fight', on);
  // Anything that's still being pressed was pressed for something else.
  reel.hidden = !on;
  find<HTMLElement>('#notes').inert = on;
  find<HTMLElement>('#line').inert = on;
  // Wherever they were, so that the space bar's for reeling.
  if (on) reel.focus({ preventScroll: true });
}

function show(box: HTMLDialogElement, heading: string): void {
  letGo();
  box.showModal();
  box.scrollTop = 0;
  shownAt = performance.now();
  find<HTMLElement>(heading).focus({ preventScroll: true });
}
let shownAt = 0;
/** A second tap that was meant for what was there before. */
const tooSoon = (): boolean => performance.now() - shownAt < 350;
let afterCard = (): void => undefined;

function welcome(fish: Fish): void {
  const choir = withOne(book.choir, fish.id);
  keep({ choir, heard: withOne(book.heard, fish.id) });
  showTune(null);
  hold = 0;
  say('');
  portrait(find('#portrait'), 420, 210, [water(fish.depth), water(fish.depth + 9)], Math.max(3, fish.look.long * 1.35), (each) => drawFish(each, fish.look, { time: 1.2, mouth: 0.8 }));
  setText(find('#who'), fish.name);
  setText(find('#kind'), `${fish.kind[0]!.toUpperCase()}${fish.kind.slice(1)}. ${fish.part[0]!.toUpperCase()}${fish.part.slice(1)}.`);
  setText(find('#hello'), `“${fish.hello}”`);
  const all = choir.length === FISH.length;
  const full = choir.length % 4 === 0 && !all;
  const more = Math.round(lineFor(choir.length)) - Math.round(lineFor(choir.length - 1));
  setText(find('#news'), all ? 'That’s everybody. It’s ten to midnight, and the vicar’s got her helmet on.' : full ? `That’s the ${partIs[PARTS[choir.length / 4 - 1]!]} full. The vicar ties on another ${more} metres of line.` : '');
  setText(button('done'), all ? 'Down to the church' : 'Into the choir, and back in the water');
  afterCard = () => {
    if (all) sing(true);
    else {
      say(full ? 'You can go deeper now.' : NEXT);
      down.focus({ preventScroll: true });
    }
  };
  show(card, '#who');
}
function treasure(id: string): void {
  const relic = RELICS.find((each) => each.id === id)!;
  keep({ relics: withOne(book.relics, id) });
  portrait(find('#portrait'), 420, 210, [water(relic.depth), water(relic.depth + 9)], 3.6, (each) => drawRelic(each, id));
  setText(find('#who'), relic.name);
  setText(find('#kind'), 'Caught on your hook, from the old church.');
  setText(find('#hello'), relic.says);
  setText(find('#news'), '');
  setText(button('done'), 'It’ll want that back');
  afterCard = () => down.focus({ preventScroll: true });
  show(card, '#who');
}
button('done').addEventListener('click', () => {
  if (!tooSoon()) card.close();
});
card.addEventListener('close', () => {
  afterCard();
  afterCard = () => undefined;
});

// ---- The book

let sure = false;
function openBook(): void {
  if (lake.fight || lake.coming) return;
  sure = false;
  const many = book.choir.length;
  setText(find('#booked'), `The choir of St Swithin’s, ${many} of ${FISH.length}`);
  find('#seats').replaceChildren(
    ...PARTS.flatMap((part, i) => {
      const heading = document.createElement('h3');
      heading.textContent = partIs[part][0]!.toUpperCase() + partIs[part].slice(1);
      const list = document.createElement('ul');
      const reach = lineFor(many) >= LINES[i]!;
      list.append(...FISH.filter((fish) => fish.part === part).map((fish) => seat(fish, reach)));
      return [heading, list];
    }),
  );
  const names = RELICS.filter(({ id }) => book.relics.includes(id)).map(({ name }) => name[0]!.toLowerCase() + name.slice(1));
  const heading = document.createElement('h3');
  heading.textContent = 'From the old church';
  const list = document.createElement('p');
  list.textContent = names.length ? `${names.join(', ').replace(/^./, (first) => first.toUpperCase())}.${names.length < RELICS.length ? ' There’s more down there.' : ' That’s everything.'}` : 'Nothing yet, but it’s all still down there somewhere.';
  find('#found').replaceChildren(heading, list);
  const hear = button('hear');
  hear.hidden = many === 0;
  setText(hear, many === FISH.length ? 'Down to the church' : 'Hear them so far');
  const release = button('release');
  release.hidden = many < FISH.length;
  setText(release, 'Start a new choir');
  show(bookBox, '#booked');
}
function seat(fish: Fish, reach: boolean): HTMLLIElement {
  const item = document.createElement('li');
  const line = (words: string, tag = 'span') => {
    const each = document.createElement(tag);
    each.textContent = words;
    return each;
  };
  if (book.choir.includes(fish.id)) {
    const picture = document.createElement('canvas');
    portrait(picture, 78, 48, [water(fish.depth), water(fish.depth + 9)], Math.max(1.8, fish.look.long * 1.3), (each) => drawFish(each, fish.look, { time: 1.2 }));
    item.append(picture, line(fish.name, 'b'), line(fish.kind));
    return item;
  }
  const empty = document.createElement('span');
  empty.className = 'empty';
  item.append(empty, line(reach ? `Somewhere near ${Math.round(fish.depth)} metres` : 'Deeper than the line goes'));
  if (book.heard.includes(fish.id)) {
    const notes = line('');
    notes.className = 'chips';
    notes.append(...chips(fish.call));
    item.append(notes);
  }
  if (book.fussed.includes(fish.id)) item.append(line(`“${fish.huff ?? ''}”`));
  return item;
}
button('choir').addEventListener('click', openBook);
button('shut').addEventListener('click', () => bookBox.close());
bookBox.addEventListener('close', () => {
  if (stage === 'lake') down.focus({ preventScroll: true });
});
button('hear').addEventListener('click', () => {
  if (tooSoon()) return;
  bookBox.close();
  sing(book.choir.length === FISH.length);
});
button('release').addEventListener('click', () => {
  if (tooSoon()) return;
  if (!sure) {
    sure = true;
    shownAt = performance.now();
    setText(button('release'), 'Let all sixteen go? They’ll forget the lot');
    return;
  }
  bookBox.close();
  keep(EMPTY);
  lake = new Lake(0, [], []);
  toLake();
});

// ---- The service

interface Service {
  readonly notes: readonly Sung[];
  readonly words: readonly { at: number; words: string }[];
  readonly long: number;
  readonly whole: boolean;
  /** In beats. They take a breath first. */
  beat: number;
  /** The next note to hand to the speakers. */
  next: number;
  over: boolean;
}
let singing: Service | null = null;
function sing(whole: boolean): void {
  sound.stop();
  stage = 'church';
  body.dataset.stage = stage;
  letGo();
  service.hidden = false;
  button('encore').hidden = true;
  shownAt = performance.now();
  singing = { ...arrange(whole ? [...VERSE, ...REFRAIN] : REFRAIN), whole, beat: -3, next: 0, over: false };
  setText(find('#occasion'), whole ? 'Inside the church at the bottom of the lake' : 'A rehearsal, inside the church at the bottom of the lake');
  setText(find('#lyric'), whole ? 'Christmas Eve, St Swithin’s' : 'With the ones you’ve got');
  find<HTMLElement>('#occasion').focus({ preventScroll: true });
  if (whole && book.relics.includes('bell')) sound.toll();
}
const inPart = (part: Part): number => FISH.filter((fish) => fish.part === part && book.choir.includes(fish.id)).length;
function perform(each: Service, seconds: number): void {
  if (each.over) return;
  each.beat += seconds / BEAT;
  while (each.next < each.notes.length && each.notes[each.next]!.at - each.beat < 0.3) {
    const { at, long, voices } = each.notes[each.next++]!;
    for (const part of PARTS) {
      const many = inPart(part);
      if (many) sound.choir(part, voices[part], (at - each.beat) * BEAT, long * BEAT * 0.94, many);
    }
  }
  const line = each.words.filter(({ at }) => at <= each.beat).at(-1);
  if (line) setText(find('#lyric'), line.words);
  if (each.beat < each.long + 1.5) return;
  each.over = true;
  const missing = PARTS.filter((part) => !inPart(part)).map((part) => partIs[part]);
  if (each.whole) {
    if (!book.sung) keep({ sung: true });
    sound.toll();
    setText(find('#lyric'), 'Midnight. Up on the ice, the whole village says it heard something. Merry Christmas.');
  } else setText(find('#lyric'), missing.length ? `It could do with some ${missing.length > 1 ? `${missing.slice(0, -1).join(', ')} and ${missing.at(-1)!}` : missing[0]!}.` : 'Nearly. It wants a few more at the bottom.');
  button('encore').hidden = false;
}
button('encore').addEventListener('click', () => sing(singing?.whole ?? false));
button('leave').addEventListener('click', () => {
  if (!tooSoon()) toLake();
});

// ---- Pressing things

/** Something that goes on for as long as it's held, by a finger, a key or a click from anything else. */
function holdable(each: HTMLButtonElement, start: () => void, stop: () => void): void {
  let by: number | 'key' | null = null;
  let last = 0;
  const begin = (what: number | 'key') => {
    by = what;
    each.classList.add('lit');
    start();
  };
  const end = () => {
    if (by === null) return;
    by = null;
    last = performance.now();
    each.classList.remove('lit');
    stop();
  };
  each.addEventListener('pointerdown', (event) => {
    if (event.button || by !== null) return;
    begin(event.pointerId);
  });
  for (const kind of ['pointerup', 'pointercancel'] as const) addEventListener(kind, (event) => event.pointerId === by && end());
  each.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    event.stopPropagation();
    if (!event.repeat && by === null) begin('key');
  });
  addEventListener('keyup', (event) => {
    if (by === 'key' && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      end();
    }
  });
  addEventListener('blur', end);
  // A screen reader's click comes without a press.
  each.addEventListener('click', (event) => {
    if (event.detail || by !== null || performance.now() - last < 60) return;
    begin('key');
    setTimeout(end, 550);
  });
  each.addEventListener('contextmenu', (event) => event.preventDefault());
}
holdable(up, () => press('up', -1), () => release('up'));
holdable(down, () => press('down', 1), () => release('down'));
holdable(reel, () => press('reel', 'reel'), () => release('reel'));

const playing = (): boolean => stage === 'lake' && !card.open && !bookBox.open;
function hum(note: Note): void {
  if (!playing() || lake.fight) return;
  lake.hum(note);
  const each = find('#notes').children[note]!;
  each.classList.add('lit');
  setTimeout(() => each.classList.remove('lit'), 160);
}
find('#notes').append(
  ...NOTES.map((colour, note) => {
    const each = document.createElement('button');
    each.type = 'button';
    each.textContent = String(note + 1);
    each.style.setProperty('--glass', colour);
    // On the way down, so that it's in time, and a click for everything without a pointer.
    let pressed = false;
    each.addEventListener('pointerdown', (event) => {
      if (event.button) return;
      pressed = true;
      sound.wake();
      hum(note as Note);
    });
    each.addEventListener('click', (event) => {
      if (!event.detail || !pressed) hum(note as Note);
      pressed = false;
    });
    return each;
  }),
);
addEventListener('pointerdown', () => sound.wake(), true);
addEventListener('keydown', (event) => {
  sound.wake();
  if (!playing() || event.ctrlKey || event.metaKey || event.altKey) return;
  const note = '12345'.indexOf(event.key);
  if (note >= 0 && event.key.length === 1) {
    if (!event.repeat) hum(note as Note);
  } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    if (!event.repeat) press(event.key, event.key === 'ArrowDown' ? 1 : -1);
  } else if (event.key === ' ' && !(event.target instanceof HTMLButtonElement || event.target instanceof HTMLAnchorElement)) {
    event.preventDefault();
    if (!event.repeat && lake.fight) press('space', 'reel');
  }
});
addEventListener('keyup', (event) => {
  release(event.key === ' ' ? 'space' : event.key);
});
addEventListener('blur', letGo);
let drag: { pointer: number; y: number } | null = null;
view.addEventListener('pointerdown', (event) => {
  if (!playing() || event.button || drag) return;
  drag = { pointer: event.pointerId, y: event.clientY };
  view.setPointerCapture(event.pointerId);
  if (lake.fight) press('water', 'reel');
});
view.addEventListener('pointermove', (event) => {
  if (event.pointerId !== drag?.pointer) return;
  // The water goes with the finger, as it would on any other page.
  if (!lake.fight) lake.pay((drag.y - event.clientY) / scale);
  drag.y = event.clientY;
});
for (const kind of ['pointerup', 'pointercancel'] as const)
  view.addEventListener(kind, (event) => {
    if (event.pointerId !== drag?.pointer) return;
    drag = null;
    release('water');
  });
view.addEventListener('wheel', (event) => {
  event.preventDefault();
  if (playing()) lake.pay((event.deltaY * (event.deltaMode === 1 ? 20 : 1)) / 70);
}, { passive: false });

button('sound').addEventListener('click', () => {
  sound.set(!sound.on);
  save(SOUND_AS, sound.on ? 'on' : 'off');
  button('sound').setAttribute('aria-pressed', String(sound.on));
});
button('go').addEventListener('click', toLake);

// ---- Drawing it

let [width, height, sharp, scale] = [1, 1, 1, 60];
let most = 1.6;
let texture: CanvasPattern | null = null;
/** How much of the bottom of the screen has got buttons on it. */
let low = 150;
function measure(): void {
  [width, height] = [innerWidth, innerHeight];
  sharp = Math.min(most, devicePixelRatio || 1);
  [view.width, view.height] = [Math.round(width * sharp), Math.round(height * sharp)];
  scale = Math.max(30, Math.min(height / 13.5, width / 5.6));
  lake.wide = Math.min(7.5, Math.max(2, width / scale / 2 - 0.4));
  low = stage === 'church' ? service.offsetHeight : stage === 'lake' ? 110 : 0;
  texture ??= pen.createPattern(grain(), 'repeat');
}
let [slow, frames] = [0, 0];
/** Fewer dots, if it can't keep up. */
function keepUp(seconds: number): void {
  if (++frames < 40) return;
  slow = seconds > 0.034 ? slow + 1 : Math.max(0, slow - 1);
  if (slow < 14 || most <= 0.5) return;
  most = Math.max(0.5, Math.min(most, devicePixelRatio || 1) * 0.72);
  slow = 0;
  measure();
}

let camera = 0;
function drawTheLake(seconds: number): void {
  const [wide, high] = [width / scale / 2, height / scale / 2];
  // The hook's in the middle of what isn't covered by buttons, and the sky's only there near the top.
  const middle = (height - low) / 2 + 20;
  const want = Math.max(lake.hook + (height / 2 - middle) / scale, high - (stage === 'title' ? high * 1.45 : 3.6));
  camera = calm.matches ? want : camera + (want - camera) * Math.min(1, seconds * 6);
  const shimmer = calm.matches ? 0 : time;
  pen.save();
  pen.translate(width / 2, height / 2 - camera * scale);
  pen.scale(scale, scale);
  drawLake(pen, { wide, high, at: camera, time: shimmer });
  for (const { id, depth: at } of lake.relics) {
    if (Math.abs(at - camera) > high + 1 || at > lake.line + 1) continue;
    pen.save();
    pen.translate(0.15, at + 0.25);
    pen.scale(0.7, 0.7);
    drawRelic(pen, id, shimmer);
    pen.restore();
  }
  const { fight, hook } = lake;
  const shiver = fight && !calm.matches ? Math.sin(time * 60) * fight.strain * 0.05 : 0;
  wire(pen, [[0, -1.9], [shiver, (hook - 1.9) / 2], [0, hook - 0.32]], fight && fight.strain > 0.6 ? '#ff5a4d' : '#fff8df', 0.045);
  for (const each of lake.swimmers) {
    const { fish, mood } = each;
    if (Math.abs(each.y - camera) > high + 1.5) continue;
    pen.save();
    if (mood === 'hooked') {
      pen.translate(each.x, hook + fish.look.long * 0.5);
      pen.rotate(-Math.PI / 2 + Math.sin(time * (lake.warned ? 14 : 3)) * (lake.warned ? 0.3 : 0.08));
    } else {
      pen.translate(each.x, each.y);
      pen.scale(each.way, 1);
    }
    if (mood === 'sulking') pen.globalAlpha = 0.55;
    drawFish(pen, fish.look, { time: time + fish.depth, mouth: Math.max(0, 1 - each.mouth / 0.38), flare: mood === 'hooked' && lake.warned ? 1 : 0 });
    pen.restore();
  }
  if (!fight) {
    // The lamp, and the hook under it.
    pane(pen, [[-0.14, hook - 0.32], [0.14, hook - 0.32], [0.18, hook], [-0.18, hook]], '#ffe58a', 0.05);
    wire(pen, [[0, hook], [0, hook + 0.24], [0.07, hook + 0.34], [0.17, hook + 0.29], [0.17, hook + 0.18]], '#ffc83d', 0.06);
  }
  pen.restore();
  const y = height / 2 + (hook - camera) * scale;
  if (stage === 'lake') drawGloom(pen, width, height, width / 2, y, Math.max(width, height) * 0.75, camera);
  pen.save();
  pen.translate(width / 2, height / 2 - camera * scale);
  for (const { note, x, y: from, age } of floats) {
    pen.save();
    pen.globalAlpha = Math.min(1, (2.4 - age) * 1.6);
    pen.translate((x + Math.sin(age * 3 + x) * 0.12) * scale, (from - 0.35 - age * 0.55) * scale);
    if (note === null) {
      roundPane(pen, 0, 0, 13, '#d3322f', 3);
      wire(pen, [[-5, -5], [5, 5]], '#fff', 3.5);
      wire(pen, [[5, -5], [-5, 5]], '#fff', 3.5);
    } else drawNote(pen, note, 17);
    pen.restore();
  }
  pen.restore();
}

let clicks = 0;
let hummedIs = '';
/** What was said at the end of the line. */
let ended = '';
function dashboard(seconds: number): void {
  // Nothing's left up once it's no longer true.
  const singer = tuneIs ? lake.swimmers.find(({ fish }) => fish.id === tuneIs) : undefined;
  if (tuneIs && (!singer || !lake.hears(singer))) {
    showTune(null);
    if (cross) {
      hold = 0;
      say('');
    }
  }
  if (ended && lake.hook < lake.line - 1) {
    if (says.textContent === ended) {
      hold = 0;
      say('');
    }
    ended = '';
  }
  setText(depth, `${Math.round(lake.hook)} m`);
  const now = lake.humming.join('');
  if (now !== hummedIs) {
    hummedIs = now;
    hummed.replaceChildren(...chips(lake.humming));
  }
  const { fight } = lake;
  if (!fight) return;
  setText(find('#pull'), lake.warned ? 'Let go!' : 'Reel it in');
  reel.toggleAttribute('data-pull', lake.warned);
  reel.classList.toggle('tight', fight.strain > 0.6);
  find<HTMLElement>('#strain').style.transform = `scaleX(${fight.strain.toFixed(3)})`;
  if (!lake.reeling) return;
  clicks += seconds * (lake.warned ? 7 : 15);
  if (clicks > 1) {
    clicks = 0;
    sound.click(fight.strain);
  }
}
let before = 0;
function frame(now: number): void {
  requestAnimationFrame(frame);
  const real = (now - before) / 1000;
  before = now;
  const seconds = Math.min(0.1, real);
  if (real < 0.5) keepUp(real);
  time += seconds;
  pen.setTransform(sharp, 0, 0, sharp, 0, 0);
  if (stage === 'church' && singing) {
    perform(singing, seconds);
    const { beat, over, notes } = singing;
    const on = over ? undefined : notes.find(({ at, long }) => beat >= at && beat < at + long);
    const wide = on ? Math.min(1, (beat - on.at) * 5) * Math.min(1, 0.35 + (on.at + on.long - beat) * 2.5) : 0;
    const mouths = Object.fromEntries(PARTS.map((part) => [part, inPart(part) ? wide : 0])) as Record<Part, number>;
    drawInside(pen, width, height, service.offsetHeight, { choir: book.choir, relics: book.relics, time: calm.matches ? 0 : time, beat: calm.matches ? 0 : Math.max(0, beat), mouths });
  } else {
    if (playing()) {
      if (hold > 0 && (hold -= seconds) <= 0) {
        hold = 0;
        say('');
      }
      // In steps short enough that nothing's swum past.
      for (let left = seconds; left > 0 && playing(); left -= 1 / 30) {
        lake.tick(Math.min(left, 1 / 30));
        const said = lake.said;
        lake.said = [];
        said.forEach(heard);
      }
      dashboard(seconds);
    } else if (stage === 'title') lake.hook = 1.5;
    if (!card.open && !bookBox.open) for (const each of floats) each.age += seconds;
    floats = floats.filter(({ age }) => age < 2.4);
    drawTheLake(seconds);
  }
  if (texture) {
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.fillStyle = texture;
    pen.fillRect(0, 0, view.width, view.height);
  }
}

sound.on = load(SOUND_AS) !== 'off';
button('sound').setAttribute('aria-pressed', String(sound.on));
setText(button('go'), book.choir.length ? 'Back out on the ice' : 'Cut a hole in the ice');
count();
addEventListener('resize', measure);
document.addEventListener('visibilitychange', () => {
  sound.hush(document.hidden);
  if (document.hidden) letGo();
});
measure();
requestAnimationFrame((now) => {
  before = now;
  frame(now);
});
