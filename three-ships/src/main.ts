import { height, onChart, SIZE, type Point } from './chart';
import { between, BUMPS, Harbour, listens, type News, type Ship } from './harbour';
import { colourOf, drawBerth, drawLine, drawRig, drawShip, emblem } from './ink';
import { drawPaper, INK, PAPER, type Pen } from './paper';
import { Sounds } from './sound';
import { cleanSoFar, doneSoFar, merge, readLog, SAVED_AS, type Log } from './store';
import { ALWAYS, WATCHES, type Watch } from './watches';
import { bumped, capital, clock, ENDING, landed, missed, cargo, nameOf, passing } from './words';

const MUTED_AS = 'three-ships:muted';
const STEP = 1 / 60;
/** How low the sea is when it’s gone. */
const DRY = -40;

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

const chart = find<HTMLCanvasElement>('#chart');
const [hours, letter, acts, logbook, stamp, held] = [find<HTMLElement>('#hours'), find<HTMLElement>('#letter'), find<HTMLElement>('#acts'), find<HTMLElement>('#log'), find<HTMLElement>('#stamp'), find<HTMLElement>('#held')];
const [holdButton, quickButton] = [find<HTMLButtonElement>('#hold'), find<HTMLButtonElement>('#quick')];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const sounds = new Sounds(read(MUTED_AS) !== 'yes');

type Stage = 'title' | 'play' | 'end';
let stage: Stage = 'title';
let log: Log = readLog(read(SAVED_AS));
let saving = true;
let watch: Watch = WATCHES[0]!;
let harbour = new Harbour(watch, Math.random);
let holding = false;
let quick = false;
let chosen: Ship | null = null;
let time = 0;
let owed = 0;
/** Seconds since the sea went out, once it has. */
let drained = -1;
let wrote = 0;
let passes = 0;
let ready = false;
/** Things said about a place on the chart, for a moment. */
let notes: { readonly at: Point; readonly text: string; readonly colour: string; age: number }[] = [];

const everything = (): readonly Watch[] => [...WATCHES, ALWAYS];
const hourOf = ({ id }: Watch): number => (id === 'always' ? 7 : 4 + WATCHES.findIndex((one) => one.id === id));
const isOpen = (one: Watch): boolean => (one === ALWAYS ? doneSoFar(log) === WATCHES.length : WATCHES.indexOf(one) <= doneSoFar(log));

/* The paper it’s all on. */

const papers = new Map<number, HTMLCanvasElement>();
function paperFor(sea: number): HTMLCanvasElement {
  const across = Math.round(Math.min(1500, Math.max(500, chart.clientWidth * Math.min(chart.clientWidth < 700 ? 1.5 : 2, devicePixelRatio || 1))));
  let paper = papers.get(sea);
  if (!paper || Math.abs(paper.width - across) > across * 0.2) {
    paper = drawPaper(across, sea, chart.clientWidth < 460);
    if (papers.size > 3) papers.clear();
    papers.set(sea, paper);
  }
  return paper;
}

/* The panel. */

function to(next: Stage): void {
  stage = next;
  document.body.dataset.stage = next;
}
function para(text: string, kind = ''): HTMLElement {
  const p = document.createElement('p');
  p.textContent = text;
  p.className = kind;
  return p;
}
function heading(text: string): HTMLElement {
  const h2 = document.createElement('h2');
  h2.textContent = text;
  return h2;
}
let offeredAt = 0;
type Offer = readonly [label: string, act: () => void];
function offer(...offered: readonly Offer[]): void {
  offeredAt = performance.now();
  acts.replaceChildren(...offered.map(([label, act], i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.className = i ? '' : 'big';
    button.addEventListener('click', () => {
      // A press meant for the chart, as it all stopped.
      if (performance.now() - offeredAt < 300) return;
      sounds.wake();
      act();
    });
    return button;
  }));
}

