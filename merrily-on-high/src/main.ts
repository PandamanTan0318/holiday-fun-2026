import { Sound } from './audio';
import { drawBackdrop, Painter } from './draw';
import { drawGloria, GOLD, LIME, WHITE, type Mood } from './faces';
import { dice, type Slope } from './physics';
import { Robot } from './robot';
import { BALLS, Game, type News } from './rules';
import { deserves, initials, join, readTower, SAVED_AS, SLOPE_AS, SOUND_AS, type Tower } from './store';
import { MIDDLE, mirror, PANEL, PANEL_TOP, TALL } from './table';
import { BELFRY, FIRST_YEAR, FLOORS } from './tower';

const find = <T extends Element = HTMLElement>(what: string): T => document.querySelector<T>(what)!;
const table = find<HTMLCanvasElement>('#table');
const picture = find<HTMLCanvasElement>('#picture canvas');
const card = find<HTMLDialogElement>('#card');
const title = find('h1');

function read(name: string): string | null {
  try {
    return localStorage.getItem(name);
  } catch {
    return null;
  }
}
function write(name: string, value: string): void {
  try {
    localStorage.setItem(name, value);
  } catch {
    // Private windows can refuse. The game plays on without.
  }
}

let tower: Tower = readTower(read(SAVED_AS));
/** Keep what is new, on top of anything another tab has saved. */
function keep(news: Partial<Tower>): void {
  tower = join({ ...tower, ...news }, readTower(read(SAVED_AS)));
  write(SAVED_AS, JSON.stringify(tower));
}
let slope: Slope = read(SLOPE_AS) === 'gentle' ? 'gentle' : 'proper';
const sound = new Sound(read(SOUND_AS) !== 'off');
const still = matchMedia('(prefers-reduced-motion: reduce)');

type Stage = 'title' | 'play' | 'over';
let stage: Stage = 'title';
const painter = new Painter();
const seed = () => Math.floor(Math.random() * 2 ** 31);
/** Before a game, the table plays itself. */
const demo = () => new Game(tower.floor, tower.year, 'gentle', seed());
let game = demo();
let robot: Robot | null = new Robot(0.8, dice(seed()));

/* The glass: reels, news and Gloria. */
const REELS = 8;
const reels = find('#reels');
const strips = Array.from({ length: REELS }, () => {
  const reel = document.createElement('span');
  reel.className = 'reel';
  const strip = document.createElement('i');
  strip.append(...Array.from({ length: 10 }, (_, digit) => {
    const row = document.createElement('span');
    row.style.display = 'block';
    row.textContent = String(digit);
    return row;
  }));
  reel.append(strip);
  reels.append(reel);
  return strip;
});
let shown = 0;
let reelText = '';
function showReels(): void {
  const digits = String(Math.min(shown, 10 ** REELS - 10)).padStart(REELS, '0');
  if (digits === reelText) return;
  const first = REELS - String(shown).length;
  strips.forEach((strip, i) => {
    if (digits[i] !== reelText[i]) strip.style.transform = `translateY(-${Number(digits[i]) * 10}%)`;
    strip.parentElement!.classList.toggle('idle', i < first);
  });
  reelText = digits;
}
function turnReels(): void {
  if (shown === game.score) return;
  const left = game.score - shown;
  shown += left < 80 ? 10 : Math.ceil(left / 70) * 10;
  shown = Math.min(shown, game.score);
  showReels();
  sound.clack();
}

const heading = find('#heading');
const line = find('#line');
/** Seconds that a passing remark stays before the floor's own line comes back. */
let remark = 0;
let standing = '';
function put(head: string, words: string): void {
  heading.textContent = head;
  line.textContent = words;
}
function say(head: string, words: string, long = 3.2, aloud = true): void {
  remark = long;
  standing = '';
  put(head, words);
  if (aloud) find('#said').textContent = `${head} ${words}`;
}
const touch = matchMedia('(hover: none) and (pointer: coarse)');
function standingNews(): void {
  const floor = FLOORS[game.floor]!;
  let head = floor.name;
  let words: string;
  if (game.world.waiting()) {
    head = `Ball ${game.ball} of ${BALLS}`;
    words = touch.matches ? 'Hold anywhere to pull the plunger, and let go.' : 'Hold the space bar to pull the plunger, and let go.';
  } else if (!game.asked) words = 'Something’s wrong up here. Take the stairs or knock at the vestry to find out what.';
  else if (game.last) {
    head = 'That’s all the notes';
    words = 'Now get her clapper up the stairs!';
  } else words = `${floor.todo} ${game.want - game.done} to go.`;
  const next = head + words;
  if (next === standing) return;
  standing = next;
  put(head, words);
}

