import { KEPT_AS as CROSSWORDS_AS, readKept as readCrosswords } from '../../cross-words/src/store';
import { PUZZLES as CROSSWORDS } from '../../cross-words/src/words';
import { casesSoFar, drawn, readFiles as readCases, SAVED_AS as CASES_AS } from '../../let-us-draw-him/src/store';
import { EVIDENCE } from '../../let-us-draw-him/src/statements';
import { KEPT_AS as MINCE_AS, readKept as readMince } from '../../mince-field/src/store';
import { STOPS as MINCE_FIELDS } from '../../mince-field/src/words';
import { KEPT_AS as PRINTER_AS, readKept as readPrinter } from '../../mid-printer/src/store';
import { JOBS as SHEETS } from '../../mid-printer/src/words';
import { DRAWER_AS, readDrawer } from '../../city-council/src/store';
import { readRecord as readCase, RECORD_AS as CASE_AS } from '../../holly-v-ivy/src/store';
import { MONTHS as TIN_MONTHS, OMENS } from '../../tin-omens/src/omens';
import { readAlmanac, SAVED_AS as ALMANAC_AS } from '../../tin-omens/src/store';
import { SALES } from '../../going-gold/src/lots';
import { doneSoFar as salesDone, readBook as readSales, SAVED_AS as SALES_AS } from '../../going-gold/src/store';
import { NIGHTS as CARD_NIGHTS } from '../../we-three-kings/src/nights';
import { doneSoFar as nightsDone, matchesIn, readTin, SAVED_AS as TIN_AS } from '../../we-three-kings/src/store';
import { doneSoFar, readLog, SAVED_AS as HARBOUR_AS } from '../../three-ships/src/store';
import { WATCHES as HOURS } from '../../three-ships/src/watches';
import { PICTURES } from '../../everybody-in/src/family';
import { goodSoFar, readAlbum, SAVED_AS as ALBUM_AS, takenSoFar } from '../../everybody-in/src/store';
import { PARTIES as NEW_YEARS } from '../../second-hand/src/parties';
import { letIn, readBook as readClock, SAVED_AS as CLOCK_AS } from '../../second-hand/src/store';
import { lessonsPassed, licensed, readRecord, SAVED_AS as LESSONS_AS } from '../../watch-out/src/store';
import { COURSE } from '../../watch-out/src/syllabus';
import { VILLAGE } from '../../do-you-hear/src/people';
import { BEST_AS as VOICES_AS, readBest } from '../../do-you-hear/src/store';
import { readTower, SAVED_AS as TOWER_AS } from '../../merrily-on-high/src/store';
import { HOUSES } from '../../aunts-go-marching/src/houses';
import { heldCount, readPlans, SAVED_AS as PLANS_AS } from '../../aunts-go-marching/src/store';
import { latest, readStars } from '../../gingerbread-bakery/src/days';
import { BEST_AS as SHIFT_AS, DAYS_AS } from '../../gingerbread-bakery/src/store';
import { SHELF } from '../../elephant-in-the-room/src/gifts';
import { read as readShelf, SAVED_AS as SHELF_AS } from '../../elephant-in-the-room/src/store';
import { Finds, FINDS, SAVED_AS } from '../../fireside/src/finds';
import { ALL_WORDS } from '../../first-no-l/src/rules';
import { readBook as readWords, SAVED_AS as WORDS_AS } from '../../first-no-l/src/store';
import { PAGES as FIELDS } from '../../socks-by-night/src/pages';
import { folded, readBook as readFields, SAVED_AS as FIELDS_AS, socks } from '../../socks-by-night/src/store';
import { GENTS } from '../../itchy-gentlemen/src/gents';
import { dressed, readBook as readJumpers, SAVED_AS as JUMPERS_AS } from '../../itchy-gentlemen/src/store';
import { STAY } from '../../grand-humbug/src/cases';
import { MISER_IDS } from '../../more-of-gravy/src/misers';
import { BOOK_AS as THAWED_AS, readBook as readThawed } from '../../more-of-gravy/src/store';
import { ROOMS } from '../../not-even-a-mouse/src/rooms';
import { read as readRooms, SAVED_AS as ROOMS_AS } from '../../not-even-a-mouse/src/store';
import { BOXES } from '../../knot-before-christmas/src/knots';
import { HOUSE_AS, readProgress } from '../../knot-before-christmas/src/store';
import { BOOK_AS, nightsSolved, readBook } from '../../grand-humbug/src/store';
import { decodeSong } from '../../holiday/src/share';
import { SONGBOOK } from '../../holiday/src/songs';
import { readWindow, WINDOW_AS, type Hung } from '../../paper-snow/src/store';
import { PAR, ROUND } from '../../par-three/src/holes';
import { against, CARD_AS, played, readCard } from '../../par-three/src/store';
import { PLAYS } from '../../pursued-by-a-goose/src/plays';
import { putOn, readRoses, ROSES_AS } from '../../pursued-by-a-goose/src/store';
import { BOOK_AS as GERALD_AS, everFound, readBook as readEvenings } from '../../seen-gerald/src/store';
import { FINDS as SHOEBOX_FINDS, FOUND_AS, readFinds } from '../../shoebox-winter/src/finds';
import { finished, read as readToys, SAVED_AS as TOYS_AS } from '../../some-assembly-required/src/store';
import { TOYS } from '../../some-assembly-required/src/toys';
import { ENDINGS_AS, readEndings } from '../../stop-sending-birds/src/store';
import { ENDINGS } from '../../stop-sending-birds/src/story';
import { CARRIED_AS, readCarried } from '../../tinsel-line/src/store';
import { SAVED_AS as SWING_AS, readBook as readSwing, swinging } from '../../herald-angels-swing/src/store';
import { PROGRAMME } from '../../herald-angels-swing/src/programme';
import { LANDMARKS } from '../../snow-on-snow/src/landmarks';
import { count, spell } from '../../snow-on-snow/src/numbers';
import { COURSES } from '../../lords-a-leaping/src/dishes';
import { invited } from '../../auld-acquaintance/src/guests';
import { BOOK_AS as ADDRESSES_AS, readBook as readAddresses } from '../../auld-acquaintance/src/store';
import { PICTURES as RESOLUTIONS } from '../../new-years-resolution/src/pictures';
import { DIARY_AS as RESOLVED_AS, known as madeOut, readDiary as readResolved } from '../../new-years-resolution/src/store';
import { ENDINGS as YEARS } from '../../grow-up-so-fast/src/endings';
import { kinds, readShelf as readYears, SHELF_AS as YEARS_AS } from '../../grow-up-so-fast/src/store';
import { LORDS } from '../../lords-a-leaping/src/house';
import { reached, readMinutes, SAVED_AS as MINUTES_AS } from '../../lords-a-leaping/src/store';
import { DONE_AS as BOOTS_AS, packingNote } from '../../driving-home/src/store';
import { CHOIR_AS, choirNote } from '../../fishful/src/store';
import { doorstepNote, NIGHTS_AS as DOORSTEP_AS } from '../../until-we-get-some/src/store';
import { known, readNotebook, SAVED_AS as REFRAINS_AS } from '../../lost-in-translation/src/store';
import { doneCount, neatCount, readTickets, SAVED_AS as TICKETS_AS } from '../../in-a-mangle/src/store';
import { JOBS } from '../../in-a-mangle/src/jobs';
import { pitNote, SAVED_AS as PIT_AS } from '../../coal-outside/src/store';
import { WORDS as REFRAINS } from '../../lost-in-translation/src/tongue';
import { HALLS } from '../../wreck-the-halls/src/halls';
import { bestIn, pounds, readFile, SAVED_AS as CLAIMS_AS } from '../../wreck-the-halls/src/store';
import { read as readWinter, SAVED_AS as WINTER_AS } from '../../snow-on-snow/src/store';
import { NOTICED } from '../../every-day/src/day';
import { best as leastWrong, readDiary, SAVED_AS as DIARY_AS } from '../../every-day/src/store';
import { SAVED_AS as TAPE_AS, readTape } from '../../yonder-peasant/src/store';
import { MOST, score } from '../../yonder-peasant/src/world';
import { PASSPORT_AS, passportNote } from '../../midnight-somewhere/src/store';
import { doorsNote, WALKED_AS as DOORS_AS } from '../../best-foot-forward/src/store';
import { deskNote, FILE_AS as DESK_AS } from '../../ministry-of-resolutions/src/store';
import { BEST_AS as OOHS_AS, quayNote, SHOW_AS as QUAY_AS } from '../../stand-well-back/src/store';

