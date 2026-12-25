import { describe, expect, it } from 'vitest';
import { ROOMS } from '../../not-even-a-mouse/src/rooms';
import { PICTURES } from '../../everybody-in/src/family';
import { put, solve } from '../../everybody-in/src/places';
import { OMENS } from '../../tin-omens/src/omens';
import { TOYS } from '../../some-assembly-required/src/toys';
import { GENTS } from '../../itchy-gentlemen/src/gents';
import { SHELF } from '../../elephant-in-the-room/src/gifts';
import { cityCouncilNote, midPrinterNote, minceFieldNote, crossWordsNote, hollyVIvyNote, newYearsResolutionNote, auldAcquaintanceNote, auntsGoMarchingNote, doYouHearNote, elephantInTheRoomNote, everyDayNote, bulbs, firesideNote, firstNoLNote, grandHumbugNote, heraldAngelsSwingNote, itchyGentlemenNote, knotNote, lordsALeapingNote, lostInTranslationNote, merrilyOnHighNote, moreOfGravyNote, notEvenAMouseNote, pandaNote, paperSnowNote, parThreeNote, pursuedByAGooseNote, seenGeraldNote, shoeboxWinterNote, snowOnSnowNote, socksByNightNote, someAssemblyRequiredNote, stopSendingBirdsNote, streetVisit, tinselLineNote, watchOutNote, wreckTheHallsNote, yonderPeasantNote, growUpSoFastNote, tinOmensNote, secondHandNote, everybodyInNote, threeShipsNote, inAMangleNote, coalOutsideNote, weThreeKingsNote, goingGoldNote, drivingHomeNote, fishfulNote, doorstepTag, drawHimNote } from '../../home/src/visits';
import { FINDS } from '../../fireside/src/finds';
import { encode } from '../../paper-snow/src/flake';
import { encodeSong } from '../../holiday/src/share';
import { FINDS as SHOEBOX_FINDS } from '../../shoebox-winter/src/finds';
import { ENDINGS } from '../../stop-sending-birds/src/story';
import { readPage, SONGBOOK } from '../../holiday/src/songs';

const saved = (key: string, value: string) => (asked: string) => (asked === key ? value : null);

describe('the panda tag', () => {
  it('reads the score that the game saves', () => {
    expect(pandaNote(saved('snowball-panda:best', '12345'))).toBe('Your best: 12,345');
  });

  it.each(['0', '', 'NaN', '-4', '<b>'])('says nothing for %j', (value) => {
    expect(pandaNote(saved('snowball-panda:best', value))).toBeNull();
  });
});

describe('the street tag', () => {
  const page = SONGBOOK[6]!;
  const song = encodeSong(readPage(page));

  it('names a carol from the songbook, with its weather', () => {
    expect(streetVisit(saved('singing-street:song', `6 ${song}`))).toEqual({ note: `Last carol: ${page.title}`, mood: page.mood });
  });

  it('greets a carol of the player\u2019s own', () => {
    expect(streetVisit(saved('singing-street:song', `own ${song}`))?.note).toBe('Your own carol is waiting');
  });

  it.each(['', '6', '6 nonsense'])('says nothing for %j', (value) => {
    expect(streetVisit(saved('singing-street:song', value))).toBeNull();
  });
});

describe('the fireside tag', () => {
  it('counts the bulbs that were lit there', () => {
    const read = saved('winters-nap:found', 'fig yarn tree');
    expect(bulbs(read)).toBe(3);
    expect(firesideNote(read)).toBe('3 of 12 bulbs lit');
  });

  it('says when there is nothing left to find', () => {
    expect(firesideNote(saved('winters-nap:found', FINDS.join(' ')))).toBe('Every bulb is lit');
  });

  it.each(['', 'nonsense', '<b>'])('says nothing for %j', (value) => {
    expect(firesideNote(saved('winters-nap:found', value))).toBeNull();
  });
});

describe('the paper snow tag', () => {
  const code = encode({ folds: 6, colour: 1, cuts: [] });

  it('counts the snowflakes in the window', () => {
    expect(paperSnowNote(saved('paper-snow:window', JSON.stringify([[code, 0.5, 0.5]])))).toBe('1 snowflake in the window');
    expect(paperSnowNote(saved('paper-snow:window', JSON.stringify([[code, 0, 0], [code, 1, 1]])))).toBe('2 snowflakes in the window');
  });

  it.each(['', '[]', '{}', 'null', '[["!",0,0]]', '[[1,2,3],"x"]'])('says nothing for %j', (value) => {
    expect(paperSnowNote(saved('paper-snow:window', value))).toBeNull();
  });
});