function showHours(): void {
  hours.replaceChildren(...everything().map((one, i) => {
    const li = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.disabled = !isOpen(one);
    button.style.setProperty('--up', `${one === ALWAYS ? 55 : 14 + i * 10}%`);
    button.setAttribute('aria-pressed', String(one === watch));
    const entry = log.done[one.id];
    button.setAttribute('aria-label', `${one.hour}${entry ? `, done${entry.clean ? ', without a bump' : ''}` : ''}`);
    button.append(one === ALWAYS ? '∞' : String(hourOf(one)));
    const marks = document.createElement('span');
    marks.className = 'marks';
    marks.textContent = entry ? (entry.clean ? '★' : '✓') : '';
    button.append(marks);
    button.addEventListener('click', () => choose(one));
    li.append(button);
    return li;
  }));
}

function choose(one: Watch): void {
  const had = document.activeElement !== document.body && find('#panel').contains(document.activeElement);
  watch = one;
  harbour = new Harbour(watch, Math.random);
  [chosen, notes, drained] = [null, [], -1];
  to('title');
  // These take a moment, so not while there’s anybody out there.
  harbour.crossings();
  if (ready) for (const sea of one.id === 'eleven' ? [one.sea, DRY] : [one.sea]) paperFor(sea);
  showHours();
  const entry = log.done[one.id];
  const extra = one === ALWAYS && log.best ? `Your best morning brought in ${log.best}.` : entry ? `${entry.clean ? 'You’ve done this one without a bump.' : 'You’ve got everybody in, with a bump or two.'}${entry.nears ? ` Most near misses: ${entry.nears}.` : ''}` : '';
  letter.replaceChildren(heading(one.hour), ...one.letter.map((text) => para(text)), ...(extra ? [para(extra, 'aside')] : []));
  letter.scrollTop = 0;
  offer(['Go on watch', begin]);
  if (had) acts.querySelector('button')?.focus({ preventScroll: true });
}

function begin(): void {
  harbour = new Harbour(watch, Math.random);
  [chosen, notes, drained, owed, wrote, passes] = [null, [], -1, 0, 0, 0];
  grips.clear();
  setHolding(false);
  setQuick(false);
  logbook.replaceChildren();
  write(watch === WATCHES[0] ? 'On watch. Found a hat.' : 'On watch.');
  sounds.begin();
  sounds.swell(true);
  to('play');
  score();
  chart.focus({ preventScroll: true });
}

function write(text: string, kind = ''): void {
  const li = document.createElement('li');
  li.className = kind;
  li.textContent = `${clock(hourOf(watch), harbour.time, watch === ALWAYS)}  ${text}`;
  logbook.prepend(li);
  while (logbook.children.length > 30) logbook.lastElementChild!.remove();
}

/** For anybody who can’t see the chart. */
function aloud(text: string): void {
  find('#aloud').textContent = text;
}

function score(): void {
  const { landed: many, bumps, nears } = harbour;
  find('#in').textContent = watch === ALWAYS ? `${many} in` : `${Math.min(many, watch.ships)} of ${watch.ships} in`;
  const rings = find('#bumps');
  rings.setAttribute('aria-label', `${bumps} of ${BUMPS} bumps`);
  rings.replaceChildren(...Array.from({ length: BUMPS }, (_, i) => {
    const ring = document.createElement('i');
    ring.className = i >= BUMPS - bumps ? 'lost' : '';
    return ring;
  }));
  find('#nears').textContent = nears ? `${nears} near ${nears === 1 ? 'miss' : 'misses'}` : '';
}

function setHolding(on: boolean): void {
  holding = on;
  holdButton.setAttribute('aria-pressed', String(on));
  held.hidden = !on;
}
function setQuick(on: boolean): void {
  quick = on;
  quickButton.setAttribute('aria-pressed', String(on));
}

let stamping = 0;
function slam(text: string): void {
  stamp.textContent = text;
  stamp.hidden = false;
  clearTimeout(stamping);
  stamping = window.setTimeout(() => (stamp.hidden = true), 1300);
}