/** What a player left behind in each place, read from what those pages save. */
export type Read = (key: string) => string | null;

export function pandaNote(read: Read): string | null {
  const best = Number(read('snowball-panda:best'));
  return Number.isSafeInteger(best) && best > 0 ? `Your best: ${best.toLocaleString('en')}` : null;
}

export interface StreetVisit {
  readonly note: string;
  /** Index into the street's moods, for the same weather. */
  readonly mood: number;
}

export function streetVisit(read: Read): StreetVisit | null {
  const [choice = '', text = ''] = (read('singing-street:song') ?? '').split(' ');
  const song = decodeSong(text);
  if (!song) return null;
  const title = /^\d+$/.test(choice) ? SONGBOOK[Number(choice)]?.title : undefined;
  return { note: title ? `Last carol: ${title}` : 'Your own carol is waiting', mood: song.mood };
}

/** How many bulbs are lit on the mantel by the fire. */
export const bulbs = (read: Read): number => new Finds(read(SAVED_AS)).count;

export function firesideNote(read: Read): string | null {
  const lit = bulbs(read);
  if (lit === 0) return null;
  return lit === FINDS.length ? 'Every bulb is lit' : `${lit} of ${FINDS.length} bulbs lit`;
}

/** The paper snowflakes in the player's window. */
export const snowflakes = (read: Read): Hung[] => readWindow(read(WINDOW_AS));

