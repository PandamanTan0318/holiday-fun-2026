import '../style.css';
import { AUNT_IDS, AUNTS, type AuntId, type Flavour } from './aunts';
import { Sound } from './audio';
import { Battle, EARLY, FACE, rosettes, STEP, type Happening, type Placed } from './battle';
import { Board } from './board';
import { drawFace } from './figures';
import { ACROSS, ALL_HOUSES, DOWN, HOUSES, houseOf, REUNION, waveOf, type House, type Spot } from './houses';
import { drawThing } from './props';
import { portrait, Sprites } from './sprites';
import { isOpen, join, LULL_AS, readLull, readPlans, SAVED_AS, SOUND_AS, type Plans } from './store';
import { at, costOfNext, THING_IDS, THINGS, type Branch, type ThingId } from './things';

const find = <T extends Element = HTMLElement>(what: string, inside: ParentNode = document): T => inside.querySelector<T>(what)!;
const cover = find('#cover');
const playing = find('#play');
const canvas = find<HTMLCanvasElement>('#board');
const note = find('#note');
const tray = find('#tray');
const thingBox = find('#thing');
const letter = find<HTMLDialogElement>('#letter');
const inKey = find<HTMLButtonElement>('#in');
const babyKey = find<HTMLButtonElement>('#baby');
const pauseKey = find<HTMLButtonElement>('#pause');
const paceKey = find<HTMLButtonElement>('#pace');
const soundKey = find<HTMLButtonElement>('#sound');
const still = matchMedia('(prefers-reduced-motion: reduce)');

const read = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key: string, value: string | null): void => {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Storage is off or full. The game still works, it just forgets.
  }
};

let plans: Plans = readPlans(read(SAVED_AS));
const sound = new Sound(read(SOUND_AS) !== 'off');
const board = new Board(canvas);
let battle: Battle | null = null;
let armed: ThingId | null = null;
let picked: Placed | null = null;
let over: Spot | null = null;
let cursor: Spot | null = null;
/** Where the arrow keys were, for when they come back. */
let rested: Spot | null = null;
let paused = false;
let pace = 1;
/** What the note is about: who is next, unless something else has come up. */
let aside: { text: string; until: number } | null = null;
let clock = 0;
/** When what is under the pointer last turned into something else. */
let changed = -1e4;
/** When this evening started. */
let opened = -1e4;

type Child = Node | string;
function make<K extends keyof HTMLElementTagNameMap>(tag: K, about: { class?: string; text?: string; type?: string } = {}, ...inside: Child[]): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (about.class) element.className = about.class;
  if (about.text) element.textContent = about.text;
  if (tag === 'button') element.setAttribute('type', 'button');
  element.append(...inside);
  return element;
}
function put(element: Element, text: string): void {
  if (element.textContent !== text) element.textContent = text;
}
function announce(text: string): void {
  const said = find('#said');
  // The same words twice in a row are only read out again if they change.
  said.textContent = said.textContent === text ? `${text}\u00a0` : text;
}
/** Something passing, in place of the note for a few seconds. */
function mention(text: string): void {
  aside = { text, until: clock + 4 };
  announce(text);
  drawNote();
}
function save(more: Partial<Plans>): void {
  plans = join(join(readPlans(read(SAVED_AS)), plans), { held: more.held ?? {}, met: more.met ?? [], reunion: more.reunion ?? 0 });
  write(SAVED_AS, JSON.stringify(plans));
}
/** The evening is over. Somebody else's stays where it is. */
function forget(house: House): void {
  if (readLull(read(LULL_AS))?.house === house.id) write(LULL_AS, null);
}
function saveLull(): void {
  const lull = battle?.lull();
  if (lull && lull.wave > 0) write(LULL_AS, JSON.stringify(lull));
}

const TASTES: Readonly<Record<Flavour, string>> = { food: 'Food', talk: 'Talk', comfy: 'Comfy' };
const TREATS: Readonly<Record<Flavour, string>> = { food: 'anything to eat', talk: 'a good talk', comfy: 'a comfy sit-down' };
function tastes(kind: AuntId): string {
  const { loves, bored } = AUNTS[kind];
  return [loves && `Loves ${TREATS[loves]}.`, bored && `Hardly notices ${TREATS[bored]}.`].filter(Boolean).join(' ');
}

