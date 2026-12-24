import { Band } from './band';
import { Judge, SPOT, middle, pickUp, rate, ready, type News } from './judge';
import { afterHours, number, rehearsal } from './numbers';
import { ACTS, PROGRAMME, type Act, type Id } from './programme';
import { SCENES, type View } from './scenes';
import { PAPER, clamp, disc, letters, line, snip, star, type Pen } from './scissors';
import type { Hit, Score } from './score';
import { FURTHEST, NEW, SAVED_AS, SOUND_AS, haloes, next, played, rating, readBook, swinging, type Book } from './store';
import { BILL, RATINGS, goodnight, habit } from './words';

const find = <T extends Element = HTMLElement>(name: string): T => {
  const found = document.querySelector<T>(name);
  if (!found) throw new Error(`Nothing called ${name}`);
  return found;
};
const read = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const save = (key: string, value: string): void => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // It's only for tonight, then.
  }
};

const still = matchMedia('(prefers-reduced-motion: reduce)');
let book: Book = readBook(read(SAVED_AS));
const keep = (change: Partial<Book>): void => {
  // Another tab may have been playing too.
  const other = readBook(read(SAVED_AS));
  let best = { ...other.best, ...book.best };
  for (const id of PROGRAMME) {
    const [a, b] = [other.best[id], book.best[id]];
    if (a && b) best = { ...best, [id]: { points: Math.max(a.points, b.points), halo: a.halo || b.halo } };
  }
  book = { ...book, late: Math.max(book.late, other.late), best, ...change };
  save(SAVED_AS, JSON.stringify(book));
};
const band = new Band(read(SOUND_AS) !== 'off');

/* ------------------------------------------------------------------------------------ The stage */
const stage = find<HTMLCanvasElement>('#stage');
const hero = find<HTMLCanvasElement>('#hero');

interface Room {
  readonly pen: Pen;
  readonly scale: number;
  readonly wide: number;
  readonly tall: number;
  /** Where the middle is, and the bottom edge below it. */
  readonly x: number;
  readonly y: number;
  readonly foot: number;
}
/** Sizes a canvas to its box, and finds room in it for 640 by `need` with space left at the top and bottom. */
function room(canvas: HTMLCanvasElement, above: number, below: number, need = 640, dense = Math.min(2, devicePixelRatio || 1)): Room | null {
  const { clientWidth: w, clientHeight: h } = canvas;
  if (!w || !h) return null;
  const sharp = Math.min(dense, Math.sqrt(3.2e6 / (w * h)));
  const [pw, ph] = [Math.round(w * sharp), Math.round(h * sharp)];
  if (canvas.width !== pw || canvas.height !== ph) {
    canvas.width = pw;
    canvas.height = ph;
  }
  const pen = canvas.getContext('2d');
  if (!pen) return null;
  const scale = Math.min(w / 640, (h - above - below) / need);
  // Whatever is spare on a tall screen is shared out.
  const y = h - below - 320 * scale - Math.max(0, h - above - below - need * scale) * 0.45;
  return { pen, scale: scale * sharp, wide: w / 2 / scale, tall: Math.max(y, h - y) / scale, x: pw / 2, y: y * sharp, foot: (h - y) / scale };
}
const enter = ({ pen, scale, x, y }: Room): void => {
  pen.setTransform(scale, 0, 0, scale, x, y);
  pen.lineCap = 'round';
  pen.lineJoin = 'round';
};

const backs = new Map<string, HTMLCanvasElement>();
/** What never moves is cut out once for every size of room. */
function back(place: Room, act: Act): void {
  const small = Math.min(place.scale, Math.sqrt(1.6e6 / (4 * place.wide * place.tall)));
  const [w, h] = [Math.ceil(2 * place.wide * small), Math.ceil(2 * place.tall * small)];
  const name = `${act} ${w} ${h}`;
  let picture = backs.get(name);
  if (!picture) {
    if (backs.size > 14) backs.clear();
    picture = document.createElement('canvas');
    picture.width = w;
    picture.height = h;
    const pen = picture.getContext('2d');
    if (!pen) return;
    pen.setTransform(small, 0, 0, small, w / 2, h / 2);
    SCENES[act].back(pen, place.wide, place.tall);
    backs.set(name, picture);
  }
  place.pen.drawImage(picture, -place.wide, -place.tall, 2 * place.wide, 2 * place.tall);
}
function show(place: Room, act: Act, view: Omit<View, 'pen' | 'wide' | 'tall'>): void {
  enter(place);
  back(place, act);
  SCENES[act].draw({ ...view, pen: place.pen, wide: place.wide, tall: place.tall });
}
const actAt = (score: Score, beat: number): Act => (score.parts.filter(({ from }) => from <= beat + 1e-6).at(-1) ?? score.parts[0]!).act;

