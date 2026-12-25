import { Bowl, DEEP, FOODS, HAND, RIM, sizeOf } from './bowl';
import { drawBowl, drawDog, drawFood, drawGlove, drawSinger, plank, type Pen } from './clay';
import { EVERY, GONE, marksFor, Night, QUICK, SPILLS, starsIn, STEP, TIDY, type Guest, type Happened } from './night';
import { NIGHTS, VERSES, type Singer } from './singers';
import { Sound } from './sound';
import { goesOn, NIGHTS_AS, readDiary, SOUND_AS, tonight, wrote } from './store';

const find = <T extends Element>(selector: string): T => document.querySelector<T>(selector)!;
const button = (id: string): HTMLButtonElement => find<HTMLButtonElement>(`#${id}`);
const box = (id: string): HTMLElement => find<HTMLElement>(`#${id}`);
const view = find<HTMLCanvasElement>('#view');
const pen = view.getContext('2d')!;
const body = document.body;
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
    // They'll have gone, all the same.
  }
}
let diary = readDiary(load(NIGHTS_AS));
let night = new Night(0);
let stage: 'title' | 'play' | 'card' = 'title';
let time = 0;
/** Where the glove is, and which way the arrow keys are taking it. */
let aim = 0;
const held = new Set<string>();
/** Seconds since they last began a bar. */
let sung = 9;
let jolt = 0;
let eating = 0;
/** Seconds until the card comes up. */
let curtain = 0;
interface Going {
  readonly singer: Singer;
  readonly spot: number;
  readonly food: number;
  readonly x: number;
  readonly y: number;
  age: number;
}
let going: Going[] = [];
let puffs: { x: number; y: number; size: number; age: number; loud: boolean }[] = [];
const came = new Map<number, number>();

const setText = (element: Element, words: string): void => {
  if (element.textContent !== words) element.textContent = words;
};

// ---- Where everything is

