import { bestTrip } from './best';
import { sunAt, World, type Pin, type View } from './globe';
import { along, apart, arrive, choices, ERRAND, FED_UP, FIRST_YEAR, flight, follow, here, leaves, midnight, nightOf, PARTY, point, START, type Night, type Point, type Stop, type Trip } from './night';
import { PLACES, partyText, type Noise, type Place } from './places';
import { emblem, postcard } from './postcards';
import { Sound } from './sound';
import { bestOf, BLANK, file, FLIGHT_AS, merge, newest, PASSPORT_AS, readFlights, readPassport, SOUND_AS, stamp, writeFlights, type Passport } from './store';

function find<T extends Element = HTMLElement>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Missing ${selector}`);
  return element;
}
function make<K extends keyof HTMLElementTagNameMap>(tag: K, name = '', text = ''): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (name) element.className = name;
  if (text) element.textContent = text;
  return element;
}

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const world = new World(find('#ball'), find('#over'));
const sound = new Sound();
const over = find<HTMLCanvasElement>('#over');
const [briefing, card, report, passportBox] = ['#briefing', '#card', '#report', '#passport'].map((id) => find<HTMLDialogElement>(id)) as [HTMLDialogElement, HTMLDialogElement, HTMLDialogElement, HTMLDialogElement];

// Kept between visits.
const read = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // Storage can be blocked.
  }
};
const keep = (key: string, text: string | null): void => {
  try {
    if (text === null) localStorage.removeItem(key);
    else localStorage.setItem(key, text);
  } catch {
    // It'll have to be remembered some other way.
  }
};
let passport: Passport = readPassport(read(PASSPORT_AS));
const save = (now: Passport): void => {
  passport = merge(merge(BLANK, readPassport(read(PASSPORT_AS))), now);
  keep(PASSPORT_AS, JSON.stringify(passport));
};
const halfway = (year: number): readonly number[] => readFlights(read(FLIGHT_AS)).flights[year] ?? [];
const saveFlight = (stops: readonly number[]): void => keep(FLIGHT_AS, writeFlights(readFlights(read(FLIGHT_AS)), { year: night.year, stops }));

let night: Night = nightOf(newest(passport));
let trip: Trip = START;
let chosen: number | null = null;
/** Which way round to show once a night's been handed in. */
let better: readonly Place[] = [];
let now = 0;

interface Hop {
  readonly from: Place | null;
  readonly to: number;
  readonly long: number;
  readonly stop: Stop;
  at: number;
  struck: boolean;
}
let hop: Hop | null = null;
let sparks: { at: Point; age: number; loud: boolean } | null = null;

// Words.
const clockTime = (minutes: number): string => {
  const m = ((Math.round(minutes) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
const span = (minutes: number): string => {
  const [hours, rest] = [Math.floor(minutes / 60), Math.round(minutes % 60)];
  return [hours ? `${hours} h` : '', rest || !hours ? `${rest} min` : ''].filter(Boolean).join(' ');
};
const plural = (count: number, one: string, more = `${one}s`): string => `${count} ${count === 1 ? one : more}`;
const NOISES: Readonly<Record<Noise, string>> = { quiet: 'Quiet', lively: 'Lively', loud: 'Loud' };
const FEELINGS = ['Fast asleep', 'Settled', 'Wide awake', 'Grizzling', 'Getting loud', 'About to blow'] as const;

const noiseMark = (noise: Noise): string =>
  `<svg class="noise ${noise}" viewBox="0 0 22 16" aria-hidden="true"><path d="M3 6v4M8 ${noise === 'quiet' ? '6v4' : '4v8'}M13 ${noise === 'loud' ? '1v14' : noise === 'lively' ? '4v8' : '6v4'}M18 ${noise === 'loud' ? '4v8' : '6v4'}"/></svg>`;

function babyFace(fuss: number): string {
  const [eyes, mouth] = [
    ['M30 52q6 5 12 0M58 52q6 5 12 0', 'M46 68q4 3 8 0'],
    ['M36 50v4M64 50v4', 'M40 66q10 9 20 0'],
    ['M36 47v8M64 47v8', 'M42 67h16'],
    ['M36 49v5M64 49v5M29 41l11 3M71 41l-11 3', 'M42 70q8 -6 16 0'],
    ['M36 50v4M64 50v4M28 40l13 6M72 40l-13 6', 'M38 73q6 -9 12 -3t12 -2'],
    ['M29 47l12 5l-11 4M71 47l-12 5l11 4', 'M38 76q12 -20 24 0z'],
  ][fuss]!;
  const blush = ['#f8c9a4', '#f8c9a4', '#f8c0a0', '#f7ad94', '#f59483', '#ef6f63'][fuss]!;
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="56" r="35" fill="${blush}"/><path d="M28 27h44v-4H28zM35 23V4h30v19z" fill="#14204f"/><path d="M35 17h30v6H35z" fill="#ffc94d"/><path d="${eyes}M${mouth!.slice(1)}" fill="none" stroke="#14204f" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>${fuss === FED_UP ? '<path d="M26 60q-5 9 0 11t4 -5zM74 60q5 9 0 11t-4 -5z" fill="#8fb8ff"/>' : ''}</svg>`;
}