// ---- The cover ----

function thumbnail(house: House): string {
  const lines = house.ways.map((way) => `<polyline points="${way.map(([x, y]) => `${x + 0.5},${y + 0.5}`).join(' ')}"/>`).join('');
  const [x, y] = house.ways[0]!.at(-1)!;
  return `<svg viewBox="-0.4 -0.4 ${ACROSS + 0.8} ${DOWN + 0.8}" aria-hidden="true"><rect width="${ACROSS}" height="${DOWN}"/><g stroke="${house.carpet}">${lines}</g><circle cx="${x + 0.5}" cy="${y + 0.5}" r="0.75"/></svg>`;
}

function drawCover(): void {
  const lull = readLull(read(LULL_AS));
  const carry = find<HTMLButtonElement>('#carry');
  const where = lull && isOpen(plans, lull.house) ? houseOf(lull.house) : undefined;
  carry.hidden = !where;
  if (where) carry.textContent = `Carry on: ${where.name}, wave ${lull!.wave + 1}`;
  const next = HOUSES.find(({ id }) => !plans.held[id])?.id ?? REUNION.id;
  find('#plans').replaceChildren(...ALL_HOUSES.map((house, i) => {
    const open = isOpen(plans, house.id);
    const button = make('button', { class: 'plan' });
    button.dataset.house = house.id;
    button.disabled = !open;
    button.classList.toggle('next', open && house.id === next);
    const won = plans.held[house.id] ?? 0;
    const state = !open ? (house === REUNION ? 'Hold all eight first' : `Hold ${lower(ALL_HOUSES[i - 1]!.name)} first`) : house === REUNION ? (plans.reunion ? `Best: ${plans.reunion} ${plans.reunion === 1 ? 'wave' : 'waves'}` : 'It never ends') : won ? '' : 'Not held yet';
    button.innerHTML = thumbnail(house);
    button.append(make('b', { text: house.name }));
    const line = make('span', { class: 'state', text: state });
    if (won) {
      line.append(make('i', { text: '✿'.repeat(won) }));
      line.append(make('span', { class: 'unseen', text: `Held, ${won} of 3 rosettes` }));
    }
    button.append(line);
    button.addEventListener('click', () => open && begin(house));
    const item = make('li');
    item.append(button);
    return item;
  }));
}
const lower = (name: string): string => (/^(The|Our|Up) /.test(name) ? name[0]!.toLowerCase() + name.slice(1) : name);

function showCover(): void {
  changed = performance.now();
  const from = battle?.house.id;
  battle = null;
  sound.marching = false;
  armed = picked = null;
  document.body.classList.remove('playing');
  cover.hidden = false;
  playing.hidden = true;
  find('#hud').hidden = true;
  find('#houses').hidden = true;
  drawCover();
  if (from) find<HTMLElement>(`[data-house="${from}"]`).focus();
}

const crowd = new Sprites();
const CAST: readonly AuntId[] = ['mabel', 'edna', 'dot', 'gertrude', 'prudence', 'jean', 'bunty', 'bitsy', 'winifred', 'carol', 'marjorie', 'hortensia'];
function drawParade(time: number): void {
  const strip = find<HTMLCanvasElement>('#parade');
  const { clientWidth: w, clientHeight: h } = strip;
  if (!w || !h) return;
  const sharp = Math.min(2, devicePixelRatio || 1);
  if (strip.width !== Math.round(w * sharp) || strip.height !== Math.round(h * sharp)) {
    strip.width = Math.round(w * sharp);
    strip.height = Math.round(h * sharp);
  }
  const size = h / 1.62;
  crowd.resize(size, sharp);
  const pen = strip.getContext('2d')!;
  pen.setTransform(sharp, 0, 0, sharp, 0, 0);
  pen.clearRect(0, 0, w, h);
  const gap = size * 1.35;
  const count = Math.max(CAST.length, Math.ceil(w / gap) + 2);
  for (let i = 0; i < count; i++) {
    const along = still.matches ? i * gap : (i * gap + time * size * 0.35) % (count * gap);
    const beat = time * 2.4 + i * 0.5;
    const x = along - gap / 2;
    if (x < w + gap) crowd.aunt(pen, CAST[i % CAST.length]!, x, h - size * 0.12 - (still.matches ? 0 : Math.abs(Math.sin(beat * Math.PI)) * size * 0.05), still.matches ? 0 : Math.floor(beat) % 2);
  }
}

