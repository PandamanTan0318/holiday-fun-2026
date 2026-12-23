import { Sound } from './audio';
import { alibi, capital, flaw, named, openCase, STAY, tipsy, type Case } from './cases';
import { guestArt, PORTER, type Mood } from './guests';
import { KINDS } from './kinds';
import { BOOK_AS, MUTED_AS, nightAfter, readBook, writeBook, type Mark } from './store';
import { treatFor } from './treats';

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
function save(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Play on without it.
  }
}

const rooms = find<HTMLElement>('#rooms');
const accuse = find<HTMLButtonElement>('#accuse');
const next = find<HTMLButtonElement>('#next');
const help = find<HTMLButtonElement>('#help');
const wipe = find<HTMLButtonElement>('#wipe');
const rack = find<HTMLElement>('#rack');
const soundButton = find<HTMLButtonElement>('#sound');

const book = readBook(read(BOOK_AS));
const sound = new Sound(read(MUTED_AS) !== 'yes');
const COUNT = ['no', 'one', 'two', 'three'] as const;

let told: Case;
let marks: Mark[] = [];
let done = false;
/** Whether this night can still be solved at the first go without help. */
let clean = true;

const picked = (mark: Mark): number[] => marks.flatMap((m, room) => (m === mark ? [room] : []));
const say = (text: string): void => {
  find('#said').textContent = text;
};

function remember(): void {
  book.night = told.night;
  book.marks = done ? [] : marks;
  book.clean = done || clean;
  save(BOOK_AS, writeBook(book));
}

function open(night: number, saved: Mark[] = [], unaided = true): void {
  told = openCase(night);
  marks = told.guests.map((_, room) => saved[room] ?? 0);
  done = false;
  clean = unaided;
  const { rules } = told;
  const thieves = rules.thieves;
  find('#night').textContent = night > STAY ? `Extra night ${night - STAY}` : `Night ${night}`;
  find('#brief').textContent =
    `Somebody has eaten ${treatFor(night).name}. ` +
    (thieves === 1 ? 'One guest did it, and thieves always lie.' : `${capital(COUNT[thieves])} guests did it together, and thieves always lie.`) +
    (rules.eggnog ? '' : ' Everyone else tells the truth.');
  const twists = [
    rules.eggnog ? 'One innocent guest drank the eggnog and has got it wrong too. Everyone else tells the truth.' : '',
    rules.sleepers ? 'One guest is asleep and says nothing. They could still be a thief.' : '',
  ].filter(Boolean);
  find('#twist').textContent = twists.join(' ');
  find<HTMLElement>('#twist').hidden = !twists.length;
  find('#plate').innerHTML = plate(night);
  say(
    marks.some(Boolean)
      ? 'Your marks are as you left them.'
      : night === 1
        ? 'Tap a guest to suspect them. Tap again to rule them out.'
        : `Who’s lying? Pick ${thieves === 1 ? 'a suspect' : `${COUNT[thieves]} suspects`}.`,
  );
  drawRooms();
  drawRack();
  refresh();
  remember();
}

/** An empty plate, with a faint idea of what was on it. */
const plate = (night: number): string => `
  <ellipse cx="70" cy="96" rx="58" ry="11" fill="#e9b94c"/><ellipse cx="70" cy="92" rx="58" ry="11" fill="#fff6e6"/><ellipse cx="70" cy="92" rx="42" ry="6.500" fill="#ecd9c4"/>
  <g class="ghost" transform="translate(23 29) scale(.94)">${treatFor(night).art}</g>
  <g fill="#a8702b"><circle cx="38" cy="93" r="2.400"/><circle cx="58" cy="95" r="1.800"/><circle cx="92" cy="94" r="2.600"/><circle cx="101" cy="91" r="1.600"/></g>
  <path d="M18 90V66a52 52 0 0 1 104 0v24" fill="#fff" fill-opacity=".16" stroke="#fff" stroke-opacity=".75" stroke-width="3"/><path d="M32 66a38 38 0 0 1 22-34" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-opacity=".8"/><circle cx="70" cy="9" r="6" fill="#e9b94c"/>`;