let [width, height, sharp] = [1, 1, 1];
/** The bowl's middle and rim, and pixels to a bowl metre. */
let bowlAt = { x: 0, y: 0, scale: 30 };
let door = { x: 0, y: 0, wide: 1, high: 1 };
let sprites = new Map<string, { canvas: HTMLCanvasElement; x: number; y: number; wide: number; high: number }>();
let room: HTMLCanvasElement | null = null;
/** Three across and two deep. The ones at the front stand lower. */
const spotAt = (spot: number) => {
  const [cell, row] = [door.wide / 3, door.high / 2];
  return { x: door.x + ((spot % 3) + 0.5) * cell, y: door.y + (Math.floor(spot / 3) + 1) * row, cell, row, foot: door.y + (spot < 3 ? 1.32 : 2) * row };
};
function place(element: HTMLElement, x: number, y: number, wide: number, high?: number): void {
  Object.assign(element.style, { left: `${x}px`, top: `${y}px`, width: `${wide}px`, height: high === undefined ? '' : `${high}px` });
}
function measure(): void {
  [width, height] = [innerWidth, innerHeight];
  sharp = Math.min(2, devicePixelRatio || 1, 2400 / Math.max(width, height));
  [view.width, view.height] = [Math.round(width * sharp), Math.round(height * sharp)];
  const wide = width > height * 1.05;
  const short = height < 480;
  const song = short ? 98 : 92;
  const head = short ? 6 : 62;
  let kitchen: { x: number; y: number; wide: number; high: number };
  if (wide) {
    const half = Math.round(width * (short ? 0.5 : 0.52));
    kitchen = { x: short ? 70 : 0, y: short ? 0 : 6, wide: half - (short ? 70 : 0), high: height };
    const across = Math.min(width - half - 28, (height - head - song - 40) * (short ? 1.7 : 1.15), 640);
    const high = Math.min(height - (short ? 12 : 30) - song - 22, across * 0.95);
    door = { x: half + (width - half - across) / 2, y: Math.max(short ? 12 : 26, (height - song - 22 - high) / 2), wide: across, high };
    place(box('song'), door.x, door.y + door.high + 16, door.wide, song);
  } else {
    const high = Math.max(130, Math.min(height * 0.29, width * 0.72));
    door = { x: 14, y: head, wide: width - 28, high };
    place(box('song'), 14, head + high + 9, width - 28, song);
    const top = head + high + song + 12;
    kitchen = { x: 0, y: top, wide: width, high: height - top };
  }
  const tall = DEEP - HAND + 4.6;
  const scale = Math.min(kitchen.high / tall, (kitchen.wide - 8) / (RIM * 2 + 2.2), 52);
  bowlAt = { x: kitchen.x + kitchen.wide / 2, y: kitchen.y + kitchen.high - (DEEP + 1.45) * scale, scale };
  place(box('bowl'), kitchen.x, kitchen.y, kitchen.wide, kitchen.high);
  box('step').style.setProperty('--want', `${Math.round(Math.min(58, spotAt(0).cell * 0.42, spotAt(0).row * 0.52))}px`);
  const side = kitchen.x + 8;
  // Room for two lines, as most screens need them.
  place(box('floor'), side, height - 44, Math.max(84, bowlAt.x - (RIM - 0.6) * scale - side), 38);
  place(button('stir'), short ? 4 : kitchen.x + kitchen.wide - 92, height - (short ? 54 : 62), 84);
  sprites = new Map();
  room = null;
  paintWants();
  for (const each of box('step').children) putAt(each as HTMLElement);
}
function sprite(key: string, scale: number, [left, top, right, bottom]: readonly [number, number, number, number], draw: (to: Pen) => void) {
  let known = sprites.get(key);
  if (!known) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.ceil((right - left) * scale * sharp));
    canvas.height = Math.max(1, Math.ceil((bottom - top) * scale * sharp));
    // Without a graphics card to go back and forth to, the soft shading's much quicker.
    const to = canvas.getContext('2d', { willReadFrequently: true })!;
    to.scale(scale * sharp, scale * sharp);
    to.translate(-left, -top);
    draw(to);
    known = { canvas, x: left * scale, y: top * scale, wide: (right - left) * scale, high: (bottom - top) * scale };
    sprites.set(key, known);
  }
  return known;
}
function stamp(each: ReturnType<typeof sprite>): void {
  pen.drawImage(each.canvas, each.x, each.y, each.wide, each.high);
}
/** Which of the models is in front of the camera. There are three of everything, and it's shot in twos. */
const take = (off = 0): number => (calm.matches ? 0 : Math.floor(time * 6 + off) % 3);

// ---- The night