// ---- An evening ----

function begin(house: House, from?: Battle): void {
  changed = opened = performance.now();
  rested = null;
  battle = from ?? new Battle(house);
  armed = picked = over = cursor = aside = null;
  paused = false;
  cover.hidden = true;
  playing.hidden = false;
  document.body.classList.add('playing');
  find('#hud').hidden = false;
  find('#houses').hidden = false;
  put(find('#where'), house.name);
  sound.marching = false;
  drawTray();
  drawThingBox();
  board.show(house);
  tick();
  drawNote();
  scrollTo(0, 0);
  find('#where').focus({ preventScroll: true });
}

function drawTray(): void {
  tray.replaceChildren(...battle!.house.things.map((kind, i) => {
    const { name, cost, flavour } = THINGS[kind];
    const button = make('button', { class: 'card' });
    button.dataset.kind = kind;
    button.setAttribute('aria-label', `${name}, ${cost}p. ${flavour ? TASTES[flavour] : 'Help'}.`);
    const picture = make('canvas');
    paintThing(picture, kind, 1, 0, 54);
    button.append(picture, make('b', { text: name }), make('span', { class: 'cost', text: `${cost}p` }), make('i', { text: String(i + 1) }));
    button.addEventListener('pointerdown', (event) => grab(event, kind));
    button.addEventListener('click', (event) => {
      if (dragged && event.detail) return;
      arm(armed === kind ? null : kind);
    });
    return button;
  }));
}
function paintThing(picture: HTMLCanvasElement, kind: ThingId, level: 1 | 2 | 3, branch: Branch, size: number): void {
  const sharp = Math.min(3, devicePixelRatio || 1);
  picture.width = picture.height = Math.round(size * sharp);
  picture.setAttribute('aria-hidden', 'true');
  const pen = picture.getContext('2d')!;
  pen.scale((size * sharp) / 122, (size * sharp) / 122);
  pen.translate(61, 111);
  drawThing(pen, kind, level, branch);
}

function arm(kind: ThingId | null): void {
  if (!battle || battle.over) return;
  if (kind && THINGS[kind].cost > battle.purse) {
    sound.no();
    mention(`${THINGS[kind].name} costs ${THINGS[kind].cost}p. You’ve got ${battle.purse}p.`);
    return;
  }
  armed = kind;
  over = null;
  if (kind) {
    pick(null);
    aside = null;
    announce(`${THINGS[kind].name}. ${THINGS[kind].what} Choose a square.`);
  }
  refresh();
}
function pick(thing: Placed | null): void {
  picked = thing;
  if (thing) armed = null;
  drawThingBox();
  refresh();
}

/** When something was last put down. */
let placed = -1e4;
function putDown([x, y]: Spot): void {
  if (!battle || !armed) return;
  const kind = armed;
  const thing = battle.place(kind, x, y);
  if (!thing) {
    sound.no();
    const why = THINGS[kind].cost > battle.purse ? 'Not enough money for that.' : battle.carpet.has(`${x},${y}`) ? 'Not on the carpet. They’ll trip.' : 'There’s something there already.';
    mention(why);
    return;
  }
  armed = over = null;
  placed = performance.now();
  sound.place();
  announce(`${THINGS[kind].name} put down. ${battle.purse}p left.`);
  saveLull();
  refresh();
}

/** What there is on a tile, for somebody who cannot see it. */
function describe([x, y]: Spot): string {
  const thing = battle!.thingAt(x, y);
  const what = thing ? `${at(thing.kind, thing.level, thing.branch).name}${thing.level > 1 ? `, ${THINGS[thing.kind].name.toLowerCase()}` : ''}` : battle!.carpet.has(`${x},${y}`) ? 'carpet' : battle!.isFree(x, y) ? 'free' : 'furniture';
  const [across, down] = board.turn(x, y);
  return `${across + 1}, ${down + 1}: ${what}`;
}