/* ---------------------------------------------------------------------------------- What's going on */
type Show = { readonly kind: 'show'; readonly id: Id } | { readonly kind: 'rehearse'; readonly id: Act } | { readonly kind: 'late' };
interface Run {
  readonly show: Show;
  readonly score: Score;
  readonly judge: Judge;
  /** `performance.now()` at beat 0. */
  began: number;
  /** What was being allowed for when it began. */
  nudge: number;
  /** The beat it was last picked up from. */
  from: number;
  /** The last time that was got to, in seconds. */
  now: number;
  last: { beat: number; good: boolean; count: number } | null;
  /** What is being pressed, if it is holding a note. */
  held: string | null;
  paused: boolean;
  over: boolean;
  lives: number;
  /** When the last halo went, so that one slip doesn't cost two. */
  lost: number;
  /** Rehearsed enough, and about to go on. */
  ready: boolean;
}
let run: Run | null = null;
let timer = 0;

const LIVES = 3;
const clock = (stamp: number, { began, nudge }: Run): number => (stamp - began - nudge) / 1000;
/** The first go of a rehearsal is shown to you. */
const shown = (show: Show, hit: Hit): boolean => show.kind === 'rehearse' && hit.go <= 1;

function go(to: 'bill' | 'play'): void {
  document.body.dataset.stage = to;
  find('#bill').hidden = to !== 'bill';
  find('#house').hidden = to !== 'play';
}
const sheets = (open: '#paused' | '#over' | null): void => {
  for (const name of ['#paused', '#over'] as const) find(name).hidden = name !== open;
  find('#pause').hidden = open !== null;
  document.body.toggleAttribute('data-sheet', open !== null);
};

async function start(show: Show, round = false): Promise<void> {
  clearTimeout(timer);
  band.clear();
  const score = show.kind === 'late' ? afterHours(Math.random) : show.kind === 'show' ? number(show.id) : rehearsal(show.id);
  const mine: Run = { show, score, judge: new Judge(score), began: Infinity, nudge: 0, from: 0, now: -99, last: null, held: null, paused: false, over: false, lives: LIVES, lost: -9, ready: false };
  run = mine;
  go('play');
  sheets(null);
  window.scrollTo(0, 0);
  find('#now').textContent = show.kind === 'late' ? 'After hours' : `${show.kind === 'rehearse' ? 'Rehearsal: ' : ''}${BILL[show.id].title}`;
  find('#rule').hidden = show.kind !== 'rehearse';
  find('#lives').hidden = show.kind !== 'late';
  // Going round again by itself shouldn't move anybody off the button they were on.
  if (!round || document.activeElement !== find('#skip')) stage.focus({ preventScroll: true });
  stage.setAttribute('aria-label', show.kind === 'late' ? 'The stage. Press Space in time.' : `The stage. ${BILL[show.id].rule}`);
  explain(mine);
  tellLives(mine);
  // The sound card may never answer. The show goes on without it.
  await Promise.race([band.wake(), new Promise((done) => setTimeout(done, 500))]);
  if (run === mine && !mine.paused) cueIn(mine, 0, 600);
}
/** Counts in, and starts from `beat`. */
function cueIn(it: Run, beat: number, wait: number): void {
  const lead = it.score.lead;
  it.nudge = book.nudge;
  // Late speakers need telling sooner.
  it.began = performance.now() + wait + Math.max(0, it.nudge) + band.lag - it.score.tempo.seconds(beat - lead) * 1000 - it.nudge;
  it.from = beat;
  it.now = clock(performance.now(), it);
  it.last = null;
  it.held = null;
  const { results } = it.judge;
  const own = results.filter(({ hit }) => !hit.up && shown(it.show, hit)).map(({ hit, index }) => {
    const end = results[index + 1]?.hit;
    return { at: hit.at, long: end?.up ? end.at - hit.at : 0, hit };
  });
  band.play(it.score, it.began, beat, lead, own);
  stage.dataset.began = String(it.began + it.nudge);
}