/** Whether the ball that's waiting has been announced. One more go keeps the same number. */
let served = false;
/** Each new ball, out loud, with the score so far. */
function announce(): void {
  if (game.stage !== 'waiting') {
    served = false;
    return;
  }
  if (served) return;
  served = true;
  reels.setAttribute('aria-label', `Score ${comma(game.score)}`);
  find('#said').textContent = `Ball ${game.ball} of ${BALLS}. ${comma(game.score)} so far. ${touch.matches ? 'Hold anywhere' : 'Hold the space bar'} to pull the plunger, and let go.`;
  // A key held since the last ball still means it, and a finger down already is on the plunger.
  for (const name of held.keys()) if (name.startsWith('pointer')) held.set(name, 'pull');
  hands();
}

let mood: Mood = 'worried';
let moodFor = 0;
let open = 0;
function feel(next: Mood, long: number): void {
  mood = next;
  moodFor = long;
}

const comma = (n: number) => n.toLocaleString('en-GB');
/** What has just happened, in noises, pictures and words. */
function tell(news: News): void {
  const loud = robot === null;
  switch (news.kind) {
    case 'bell':
      painter.knocks[news.bell] = 1;
      if (loud) sound.bell();
      break;
    case 'sling':
      painter.slings[news.which] = 1;
      if (loud) sound.sling();
      break;
    case 'panel':
      painter.bangs[news.which] = 1;
      if (loud) sound.panel();
      break;
    case 'key': {
      painter.keySpin += 34;
      if (loud) sound.key(8);
      break;
    }
    case 'mouse': {
      painter.punches[news.which] = 1.6;
      painter.pop(news.which ? 'Not today' : 'Oh no you don’t', news.which ? mirror(80) : 80, 760, 22);
      if (loud) sound.mouse();
      break;
    }
    case 'bat': {
      const bat = game.bats[news.which];
      if (bat) painter.pop(['Ever so sorry', 'Is it today?', 'I’ve got a hat', 'Do we sing?'][news.which]!, bat.x, bat.y - 26, 21, LIME, 1.8);
      if (loud) sound.bat();
      break;
    }
    case 'jackpot':
      painter.pop(comma(news.points), 150, 150, 44, GOLD, 1.8);
      if (loud) sound.fixed();
      break;
    case 'run':
      painter.pop(`And again! ${comma(news.points)}`, MIDDLE, 420, 25, GOLD);
      break;
    case 'door':
      painter.verger = 0.9;
      break;
    case 'floor':
      painter.pop(FLOORS[news.floor]!.name, MIDDLE, 590, 42, LIME, 2.2);
      break;
    case 'fixed':
      painter.pop('Sorted!', MIDDLE, 590, 56, LIME, 2.2);
      break;
    case 'merrily':
      painter.pop('Merrily!', MIDDLE, 420, 70, LIME, 2.4);
      break;
    case 'clapper':
      painter.pop('BONG', MIDDLE, 420, 130, GOLD, 4);
      break;
    case 'highs':
      painter.pop(`Bonus ×${game.times}`, 260, 205, 32, LIME);
      break;
    case 'word':
      painter.pop(news.which ? 'DONG!' : 'DING!', news.which ? mirror(110) : 110, PANEL_TOP + PANEL * 2, 40, GOLD);
      break;
    case 'extra':
      painter.pop('One more go', 260, 260, 36, WHITE, 2);
      break;
    case 'tilt':
      painter.pop('TILT', MIDDLE, 560, 110, WHITE, 2.4);
      break;
    case 'nudge':
      painter.shake = 1;
      break;
    default:
  }
  if (!loud) return;
  switch (news.kind) {
    case 'flip':
      sound.flip();
      break;
    case 'thud':
      sound.thud(news.hard);
      break;
    case 'high':
      sound.high();
      break;
    case 'launch':
      sound.launch();
      break;
    case 'stairs':
      sound.stairs();
      break;
    case 'lap':
    case 'highs':
      sound.good();
      break;
    case 'door':
      sound.door();
      break;
    case 'word':
      sound.fixed();
      if (!game.merrily) say(news.which ? 'DONG!' : 'DING!', news.which ? 'The cat’s got your back. Now for DING.' : 'The mouse has got her sleeves up. Now for DONG.');
      break;
    case 'note':
      sound.sing(news.note);
      feel('singing', 0.7);
      break;
    case 'ready':
      say('That’s all the notes', 'Now get her clapper up the stairs!', 6);
      break;
    case 'floor': {
      const floor = FLOORS[news.floor]!;
      say(floor.name, `${floor.wrong} ${floor.todo}`, 7);
      break;
    }
    case 'fixed':
      sound.fixed();
      feel('happy', 4);
      keep({ floor: game.floor, year: game.year });
      say('Sorted', FLOORS[news.floor]!.right, 5);
      break;
    case 'clapper':
      sound.bong();
      feel('happy', 12);
      keep({ floor: game.floor, year: game.year });
      say('BONG', `She’s got her clapper back! Merry Christmas, ${FIRST_YEAR + game.year - 1}. See you next year, when she drops it again.`, 10);
      break;
    case 'merrily':
      sound.verse();
      feel('singing', 5);
      say('Merrily!', 'Three balls. The stairs pay out until you’re down to one.', 5);
      break;
    case 'merrilyOver':
      say('Down to one', 'That was merry.', 2.5);
      break;
    case 'saved':
      say('Have it back', 'That one didn’t count.', 2.5);
      break;
    case 'extra':
      say('One more go', 'This ball comes back when you lose it.', 4);
      break;
    case 'tilt':
      sound.tilt();
      feel('cross', 4);
      say('TILT', 'It’s a table, not a tambourine. No bonus for this ball.', 4);
      break;
    case 'out':
      sound.lost();
      feel('worried', 3);
      break;
    case 'bonus':
      say('Bonus', news.times > 1 ? `${comma(news.points)}, and that’s with the ×${news.times}.` : `${comma(news.points)}. HIGH up at the top makes it more.`, 2.6);
      break;
    case 'over':
      finish();
      break;
    default:
  }
}