function drawRooms(): void {
  rooms.style.setProperty('--columns', String(told.columns));
  rooms.style.setProperty('--floors', String(told.guests.length / told.columns));
  rooms.classList.remove('over');
  rooms.replaceChildren(
    ...told.guests.map((guest, room) => {
      const item = document.createElement('li');
      const said = told.statements[room];
      item.innerHTML = `<button type="button" class="room" data-paper="${Math.floor(room / told.columns) % 4}">
        <span class="window"><svg viewBox="0 -14 120 126" preserveAspectRatio="xMidYMax meet" aria-hidden="true"></svg><span class="hanger"></span></span>
        <span class="card"><b></b><span class="words"></span><i class="stamp" hidden></i></span></button>`;
      item.querySelector('b')!.textContent = capital(guest.kind);
      item.querySelector('.words')!.textContent = said ? `“${said.text}”` : 'Zzz…';
      if (!said) item.classList.add('asleep');
      const button = item.querySelector('button')!;
      button.style.setProperty('--late', `${-(room * 1.37) % 6}s`);
      button.addEventListener('click', () => mark(room, ((marks[room]! + 1) % 3) as Mark));
      button.addEventListener('contextmenu', (event) => {
        // Long presses on touch screens also land here, and those only want to read.
        if (event.pointerType === 'touch') return;
        event.preventDefault();
        mark(room, marks[room] === 2 ? 0 : 2);
      });
      const point = (on: boolean): void => {
        [...rooms.children].forEach((other, i) => other.classList.toggle('meant', on && !done && !!said?.about.includes(i)));
      };
      button.addEventListener('pointerenter', () => point(true));
      button.addEventListener('pointerleave', () => point(false));
      button.addEventListener('focus', () => point(button.matches(':focus-visible')));
      button.addEventListener('blur', () => point(false));
      return item;
    }),
  );
  told.guests.forEach((_, room) => paint(room, told.statements[room] ? 'awake' : 'asleep'));
}

function paint(room: number, mood: Mood): void {
  const guest = told.guests[room]!;
  const art = guestArt(guest, told.night * 5 + room, mood);
  const loot = mood === 'caught' ? `<g transform="translate(28 72) scale(.64)">${treatFor(told.night).art}</g>` : '';
  rooms.children[room]!.querySelector('svg')!.innerHTML = `<g class="guest">${art}${loot}</g>`;
}

const HANGER = ['', 'Suspect', 'Ruled out'] as const;

function mark(room: number, to: Mark): void {
  if (done) return;
  marks[room] = to;
  if (to === 1 && told.statements[room]) sound.mumble(KINDS[told.guests[room]!.kind].voice);
  refresh();
  remember();
}

function refresh(): void {
  const suspects = picked(1);
  const need = told.rules.thieves;
  [...rooms.children].forEach((item, room) => {
    const button = item.querySelector('button')!;
    const state = marks[room]!;
    button.dataset.mark = String(state);
    button.querySelector('.hanger')!.textContent = done ? '' : HANGER[state];
    const guest = told.guests[room]!;
    const wearing = [guest.wears.hat && 'a hat', guest.wears.scarf && 'a scarf', guest.wears.glasses && 'glasses'].filter(Boolean).join(', ') || 'nothing special';
    const stamp = button.querySelector<HTMLElement>('.stamp')!;
    button.setAttribute(
      'aria-label',
      `${capital(guest.kind)}, wearing ${wearing}. ${told.statements[room]?.text ?? 'Asleep.'}${done && !stamp.hidden ? ` ${stamp.textContent}.` : ''}${!done && state ? ` ${HANGER[state]}.` : ''}`,
    );
  });
  accuse.disabled = suspects.length !== need;
  accuse.textContent =
    suspects.length === need
      ? `Accuse ${need < 3 ? named(told, suspects) : 'all three'}`
      : suspects.length > need
        ? `Too many suspects: pick ${COUNT[need]}`
        : need === 1
          ? 'Pick a suspect'
          : `Pick ${COUNT[need]} suspects (${suspects.length} so far)`;
  accuse.hidden = help.hidden = wipe.hidden = done;
  next.hidden = !done;
  wipe.disabled = !marks.some(Boolean);
}