describe('the Grand Humbug tag', () => {
  const book = (nights: number[]) => saved('grand-humbug:book', JSON.stringify({ solved: nights.map((night) => [night, 'star']), night: 1, marks: [] }));

  it('counts the nights on the rack, and not the extra ones', () => {
    expect(grandHumbugNote(book([1, 4, 13]))).toBe('2 of 12 nights solved');
    expect(grandHumbugNote(book([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]))).toBe('Every night solved');
  });

  it.each(['', 'null', '[]', '{"solved":3}', '{"solved":[[1,"gold"],["2","star"],7]}'])('says nothing for %j', (value) => {
    expect(grandHumbugNote(saved('grand-humbug:book', value))).toBeNull();
  });
});

describe('the Tinsel Line tag', () => {
  it('counts the toys that had a ride', () => {
    expect(tinselLineNote(saved('tinsel-line:carried', '1'))).toBe('1 toy given a ride');
    expect(tinselLineNote(saved('tinsel-line:carried', '1204'))).toBe('1,204 toys given a ride');
  });

  it.each(['', '0', '-3', 'nonsense'])('says nothing for %j', (value) => {
    expect(tinselLineNote(saved('tinsel-line:carried', value))).toBeNull();
  });
});

describe('the Please Stop Sending Birds tag', () => {
  it('counts the endings', () => {
    expect(stopSendingBirdsNote(saved('stop-sending-birds:endings', '["yes","away"]'))).toBe('2 of 8 endings found');
    expect(stopSendingBirdsNote(saved('stop-sending-birds:endings', JSON.stringify(ENDINGS.map(({ id }) => id))))).toBe('Every ending found');
  });

  it.each(['', '[]', '{}', '["nonsense"]'])('says nothing for %j', (value) => {
    expect(stopSendingBirdsNote(saved('stop-sending-birds:endings', value))).toBeNull();
  });
});

describe('the Shoebox Winter tag', () => {
  it('counts what has been found out', () => {
    expect(shoeboxWinterNote(saved('shoebox-winter:found', 'pop thaw'))).toBe('2 of 24 things found out');
    expect(shoeboxWinterNote(saved('shoebox-winter:found', SHOEBOX_FINDS.map(({ id }) => id).join(' ')))).toBe('Everything found out');
  });

  it.each(['', 'nonsense', '[]'])('says nothing for %j', (value) => {
    expect(shoeboxWinterNote(saved('shoebox-winter:found', value))).toBeNull();
  });
});

describe('the Has Anybody Seen Gerald? tag', () => {
  it('counts who has been found', () => {
    expect(seenGeraldNote(saved('seen-gerald:book', '{"at":1,"nights":{"1":{"found":["klaus"],"sightings":0,"pickles":[]}}}'))).toBe('1 lost soul found');
    expect(seenGeraldNote(saved('seen-gerald:book', '{"at":1,"nights":{"1":{"found":["klaus","ida"],"sightings":0,"pickles":[]}}}'))).toBe('2 lost souls found');
  });

  it.each(['', 'nonsense', '[]', '{"nights":{}}'])('says nothing for %j', (value) => {
    expect(seenGeraldNote(saved('seen-gerald:book', value))).toBeNull();
  });
});

describe('the Knot Before Christmas tag', () => {
  const house = (hung: number, shed = 0) => saved('knot-before-christmas:house', JSON.stringify({ hung, shed }));

  it('counts the strings, then what came after', () => {
    expect(knotNote(house(3))).toBe('3 of 12 strings up');
    expect(knotNote(house(12))).toBe('The whole house is lit');
    expect(knotNote(house(12, 4))).toBe('House lit, and 4 more untangled');
  });

  it('says nothing before the first', () => {
    expect(knotNote(house(0))).toBeNull();
    expect(knotNote(() => null)).toBeNull();
  });
});

describe('the Enter, Pursued by a Goose tag', () => {
  it('counts the plays', () => {
    expect(pursuedByAGooseNote(saved('pursued-by-a-goose:roses', '{"dinner":4,"roof":10}'))).toBe('2 of 5 plays put on');
    expect(pursuedByAGooseNote(saved('pursued-by-a-goose:roses', '{"dinner":4,"star":3,"nutcracker":5,"roof":10,"goose":3}'))).toBe('Every play put on');
  });

  it.each(['', 'nonsense', '[]', '{"dinner":0}'])('says nothing for %j', (value) => {
    expect(pursuedByAGooseNote(saved('pursued-by-a-goose:roses', value))).toBeNull();
  });
});

