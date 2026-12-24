import { Sound } from './audio';
import { figure, faceOf, type Face } from './figures';
import { capital, isElephant, SHELF, the, type Gift } from './gifts';
import { CAST, type GuestId } from './guests';
import { house, HOUSES, type House } from './parties';
import { hearts, MOST, mood, Party, YOU, type Happening, type Move } from './party';
import { decorate } from './room';
import { bringHome, invitations, MUTED_AS, read, resume, SAVED_AS, type Saved } from './store';
import { FELT, POLITE, RAVES, verdict, Voices } from './talk';
import { parcel, thing as picture } from './things';

function find<T extends HTMLElement = HTMLElement>(selector: string, within: ParentNode = document): T {
  const element = within.querySelector<T>(selector);
  if (!element) throw new Error(`Missing ${selector}`);
  return element;
}

function load(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // Storage can be blocked.
  }
}

function store(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false; // Then it lasts as long as the page does.
  }
}

/** One evening, as the page has it. */
interface Evening {
  readonly number: number;
  readonly seed: number;
  readonly house: House;
  readonly party: Party;
  readonly voices: Voices;
  readonly moves: Move[];
  /** The button for each thing, which lies on the heap or in a lap. */
  readonly things: readonly HTMLButtonElement[];
  /** By seat. The player has a lap too. */
  readonly laps: readonly HTMLElement[];
  readonly guests: readonly (HTMLElement | null)[];
}

type Picked = { readonly thing: number } | { readonly seat: number } | null;

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const sound = new Sound(load(MUTED_AS) !== 'yes');
const news = find('#news');
const detail = find('#detail');
const actions = find('#actions');
const wall = find('#wall');
const heap = find('#heap');
const list = find('#guests');
const invitation = find<HTMLDialogElement>('#invitation');
const results = find<HTMLDialogElement>('#results');
const shelf = find<HTMLDialogElement>('#shelf');

/** Kept here too, for when storage is blocked or full. */
let saved: Saved = read(load(SAVED_AS));
let isStored = true;
let evening: Evening | null = null;
let picked: Picked = null;
/** Something is being shown, so the player has to wait. */
let busy = false;
let hurried = false;
/** Each ends a wait that is going on. */
const waits = new Set<() => void>();

function save(change: (was: Saved) => Saved): void {
  // Another tab may have been to a party in the meantime.
  const stored = isStored ? load(SAVED_AS) : null;
  saved = change(stored === null ? saved : read(stored));
  isStored = store(SAVED_AS, JSON.stringify(saved));
}

function wait(ms: number): Promise<void> {
  if (hurried) return Promise.resolve();
  return new Promise<void>((resolve) => {
    const done = (): void => {
      clearTimeout(timer);
      waits.delete(done);
      resolve();
    };
    const timer = setTimeout(done, ms);
    waits.add(done);
  }).then(untilWatched);
}

function stopWaiting(): void {
  for (const done of [...waits]) done();
}

/** Nothing goes on behind the house rules, or while nobody can see it. */
async function untilWatched(): Promise<void> {
  while (invitation.open || document.hidden) {
    await new Promise<void>((resolve) => {
      const done = (): void => {
        invitation.removeEventListener('close', done);
        document.removeEventListener('visibilitychange', done);
        resolve();
      };
      invitation.addEventListener('close', done);
      document.addEventListener('visibilitychange', done);
    });
  }
}

/** Long enough to read it. */
const reading = (text: string): number => 900 + text.length * 38;

const nameOf = (seat: number): string => {
  const guest = evening!.party.seats[seat]!.guest;
  return guest ? CAST[guest].name : 'you';
};
const guestAt = (seat: number): GuestId | null => evening!.party.seats[seat]!.guest;
const giftOf = (thing: number): Gift => evening!.party.things[thing]!.gift;

// The hall