function begin(which: number): void {
  sound.stop();
  night = new Night(which);
  [stage, aim, sung, jolt, eating, curtain] = ['play', 0, 9, 0, 0, 0];
  body.dataset.stage = stage;
  box('play').inert = false;
  missing = null;
  [going, puffs] = [[], []];
  held.clear();
  came.clear();
  box('step').replaceChildren();
  box('title').hidden = box('card').hidden = true;
  setText(box('lyric'), NIGHTS[which]?.name ?? 'Twelfth Night, or thereabouts');
  setText(box('says'), NIGHTS[which]?.note ?? 'They’ve told all their friends. See how many you can feed.');
  box('bowl').focus({ preventScroll: true });
  shownAt = performance.now();
  heed();
  counts();
}
function heed(): void {
  for (const each of night.said.splice(0)) happen(each);
}
/** How long somebody's words are left up before anybody else gets a go. */
let hold = 0;
/** Who's just been told there isn't any. */
let missing: Guest | null = null;
function say(words: string, seconds: number): void {
  missing = null;
  setText(box('says'), words);
  hold = seconds;
}
function speak(singer: Singer, words: string): void {
  say(`${singer.name}: “${words}”`, 2.2);
}
function happen(each: Happened): void {
  switch (each.kind) {
    case 'arrive':
      came.set(each.guest.key, 0);
      welcome(each.guest);
      if (time - began < 0.3) break;
      sound.arrive();
      if (!hold) speak(each.guest.singer, each.guest.singer.hello);
      break;
    case 'changed':
      relabel(each.guest);
      paintWants();
      if (!hold) speak(each.guest.singer, `No, ${FOODS[each.guest.want]!.a}.`);
      break;
    case 'served': {
      const { singer, spot, want, key } = each.guest;
      going.push({ singer, spot, food: want, x: each.x, y: each.y, age: 0 });
      const gone = box('step').querySelector<HTMLElement>(`[data-key="${key}"]`);
      const had = gone === document.activeElement;
      gone?.remove();
      if (had) box('bowl').focus({ preventScroll: true });
      sound.served();
      speak(singer, singer.thanks);
      if (night.endless && night.served > diary.most) {
        diary = { ...diary, most: night.served };
        save(NIGHTS_AS, JSON.stringify(diary));
      }
      break;
    }
    case 'bar':
      sung = 0;
      sound.bar(each.verse, each.bar, night.guests.map(({ singer }) => singer));
      setText(box('lyric'), VERSES[each.verse]![each.bar]!);
      break;
    case 'slide':
      sound.shake(4);
      jolt = 0.5;
      break;
    case 'shake':
      sound.shake(each.hard);
      jolt = 0.35 + each.hard * 0.09;
      break;
    case 'land':
      sound.land(each.what, each.hard);
      break;
    case 'merge':
      if (each.made === FOODS.length - 1) {
        sound.pudding();
        say('It’s a figgy pudding!', 3);
      } else sound.merge(each.made);
      puffs.push({ x: each.x, y: each.y, size: FOODS[each.made]!.size, age: 0, loud: each.made > 5 });
      break;
    case 'both':
      sound.pudding();
      puffs.push({ x: each.x, y: each.y, size: 4, age: 0, loud: true });
      say('Two figgy puddings! There’s nothing bigger, so they’ve gone off with a bang.', 3);
      break;
    case 'spill':
      sound.spill();
      eating = 1.3;
      break;
    case 'won':
    case 'lost':
      curtain = each.kind === 'won' ? 1.7 : 1.9;
      if (each.kind === 'lost') sound.lost();
      if (each.kind === 'won') {
        diary = wrote(diary, night.which, marksFor(night));
        save(NIGHTS_AS, JSON.stringify(diary));
      }
  }
}
let began = 0;
function counts(): void {
  const { toCome, served, spilled, stirs } = night;
  setText(box('tocome'), toCome === null ? `${served} fed` : toCome ? `${toCome} more coming` : 'That’s everybody');
  setText(box('floor'), spilled ? `The dog’s had ${spilled} of ${SPILLS}` : '');
  setText(button('stir'), stirs ? `Stir: ${stirs}` : 'No stirs');
  [...box('bars').children].forEach((each, i) => each.classList.toggle('sung', i < (night.bar || (sung < 0.9 && night.verses ? 8 : 0))));
  button('stir').disabled = !stirs || !!night.over;
  for (const guest of night.guests) {
    const each = box('step').querySelector(`[data-key="${guest.key}"]`);
    const has = night.canServe(guest);
    if (!each || each.classList.contains('has') === has) continue;
    each.classList.toggle('has', has);
    relabel(guest);
  }
  if (missing && night.canServe(missing)) {
    missing = null;
    setText(box('says'), '');
  }
}
function putAt(each: HTMLElement): void {
  const { x, y, cell, row } = spotAt(Number(each.dataset.spot));
  place(each, x - cell / 2 + 2, y - row + 1, cell - 4, row - 2);
  // The ones at the back stand a bit lower than their half of the door.
  each.style.setProperty('--drop', `${Number(each.dataset.spot) < 3 ? Math.round(row * 0.18) : 0}px`);
}
function welcome(guest: Guest): void {
  const each = document.createElement('button');
  each.type = 'button';
  each.dataset.key = String(guest.key);
  each.dataset.spot = String(guest.spot);
  const [picture, number] = [document.createElement('canvas'), document.createElement('kbd')];
  number.textContent = String(guest.spot + 1);
  number.setAttribute('aria-hidden', 'true');
  each.append(picture, number);
  each.addEventListener('click', (event) => {
    // A second tap that was meant for whoever was here before.
    if (!event.detail || (came.get(guest.key) ?? 9) > 0.35) serve(guest);
    // So the space bar goes on dropping things for anybody using it with a mouse.
    if (event.detail) box('bowl').focus({ preventScroll: true });
  });
  putAt(each);
  // In the order they're standing, for anybody going through them with a keyboard.
  const after = [...box('step').children].find((other) => Number((other as HTMLElement).dataset.spot) > guest.spot);
  box('step').insertBefore(each, after ?? null);
  relabel(guest);
  paintWants();
}
function relabel(guest: Guest): void {
  const { key, singer, want } = guest;
  const has = night.canServe(guest);
  box('step').querySelector(`[data-key="${key}"]`)?.setAttribute('aria-label', `Give ${singer.name} ${FOODS[want]!.a}${has ? '' : ', once there is one'}`);
}
function paintWants(): void {
  for (const guest of night.guests) {
    const canvas = box('step').querySelector<HTMLCanvasElement>(`[data-key="${guest.key}"] canvas`);
    if (!canvas) continue;
    canvas.width = canvas.height = 116;
    const to = canvas.getContext('2d', { willReadFrequently: true })!;
    to.translate(58, 59);
    const size = 27 + guest.want * 2.2;
    to.scale(size, size);
    drawFood(to, guest.want);
  }
}
function serve(guest: Guest): void {
  if (stage !== 'play' || night.over) return;
  if (!night.serve(guest)) {
    setText(box('says'), `There isn’t ${FOODS[guest.want]!.a} in the bowl yet.${guest.want ? ` Two ${plural(guest.want - 1)} would do it.` : ''}`);
    missing = guest;
    hold = 2.2;
    return;
  }
  heed();
  counts();
}
const plural = (what: number): string => FOODS[what]!.name.replace(/y$/, 'ie') + 's';
function stir(): void {
  if (stage !== 'play' || !night.stir()) return;
  jolt = 0.7;
  sound.shake(5);
  if (!night.stirs && document.activeElement === button('stir')) box('bowl').focus({ preventScroll: true });
  counts();
}
function drop(): void {
  if (stage !== 'play' || performance.now() - shownAt < 300) return;
  if (!night.drop(aim)) return;
  heed();
  counts();
}