function judge(): void {
  const suspects = picked(1);
  const problem = flaw(told, suspects);
  const porter = find('#porter');
  porter.classList.remove('nod', 'shake');
  void porter.getBoundingClientRect(); // Starts the animation again.
  if (problem) {
    clean = false;
    sound.wrong();
    porter.classList.add('shake');
    const blamed = suspects.find((room) => !told.thieves.includes(room))!;
    const { kind } = told.guests[blamed]!;
    // With one suspect, being wrong clears them. With more, the player should not learn which.
    if (suspects.length === 1) {
      say(`“${KINDS[kind].huff}” ${problem}`);
      marks[blamed] = 2;
    } else {
      say(problem);
    }
    refresh();
    remember();
    // Clearing the only suspect switches the button off.
    if (accuse.disabled) rooms.children[blamed]!.querySelector('button')!.focus({ preventScroll: true });
    return;
  }
  done = true;
  const before = book.solved.get(told.night);
  if (before !== 'star') book.solved.set(told.night, clean ? 'star' : 'solved');
  sound.right();
  porter.classList.add('nod');
  told.thieves.forEach((room, i) => sound.mumble(KINDS[told.guests[room]!.kind].voice, 1.2 + i * 0.4));
  const drinker = tipsy(told, told.thieves);
  rooms.classList.add('over');
  [...rooms.children].forEach((item, room) => {
    item.classList.remove('meant');
    const caught = told.thieves.includes(room);
    item.classList.toggle('caught', caught);
    const words = item.querySelector('.words')!;
    const stamp = item.querySelector<HTMLElement>('.stamp')!;
    stamp.hidden = !told.statements[room];
    stamp.textContent = caught ? 'Lie' : room === drinker ? 'Eggnog' : 'True';
    if (!caught) return;
    paint(room, 'caught');
    if (!told.statements[room]) words.textContent = '“…busted.”';
  });
  const { kind } = told.guests[told.thieves[0]!]!;
  const all = [...Array(STAY).keys()].every((i) => book.solved.has(i + 1));
  say(
    `“${KINDS[kind].confession.slice(0, -1)},” says the ${kind}. ${clean ? 'Solved at the first go, so your key gets a gold star.' : 'Case closed.'}` +
      (all && told.night <= STAY && !before ? ' That’s all twelve nights. Stay as long as you like.' : ''),
  );
  const after = nightAfter(book, told.night, STAY);
  next.textContent = after > STAY ? `Stay for extra night ${after - STAY}` : `On to night ${after}`;
  next.onclick = () => {
    sound.bell();
    open(after);
    const heading = find<HTMLElement>('#night');
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  };
  refresh();
  drawRack();
  remember();
  next.focus({ preventScroll: true });
}

