import { act, CALLED, NAMES, options, relive, type Said } from './acts';
import { DAFT, LAST, MORNING, PEOPLE, ROOMS, WRONGS, barred, clock, held, here, lovely, perfect, photograph, way, type Day, type Photo, type Room, type Who } from './day';
import { thing } from './dolls';
import { HAPPENINGS } from './happenings';
import { House } from './house';
import { NEXT_DOOR, PHOTO_HIGH, PHOTO_WIDE, print } from './photo';
import { BOXES, HIGH, WIDE, sky } from './rooms';
import { Noises } from './sound';
import { BLANK, SAVED_AS, SOUND_AS, daftFound, fixed, noticed, readDiary, remembered, same, stick, type Diary } from './store';
import { DAFT_ONES, PLACES, WENT_WRONG, doing, morning, talk, verdict } from './words';

function find<T extends HTMLElement>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Missing ${selector}`);
  return element;
}
function make<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', name = ''): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  element.textContent = text;
  if (name) element.className = name;
  return element;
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
    // Then it’s only for today.
  }
}

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const noises = new Noises(read(SOUND_AS) !== 'off');
const house = new House(find<HTMLCanvasElement>('#view'));
const SHORT: Readonly<Record<Room, string>> = { attic: 'Attic', ours: 'Your room', landing: 'Landing', bathroom: 'Bathroom', living: 'Living room', hall: 'Hall', kitchen: 'Kitchen', pym: 'Next door', path: 'Front path', garden: 'Back garden' };

let diary: Diary = readDiary(read(SAVED_AS));
let day: Day = relive(MORNING, diary.did);
/** What was said lately: the last thing you did, and what came of it. */
let lines: (Said & { readonly t: number; readonly fresh?: boolean })[] = [];
/** Walking or waiting, a step at a time. */
let busy = false;
let drawn = performance.now();
let circling: number | null = null;
// Anything saved by a day that worked differently stops where it stops making sense.
diary = { ...diary, did: diary.did.slice(0, day.t), last: diary.last.slice(0, relive(MORNING, diary.last).t) };

const keep = (): void => save(SAVED_AS, JSON.stringify(diary));

// ------------------------------------------------------------ Living the day
function look(): void {
  diary = noticed(diary, day.t, day.you, here(day));
}
/** Does one thing. True if you’ve found out something new. */
function step(id: string): boolean | null {
  const next = act(day, id);
  if (!next) return null;
  day = next.day;
  const did = [...diary.did, id];
  const same = did.every((one, i) => diary.last[i] === one);
  let news = false;
  const notes = { ...diary.notes };
  for (const said of next.said) {
    const known = said.happening ? notes[said.happening] : undefined;
    const fresh = said.happening !== undefined && known !== 'seen' && known !== said.how;
    if (fresh && (said.how === 'seen' || said.how === 'heard')) {
      notes[said.happening] = said.how;
      news = true;
    }
    lines.push({ ...said, t: said.how === 'did' ? day.t - 1 : day.t, fresh });
    if (said.sound) noises.play(said.sound);
  }
  diary = { ...diary, did, last: same ? diary.last : did, notes };
  look();
  if (day.t === LAST) diary = stick(diary, photograph(day));
  keep();
  return news;
}
const nap = (long: number): Promise<void> => new Promise((done) => setTimeout(done, calm.matches ? 0 : long));

/** What had been pressed in the panel, if that’s where you are. */
function pressed(): string | null {
  const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  return active?.closest('#day') ? (active.dataset.id ?? active.id) : null;
}
/** On a phone, what you pressed can be a long way below what came of it. */
function reveal(): void {
  const said = find('#said');
  const { top, bottom } = said.getBoundingClientRect();
  if (top < 0 || bottom > innerHeight) said.scrollIntoView({ block: bottom - top > innerHeight ? 'start' : 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });
}

/** Does things one after another, and stops for anything new. */
async function go(ids: () => string | null, until: (news: boolean) => boolean): Promise<void> {
  if (busy || day.t >= LAST) return;
  busy = true;
  const from = pressed();
  document.body.classList.add('busy');
  lines = [];
  for (let id = ids(); id; id = ids()) {
    noises.tick();
    const news = step(id);
    if (news === null) break;
    show();
    if (day.t >= LAST || until(news)) break;
    await nap(330);
  }
  if (day.t >= LAST) await nap(700);
  busy = false;
  document.body.classList.remove('busy');
  show(from);
  if (day.t >= LAST) develop();
  else reveal();
}
const once = (id: string): Promise<void> => {
  let left = 1;
  return go(() => (left-- > 0 ? id : null), () => true);
};
const WHY = {
  bolted: '“I’m noth coming outh,” says Gran, through the door, “and you’re noth coming inth.”',
  hatch: 'The loft hatch is shut, and it’s a long way up. There’s a pole with a hook for it somewhere.',
  pole: 'The loft hatch is shut. That’s what the pole’s for: hook the ladder down first.',
} as const;
function visit(to: Room): void {
  if (busy || day.t >= LAST) return;
  if (to === day.you) {
    find('#place').focus();
    return;
  }
  void go(
    () => {
      const next = way(day.you, to)[0];
      if (!next) return null;
      const why = barred(day, next);
      if (!why) return `go:${next}`;
      lines.push({ text: WHY[why === 'hatch' && held(day).includes('pole') ? 'pole' : why], how: 'seen', t: day.t });
      return null;
    },
    (news) => news || day.you === to,
  );
}
function linger(): void {
  const before = here(day).join();
  void go(
    () => 'wait',
    () => lines.length > 0 || here(day).join() !== before,
  );
}

// ------------------------------------------------------------ Mornings
/** When you last woke up. */
let woke = -Infinity;
// The second half of a double click shouldn’t be the first thing you do.
addEventListener(
  'click',
  (event) => {
    if (event.detail < 2 || performance.now() - woke > 600) return;
    event.preventDefault();
    event.stopPropagation();
  },
  true,
);
function wake(did: readonly string[], last: readonly string[]): void {
  woke = performance.now();
  day = relive(MORNING, did);
  diary = { ...diary, count: diary.count + 1, did: did.slice(0, day.t), last: [...last] };
  circling = null;
  lines = did.length === 0 ? [{ text: morning(diary.count), how: 'seen', t: 0 }] : [{ text: `Christmas Day again, just the same as before, up to ${clock(day.t)}. From here it’s up to you.`, how: 'seen', t: day.t }];
  look();
  keep();
  noises.carol(did.length > 0 || diary.count > 3);
  show();
  find('#place').focus({ preventScroll: did.length === 0 });
  scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' });
}

// ------------------------------------------------------------ Showing it
const view = { rooms: new Map<Room, HTMLButtonElement>() };
for (const room of ROOMS) {
  const button = make('button', '', 'room');
  button.type = 'button';
  button.dataset.room = room;
  button.append(make('span', SHORT[room]));
  const { x, y, w, h } = BOXES[room];
  Object.assign(button.style, { left: `${(x / WIDE) * 100}%`, top: `${(y / HIGH) * 100}%`, width: `${(w / WIDE) * 100}%`, height: `${(h / HIGH) * 100}%` });
  button.addEventListener('click', () => visit(room));
  view.rooms.set(room, button);
  find('#rooms').append(button);
}
function memories(): Map<Who, Room> {
  const known = new Map<Who, Room>();
  if (diary.count === 0) return known;
  const present = here(day);
  for (const who of PEOPLE) {
    const room = remembered(diary, who, day.t);
    if (room && room !== day.you && !present.includes(who)) known.set(who, room);
  }
  return known;
}
const list = (names: readonly string[]): string => (names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)!}`);