function hear(news: News): void {
  const { ship } = news;
  wrote++;
  if (news.what === 'in') {
    sounds.landed();
    write(ship.kind === 'three' ? 'The three ships. In.' : landed(ship, wrote + ship.name));
    notes.push({ at: [ship.x, ship.y], text: 'In', colour: colourOf(ship.flag), age: 0 });
  } else if (news.what === 'gone') {
    sounds.landed();
    write(`${capital(nameOf(ship))}, gone home.`);
  } else if (news.what === 'out') {
    sounds.horn(3);
    write(`${capital(nameOf(ship))}, out again. Wants to go home, any way that’s off the chart.`);
  } else if (news.what === 'passing') {
    if (ship.kind === 'swan') {
      sounds.horn(-9);
      write('A swan. It’s not going to move.');
    } else {
      sounds.three();
      write(passing((watch === ALWAYS ? 20 : WATCHES.slice(0, WATCHES.indexOf(watch)).reduce((sum, { passes }) => sum + passes.length, 0)) + passes++));
    }
  } else if (news.what === 'asking') {
    sounds.three();
    write('The three ships. They’d like to come in. Any jetty with a star on.');
    slam('The three ships');
  } else if (news.what === 'near') {
    sounds.near();
    write(missed(ship, news.other, harbour.nears + hourOf(watch) * 3), 'near');
    notes.push({ at: news.at, text: 'Near miss', colour: '#b8442f', age: 0 });
  } else if (news.what === 'bump') {
    sounds.bump();
    // Start the line again from where it’s ended up.
    for (const [id, grip] of grips) if (grip.ship === ship || grip.ship === news.other) grips.delete(id);
    write(bumped(ship, news.other, harbour.bumps + hourOf(watch)), 'bump');
    slam(harbour.bumps < BUMPS ? 'Bump' : 'Three bumps');
    if ('vibrate' in navigator && navigator.userActivation?.hasBeenActive) navigator.vibrate(60);
  }
  score();
}

function finish(): void {
  const { over, bumps, nears, landed: many } = harbour;
  setHolding(false);
  grips.clear();
  chosen = null;
  sounds.swell(false);
  if (watch === ALWAYS) {
    const best = many > log.best;
    if (best) keep({ done: {}, best: many });
    ended(`${many} in`, [para('That’s three bumps, so that’s breakfast.'), para(best ? 'It’s your best morning.' : `Your best morning’s ${log.best}.`, 'aside')], ['Again', begin], ['Back to the log', () => choose(watch)]);
    return;
  }
  if (over === 'lost') {
    ended('Three bumps', [para(`You got ${many} in. They’ve sent you up the hill for a biscuit while everybody calms down.`), para('You can hold the tide while you think, and draw while it’s held. A long way round is still a way in.', 'aside')], ['Have another go', begin], ['Back to the log', () => choose(watch)]);
    return;
  }
  const finale = watch.id === 'eleven';
  keep({ done: { [watch.id]: { clean: !bumps, nears } }, best: 0 });
  sounds.song();
  const how = `${bumps ? `${bumps === 1 ? 'One bump' : 'Two bumps'}` : 'Not one bump'}, and ${nears ? `${nears} near ${nears === 1 ? 'miss' : 'misses'}` : 'nobody even close'}.`;
  if (finale) {
    drained = 0;
    const clean = cleanSoFar(log);
    ended('In the morning', [...ENDING.map((text) => para(text, 'hand')), para(`${how} ${clean === WATCHES.length ? 'And that’s the whole morning without a bump.' : `${clean} of the eight hours without a bump, so far.`}`, 'aside')], ['Tomorrow morning', () => choose(ALWAYS)], ['Back to the log', () => choose(watch)]);
    return;
  }
  const next = WATCHES[WATCHES.indexOf(watch) + 1]!;
  ended('Everybody’s in', [para(watch.after, 'hand'), para(how, 'aside')], [next.hour, () => choose(next)], ['Again', begin]);
}
function ended(title: string, lines: readonly HTMLElement[], ...offered: readonly Offer[]): void {
  to('end');
  showHours();
  letter.replaceChildren(heading(title), ...lines, ...(saving ? [] : [para('This browser won’t keep the log once you close the page.', 'aside')]));
  letter.scrollTop = 0;
  offer(...offered);
  acts.querySelector('button')?.focus({ preventScroll: true });
}
function keep(changes: Log): void {
  // Another tab may have been on watch too.
  log = merge(merge(log, readLog(read(SAVED_AS))), changes);
  saving = save(SAVED_AS, JSON.stringify(log));
}