describe('the A Partridge in a Par Three tag', () => {
  it('counts the holes, then gives the best round', () => {
    expect(parThreeNote(saved('par-three:card', '{"best":[2,0,3]}'))).toBe('2 of 12 holes played');
    expect(parThreeNote(saved('par-three:card', '{"best":[2,0,3],"round":33}'))).toBe('Best round: 33, 3 under par');
  });

  it.each(['', 'nonsense', '[]', '{"best":[0,"x",99],"round":4}'])('says nothing for %j', (value) => {
    expect(parThreeNote(saved('par-three:card', value))).toBeNull();
  });
});

describe('the Elephant in the Room tag', () => {
  it('counts what is on the shelf', () => {
    expect(elephantInTheRoomNote(saved('elephant-in-the-room:shelf', '{"shelf":["cat","elephant","cat","sofa"]}'))).toBe('2 of 42 presents brought home');
    expect(elephantInTheRoomNote(saved('elephant-in-the-room:shelf', JSON.stringify({ shelf: SHELF.map(({ id }) => id) })))).toBe('Every present brought home');
  });

  it.each(['', 'nonsense', '[]', '{"shelf":"cat"}'])('says nothing for %j', (value) => {
    expect(elephantInTheRoomNote(saved('elephant-in-the-room:shelf', value))).toBeNull();
  });
});

describe('the Not Even a Mouse tag', () => {
  it('counts the rooms', () => {
    expect(notEvenAMouseNote(saved('not-even-a-mouse:rooms', '{"attic":{"steps":24},"study":{"steps":40,"cheese":true},"moon":{"steps":3}}'))).toBe('2 of 15 rooms done');
    expect(notEvenAMouseNote(saved('not-even-a-mouse:rooms', JSON.stringify(Object.fromEntries(ROOMS.map(({ id }) => [id, { steps: 60 }])))))).toBe('Every mouse has a present');
  });

  it.each(['', 'nonsense', '[]', '{"attic":3}', '{"attic":{"steps":0}}'])('says nothing for %j', (value) => {
    expect(notEvenAMouseNote(saved('not-even-a-mouse:rooms', value))).toBeNull();
  });
});

describe('the Some Assembly Required tag', () => {
  const toys = (all: typeof TOYS, done: boolean) => JSON.stringify(Object.fromEntries(all.map(({ id, wheels }) => [id, { cams: wheels.map(() => '222222222222'), done }])));

  it('counts the toys that work', () => {
    expect(someAssemblyRequiredNote(saved('some-assembly-required:toys', toys(TOYS.slice(0, 3), true)))).toBe('3 of 10 toys working');
    expect(someAssemblyRequiredNote(saved('some-assembly-required:toys', toys(TOYS, true)))).toBe('Every toy sold');
  });

  it.each(['', 'nonsense', '{"pudding":3}', toys(TOYS, false)])('says nothing for %j', (value) => {
    expect(someAssemblyRequiredNote(saved('some-assembly-required:toys', value))).toBeNull();
  });
});

describe('the More of Gravy Than of Grave tag', () => {
  it('counts who has thawed', () => {
    expect(moreOfGravyNote(saved('more-of-gravy:book', '{"thawed":["pinch","marley","pudding"]}'))).toBe('2 of 11 hearts thawed');
  });

  it.each(['', 'nonsense', '{"thawed":3}'])('says nothing for %j', (value) => {
    expect(moreOfGravyNote(saved('more-of-gravy:book', value))).toBeNull();
  });
});

describe('the First No L tag', () => {
  it('counts the words, without the ones that are not in it', () => {
    expect(firstNoLNote(saved('first-no-l:book', '{"words":["COLD","COD","XYLOPHONE"]}'))).toBe('2 of 103 words found');
  });

  it.each(['', 'nonsense', 'null', '{"words":3}'])('says nothing for %j', (value) => {
    expect(firstNoLNote(saved('first-no-l:book', value))).toBeNull();
  });
});

describe('the Aunts Go Marching tag', () => {
  it('counts the houses, and then the waves at the reunion', () => {
    expect(auntsGoMarchingNote(saved('aunts-go-marching:plans', '{"held":{"hall":3,"igloo":2}}'))).toBe('1 of 8 houses held');
    expect(auntsGoMarchingNote(saved('aunts-go-marching:plans', '{"held":{"hall":3},"reunion":14}'))).toBe('14 waves at the reunion');
  });

  it.each(['', 'nonsense', 'null', '{"held":3}'])('says nothing for %j', (value) => {
    expect(auntsGoMarchingNote(saved('aunts-go-marching:plans', value))).toBeNull();
  });
});

describe('the Ding Dong Merrily on High Score tag', () => {
  it('gives the best score', () => {
    expect(merrilyOnHighNote(saved('merrily-on-high:tower', '{"best":123450}'))).toBe('Best score 123,450');
  });

  it.each(['', 'nonsense', 'null', '{"best":-3}'])('says nothing for %j', (value) => {
    expect(merrilyOnHighNote(saved('merrily-on-high:tower', value))).toBeNull();
  });
});