/* Stages. */
function show(next: Stage): void {
  stage = next;
  document.body.dataset.stage = next;
  letGo();
  fit();
}
function story(): void {
  const year = FIRST_YEAR + tower.year;
  const words = find('#story');
  if (stage === 'over') {
    const best = game.score >= tower.best && game.score > 0;
    words.textContent = `${comma(game.score)} on the clock${best ? ', and nobody’s ever done better' : ''}. ${tower.floor === BELFRY ? 'You’ve got as far as the belfry, and Gloria’s waiting.' : `You’ve got as far as ${FLOORS[tower.floor]!.name.toLowerCase()}, and it’ll still be there next time.`}`;
  } else if (tower.year === 0 && tower.floor === 0) words.textContent = `It’s Christmas Eve ${year}, and Gloria’s dropped her clapper. It’s at the bottom of the tower, it’s round, and it rolls. Get it back up there before she’s wanted.`;
  else if (tower.floor === 0) words.textContent = `It’s Christmas Eve ${year}. You’ll never guess what Gloria’s dropped.`;
  else words.textContent = `It’s still Christmas Eve ${year}, and Gloria’s still missing her clapper. You’ve got as far as ${FLOORS[tower.floor]!.name.toLowerCase()}.`;
}
function showBoard(): void {
  const board = find('#board');
  board.replaceChildren();
  if (tower.board.length === 0) return;
  const name = document.createElement('h2');
  name.textContent = 'The peal board';
  const lines = document.createElement('table');
  for (const { who, score, slope: how } of tower.board) {
    const row = lines.insertRow();
    row.insertCell().textContent = who;
    row.insertCell().textContent = comma(score);
    row.insertCell().textContent = how === 'gentle' ? 'gently' : '';
  }
  board.append(name, lines);
}
/** The slope of the game being played, whatever is picked for the next one. */
let playing: Slope = slope;
function begin(): void {
  robot = null;
  playing = slope;
  game = new Game(tower.floor, tower.year, playing, seed());
  painter.pops = [];
  shown = 0;
  showReels();
  remark = 0;
  standing = '';
  signed = true;
  show('play');
  void sound.wake().then(() => sound.verse(0.15));
  reels.setAttribute('aria-label', 'Score 0');
  served = false;
}
let signed = true;
function finish(): void {
  shown = game.score;
  showReels();
  reels.setAttribute('aria-label', `Score ${comma(game.score)}`);
  const best = Math.max(tower.best, game.score);
  signed = !deserves(tower, game.score);
  show('over');
  story();
  keep({ best });
  find('#sign').hidden = signed;
  find('#play').textContent = 'Play again';
  showBoard();
  quiet = performance.now() + 700;
  find('#glass').scrollTop = 0;
  title.focus({ preventScroll: true });
  find('#said').textContent = `Game over. ${find('#story').textContent}`;
}
/** Buttons do nothing for a moment after a game, as people are still flipping. */
let quiet = 0;
/** A game left half way still counts towards the best. */
function keepBest(): void {
  if (robot === null && game.score > tower.best) keep({ best: game.score });
}
addEventListener('pagehide', keepBest);
function giveUp(): void {
  keepBest();
  robot = new Robot(0.8, dice(seed()));
  game = demo();
  painter.pops = [];
  show('title');
  find('#sign').hidden = true;
  find('#play').textContent = 'Play';
  story();
  showBoard();
  title.focus({ preventScroll: true });
}
find('#play').addEventListener('click', () => {
  if (performance.now() > quiet) begin();
});
find<HTMLFormElement>('#sign').addEventListener('submit', (event) => {
  event.preventDefault();
  const box = find<HTMLInputElement>('#who');
  const who = initials(box.value);
  if (signed || performance.now() < quiet) return;
  if (!who) {
    box.focus();
    return;
  }
  signed = true;
  // Enter may still be held down.
  quiet = performance.now() + 700;
  keep({ board: [...tower.board, { who, score: game.score, slope: playing }] });
  find('#sign').hidden = true;
  showBoard();
  find('#play').focus();
});
for (const choice of document.querySelectorAll<HTMLInputElement>('input[name=slope]')) {
  choice.checked = choice.value === slope;
  choice.addEventListener('change', () => {
    slope = choice.value === 'gentle' ? 'gentle' : 'proper';
    write(SLOPE_AS, slope);
  });
}