function button(label: string, id: string, name: string, press: () => void): HTMLButtonElement {
  const one = make('button', label, name);
  one.type = 'button';
  one.dataset.id = id;
  // The second half of a double click would land on whatever came next.
  one.addEventListener('click', (event) => event.detail < 2 && press());
  return one;
}
/** Says something without the clock moving. */
function aside(text: string): void {
  if (busy) return;
  lines = [{ text, how: 'seen', t: day.t }];
  showSaid();
  reveal();
}

function showSaid(): void {
  const said = find('#said');
  said.replaceChildren(
    ...lines.map((one) => {
      const line = make('p', '', one.how);
      if (one.t !== day.t && one.how !== 'did') line.append(make('time', clock(one.t)), ' ');
      line.append(one.text);
      if (one.fresh) line.append(' ', make('small', 'In the diary'));
      return line;
    }),
  );
}

function show(from = pressed()): void {
  const stage = diary.count === 0 ? 'eve' : day.t >= LAST && !busy ? 'photo' : 'day';
  document.body.dataset.stage = stage;

  const known = memories();
  for (const [room, one] of view.rooms) {
    const there = [...known].filter(([, at]) => at === room).map(([who]) => NAMES[who]);
    one.setAttribute('aria-label', SHORT[room] + (room === day.you ? ', where you are' : there.length ? `. ${list(there)} should be there` : ''));
    if (room === day.you) one.setAttribute('aria-current', 'location');
    else one.removeAttribute('aria-current');
    one.disabled = stage !== 'day';
  }
  find('#clock').textContent = clock(day.t);
  find('#count').textContent = `Christmas Day, number ${diary.count}`;
  showHands();
  showSaid();
  const open = options(day);
  find('#place').textContent = PLACES[day.you];
  find('#people').replaceChildren(
    ...here(day).map((who) => {
      const row = make('li');
      const say = button('', `talk:${who}`, 'person', () => aside(talk(who, day)));
      say.append(make('span', doing(who, day)), make('small', who === 'dog' ? 'Say hello' : 'Talk'));
      row.append(say);
      const tell = open.find(({ id }) => id === `tell:${who}`);
      // Nobody has anything to tell on the first one.
      if (tell && diary.count > 1) {
        const one = button('It’s today again!', tell.id, 'tell', () => void once(tell.id));
        one.setAttribute('aria-label', `It’s today again! ${tell.label}`);
        row.append(one);
      }
      return row;
    }),
  );
  find('#options').replaceChildren(
    ...open.filter(({ kind }) => kind !== 'tell').map(({ id, label, kind, no }) => {
      const one = button(label, id, `option ${kind}`, () => {
        if (no) aside(no);
        else void once(id);
      });
      return one;
    }),
  );
  if (day.you === 'ours') find('#wait').textContent = day.up ? 'Wait ten minutes' : 'Stay in bed ten more minutes';
  else find('#wait').textContent = 'Wait ten minutes';
  showLine();

  // Whatever had been pressed may have gone.
  if (from !== null && stage === 'day' && !busy) {
    const next = [...document.querySelectorAll<HTMLElement>('#day button')].find((one) => (one.dataset.id ?? one.id) === from);
    (next ?? find('#place')).focus({ preventScroll: true });
  }
}
function showHands(): void {
  const hands = find('#hands');
  const things = held(day);
  hands.setAttribute('aria-label', things.length ? `You’re holding ${list(things.map((one) => CALLED[one]))}` : 'Your hands are empty');
  hands.replaceChildren(
    ...[0, 1].map((i) => {
      const slot = make('canvas');
      slot.width = slot.height = 88;
      const what = things[i];
      if (what) {
        slot.className = 'full';
        slot.title = CALLED[what];
        thing(slot.getContext('2d')!, what, 44, 80, 76);
      }
      return slot;
    }),
  );
}