function drawHall(): void {
  document.body.dataset.scene = 'hall';
  find('#hall').hidden = false;
  find('#party').hidden = true;
  find('#rules').hidden = find('#leave').hidden = true;
  find('#where').textContent = '';
  decorate(wall, 0);
  find('#mascot').innerHTML = picture('elephant') + [7, 2, 9].map(parcel).join('');

  const carryOn = find('#carry-on');
  carryOn.hidden = !saved.unfinished;
  if (saved.unfinished) carryOn.textContent = `Carry on at ${inSentence(house(saved.unfinished.party).name)}`;
  find('#open-shelf').textContent = saved.shelf.length ? `Your shelf: ${saved.shelf.length} of ${SHELF.length}` : 'Your shelf';

  const invites = find('#invitations');
  invites.replaceChildren(
    ...Array.from({ length: invitations(saved) }, (_, i) => i)
      // Of the ones after the sixth, only the newest.
      .filter((number) => number < HOUSES.length || number === saved.been)
      .map((number) => {
        const { name, about, elephants } = house(number);
        const open = number <= saved.been;
        const item = document.createElement('li');
        const button = document.createElement('button');
        button.type = 'button';
        button.disabled = !open;
        const won = saved.won.includes(number);
        button.innerHTML = `<strong></strong><span></span><em></em>${won ? '<svg class="rosette" viewBox="0 0 40 50" aria-hidden="true"><path fill="#a82f1c" d="M10 26 4 48l9-4 5 5 4-20zM30 26l6 22-9-4-5 5-4-20z"/><circle cx="20" cy="18" r="17" fill="#d9452e"/><circle cx="20" cy="18" r="11" fill="#fff3da"/><path fill="#d9452e" d="M20 25q-9-6-6-11 3-3 6 1 3-4 6-1 3 5-6 11z"/></svg>' : ''}`;
        find('strong', button).textContent = name;
        find('span', button).textContent = open ? about : 'Your invitation is in the post.';
        find('em', button).textContent = !open ? '' : won ? 'Happiest guest' : number < saved.been ? 'You’ve been' : elephants ? `${elephants === 1 ? 'An elephant' : elephants === 2 ? 'Two elephants' : 'Three elephants'} coming` : 'No elephants';
        button.addEventListener('click', () => invite(number));
        item.append(button);
        return item;
      }),
  );
}

/** "Drinks next door" after "at", but names stay as they are. */
const inSentence = (name: string): string => name.replace(/^The (?!Hend)/, 'the ').replace(/^Drinks/, 'drinks').replace(/^Bring/, 'bring').replace(/^Your/, 'your').replace(/^Both/, 'both').replace(/^Upstairs/, 'upstairs');

function invite(number: number): void {
  const party = house(number);
  // The seed is picked here so that the wish on the invitation is the one you get.
  const seed = crypto.getRandomValues(new Uint32Array(1))[0]!;
  showRules(party, new Party(party, seed));
  const goIn = find('#go-in');
  goIn.textContent = 'Go in';
  goIn.onclick = () => {
    invitation.close();
    begin(number, seed, []);
  };
  openInvitation();
}

/** From the top, though the button at the bottom has the focus. */
function openInvitation(): void {
  invitation.showModal();
  invitation.scrollTop = 0;
}

function showRules(party: House, dealt: Party): void {
  find('#last-go').textContent = `You go first, which is the worst go. So you get the last go too, and may swap with anybody${party.limit === Infinity ? '.' : ' whose present isn’t safe. Once a present’s been taken twice, it’s safe.'}`;
  find('#host').textContent = party.name;
  find('#rule').textContent = party.rule;
  find('#wants').innerHTML = `This year, ${wish(dealt)}`;
}

function wish(party: Party): string {
  const { loves, dislikes } = party.seats[YOU]!;
  return `you’d like something ${loves.map((tag) => `<b class="tag love">${tag}</b>`).join(' or ')}, and nothing <b class="tag hate">${dislikes}</b>.`;
}

// The party

function begin(number: number, seed: number, moves: readonly Move[]): void {
  const left = moves.length ? resume({ party: number, seed, moves }) : null;
  const party = left ?? new Party(house(number), seed);
  const { seats } = party;
  document.body.dataset.scene = 'party';
  find('#hall').hidden = true;
  find('#party').hidden = false;
  find('#rules').hidden = find('#leave').hidden = false;
  find('#where').textContent = find('#party-name').textContent = party.house.name;
  decorate(wall, party.house.paper);
  list.style.setProperty('--count', String(seats.length - 1));
  list.dataset.count = String(seats.length - 1);
  list.dataset.limitless = String(party.house.limit === Infinity);

  const guests = seats.map(({ guest }, seat) => (guest ? drawGuest(guest, seat) : null));
  list.replaceChildren(...guests.filter((guest) => guest !== null));
  const laps = seats.map((_, seat) => (seat === YOU ? find('#lap') : find('.lap', guests[seat]!)));
  for (const old of laps[YOU]!.querySelectorAll('.thing')) old.remove();
  const things = party.things.map((_, i) => drawThing(i));
  evening = { number, seed, house: party.house, party, voices: new Voices(seed % 5), moves: [...moves], things, laps, guests };
  heap.replaceChildren(...things.map((button, i) => {
    const spot = document.createElement('li');
    // Shorter parcels in front would hide nothing, but a heap leans.
    spot.style.setProperty('--lean', `${((i * 37) % 9) - 4}deg`);
    if (party.things[i]!.where === 'heap') spot.append(button);
    return spot;
  }));
  party.things.forEach((_, i) => {
    dress(i);
    const holder = party.holder(i);
    if (holder !== null) laps[holder]!.append(things[i]!);
  });
  const { loves, dislikes } = seats[YOU]!;
  find('#wish').innerHTML = `You want ${loves.map((tag) => `<b class="tag love">${tag}</b>`).join(' or ')}, not <b class="tag hate">${dislikes}</b>.`;
  picked = null;
  rest();
  settleFloor();
  yourGo(left ? 'You’re back. Nobody noticed. ' : '');
  news.focus({ preventScroll: true });
}