// Drawing it all from what's happened so far.
const stage = (name: 'title' | 'night'): void => {
  document.body.dataset.stage = name;
  over.tabIndex = name === 'night' ? 0 : -1;
  world.fit();
};
const flown = (): Place[] => trip.stops.map((at) => PLACES[at]!);

function showNight(): void {
  const place = here(trip);
  now = place ? leaves(place) : midnight(PLACES[0]!) - 60;
  const open = choices(night, trip);
  if (chosen !== null && !open.includes(chosen)) chosen = null;
  find('#clock').textContent = place ? `${clockTime(PARTY)} in ${place.name}, ${clockTime(now)} UTC` : `${clockTime(now)} UTC at the depot`;
  find('#face').innerHTML = babyFace(trip.fuss);
  find('#face').setAttribute('aria-label', `The baby: ${FEELINGS[trip.fuss]!.toLowerCase()}, ${trip.fuss} out of ${FED_UP}`);
  find('#feeling').innerHTML = `${FEELINGS[trip.fuss]}<span class="pips" aria-hidden="true">${Array.from({ length: FED_UP }, (_, i) => `<i class="${i < trip.fuss ? 'full' : ''}"></i>`).join('')}</span>`;
  find('#cheers b').textContent = String(trip.cheers);
  find('#cheers span').textContent = trip.cheers === 1 ? 'cheer' : 'cheers';
  showErrands();
  showFlights(open);
  showTicket();
  find<HTMLButtonElement>('#undo').disabled = trip.stops.length === 0;
}

function showErrands(): void {
  const list = find('#errands');
  list.replaceChildren(
    ...night.presents.map((present, i) => {
      const [from, to] = [present.from, present.to].map((id) => PLACES.find((place) => place.id === id)!) as [Place, Place];
      const [held, given] = [!!(trip.held & (1 << i)), !!(trip.given & (1 << i))];
      const late = !given && !held && trip.stops.length > 0 && midnight(from) <= now - PARTY;
      const gone = held && midnight(to) <= now - PARTY;
      const item = make('li', given ? 'done' : late || gone ? 'late' : held ? 'held' : '');
      const look = make('button');
      look.type = 'button';
      look.append(make('b', '', present.what), make('span', '', given ? `delivered to ${to.name}` : late || gone ? 'too late now' : held ? `for ${to.name}` : `${from.name} to ${to.name}`));
      look.addEventListener('click', () => {
        glide = point(held || given ? to : from);
        const at = PLACES.indexOf(held ? to : from);
        if (choices(night, trip).includes(at)) choose(at);
      });
      item.append(look);
      return item;
    }),
  );
}