// ------------------------------------------------------------ The line of the day
const when = find<HTMLInputElement>('#when');
function showLine(): void {
  when.value = String(day.t);
  find('#back').hidden = true;
  const marks = find('#sky');
  marks.replaceChildren(
    ...HAPPENINGS.filter(({ id }) => diary.notes[id]).map((one) => {
      const mark = make('i');
      mark.style.left = `${(one.at / LAST) * 100}%`;
      return mark;
    }),
  );
  const reach = make('b');
  reach.style.width = `${(Math.max(diary.last.length, day.t) / LAST) * 100}%`;
  marks.prepend(reach);
  when.setAttribute('aria-valuetext', clock(day.t));
}
{
  const shades = [0, 3, 6, 10, 41, 46, 50, 53, 60].map((t) => `${sky(t)[0]} ${(t / LAST) * 100}%`);
  find('#sky').style.backgroundImage = `linear-gradient(90deg, ${shades.join(', ')})`;
}
when.addEventListener('input', () => {
  // A day that’s over is a photograph, so the furthest you can go is just before.
  const far = Math.max(Math.min(diary.last.length, LAST - 1), day.t);
  if (busy) {
    when.value = String(day.t);
    return;
  }
  const to = Math.min(Number(when.value), far);
  when.value = String(to);
  when.setAttribute('aria-valuetext', clock(to));
  find('#back').hidden = to === day.t;
  find('#relive').textContent = to === 0 ? 'Wake up again at 8:00' : `Live it again, up to ${clock(to)}`;
});
find('#relive').addEventListener('click', () => {
  if (busy) return;
  const to = Number(when.value);
  const past = to <= diary.did.length ? diary.did : diary.last;
  const last = diary.last.length > diary.did.length ? diary.last : diary.did;
  wake(past.slice(0, to), last);
});
find('#never').addEventListener('click', () => {
  showLine();
  when.focus();
});