function drawRack(): void {
  const nights = Array.from({ length: STAY }, (_, i) => i + 1);
  // Later nights share the last hook.
  const extra = told.night > STAY ? [told.night] : nights.every((night) => book.solved.has(night)) ? [nightAfter(book, STAY, STAY)] : [];
  rack.replaceChildren(
    ...[...nights, ...extra].map((night) => {
      const key = document.createElement('button');
      const grade = book.solved.get(night);
      key.type = 'button';
      key.className = 'key';
      key.dataset.grade = grade ?? '';
      if (night === told.night) key.setAttribute('aria-current', 'true');
      const label = night > STAY ? `Extra night ${night - STAY}` : `Night ${night}`;
      key.setAttribute('aria-label', label + (grade === 'star' ? ', solved with a star' : grade ? ', solved' : ''));
      key.innerHTML = `<svg viewBox="0 0 44 60" aria-hidden="true"><circle cx="22" cy="5" r="4" fill="#3b1226"/><circle cx="22" cy="12" r="7" fill="none" stroke="#f3cf73" stroke-width="3"/><path class="fob" d="M22 17C36 24 41 34 41 42a19 16 0 0 1-38 0C3 34 8 24 22 17z"/>${
        grade === 'star' ? '<path fill="#fff6e6" d="M22 40l2.600 5.400 6 .8-4.400 4.100 1.100 5.900-5.300-2.900-5.300 2.900 1.100-5.900-4.400-4.100 6-.8z"/>' : grade ? '<path fill="none" stroke="#fff6e6" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="m16 48 5 5 8-10"/>' : ''
      }</svg><span>${night > STAY ? `+${night - STAY}` : night}</span>`;
      key.addEventListener('click', () => {
        sound.bell();
        open(night);
        // The rack has been drawn again, with a new key in this one's place.
        rack.querySelector<HTMLElement>('[aria-current]')?.focus({ preventScroll: true });
      });
      return key;
    }),
  );
}

accuse.addEventListener('click', judge);
help.addEventListener('click', () => {
  const room = alibi(told, picked(2));
  if (room === undefined) {
    say('You’ve ruled out everyone I would. Look at who’s left.');
    return;
  }
  clean = false;
  sound.bell();
  marks[room] = 2;
  const spots = ['polishing the bell with me', 'losing to me at cards', 'helping me shovel the steps', 'asleep in the lobby, snoring'];
  say(`${capital(named(told, [room]))} was ${spots[(told.night + room) % spots.length]!} all evening. It wasn’t them.`);
  refresh();
  remember();
});
wipe.addEventListener('click', () => {
  marks = marks.map(() => 0);
  say('A fresh start. Who’s lying?');
  refresh();
  remember();
  rooms.querySelector('button')!.focus({ preventScroll: true });
});

function toggleSound(): void {
  const on = sound.toggle();
  save(MUTED_AS, on ? 'no' : 'yes');
  soundButton.setAttribute('aria-pressed', String(on));
  if (on) sound.bell();
}
soundButton.setAttribute('aria-pressed', String(sound.audible));
soundButton.addEventListener('click', toggleSound);
addEventListener('keydown', (event) => {
  if (event.repeat) {
    // A held key must not press the button that the first press led to.
    if (event.key === 'Enter') event.preventDefault();
    return;
  }
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.key.toLowerCase() === 'm') toggleSound();
  if (event.key.toLowerCase() === 'x') {
    const room = [...rooms.children].findIndex((item) => item.contains(document.activeElement));
    if (room >= 0) mark(room, marks[room] === 2 ? 0 : 2);
  }
});

find('#porter').innerHTML = PORTER;
find('#firs').innerHTML = [40, 110, 190, 300, 1190, 1290, 1360, 1450, 1540]
  .map((x, i) => {
    const s = 0.8 + ((i * 7) % 5) * 0.14;
    return `<path transform="translate(${x} ${742 + ((i * 13) % 4) * 14}) scale(${s})" d="M0-120 26-74H14l24 36H22L46 0H-46l24-38h-16l24-36h-12z"/><path fill="#fff" transform="translate(${x} ${742 + ((i * 13) % 4) * 14}) scale(${s})" d="M0-120 26-74q-14-8-22 0-12-8-30 0zM-24-46l-14 8q12-2 20 2 14-8 26 0 12-6 30-2l-12-14q-26 10-50 6z"/>`;
  })
  .join('');
find('#snow').innerHTML = Array.from({ length: 36 }, (_, i) => `<i style="left:${(i * 61.8) % 100}%;--size:${3 + (i % 4) * 1.5}px;--fall:${11 + (i % 7) * 2.3}s;--late:${-((i * 3.7) % 24)}s"></i>`).join('');

const solvedBefore = book.solved.has(book.night);
open(solvedBefore ? nightAfter(book, book.night, STAY) : book.night, solvedBefore ? [] : book.marks, solvedBefore || book.clean);