/* Drawing them lines. */

interface Grip {
  readonly ship: Ship;
  readonly from: Point;
  drawing: boolean;
  done: boolean;
}
const grips = new Map<number, Grip>();
const unit = (): number => SIZE / Math.max(1, chart.clientWidth);
const spot = (event: PointerEvent): Point => {
  const box = chart.getBoundingClientRect();
  return [((event.clientX - box.left) / box.width) * SIZE, ((event.clientY - box.top) / box.height) * SIZE];
};
const out = (ship: Ship | null): ship is Ship => ship !== null && harbour.ships.includes(ship) && listens(ship);

/** Where they’re pointing, if it’s somewhere this one would finish: its jetty, or the edge for going home. */
function meant(ship: Ship, [x, y]: Point): Point | null {
  if (ship.flag !== 'home') return harbour.meant(ship, x, y)?.end ?? null;
  const edges: readonly Point[] = [[0, y], [SIZE, y], [x, 0], [x, SIZE]];
  return edges.find(([ex, ey]) => Math.hypot(ex - x, ey - y) < 50) ?? null;
}

chart.addEventListener('pointerdown', (event) => {
  if (stage !== 'play' || event.button !== 0 || grips.has(event.pointerId)) return;
  const at = spot(event);
  const ship = harbour.hail(...at, Math.max(38, (chosen ? 22 : 30) * unit()));
  const place = out(chosen) ? meant(chosen, at) : null;
  // Unless there’s somebody else there, and nearer.
  if (out(chosen) && place && !(ship && ship !== chosen && Math.hypot(ship.x - at[0], ship.y - at[1]) < Math.hypot(place[0] - at[0], place[1] - at[1])) && harbour.plot(chosen, place)) {
    sounds.horn();
    chosen = null;
    return;
  }
  if (ship) {
    grips.set(event.pointerId, { ship, from: at, drawing: false, done: false });
    chart.setPointerCapture(event.pointerId);
  } else if (out(chosen)) {
    // Pick a ship, then pick a place.
    if (harbour.plot(chosen, at)) {
      sounds.set();
      chosen = null;
    }
  }
});
chart.addEventListener('pointermove', (event) => {
  const grip = grips.get(event.pointerId);
  if (!grip || grip.done || !out(grip.ship)) return;
  for (const one of event.getCoalescedEvents?.().length ? event.getCoalescedEvents() : [event]) {
    const at = spot(one);
    if (!grip.drawing) {
      if (Math.hypot(at[0] - grip.from[0], at[1] - grip.from[1]) < 12) continue;
      grip.drawing = true;
      chosen = null;
      harbour.begin(grip.ship);
    }
    if (harbour.draw(grip.ship, ...at) === 'done') {
      grip.done = true;
      sounds.horn(grip.ship.kind === 'barge' ? 7 : 0);
      return;
    }
  }
});
for (const over of ['pointerup', 'pointercancel'] as const) chart.addEventListener(over, (event) => {
  const grip = grips.get(event.pointerId);
  if (!grip) return;
  grips.delete(event.pointerId);
  if (grip.drawing || over === 'pointercancel' || !out(grip.ship)) return;
  chosen = chosen === grip.ship ? null : grip.ship;
  if (chosen) sounds.set();
});