function drawGuest(guest: GuestId, seat: number): HTMLElement {
  const item = document.createElement('li');
  item.className = 'guest';
  item.dataset.guest = guest;
  item.innerHTML = `<button type="button" class="person" aria-label="${capital(CAST[guest].name)}">${figure(guest, guest === 'ted' ? 'away' : 'calm')}<span class="name"></span></button><div class="lap"></div><span class="badge" aria-hidden="true"></span><p class="bubble" hidden></p>`;
  const [, kin = '', short = ''] = /^(Uncle |Aunt |Cousin |Grandad |the |Nana )?(.*)$/.exec(CAST[guest].name)!;
  find('.name', item).innerHTML = `<span class="kin">${capital(kin)}</span><span class="short">${short}</span>`;
  find('.person', item).addEventListener('click', () => pick({ seat }));
  return item;
}

function drawThing(thing: number): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'thing';
  button.addEventListener('click', () => pick({ thing }));
  return button;
}

/** Draw a thing as it is now: wrapped, felt, open or safe. */
function dress(thing: number): void {
  const { party, things } = evening!;
  const button = things[thing]!;
  const { gift, where, felt } = party.things[thing]!;
  const open = where !== 'heap';
  if (button.dataset.open !== String(open)) {
    button.dataset.open = String(open);
    button.innerHTML = open ? picture(gift.id) : parcel(thing + evening!.number * 3);
  }
  button.classList.toggle('she', open && isElephant(gift));
  const safe = open && party.isSafe(thing);
  button.classList.toggle('safe', safe);
  button.dataset.taken = String(party.things[thing]!.taken);
  button.querySelector('.label')?.remove();
  if (!open && felt) {
    const label = document.createElement('span');
    label.className = 'label';
    label.textContent = felt === 'hush' ? '…?' : felt;
    button.append(label);
  }
  const holder = party.holder(thing);
  button.setAttribute('aria-label', !open ? `Parcel ${thing + 1}${felt ? (felt === 'hush' ? ', suspiciously quiet' : `, feels ${felt}`) : ''}` : `${capital(gift.name)}${holder === null ? '' : holder === YOU ? ', yours' : `, ${nameOf(holder)}’s`}${safe ? ', safe' : ''}`);
}

/** Which seat a thing is in on the page, which can be a step behind the party. */
function lapOf(thing: number): number | null {
  const { laps, things } = evening!;
  const seat = laps.findIndex((lap) => lap.contains(things[thing]!));
  return seat < 0 ? null : seat;
}

function heldAt(seat: number): number | null {
  const { laps, things } = evening!;
  const thing = things.findIndex((button) => laps[seat]!.contains(button));
  return thing < 0 ? null : thing;
}

// Faces

function setFace(seat: number, face: Face): void {
  const { guests } = evening!;
  const guest = guestAt(seat);
  const item = guests[seat];
  if (!guest || !item || item.dataset.face === face) return;
  item.dataset.face = face;
  find<HTMLElement & SVGElement>('.face', item).innerHTML = faceOf(guest, face);
}

function look(seat: number, at: Element | null): void {
  const item = evening!.guests[seat];
  if (!item) return;
  let x = 0;
  let y = 0;
  if (at) {
    const from = item.getBoundingClientRect();
    const to = at.getBoundingClientRect();
    x = to.left + to.width / 2 - (from.left + from.width / 2);
    y = to.top + to.height / 2 - (from.top + from.height * 0.4);
    const far = Math.hypot(x, y) || 1;
    x = (x / far) * 4.2;
    y = (y / far) * 4.6;
  }
  item.style.setProperty('--look-x', `${x.toFixed(1)}px`);
  item.style.setProperty('--look-y', `${y.toFixed(1)}px`);
}

/** Everybody looks at a present, and shows what they think of it. */
function gaze(thing: number, but: readonly number[] = []): void {
  const { party, guests, things } = evening!;
  party.seats.forEach((seat, i) => {
    if (!seat.guest) return;
    look(i, things[thing]!);
    if (but.includes(i)) return;
    const feels = mood(seat, giftOf(thing));
    setFace(i, seat.guest === 'ted' && feels === 'meh' ? 'away' : feels);
    guests[i]!.dataset.feels = feels;
  });
}