// ------------------------------------------------------------ The photograph
function paintPrint(canvas: HTMLCanvasElement, photo: Photo, wide: number): void {
  canvas.width = wide;
  canvas.height = Math.round((wide * PHOTO_HIGH) / PHOTO_WIDE);
  const pen = canvas.getContext('2d')!;
  pen.scale(wide / PHOTO_WIDE, wide / PHOTO_WIDE);
  print(pen, photo);
}
function describe(photo: Photo): string {
  return `The family photograph. ${[...photo.wrong.filter((one) => one !== 'pym').map((one) => WENT_WRONG[one].wrong), ...photo.daft.map((one) => DAFT_ONES[one].caption), photo.wrong.includes('pym') ? 'Through the window you can see next door’s window, with the light on, and somebody in it.' : WENT_WRONG.pym.right].join(' ')}`;
}
/** Shows today’s photograph. */
function develop(quietly = false): void {
  const photo = photograph(day);
  const canvas = find<HTMLCanvasElement>('#print');
  paintPrint(canvas, photo, 1350);
  canvas.setAttribute('aria-label', describe(photo));
  canvas.classList.remove('developing');
  if (!quietly) {
    void canvas.offsetWidth;
    canvas.classList.add('developing');
    noises.shutter();
  }
  find('#dated').textContent = `Christmas ’73 (no. ${diary.count})`;
  find('#verdict').textContent = verdict(photo);
  const great = perfect(photo);
  const nearly = lovely(photo) && !great;
  find('#story').textContent = great
    ? `You wake up, and it’s raining. The radio’s playing something you’ve never heard before. Gran’s eating cold turkey and Mrs Pym’s asleep on the settee with Biscuit on her feet. It’s Boxing Day. It’s the best Boxing Day there’s ever been. It took you ${diary.count === 1 ? 'one Christmas' : `${diary.count} Christmases`} to get to it.`
    : nearly
      ? 'Everybody’s smiling. Dad’s blurry, but Dad’s always blurry. So why can you still hear that organ tuning up? Have another look at the photograph. Everybody’s in it. Well, nearly everybody.'
      : photo.daft.map((one) => DAFT_ONES[one].caption).join(' ');
  // Next door isn’t mentioned until everything else is right.
  const told = diary.album.some(lovely) || !photo.wrong.includes('pym');
  find('#outcomes').replaceChildren(...WRONGS.filter((one) => one !== 'pym' || told).map((one) => make('li', photo.wrong.includes(one) ? WENT_WRONG[one].wrong : WENT_WRONG[one].right, photo.wrong.includes(one) ? 'bad' : 'good')));
  const print_ = diary.album.find((one) => same(one, photo));
  find('#fresh').textContent = print_?.count === diary.count ? 'This one’s new. It goes in the album.' : 'You’ve got one just like this already.';
  find('#again').textContent = great ? 'Have another Christmas anyway' : 'Go to bed';
  circling = nearly ? performance.now() + (calm.matches ? 0 : 3200) : null;
  if (great && !quietly) noises.carol(false);
  if (!quietly) {
    find('#verdict').focus({ preventScroll: true });
    scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' });
  }
}
/** Somebody rings the window next door, in biro. */
function ring(now: number): void {
  if (circling === null || now < circling) return;
  const done = calm.matches ? 1 : Math.min(1, (now - circling) / 1100);
  const pen = find<HTMLCanvasElement>('#print').getContext('2d')!;
  pen.strokeStyle = '#e8452c';
  pen.lineWidth = 7;
  pen.lineCap = 'round';
  pen.beginPath();
  for (let i = 0; i <= 60 * done; i++) {
    const angle = (i / 60) * Math.PI * 2.25 - 2;
    const r = NEXT_DOOR.r + (i / 60) * 9;
    pen.lineTo(NEXT_DOOR.x + Math.cos(angle) * r, NEXT_DOOR.y + Math.sin(angle) * r * 0.94);
  }
  pen.stroke();
  if (done === 1) circling = null;
}