/** How far ahead the board looks before it's asked for more. */
const SOON = 200;
let further = false;
function showFlights(open: readonly number[]): void {
  const board = find('#flights');
  const place = here(trip);
  const from = place ? midnight(place) : midnight(PLACES[0]!) - 60;
  const soon = open.filter((at) => midnight(PLACES[at]!) - from <= SOON);
  // Never an empty board while there's somewhere left to go.
  const shown = further || soon.length === 0 ? open : soon;
  const groups: HTMLElement[] = [];
  let last = -1;
  for (const at of shown) {
    const to = PLACES[at]!;
    const when = midnight(to);
    if (when !== last) {
      last = when;
      const group = make('div', 'hour');
      const heading = make('h3');
      heading.append(make('span', '', `${clockTime(when)} UTC`), make('span', '', place ? `in ${span(when - now)}` : ''));
      group.append(heading, make('ul'));
      groups.push(group);
    }
    const row = make('button', at === chosen ? 'flight on' : 'flight');
    row.type = 'button';
    row.dataset.at = String(at);
    row.setAttribute('aria-pressed', String(at === chosen));
    const result = arrive(night, trip, at);
    const marks = make('span', 'marks');
    const pickUp = night.presents.some((present) => present.from === to.id);
    marks.innerHTML = `${result.gave ? '<i class="gift give" title="Something to deliver">↓</i>' : pickUp ? '<i class="gift" title="Something to pick up">↑</i>' : ''}${noiseMark(to.noise)}`;
    row.append(make('span', 'to', to.name), marks, make('span', 'long', place ? span(flight(night, place, to)) : to.where));
    row.setAttribute('aria-label', `${to.name}, ${to.where}. ${NOISES[to.noise]}. ${place ? `${span(flight(night, place, to))} in the air.` : ''}${result.gave ? ' Something to deliver.' : pickUp ? ' Something to pick up.' : ''}`);
    row.addEventListener('click', () => choose(at));
    const item = make('li');
    item.append(row);
    groups.at(-1)!.querySelector('ul')!.append(item);
  }
  board.replaceChildren(...groups);
  if (shown.length < open.length) {
    const more = make('button', 'plain more', `${plural(open.length - shown.length, 'later flight')}`);
    more.type = 'button';
    more.addEventListener('click', () => {
      further = true;
      showFlights(open);
      board.querySelectorAll<HTMLElement>('.flight')[shown.length]?.focus({ preventScroll: true });
    });
    board.append(more);
  }
  const done = make('button', 'plain more', open.length ? 'Call it a night' : 'Hand in the report');
  done.type = 'button';
  done.addEventListener('click', handIn);
  if (trip.stops.length) board.append(done);
}

function showTicket(): void {
  const ticket = find('#ticket');
  const place = here(trip);
  if (chosen === null) {
    ticket.replaceChildren(make('p', 'ask', !choices(night, trip).length ? 'That’s every midnight you can reach.' : place ? 'Pick a party you can get to in time.' : 'Pick anywhere to start. The first midnights are the ones out in the Pacific.'));
    return;
  }
  const to = PLACES[chosen]!;
  const result = arrive(night, trip, chosen);
  const onward = choices(night, result.trip).filter((at) => midnight(PLACES[at]!) - midnight(to) <= 120).length;
  const lines = make('ul');
  const line = (text: string, name = ''): void => void lines.append(make('li', name, text));
  if (place) line(`${span(flight(night, place, to))} in the air, ${span(midnight(to) - now - flight(night, place, to))} to spare`);
  const change = result.trip.fuss - trip.fuss;
  const nap = result.nap ? `${span(result.nap * 60)} nap on the way. ` : '';
  if (result.bawled) line(`${nap}Too much noise: the baby will bawl, and nobody cheers that`, 'bad');
  else line(`${nap}Baby: ${FEELINGS[result.trip.fuss]!.toLowerCase()} by the end${change === 0 ? ', same as now' : ''}`, change > 0 ? '' : 'good');
  const pickUp = night.presents.find((present) => present.from === to.id);
  if (result.gave) line(`They’re waiting for ${result.gave.what}`, 'good');
  if (pickUp) line(`They’ve ${pickUp.what} to send on to ${PLACES.find(({ id }) => id === pickUp.to)!.name}`);
  line(onward ? `${plural(onward, 'party', 'parties')} within two hours of there` : 'Nothing within two hours of there');
  const head = make('div', 'between');
  const name = make('p', 'going');
  name.append(make('strong', '', to.name), make('span', '', to.where));
  const worth = make('p', 'worth');
  worth.append(make('b', '', `+${result.cheers}`), make('span', '', result.cheers === 1 ? 'cheer' : 'cheers'));
  head.append(name, worth);
  const go = make('button', 'big', 'Fly');
  go.type = 'button';
  go.id = 'fly';
  go.addEventListener('click', takeOff);
  ticket.replaceChildren(head, lines, go);
}

let glide: Point | null = null;
function choose(at: number): void {
  if (hop) return;
  chosen = at;
  better = [];
  sound.wake();
  sound.flick();
  glide = point(PLACES[at]!);
  for (const row of document.querySelectorAll<HTMLElement>('.flight')) {
    const on = row.dataset.at === String(at);
    row.classList.toggle('on', on);
    row.setAttribute('aria-pressed', String(on));
    if (on) row.scrollIntoView({ block: 'nearest' });
  }
  if (!document.querySelector('.flight.on')) {
    further = true;
    showFlights(choices(night, trip));
    document.querySelector('.flight.on')?.scrollIntoView({ block: 'nearest' });
  }
  showTicket();
}