const said = { text: '' };
function explain(it: Run): void {
  if (it.show.kind !== 'rehearse') return;
  const { rule, more } = BILL[it.show.id];
  const waiting = it.judge.results.find(({ mark }) => !mark);
  const short = stage.clientHeight < 430;
  const text = it.ready ? 'That’s it. You’re on!' : waiting && shown(it.show, waiting.hit) ? `Watch the one in yellow. ${rule}` : `Now you. ${rule}${short ? '' : ` ${more}`}`;
  if (text === said.text) return;
  said.text = text;
  find('#what').textContent = text;
}
function tellLives(it: Run): void {
  if (it.show.kind !== 'late') return;
  const rings = find('#haloes');
  rings.replaceChildren(
    ...Array.from({ length: LIVES }, (_, i) => {
      const ring = document.createElement('i');
      if (i >= it.lives) ring.className = 'gone';
      return ring;
    }),
  );
  rings.setAttribute('aria-label', `${it.lives} ${it.lives === 1 ? 'halo' : 'haloes'} left`);
  if (it.lives < LIVES) find('#lost').textContent = `${it.lives} ${it.lives === 1 ? 'halo' : 'haloes'} left`;
  else find('#lost').textContent = '';
  find('#kept').textContent = String(it.judge.landed);
}

function pause(): void {
  if (!run || run.paused || run.over) return;
  clearTimeout(timer);
  run.paused = true;
  run.held = null;
  band.clear();
  find('#paused-rule').textContent = run.show.kind === 'late' ? 'Three slips and it’s home time.' : BILL[run.show.id].rule;
  find('#rehearse').hidden = run.show.kind !== 'show' || run.show.id === 'finale';
  sheets('#paused');
  find('#paused-name').focus();
}
async function carryOn(): Promise<void> {
  const it = run;
  if (!it?.paused) return;
  sheets(null);
  stage.focus({ preventScroll: true });
  if (it.ready) {
    void start({ kind: 'show', id: it.show.kind === 'rehearse' ? it.show.id : 'clap' });
    return;
  }
  await Promise.race([band.wake(), new Promise((done) => setTimeout(done, 500))]);
  if (run !== it || !it.paused) return;
  if (document.hidden) {
    sheets('#paused');
    return;
  }
  it.paused = false;
  // Back to the start of a bar, and nothing that had already gone wrong gets another chance after hours.
  const from = Math.max(0, pickUp(it.score, it.score.tempo.beat(it.now)));
  it.judge.rewind(from);
  it.lost = -9;
  tellLives(it);
  cueIn(it, from, 300);
}

function toBill(): void {
  clearTimeout(timer);
  const from = run;
  run = null;
  band.clear();
  go('bill');
  deal();
  const id = from?.show.kind === 'late' ? 'late' : from?.show.id;
  const card = document.querySelector<HTMLElement>(`.card[data-id="${id ?? 'clap'}"]`);
  card?.scrollIntoView({ block: 'center' });
  card?.focus({ preventScroll: true });
}

/* ------------------------------------------------------------------------------------------ Pressing */
/** When something happened, on the page's clock. Some browsers stamp events with other clocks. */
const moment = (event: Event): number => {
  const now = performance.now();
  return event.timeStamp > now - 1000 && event.timeStamp <= now + 1 ? event.timeStamp : now;
};
const live = (): Run | null => (run && !run.paused && !run.over && Number.isFinite(run.began) ? run : null);

function press(it: Run, time: number, by: string): void {
  const upcoming = it.judge.results.find(({ mark, hit }) => !mark && !hit.up);
  if (by !== 'robot') {
    if (it.ready || it.held === 'robot' || (upcoming && shown(it.show, upcoming.hit))) return;
    // Nobody minds what you do while the band is counting in.
    if (time < it.score.tempo.seconds(it.from) - 0.2) return;
    // Or during the applause.
    if (!upcoming) return;
  }
  const news = it.judge.press(time);
  const beat = it.score.tempo.beat(time);
  const act = news.kind === 'stray' ? actAt(it.score, beat) : news.result.hit.act;
  const good = news.kind === 'hit';
  it.last = { beat, good, count: (it.last?.count ?? 0) + 1 };
  if (good && it.judge.holding === news.result) it.held = by;
  // The band has the shown ones in its own part, on time for these speakers.
  if (by !== 'robot') band.answer(act, good ? news.result.hit : null, good);
  if (!good) slip(it, time);
  tellLives(it);
}
function release(it: Run, time: number, by: string): void {
  if (it.held !== by) return;
  it.held = null;
  band.letGo();
  const news = it.judge.release(time);
  if (news) hear(it, news);
}
function hear(it: Run, news: News): void {
  if (news.kind !== 'missed') return;
  if (news.result.hit.up || news.result.hit.act === 'kings') {
    band.letGo();
    it.held = null;
  }
  slip(it, Math.min(it.now, news.result.time));
}
/** After hours, a slip costs a halo. */
function slip(it: Run, time: number): void {
  if (it.show.kind !== 'late' || it.over || time - it.lost < 0.4) return;
  it.lost = time;
  it.lives--;
  tellLives(it);
  if (it.lives <= 0) finish(it);
}