/* The card, which also stops the clock. */
function openCard(): void {
  if (card.open) return;
  letGo();
  find('#stop').hidden = stage !== 'play';
  find('#on').textContent = stage === 'play' ? 'Carry on' : 'Right then';
  card.showModal();
  card.scrollTop = 0;
}
find('#how').addEventListener('click', openCard);
// A second finger makes no click, and a table with a finger on a flipper still needs stopping.
find('#how').addEventListener('pointerup', (event) => {
  if (event.pointerType === 'touch' && !event.isPrimary) openCard();
});
find('#on').addEventListener('click', () => card.close());
find('#stop').addEventListener('click', () => {
  card.close();
  giveUp();
});
card.addEventListener('click', (event) => {
  if (event.target === card) card.close();
});
card.addEventListener('close', () => {
  if (stage === 'play' && document.activeElement instanceof HTMLElement) document.activeElement.blur();
});
const soundKey = find('#sound');
const showSound = () => soundKey.setAttribute('aria-pressed', String(sound.on));
soundKey.addEventListener('click', () => {
  sound.set(!sound.on);
  write(SOUND_AS, sound.on ? 'on' : 'off');
  showSound();
});
// A second finger makes no click, so this goes by the press. Keys still click.
find('#nudge').addEventListener('pointerdown', (event) => {
  if (event.button === 0) game.nudge();
});
find('#nudge').addEventListener('click', (event) => {
  if (event.detail === 0) game.nudge();
});
// The space bar should go back to the plunger after a button is pressed with a mouse.
find('header').addEventListener('click', (event) => {
  if (stage === 'play' && !card.open && event.detail > 0 && document.activeElement instanceof HTMLElement) document.activeElement.blur();
});