// Flying.
function takeOff(): void {
  if (hop || chosen === null) return;
  sound.wake();
  const from = here(trip);
  const to = PLACES[chosen]!;
  const long = calm.matches ? 0 : from ? Math.min(2.8, 1.3 + flight(night, from, to) / 110) : 1.1;
  hop = { from, to: chosen, long, stop: arrive(night, trip, chosen), at: 0, struck: false };
  document.body.classList.add('aloft');
  find('#board').inert = true;
  find('#mood').inert = true;
  find('#open-passport').setAttribute('aria-disabled', 'true');
  sound.flap(Math.round(long / 0.24));
}

const PARTY_LASTS = 1.25;
function advance(seconds: number): void {
  if (sparks) {
    sparks.age += seconds;
    if (sparks.age > 2.6) sparks = null;
  }
  if (!hop) return;
  hop.at += seconds;
  const to = PLACES[hop.to]!;
  const part = hop.long ? Math.min(1, hop.at / hop.long) : 1;
  const left = hop.from ? leaves(hop.from) : midnight(to) - 60;
  // The clock runs on while the stork waits for the stroke.
  now = left + (midnight(to) - left) * part;
  find('#clock').textContent = `${clockTime(now)} UTC, ${clockTime(now + to.ahead)} in ${to.name}`;
  if (part < 1) return;
  if (!hop.struck) {
    hop.struck = true;
    const { stop } = hop;
    if (!calm.matches) sparks = { at: point(to), age: 0, loud: to.noise !== 'quiet' && !stop.bawled };
    sound.strike(to.noise === 'loud', trip.stops.length);
    if (stop.bawled) sound.bawl();
    else if (stop.gave) sound.present();
  }
  if (hop.at < hop.long + (calm.matches ? 0 : PARTY_LASTS)) return;
  const { stop } = hop;
  hop = null;
  land(stop);
}

/** Back to the soonest departures, which the last look down the list may have left out of sight. */
function toTop(): void {
  find('#board').scrollTop = 0;
  find('#flights').scrollTop = 0;
}

function land(stop: Stop): void {
  trip = stop.trip;
  chosen = null;
  further = false;
  document.body.classList.remove('aloft');
  find('#board').inert = false;
  find('#mood').inert = false;
  find('#open-passport').removeAttribute('aria-disabled');
  const place = here(trip)!;
  const first = !passport.seen.includes(place.id);
  save(stamp(passport, place.id));
  saveFlight(trip.stops);
  showNight();
  toTop();
  showCard(place, stop, first);
}

function showCard(place: Place, stop: Stop | null, first = false): void {
  find('#picture').innerHTML = postcard(place, night.year);
  find('#card-time').textContent = stop ? `Midnight, ${place.where}` : place.where;
  find('#card-name').textContent = place.name;
  find('#party').textContent = partyText(place, night.year);
  const tally = find('#tally');
  tally.replaceChildren();
  if (stop) {
    if (stop.bawled) tally.append(make('li', 'bad', 'The baby bawled all the way through it. It feels better now. Nobody else does.'));
    else tally.append(make('li', '', `${plural(stop.cheers - (stop.gave ? ERRAND : 0), 'cheer')}`));
    if (stop.gave) tally.append(make('li', 'good', `${stop.gave.thanks} ${plural(ERRAND, 'cheer')}.`));
    if (stop.got) tally.append(make('li', '', `You’ve been given ${stop.got.what} for ${PLACES.find(({ id }) => id === stop.got!.to)!.name}.`));
    if (first) tally.append(make('li', 'new', 'A new stamp in the passport'));
  }
  find('#onward').textContent = !stop ? 'Back to the passport' : choices(night, trip).length ? 'Where next?' : 'Hand in the report';
  open(card, '#card-name');
}

/** When a dialog last opened. The second half of a double click isn't meant for it. */
let opened = 0;
const DOUBLE = 400;
function open(box: HTMLDialogElement, focus: string): void {
  if (!box.open) box.showModal();
  opened = performance.now();
  box.scrollTop = 0;
  find(focus).focus({ preventScroll: true });
}