addEventListener('keydown', (event) => {
  if (stage !== 'play' || event.metaKey || event.ctrlKey || event.altKey) return;
  const onChartNow = document.activeElement === chart || document.activeElement === document.body;
  if (event.key === 'p' || (event.key === ' ' && onChartNow)) {
    event.preventDefault();
    if (!event.repeat) setHolding(!holding);
    return;
  }
  if (event.key === 'f' && !event.repeat) setQuick(!quick);
  if (event.key === 'Escape') chosen = null;
  if (!onChartNow) return;
  const mine = harbour.ships.filter(listens);
  if (event.key === ',' || event.key === '.') {
    const n = chosen ? mine.indexOf(chosen) : -1;
    chosen = mine[(n + (event.key === '.' ? 1 : -1 + Number(n < 0)) + mine.length) % Math.max(1, mine.length)] ?? null;
    aloud(chosen ? `${capital(nameOf(chosen))}, ${cargo(chosen)}, ${chosen.bound !== -1 ? 'on its way' : 'no line yet'}. ${mine.length} out there.` : 'Nobody out there.');
    return;
  }
  if (!out(chosen)) return;
  if (event.key === 'Enter' && !event.repeat) {
    const home = harbour.home(chosen);
    if (home && harbour.plot(chosen, home)) {
      sounds.horn();
      aloud('Sent.');
    } else aloud('There’s no way there from here.');
  }
  const way = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[event.key];
  if (way) {
    event.preventDefault();
    if (chosen.bound !== -1) harbour.begin(chosen);
    const [x, y] = chosen.line[chosen.line.length - 1] ?? [chosen.x, chosen.y];
    const how = harbour.draw(chosen, x + way[0]! * 50, y + way[1]! * 50);
    aloud(how === 'shore' ? 'That’s the shore.' : how === 'done' ? 'That’s it there.' : 'Drawn.');
  }
});

/* The picture. */

const FOGS = [[0, 210, 150, 0.021], [2.1, 480, 180, 0.016], [4.4, 330, 130, 0.026]] as const;
function fogs(): readonly (readonly [x: number, y: number, wide: number])[] {
  return FOGS.map(([off, , wide, pace], i) => [400 + Math.sin(time * pace * 3 + off) * 330, 420 + Math.cos(time * pace * 2.3 + off * 2) * 260 + i * 10, wide]);
}

function drawFog(pen: Pen): void {
  for (const [x, y, wide] of fogs()) for (let i = 0; i < 6; i++) {
    const [px, py, far] = [x + Math.cos(i * 1.9) * wide * 0.55, y + Math.sin(i * 1.9) * wide * 0.32, wide * (0.6 + (i % 3) * 0.12)];
    const cloud = pen.createRadialGradient(px, py, 0, px, py, far);
    cloud.addColorStop(0, 'rgb(244 240 226 / 0.62)');
    cloud.addColorStop(0.6, 'rgb(244 240 226 / 0.4)');
    cloud.addColorStop(1, 'rgb(244 240 226 / 0)');
    pen.fillStyle = cloud;
    pen.fillRect(px - far, py - far, far * 2, far * 2);
  }
  // They’ve all got lamps.
  for (const ship of harbour.ships) {
    const lamp = pen.createRadialGradient(ship.x, ship.y - 12, 0, ship.x, ship.y - 12, 15);
    lamp.addColorStop(0, colourOf(ship.flag));
    lamp.addColorStop(0.3, colourOf(ship.flag));
    lamp.addColorStop(1, `${colourOf(ship.flag)}00`);
    pen.fillStyle = lamp;
    pen.fillRect(ship.x - 15, ship.y - 27, 30, 30);
  }
}