function drawThingBox(): void {
  changed = performance.now();
  const had = thingBox.contains(document.activeElement);
  thingBox.hidden = !picked;
  tray.hidden = !!picked;
  thingBox.replaceChildren();
  if (!picked || !battle) {
    if (had) canvas.focus({ preventScroll: true });
    return;
  }
  const thing = picked;
  const now = at(thing.kind, thing.level, thing.branch);
  const close = make('button', { class: 'close', text: '×' });
  close.setAttribute('aria-label', 'Close');
  close.addEventListener('click', () => pick(null));
  const { flavour, name } = THINGS[thing.kind];
  thingBox.append(close, make('h3', { text: now.name }), make('p', { text: `${thing.level > 1 ? `${name}. ` : ''}${now.what}` }));
  const made = make('p', { class: 'made' });
  if (flavour) made.append(make('span', { class: `taste ${flavour}`, text: TASTES[flavour] }), ' ', make('span'));
  thingBox.append(made);
  const cost = costOfNext(thing.kind, thing.level);
  if (cost !== null) {
    for (const branch of (thing.level === 2 ? [0, 1] : [0]) as Branch[]) {
      const next = at(thing.kind, thing.level === 1 ? 2 : 3, branch);
      const button = make('button', { class: 'better' });
      button.dataset.cost = String(cost);
      button.append(make('b', { text: next.name }), make('span', { class: 'cost', text: `${cost}p` }), make('small', { text: next.what }));
      button.addEventListener('click', () => {
        if (!battle?.improve(thing, branch)) {
          sound.no();
          mention(`That costs ${cost}p.`);
          return;
        }
        sound.better();
        board.say(thing.x, thing.y, next.name, '#e07a00');
        announce(`${next.name}. ${battle.purse}p left.`);
        saveLull();
        drawThingBox();
        refresh();
        find<HTMLElement>('.close', thingBox).focus({ preventScroll: true });
      });
      thingBox.append(button);
    }
  }
  const away = make('button', { class: 'soft away' });
  away.addEventListener('click', () => {
    if (!battle?.putAway(thing)) return;
    sound.place();
    announce(`Put away. ${battle.purse}p.`);
    saveLull();
    pick(null);
  });
  thingBox.append(away);
  if (had) close.focus({ preventScroll: true });
}

let noted = '';
function drawNote(): void {
  if (!battle) return;
  if (aside && clock > aside.until) aside = null;
  const upcoming = battle.wave < battle.waves && (battle.quiet || battle.canLetIn);
  const key = aside ? `a${aside.text}` : armed ? `t${armed}` : `${battle.wave} ${battle.quiet} ${upcoming}`;
  if (noted === `${battle.house.id} ${key}`) return;
  const had = note.contains(document.activeElement);
  noted = `${battle.house.id} ${key}`;
  if (aside) note.replaceChildren(make('p', { text: aside.text }));
  else if (armed) {
    const { name, what, flavour } = THINGS[armed];
    const line = make('p', {}, make('b', { text: `${name}. ` }), `${what} `);
    if (flavour) line.append(make('span', { class: `taste ${flavour}`, text: TASTES[flavour] }));
    note.replaceChildren(line);
  } else if (upcoming) {
    const groups = waveOf(battle.house, battle.wave + 1);
    const kinds = [...new Set(groups.map(({ kind }) => kind))];
    const list = make('div', { class: 'coming' });
    list.append(make('b', { text: 'Next:' }));
    for (const kind of kinds) {
      const count = groups.filter((group) => group.kind === kind).reduce((sum, group) => sum + group.count, 0);
      const fresh = !plans.met.includes(kind);
      const button = make('button', { class: 'who' }, portrait(kind, 34), make('span', { text: `×${count}` }));
      button.classList.toggle('fresh', fresh);
      button.setAttribute('aria-label', `${count} ${AUNTS[kind].name}. ${fresh ? 'New. ' : ''}${tastes(kind)}`);
      button.title = AUNTS[kind].name;
      button.addEventListener('click', () => showFile(kind));
      list.append(button);
    }
    const stranger = kinds.find((kind) => !plans.met.includes(kind));
    const text = stranger ? `${AUNTS[stranger].name}: ${AUNTS[stranger].about}` : battle.wave === 0 ? battle.house.note : '';
    note.replaceChildren(list, ...(text ? [make('p', { text })] : []));
  } else note.replaceChildren(make('p', { text: battle.wave >= battle.waves ? 'That’s the last of them.' : 'Here they come.' }));
  if (had && !note.contains(document.activeElement)) canvas.focus({ preventScroll: true });
}