/* Hands. Each flipper is up while anything holds it. */
const held = new Map<string, 'left' | 'right' | 'pull'>();
let pull = 0;
let pulling = false;
function hands(): void {
  const doing = new Set(held.values());
  game.flip(0, doing.has('left'));
  game.flip(1, doing.has('right'));
  if (doing.has('pull') && !pulling) {
    pulling = true;
    pull = 0;
  } else if (!doing.has('pull') && pulling) {
    pulling = false;
    if (game.launch(pull)) {
      remark = 0;
      say('Off it goes', game.ball === 1 ? 'Mind your heads.' : ['Breathe in.', 'Last one. Make it a good one.'][game.ball - 2] ?? 'Once more.', 1.6, false);
    }
    pull = 0;
  }
}
function letGo(): void {
  held.clear();
  pulling = false;
  pull = 0;
  if (robot) return;
  game.flip(0, false);
  game.flip(1, false);
}
const KEYS: Record<string, 'left' | 'right' | 'pull' | 'nudge'> = {
  ArrowLeft: 'left', KeyZ: 'left', KeyA: 'left', ShiftLeft: 'left',
  ArrowRight: 'right', Slash: 'right', KeyD: 'right', ShiftRight: 'right',
  Space: 'pull', ArrowDown: 'pull', Enter: 'pull', ArrowUp: 'nudge', KeyW: 'nudge',
};
const onControl = (target: EventTarget | null) => target instanceof Element && target.closest('button, a, input, dialog') !== null;
addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey || card.open) return;
  if (stage !== 'play') {
    if ((event.code === 'Enter' || event.code === 'Space') && !event.repeat && !onControl(event.target) && performance.now() > quiet) {
      event.preventDefault();
      // Don't throw away a score that hasn't been signed yet.
      if (signed) begin();
      else find('#who').focus();
    }
    return;
  }
  if (event.code === 'KeyP' || event.code === 'Escape') {
    event.preventDefault();
    if (!event.repeat) openCard();
    return;
  }
  const what = KEYS[event.code];
  if (!what) return;
  // Space and Enter still press a button that has been reached with Tab.
  if ((event.code === 'Space' || event.code === 'Enter') && onControl(event.target)) return;
  event.preventDefault();
  if (event.repeat) return;
  void sound.wake();
  if (what === 'nudge') game.nudge();
  else {
    held.set(event.code, what);
    hands();
  }
});
addEventListener('keyup', (event) => {
  if (held.delete(event.code)) hands();
});
addEventListener('pointerdown', (event) => {
  if (stage !== 'play' || card.open || onControl(event.target) || (event.pointerType === 'mouse' && event.button !== 0)) return;
  event.preventDefault();
  void sound.wake();
  // The space bar belongs to the plunger again, wherever Tab had got to.
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  const { left, width } = table.getBoundingClientRect();
  const middle = event.pointerType === 'mouse' ? left + width / 2 : innerWidth / 2;
  held.set(`pointer ${event.pointerId}`, game.world.waiting() ? 'pull' : event.clientX < middle ? 'left' : 'right');
  hands();
});
for (const end of ['pointerup', 'pointercancel'] as const)
  addEventListener(end, (event) => {
    if (held.delete(`pointer ${event.pointerId}`)) hands();
  });
for (const kind of ['contextmenu', 'touchstart'] as const)
  find('main').addEventListener(kind, (event) => {
    if (stage === 'play') event.preventDefault();
  }, { passive: false });
addEventListener('blur', () => {
  letGo();
  if (stage === 'play') openCard();
});