export function paperSnowNote(read: Read): string | null {
  const count = snowflakes(read).length;
  if (count === 0) return null;
  return count === 1 ? '1 snowflake in the window' : `${count} snowflakes in the window`;
}

export function grandHumbugNote(read: Read): string | null {
  const count = nightsSolved(readBook(read(BOOK_AS)), STAY);
  if (count === 0) return null;
  return count === STAY ? 'Every night solved' : `${count} of ${STAY} nights solved`;
}

export function tinselLineNote(read: Read): string | null {
  const count = readCarried(read(CARRIED_AS));
  if (count === 0) return null;
  return count === 1 ? '1 toy given a ride' : `${count.toLocaleString('en')} toys given a ride`;
}

export function stopSendingBirdsNote(read: Read): string | null {
  const count = readEndings(read(ENDINGS_AS)).length;
  if (count === 0) return null;
  return count === ENDINGS.length ? 'Every ending found' : `${count} of ${ENDINGS.length} endings found`;
}

export function shoeboxWinterNote(read: Read): string | null {
  const count = readFinds(read(FOUND_AS)).length;
  if (count === 0) return null;
  return count === SHOEBOX_FINDS.length ? 'Everything found out' : `${count} of ${SHOEBOX_FINDS.length} things found out`;
}

export function seenGeraldNote(read: Read): string | null {
  const count = everFound(readEvenings(read(GERALD_AS)));
  if (count === 0) return null;
  return count === 1 ? '1 lost soul found' : `${count.toLocaleString('en')} lost souls found`;
}

export function gingerbreadBakeryNote(read: Read): string | null {
  const best = Number(read(SHIFT_AS));
  const day = latest(readStars(read(DAYS_AS)));
  if (day > 1) return `Open for day ${day}`;
  return Number.isSafeInteger(best) && best > 0 ? `Best shift: ${best} coins` : null;
}

/** Strings of lights the player has put up on the house. */
export const strings = (read: Read): number => readProgress(read(HOUSE_AS)).hung;

export function knotNote(read: Read): string | null {
  const { hung, shed } = readProgress(read(HOUSE_AS));
  if (hung === 0) return null;
  if (hung < BOXES.length) return `${hung} of ${BOXES.length} strings up`;
  return shed === 0 ? 'The whole house is lit' : `House lit, and ${shed} more untangled`;
}

export function pursuedByAGooseNote(read: Read): string | null {
  const count = putOn(readRoses(read(ROSES_AS)));
  if (count === 0) return null;
  return count === PLAYS.length ? 'Every play put on' : `${count} of ${PLAYS.length} plays put on`;
}

export function parThreeNote(read: Read): string | null {
  const card = readCard(read(CARD_AS));
  if (card.round) return `Best round: ${card.round}, ${against(card.round, PAR)}`;
  const count = played(card);
  return count === 0 ? null : `${count} of ${ROUND} holes played`;
}

export function elephantInTheRoomNote(read: Read): string | null {
  const count = readShelf(read(SHELF_AS)).shelf.length;
  if (count === 0) return null;
  return count === SHELF.length ? 'Every present brought home' : `${count} of ${SHELF.length} presents brought home`;
}