let facing = -1;
/** Bring every number and button up to date. */
function refresh(): void {
  if (!battle) return;
  const { purse, kisses, wave, waves, baby, quiet, house } = battle;
  put(find('#purse'), `${purse}p`);
  put(find('#count > :last-child'), house === REUNION ? `${Math.max(1, wave)}` : `${Math.max(1, wave)}/${waves}`);
  put(find('#cheeks b'), `${kisses}/${FACE}`);
  if (facing !== kisses) {
    facing = kisses;
    find('#cheeks').setAttribute('aria-label', `${kisses} of ${FACE} kisses`);
    const face = find<HTMLCanvasElement>('#cheeks canvas');
    const sharp = Math.min(3, devicePixelRatio || 1);
    face.width = face.height = Math.round(40 * sharp);
    const pen = face.getContext('2d')!;
    pen.scale((40 * sharp) / 76, (40 * sharp) / 76);
    pen.translate(38, 43);
    drawFace(pen, kisses);
  }
  for (const card of tray.querySelectorAll<HTMLElement>('.card')) {
    const kind = card.dataset.kind as ThingId;
    card.setAttribute('aria-pressed', String(armed === kind));
    card.classList.toggle('dear', THINGS[kind].cost > purse);
  }
  put(inKey, quiet ? (wave === 0 ? 'Let them in' : 'Let the next lot in') : battle.canLetIn ? `Let more in, +${EARLY}p` : 'They’re in');
  // Not disabled, or it would lose the keyboard every time it is used.
  inKey.setAttribute('aria-disabled', String(!battle.canLetIn));
  put(babyKey, baby > 0 ? `Baby’s asleep, ${Math.ceil(baby)}` : 'Show them the baby');
  babyKey.setAttribute('aria-disabled', String(baby > 0 || paused || battle.aunts.every(({ kind }) => kind === 'nana')));
  put(pauseKey, paused ? 'Carry on' : 'Pause');
  pauseKey.setAttribute('aria-pressed', String(paused));
  pauseKey.classList.toggle('pressing', paused);
  put(paceKey, `Speed ×${pace}`);
  if (picked) {
    for (const button of thingBox.querySelectorAll<HTMLElement>('.better')) button.classList.toggle('dear', Number(button.dataset.cost) > purse);
    const made = thingBox.querySelector('.made > span:last-child');
    if (made && THINGS[picked.kind].flavour) put(made, picked.made >= 1 ? `${Math.round(picked.made)} fuss made so far` : 'No fuss made yet');
    put(find('.away', thingBox), `Put it away, +${battle.worth(picked)}p`);
  }
  drawNote();
}

function letIn(): void {
  if (!battle) return;
  // A new evening takes the place of the last one here.
  if (battle.wave === 0) forget(battle.house);
  if (!battle.letIn()) return;
  paused = false;
  aside = null;
  const kinds = waveOf(battle.house, battle.wave).map(({ kind }) => kind);
  sound.bell();
  sound.strikeUp(battle.wave);
  announce(`Wave ${battle.wave}: ${kinds.map((kind) => AUNTS[kind].name).join(', ')}.`);
  refresh();
  save({ met: kinds });
}
function showBaby(): void {
  if (paused || !battle?.showBaby()) return;
  sound.baby();
  mention('Ahhh! Everybody stops to look at the baby.');
  hear();
  refresh();
}
function setPaused(on: boolean): void {
  if (!battle || battle.over) return;
  paused = on;
  sound.marching = !on && !battle.quiet;
  announce(on ? 'Paused' : 'Carrying on');
  refresh();
}

/** Deal with whatever has happened since last time. */
function hear(): void {
  for (const news of battle?.tell() ?? []) {
    board.note(news);
    react(news);
    // The evening may be over.
    if (!battle) return;
  }
}
function react(news: Happening): void {
  switch (news.what) {
    case 'arrive':
      if (!plans.met.includes(news.who.kind)) save({ met: [news.who.kind] });
      break;
    case 'throw':
      sound.throw();
      break;
    case 'land':
      sound.land(!!news.shot.stats.splash);
      break;
    case 'content':
      sound.coin();
      break;
    case 'waltz':
      sound.waltz();
      break;
    case 'kiss':
      sound.kiss();
      mention(`${news.who.kind === 'bitsy' ? 'Licked by Bitsy' : `Kissed by ${AUNTS[news.who.kind].name}`}. ${battle!.kisses} of ${FACE}.`);
      break;
    case 'clear':
      sound.marching = false;
      if (battle!.house === REUNION) save({ reunion: battle!.seenOff });
      saveLull();
      announce(`Wave ${battle!.wave} seen off. ${battle!.purse}p.`);
      break;
    case 'held':
      finish(true);
      break;
    case 'kissed':
      finish(false);
  }
}