// The end of a night.
const RANKS: readonly (readonly [from: number, name: string, says: string])[] = [
  [1, 'Stork of the Year', 'There’s no better way round the world than that. Control has checked twice, and then gone and sat down.'],
  [0.9, 'The Golden Beak', 'As good as anybody’s ever done it. Control is telling people it trained you.'],
  [0.75, 'First Class', 'Prompt, cheerful, and hardly any of the baby spilled.'],
  [0.55, 'Signed For', 'Delivered, most of it, to most of them. That’s the postal service at its best.'],
  [0, 'Left With a Neighbour', 'The baby had a lovely time. The neighbour had a lovely time. The rest of the world got a card through the door.'],
];
let bestNow: Trip | null = null;
function handIn(): void {
  if (!trip.stops.length) return;
  chosen = null;
  bestNow = bestTrip(night);
  const share = bestNow.cheers ? trip.cheers / bestNow.cheers : 1;
  const [, name, says] = RANKS.find(([from]) => share >= from)!;
  save(file(passport, { year: night.year, stops: trip.stops }));
  const places = flown();
  const km = places.slice(1).reduce((sum, place, i) => sum + (apart(places[i]!, place) * Math.PI * 6371) / 180, 0);
  find('#report-name').textContent = name;
  find('#verdict').textContent = says;
  find('#meter span').style.width = `${Math.min(100, share * 100)}%`;
  const given = night.presents.filter((_, i) => trip.given & (1 << i)).length;
  find('#figures').replaceChildren(
    ...(
      [
        ['Cheers', `${trip.cheers} of a possible ${bestNow.cheers}`],
        ['Midnights', String(trip.stops.length)],
        ['Errands', `${given} of ${night.presents.length}`],
        ['Flown', `${Math.round(km / 100) * 100 >= 1000 ? (Math.round(km / 100) * 100).toLocaleString('en') : Math.round(km)} km`],
        ['Your best', String(bestOf(passport, night.year))],
      ] as const
    ).flatMap(([label, value]) => [make('dt', '', label), make('dd', '', value)]),
  );
  find('#word').textContent =
    places.at(-1)!.id === 'baker'
      ? `${night.year} fell asleep on the way home, holding your knee. It’ll be a whole year old before you know it.`
      : choices(night, trip).length
        ? `There’s still some midnight left out there, if you’d rather carry on.`
        : `${night.year} waved at the last of it over your shoulder, all the way back to the depot.`;
  const more = choices(night, trip).length > 0;
  find('#carry-on').hidden = !more;
  find('#next-baby').textContent = `Next year: ${night.year + 1}`;
  find('#next-baby').className = more ? 'plain' : 'big';
  find('#show-best').hidden = share >= 1;
  showNight();
  sound.sing();
  open(report, '#report-name');
}

function goBack(): void {
  const stops = trip.stops.slice(0, -1);
  trip = follow(night, stops) ?? START;
  chosen = null;
  further = false;
  better = [];
  saveFlight(stops);
  showNight();
  toTop();
  glide = point(here(trip) ?? PLACES[0]!);
}

// Beginning one.
function showTitle(): void {
  const last = newest(passport);
  const best = bestOf(passport, night.year);
  find('#baby').textContent = `Baby ${night.year}`;
  find('#record').textContent = best ? `${plural(best, 'cheer')} so far` : night.twist.name;
  find<HTMLButtonElement>('#older').disabled = night.year <= FIRST_YEAR;
  find<HTMLButtonElement>('#younger').disabled = night.year >= last;
  const started = halfway(night.year).length > 0;
  find('#begin').textContent = started ? 'Carry on' : 'Take off';
  find('#afresh').hidden = !started;
}
function pickYear(year: number): void {
  if (year < FIRST_YEAR || year > newest(passport)) return;
  night = nightOf(year);
  trip = START;
  chosen = null;
  better = [];
  showTitle();
  // An arrow that's just run out of years can't keep the focus.
  if (document.activeElement === document.body || (document.activeElement instanceof HTMLButtonElement && document.activeElement.disabled)) find('#begin').focus({ preventScroll: true });
}
function begin(afresh: boolean): void {
  sound.wake();
  trip = follow(night, afresh ? [] : halfway(night.year)) ?? START;
  chosen = null;
  better = [];
  further = false;
  stage('night');
  showNight();
  glide = point(here(trip) ?? PLACES[0]!);
  if (trip.stops.length) find('#board-name').focus({ preventScroll: true });
  else brief();
}
function brief(): void {
  find('#briefing-name').textContent = `${night.year}: ${night.twist.name}`;
  const orders: string[] = [night.twist.says];
  if (night.year === FIRST_YEAR) {
    orders.push(
      'Fly west with the night. Get to a party before its midnight, and they’ll cheer. The louder the party, the more cheers.',
      'Noise upsets the baby. Quiet places calm it down, and so does every hour asleep on the way. If it gets too much it’ll bawl, and nobody cheers a bawling baby.',
    );
  } else if (night.weather.some(({ kind }) => kind === 'storm')) {
    orders.push(`Storms take twice as long to cross${night.weather.some(({ kind }) => kind === 'wind') ? ', and warm winds half as long' : ''}. They’re marked on the globe.`);
  }
  const list = make('ul');
  for (const present of night.presents) {
    const [from, to] = [present.from, present.to].map((id) => PLACES.find((place) => place.id === id)!) as [Place, Place];
    list.append(make('li', '', `${present.what[0]!.toUpperCase()}${present.what.slice(1)}, from ${from.name} to ${to.name}`));
  }
  find('#orders').replaceChildren(...orders.map((text) => make('p', '', text)), make('p', 'also', `If you’re passing, ${ERRAND} cheers each for:`), list);
  open(briefing, '#briefing-name');
}