export function notEvenAMouseNote(read: Read): string | null {
  const count = Object.keys(readRooms(read(ROOMS_AS))).length;
  if (count === 0) return null;
  return count === ROOMS.length ? 'Every mouse has a present' : `${count} of ${ROOMS.length} rooms done`;
}

export function someAssemblyRequiredNote(read: Read): string | null {
  const count = finished(readToys(read(TOYS_AS)));
  if (count === 0) return null;
  return count === TOYS.length ? 'Every toy sold' : `${count} of ${TOYS.length} toys working`;
}

export function moreOfGravyNote(read: Read): string | null {
  const count = readThawed(read(THAWED_AS)).thawed.length;
  if (count === 0) return null;
  return count === MISER_IDS.length ? 'Everybody’s thawed' : `${count} of ${MISER_IDS.length} hearts thawed`;
}

export function firstNoLNote(read: Read): string | null {
  const count = readWords(read(WORDS_AS)).words.length;
  if (count === 0) return null;
  return count === ALL_WORDS.length ? 'Every word found' : `${count} of ${ALL_WORDS.length} words found`;
}

export function auntsGoMarchingNote(read: Read): string | null {
  const plans = readPlans(read(PLANS_AS));
  if (plans.reunion > 0) return `${plans.reunion} ${plans.reunion === 1 ? 'wave' : 'waves'} at the reunion`;
  const count = heldCount(plans);
  return count === 0 ? null : `${count} of ${HOUSES.length} houses held`;
}

export function merrilyOnHighNote(read: Read): string | null {
  const { best } = readTower(read(TOWER_AS));
  return best === 0 ? null : `Best score ${best.toLocaleString('en-GB')}`;
}

export function doYouHearNote(read: Read): string | null {
  const best = readBest(read(VOICES_AS));
  return best === 0 ? null : `${best} of ${VILLAGE.length} singing at midnight`;
}

export function watchOutNote(read: Read): string | null {
  const record = readRecord(read(LESSONS_AS));
  const count = lessonsPassed(record);
  if (count > 0) return licensed(record) ? 'Full licence holder' : `${count} of ${COURSE.length} lessons passed`;
  return record.drops > 0 ? `${record.drops} ${record.drops === 1 ? 'chimney' : 'chimneys'} on one drive` : null;
}

export function socksByNightNote(read: Read): string | null {
  const book = readFields(read(FIELDS_AS));
  const count = folded(book);
  const found = socks(book);
  if (count === 0) return found === 0 ? null : `${found} odd ${found === 1 ? 'sock' : 'socks'} found`;
  return count === FIELDS.length && found === FIELDS.length ? 'Every sheep and every sock' : `${count} of ${FIELDS.length} flocks in the fold`;
}

export function itchyGentlemenNote(read: Read): string | null {
  const book = readJumpers(read(JUMPERS_AS));
  const count = dressed(book);
  if (count === GENTS.length) return 'Everybody itches';
  if (count > 0) return `${count} of ${GENTS.length} in ${count === 1 ? 'a jumper' : 'jumpers'}`;
  return book.cousins > 0 ? `${book.cousins} ${book.cousins === 1 ? 'cousin' : 'cousins'} kept warm` : null;
}

export function yonderPeasantNote(read: Read): string | null {
  const { state, best } = readTape(read(TAPE_AS));
  if (best > 0) return best === MOST ? 'The Best Page in the Book' : `Best score ${best} out of ${MOST}`;
  return state && state.turns > 0 ? `${score(state)} out of ${MOST} so far` : null;
}

export function heraldAngelsSwingNote(read: Read): string | null {
  const book = readSwing(read(SWING_AS));
  const good = swinging(book);
  if (good > 0) return `${good} of ${PROGRAMME.length} swinging`;
  if (Object.keys(book.best).length > 0) return 'Toes have been tapped';
  return book.late > 0 ? `${book.late} kept in time after hours` : null;
}

export function everyDayNote(read: Read): string | null {
  const diary = readDiary(read(DIARY_AS));
  if (diary.out !== null) return `Boxing Day, after ${diary.out === 1 ? 'one Christmas' : `${diary.out} Christmases`}`;
  if (diary.count === 0) return null;
  const least = leastWrong(diary);
  return least === null || least === NOTICED.length ? `Christmas number ${diary.count}` : `${NOTICED.length - least} of ${NOTICED.length} put right in one day`;
}

