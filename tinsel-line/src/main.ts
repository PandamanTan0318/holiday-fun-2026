import { Sound } from './audio';
import { beside, column, DEEP, isTree, type Layout, Layout as Mat, PIECES, row, square, WIDE, type Piece, type Side } from './layout';
import { CARRIED_AS, MUTED_AS, readCarried, readSet, SET_AS, writeSet, type TrainSet } from './store';
import { dice, surprise } from './surprise';
import { MOST_WAGONS, Train, type News, type Speed } from './train';
import { PIECE_NAMES, World } from './world';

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

type Tool = Piece | 'track' | 'rubber';
const FIRST_LAYOUT = 13;
const UNDOS = 60;
const HINTS: Record<Tool, string> = {
  track: 'Drag across the mat to lay track.',
  station: 'Put a station beside straight track, and toys will wait there.',
  cottage: 'Click the mat to put down a cottage.',
  fir: 'Click the mat to plant a fir.',
  snowman: 'Click the mat to build a snowman.',
  hill: 'Put it over track to make a tunnel. Two in a row make a longer one.',
  arch: 'Put it over straight track.',
  lamp: 'Click the mat to put up a lamp.',
  rubber: 'Click or drag to lift things off the mat.',
};

const canvas = find<HTMLCanvasElement>('#scene');
const mat = find<HTMLElement>('#mat');
const hint = find<HTMLElement>('#hint');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const sound = new Sound(read(MUTED_AS) !== 'yes');
const say = (text: string): void => {
  if (hint.textContent !== text) hint.textContent = text;
};

function linked(): TrainSet | null {
  const set = /^#t=/.test(location.hash) ? readSet(location.hash.slice(3)) : null;
  // The link has done its work. Coming back later opens what was built since.
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  return set;
}