/** Back to how they feel about what they have. */
function rest(): void {
  const { party, guests } = evening!;
  party.seats.forEach((seat, i) => {
    if (!seat.guest) return;
    delete guests[i]!.dataset.feels;
    look(i, null);
    const thing = heldAt(i);
    const feels: Face = thing === null ? 'calm' : mood(seat, giftOf(thing));
    setFace(i, seat.guest === 'ted' ? 'away' : feels === 'wow' ? 'smile' : feels);
  });
}

function say(seat: number, text: string): void {
  hush();
  const item = evening!.guests[seat];
  if (!item || !text) return;
  const bubble = find('.bubble', item);
  bubble.textContent = text;
  bubble.hidden = false;
  bubble.style.removeProperty('--shift');
  // Kept on the screen, whoever is speaking.
  const { left: start, width } = item.getBoundingClientRect();
  const left = start + width / 2 - bubble.offsetWidth / 2;
  const right = left + bubble.offsetWidth;
  const edge = find('#party').getBoundingClientRect();
  const shift = left < edge.left + 6 ? edge.left + 6 - left : right > edge.right - 6 ? edge.right - 6 - right : 0;
  bubble.style.setProperty('--shift', `${shift}px`);
}

function hush(): void {
  for (const bubble of list.querySelectorAll<HTMLElement>('.bubble')) bubble.hidden = true;
}

// What happens

async function move(thing: number, to: HTMLElement): Promise<void> {
  const button = evening!.things[thing]!;
  const focused = document.activeElement === button;
  const from = button.getBoundingClientRect();
  to.append(button);
  if (to === evening!.laps[YOU] || from.top > innerHeight / 2) drawLap();
  if (focused) button.focus({ preventScroll: true });
  if (calm.matches || hurried) return;
  const now = button.getBoundingClientRect();
  if (!now.width) return;
  button.style.zIndex = '5';
  const x = from.left + from.width / 2 - now.left - now.width / 2;
  const y = from.top + from.height / 2 - now.top - now.height / 2;
  const flight = button.animate(
    [
      { transform: `translate(${x}px, ${y}px) scale(${from.width / now.width})` },
      { transform: `translate(${x * 0.45}px, ${y * 0.45 - 40}px) scale(${(from.width / now.width + 1) / 2 + 0.12}) rotate(${x > 0 ? -8 : 8}deg)`, offset: 0.55 },
      { transform: 'none' },
    ],
    { duration: 620, easing: 'cubic-bezier(.4,0,.3,1)' },
  );
  await Promise.race([flight.finished.catch(() => undefined), wait(640)]);
  flight.cancel();
  button.style.removeProperty('z-index');
}

/** What is in the player's lap, and what they think of it. */
function drawLap(): void {
  const mine = heldAt(YOU);
  find('#own').textContent = mine === null ? 'You have nothing yet.' : `Yours: ${the(giftOf(mine))}`;
  find('#lap').querySelector('.hearts')?.remove();
  if (mine !== null) find('#lap').insertAdjacentHTML('beforeend', heartsOf(hearts(evening!.party.seats[YOU]!, giftOf(mine))));
}

function tell(text: string): void {
  news.textContent = text;
}