/* Drawing. */
const view = { wide: 0, tall: 0, ratio: 1, scale: 1, from: 0 };
function fit(): void {
  const { width, height } = table.getBoundingClientRect();
  view.ratio = Math.min(2, devicePixelRatio || 1);
  view.wide = width;
  view.tall = height;
  if (width > 0) {
    table.width = Math.round(width * view.ratio);
    table.height = Math.round(height * view.ratio);
    const whole = Math.min(width / 532, height / (TALL + 14));
    // On a low screen the table is drawn bigger than fits, and follows the ball.
    view.scale = Math.max(whole, Math.min(width / 532, 0.62));
  }
  const glass = picture.parentElement!.getBoundingClientRect();
  if (glass.width > 0) {
    picture.width = Math.round(glass.width * view.ratio);
    picture.height = Math.round(glass.height * view.ratio);
  }
  paint();
}
function paint(): void {
  if (view.wide > 0) {
    const pen = table.getContext('2d')!;
    const { scale, ratio, wide, tall } = view;
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, table.width, table.height);
    const seen = tall / scale;
    const top = seen >= TALL + 13 ? -10 - (seen - TALL - 14) / 2 : Math.max(-10, Math.min(TALL + 4 - seen, view.from - seen * 0.45));
    const shake = painter.calm ? 0 : painter.shake * 7;
    pen.setTransform(scale * ratio, 0, 0, scale * ratio, ((wide - 504 * scale) / 2 + Math.sin(painter.time * 60) * shake) * ratio, -top * scale * ratio - shake * ratio);
    painter.draw(pen, game, scale * ratio, pull);
  }
  if (picture.width > 0 && picture.parentElement!.offsetWidth > 0) {
    const pen = picture.getContext('2d')!;
    const scale = Math.max(picture.width / 560, picture.height / 520);
    pen.setTransform(scale, 0, 0, scale, (picture.width - 560 * scale) / 2, picture.height - 520 * scale);
    drawBackdrop(pen, mood === 'singing' || stage !== 'play' ? open : 0);
    pen.translate(280, 352);
    pen.scale(0.84, 0.84);
    drawGloria(pen, mood, painter.calm ? 0 : Math.sin(open * 0.5) * (mood === 'happy' ? 0.2 : 0.05), open % 9 < 0.3, mood === 'happy' && robot === null);
  }
}

let last = 0;
let owed = 0;
let drawn = 0;
function frame(now: number): void {
  requestAnimationFrame(frame);
  const seconds = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  if (card.open || document.hidden) return;
  painter.calm = still.matches;
  owed += seconds * 1000;
  const steps = Math.floor(owed);
  owed -= steps;
  if (stage !== 'over') {
    robot?.play(game, seconds);
    game.advance(steps);
  }
  if (pulling) pull = Math.min(1, pull + seconds / 0.85);
  const news = game.news;
  game.news = [];
  for (const one of news) tell(one);
  if (robot && game.stage === 'over') game = demo();
  painter.advance(seconds);
  moodFor -= seconds;
  if (moodFor <= 0) mood = game.merrily && !robot ? 'singing' : 'worried';
  open += seconds * (mood === 'singing' ? 9 : 3);
  if (stage === 'play') {
    turnReels();
    announce();
    remark -= seconds;
    if (remark <= 0) standingNews();
  }
  // The view follows the lowest ball, as that is the one that needs looking after.
  const low = Math.max(0, ...game.world.balls.map((ball) => (ball.x > 452 && game.world.balls.length > 1 ? 0 : ball.y)));
  view.from += (low - view.from) * Math.min(1, seconds * 7);
  // The robot's table needs no more than 30 pictures a second.
  drawn++;
  if (stage === 'play' || drawn % 2 === 0) paint();
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    sound.again();
    return;
  }
  sound.rest();
  if (stage === 'play') openCard();
});
addEventListener('storage', (event) => {
  if (event.key !== SAVED_AS && event.key !== null) return;
  tower = join(tower, readTower(read(SAVED_AS)));
  if (stage === 'play') return;
  showBoard();
  if (stage === 'title') story();
});
new ResizeObserver(fit).observe(find('#cabinet'));
new ResizeObserver(fit).observe(find('#picture'));
void document.fonts.load('20px Boogaloo').then(() => {
  painter.forget();
  paint();
});
showSound();
showReels();
story();
showBoard();
fit();
requestAnimationFrame(frame);