describe('the Do You Hear What I Hear? tag', () => {
  it('counts the voices at midnight', () => {
    expect(doYouHearNote(saved('do-you-hear:best', '9'))).toBe('9 of 13 singing at midnight');
  });

  it.each(['', 'nonsense', '0', '-2', '14', '2.5'])('says nothing for %j', (value) => {
    expect(doYouHearNote(saved('do-you-hear:best', value))).toBeNull();
  });
});

describe('the You Better Watch Out tag', () => {
  const read = (value: unknown) => watchOutNote(saved('watch-out:record', JSON.stringify(value)));
  const pass = { minors: 2, seconds: 60 };
  it('says how far the lessons have got', () => {
    expect(read({ passed: { off: pass, low: pass } })).toBe('2 of 7 lessons passed');
    expect(read({ passed: { test: pass } })).toBe('Full licence holder');
    expect(read({ drops: 1 })).toBe('1 chimney on one drive');
  });

  it.each([null, 7, {}, { passed: { off: { minors: -1, seconds: 2 }, nonsense: pass } }, { drops: 'x' }])('says nothing for %j', (value) => {
    expect(read(value)).toBeNull();
  });
});

describe('the While Shepherds Washed Their Socks tag', () => {
  const read = (value: unknown) => socksByNightNote(saved('socks-by-night:book', JSON.stringify(value)));
  it('counts flocks, then socks', () => {
    expect(read({ pages: [{ best: 20, sock: true }, { best: null, sock: false }, { best: 31.5, sock: false }] })).toBe('2 of 12 flocks in the fold');
    expect(read({ pages: [{ best: null, sock: true }] })).toBe('1 odd sock found');
    expect(read({ pages: Array.from({ length: 12 }, () => ({ best: 20, sock: true })) })).toBe('Every sheep and every sock');
  });
  it.each([null, 7, {}, { pages: 'x' }, { pages: [null, { best: -4, sock: 'yes' }] }])('says nothing for %j', (value) => {
    expect(read(value)).toBeNull();
  });
});

describe('the God Rest Ye Itchy Gentlemen tag', () => {
  const read = (value: unknown) => itchyGentlemenNote(saved('itchy-gentlemen:book', JSON.stringify(value)));
  it('counts jumpers, then cousins', () => {
    expect(read({ done: { albert: 0 } })).toBe('1 of 12 in a jumper');
    expect(read({ done: { albert: 0, moth: 3, nobody: 1 } })).toBe('2 of 12 in jumpers');
    expect(read({ cousins: 1 })).toBe('1 cousin kept warm');
    expect(read({ done: Object.fromEntries(GENTS.map(({ id }) => [id, 0])) })).toBe('Everybody itches');
  });
  it.each([null, 7, {}, { done: 'x' }, { done: { albert: -1 }, cousins: 0.5 }])('says nothing for %j', (value) => {
    expect(read(value)).toBeNull();
  });
});

describe('the Yonder Peasant, Who Is He? tag', () => {
  const read = (value: unknown) => yonderPeasantNote(saved('yonder-peasant:tape', JSON.stringify(value)));
  it('says how the story is going, then the best there has been', () => {
    const state = { at: 'hall', held: [], gone: [], flags: ['told'], points: ['told'], seen: ['solar', 'hall'], turns: 2 };
    expect(read({ state })).toBe('3 out of 100 so far');
    expect(read({ state, best: 76 })).toBe('Best score 76 out of 100');
    expect(read({ best: 100 })).toBe('The Best Page in the Book');
  });
  it.each([null, 7, {}, { best: 'x' }, { state: { at: 'nowhere', turns: 3 } }])('says nothing for %j', (value) => expect(read(value)).toBeNull());
});

describe('the Hark! The Herald Angels Swing tag', () => {
  const read = (value: unknown) => heraldAngelsSwingNote(saved('herald-angels-swing:book', JSON.stringify(value)));
  it('counts the numbers that swing', () => {
    expect(read({ best: { clap: { points: 40, halo: false } } })).toBe('Toes have been tapped');
    expect(read({ best: { clap: { points: 91, halo: false }, hush: { points: 100, halo: true }, echo: { points: 60 } } })).toBe('2 of 8 swinging');
    expect(read({ late: 31 })).toBe('31 kept in time after hours');
  });
  it.each([null, 7, {}, { best: 3 }, { best: { clap: { points: 'x' } } }, { late: -2 }])('says nothing for %j', (value) => expect(read(value)).toBeNull());
});