stage.addEventListener('pointerdown', (event) => {
  if (event.button > 0) return;
  event.preventDefault();
  stage.focus({ preventScroll: true });
  const it = live();
  if (it) press(it, clock(moment(event), it), `pointer ${event.pointerId}`);
});
for (const name of ['pointerup', 'pointercancel'] as const)
  addEventListener(name, (event) => {
    const it = live();
    if (it) release(it, clock(moment(event), it), `pointer ${event.pointerId}`);
  });
stage.addEventListener('contextmenu', (event) => event.preventDefault());

addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey || find<HTMLDialogElement>('#tuning').open) return;
  const { code, key } = event;
  const onButton = event.target instanceof Element && !!event.target.closest('button, a');
  if (key === 'm' || key === 'M') {
    if (!event.repeat) find('#sound').click();
    return;
  }
  if (document.body.dataset.stage !== 'play' || !run) return;
  if (key === 'Escape' || key === 'p' || key === 'P') {
    if (event.repeat) return;
    if (run.paused) void carryOn();
    else if (run.over) toBill();
    else pause();
    return;
  }
  if (onButton && (key === 'Enter' || key === ' ')) {
    // A key still down from playing shouldn't press whatever comes along.
    if (event.repeat) event.preventDefault();
    return;
  }
  const it = live();
  if (!it || !(key === ' ' || key === 'Enter' || key.startsWith('Arrow') || /^[a-z0-9]$/i.test(key))) return;
  event.preventDefault();
  if (!event.repeat) press(it, clock(moment(event), it), code || key);
});
addEventListener('keyup', (event) => {
  const it = live();
  if (it) release(it, clock(moment(event), it), event.code || event.key);
});
addEventListener('blur', () => {
  const it = live();
  if (it?.held && it.held !== 'robot') release(it, clock(performance.now(), it), it.held);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    pause();
    find<HTMLDialogElement>('#tuning').close();
    band.rest();
  } else if (band.on && run) void band.wake();
});

/* --------------------------------------------------------------------------------------------- Time */
/** Plays the parts that are for watching. */
function robot(it: Run, time: number): void {
  if (it.show.kind !== 'rehearse') return;
  if (it.held === 'robot') {
    const end = it.judge.holding && it.judge.results[it.judge.holding.index + 1];
    if (!end || time >= end.time) release(it, end?.time ?? time, 'robot');
  }
  for (const one of it.judge.results) {
    if (one.time > time || !shown(it.show, one.hit)) break;
    if (!one.mark && !one.hit.up) press(it, one.time, 'robot');
  }
}
const rehearsed = (it: Run): boolean => ready(it.judge, (hit) => shown(it.show, hit));

function step(it: Run, stamp: number): void {
  const time = clock(stamp, it);
  it.now = time;
  robot(it, time);
  for (const news of it.judge.advance(time)) hear(it, news);
  if (it.over) return;
  if (it.show.kind === 'rehearse') {
    const { id } = it.show;
    if (!it.ready && rehearsed(it)) {
      it.ready = true;
      timer = window.setTimeout(() => void start({ kind: 'show', id }), 2200);
    }
    explain(it);
    if (!it.ready && time > it.score.tempo.seconds(it.score.end)) void start(it.show, true);
  } else if (time > it.score.tempo.seconds(it.score.end) + 0.4) finish(it);
}