// ------------------------------------------------------------ The diary
function showDiary(): void {
  const spotted = WRONGS.filter((one) => (one === 'pym' ? diary.album.some(lovely) || diary.out !== null : diary.album.some((photo) => photo.wrong.includes(one))));
  const right = fixed(diary);
  find('#wrongs').replaceChildren(
    ...(spotted.length
      ? spotted.map((one) => {
          const row = make('li', '', right.includes(one) ? 'sorted' : '');
          const { name, wrong, hints } = WENT_WRONG[one];
          row.append(make('b', name), make('span', right.includes(one) ? 'I know how to put this right.' : wrong));
          const taken = diary.hints[one] ?? 0;
          for (const hint of hints.slice(0, taken)) row.append(make('q', hint));
          if (taken < hints.length && !right.includes(one))
            row.append(
              button(taken ? 'Another hint' : 'A hint', `hint:${one}`, 'plain', () => {
                diary = { ...diary, hints: { ...diary.hints, [one]: taken + 1 } };
                keep();
                showDiary();
                (document.querySelector<HTMLElement>(`[data-id="hint:${one}"]`) ?? find('#diary-name + h3')).focus();
              }),
            );
          return row;
        })
      : [make('li', 'Nothing yet. It’s going to be a lovely day.')]),
  );
  const known = HAPPENINGS.filter(({ id }) => diary.notes[id]);
  find('#notes').replaceChildren(
    ...(known.length
      ? known.map((one) => {
          const row = make('li');
          row.append(make('time', clock(one.at)), ' ', diary.notes[one.id] === 'seen' ? one.note : `(only heard it) ${one.heard ?? one.note}`);
          return row;
        })
      : [make('li', 'It’s Christmas. That’s all so far.')]),
  );
  const chart = find('#chart');
  const wide = make('div', '', 'wide');
  const hours = make('div', '', 'hours');
  for (let t = 0; t < LAST; t += 6) {
    const hour = make('span', clock(t));
    hour.style.left = `${(t / LAST) * 100}%`;
    hours.append(hour);
  }
  wide.append(hours);
  for (const who of PEOPLE) {
    const line = diary.seen[who];
    if (!line) continue;
    const row = make('div', '', 'who');
    row.append(make('b', NAMES[who]));
    const track = make('div', '', 'track');
    for (let t = 0; t <= LAST; ) {
      const room = remembered(diary, who, t);
      let end = t + 1;
      while (end <= LAST && remembered(diary, who, end) === room) end++;
      if (room && t < LAST) {
        const part = make('span', SHORT[room], `in-${room}`);
        part.title = `${NAMES[who]}, ${clock(t)} to ${clock(Math.min(end, LAST))}: ${SHORT[room]}`;
        part.style.left = `${(t / LAST) * 100}%`;
        part.style.width = `${((Math.min(end, LAST) - t) / LAST) * 100}%`;
        track.append(part);
      }
      t = end;
    }
    row.append(track);
    wide.append(row);
  }
  chart.replaceChildren(wide);
}
function showAlbum(): void {
  const prints = find('#prints');
  prints.replaceChildren(
    ...diary.album.map((photo) => {
      const row = make('li');
      const canvas = make('canvas');
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', describe(photo));
      paintPrint(canvas, photo, 450);
      row.append(canvas, make('span', `No. ${photo.count}. ${verdict(photo)}`));
      return row;
    }),
  );
  if (!diary.album.length) prints.append(make('li', 'It’s empty. Dad takes the photograph at six o’clock.', 'empty'));
  const got = daftFound(diary);
  find('#daft').replaceChildren(
    ...DAFT.map((one) => {
      const row = make('li', '', got.includes(one) ? 'got' : '');
      row.append(make('b', got.includes(one) ? DAFT_ONES[one].name : '?'), make('span', got.includes(one) ? DAFT_ONES[one].caption : DAFT_ONES[one].clue));
      return row;
    }),
  );
  find('#forget').textContent = 'Forget every Christmas and start again';
  find('#forget').hidden = diary.count === 0;
}
for (const [opener, id, fill] of [['#open-diary', '#diary', showDiary], ['#open-album', '#album', showAlbum], ['#see-album', '#album', showAlbum]] as const) {
  const dialog = find<HTMLDialogElement>(id);
  find(opener).addEventListener('click', () => {
    if (busy) return;
    fill();
    dialog.showModal();
    dialog.scrollTop = 0;
  });
}
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('.shut')!.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
}
let asked = 0;
find('#forget').addEventListener('click', () => {
  const button = find('#forget');
  if (button.textContent !== 'Really? Press again to forget them all') {
    button.textContent = 'Really? Press again to forget them all';
    asked = performance.now();
    return;
  }
  // Not on the second half of a double click.
  if (performance.now() - asked < 700) return;
  diary = BLANK;
  day = MORNING;
  lines = [];
  circling = null;
  keep();
  find<HTMLDialogElement>('#album').close();
  show();
  find('#begin').focus();
});