function draw(): void {
  const across = Math.round(chart.clientWidth * Math.min(2, devicePixelRatio || 1));
  if (across < 2) return;
  if (chart.width !== across) chart.width = chart.height = across;
  const pen = chart.getContext('2d')!;
  pen.setTransform(across / SIZE, 0, 0, across / SIZE, 0, 0);
  pen.drawImage(paperFor(watch.sea), 0, 0, SIZE, SIZE);
  if (drained >= 0) {
    pen.globalAlpha = calm.matches ? 1 : Math.min(1, Math.max(0, drained - 1.5) / 4);
    pen.drawImage(paperFor(DRY), 0, 0, SIZE, SIZE);
    pen.globalAlpha = 1;
    aground(pen);
    return;
  }
  const still = calm.matches ? 0 : time;
  // Glints.
  if (!calm.matches) {
    pen.strokeStyle = 'rgb(255 255 255 / 0.75)';
    pen.lineWidth = 1.6;
    pen.beginPath();
    for (let i = 0; i < 26; i++) {
      const beat = (time * 0.25 + i * 0.37) % 1;
      const [x, y] = [40 + ((i * 271 + Math.floor(time * 0.25 + i * 0.37) * 97) % 720), 40 + ((i * 163 + Math.floor(time * 0.25 + i * 0.37) * 211) % 720)];
      if (beat > 0.5 || !wet(x, y)) continue;
      const wide = Math.sin(beat * 2 * Math.PI) * 7;
      pen.moveTo(x - wide, y);
      pen.quadraticCurveTo(x, y - 3, x + wide, y);
    }
    pen.stroke();
  }
  const wanted = new Set([...grips.values()].map(({ ship }) => ship.flag));
  if (out(chosen)) wanted.add(chosen.flag);
  for (const berth of harbour.berths) drawBerth(pen, berth, wanted.has(berth.goods), still);
  // A ferry that’s about to come out again.
  for (const { berth, wait } of harbour.ashore) {
    pen.beginPath();
    pen.arc(...harbour.berths[berth]!.end, 29, -Math.PI / 2, -Math.PI / 2 + Math.max(0.02, 1 - wait / 6) * Math.PI * 2);
    pen.strokeStyle = colourOf('home');
    pen.lineWidth = 6;
    pen.stroke();
  }
  if (wanted.has('home')) {
    pen.strokeStyle = colourOf('home');
    pen.lineWidth = 8;
    pen.setLineDash([18, 12]);
    pen.strokeRect(6, 6, SIZE - 12, SIZE - 12);
    pen.setLineDash([]);
  }
  for (const ship of harbour.ships) drawLine(pen, [ship.x, ship.y], ship.line, ship.flag, ship.bound !== -1, still);
  const worried = new Set<Ship>();
  harbour.ships.forEach((one, i) => {
    for (const two of harbour.ships.slice(i + 1)) if (!one.grace && !two.grace && between(one, two).gap < 34) worried.add(one).add(two);
  });
  for (const ship of [...harbour.ships].sort((one, two) => one.y - two.y)) drawShip(pen, ship, { time: still, big: chart.clientWidth < 460 ? 1.3 : 1, chosen: ship === chosen || [...grips.values()].some((grip) => grip.ship === ship), worried: worried.has(ship) });
  if (watch.fog) drawFog(pen);
  for (const { kind, flag, x, y, way, wait } of harbour.coming) {
    const [px, py] = [Math.min(SIZE - 34, Math.max(34, x)), Math.min(SIZE - 34, Math.max(34, y))];
    const beat = calm.matches ? 1 : 1 + Math.sin(wait * 8) * 0.08;
    pen.save();
    pen.translate(px, py);
    pen.scale(beat, beat);
    pen.beginPath();
    pen.arc(0, 0, 21, 0, 7);
    pen.fillStyle = flag === 'none' ? INK : colourOf(flag);
    pen.fill();
    pen.strokeStyle = PAPER;
    pen.lineWidth = 3;
    pen.stroke();
    if (flag === 'none') {
      pen.fillStyle = PAPER;
      pen.font = '700 22px Caudex, serif';
      pen.textAlign = 'center';
      pen.textBaseline = 'middle';
      pen.fillText(kind === 'three' ? 'III' : '!', 0, 1);
    } else emblem(pen, flag, 0, 0, 10);
    pen.rotate(way);
    pen.beginPath();
    pen.moveTo(34, 0);
    pen.lineTo(25, -8);
    pen.lineTo(25, 8);
    pen.fillStyle = INK;
    pen.fill();
    pen.restore();
  }
  for (const { at, text, colour, age } of notes) {
    pen.save();
    pen.globalAlpha = Math.min(1, (1.6 - age) * 2);
    pen.font = '700 25px Caudex, serif';
    pen.textAlign = 'center';
    pen.lineJoin = 'round';
    pen.lineWidth = 6;
    pen.strokeStyle = PAPER;
    pen.fillStyle = colour;
    const [x, y] = [Math.min(SIZE - 70, Math.max(70, at[0])), Math.max(40, at[1] - 34 - (calm.matches ? 0 : age * 18))];
    pen.strokeText(text, x, y);
    pen.fillText(text, x, y);
    pen.restore();
  }
}
const wet = (x: number, y: number): boolean => onChart(x, y, 14) && watch.sea - height(x, y) > 4;