describe('the I Wished It Could Be Christmas Every Day tag', () => {
  const read = (value: unknown) => everyDayNote(saved('every-day:diary', JSON.stringify(value)));
  it('says how the best Christmas went', () => {
    expect(read({ count: 1 })).toBe('Christmas number 1');
    expect(read({ count: 4, album: [{ count: 1, wrong: ['teeth', 'pym'], daft: ['missing'] }] })).toBe('Christmas number 4');
    expect(read({ count: 4, album: [{ count: 1, wrong: ['teeth', 'tree', 'pym'], daft: [] }] })).toBe('5 of 7 put right in one day');
    expect(read({ count: 20, out: 14 })).toBe('Boxing Day, after 14 Christmases');
  });
  it.each([null, 7, {}, { count: 'x' }, { count: -1 }, { out: 3 }])('says nothing for %j', (value) => expect(read(value)).toBeNull());
});

describe('the Snow on Snow on Snow tag', () => {
  const read = (value: unknown) => snowOnSnowNote(saved('snow-on-snow:winter', JSON.stringify(value)));
  it('says how deep it has been', () => {
    expect(read({ total: 1, taps: 1 })).toBe('1 snowflake so far');
    expect(read({ total: 1e9, highest: 12 })).toBe('Snowed over the church spire');
    expect(read({ total: 5, number: 4, highest: 24 })).toBe('Snowed over the Moon');
    expect(read({ total: 5, highest: 30, ended: { time: 3300, number: 5, taps: 9 } })).toBe('As deep as it goes, in 55 minutes');
  });
  it.each([null, 7, {}, { total: 'x' }, { at: 5 }, { total: -1 }])('says nothing for %j', (value) => expect(read(value)).toBeNull());
});

describe('the Wreck the Halls tag', () => {
  const read = (value: unknown) => wreckTheHallsNote(saved('wreck-the-halls:claims', JSON.stringify(value)));
  it('says what it all came to', () => {
    expect(read({ total: 662, claims: 1, halls: { front: { paws: 2, ruin: 662, mischief: ['dear'] } } })).toBe('£662 of damage so far');
    expect(read({ total: 1234567, claims: 20, halls: { last: { paws: 1, ruin: 5000, mischief: [] } } })).toBe('Settled at last, after £1,234,567 of damage');
  });
  it.each([null, 7, {}, { total: 'x' }, { total: -4 }, { halls: 3 }])('says nothing for %j', (value) => expect(read(value)).toBeNull());
});

describe('the Ten Lords A-Leaping tag', () => {
  const read = (value: unknown) => lordsALeapingNote(saved('lords-a-leaping:minutes', JSON.stringify(value)));
  it('counts what they’ve concluded', () => {
    expect(read({ dishes: { partridge: { in: 1, best: 1, fewest: 0 } } })).toBe('1 conclusion reached');
    expect(read({ dishes: { partridge: { in: 1023, best: 10, fewest: 1 }, doves: { in: 6, best: 2, fewest: 0 } } })).toBe('12 conclusions reached');
  });
  it.each([null, 7, {}, { dishes: 'x' }, { dishes: { partridge: { in: -3 } } }])('says nothing for %j', (value) => expect(read(value)).toBeNull());
});

describe('the Going, Going, Gold tag', () => {
  const ids = ['camel', 'star', 'gold', 'incense', 'myrrh', 'stable'];
  const read = (many: number, best = 0) => goingGoldNote(saved('going-gold:book', JSON.stringify({ sales: Object.fromEntries(ids.slice(0, many).map((id) => [id, 3])), notes: [], best })));
  it('says what you got last, then the most you kept', () => expect([read(0), read(1), read(4), read(6), read(6, 31)]).toEqual([null, 'Got: a camel', 'Got: frankincense', 'You got everything you came for', '31 left in the purse, at best']));
  it.each(['', 'null', '7', '{"sales":{"star":4}}'])('says nothing for %j', (value) => expect(goingGoldNote(saved('going-gold:book', value))).toBeNull());
});

describe('the We Three Kings tag', () => {
  const ids = ['dec-25', 'dec-26', 'dec-27', 'dec-28', 'dec-29', 'dec-30', 'dec-31', 'jan-1', 'jan-2', 'jan-3', 'jan-4', 'jan-5'];
  const read = (many: number) => weThreeKingsNote(saved('we-three-kings:tin', JSON.stringify(Object.fromEntries(ids.slice(0, many).map((id) => [id, { matches: 10, fair: false }])))));
  it('counts the nights, then the matches', () => expect([0, 1, 5, 12].map(read)).toEqual([null, '1 night of cards with Gran', '5 nights of cards with Gran', 'All twelve nights, and 120 matches']));
  it.each(['', 'null', '7', '{"dec-26":{}}'])('says nothing for %j', (value) => expect(weThreeKingsNote(saved('we-three-kings:tin', value))).toBeNull());
});

