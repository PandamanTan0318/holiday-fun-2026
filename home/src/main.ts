import { AuntsGoMarching } from './aunts-go-marching';
import { DoYouHear } from './do-you-hear';
import { DrivingHome } from './driving-home';
import { Fishful } from './fishful';
import { UntilWeGetSome } from './until-we-get-some';
import { ElephantInTheRoom } from './elephant-in-the-room';
import { EveryDay } from './every-day';
import { Fireside } from './fireside';
import { FirstNoL } from './first-no-l';
import { GingerbreadBakery } from './gingerbread-bakery';
import { Globe } from './globe';
import { GoingGold } from './going-gold';
import { GrandHumbug } from './grand-humbug';
import { HeraldAngelsSwing } from './herald-angels-swing';
import { CoalOutside } from './coal-outside';
import { InAMangle } from './in-a-mangle';
import { ItchyGentlemen } from './itchy-gentlemen';
import { KnotBeforeChristmas } from './knot-before-christmas';
import { Mountain } from './mountain';
import { PaperSnow } from './paper-snow';
import { LordsALeaping } from './lords-a-leaping';
import { CityCouncil } from './city-council';
import { MidPrinter } from './mid-printer';
import { MinceField } from './mince-field';
import { CrossWords } from './cross-words';
import { HollyVIvy } from './holly-v-ivy';
import { LostInTranslation } from './lost-in-translation';
import { MerrilyOnHigh } from './merrily-on-high';
import { MoreOfGravy } from './more-of-gravy';
import { NotEvenAMouse } from './not-even-a-mouse';
import { ParThree } from './par-three';
import { PursuedByAGoose } from './pursued-by-a-goose';
import { Room } from './room';
import { SeenGerald } from './seen-gerald';
import { ShoeboxWinter } from './shoebox-winter';
import { Sky } from './sky';
import { SnowOnSnow } from './snow-on-snow';
import { SocksByNight } from './socks-by-night';
import { SomeAssemblyRequired } from './some-assembly-required';
import { StopSendingBirds } from './stop-sending-birds';
import { Street } from './street';
import { TinselLine } from './tinsel-line';
import { latestMan, LetUsDrawHim } from './let-us-draw-him';
import { ThreeShips } from './three-ships';
import { WatchOut } from './watch-out';
import { WeThreeKings } from './we-three-kings';
import { WreckTheHalls } from './wreck-the-halls';
import { YonderPeasant } from './yonder-peasant';
import { cityCouncilNote, midPrinterNote, minceFieldNote, crossWordsNote, hollyVIvyNote, newYearsResolutionNote, auldAcquaintanceNote, auntsGoMarchingNote, bulbs, doYouHearNote, elephantInTheRoomNote, everyDayNote, firesideNote, firstNoLNote, gingerbreadBakeryNote, grandHumbugNote, heraldAngelsSwingNote, itchyGentlemenNote, knotNote, lordsALeapingNote, lostInTranslationNote, merrilyOnHighNote, midnightSomewhereNote, moreOfGravyNote, notEvenAMouseNote, strings, pandaNote, paperSnowNote, parThreeNote, pursuedByAGooseNote, seenGeraldNote, shoeboxWinterNote, snowflakes, snowOnSnowNote, socksByNightNote, someAssemblyRequiredNote, stopSendingBirdsNote, streetVisit, tinselLineNote, watchOutNote, wreckTheHallsNote, yonderPeasantNote, growUpSoFastNote, ministryNote, tinOmensNote, secondHandNote, everybodyInNote, threeShipsNote, inAMangleNote, standWellBackNote, bestFootForwardNote, coalOutsideNote, weThreeKingsNote, goingGoldNote, drivingHomeNote, fishfulNote, doorstepTag, drawHimNote } from './visits';

/** How far a press may slide and still count as a click, in CSS pixels. */
const SLIP = 10;
/** As long as the zoom in style.css. */
const ENTER_MS = 640;