/** Half past twelve. */
function aground(pen: Pen): void {
  const spots = [[250, 470, -0.32], [420, 545, 0.24], [560, 430, -0.2]] as const;
  const seen = calm.matches ? 1 : Math.min(1, Math.max(0, drained - 1) / 2);
  pen.globalAlpha = seen;
  // The sheep are back.
  pen.strokeStyle = INK;
  pen.lineWidth = 1.5;
  for (let i = 0; i < 17; i++) {
    const [x, y] = [150 + ((i * 97) % 500) + (calm.matches ? 0 : Math.sin(time * 0.3 + i) * 5), 380 + ((i * 61) % 260)];
    pen.fillStyle = INK;
    pen.fillRect(x - 5, y + 3, 2, 6);
    pen.fillRect(x + 3, y + 3, 2, 6);
    pen.fillStyle = '#fffaf0';
    pen.beginPath();
    pen.ellipse(x, y, 9, 6.500, 0, 0, 7);
    pen.fill();
    pen.stroke();
    pen.fillStyle = INK;
    pen.beginPath();
    pen.ellipse(x + 9, y - 2, 3.500, 4, 0, 0, 7);
    pen.fill();
  }
  spots.forEach(([x, y, lean]) => {
    pen.save();
    pen.translate(x, y);
    pen.rotate(lean);
    pen.scale(1.9, 1.9);
    drawRig(pen, 'three', 'none', calm.matches ? 0 : time);
    pen.restore();
  });
  pen.globalAlpha = 1;
}

let last = 0;
function loop(now: number): void {
  requestAnimationFrame(loop);
  const passed = Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;
  if (document.hidden) return;
  time += passed;
  if (drained >= 0) drained += passed;
  notes = notes.filter((note) => (note.age += passed) < 1.6);
  if (stage === 'play' && !holding) {
    owed += passed * (quick ? 2.5 : 1);
    while (owed >= STEP && stage === 'play') {
      owed -= STEP;
      harbour.step(STEP);
      for (const news of harbour.tell()) hear(news);
      if (chosen && !out(chosen)) chosen = null;
      if (harbour.over) finish();
    }
  }
  draw();
}

holdButton.addEventListener('click', () => setHolding(!holding));
quickButton.addEventListener('click', () => setQuick(!quick));
find('#leave').addEventListener('click', () => {
  grips.clear();
  setHolding(false);
  sounds.swell(false);
  choose(watch);
});
document.addEventListener('visibilitychange', () => {
  sounds.rest(document.hidden);
  if (document.hidden && stage === 'play') setHolding(true);
});
const catchUp = (): void => {
  log = saving ? readLog(read(SAVED_AS)) : log;
  if (stage === 'title') choose(isOpen(watch) ? watch : WATCHES[0]!);
};
addEventListener('storage', (event) => {
  if (event.key === SAVED_AS || event.key === null) catchUp();
});
addEventListener('pageshow', (event) => {
  if (event.persisted) catchUp();
});
const soundButton = find<HTMLButtonElement>('#sound');
const showSound = (): void => soundButton.setAttribute('aria-pressed', String(sounds.playing));
soundButton.addEventListener('click', () => {
  sounds.playing = !sounds.playing;
  sounds.wake();
  save(MUTED_AS, sounds.playing ? 'no' : 'yes');
  showSound();
});
showSound();
if (import.meta.env.DEV) Object.assign(window, { ships: { watch: () => harbour, won: () => { harbour.over = 'won'; finish(); } } });
choose(WATCHES[Math.min(WATCHES.length - 1, doneSoFar(log))]!);
// The names on the chart need their own letters.
void Promise.all(['700 16px Caudex', 'italic 16px Caudex'].map((font) => document.fonts.load(font))).catch(() => undefined).then(() => {
  papers.clear();
  ready = true;
  document.body.dataset.ready = '';
  requestAnimationFrame((now) => {
    last = now;
    loop(now);
  });
});