export function snowOnSnowNote(read: Read): string | null {
  const winter = readWinter(read(WINTER_AS))?.winter;
  if (!winter) return null;
  if (winter.best !== null) return `As deep as it goes, in ${spell(winter.best)}`;
  const deepest = LANDMARKS[winter.highest - 1];
  if (deepest) return `Snowed over ${deepest.name}`;
  return winter.total >= 1 ? `${count(winter.total)} ${Math.floor(winter.total) === 1 ? 'snowflake' : 'snowflakes'} so far` : null;
}

export function wreckTheHallsNote(read: Read): string | null {
  const file = readFile(read(CLAIMS_AS));
  if (file.total === 0) return null;
  // Where she ends up is a surprise.
  return bestIn(file, HALLS[HALLS.length - 1]!).paws > 0 ? `Settled at last, after ${pounds(file.total)} of damage` : `${pounds(file.total)} of damage so far`;
}

export function lordsALeapingNote(read: Read): string | null {
  const sum = reached(readMinutes(read(MINUTES_AS)));
  if (sum === 0) return null;
  return sum === COURSES.length * LORDS ? `All ${sum} conclusions, none of them sound` : `${sum} ${sum === 1 ? 'conclusion' : 'conclusions'} reached`;
}

export function secondHandNote(read: Read): string | null {
  const clock = readClock(read(CLOCK_AS));
  const years = letIn(clock);
  if (clock.late) return `${clock.late} ${clock.late === 1 ? 'second' : 'seconds'} after hours`;
  if (years === NEW_YEARS.length) return 'Every new year let in';
  return years ? `${years} of ${NEW_YEARS.length} new years let in` : null;
}

export function growUpSoFastNote(read: Read): string | null {
  const years = readYears(read(YEARS_AS));
  if (!years.length) return null;
  return years.length === 1 ? 'One year brought up' : `${years.length} years brought up, ${kinds(years)} of ${YEARS.length} kinds`;
}

export function auldAcquaintanceNote(read: Read): string | null {
  const { been, known, ended, streak } = readAddresses(read(ADDRESSES_AS));
  if (!been) return null;
  // What happens after the last party is a surprise.
  if (ended && streak) return `${streak} ${streak === 1 ? 'name' : 'names'} in all`;
  return `You can name ${known.length} of ${invited(been - 1).length + (ended ? 1 : 0)}`;
}

export function newYearsResolutionNote(read: Read): string | null {
  const many = madeOut(readResolved(read(RESOLVED_AS)));
  if (!many) return null;
  return many === RESOLUTIONS.length ? `All ${many} made out` : `${many} of ${RESOLUTIONS.length} made out`;
}

export function midnightSomewhereNote(read: Read): string | null {
  return passportNote(read(PASSPORT_AS));
}

export function standWellBackNote(read: Read): string | null {
  return quayNote(read(QUAY_AS), read(OOHS_AS));
}

export function bestFootForwardNote(read: Read): string | null {
  return doorsNote(read(DOORS_AS));
}

export function ministryNote(read: Read): string | null {
  return deskNote(read(DESK_AS));
}

export function drivingHomeNote(read: Read): string | null {
  return packingNote(read(BOOTS_AS));
}

export function fishfulNote(read: Read): string | null {
  return choirNote(read(CHOIR_AS));
}

export function doorstepTag(read: Read): string | null {
  return doorstepNote(read(DOORSTEP_AS));
}

export function lostInTranslationNote(read: Read): string | null {
  const book = readNotebook(read(REFRAINS_AS));
  const sure = known(book).length;
  if (sure === REFRAINS.length) return book.dined ? 'Fluent, and stayed for dinner' : `All ${sure} words worked out`;
  if (sure) return `${sure} of ${REFRAINS.length} words worked out`;
  return book.heard.length ? `${book.heard.length} ${book.heard.length === 1 ? 'word' : 'words'} heard, and none understood` : null;
}

export function hollyVIvyNote(read: Read): string | null {
  const { won, verdict } = readCase(read(CASE_AS));
  if (verdict) return 'The ivy’s in the carol';
  return won ? `${won} of 6 hearings won` : null;
}

export function cityCouncilNote(read: Read): string | null {
  const { built, best, moves } = readDrawer(read(DRAWER_AS));
  if (built) return `${built === 1 ? 'One city' : `${built} cities`} built, with ${best} approval${built === 1 ? '' : ' at best'}`;
  return moves.length ? 'A town on the drawing board' : null;
}