/** The stamp that was being looked at, to go back to. */
let lookedAt: string | null = null;
function showPassport(): void {
  const { seen } = passport;
  find('#count').textContent = seen.length === PLACES.length ? 'Every midnight on Earth. There isn’t another passport like it.' : `${seen.length} of ${PLACES.length} midnights seen.${seen.length ? ' Pick a stamp to go back for a moment.' : ''}`;
  find('#stamps').replaceChildren(
    ...PLACES.map((place) => {
      const item = make('li', seen.includes(place.id) ? `stamp ${place.noise}` : 'stamp blank');
      if (!seen.includes(place.id)) {
        item.append(make('span', 'mark'), make('span', '', place.name));
        return item;
      }
      const button = make('button');
      button.type = 'button';
      const mark = make('span', 'mark');
      mark.innerHTML = `<svg viewBox="-8 -8 116 116" aria-hidden="true">${emblem(place, night.year)}</svg>`;
      button.append(mark, make('span', '', place.name));
      button.id = `stamp-${place.id}`;
      button.addEventListener('click', () => {
        lookedAt = place.id;
        passportBox.close();
        showCard(place, null);
      });
      item.append(button);
      return item;
    }),
  );
  open(passportBox, '#passport-name');
  if (lookedAt) {
    const stamped = find(`#stamp-${lookedAt}`);
    stamped.scrollIntoView({ block: 'center' });
    stamped.focus({ preventScroll: true });
  }
  lookedAt = null;
}

// What each button does.
find('#begin').addEventListener('click', () => begin(false));
find('#afresh').addEventListener('click', () => {
  saveFlight([]);
  begin(true);
});
find('#older').addEventListener('click', () => pickYear(night.year - 1));
find('#younger').addEventListener('click', () => pickYear(night.year + 1));
find('#undo').addEventListener('click', () => {
  if (hop) return;
  goBack();
  find('#board-name').focus({ preventScroll: true });
});
find('#roger').addEventListener('click', () => briefing.close());
briefing.addEventListener('close', () => find('#board-name').focus({ preventScroll: true }));