describe('the Three Ships tag', () => {
  const read = (value: unknown) => threeShipsNote(saved('three-ships:log', JSON.stringify(value)));
  const hours = ['four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'];
  const done = (many: number) => Object.fromEntries(hours.slice(0, many).map((id) => [id, { clean: false, nears: 0 }]));
  it('says which hour it is, then the best morning', () => {
    expect(read({ done: done(2), best: 0 })).toBe('On watch at six o’clock');
    expect(read({ done: done(8), best: 0 })).toBe('Everybody in, in the morning');
    expect(read({ done: done(8), best: 41 })).toBe('41 ships in one morning');
  });
  it.each([null, 7, {}, { done: 'x' }, { done: { five: {} } }])('says nothing for %j', (value) => expect(read(value)).toBeNull());
});

describe('the Everybody In tag', () => {
  const album = (many: number, shut: readonly string[] = []) => saved('everybody-in:album', JSON.stringify(Object.fromEntries(PICTURES.slice(0, many).map((picture, i) => {
    const places = solve(picture)[0]!;
    return [picture.year, { places: places.includes(null) ? put(places, 'jean', places.indexOf(null)) : places, shut: i ? [] : shut }];
  }))));

  it('says which year it is, then how they came out', () => {
    expect(everybodyInNote(album(2))).toBe('You’re up to 1976');
    expect(everybodyInNote(album(8, ['nan']))).toBe('The album’s full, and 7 of 8 came out well');
    expect(everybodyInNote(album(8))).toBe('Everybody in, in all eight');
  });

  it.each(['', 'null', '[]', '{"1956":7}'])('says nothing for %j', (value) => {
    expect(everybodyInNote(saved('everybody-in:album', value))).toBeNull();
  });
});

describe('the Tin Omens tag', () => {
  const book = (changes: object) => saved('tin-omens:almanac', JSON.stringify(changes));

  it('says how far the year is told, then how many omens there are to see', () => {
    expect(tinOmensNote(book({ kept: ['key', 'heart'] }))).toBe('Told as far as February');
    expect(tinOmensNote(book({ kept: [], found: ['key', 'heart', 'cat'], years: 1 }))).toBe('A year told, and 3 of 24 omens seen');
    expect(tinOmensNote(book({ found: Object.keys(OMENS) }))).toBe('All 24 omens seen');
  });

  it.each(['', 'null', '[]', '{"kept":["cat"]}', '{"kept":7}'])('says nothing for %j', (value) => {
    expect(tinOmensNote(saved('tin-omens:almanac', value))).toBeNull();
  });
});

describe('the Second Hand tag', () => {
  const clock = (best: number[], late = 0) => saved('second-hand:clock', JSON.stringify({ best, late }));

  it('counts the new years, then the seconds after them', () => {
    expect(secondHandNote(clock([5, 9]))).toBe('2 of 6 new years let in');
    expect(secondHandNote(clock([10, 10, 10, 10, 10, 10]))).toBe('Every new year let in');
    expect(secondHandNote(clock([10, 10, 10, 10, 10, 10], 24))).toBe('24 seconds after hours');
  });

  it.each(['', 'null', '[]', '{"best":[4]}'])('says nothing for %j', (value) => {
    expect(secondHandNote(saved('second-hand:clock', value))).toBeNull();
  });
});

describe('the They Grow Up So Fast note', () => {
  const read = (value: unknown) => growUpSoFastNote(saved('grow-up-so-fast:shelf', JSON.stringify(value)));
  it('counts the years', () => {
    expect(read([{ year: 2027, ending: 'leap' }])).toBe('One year brought up');
    expect(read([{ year: 2027, ending: 'leap' }, { year: 2028, ending: 'leap' }, { year: 2029, ending: 'flew' }])).toBe('3 years brought up, 2 of 16 kinds');
  });
  it.each([null, 7, {}, [], [{ year: 'x', ending: 'leap' }]])('says nothing for %j', (value) => expect(read(value)).toBeNull());
});

describe('the Should Auld Acquaintance note', () => {
  const read = (value: unknown) => auldAcquaintanceNote(saved('auld-acquaintance:book', JSON.stringify(value)));
  it('counts the names, then the best run of them', () => {
    expect(read({ been: 1, known: ['moira', 'colin'] })).toBe('You can name 2 of 4');
    expect(read({ been: 6, known: ['moira'], ended: true })).toBe('You can name 1 of 19');
    expect(read({ been: 6, ended: true, streak: 12 })).toBe('12 names in all');
  });
  it.each([null, 7, {}, { known: ['moira'] }, { been: 'x' }])('says nothing for %j', (value) => expect(read(value)).toBeNull());
});