function open(world: World): void {
  const mine = readSet(read(SET_AS));
  const sent = linked();
  const start = sent ?? mine ?? { layout: surprise(dice(FIRST_LAYOUT)), wagons: 3, night: false };
  let { layout, night } = start;
  let tool: Tool = 'track';
  /** Layouts to go back to, or whole sets where a link brought another one. */
  const past: string[] = sent && mine ? [writeSet(mine)] : [];
  /** Someone else's set is on the mat. The player's own stays saved until they change something. */
  let borrowed = !!sent && !!mine;
  /** Counts what the player changes. The train throws points too, and those are not theirs to undo. */
  let edits = 0;
  const train = new Train(() => layout);
  train.wanted = start.wagons;
  train.carried = readCarried(read(CARRIED_AS));
  train.speed = calm.matches ? 0 : 1;
  /** Where the keyboard is on the mat, and whether it lays track as it goes. */
  let spot = square(5, 4);
  let laying = false;
  let hovering: number | null = null;

  const button = (id: string): HTMLButtonElement => find<HTMLButtonElement>(`#${id}`);

  function remember(): void {
    if (borrowed) return;
    save(SET_AS, writeSet({ layout, wagons: train.wanted, night }));
  }
  function refresh(pop = true): void {
    train.relay();
    world.show(layout, pop);
    button('undo').disabled = past.length === 0;
    button('clear').disabled = layout.empty;
    button('ride').disabled = !train.running;
    if (!train.running && world.riding) ride(false);
    find('#wagons').textContent = String(train.wanted);
    button('fewer').disabled = train.wanted === 0;
    button('more').disabled = train.wanted === MOST_WAGONS;
    remember();
  }
  /** Keep the layout as it was before a change. */
  function mark(before: string, since: number): void {
    if (edits === since) return;
    borrowed = false;
    past.push(before);
    if (past.length > UNDOS) past.shift();
  }
  function change(next: Layout): void {
    const before = layout.encode();
    layout = next;
    mark(before, edits++);
    refresh();
  }

  function setLaying(on: boolean): void {
    laying = on;
    say(laying ? 'Arrow keys lay track now. Press Enter to stop.' : HINTS[tool]);
  }

  function choose(next: Tool): void {
    tool = next;
    setLaying(false);
    for (const one of document.querySelectorAll<HTMLButtonElement>('#tools button')) one.setAttribute('aria-pressed', String(one.dataset.tool === tool));
  }

  /** Use the tool on a square. `from` is the square before it in the same drag. */
  function use(at: number, from: number | null): void {
    if (tool === 'track') {
      if (from !== null) layTrack(from, at);
      return;
    }
    if (tool === 'rubber') {
      if (at !== from && layout.clear(at)) {
        edits++;
        sound.lift();
        refresh();
      }
      return;
    }
    if (at === from) return;
    if (layout.place(at, tool)) {
      edits++;
      sound.place();
      refresh();
      if (tool === 'station' && layout.platform(at) === null) say('It needs a piece of straight track beside it before the train will stop.');
      else say(HINTS[tool]);
    } else if (from === null && layout.piece(at) !== tool) {
      sound.refuse();
      say(isTree(at) ? 'The tree is there.' : tool === 'arch' ? 'The arch only fits over straight track.' : 'There’s track there. Only tunnels and arches go over it.');
    }
  }

  /** Lay track to a square, one step at a time, the long way first. */
  function layTrack(from: number, to: number): void {
    let laid = false;
    for (let at = from; at !== to; ) {
      const dx = column(to) - column(at);
      const dz = row(to) - row(at);
      const side: Side = Math.abs(dx) >= Math.abs(dz) ? (dx > 0 ? 1 : 3) : dz > 0 ? 2 : 0;
      const next = beside(at, side)!;
      laid = layout.connect(at, next) || laid;
      at = next;
    }
    if (!laid) return;
    edits++;
    sound.rail();
    refresh();
    say(train.running ? HINTS.track : 'Keep going. The train needs a little more track.');
  }

  /** A press on track, without a drag, throws its points. */
  function press(at: number): void {
    if (tool !== 'track') return;
    if (layout.throwPoints(at)) {
      edits++;
      sound.points();
      refresh(false);
      say('Points changed. They also change by themselves behind the train.');
    } else say(HINTS.track);
  }

  // The mat, by pointer.
  const held = new Map<number, { x: number; y: number }>();
  let drag: { kind: 'build' | 'turn'; before: string; since: number; last: number; moved: boolean } | null = null;

  mat.addEventListener('pointerdown', (event) => {
    sound.wake();
    held.set(event.pointerId, { x: event.clientX, y: event.clientY });
    mat.setPointerCapture(event.pointerId);
    if (held.size > 1) {
      // A second finger turns the room, and takes back what the first was doing.
      if (drag?.kind === 'build') {
        const back = Mat.decode(drag.before);
        if (back) layout = back;
        refresh(false);
      }
      drag = { kind: 'turn', before: '', since: 0, last: -1, moved: true };
      world.point(null, true);
      return;
    }
    const { at, on } = world.riding ? { at: null, on: null } : world.pick(event.clientX, event.clientY);
    if (event.button === 0 && at !== null) {
      drag = { kind: 'build', before: layout.encode(), since: edits, last: at, moved: false };
      use(at, null);
      return;
    }
    drag = { kind: 'turn', before: '', since: 0, last: -1, moved: false };
    if (on === 'cat') {
      world.meow();
      sound.meow();
    } else if (on === 'tree') {
      world.twinkle();
      sound.chimes();
    }
  });
  mat.addEventListener('pointermove', (event) => {
    const last = held.get(event.pointerId);
    if (!last || !drag) {
      if (event.pointerType === 'touch' || world.riding) return;
      hovering = world.pick(event.clientX, event.clientY).at;
      world.point(hovering, hovering !== null && !isTree(hovering) && (tool === 'track' || tool === 'rubber' || layout.fits(hovering, tool)));
      return;
    }
    if (drag.kind === 'turn') {
      const share = 1 / held.size;
      world.turn((event.clientX - last.x) * share, (event.clientY - last.y) * share);
      held.set(event.pointerId, { x: event.clientX, y: event.clientY });
      return;
    }
    const { at } = world.pick(event.clientX, event.clientY);
    if (at === null || at === drag.last) return;
    drag.moved = true;
    use(at, drag.last);
    drag.last = at;
    world.point(at, !isTree(at));
  });
  for (const kind of ['pointerup', 'pointercancel'] as const) {
    mat.addEventListener(kind, (event) => {
      if (!held.delete(event.pointerId) || held.size > 0 || !drag) return;
      if (drag.kind === 'build') {
        if (!drag.moved && kind === 'pointerup') press(drag.last);
        mark(drag.before, drag.since);
        refresh(false);
      }
      drag = null;
      if (event.pointerType === 'touch') world.point(null, true);
    });
  }
  mat.addEventListener('pointerleave', () => world.point(null, true));
  mat.addEventListener('contextmenu', (event) => event.preventDefault());

  // The mat, by keyboard.
  mat.addEventListener('focus', () => {
    if (mat.matches(':focus-visible') && !world.riding) world.point(spot, true);
  });
  mat.addEventListener('blur', () => {
    laying = false;
    world.point(null, true);
  });
  mat.addEventListener('keydown', (event) => {
    if (world.riding) return;
    const side = ({ ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 } as Record<string, Side>)[event.key];
    if (side !== undefined) {
      event.preventDefault();
      // Up is always away from the player, also when the mat lies the other way.
      const next = beside(spot, (world.upright ? (side + 3) % 4 : side) as Side);
      if (next === null) return;
      if (laying) {
        const before = layout.encode();
        const since = edits;
        layTrack(spot, next);
        mark(before, since);
        refresh(false);
      }
      spot = next;
      world.point(spot, !isTree(spot));
      const track = layout.hasTrack(spot) ? 'track' : null;
      find('#where').textContent = [`Column ${column(spot) + 1} of ${WIDE}, row ${row(spot) + 1} of ${DEEP}`, isTree(spot) ? 'the tree' : null, track, layout.piece(spot)].filter(Boolean).join(', ');
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (event.repeat) return;
      if (tool === 'track') {
        setLaying(!laying);
        return;
      }
      const before = layout.encode();
      const since = edits;
      use(spot, null);
      mark(before, since);
      refresh(false);
    }
  });

  // Buttons.
  const pictures = world.pictures(144);
  const names: [Tool, string][] = [['track', 'Track'], ...PIECES.map((piece) => [piece, PIECE_NAMES[piece]] as [Tool, string]), ['rubber', 'Rubber']];
  find('#tools').append(
    ...names.map(([name, label]) => {
      const one = document.createElement('button');
      one.type = 'button';
      one.dataset.tool = name;
      const picture = document.createElement('img');
      picture.src = pictures.get(name)!;
      picture.alt = '';
      picture.draggable = false;
      one.append(picture, label);
      one.addEventListener('click', () => {
        sound.wake();
        sound.click();
        choose(name);
      });
      return one;
    }),
  );

  function on(id: string, act: () => void): void {
    button(id).addEventListener('click', () => {
      sound.wake();
      act();
    });
  }
  function undo(): void {
    // Not halfway through laying track.
    if (drag?.kind === 'build') return;
    const text = past.pop() ?? '';
    const set = readSet(text);
    const back = set?.layout ?? Mat.decode(text);
    if (!back) return;
    borrowed = false;
    layout = back;
    if (set) {
      train.wanted = set.wagons;
      lights(set.night);
    }
    sound.lift();
    refresh();
  }
  function drive(speed: Speed): void {
    train.speed = speed;
    world.stir();
    for (const one of document.querySelectorAll<HTMLButtonElement>('#speed button')) one.setAttribute('aria-pressed', String(Number(one.dataset.speed) === speed));
  }
  function whistle(): void {
    sound.whistle();
    world.whistle();
  }
  function lights(dark: boolean, atOnce = false): void {
    night = dark;
    world.setNight(dark, atOnce || calm.matches);
    button('lights').setAttribute('aria-pressed', String(dark));
    remember();
  }
  function ride(aboard: boolean): void {
    if (drag?.kind === 'build' || (aboard && !train.running)) return;
    laying = false;
    world.riding = aboard;
    world.lookAhead();
    world.point(null, true);
    document.body.dataset.view = aboard ? 'ride' : 'room';
    button('ride').textContent = aboard ? 'Get off' : 'Ride along';
    say(aboard ? 'Drag to look around.' : HINTS[tool]);
    if (aboard && train.speed === 0 && !calm.matches) drive(1);
    fit();
  }
  function mute(): void {
    const audible = sound.toggle();
    button('sound').setAttribute('aria-pressed', String(audible));
    save(MUTED_AS, audible ? 'no' : 'yes');
  }
  on('undo', undo);
  on('clear', () => {
    sound.lift();
    change(new Mat());
    say('An empty mat. Drag across it to lay track.');
  });
  on('surprise', () => {
    sound.place();
    change(surprise(Math.random));
    say('A new line. Undo brings the old one back.');
  });
  for (const one of document.querySelectorAll<HTMLButtonElement>('#speed button')) {
    one.addEventListener('click', () => {
      sound.wake();
      sound.click();
      drive(Number(one.dataset.speed) as Speed);
    });
  }
  on('whistle', whistle);
  on('lights', () => {
    sound.click();
    lights(!night);
  });
  on('ride', () => ride(!world.riding));
  on('fewer', () => {
    train.wanted = Math.max(0, train.wanted - 1);
    refresh();
  });
  on('more', () => {
    train.wanted = Math.min(MOST_WAGONS, train.wanted + 1);
    refresh();
    if (train.running && train.wagons < train.wanted) say('Longer trains need more track.');
  });
  button('sound').addEventListener('click', () => {
    sound.wake();
    mute();
  });
  on('share', () => {
    const link = `${location.origin}${location.pathname}#t=${writeSet({ layout, wagons: train.wanted, night })}`;
    // Browsers have no clipboard on plain http, and may refuse elsewhere.
    const byHand = (): void => {
      history.replaceState(null, '', link);
      say('The link is in the address bar now, to copy from there.');
    };
    if (!('clipboard' in navigator)) byHand();
    else navigator.clipboard.writeText(link).then(() => say('Link copied. It opens this very line.'), byHand);
  });
  addEventListener('keydown', (event) => {
    if (event.altKey || event.repeat) return;
    if (event.ctrlKey || event.metaKey) {
      if (event.key.toLowerCase() === 'z' && !event.shiftKey && !world.riding) {
        event.preventDefault();
        undo();
      }
      return;
    }
    sound.wake();
    const act: Record<string, () => void> = {
      w: whistle, l: () => lights(!night), r: () => ride(!world.riding), m: mute, z: () => world.riding || undo(),
      0: () => drive(0), 1: () => drive(1), 2: () => drive(2),
      Escape: () => (world.riding ? ride(false) : setLaying(false)),
    };
    act[event.key.length === 1 ? event.key.toLowerCase() : event.key]?.();
  });

  function fit(): void {
    const box = mat.getBoundingClientRect();
    world.resize(innerWidth, innerHeight, { left: box.left, top: box.top, right: box.right, bottom: box.bottom });
  }

  let beat = 0;
  let rolled = 0;
  function hear(news: readonly News[]): void {
    world.hear(news, layout);
    let changed = false;
    let hops = 0;
    for (const { kind } of news) {
      if (kind === 'alight' || kind === 'board') sound.hop(hops++);
      if (kind === 'buffers') sound.buffers();
      if (kind === 'points') changed = true;
      if (kind === 'alight') count();
    }
    if (changed) world.show(layout, false);
  }
  function count(): void {
    save(CARRIED_AS, String(train.carried));
    find('#carried').textContent = train.carried === 0 ? '' : `${train.carried.toLocaleString('en')} ${train.carried === 1 ? 'toy' : 'toys'} given a ride`;
  }

  let previous = performance.now();
  function frame(now: number): void {
    const real = Math.max(0, (now - previous) / 1000);
    previous = now;
    requestAnimationFrame(frame);
    const seconds = Math.min(0.1, real);
    world.still = calm.matches;
    hear(train.advance(seconds));
    rolled += train.moving * seconds;
    if (rolled > 0.24) {
      rolled %= 0.24;
      sound.chuff(beat++, world.riding);
    }
    world.draw(layout, train, seconds);
    world.pace(real);
  }

  button('sound').setAttribute('aria-pressed', String(sound.audible));
  choose('track');
  drive(train.speed);
  lights(night, true);
  refresh(false);
  count();
  if (sent) say(mine ? 'Someone sent you a train set. Undo brings yours back.' : 'Someone sent you a train set. Change whatever you like.');
  new ResizeObserver(fit).observe(mat);
  addEventListener('resize', fit);
  // A link opened in a tab that already has the page.
  addEventListener('hashchange', () => {
    const set = linked();
    if (!set) return;
    if (!borrowed) past.push(writeSet({ layout, wagons: train.wanted, night }));
    borrowed = true;
    layout = set.layout;
    train.wanted = set.wagons;
    lights(set.night);
    refresh();
    say('Someone sent you a train set. Undo brings yours back.');
  });
  fit();
  document.body.dataset.ready = '';
  requestAnimationFrame(frame);
}

let world: World | null = null;
try {
  world = new World(canvas);
} catch {
  // No WebGL.
  document.body.dataset.view = 'broken';
  say('The train set needs WebGL, which this browser has turned off.');
}
if (world) open(world);