// ------------------------------------------------------------ Buttons and keys
find('#begin').addEventListener('click', () => wake([], []));
find('#again').addEventListener('click', () => wake([], diary.did));
find('#wait').addEventListener('click', () => void once('wait'));
find('#linger').addEventListener('click', linger);
function showSound(): void {
  find('#sound').setAttribute('aria-pressed', String(noises.playing));
}
function mute(): void {
  noises.playing = !noises.playing;
  save(SOUND_AS, noises.playing ? 'on' : 'off');
  showSound();
  if (noises.playing) noises.tick();
}
find('#sound').addEventListener('click', mute);
addEventListener('keydown', (event) => {
  // A held key shouldn’t spend the whole of Christmas.
  if (event.repeat && (event.key === 'Enter' || event.key === ' ') && event.target instanceof HTMLButtonElement) event.preventDefault();
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.key.toLowerCase() === 'm') mute();
});

function frame(now: number): void {
  requestAnimationFrame(frame);
  const spent = Math.min(0.1, (now - drawn) / 1000);
  // Doll’s houses don’t need sixty frames a second when nobody’s moving.
  if (now - drawn < (busy ? 0 : 30)) return;
  drawn = now;
  if (document.body.dataset.stage === 'photo') ring(now);
  else house.draw(day, memories(), calm.matches ? 0 : now / 1000, spent, calm.matches);
}
void document.fonts.load('400 14px Schoolbell').then(
  () => house.repaint(),
  () => undefined,
);
showSound();
if (diary.count > 0) {
  look();
  lines = [{ text: day.t === 0 ? morning(diary.count) : `It’s still Christmas. It’s ${clock(day.t)}.`, how: 'seen', t: day.t }];
}
show();
if (day.t >= LAST) develop(true);
requestAnimationFrame(frame);