/** Whether the card that's open is an old one, out of the passport. */
const souvenir = (): boolean => find('#onward').textContent === 'Back to the passport';
find('#onward').addEventListener('click', () => card.close());
card.addEventListener('close', () => {
  if (souvenir()) showPassport();
  else if (!choices(night, trip).length) handIn();
  else find('#board-name').focus({ preventScroll: true });
});
let after: 'stay' | 'next' | 'best' = 'stay';
find('#next-baby').addEventListener('click', () => {
  after = 'next';
  report.close();
});
find('#carry-on').addEventListener('click', () => report.close());
find('#back-a-stop').addEventListener('click', () => {
  goBack();
  after = 'stay';
  report.close();
});
find('#show-best').addEventListener('click', () => {
  after = 'best';
  report.close();
});
report.addEventListener('close', () => {
  sound.hushSong();
  const what = after;
  after = 'stay';
  if (what === 'next') {
    saveFlight([]);
    night = nightOf(night.year + 1);
    begin(false);
    return;
  }
  if (what === 'best' && bestNow) {
    better = bestNow.stops.map((at) => PLACES[at]!);
    find('#ticket').replaceChildren(make('p', 'ask', `The best way round, dotted in gold: ${better.map(({ name }) => name).join(', ')}. ${plural(bestNow.cheers, 'cheer')}.`));
  }
  find('#board-name').focus({ preventScroll: true });
});
find('#open-passport').addEventListener('click', () => {
  if (hop) return;
  showPassport();
});
find('#close-passport').addEventListener('click', () => passportBox.close());
passportBox.addEventListener('close', () => {
  if (!lookedAt) find('#open-passport').focus({ preventScroll: true });
});
for (const box of [briefing, card, report, passportBox]) {
  box.addEventListener('click', (event) => {
    if (event.detail < 2 || performance.now() - opened > DOUBLE) return;
    event.preventDefault();
    event.stopPropagation();
  }, { capture: true });
  // A press on the dark outside closes it, but not the end of one that began inside.
  let outside = false;
  const beyond = (event: MouseEvent): boolean => {
    const { left, right, top, bottom } = box.getBoundingClientRect();
    return event.target === box && (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom);
  };
  box.addEventListener('pointerdown', (event) => (outside = beyond(event) && performance.now() - opened > DOUBLE));
  box.addEventListener('click', (event) => {
    if (outside && beyond(event)) box.close();
    outside = false;
  });
}
// Holding Enter down shouldn't fly three legs.
addEventListener('keydown', (event) => {
  if (event.repeat && (event.key === 'Enter' || event.key === ' ') && event.target instanceof HTMLButtonElement) event.preventDefault();
}, { capture: true });

const speaker = find<HTMLButtonElement>('#sound');
sound.on = read(SOUND_AS) !== 'off';
speaker.setAttribute('aria-pressed', String(sound.on));
speaker.addEventListener('click', () => {
  sound.set(!sound.on);
  speaker.setAttribute('aria-pressed', String(sound.on));
  keep(SOUND_AS, sound.on ? 'on' : 'off');
  if (sound.on) sound.flick();
});

// Turning the world.
const fingers = new Map<number, { x: number; y: number }>();
let slid = 0;
let pinch = 0;
const nearer = (by: number): void => {
  world.zoom = Math.max(0.8, Math.min(3.2, world.zoom * by));
};
over.addEventListener('pointerdown', (event) => {
  if (event.button !== 0) return;
  over.setPointerCapture(event.pointerId);
  if (fingers.size === 0) slid = 0;
  fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  pinch = 0;
  if (hop && !hop.struck) hop.at = Math.max(hop.at, hop.long * 0.85);
});
over.addEventListener('pointermove', (event) => {
  const old = fingers.get(event.pointerId);
  if (!old) return;
  const next = { x: event.clientX, y: event.clientY };
  fingers.set(event.pointerId, next);
  if (fingers.size === 2) {
    const [a, b] = [...fingers.values()] as [{ x: number; y: number }, { x: number; y: number }];
    const wide = Math.hypot(a.x - b.x, a.y - b.y);
    if (pinch) nearer(wide / pinch);
    pinch = wide;
    slid = 99;
    return;
  }
  if (fingers.size > 2 || hop) return;
  slid += Math.hypot(next.x - old.x, next.y - old.y);
  if (slid < 6) return;
  glide = null;
  world.turn(next.x - old.x, next.y - old.y);
});
over.addEventListener('pointerup', (event) => {
  if (!fingers.delete(event.pointerId) || fingers.size || slid >= 6 || hop || document.body.dataset.stage !== 'night') return;
  const box = over.getBoundingClientRect();
  const [x, y] = [event.clientX - box.left, event.clientY - box.top];
  let nearest: number | null = null;
  let best = event.pointerType === 'mouse' ? 22 : 32;
  for (const at of choices(night, trip)) {
    const seen = world.see(point(PLACES[at]!));
    const far = Math.hypot(seen.x - x, seen.y - y);
    if (seen.front > 0 && far < best) [nearest, best] = [at, far];
  }
  if (nearest !== null) choose(nearest);
});
over.addEventListener('pointercancel', (event) => fingers.delete(event.pointerId));
over.addEventListener('wheel', (event) => {
  event.preventDefault();
  nearer(Math.exp(-event.deltaY * (event.deltaMode ? 0.05 : 0.0016)));
}, { passive: false });
over.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const move = { ArrowLeft: [40, 0], ArrowRight: [-40, 0], ArrowUp: [0, 40], ArrowDown: [0, -40] }[event.key];
  if (move) {
    glide = null;
    world.turn(move[0]!, move[1]!);
  } else if (event.key === '+' || event.key === '=') nearer(1.2);
  else if (event.key === '-') nearer(1 / 1.2);
  else return;
  event.preventDefault();
});
find('#nearer').addEventListener('click', () => nearer(1.3));
find('#further').addEventListener('click', () => nearer(1 / 1.3));