describe('the New Year’s Resolution note', () => {
  const read = (value: unknown) => newYearsResolutionNote(saved('new-years-resolution:diary', JSON.stringify(value)));
  it('counts the ones that were made out', () => expect(read({ best: { cat: 3, dog: 1, tv: 0 } })).toBe('2 of 36 made out'));
  it.each([null, 7, {}, { best: { cat: 0 } }, { best: { nobody: 3 } }])('says nothing for %j', (value) => expect(read(value)).toBeNull());
});

describe('the Driving Home tag', () => {
  const read = (value: unknown) => drivingHomeNote(saved('driving-home:done', JSON.stringify(value)));
  it('counts the boots, then the strangers', () => {
    expect(read({ jobs: [3, 0] })).toBe('2 of 9 boots packed');
    expect(read({ strangers: 2 })).toBe('2 strangers seen off');
  });
  it('says nothing before the first', () => expect(read({ jobs: [] })).toBeNull());
});

describe('the Fishful tag', () => {
  const read = (value: unknown) => fishfulNote(saved('fishful:choir', JSON.stringify(value)));
  it('counts the choir', () => expect(read({ choir: ['minnie', 'iris', 'nobody'] })).toBe('2 of 16 in the choir'));
  it('says nothing before the first', () => expect(read({ choir: [], heard: ['minnie'] })).toBeNull());
});

describe('the We Won’t Go tag', () => {
  const read = (value: unknown) => doorstepTag(saved('until-we-get-some:nights', JSON.stringify(value)));
  it('counts the nights', () => expect(read({ nights: [7, 1, 0] })).toBe('2 of 6 nights seen off'));
  it('says nothing before the first', () => expect(read({ nights: [0] })).toBeNull());
});

describe('the Fa La La tag', () => {
  const read = (value: unknown) => lostInTranslationNote(saved('lost-in-translation:notebook', JSON.stringify(value)));
  const heard = ['hey', 'nonny', 'fa', 'nowell'];
  it('counts words heard, then words understood', () => {
    expect(read({ heard: ['nonny'] })).toBe('1 word heard, and none understood');
    expect(read({ heard, under: { hey: 'nonny' } })).toBe('4 words heard, and none understood');
    expect(read({ heard, under: Object.fromEntries(heard.map((word) => [word, word])) })).toBe('4 of 19 words worked out');
    const all = ['hey', 'nonny', 'fa', 'nowell', 'ding', 'dong', 'pan', 'pat', 'tra', 'ho', 'la', 'fum', 'wassail', 'lully', 'lullay', 'gloria', 'hosanna', 'in', 'excelsis'];
    const under = Object.fromEntries(all.map((word) => [word, word]));
    expect(read({ heard: all, under })).toBe('All 19 words worked out');
    expect(read({ heard: all, under, dined: true })).toBe('Fluent, and stayed for dinner');
  });
  it.each([null, 7, {}, { heard: 'hey' }, { heard: ['english'] }])('says nothing for %j', (value) => expect(read(value)).toBeNull());
});

describe('the Holly v. Ivy tag', () => {
  const read = (value: unknown) => hollyVIvyNote(saved('holly-v-ivy:record', JSON.stringify(value)));
  it('counts hearings, and then says how it ended', () => {
    expect(read({ won: 3 })).toBe('3 of 6 hearings won');
    expect(read({ won: 6 })).toBe('6 of 6 hearings won');
    expect(read({ won: 6, verdict: 'share' })).toBe('The ivy’s in the carol');
  });
  it.each([null, 7, {}, { won: 0 }, { verdict: 'take' }])('says nothing for %j', (value) => expect(read(value)).toBeNull());
});

describe('the City Council tag', () => {
  const read = (value: unknown) => cityCouncilNote(saved('city-council:drawer', JSON.stringify(value)));
  it('says there’s one started, and then how they’ve gone', () => {
    expect(read({ seed: 3, moves: [{ do: 'refuse', card: 0 }] })).toBe('A town on the drawing board');
    expect(read({ built: 1, best: 212 })).toBe('One city built, with 212 approval');
    expect(read({ built: 3, best: 240 })).toBe('3 cities built, with 240 approval at best');
  });
  it.each([null, 7, {}, { best: 200 }, { moves: 'shed' }])('says nothing for %j', (value) => expect(read(value)).toBeNull());
});