export function midPrinterNote(read: Read): string | null {
  const { job, done, fixed } = readPrinter(read(PRINTER_AS));
  if (fixed) return `${fixed} ${fixed === 1 ? 'printer' : 'printers'} mended for other people`;
  if (done) return 'Every sheet printed';
  return job ? `${job} of ${SHEETS.length} sheets printed` : null;
}

export function minceFieldNote(read: Read): string | null {
  const { stop, here, done, crossed } = readMince(read(MINCE_AS));
  if (crossed) return `${crossed} other ${crossed === 1 ? 'field' : 'fields'} crossed`;
  if (done) return 'All the way up to Mrs Pargeter’s';
  return stop || here ? `${stop} of ${MINCE_FIELDS.length} fields crossed` : null;
}

export function crossWordsNote(read: Read): string | null {
  const { stop, letters, done, more } = readCrosswords(read(CROSSWORDS_AS));
  if (more) return `${CROSSWORDS.length + more} crosswords done`;
  if (done) return `All ${CROSSWORDS.length} crosswords done`;
  return stop || letters ? `${stop} of ${CROSSWORDS.length} crosswords done` : null;
}

/** `On watch at six o’clock`, then the best morning after that. */
export function threeShipsNote(read: Read): string | null {
  const log = readLog(read(HARBOUR_AS));
  const done = doneSoFar(log);
  if (log.best) return `${log.best} ships in one morning`;
  if (done === HOURS.length) return 'Everybody in, in the morning';
  return done ? `On watch at ${HOURS[done]!.hour.toLowerCase()}` : null;
}

/** What’s been bought, then the most brought home. */
export function goingGoldNote(read: Read): string | null {
  const book = readSales(read(SALES_AS));
  const done = salesDone(book);
  if (book.best) return `${book.best} left in the purse, at best`;
  if (done === SALES.length) return 'You got everything you came for';
  return done ? `Got: ${SALES[done - 1]!.goal.name.replace(/^A /, 'a ').replace(/^[GFM]/, (first) => first.toLowerCase())}` : null;
}

/** How many of the twelve nights, then how many matches. */
export function weThreeKingsNote(read: Read): string | null {
  const tin = readTin(read(TIN_AS));
  const done = nightsDone(tin);
  if (!done) return null;
  return done === CARD_NIGHTS.length ? `All twelve nights, and ${matchesIn(tin)} matches` : `${done} ${done === 1 ? 'night' : 'nights'} of cards with Gran`;
}

/** `You’re up to 1976`, then how many came out well. */
export function everybodyInNote(read: Read): string | null {
  const album = readAlbum(read(ALBUM_AS));
  const taken = takenSoFar(album);
  if (!taken) return null;
  if (taken < PICTURES.length) return `You’re up to ${PICTURES.find(({ year }) => !album[year])!.year}`;
  const good = goodSoFar(album);
  return good === taken ? 'Everybody in, in all eight' : `The album’s full, and ${good} of ${taken} came out well`;
}

export function inAMangleNote(read: Read): string | null {
  const tickets = readTickets(read(TICKETS_AS));
  const done = doneCount(tickets);
  if (done === 0) return null;
  if (done < JOBS.length) return `${done} of ${JOBS.length} folded`;
  const neat = neatCount(tickets);
  return neat === JOBS.length ? `All ${done} folded, and not a crease wasted` : `All ${done} folded, ${neat} as neatly as can be`;
}

export const coalOutsideNote = (read: Read): string | null => pitNote(read(PIT_AS));

export function tinOmensNote(read: Read): string | null {
  const { kept, last, found, years } = readAlmanac(read(ALMANAC_AS));
  const all = Object.keys(OMENS).length;
  if (found.length === all) return `All ${all} omens seen`;
  if (last || years) return `A year told, and ${found.length} of ${all} omens seen`;
  return kept.length ? `Told as far as ${TIN_MONTHS[kept.length - 1]!.name}` : null;
}

/** `3 of 6 witnesses seen`, then how many cases have been closed. */
export function drawHimNote(read: Read): string | null {
  const files = readCases(read(CASES_AS));
  const seen = files.open ? drawn(files.open) : 0;
  if (files.open?.free) return 'He’s away, and there’s one page left';
  if (seen === EVIDENCE.length) return 'He’s at the station. Somebody has to pick him out';
  if (seen) return `${seen} of ${EVIDENCE.length} witnesses seen, and he’s still out there`;
  const closed = casesSoFar(files);
  return closed ? `${closed} ${closed === 1 ? 'case' : 'cases'} closed. He looked exactly like that` : null;
}