function find<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Missing ${selector}`);
  return element;
}

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const room = new Room(find('#room'), find('#wall'), find('#lights'));
const street = new Street();
const fireside = new Fireside();
const paperSnow = new PaperSnow();
const knot = new KnotBeforeChristmas();
const letUsDrawHim = new LetUsDrawHim();
const globes = [
  bring(find<HTMLAnchorElement>('#panda'), new Globe(find('#panda canvas'), new Mountain())),
  bring(find<HTMLAnchorElement>('#street'), new Globe(find('#street canvas'), street)),
  bring(find<HTMLAnchorElement>('#fireside'), new Globe(find('#fireside canvas'), fireside)),
  bring(find<HTMLAnchorElement>('#paper-snow'), new Globe(find('#paper-snow canvas'), paperSnow)),
  bring(find<HTMLAnchorElement>('#grand-humbug'), new Globe(find('#grand-humbug canvas'), new GrandHumbug())),
  bring(find<HTMLAnchorElement>('#tinsel-line'), new Globe(find('#tinsel-line canvas'), new TinselLine())),
  bring(find<HTMLAnchorElement>('#stop-sending-birds'), new Globe(find('#stop-sending-birds canvas'), new StopSendingBirds())),
  bring(find<HTMLAnchorElement>('#shoebox-winter'), new Globe(find('#shoebox-winter canvas'), new ShoeboxWinter())),
  bring(find<HTMLAnchorElement>('#gingerbread-bakery'), new Globe(find('#gingerbread-bakery canvas'), new GingerbreadBakery())),
  bring(find<HTMLAnchorElement>('#seen-gerald'), new Globe(find('#seen-gerald canvas'), new SeenGerald())),
  bring(find<HTMLAnchorElement>('#knot-before-christmas'), new Globe(find('#knot-before-christmas canvas'), knot)),
  bring(find<HTMLAnchorElement>('#pursued-by-a-goose'), new Globe(find('#pursued-by-a-goose canvas'), new PursuedByAGoose())),
  bring(find<HTMLAnchorElement>('#par-three'), new Globe(find('#par-three canvas'), new ParThree())),
  bring(find<HTMLAnchorElement>('#elephant-in-the-room'), new Globe(find('#elephant-in-the-room canvas'), new ElephantInTheRoom())),
  bring(find<HTMLAnchorElement>('#not-even-a-mouse'), new Globe(find('#not-even-a-mouse canvas'), new NotEvenAMouse())),
  bring(find<HTMLAnchorElement>('#some-assembly-required'), new Globe(find('#some-assembly-required canvas'), new SomeAssemblyRequired())),
  bring(find<HTMLAnchorElement>('#more-of-gravy'), new Globe(find('#more-of-gravy canvas'), new MoreOfGravy())),
  bring(find<HTMLAnchorElement>('#first-no-l'), new Globe(find('#first-no-l canvas'), new FirstNoL())),
  bring(find<HTMLAnchorElement>('#aunts-go-marching'), new Globe(find('#aunts-go-marching canvas'), new AuntsGoMarching())),
  bring(find<HTMLAnchorElement>('#merrily-on-high'), new Globe(find('#merrily-on-high canvas'), new MerrilyOnHigh())),
  bring(find<HTMLAnchorElement>('#do-you-hear'), new Globe(find('#do-you-hear canvas'), new DoYouHear())),
  bring(find<HTMLAnchorElement>('#watch-out'), new Globe(find('#watch-out canvas'), new WatchOut())),
  bring(find<HTMLAnchorElement>('#socks-by-night'), new Globe(find('#socks-by-night canvas'), new SocksByNight())),
  bring(find<HTMLAnchorElement>('#itchy-gentlemen'), new Globe(find('#itchy-gentlemen canvas'), new ItchyGentlemen())),
  bring(find<HTMLAnchorElement>('#yonder-peasant'), new Globe(find('#yonder-peasant canvas'), new YonderPeasant())),
  bring(find<HTMLAnchorElement>('#herald-angels-swing'), new Globe(find('#herald-angels-swing canvas'), new HeraldAngelsSwing())),
  bring(find<HTMLAnchorElement>('#every-day'), new Globe(find('#every-day canvas'), new EveryDay())),
  bring(find<HTMLAnchorElement>('#snow-on-snow'), new Globe(find('#snow-on-snow canvas'), new SnowOnSnow())),
  bring(find<HTMLAnchorElement>('#wreck-the-halls'), new Globe(find('#wreck-the-halls canvas'), new WreckTheHalls())),
  bring(find<HTMLAnchorElement>('#three-ships'), new Globe(find('#three-ships canvas'), new ThreeShips())),
  bring(find<HTMLAnchorElement>('#we-three-kings'), new Globe(find('#we-three-kings canvas'), new WeThreeKings())),
  bring(find<HTMLAnchorElement>('#going-gold'), new Globe(find('#going-gold canvas'), new GoingGold())),
  bring(find<HTMLAnchorElement>('#lords-a-leaping'), new Globe(find('#lords-a-leaping canvas'), new LordsALeaping())),
  bring(find<HTMLAnchorElement>('#lost-in-translation'), new Globe(find('#lost-in-translation canvas'), new LostInTranslation())),
  bring(find<HTMLAnchorElement>('#holly-v-ivy'), new Globe(find('#holly-v-ivy canvas'), new HollyVIvy())),
  bring(find<HTMLAnchorElement>('#city-council'), new Globe(find('#city-council canvas'), new CityCouncil())),
  bring(find<HTMLAnchorElement>('#mid-printer'), new Globe(find('#mid-printer canvas'), new MidPrinter())),
  bring(find<HTMLAnchorElement>('#mince-field'), new Globe(find('#mince-field canvas'), new MinceField())),
  bring(find<HTMLAnchorElement>('#cross-words'), new Globe(find('#cross-words canvas'), new CrossWords())),
  bring(find<HTMLAnchorElement>('#in-a-mangle'), new Globe(find('#in-a-mangle canvas'), new InAMangle())),
  bring(find<HTMLAnchorElement>('#driving-home'), new Globe(find('#driving-home canvas'), new DrivingHome())),
  bring(find<HTMLAnchorElement>('#fishful'), new Globe(find('#fishful canvas'), new Fishful())),
  bring(find<HTMLAnchorElement>('#until-we-get-some'), new Globe(find('#until-we-get-some canvas'), new UntilWeGetSome())),
  bring(find<HTMLAnchorElement>('#coal-outside'), new Globe(find('#coal-outside canvas'), new CoalOutside())),
  bring(find<HTMLAnchorElement>('#let-us-draw-him'), new Globe(find('#let-us-draw-him canvas'), letUsDrawHim)),
];

const [night, sparks] = document.querySelectorAll<HTMLCanvasElement>('#new-year > canvas');
const sky = new Sky(find('#new-year'), night!, sparks!);
for (const link of document.querySelectorAll<HTMLAnchorElement>('#new-year li a')) {
  link.addEventListener('click', (event) => {
    if (calm.matches || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (!document.querySelector('.entering')) enter(link);
  });
}

// Written once in the page, on the plate. On phones the tag says it in a size that can be read.
for (const link of document.querySelectorAll('nav a')) {
  const name = document.createElement('b');
  name.className = 'name';
  name.setAttribute('aria-hidden', 'true');
  name.textContent = link.querySelector('.plaque')!.textContent;
  link.querySelector('.tag')!.prepend(name);
}

/** Make a link shake, liven up and open like the globe it shows. */
function bring(link: HTMLAnchorElement, globe: Globe): Globe {
  let from: { x: number } | null = null;
  let last: { x: number; y: number } | null = null;
  let dragged = false;

  const liven = (): void => {
    globe.lively = link.matches(':focus-visible') || link.matches(':hover');
  };
  for (const event of ['pointerenter', 'pointerleave', 'focus', 'blur'] as const) {
    link.addEventListener(event, () => {
      last = null;
      liven();
    });
  }
  link.addEventListener('focus', () => {
    if (!calm.matches && link.matches(':focus-visible')) globe.stir(30, -20);
  });

  link.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    from = { x: event.clientX };
    last = { x: event.clientX, y: event.clientY };
    dragged = false;
  });
  link.addEventListener('pointermove', (event) => {
    if (calm.matches) return;
    if (from && !event.buttons) {
      // Let go of outside the globe, where it could not be heard.
      from = null;
      globe.letGo();
    }
    if (last) globe.stir((event.clientX - last.x) * (from ? 1 : 0.35), (event.clientY - last.y) * (from ? 1 : 0.35));
    last = { x: event.clientX, y: event.clientY };
    if (!from) return;
    const pull = event.clientX - from.x;
    if (!dragged && Math.abs(pull) > SLIP) {
      dragged = true;
      // Keep hold of the globe even when the pointer leaves it.
      link.setPointerCapture(event.pointerId);
    }
    if (dragged) globe.hold(pull);
  });
  for (const event of ['pointerup', 'pointercancel'] as const) {
    link.addEventListener(event, () => {
      from = last = null;
      globe.letGo();
    });
  }

  link.addEventListener('click', (event) => {
    // A key press also clicks, with no pointer to have dragged anything.
    if (dragged && event.detail > 0) {
      event.preventDefault();
      dragged = false;
      return;
    }
    // Leave new tabs and windows to the browser.
    if (calm.matches || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (document.querySelector('.entering')) return;
    enter(link);
  });
  return globe;
}

function enter(link: HTMLAnchorElement): void {
  link.classList.add('entering');
  setTimeout(() => location.assign(link.href), ENTER_MS);
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // Storage can be blocked.
  }
}

const PICKED_AS = 'holiday-fun:picked';
/** Somewhere to go for somebody who can't decide: a place with nothing to show for it yet, and not one picked before. */
function pick(): HTMLAnchorElement {
  const all = [...document.querySelectorAll<HTMLAnchorElement>('nav a')];
  const before = (read(PICKED_AS) ?? '').split(' ');
  const unpicked = all.filter(({ id }) => !before.includes(id));
  const fresh = unpicked.filter((link) => link.querySelector<HTMLElement>('.note')!.hidden);
  const from = fresh.length ? fresh : unpicked.length ? unpicked : all;
  const link = from[Math.floor(Math.random() * from.length)]!;
  try {
    localStorage.setItem(PICKED_AS, [...(unpicked.length ? before.filter(Boolean) : []), link.id].join(' '));
  } catch {
    // The same one may come up again.
  }
  return link;
}

/** As long as the picked globe is shaken before it opens. */
const SHAKING_MS = 1100;
let shaking: ReturnType<typeof setInterval> | undefined;
find('#surprise').addEventListener('click', () => {
  if (shaking || document.querySelector('.entering')) return;
  const link = pick();
  if (calm.matches) {
    location.assign(link.href);
    return;
  }
  link.scrollIntoView({ block: 'center', behavior: 'smooth' });
  const globe = globes[[...document.querySelectorAll('nav a')].indexOf(link)]!;
  const since = performance.now();
  shaking = setInterval(() => {
    const spent = performance.now() - since;
    const { top, bottom } = link.getBoundingClientRect();
    // A long page takes a while to scroll to it.
    const there = (top < innerHeight && bottom > 0) || spent > 1500;
    if (there && spent > 500) globe.hold(Math.sin(spent / 45) * 60);
    if (there && spent > 500) globe.stir(Math.sin(spent / 45) * 40, -20);
    if (!there || spent < 500 + SHAKING_MS) return;
    clearInterval(shaking);
    shaking = undefined;
    globe.letGo();
    if (!document.querySelector('.entering')) enter(link);
  }, 40);
});

function showNote(selector: string, text: string | null | undefined): void {
  const note = find<HTMLElement>(selector);
  note.textContent = text ?? '';
  note.hidden = !text;
}

function draw(time: number): void {
  room.draw(time);
  for (const globe of globes) globe.draw();
  sky.draw(calm.matches);
}

function paint(): void {
  room.paint();
  sky.paint();
  draw(performance.now() / 1000);
}

// Also runs on coming back with the browser's Back button, which may bring the
// page back as it was left: zoomed in, and with old scores.
addEventListener('pageshow', () => {
  document.querySelector('.entering')?.classList.remove('entering');
  clearInterval(shaking);
  shaking = undefined;
  const visit = streetVisit(read);
  street.mood = visit?.mood ?? 0;
  showNote('#panda .note', pandaNote(read));
  showNote('#street .note', visit?.note);
  fireside.lit = bulbs(read);
  showNote('#fireside .note', firesideNote(read));
  paperSnow.hung = snowflakes(read);
  showNote('#paper-snow .note', paperSnowNote(read));
  showNote('#grand-humbug .note', grandHumbugNote(read));
  showNote('#tinsel-line .note', tinselLineNote(read));
  showNote('#stop-sending-birds .note', stopSendingBirdsNote(read));
  showNote('#shoebox-winter .note', shoeboxWinterNote(read));
  showNote('#seen-gerald .note', seenGeraldNote(read));
  knot.hung = strings(read);
  showNote('#gingerbread-bakery .note', gingerbreadBakeryNote(read));
  showNote('#knot-before-christmas .note', knotNote(read));
  showNote('#pursued-by-a-goose .note', pursuedByAGooseNote(read));
  showNote('#par-three .note', parThreeNote(read));
  showNote('#elephant-in-the-room .note', elephantInTheRoomNote(read));
  showNote('#not-even-a-mouse .note', notEvenAMouseNote(read));
  showNote('#some-assembly-required .note', someAssemblyRequiredNote(read));
  showNote('#more-of-gravy .note', moreOfGravyNote(read));
  showNote('#first-no-l .note', firstNoLNote(read));
  showNote('#aunts-go-marching .note', auntsGoMarchingNote(read));
  showNote('#merrily-on-high .note', merrilyOnHighNote(read));
  showNote('#do-you-hear .note', doYouHearNote(read));
  showNote('#watch-out .note', watchOutNote(read));
  showNote('#socks-by-night .note', socksByNightNote(read));
  showNote('#itchy-gentlemen .note', itchyGentlemenNote(read));
  showNote('#yonder-peasant .note', yonderPeasantNote(read));
  showNote('#herald-angels-swing .note', heraldAngelsSwingNote(read));
  showNote('#every-day .note', everyDayNote(read));
  showNote('#snow-on-snow .note', snowOnSnowNote(read));
  showNote('#wreck-the-halls .note', wreckTheHallsNote(read));
  showNote('#three-ships .note', threeShipsNote(read));
  showNote('#let-us-draw-him .note', drawHimNote(read));
  letUsDrawHim.drawings = latestMan(read);
  showNote('#we-three-kings .note', weThreeKingsNote(read));
  showNote('#going-gold .note', goingGoldNote(read));
  showNote('#lords-a-leaping .note', lordsALeapingNote(read));
  showNote('#tin-omens .note', tinOmensNote(read));
  showNote('#everybody-in .note', everybodyInNote(read));
  showNote('#second-hand .note', secondHandNote(read));
  showNote('#grow-up-so-fast .note', growUpSoFastNote(read));
  showNote('#lost-in-translation .note', lostInTranslationNote(read));
  showNote('#holly-v-ivy .note', hollyVIvyNote(read));
  showNote('#city-council .note', cityCouncilNote(read));
  showNote('#mid-printer .note', midPrinterNote(read));
  showNote('#mince-field .note', minceFieldNote(read));
  showNote('#cross-words .note', crossWordsNote(read));
  showNote('#driving-home .note', drivingHomeNote(read));
  showNote('#fishful .note', fishfulNote(read));
  showNote('#until-we-get-some .note', doorstepTag(read));
  showNote('#auld-acquaintance .note', auldAcquaintanceNote(read));
  showNote('#new-years-resolution .note', newYearsResolutionNote(read));
  showNote('#in-a-mangle .note', inAMangleNote(read));
  showNote('#coal-outside .note', coalOutsideNote(read));
  showNote('#midnight-somewhere .note', midnightSomewhereNote(read));
  showNote('#ministry-of-resolutions .note', ministryNote(read));
  showNote('#stand-well-back .note', standWellBackNote(read));
  showNote('#best-foot-forward .note', bestFootForwardNote(read));
  paint();
});
new ResizeObserver(paint).observe(find('#room'));
new ResizeObserver(paint).observe(find('#new-year'));
void document.fonts.ready.then(paint);

// What is off the screen is not drawn, so it has to be when it comes into view.
addEventListener('scroll', () => {
  if (calm.matches) draw(performance.now() / 1000);
}, { passive: true });

let previous = performance.now();
let ticking = false;
function frame(now: number): void {
  ticking = !calm.matches;
  // The first frame can be stamped earlier than the script that asked for it.
  const seconds = Math.max(0, Math.min(0.05, (now - previous) / 1000));
  previous = now;
  if (ticking) {
    for (const globe of globes) globe.advance(seconds);
    sky.advance(seconds);
    requestAnimationFrame(frame);
  }
  draw(now / 1000);
}
requestAnimationFrame(frame);
calm.addEventListener('change', () => {
  if (!ticking) requestAnimationFrame(frame);
});