// ---- Boards

let shownAt = 0;
const tooSoon = (): boolean => performance.now() - shownAt < 350;
function openTitle(): void {
  stage = 'title';
  body.dataset.stage = stage;
  sound.stop();
  shownAt = performance.now();
  box('card').hidden = true;
  box('title').hidden = false;
  const next = tonight(diary);
  setText(button('go'), next === EVERY ? 'Answer the door' : next ? `Answer the door, ${NIGHTS[next]!.name}` : 'Answer the door');
  box('nights').replaceChildren(
    ...NIGHTS.map(({ name }, i) => {
      const [item, each, stars] = [document.createElement('li'), document.createElement('button'), document.createElement('span')];
      const many = starsIn(diary.nights[i]!);
      each.type = 'button';
      each.append(name);
      stars.className = 'stars';
      stars.textContent = '★'.repeat(many) + '☆'.repeat(3 - many);
      stars.setAttribute('aria-hidden', 'true');
      each.append(stars);
      each.setAttribute('aria-label', `${name}, ${many} of 3 stars`);
      each.addEventListener('click', () => !tooSoon() && start(i));
      item.append(each);
      return item;
    }),
  );
  setText(button('every'), !goesOn(diary) ? 'And every night after, once Christmas Eve’s done' : diary.most ? `Every night after: ${diary.most} fed` : 'And every night after');
  button('every').disabled = !goesOn(diary);
}
function start(which: number): void {
  sound.wake();
  began = time;
  begin(which);
}
const WON = [
  'You shut the door. You can hear them doing next door’s.',
  'That’s them gone. Pip’s come back twice to swap his.',
  'It’s quiet, apart from a trombone, a long way off.',
  'Big Ron says it was lovely. So does everyone within two miles.',
  'They’ve left the drum. They’ll be back for the drum.',
  'The Major had two helpings, shook your hand, and wept a bit. “They always say there’s none left,” he said. The snow’s settling, the dog’s asleep, and there’s nobody on the step. It’s nearly a pity.',
];
function openCard(): void {
  stage = 'card';
  box('play').inert = true;
  shownAt = performance.now();
  held.clear();
  const { over, which, served, verses, spilled } = night;
  const won = over === 'won';
  const marks = marksFor(night);
  setText(box('how'), won ? 'They’ve gone!' : night.endless ? `You fed ${served}` : 'The dog’s full');
  setText(box('words'), won ? WON[which]! : night.endless ? (!served ? 'Nobody got any. They’re still out there, and they’re still hopeful.' : served >= diary.most ? 'That’s the most you’ve ever done. There are still some out there, and they’re still singing.' : `The most you’ve done is ${diary.most}. They’re still out there.`) : 'That’s three things on the floor, and he’s had the lot. The singers say they don’t mind waiting while you start again.');
  const quick = NIGHTS[which]?.verses ?? 0;
  const line = (mark: number, words: string) => {
    const item = document.createElement('li');
    item.classList.toggle('not', !(marks & mark));
    item.textContent = words;
    return item;
  };
  box('marks').replaceChildren(...(won ? [line(GONE, 'Everybody got some'), line(TIDY, spilled ? `Nothing for the dog (he had ${spilled})` : 'Nothing for the dog'), line(QUICK, `Gone in ${quick} verses (${verses > quick ? `it took ${verses}` : verses < quick ? `only ${verses}!` : 'just'})`)] : []));
  const next = button('next');
  setText(next, !won ? 'Have another go' : which + 1 < EVERY ? `Next: ${NIGHTS[which + 1]!.name}` : 'And every night after');
  setText(button('again'), won ? 'That night again' : 'All the nights');
  box('card').hidden = false;
  box('how').focus({ preventScroll: true });
}
button('next').addEventListener('click', () => !tooSoon() && start(night.over === 'won' ? night.which + 1 : night.which));
button('again').addEventListener('click', () => {
  if (tooSoon()) return;
  if (night.over === 'won') start(night.which);
  else {
    openTitle();
    button('go').focus({ preventScroll: true });
  }
});
button('go').addEventListener('click', () => !tooSoon() && start(tonight(diary)));
button('every').addEventListener('click', () => !tooSoon() && start(EVERY));
button('calendar').addEventListener('click', () => {
  openTitle();
  button('go').focus({ preventScroll: true });
});
button('stir').addEventListener('click', (event) => {
  stir();
  // Whoever's got a mouse in one hand may well have the other on the space bar.
  if (event.detail) box('bowl').focus({ preventScroll: true });
});
button('sound').addEventListener('click', () => {
  sound.set(!sound.on);
  save(SOUND_AS, sound.on ? 'on' : 'off');
  button('sound').setAttribute('aria-pressed', String(sound.on));
});