function finish(it: Run): void {
  it.over = true;
  it.held = null;
  band.clear();
  const { show, judge } = it;
  // Written down at once, in case somebody leaves before the notices are out.
  const kept = judge.landed;
  const { points, flawless } = judge;
  const lateBest = Math.max(readBook(read(SAVED_AS)).late, book.late);
  const before = show.kind === 'show' ? (book.best[show.id]?.points ?? null) : null;
  if (show.kind === 'late') keep({ late: Math.max(kept, lateBest) });
  else if (show.kind === 'show') {
    book = played(book, show.id, points, flawless);
    keep({});
  }
  // Let the last thing that happened be seen.
  timer = window.setTimeout(() => {
    if (run !== it) return;
    const late = show.kind === 'late';
    let title: string;
    let onward: string;
    if (show.kind === 'late') {
      const record = kept > lateBest;
      title = goodnight(kept);
      find('#points').textContent = `${kept} kept in time. ${record ? 'That’s your best yet.' : `Your best is ${book.late}.`}`;
      onward = 'Once more';
    } else {
      const { id } = show as { id: Id };
      const verdict = rate(points, flawless);
      title = RATINGS[verdict];
      find('#points').textContent = `${points} out of 100.${before !== null && points > before ? ' Better than last time.' : ''}`;
      find('#review').textContent = BILL[id].says[verdict];
      find('#critic').textContent = BILL[id].by;
      const after = following(id);
      onward = after ? `Next: ${BILL[after].title}` : 'Stay after hours';
    }
    find('#verdict').textContent = title;
    find('blockquote').hidden = late;
    const off = judge.habit;
    const tends = off === null ? null : habit(off);
    find('#tends').hidden = tends === null;
    find('#tends span').textContent = tends ?? '';
    find('#wait').hidden = false;
    find('#wait').onclick = () => {
      keep({ nudge: Math.round(clamp(book.nudge + (off ?? 0) * 1000, -FURTHEST, FURTHEST)) });
      find('#wait').hidden = true;
      find('#tends span').textContent = 'Done. The band will allow for it from now on. Tune up, on the programme, changes it back.';
      find('#onward').focus();
    };
    find('#onward').textContent = onward;
    find('#encore').hidden = late;
    find('#practise').hidden = late || (show.kind === 'show' && show.id === 'finale');
    sheets('#over');
    // Nobody stops tapping the moment the music does.
    const sheet = find('#over');
    sheet.inert = true;
    window.setTimeout(() => {
      sheet.inert = false;
      if (run === it) find('#verdict').focus({ preventScroll: true });
    }, 550);
    sheet.scrollTop = 0;
  }, show.kind === 'late' ? 900 : 300);
}
const following = (id: Id): Id | null => PROGRAMME[PROGRAMME.indexOf(id) + 1] ?? null;
/** Acts you haven't played get rehearsed first. */
function open(id: Id | 'late'): void {
  if (id === 'late') void start({ kind: 'late' });
  else if (id !== 'finale' && !book.best[id]) void start({ kind: 'rehearse', id });
  else void start({ kind: 'show', id });
}

/* ------------------------------------------------------------------------------------------ Drawing */
/** What's coming, sliding down a line towards the halo. */
function strip(place: Room, it: Run, beat: number, low: number): void {
  const { pen, wide } = place;
  const each = Math.min(118, wide / 4.4);
  const [half, y] = [Math.min(wide - 14, 520), low];
  const ring = -half + 52;
  const x = (at: number) => ring + (at - beat) * each;
  snip(pen, PAPER.black, [[-half, y - 31], [half, y - 34], [half + 4, y + 31], [-half - 4, y + 33]], 0);
  line(pen, '#fdf5e340', 3, [[-half + 14, y], [half - 14, y]]);
  for (const bar of it.score.bars) if (x(bar) > ring && x(bar) < half - 12) line(pen, '#fdf5e340', 3, [[x(bar), y - 18], [x(bar), y + 18]]);
  const { results } = it.judge;
  results.forEach(({ hit, mark }, i) => {
    if (hit.up || x(hit.at) > half - 20 || hit.at < beat - 1.4) {
      if (!results[i + 1]?.hit.up || hit.up || results[i + 1]!.hit.at < beat - 1) return;
    }
    if (x(hit.at) > half - 20) return;
    const end = results[i + 1]?.hit.up ? results[i + 1]! : null;
    const colour = mark === 'missed' ? PAPER.red : shown(it.show, hit) ? PAPER.lilac : PAPER.yellow;
    if (end) {
      const from = Math.max(mark ? ring : -half + 14, x(hit.at));
      const to = Math.min(half - 16, x(end.hit.at));
      if (to > from) line(pen, colour, 15, [[from, y], [to, y]]);
    }
    if (mark && mark !== 'missed') return;
    if (x(hit.at) > -half + 14) disc(pen, colour, x(hit.at), y, 14, 14, 0);
  });
  pen.beginPath();
  pen.ellipse(ring, y, 23, 23, 0, 0, Math.PI * 2);
  pen.lineWidth = 6;
  pen.strokeStyle = PAPER.cream;
  pen.stroke();
  const last = results.filter(({ mark }) => mark && mark !== 'missed').at(-1);
  if (last && beat - last.hit.at < 0.7) {
    star(pen, PAPER.yellow, ring, y, last.mark === 'spot' ? 25 : 15, 0, 8, 0);
    if (Math.abs(last.off) > SPOT) letters(pen, last.off > 0 ? 'late' : 'early', ring + 10, y - 50, 24, PAPER.cream);
  }
}