function finish(won: boolean): void {
  const { house, kisses, seenOff } = battle!;
  armed = null;
  pick(null);
  const index = HOUSES.indexOf(house);
  const face = make('canvas', { class: 'face' });
  face.width = face.height = 260;
  const pen = face.getContext('2d')!;
  pen.scale(260 / 76, 260 / 76);
  pen.translate(38, 43);
  drawFace(pen, kisses);
  const people = make('div', { class: 'people' }, face);
  const buttons = make('div', { class: 'buttons' });
  const choice = (text: string, style: string, act: () => void): void => {
    const button = make('button', { class: style, text });
    button.addEventListener('click', () => {
      // First, or the page behind cannot take the focus.
      letter.close();
      act();
    });
    buttons.append(button);
  };
  let title: string;
  const lines: string[] = [];
  if (won) {
    sound.held();
    const count = rosettes(kisses);
    save({ held: { [house.id]: count } });
    forget(house);
    const next = HOUSES[index + 1];
    if (next) {
      title = 'Held!';
      lines.push(kisses ? `${kisses} ${kisses === 1 ? 'kiss' : 'kisses'}. It’ll wash off.` : 'Not one kiss. They’ll be talking about it for years.');
      choice(`Next: ${next.name}`, 'go', () => begin(next));
    } else {
      title = 'It was only Nana';
      people.append(portrait('nana', 130));
      lines.push('You don’t hide from Nana. She’d saved you the big piece with the snowman on it.', kisses ? `Eight houses, and ${kisses} ${kisses === 1 ? 'kiss' : 'kisses'} here from everybody else.` : 'Eight houses, and nobody else laid a lip on you here.');
      if (isOpen(plans, REUNION.id)) choice('The reunion', 'go', () => begin(REUNION));
    }
    people.append(make('p', { class: 'rosettes', text: '✿'.repeat(count) }));
    find('.rosettes', people).setAttribute('aria-label', `${count} of 3 rosettes`);
    find('.rosettes', people).setAttribute('role', 'img');
    choice('Again', 'soft', () => begin(house));
  } else {
    sound.kissed();
    title = 'Kissed to bits';
    if (house === REUNION) {
      forget(house);
      lines.push(`You saw off ${seenOff} ${seenOff === 1 ? 'wave' : 'waves'}. Your best is ${plans.reunion}.`, 'There’s no room left on your face, and Hortensia’s only just got her coat off.');
      choice('Again', 'go', () => begin(house));
    } else {
      lines.push('There’s no room left on your face. They say you’ve got your grandad’s chin.');
      const lull = readLull(read(LULL_AS));
      if (lull && lull.house === house.id) choice(`Try wave ${lull.wave + 1} again`, 'go', () => begin(house, Battle.resume(house, lull)));
      choice('Start again', lull?.house === house.id ? 'soft' : 'go', () => begin(house));
    }
  }
  choice('Houses', 'soft', () => showCover());
  openLetter(title, people, ...lines.map((text) => make('p', { text })), buttons);
}

// ---- Letters ----

function openLetter(title: string, ...inside: Child[]): void {
  changed = performance.now();
  const name = make('h2', { text: title });
  name.id = 'letter-name';
  name.tabIndex = -1;
  letter.replaceChildren(name, ...inside);
  if (!letter.open) letter.showModal();
  letter.scrollTop = 0;
  name.focus({ preventScroll: true });
}
letter.addEventListener('close', () => {
  // Escape, on the last page of an evening.
  if (battle?.over) showCover();
  letter.replaceChildren();
});
letter.addEventListener('click', (event) => {
  if (event.target !== letter || battle?.over) return;
  const { left, right, top, bottom } = letter.getBoundingClientRect();
  if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) letter.close();
});