// ---- Hands

addEventListener('pointerdown', () => sound.wake(), true);
const aimAt = (event: PointerEvent): void => {
  const reach = Bowl.reach(night.next);
  aim = Math.max(-reach, Math.min(reach, (event.clientX - bowlAt.x) / bowlAt.scale));
};
let finger: number | null = null;
box('bowl').addEventListener('pointerdown', (event) => {
  if (event.button || finger !== null) return;
  finger = event.pointerId;
  box('bowl').setPointerCapture(finger);
  aimAt(event);
});
box('bowl').addEventListener('pointermove', (event) => {
  if (finger === null || event.pointerId === finger) aimAt(event);
});
box('bowl').addEventListener('pointerup', (event) => {
  if (event.pointerId !== finger) return;
  finger = null;
  aimAt(event);
  drop();
});
box('bowl').addEventListener('pointercancel', (event) => {
  if (event.pointerId === finger) finger = null;
});
addEventListener('keydown', (event) => {
  sound.wake();
  if (stage !== 'play' || event.ctrlKey || event.metaKey || event.altKey) return;
  const spot = '123456'.indexOf(event.key);
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    held.add(event.key);
  } else if (spot >= 0 && spot < STEP && event.key.length === 1) {
    const guest = night.guests.find((each) => each.spot === spot);
    if (guest && !event.repeat) serve(guest);
  } else if (event.key.toLowerCase() === 's') {
    if (!event.repeat) stir();
  } else if (event.key === 'ArrowDown' || ((event.key === ' ' || event.key === 'Enter') && !(event.target as Element).closest('button, a'))) {
    event.preventDefault();
    if (!event.repeat) drop();
  }
});
addEventListener('keyup', (event) => held.delete(event.key));
addEventListener('blur', () => held.clear());