function drawRun(it: Run): void {
  const { clientHeight: h, clientWidth: w } = stage;
  const short = h < 430;
  const strips = it.show.kind === 'rehearse' || book.strip || !band.on;
  const card = it.show.kind === 'rehearse' ? find('#rule').offsetHeight : 0;
  const place = room(stage, short ? 30 : 64, (strips ? (short ? 50 : 88) : 14) + card);
  if (!place) return;
  const beat = Number.isFinite(it.began) ? it.score.tempo.beat(it.now) : -8;
  // The ding at the end of a silence is seen through before the next act comes on.
  const act = it.judge.results.some(({ hit }) => hit.act === 'hush' && beat >= hit.at && beat < hit.at + 0.6) ? 'hush' : actAt(it.score, beat);
  const which = it.score.stops.findIndex(({ to }) => to >= beat - 0.1);
  show(place, act, { beat, score: it.score, judge: it.judge, last: it.last, held: it.held !== null, easy: it.show.kind === 'rehearse' || (it.show.kind === 'show' && it.show.id === 'hush' && which < 4), calm: still.matches });
  const { pen } = place;
  const top = -place.y / place.scale;
  // Counting in, and anything that gets shouted.
  const count = beat - it.from + it.score.lead;
  if (beat < it.from && count >= -0.01) shout(pen, String(Math.floor(count + 1e-6) + 1), Math.max(top + 100, -230), beat - Math.floor(beat), 96);
  const loud = it.score.shouts.filter(({ at, long }) => beat >= at && beat < at + long).at(-1);
  if (loud && beat >= it.from) shout(pen, loud.text, act === 'echo' || top > -300 ? Math.max(top + (short ? 60 : 118), -306) : Math.max(top + 118, -270), beat - loud.at, 52);
  if (strips) strip(place, it, beat, place.foot - ((short ? 27 : 44) * (stage.width / w)) / place.scale);
  // How far through it is.
  if (it.show.kind === 'show') {
    const done = clamp(beat / it.score.end);
    pen.fillStyle = '#0b082355';
    pen.fillRect(-place.wide, place.foot - 7, 2 * place.wide, 7);
    pen.fillStyle = PAPER.yellow;
    pen.fillRect(-place.wide, place.foot - 7, 2 * place.wide * done, 7);
  }
}
function shout(pen: Pen, text: string, y: number, ago: number, size: number): void {
  pen.font = `400 ${size}px Slackey, 'Arial Black', sans-serif`;
  const half = Math.min(310, pen.measureText(text).width / 2 + 24);
  const pop = still.matches ? 1 : 1 + clamp(1 - ago / 0.25) * 0.16;
  pen.save();
  pen.translate(0, y);
  pen.scale(pop, pop);
  snip(pen, PAPER.black, [[-half, -size * 0.72], [half + 6, -size * 0.8], [half - 4, size * 0.74], [-half - 6, size * 0.68]]);
  letters(pen, text, 0, 2, size, PAPER.yellow, 0, 0);
  pen.restore();
}

/** The band warming up, on the way in. */
const warm = { judge: new Judge(number('clap')), began: performance.now() };
function drawHero(stamp: number): void {
  const place = room(hero, 0, 0, 700);
  if (!place) return;
  const score = warm.judge.score;
  const beat = still.matches ? 5.3 : ((stamp - warm.began) / 1000 / 0.62) % 32;
  const last = score.hits.filter(({ at }) => at <= beat).at(-1);
  show(place, 'clap', { beat, score, judge: warm.judge, last: last ? { beat: last.at, good: true, count: 0 } : null, held: false, easy: false, calm: still.matches });
}
let drawn = '';
function frame(stamp: number): void {
  requestAnimationFrame(frame);
  const now = Math.max(stamp, performance.now());
  if (run) {
    if (!run.paused && Number.isFinite(run.began)) {
      if (!run.over) step(run, now);
      else run.now = clock(now, run);
      band.tick();
    }
    if (run) drawRun(run);
    return;
  }
  // Only while it can be seen, and only once for people who'd rather it kept still.
  if (scrollY > hero.clientHeight) return;
  const size = `${hero.clientWidth} ${hero.clientHeight}`;
  if (still.matches && drawn === size) return;
  drawn = still.matches ? size : '';
  drawHero(now);
}
// Browsers draw less often when they're busy. The band can't wait for that.
setInterval(() => run && !run.paused && !run.over && band.tick(), 60);