// Showing it.
function pins(): Pin[] {
  if (document.body.dataset.stage === 'title') return PLACES.map((place) => ({ place, state: passport.seen.includes(place.id) ? 'been' : 'later' }));
  const open = hop ? [] : choices(night, trip);
  const place = here(trip);
  const from = place ? midnight(place) : midnight(PLACES[0]!) - 60;
  const next = chosen === null || hop ? [] : choices(night, arrive(night, trip, chosen).trip).filter((at) => midnight(PLACES[at]!) - midnight(PLACES[chosen!]!) <= 120);
  return PLACES.map((to, at) => ({
    place: to,
    state: at === (hop?.to ?? chosen) ? 'chosen' : trip.stops.includes(at) ? 'been' : next.includes(at) ? 'next' : open.includes(at) && midnight(to) - from <= SOON ? 'open' : place && midnight(to) <= midnight(place) ? 'missed' : 'later',
  }));
}
let lastPins: { key: string; pins: Pin[] } = { key: '', pins: [] };

function view(): View {
  const key = [document.body.dataset.stage, night.year, trip.stops.join(), chosen, !!hop, passport.seen.length].join('|');
  if (lastPins.key !== key) lastPins = { key, pins: pins() };
  const place = here(trip);
  let stork: View['stork'] = null;
  if (hop) {
    const to = point(PLACES[hop.to]!);
    const from = hop.from ? point(hop.from) : along(to, [0, 0, 1], 0.4);
    const part = hop.long ? Math.min(1, hop.at / hop.long) : 1;
    const eased = part < 0.5 ? 2 * part * part : 1 - 2 * (1 - part) ** 2;
    stork = { at: along(from, to, eased), to: along(from, to, Math.min(1, eased + 0.02)), flying: part < 1 };
  } else if (place) stork = { at: point(place), to: null, flying: false };
  const onTitle = document.body.dataset.stage === 'title';
  return {
    night: onTitle ? null : night,
    now,
    pins: lastPins.pins,
    trail: onTitle ? [] : flown(),
    better: onTitle ? [] : better,
    plan: place && !hop && chosen !== null && !onTitle ? [place, PLACES[chosen]!] : null,
    stork: onTitle ? null : stork,
    sparks,
    labels: !onTitle,
  };
}

function follows(seconds: number): void {
  if (document.body.dataset.stage === 'title') {
    // Midnight goes round once every minute and a half, and the world turns with it.
    if (!calm.matches) now += seconds * 16;
    if (now > 2160) now -= 1440;
    world.lat = -4;
    world.lon = ((sunAt(now) + 180 - 26 + 540) % 360) - 180;
    return;
  }
  const target = hop ? view().stork!.at : glide;
  if (!target) return;
  world.face(target, calm.matches ? 1 : 1 - Math.exp(-seconds * (hop ? 5 : 4)));
  if (!hop && world.see(target).front > 0.985) glide = null;
}

let previous = performance.now();
function frame(at: number): void {
  requestAnimationFrame(frame);
  const seconds = Math.max(0, Math.min(0.05, (at - previous) / 1000));
  previous = at;
  if (!document.hidden) {
    advance(seconds);
    follows(seconds);
    if (outgrown) world.fit();
    outgrown = false;
    world.draw(view(), calm.matches ? 0 : at / 1000);
  }
}
// Resizing a canvas empties it, so that waits for the next time it's drawn.
let outgrown = false;
new ResizeObserver(() => (outgrown = true)).observe(find('#world'));
document.addEventListener('visibilitychange', () => sound.hush(document.hidden));
addEventListener('pageshow', (event) => {
  // Back from another page, with whatever's happened since.
  if (event.persisted) passport = merge(passport, readPassport(read(PASSPORT_AS)));
  if (document.body.dataset.stage === 'title') showTitle();
});

const { last } = readFlights(read(FLIGHT_AS));
if (last !== null && last <= newest(passport)) night = nightOf(last);
now = 700;
world.fit();
showTitle();
requestAnimationFrame(frame);