describe('the Mid-Printer tag', () => {
  const read = (value: unknown) => midPrinterNote(saved('mid-printer:kept', JSON.stringify(value)));
  it('counts sheets, and then other people’s printers', () => {
    expect(read({ job: 3 })).toBe('3 of 8 sheets printed');
    expect(read({ job: 8, done: true })).toBe('Every sheet printed');
    expect(read({ job: 8, done: true, fixed: 1 })).toBe('1 printer mended for other people');
    expect(read({ job: 2, done: true, fixed: 12 })).toBe('12 printers mended for other people');
  });
  it.each([null, 7, {}, { job: 0 }, { job: 'three' }])('says nothing for %j', (value) => expect(read(value)).toBeNull());
});

describe('the Away in a Mangle tag', () => {
  const read = (value: unknown) => inAMangleNote(saved('in-a-mangle:tickets', JSON.stringify(value)));
  it('counts what’s folded, and how neatly', () => {
    expect(read({ folds: { pym: 1 } })).toBe('1 of 20 folded');
    const best = { pym: 1, ships: 1, ear: 1, sky: 1, reunion: 2, ant: 2, house: 2, deer: 2, pudding: 2, mouse: 2, scarf: 2, shed: 2, quarrel: 3, geese: 3, hush: 2, mother: 3, soot: 3, kittens: 3, rudolph: 4, cot: 3 };
    expect(read({ folds: best })).toBe('All 20 folded, and not a crease wasted');
    expect(read({ folds: { ...best, ant: 5 } })).toBe('All 20 folded, 19 as neatly as can be');
  });
  it.each([null, 7, {}, { folds: 'x' }, { folds: { pym: -1 } }])('says nothing for %j', (value) => expect(read(value)).toBeNull());
});

describe('the Mince Field tag', () => {
  const read = (value: unknown) => minceFieldNote(saved('mince-field:kept', JSON.stringify(value)));
  it('counts the fields on the way up, and then the others', () => {
    const here = { size: null, seed: 1, open: [], holly: [], bangs: [] };
    expect(read({ stop: 0 })).toBeNull();
    expect(read({ stop: 0, here })).toBe('0 of 10 fields crossed');
    expect(read({ stop: 4 })).toBe('4 of 10 fields crossed');
    expect(read({ stop: 10, done: true })).toBe('All the way up to Mrs Pargeter’s');
    expect(read({ stop: 10, done: true, crossed: 1 })).toBe('1 other field crossed');
    expect(read({ stop: 2, done: true, crossed: 3 })).toBe('3 other fields crossed');
  });
});

describe('the Cross Words tag', () => {
  const read = (value: unknown) => crossWordsNote(saved('cross-words:kept', JSON.stringify(value)));
  it('counts the ones at dinner, and then all of them', () => {
    expect(read({ stop: 0 })).toBeNull();
    expect(read({ stop: 3 })).toBe('3 of 5 crosswords done');
    expect(read({ stop: 5, done: true })).toBe('All 5 crosswords done');
    expect(read({ stop: 1, done: true, more: 4 })).toBe('9 crosswords done');
  });
});

describe('the coal pit tag', () => {
  const read = (value: unknown) => coalOutsideNote(saved('coal-outside:pit', JSON.stringify(value)));
  it('counts what’s in the museum, or the coal', () => {
    expect(read({ seed: 1, trips: 1, heap: 1 })).toBe('1 lump of coal up');
    expect(read({ seed: 1, trips: 3, heap: 9, found: ['tape', 'pie', 'pie', 'nothing'] })).toBe('2 of 36 things in the museum');
  });
  it.each([null, 7, {}, { seed: 'x' }, { seed: 1, trips: 0 }])('says nothing for %j', (value) => expect(read(value)).toBeNull());
});

describe('the Let Us Draw Him tag', () => {
  const read = (value: unknown) => drawHimNote(saved('let-us-draw-him:files', JSON.stringify(value)));
  const kinds = ['face', 'hand', 'coat', 'boot', 'beast', 'ride', 'wish'];
  const made = (number: number, many: number) => ({ number, telling: 0, free: false, drawings: Object.fromEntries(kinds.slice(0, many).map((kind) => [kind, '00AAAA'])) });
  it('says how many witnesses there have been, then how many cases', () => {
    expect(read(null)).toBeNull();
    expect(read({ open: made(1, 0), closed: [] })).toBeNull();
    expect(read({ open: made(1, 2), closed: [] })).toBe('2 of 6 witnesses seen, and he’s still out there');
    expect(read({ open: made(1, 6), closed: [] })).toContain('at the station');
    expect(read({ open: { ...made(1, 6), free: true }, closed: [] })).toBe('He’s away, and there’s one page left');
    expect(read({ open: null, closed: [made(1, 7)] })).toBe('1 case closed. He looked exactly like that');
    expect(read({ open: null, closed: [made(8, 7)] })).toBe('8 cases closed. He looked exactly like that');
  });
});