/* ------------------------------------------------------------------------------------ The programme */
/** A moment from each number, for its card. */
const MOMENTS: Record<Act, number> = { clap: 5.05, echo: 70.1, catch: 63.4, march: 33.9, ships: 22.95, kings: 8, hush: 57 };
function moments(pen: Pen, act: Act, wide: number, tall: number): void {
  const score = number(act);
  const judge = new Judge(score);
  const beat = MOMENTS[act];
  for (const one of judge.results) if (one.hit.at <= beat) one.mark = 'spot';
  const last = judge.results.filter(({ mark, hit }) => mark && !hit.up).at(-1);
  SCENES[act].back(pen, wide, tall);
  SCENES[act].draw({ pen, wide, tall, beat, score, judge, last: last ? { beat: last.hit.at, good: true, count: 1 } : null, held: act === 'kings', easy: true, calm: false });
}
function paintCard(canvas: HTMLCanvasElement, id: Id | 'late'): void {
  const [w, h] = [480, 320];
  canvas.width = w;
  canvas.height = h;
  const pen = canvas.getContext('2d');
  if (!pen) return;
  if (id !== 'finale' && id !== 'late') {
    const scale = h / 640;
    pen.setTransform(scale, 0, 0, scale, w / 2, h / 2);
    moments(pen, id, w / 2 / scale, 320);
    return;
  }
  // All of them at once, or all of them with the lights off.
  const scale = h / 640;
  ACTS.forEach((act, i) => {
    const each = w / ACTS.length;
    pen.save();
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.beginPath();
    pen.moveTo(i * each + (i ? 9 : 0), 0);
    pen.lineTo((i + 1) * each + 11, 0);
    pen.lineTo((i + 1) * each - 7, h);
    pen.lineTo(i * each - 9, h);
    pen.clip();
    const middle = { clap: 78, echo: 185, catch: 150, march: 0, ships: -40, kings: 212, hush: 0 }[act];
    pen.setTransform(scale, 0, 0, scale, (i + 0.5) * each - middle * scale, h / 2);
    moments(pen, act, 480, 320);
    pen.restore();
  });
  if (id === 'late') {
    pen.setTransform(scale, 0, 0, scale, w / 2, h / 2);
    pen.fillStyle = '#0b0823d0';
    pen.fillRect(-480, -320, 960, 640);
    disc(pen, PAPER.cream, 0, -20, 170);
    disc(pen, '#0f0d29', 62, -58, 142, 142, 0);
    letters(pen, 'zzz', 120, 190, 80, PAPER.yellow, -0.1);
  }
}
const cards = find('#cards');
for (const id of [...PROGRAMME, 'late'] as const) {
  const item = document.createElement('li');
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'card';
  card.dataset.id = id;
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const text = document.createElement('span');
  text.className = 'text';
  for (const tag of ['b', 'i', 'em']) text.append(document.createElement(tag));
  text.querySelector('b')!.textContent = id === 'late' ? 'After hours' : BILL[id].title;
  text.querySelector('i')!.textContent = id === 'late' ? 'Everything, in any order, faster and faster. Three slips and it’s home time.' : BILL[id].carol;
  card.append(canvas, text);
  card.addEventListener('click', () => open(id));
  item.append(card);
  cards.append(item);
}
/** Fills in how everything has gone so far. */
function deal(): void {
  for (const card of cards.querySelectorAll<HTMLElement>('.card')) {
    const id = card.dataset.id as Id | 'late';
    const mark = card.querySelector('em')!;
    if (id === 'late') mark.textContent = book.late ? `Your best is ${book.late}` : '';
    else {
      const worth = rating(book, id);
      mark.textContent = worth ? `${RATINGS[worth]}, ${book.best[id]!.points} out of 100` : '';
      mark.className = worth === 'halo' ? 'halo' : '';
    }
  }
  const upNext = next(book);
  const fresh = Object.keys(book.best).length === 0;
  find('#begin').textContent = fresh ? 'Play the first number' : upNext ? `Next: ${BILL[upNext].title}` : 'Stay after hours';
  const tally = find('#tally');
  const [good, best] = [swinging(book), haloes(book)];
  tally.hidden = good === 0;
  tally.textContent = `${good} of ${PROGRAMME.length} swinging${best ? `, ${best} with not a hair out of place` : ''}.`;
}

/* ------------------------------------------------------------------------------------------- Buttons */
find('#begin').addEventListener('click', () => open(next(book) ?? 'late'));
find('#pause').addEventListener('click', pause);
find('#carry-on').addEventListener('click', () => void carryOn());
find('#skip').addEventListener('click', () => {
  if (run?.show.kind === 'rehearse') void start({ kind: 'show', id: run.show.id });
});
for (const name of ['#again', '#encore']) find(name).addEventListener('click', () => run && void start(run.show));
for (const name of ['#rehearse', '#practise'])
  find(name).addEventListener('click', () => {
    if (run?.show.kind === 'show' && run.show.id !== 'finale') void start({ kind: 'rehearse', id: run.show.id });
  });