// ---- Drawing it

/** The parts that never move. */
function build(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [view.width, view.height];
  const to = canvas.getContext('2d', { willReadFrequently: true })!;
  to.scale(sharp, sharp);
  to.fillStyle = '#e6a63c';
  to.fillRect(0, 0, width, height);
  // Tiles, each pressed on by hand.
  const tile = Math.max(46, Math.min(width, height) / 9);
  for (let row = 0; row * tile < height; row++) for (let i = 0; i * tile < width; i++) plank(to, i * tile + 2, row * tile + 2, tile - 4, tile - 4, (row + i) % 2 ? '#efb64e' : '#e9aa41', row * 31 + i, tile * 0.5);
  const table = bowlAt.y + (DEEP + 0.75) * bowlAt.scale;
  plank(to, -20, table, width + 40, height - table + 40, '#b9743f', 4, 60);
  const { x, y, wide, high } = door;
  const frame = Math.max(9, wide * 0.032);
  plank(to, x - frame, y - frame, wide + frame * 2, high + frame * 2, '#8c4a2c', 7, frame * 2);
  to.save();
  to.beginPath();
  to.rect(x, y, wide, high);
  to.clip();
  const sky = to.createLinearGradient(0, y, 0, y + high);
  sky.addColorStop(0, '#1b2350');
  sky.addColorStop(1, '#46548f');
  to.fillStyle = sky;
  to.fillRect(x, y, wide, high);
  for (let i = 0; i < 5; i++) {
    const [hx, size] = [x + (i + 0.3) * wide * 0.21, wide * (0.1 + (i % 3) * 0.02)];
    plank(to, hx, y + high * 0.5 - size * 1.5, size * 1.5, size * 2.6, '#2e3a70', i + 3, size * 0.5);
    plank(to, hx + size * 0.5, y + high * 0.5 - size, size * 0.42, size * 0.5, '#ffd45c', i + 5, size * 0.3);
  }
  plank(to, x - 20, y + high * 0.46, wide + 40, high, '#dfeaf7', 9, 40);
  to.restore();
  return canvas;
}
function drawStep(): void {
  const { cell, row } = spotAt(0);
  // Tall ones in hats are about three and a half high.
  const scale = Math.min(row / 2.75, cell / 1.8);
  pen.save();
  pen.beginPath();
  pen.rect(door.x, door.y, door.wide, door.high);
  pen.clip();
  const bar = 0.57;
  /** Open and shut with the notes, more or less. */
  const mouthOf = (off: number) => (sung > bar || calm.matches ? (sung < bar ? 0.5 : 0) : Math.floor((sung + off * 0.03) * 10) % 2 ? 0.5 : 1);
  const person = (singer: Singer, spot: number, mouth: number, happy: boolean, dx: number, dy: number, off: number) => {
    const { x, foot: y } = spotAt(spot);
    const boil = take(off) % 2;
    pen.save();
    pen.translate(x + dx - cell * 0.06, y + dy + scale * 0.1);
    const lean = calm.matches ? 0 : Math.round(Math.sin(time * 2.4 + off) * 3) / 3;
    pen.rotate(lean * 0.03);
    stamp(sprite(`${singer.id} ${mouth} ${boil} ${happy}`, scale, [-1.35, -4.1, 1.75, 0.4], (to) => drawSinger(to, singer.look, mouth, boil + 3, happy)));
    pen.restore();
  };
  for (const front of [0, 1]) {
    for (const { singer, spot, age } of going) {
      if (Math.floor(spot / 3) !== front || age > 1.6) continue;
      const off = Math.max(0, age - 0.75);
      person(singer, spot, 0, age > 0.4, off * off * door.wide * 1.6, -Math.abs(Math.sin(off * 14)) * 5, spot);
    }
    for (const { singer, spot, key } of night.guests) {
      if (Math.floor(spot / 3) !== front) continue;
      const age = came.get(key) ?? 9;
      person(singer, spot, night.over ? 0 : mouthOf(spot), false, 0, calm.matches ? 0 : Math.max(0, 0.35 - age) ** 2 * scale * 26, spot);
    }
  }
  // It's snowing, a pinch at a time.
  pen.fillStyle = '#ffffff';
  for (let i = 0; i < 34; i++) {
    const [fx, speed] = [(i * 0.6180339) % 1, 0.05 + ((i * 7) % 5) * 0.016];
    const fy = (i * 0.37 + (calm.matches ? 0 : Math.floor(time * 12) / 12) * speed) % 1;
    pen.beginPath();
    pen.arc(door.x + ((fx + Math.sin(fy * 9 + i) * 0.02 + 1) % 1) * door.wide, door.y + fy * door.high, 1.4 + (i % 3) * 0.9, 0, 7);
    pen.fill();
  }
  pen.restore();
}
function drawKitchen(): void {
  const { x, y, scale } = bowlAt;
  const shaking = calm.matches ? 0 : jolt;
  pen.save();
  pen.translate(x + Math.sin(time * 47) * shaking * scale * 0.12, y - Math.abs(Math.sin(time * 31)) * shaking * scale * 0.3);
  const edges = [-RIM - 1.2, -0.6, RIM + 1.2, DEEP + 1.4] as const;
  // The dog, where he can see. There's not always room for all of him.
  const seed = take(1);
  const mouth = calm.matches ? (eating > 0 ? 0.6 : 0) : eating > 0 ? Math.floor(eating * 9) % 2 : 0;
  pen.save();
  pen.translate(-(RIM + 1.75) * scale, (DEEP + 1.1) * scale);
  stamp(sprite(`dog ${night.spilled} ${mouth} ${seed}`, scale * 1.15, [-1.4, -2.5, 1.4, 0.3], (to) => drawDog(to, night.spilled, mouth, seed + 1)));
  pen.restore();
  stamp(sprite('bowl back', scale, edges, (to) => drawBowl(to, true)));
  // In front of the bowl once it's over the edge, and inside until then.
  const food = (kind: number, fx: number, fy: number, size: number, angle: number, squash = 0, off = 0) => {
    pen.save();
    pen.translate(fx * scale, fy * scale);
    if (squash > 0.02) pen.scale(1 + squash * 0.16, 1 - squash * 0.18);
    pen.rotate(angle);
    pen.scale(size / FOODS[kind]!.size, size / FOODS[kind]!.size);
    stamp(sprite(`${kind} ${take(off)}`, FOODS[kind]!.size * scale, [-1.13, -1.13, 1.13, 1.13], (to) => drawFood(to, kind, take(off))));
    pen.restore();
  };
  for (const each of night.bowl.lumps) food(each.kind, each.x, each.y, sizeOf(each), each.angle, each.squash, each.key);
  stamp(sprite('bowl front', scale, edges, (to) => drawBowl(to, false)));
  for (const { x: px, y: py, size, age, loud } of puffs) {
    pen.strokeStyle = `rgba(255,255,255,${Math.max(0, 0.9 - age * 2.4)})`;
    pen.lineWidth = scale * 0.12;
    pen.lineCap = 'round';
    for (let i = 0; i < (loud ? 14 : 8); i++) {
      const turn = (i / (loud ? 14 : 8)) * Math.PI * 2 + px;
      const [near, far] = [size + age * 2.4, size + 0.35 + age * (loud ? 5.5 : 3.6)];
      pen.beginPath();
      pen.moveTo((px + Math.cos(turn) * near) * scale, (py + Math.sin(turn) * near) * scale);
      pen.lineTo((px + Math.cos(turn) * far) * scale, (py + Math.sin(turn) * far) * scale);
      pen.stroke();
    }
  }
  if (stage === 'play' && !night.over) {
    const { next, after } = night;
    const size = FOODS[next]!.size;
    pen.fillStyle = 'rgba(90,50,40,.28)';
    for (let dot = HAND + size + 0.5; dot < DEEP - 0.8; dot += 0.62) {
      if (night.bowl.lumps.some((each) => each.age > 0.4 && Math.hypot(each.x - aim, each.y - dot) < sizeOf(each) + 0.1)) break;
      pen.beginPath();
      pen.arc(aim * scale, dot * scale, scale * 0.07, 0, 7);
      pen.fill();
    }
    if (night.ready) food(next, aim, HAND, size, 0);
    pen.save();
    pen.translate(aim * scale, HAND * scale);
    stamp(sprite(`glove ${next} ${seed}`, scale, [-1.2, -size - 2.7, 1.2, 0.4 - size + 0.3], (to) => drawGlove(to, size, seed + 2)));
    pen.restore();
    // What's after it, out of the way.
    pen.fillStyle = 'rgba(255,244,221,.75)';
    pen.beginPath();
    pen.arc((RIM + 0.1) * scale, (HAND - 0.4) * scale, scale * 1.28, 0, 7);
    pen.fill();
    pen.save();
    pen.translate((RIM + 0.1) * scale, (HAND - 0.4) * scale);
    pen.scale(0.85, 0.85);
    pen.translate(-(RIM + 0.1) * scale, -(HAND - 0.4) * scale);
    food(after, RIM + 0.1, HAND - 0.4, FOODS[after]!.size, 0);
    pen.restore();
  }
  pen.restore();
  // Whatever's on its way to the door goes over everything.
  for (const { food: kind, spot, x: fx, y: fy, age } of going) {
    if (age > 0.45) continue;
    const to = spotAt(spot);
    const far = calm.matches ? 1 : age / 0.45;
    const [sx, sy] = [x + fx * scale, y + fy * scale];
    const size = FOODS[kind]!.size * scale;
    pen.save();
    pen.translate(sx + (to.x - sx) * far, sy + (to.y - to.row * 0.5 - sy) * far - Math.sin(far * Math.PI) * height * 0.13);
    pen.rotate(far * 5);
    const smaller = 1 - far * Math.max(0, 1 - (to.cell * 0.2) / size);
    pen.scale(smaller, smaller);
    stamp(sprite(`${kind} 0`, size, [-1.13, -1.13, 1.13, 1.13], (each) => drawFood(each, kind, 0)));
    pen.restore();
  }
}