/** Show one thing that happened. The party itself is already past it. */
async function show(happening: Happening): Promise<void> {
  const { party, voices, laps, things, guests } = evening!;
  const here = evening;
  const gone = (): boolean => evening !== here;
  switch (happening.what) {
    case 'turn': {
      const { seat, why } = happening;
      for (const guest of guests) guest?.classList.remove('going');
      guests[seat]?.classList.add('going');
      find('#me').classList.toggle('going', seat === YOU);
      if (seat === YOU) return;
      hush();
      rest();
      tell(why === 'next' ? `${capital(nameOf(seat))}’s go.` : `${capital(nameOf(seat))} gets another go.`);
      await wait(750);
      return;
    }
    case 'feel': {
      sound.shake();
      if (!calm.matches) things[happening.thing]!.animate([0, -9, 8, -7, 5, 0].map((turn) => ({ transform: `rotate(${turn}deg)` })), { duration: 520 });
      dress(happening.thing);
      tell(FELT[happening.felt]);
      return;
    }
    case 'open': {
      const { seat, thing } = happening;
      const gift = giftOf(thing);
      hush();
      sound.unwrap();
      await move(thing, laps[seat]!);
      if (gone()) return;
      dress(thing);
      if (!calm.matches) things[thing]!.animate([{ transform: 'scale(.3) rotate(-14deg)' }, { transform: 'scale(1.18) rotate(5deg)', offset: 0.6 }, { transform: 'none' }], { duration: 420, easing: 'ease-out' });
      gaze(thing);
      const feels = mood(party.seats[seat]!, gift);
      if (isElephant(gift)) sound.trumpet();
      else sound.react(feels);
      if (seat === YOU) {
        tell(isElephant(gift) ? 'You unwrap a white elephant. She unfolds, and unfolds, and says sorry with her ears.' : `You unwrap ${gift.name}. ${gift.about}`);
        return;
      }
      const guest = guestAt(seat)!;
      const line = voices.opens(guest, gift, feels);
      say(seat, line);
      tell(`${capital(nameOf(seat))} unwraps ${gift.name}. ${isElephant(gift) ? 'Nobody knows where to look.' : gift.about}`);
      await wait(reading(line + gift.about));
      return;
    }
    case 'take': {
      const { seat, from, thing, back } = happening;
      const gift = giftOf(thing);
      const taker = guestAt(seat);
      const victim = guestAt(from);
      hush();
      sound.snatch();
      const line = taker ? voices.takes(taker, gift) : '';
      if (taker) say(seat, line);
      setFace(from, 'robbed');
      const swapped = back === null ? '' : `, who gets ${the(giftOf(back))}`;
      tell(taker ? `${capital(nameOf(seat))} takes ${the(gift)} from ${nameOf(from)}${swapped}.` : `You take ${the(gift)} from ${nameOf(from)}${swapped}.`);
      await Promise.all([move(thing, laps[seat]!), back === null ? Promise.resolve() : move(back, laps[from]!)]);
      if (gone()) return;
      dress(thing);
      if (back !== null) dress(back);
      gaze(thing, [from]);
      setFace(from, 'robbed');
      if (taker) await wait(reading(line));
      if (gone()) return;
      if (victim) {
        const reply = voices.says(victim, 'robbed', gift);
        say(from, reply);
        // The player has something to choose meanwhile, so needn't wait for it.
        if (taker) await wait(reading(reply));
      }
      return;
    }
    case 'say': {
      if (happening.how !== 'nothing') {
        const lines = happening.how === 'rave' ? RAVES : POLITE;
        const line = lines[(happening.thing + party.turns) % lines.length]!;
        gaze(happening.thing);
        tell(`You say, ${line}`);
        if (happening.how === 'rave') sound.react('wow');
        else sound.react('meh');
        await wait(reading(line));
      }
      return;
    }
    case 'eat': {
      const { elephant, from, to, food } = happening;
      hush();
      rest();
      const lucky = nameOf(from);
      const meal = the(giftOf(food));
      sound.trumpet();
      tell(`The elephant smells ${meal}.`);
      things[food]!.style.zIndex = '1';
      for (const seat of party.seats.keys()) look(seat, things[elephant]!);
      await wait(900);
      if (gone()) return;
      await move(elephant, laps[to]!);
      if (gone()) return;
      sound.munch();
      const text = `She eats ${meal}${to === YOU ? ' off your lap, and stays with you' : ` and stays with ${nameOf(to)}`}. ${capital(lucky)} ${from === YOU ? 'get' : 'gets'} another go.`;
      tell(text);
      if (!calm.matches && !hurried) {
        await Promise.race([things[food]!.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(.7) rotate(8deg)', opacity: 1, offset: 0.5 }, { transform: 'scale(0)', opacity: 0 }], { duration: 900, fill: 'forwards' }).finished.catch(() => undefined), wait(920)]);
        if (gone()) return;
      }
      if (document.activeElement === things[food]) news.focus({ preventScroll: true });
      things[food]!.remove();
      dress(elephant);
      if (picked && 'thing' in picked && picked.thing === food) picked = null;
      setFace(to, 'robbed');
      const host = guestAt(to);
      const line = host ? voices.opens(host, giftOf(elephant), mood(party.seats[to]!, giftOf(elephant))) : '';
      if (host) say(to, line);
      await wait(reading(text + line));
      if (gone()) return;
      const former = guestAt(from);
      if (former) {
        const relief = voices.says(former, 'freed', giftOf(elephant));
        say(from, relief);
        await wait(reading(relief));
      }
      return;
    }
    case 'pass': {
      hush();
      rest();
      sound.strike();
      tell('The clock strikes. Everybody passes to the left.');
      await wait(900);
      if (gone()) return;
      await Promise.all(happening.held.map((thing, seat) => (thing === null || laps[seat]!.contains(things[thing]!) ? Promise.resolve() : move(thing, laps[seat]!))));
      if (gone()) return;
      things.forEach((_, thing) => dress(thing));
      rest();
      await wait(1300);
      return;
    }
    case 'keep': {
      const guest = guestAt(happening.seat);
      if (guest) say(happening.seat, voices.says(guest, 'keeps', giftOf(heldAt(happening.seat)!)));
      else tell(`You keep ${the(giftOf(heldAt(YOU)!))}.`);
      await wait(900);
      return;
    }
    case 'over':
      for (const guest of guests) guest?.classList.remove('going');
      await wait(1100);
  }
}

/** Make a move, show what comes of it, and let the guests have theirs. */
async function act(choice: Move): Promise<void> {
  const here = evening;
  if (!here || busy || here.party.actor !== YOU || !here.party.can(choice)) return;
  busy = true;
  // A parcel that has been shaken is still the one in hand.
  if (choice.do !== 'feel') picked = null;
  const { party, moves, number, seed } = here;
  let next: Move = choice;
  for (;;) {
    const mine = party.actor === YOU;
    const happenings = party.play(next);
    if (mine) moves.push(next);
    // Saved before it is shown, so that leaving early loses nothing.
    if (party.stage === 'over') save((was) => bringHome(was, number, party));
    else if (mine) save((was) => ({ ...was, unfinished: { party: number, seed, moves: [...moves] } }));
    update();
    for (const happening of happenings) {
      await untilWatched();
      if (evening !== here) return;
      await show(happening);
      if (evening !== here) return;
      update();
    }
    await untilWatched();
    if (evening !== here) return;
    if (party.stage === 'over') {
      busy = false;
      finish();
      return;
    }
    if (party.actor === YOU) break;
    next = party.guestMove();
  }
  busy = false;
  yourGo();
}

function yourGo(before = ''): void {
  const { party } = evening!;
  hurried = false;
  find('#me').classList.add('going');
  if (party.stage === 'turn' && !party.hasFelt) {
    const again = party.turns > 0;
    tell(before + (again || heldAt(YOU) !== null ? 'It’s your go again.' : 'It’s your go.'));
  } else if (party.stage === 'last') {
    tell(`${before}The last go is yours. Swap with anybody whose present isn’t safe, or keep what you’ve got.`);
  } else if (before) tell(before);
  update();
}

// What the player picks

function pick(choice: Exclude<Picked, null>): void {
  if (!evening) return;
  sound.wake();
  sound.tap();
  const same = picked && JSON.stringify(picked) === JSON.stringify(choice);
  picked = same ? null : choice;
  if (!busy) {
    hush();
    if (picked && 'thing' in picked && evening.party.things[picked.thing]!.where === 'held') gaze(picked.thing);
    else rest();
  }
  update();
}

const heartsOf = (count: number): string =>
  `<span class="hearts" role="img" aria-label="${count} of ${MOST} hearts">${Array.from({ length: MOST }, (_, i) => `<svg viewBox="0 0 20 18" class="${i < count ? 'full' : ''}" aria-hidden="true"><path d="M10 17Q-2 9 2 3.500 6-1 10 4q4-5 8-.500 4 5.500-8 13.500z"/></svg>`).join('')}</span>`;

const and = (names: readonly string[]): string => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`);

/** Redraw the player's own corner. */
function update(): void {
  const { things, guests } = evening!;
  things.forEach((button, i) => button.classList.toggle('picked', !!picked && 'thing' in picked && picked.thing === i));
  guests.forEach((guest, i) => guest?.classList.toggle('picked', !!picked && 'seat' in picked && picked.seat === i));
  for (const button of [...things, ...guests.flatMap((guest) => (guest ? [find('.person', guest)] : []))]) {
    button.setAttribute('aria-pressed', String(button.closest('.picked') !== null));
  }
  drawLap();
  const now = JSON.stringify(picked);
  if (detail.dataset.picked !== now) find('#words').scrollTop = 0;
  detail.dataset.picked = now;
  detail.replaceChildren(...describe());
  drawActions();
}

function paragraph(html: string, className = ''): HTMLParagraphElement {
  const element = document.createElement('p');
  element.innerHTML = html;
  element.className = className;
  return element;
}

function describe(): HTMLElement[] {
  const { party, house: here } = evening!;
  if (!busy && party.stage === 'say' && !picked) {
    const deaf = party.seats.flatMap(({ guest }) => (guest && !CAST[guest].believes ? [CAST[guest].name] : []));
    return [paragraph(`Rave, and they’ll want it more. Be polite, and they’ll want it less.${deaf.length ? ` ${capital(and(deaf))} won’t be fooled.` : ''}`)];
  }
  if (!picked) {
    if (busy) return [];
    if (party.stage === 'last') return [paragraph('Pick a present to see how you’d like it.')];
    return [paragraph(party.elephantIsOut || party.things.some(({ where }) => where === 'held') ? 'Pick a parcel to unwrap, or a present to take.' : 'Pick a parcel.')];
  }
  if ('seat' in picked) {
    const { guest } = party.seats[picked.seat]!;
    const { name, about, loves, dislikes } = CAST[guest!];
    const has = heldAt(picked.seat);
    return [
      paragraph(capital(name), 'headline'),
      paragraph(`${about} Loves anything <b class="tag love">${loves}</b>, can’t stand anything <b class="tag hate">${dislikes}</b>, and has a secret wish as well.`),
      paragraph(has === null ? 'Hasn’t got a present yet.' : `Has ${the(giftOf(has))}.`),
    ];
  }
  const { thing } = picked;
  const { gift, felt } = party.things[thing]!;
  // From the page, because the party may already know what nobody has seen yet.
  const { open, taken } = evening!.things[thing]!.dataset;
  if (open !== 'true') return [paragraph('A parcel', 'headline'), paragraph(felt ? FELT[felt] : 'It could be anything.')];
  const holder = lapOf(thing);
  const feeling = (which: string): string[] => party.seats.flatMap((seat, i) => (seat.guest && i !== holder && mood(seat, gift) === which ? [CAST[seat.guest].name] : []));
  const [wow, smile] = [feeling('wow'), feeling('smile')];
  const wanted = [wow.length ? `${capital(and(wow))} would love it.` : '', smile.length ? `${capital(and(smile))} would like it.` : ''].filter(Boolean).join(' ');
  const state = Number(taken) >= here.limit ? 'It’s been taken twice, so it’s safe.' : Number(taken) && here.limit !== Infinity ? 'It’s been taken once. After the next time, it’s safe.' : '';
  return [
    paragraph(`${capital(gift.name)} ${heartsOf(hearts(party.seats[YOU]!, gift))}`, 'headline'),
    paragraph(`${wanted || 'Nobody else wants it.'} ${state}`),
    // Her tags would promise what she isn't worth.
    paragraph(isElephant(gift) ? `${gift.about} Worth nothing to anybody, unless they’ve always wanted one.` : `${gift.about} ${gift.tags.map((tag) => `<b class="tag ${party.seats[YOU]!.loves.includes(tag) ? 'love' : party.seats[YOU]!.dislikes === tag ? 'hate' : ''}">${tag}</b>`).join(' ')}`),
  ];
}

function drawActions(): void {
  const { party } = evening!;
  const buttons: HTMLElement[] = [];
  const add = (text: string, press: () => void, plain = false): void => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = text;
    if (plain) button.className = 'plain';
    button.addEventListener('click', press);
    buttons.push(button);
  };
  const go = (choice: Move) => () => void act(choice);
  if (busy) {
    // The same button stays, so that a press is not lost when something happens under it.
    if (!hurried && actions.dataset.busy) return;
    if (!hurried) add('Hurry along', () => {
      hurried = true;
      stopWaiting();
      update();
    }, true);
  } else if (party.stage === 'say') {
    add('Rave about it', go({ do: 'say', how: 'rave' }));
    add('Be polite', go({ do: 'say', how: 'polite' }));
    add('Say nothing', go({ do: 'say', how: 'nothing' }), true);
  } else {
    const last = party.stage === 'last';
    if (picked && 'thing' in picked) {
      const { thing } = picked;
      const why = party.whyNot(thing);
      if (party.can({ do: 'open', thing })) add('Unwrap it', go({ do: 'open', thing }));
      if (party.can({ do: 'feel', thing })) add('Give it a shake', go({ do: 'feel', thing }), true);
      if (why === null) add(last ? `Swap with ${nameOf(party.holder(thing)!)}` : `Take it from ${nameOf(party.holder(thing)!)}`, go({ do: 'take', thing }));
      else if (why === 'moved') buttons.push(note('It’s only just been taken. Not until the next parcel’s open.'));
      else if (why === 'wrapped' && last) buttons.push(note('It’s too late to unwrap anything.'));
    }
    if (last) add(`Keep ${the(giftOf(heldAt(YOU)!))}`, go({ do: 'keep' }), buttons.length > 0);
  }
  if (busy && !hurried) actions.dataset.busy = 'yes';
  else delete actions.dataset.busy;
  // The button that was pressed is often gone, and focus must not go with it.
  const focused = actions.contains(document.activeElement) ? document.activeElement!.textContent : null;
  actions.replaceChildren(...buttons);
  if (focused === null) return;
  (buttons.find((button) => button instanceof HTMLButtonElement && button.textContent === focused) ?? news).focus({ preventScroll: true });
}

/** Something said among the buttons. */
function note(text: string): HTMLElement {
  const element = document.createElement('p');
  element.textContent = text;
  return element;
}

// Afterwards

function finish(): void {
  invitation.close();
  const { party, number } = evening!;
  const { result, won } = party;
  hurried = false;
  hush();
  rest();
  const gift = giftOf(party.seats[YOU]!.holding!);
  sound.finish(won);
  find('#outcome').textContent = won ? 'The happiest guest!' : ['Oh. Lovely.', 'It’s the thought that counts', 'Mustn’t grumble', 'A good haul', 'So close', 'So close'][result[YOU]!]!;
  find('#verdict').textContent = verdict(won, result[YOU]!, gift);
  const order = [...party.seats.keys()].sort((a, b) => result[b]! - result[a]! || a - b);
  find('#table').replaceChildren(...order.map((seat) => {
    const row = document.createElement('li');
    const has = giftOf(party.seats[seat]!.holding!);
    if (seat === YOU) row.className = 'you';
    row.innerHTML = `${picture(has.id)}<p><strong></strong> <span></span></p>${heartsOf(result[seat]!)}`;
    find('strong', row).textContent = capital(nameOf(seat));
    find('span', row).textContent = the(has);
    return row;
  }));
  const next = find('#next');
  next.textContent = `Next: ${inSentence(house(number + 1).name)}`;
  next.onclick = () => {
    results.close();
    goHome();
    invite(number + 1);
  };
  find('#again').onclick = () => {
    results.close();
    goHome();
    invite(number);
  };
  results.showModal();
  results.scrollTop = 0;
}

function goHome(): void {
  evening = null;
  picked = null;
  busy = false;
  hurried = false;
  invitation.close();
  stopWaiting();
  drawHall();
  find('#title h1').focus({ preventScroll: true });
  scrollTo(0, 0);
}

function openShelf(): void {
  const count = saved.shelf.length;
  find('#shelf-name').textContent = 'Your shelf';
  find('#shelf-about').textContent = count === 0 ? 'What you bring home goes here.' : count === SHELF.length ? 'Everything there is. Your floor would like a word.' : `${count} of ${SHELF.length} presents brought home.`;
  find('#items').replaceChildren(...SHELF.map((gift) => {
    const item = document.createElement('li');
    const has = saved.shelf.includes(gift.id);
    item.className = has ? '' : 'missing';
    item.innerHTML = `${picture(gift.id)}<p></p>`;
    find('p', item).textContent = has ? capital(the(gift)).replace(/^The /, '').replace(/^./, (first) => first.toUpperCase()) : '?';
    if (!has) item.setAttribute('aria-label', 'Not yet');
    return item;
  }));
  shelf.showModal();
  shelf.scrollTop = 0;
}

/** The carpet starts behind the chairs, wherever those have ended up. */
function settleFloor(): void {
  const rows = [...list.children];
  const last = rows.at(-1)?.getBoundingClientRect();
  if (evening && last?.height) wall.style.setProperty('--floor', `${Math.round(last.bottom + scrollY - last.height * 0.3)}px`);
  else wall.style.removeProperty('--floor');
}

find('#go-in').addEventListener('click', () => sound.wake());
find('#open-shelf').addEventListener('click', openShelf);
find('#close-shelf').addEventListener('click', () => shelf.close());
find('#leave').addEventListener('click', goHome);
find('#home').addEventListener('click', () => {
  results.close();
  goHome();
});
results.addEventListener('cancel', (event) => {
  event.preventDefault();
  results.close();
  goHome();
});
find('#rules').addEventListener('click', () => {
  if (!evening) return;
  showRules(evening.house, evening.party);
  const back = find('#go-in');
  back.textContent = 'Back to the party';
  back.onclick = () => invitation.close();
  openInvitation();
});
find('#carry-on').addEventListener('click', () => {
  const { unfinished } = saved;
  if (!unfinished) return;
  sound.wake();
  begin(unfinished.party, unfinished.seed, unfinished.moves);
});

const speaker = find('#sound');
function setSound(on: boolean): void {
  sound.set(on);
  speaker.setAttribute('aria-pressed', String(on));
  store(MUTED_AS, on ? 'no' : 'yes');
}
speaker.setAttribute('aria-pressed', String(sound.on));
speaker.addEventListener('click', () => setSound(!sound.on));
addEventListener('keydown', (event) => {
  // A held key presses once, or it would go on to press whatever comes next.
  if (event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault();
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.key.toLowerCase() === 'm') setSound(!sound.on);
  if (event.key === 'Escape' && picked && !document.querySelector('dialog[open]')) {
    picked = null;
    if (!busy) rest();
    update();
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) sound.rest();
  else sound.again();
});
addEventListener('pagehide', () => sound.rest());
addEventListener('pageshow', (event) => {
  if (!event.persisted) return;
  if (isStored) saved = read(load(SAVED_AS));
  if (!evening) drawHall();
});
new ResizeObserver(settleFloor).observe(list);
addEventListener('resize', settleFloor);

drawHall();