find('#onward').addEventListener('click', () => {
  if (run) open(run.show.kind === 'show' ? (following(run.show.id) ?? 'late') : 'late');
});
for (const button of document.querySelectorAll('[data-to-bill]')) button.addEventListener('click', toBill);

const sound = find('#sound');
sound.setAttribute('aria-pressed', String(band.on));
sound.addEventListener('click', () => {
  band.set(!band.on);
  sound.setAttribute('aria-pressed', String(band.on));
  save(SOUND_AS, band.on ? 'on' : 'off');
});
const notes = find('#notes');
notes.setAttribute('aria-pressed', String(book.strip));
notes.addEventListener('click', () => {
  keep({ strip: !book.strip });
  notes.setAttribute('aria-pressed', String(book.strip));
});
// A press on these in the middle of a number shouldn't leave Space pressing them again.
for (const button of [sound, notes]) button.addEventListener('pointerup', () => run && !run.paused && !run.over && setTimeout(() => stage.focus({ preventScroll: true })));

/* ------------------------------------------------------------------------------------------ Tuning up */
const tuning = find<HTMLDialogElement>('#tuning');
const tap = find('#tap');
const reading = find('#reading');
const EVERY = 650;
let ticking = 0;
let firstTock = 0;
let tapped: number[] = [];
const describe = (): string => (book.nudge === 0 ? 'The band isn’t allowing for anything.' : `The band is allowing for ${Math.abs(book.nudge)} thousandths of a second${book.nudge < 0 ? ', the early way' : ''}.`);
find('#tune').addEventListener('click', () => {
  tapped = [];
  reading.textContent = describe();
  tuning.showModal();
  tap.focus();
  void Promise.race([band.wake(), new Promise((done) => setTimeout(done, 500))]).then(() => {
    if (!tuning.open) return;
    firstTock = performance.now() + 400;
    let count = 0;
    clearInterval(ticking);
    ticking = window.setInterval(() => {
      const now = performance.now();
      while (firstTock + count * EVERY < now + 250 + band.lag) band.tock(firstTock + count++ * EVERY);
      tap.classList.toggle('beat', now > firstTock && (now - firstTock) % EVERY < 120);
    }, 25);
  });
});
function tapAt(stamp: number): void {
  if (!firstTock || stamp < firstTock - EVERY / 2) return;
  const off = ((((stamp - firstTock + EVERY / 2) % EVERY) + EVERY) % EVERY) - EVERY / 2;
  tapped.push(off);
  const left = 8 - tapped.length;
  if (left > 0) {
    reading.textContent = `Keep going. ${left} more.`;
    return;
  }
  keep({ nudge: Math.round(clamp(middle(tapped.slice(-8)), -FURTHEST, FURTHEST)) });
  reading.textContent = `Got it. ${describe()}`;
}
tap.addEventListener('pointerdown', (event) => {
  event.preventDefault();
  tap.focus();
  tapAt(moment(event));
});
tap.addEventListener('keydown', (event) => {
  if ((event.key !== ' ' && event.key !== 'Enter') || event.repeat) return;
  event.preventDefault();
  tapAt(moment(event));
});
// Firefox clicks when Space comes up, whatever was said about it going down.
tap.addEventListener('keyup', (event) => event.preventDefault());
tap.addEventListener('click', (event) => {
  // Some ways of pressing a button send nothing else.
  if (event.detail === 0) tapAt(moment(event));
});
find('#level').addEventListener('click', () => {
  tapped = [];
  keep({ nudge: 0 });
  reading.textContent = describe();
});
find('#tuned').addEventListener('click', () => tuning.close());
tuning.addEventListener('close', () => {
  clearInterval(ticking);
  firstTock = 0;
  tap.classList.remove('beat');
});

/* ------------------------------------------------------------------------------------------ Curtain up */
addEventListener('storage', ({ key }) => {
  if (key !== SAVED_AS && key !== null) return;
  book = key === null ? NEW : readBook(read(SAVED_AS));
  notes.setAttribute('aria-pressed', String(book.strip));
  if (!run) deal();
});
deal();
const paintCards = (): void => {
  for (const card of cards.querySelectorAll<HTMLElement>('.card')) paintCard(card.querySelector('canvas')!, card.dataset.id as Id | 'late');
};
paintCards();
// The lettering on them, once the letters are here.
void document.fonts.load("400 40px Slackey").then(paintCards, () => undefined);
requestAnimationFrame(frame);