function showFile(first?: AuntId): void {
  if (battle?.over) return;
  if (battle && !battle.quiet) setPaused(true);
  // The one that was asked about may not have been met yet.
  const known = AUNT_IDS.filter((id) => plans.met.includes(id) || id === first);
  if (first) known.sort((a, b) => Number(b === first) - Number(a === first));
  const list = make('ul', { class: 'file' });
  for (const id of known) {
    const { name, about } = AUNTS[id];
    list.append(make('li', {}, portrait(id, 78), make('div', {}, make('h3', { text: name }), make('p', { text: about }), make('p', { class: 'tastes', text: tastes(id) }))));
  }
  const shut = make('button', { class: 'go', text: 'Close' });
  shut.addEventListener('click', () => letter.close());
  const more = AUNT_IDS.length - known.length;
  openLetter('Know your aunts', known.length ? list : make('p', { text: 'Nobody’s been yet. Everybody who comes to the door gets written down here.' }), ...(more && known.length ? [make('p', { text: `${more} still to meet.` })] : []), make('div', { class: 'buttons' }, shut));
}

// ---- Hands ----

let pressed: { id: number; kind: ThingId | null; x: number; y: number } | null = null;
let dragged = false;
function grab(event: PointerEvent, kind: ThingId): void {
  if (pressed || event.button !== 0) return;
  dragged = false;
  pressed = { id: event.pointerId, kind, x: event.clientX, y: event.clientY };
}
canvas.addEventListener('pointerdown', (event) => {
  // The second half of the double click that opened the door.
  if (pressed || event.button !== 0 || performance.now() - opened < 400) return;
  dragged = false;
  cursor = rested = null;
  pressed = { id: event.pointerId, kind: null, x: event.clientX, y: event.clientY };
  over = board.tileAt(event.clientX, event.clientY)?.spot ?? null;
});
addEventListener('pointermove', (event) => {
  if (pressed ? event.pointerId !== pressed.id : event.pointerType !== 'mouse') return;
  if (pressed?.kind && !dragged && Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y) > 12) {
    dragged = true;
    if (armed !== pressed.kind) {
      arm(null);
      arm(pressed.kind);
    }
    // Too dear to pick up.
    if (!armed) pressed = null;
  }
  over = armed && (event.target === canvas || pressed) ? (board.tileAt(event.clientX, event.clientY)?.spot ?? null) : null;
  if (over) cursor = null;
});
addEventListener('pointerup', (event) => {
  if (!pressed || event.pointerId !== pressed.id) return;
  const { kind } = pressed;
  pressed = null;
  if (!battle || battle.over || (kind && !dragged)) return;
  const place = board.tileAt(event.clientX, event.clientY);
  if (armed) {
    if (place) putDown(place.spot);
    else if (kind) arm(null);
  } else if (!kind) {
    // Most things are taller than their square, so a tap on the top of one is a tap on it.
    const thing = place && (battle.thingAt(...place.spot) ?? (place.down > 0.4 ? battle.thingAt(...place.under) : undefined));
    if (thing && performance.now() - placed > 400) pick(thing);
    else if (picked) pick(null);
  }
  if (event.pointerType !== 'mouse') over = null;
});
addEventListener('pointercancel', (event) => {
  if (event.pointerId !== pressed?.id) return;
  pressed = over = null;
});
addEventListener('blur', () => (pressed = null));