let before = 0;
const TICK = 1 / 60;
let owed = 0;
function frame(now: number): void {
  requestAnimationFrame(frame);
  const seconds = Math.min(0.1, (now - before) / 1000);
  before = now;
  time += seconds;
  if (stage !== 'title') {
    sung += seconds;
    jolt = Math.max(0, jolt - seconds * 1.4);
    eating = Math.max(0, eating - seconds);
    hold = Math.max(0, hold - seconds);
    for (const each of [...going, ...puffs]) each.age += seconds;
    const gone = going.filter(({ age }) => age >= (calm.matches ? 0.75 : 1.7));
    going = going.filter((each) => !gone.includes(each));
    // They're big pictures, and they may not be back.
    for (const { singer } of gone) if (!night.guests.some((each) => each.singer === singer)) for (const key of [...sprites.keys()]) if (key.startsWith(`${singer.id} `)) sprites.delete(key);
    puffs = puffs.filter(({ age }) => age < 0.5);
    for (const [key, age] of came) came.set(key, age + seconds);
    const reach = Bowl.reach(night.next);
    const way = Number(held.has('ArrowRight')) - Number(held.has('ArrowLeft'));
    aim = Math.max(-reach, Math.min(reach, aim + way * 8.5 * seconds));
    // The bowl always goes at the same rate, however quick the screen is.
    for (owed += seconds; owed >= TICK; owed -= TICK) {
      night.tick(TICK);
      heed();
    }
    if (stage === 'play') counts();
    if (curtain > 0 && (curtain -= seconds) <= 0) openCard();
  }
  pen.setTransform(1, 0, 0, 1, 0, 0);
  room ??= build();
  pen.drawImage(room, 0, 0);
  pen.setTransform(sharp, 0, 0, sharp, 0, 0);
  drawStep();
  drawKitchen();
}

box('bars').append(...VERSES[0]!.map(() => document.createElement('i')));
sound.on = load(SOUND_AS) !== 'off';
button('sound').setAttribute('aria-pressed', String(sound.on));
night.said = [];
openTitle();
// Nobody's tapped anything yet for this to be the second of.
shownAt = -1e4;
measure();
addEventListener('resize', measure);
document.addEventListener('visibilitychange', () => sound.hush(document.hidden));
requestAnimationFrame((now) => {
  before = now;
  frame(now);
});