const ARROWS: Readonly<Record<string, Spot>> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
canvas.addEventListener('focus', () => {
  if (canvas.matches(':focus-visible')) cursor ??= rested;
});
canvas.addEventListener('blur', () => {
  rested = cursor ?? rested;
  cursor = null;
});
canvas.addEventListener('keydown', (event) => {
  if (!battle || battle.over || event.ctrlKey || event.altKey || event.metaKey) return;
  const arrow = ARROWS[event.key];
  if (arrow) {
    event.preventDefault();
    const [dx, dy] = board.turn(...arrow);
    const [x, y] = cursor ?? rested ?? [Math.floor(ACROSS / 2) - dx, Math.floor(DOWN / 2) - dy];
    cursor = [Math.min(ACROSS - 1, Math.max(0, x + dx)), Math.min(DOWN - 1, Math.max(0, y + dy))];
    over = null;
    announce(describe(cursor));
  } else if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    if (event.repeat || !cursor) return;
    if (armed) return putDown(cursor);
    const thing = battle.thingAt(...cursor);
    if (!thing) return announce(describe(cursor));
    pick(thing);
    find<HTMLElement>('.close', thingBox).focus({ preventScroll: true });
  }
});
// A key held down for too long, or the second half of a double click, is not meant for whatever has just turned up.
addEventListener('keydown', (event) => {
  if (event.repeat && (event.key === 'Enter' || event.key === ' ') && event.target instanceof HTMLButtonElement) event.preventDefault();
}, true);
addEventListener('click', (event) => {
  if (event.detail < 2 || performance.now() - changed > 500) return;
  event.preventDefault();
  event.stopPropagation();
}, true);
addEventListener('keydown', (event) => {
  if (!battle || battle.over || letter.open || event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;
  const key = event.key.toLowerCase();
  const number = Number(key);
  if (Number.isInteger(number) && number > 0 && number <= battle.house.things.length) {
    const kind = THING_IDS[number - 1]!;
    if (armed === kind) return arm(null);
    arm(kind);
    if (armed) canvas.focus({ preventScroll: true });
  } else if (key === 'escape') {
    if (armed) arm(null);
    else if (picked) pick(null);
  } else if (key === 'n') letIn();
  else if (key === 'b') showBaby();
  else if (key === 'p') setPaused(!paused);
});

inKey.addEventListener('click', letIn);
babyKey.addEventListener('click', showBaby);
pauseKey.addEventListener('click', () => setPaused(!paused));
paceKey.addEventListener('click', () => {
  pace = (pace % 3) + 1;
  refresh();
});
find('#houses').addEventListener('click', () => showCover());
find('#file').addEventListener('click', () => showFile());
find('#carry').addEventListener('click', () => {
  const lull = readLull(read(LULL_AS));
  const house = lull && houseOf(lull.house);
  if (house) begin(house, Battle.resume(house, lull));
  else drawCover();
});
function drawSound(): void {
  soundKey.setAttribute('aria-pressed', String(sound.on));
}
soundKey.addEventListener('click', () => {
  sound.set(!sound.on);
  write(SOUND_AS, sound.on ? 'on' : 'off');
  drawSound();
});
for (const press of ['pointerup', 'keydown'] as const) addEventListener(press, () => sound.wake());

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (battle && !battle.quiet && !battle.over) setPaused(true);
    sound.rest();
  } else sound.again();
});
addEventListener('pageshow', (event) => {
  if (!event.persisted) return;
  plans = join(plans, readPlans(read(SAVED_AS)));
  if (!battle) drawCover();
});
addEventListener('storage', (event) => {
  if (event.key !== SAVED_AS && event.key !== LULL_AS) return;
  plans = join(plans, readPlans(read(SAVED_AS)));
  if (battle) return;
  const on = cover.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.house : undefined;
  drawCover();
  if (on) find<HTMLElement>(`[data-house="${on}"]`).focus({ preventScroll: true });
});

// ---- Time ----

let before = 0;
let owed = 0;
function tick(): void {
  refresh();
  if (battle) board.draw(battle, { armed, over, picked, cursor }, 0);
}
function frame(now: number): void {
  requestAnimationFrame(frame);
  const seconds = Math.min(0.1, Math.max(0, (now - before) / 1000));
  before = now;
  clock += seconds;
  if (!battle) return drawParade(clock);
  if (!paused && !letter.open && !battle.quiet) {
    owed += seconds * pace;
    while (owed >= STEP && battle && !battle.over) {
      owed -= STEP;
      battle.step();
      hear();
    }
  } else owed = 0;
  if (!battle) return;
  refresh();
  board.draw(battle, { armed, over, picked, cursor }, paused ? 0 : seconds);
}
new ResizeObserver(() => {
  if (!battle) return;
  board.fit();
  tick();
}).observe(canvas);
const settle = (): void => {
  board.lively = !still.matches;
};
still.addEventListener('change', settle);
settle();
drawSound();
drawCover();
void document.fonts.load('20px "Gochi Hand"').then(() => battle && board.relabel()).catch(() => undefined);
requestAnimationFrame((now) => {
  before = now;
  frame(now);
});
