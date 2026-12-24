import { apart, both, climbsSlowly, downFor, drops, jumps, MOMENTS, neverEmpty, onlyDuring, pops, rises, shuts, sinksSlowly, upFor, whileDown, wrap, type Link, type Motion, type Verdict } from './machine';
import type { FigureId, SceneryId } from './figures';
import type { TuneId } from './tunes';

export interface Part extends Link {
  readonly name: string;
  readonly figure: FigureId;
  /** Where it stands on the stage, from the left of the box. */
  readonly x: number;
}

export interface Wheel {
  /** What it is called on the bench. */
  readonly name: string;
  readonly x: number;
  /** How big the cam is drawn in the box. */
  readonly size: number;
  /** It goes round twice for one turn of the handle. */
  readonly fast?: boolean;
}

export interface Wish {
  readonly say: string;
  readonly clue: string;
  readonly check: (m: readonly Motion[]) => Verdict;
}

export interface Toy {
  readonly id: string;
  readonly name: string;
  readonly from: string;
  readonly letter: string;
  readonly thanks: string;
  readonly wheels: readonly Wheel[];
  readonly parts: readonly Part[];
  readonly wishes: readonly Wish[];
  readonly scenery: SceneryId;
  readonly paint: string;
  readonly tune: TuneId;
}

const no: Verdict = { ok: false, wrong: [] };

export const TOYS: readonly Toy[] = [
  {
    id: 'pudding',
    name: 'Robin in a pudding',
    from: 'Mrs Peabody, Little Wickering',
    letter: 'I would like a robin that lives in a Christmas pudding. My late husband always said there was one in there, and I should like him to have been right.',
    thanks: 'It gave me quite a turn. Then I gave it one.',
    wheels: [{ name: 'Robin', x: 270, size: 82 }],
    parts: [{ name: 'the robin', figure: 'robin', cam: 0, x: 340 }],
    wishes: [
      { say: 'The robin pops up twice in each turn.', clue: 'Pull the rim out in two places, and push it in between them. The follower rides on the rim, so out means up.', check: ([robin]) => pops(robin!, 2) },
      { say: 'The lid shuts in between.', clue: 'Somewhere between the two bumps, push the rim right in to the smallest ring.', check: ([robin]) => shuts(robin!) },
    ],
    scenery: 'pudding',
    paint: '#b63a2e',
    tune: 'wish',
  },
  {
    id: 'seesaw',
    name: 'A fair go on the see-saw',
    from: 'A goose, by the pond',
    letter: 'A see-saw, with myself on one end and a mouse on the other. We have talked it over, and we both think I should be the one who is up. The mouse may have two goes, as it is Christmas.',
    thanks: 'Very fair. The mouse agrees, or it had better.',
    wheels: [{ name: 'See-saw', x: 270, size: 82 }],
    parts: [
      { name: 'the mouse', figure: 'seesawMouse', cam: 0, x: 190 },
      { name: 'the goose', figure: 'seesawGoose', cam: 0, flip: true, x: 490 },
    ],
    wishes: [
      { say: 'The mouse gets two goes at being up.', clue: 'The cam lifts the mouse’s end. Two bumps, two goes.', check: ([mouse]) => pops(mouse!, 2) },
      { say: 'The goose is up for at least seven hours of the twelve.', clue: 'The goose is up whenever the rim is in. Keep both bumps narrow, one or two notches each.', check: ([, goose]) => upFor(goose!, 7) },
      { say: 'At least once, the mouse comes down with a bump.', clue: 'Put a notch that is right out just before one that is right in.', check: ([mouse]) => drops(mouse!) },
    ],
    scenery: 'pond',
    paint: '#2f7a78',
    tune: 'tannenbaum',
  },
  {
    id: 'chimney',
    name: 'Too many mince pies',
    from: 'The chimney sweeps of Soot Lane',
    letter: 'Father Christmas getting out of a chimney, after ninety million mince pies. It’s our experience that this takes him a long time, and then it all goes wrong at once. There’s a cat on the roof. She has seen this before.',
    thanks: 'We’ve put it in the window. He has asked us to take it out of the window.',
    wheels: [{ name: 'Father Christmas', x: 160, size: 82 }, { name: 'Cat', x: 370, size: 82 }],
    parts: [
      { name: 'Father Christmas', figure: 'father', cam: 0, x: 215 },
      { name: 'the cat', figure: 'cat', cam: 1, x: 455 },
    ],
    wishes: [
      { say: 'He climbs from the bottom to the top slowly.', clue: 'Go out by no more than one ring from each notch to the next: 0, 1, 2, 3, 4.', check: ([father]) => climbsSlowly(father!) },
      { say: 'Then he drops all the way back at once.', clue: 'The notch after the highest one should be right in.', check: ([father]) => drops(father!) },
      { say: 'The cat pops up to look, but only when he’s down.', clue: 'Look at which hours his cam is in, and pull the cat’s out for only those.', check: ([father, cat]) => both(pops(cat!, 1), whileDown(cat!, father!, 1.4)) },
    ],
    scenery: 'roof',
    paint: '#28527a',
    tune: 'nowell',
  },
  {
    id: 'baker',
    name: 'Who has had the pies?',
    from: 'Bernard, of Bernard’s Bakery',
    letter: 'Every year the pies go missing, and every year I turn round and there’s nobody there. Make me a toy of it, so that I can work out how it’s done.',
    thanks: 'I’ve watched it for an hour now and I still can’t see how it’s done.',
    wheels: [{ name: 'Baker', x: 160, size: 82 }, { name: 'Goose', x: 370, size: 82 }],
    parts: [
      { name: 'the baker', figure: 'baker', cam: 0, x: 190 },
      { name: 'the goose', figure: 'thief', cam: 1, x: 440 },
    ],
    wishes: [
      { say: 'The baker turns round to look three times.', clue: 'Three bumps in twelve hours is one every four.', check: ([baker]) => pops(baker!, 3) },
      { say: 'The goose comes up for a pie three times.', clue: 'The goose needs three bumps as well.', check: ([, goose]) => pops(goose!, 3) },
      { say: 'She is never up while he’s looking.', clue: 'Two hours out and two hours in for him, and the other way about for her.', check: ([baker, goose]) => (rises(baker!).length && rises(goose!).length ? apart(baker!, goose!) : no) },
    ],
    scenery: 'bakery',
    paint: '#d08b2c',
    tune: 'dulci',
  },
  {
    id: 'choir',
    name: 'Three singers, one lung',
    from: 'The vicar, St Agnes under the Hill',
    letter: 'Our choir is down to three, and they’ve agreed to take it in turns. They all work off the one cam, I’m afraid, since that’s what the parish can afford. The dog was not invited.',
    thanks: 'The dog has been given a solo. There were letters.',
    wheels: [{ name: 'All three singers', x: 178, size: 62 }, { name: 'Dog', x: 420, size: 62 }],
    parts: [
      { name: 'the tall singer', figure: 'tenor', cam: 0, ahead: 9, x: 120 },
      { name: 'the middle singer', figure: 'alto', cam: 0, x: 232 },
      { name: 'the small singer', figure: 'treble', cam: 0, ahead: 3, x: 344 },
      { name: 'the dog', figure: 'dog', cam: 1, x: 510 },
    ],
    wishes: [
      { say: 'The singers sing one at a time, each once in a turn.', clue: 'Each singer’s roller is a quarter of the way round from the next, so they are three hours apart. Make one bump, three notches wide or less, and push the rest right in.', check: ([a, b, c]) => both(pops(b!, 1), apart(a!, b!, c!)) },
      { say: 'The dog only howls when all three have stopped.', clue: 'The three of them take nine hours. Watch the handle’s dial for the three when nobody sings.', check: ([a, b, c, dog]) => both(pops(dog!, 1), apart(a!, dog!), apart(b!, dog!), apart(c!, dog!)) },
      { say: 'There’s never a silence.', clue: 'Make the singers’ bump exactly three notches wide, and the dog’s as well.', check: (all) => neverEmpty(...all) },
    ],
    scenery: 'church',
    paint: '#7a3550',
    tune: 'silent',
  },
  {
    id: 'grandad',
    name: 'Grandad after lunch',
    from: 'Everybody at number 12',
    letter: 'Please make our Grandad, who isn’t asleep, he’s only resting his eyes. Our dog Biscuit is very fond of him. She’s very fond of his sausages, too.',
    thanks: 'He says it’s nothing like him. He said it with his eyes shut.',
    wheels: [{ name: 'Grandad', x: 160, size: 82 }, { name: 'Biscuit', x: 370, size: 82 }],
    parts: [
      { name: 'Grandad', figure: 'grandad', cam: 0, x: 200 },
      { name: 'Biscuit', figure: 'biscuit', cam: 1, x: 456 },
    ],
    wishes: [
      { say: 'Grandad nods off slowly.', clue: 'In by one ring at a time: 4, 3, 2, 1, 0.', check: ([grandad]) => sinksSlowly(grandad!) },
      { say: 'He wakes up with a start.', clue: 'Straight from right in to right out, in one notch.', check: ([grandad]) => jumps(grandad!) },
      { say: 'Biscuit goes for a sausage twice, and he never sees her.', clue: 'He has to be down long enough for two bumps. Let him sleep in, and make hers one notch wide.', check: ([grandad, dog]) => both(pops(dog!, 2), whileDown(dog!, grandad!, 2.1)) },
    ],
    scenery: 'parlour',
    paint: '#4b6b3c',
    tune: 'greensleeves',
  },
  {
    id: 'band',
    name: 'The very small band',
    from: 'The people downstairs',
    letter: 'A bear with a drum and a cat with cymbals. The bear’s left paw goes round twice as fast as anything else, so whatever you cut there you get twice. It’s for the people upstairs.',
    thanks: 'They have moved out. Merry Christmas.',
    wheels: [{ name: 'Left paw', x: 115, size: 68, fast: true }, { name: 'Right paw', x: 270, size: 68 }, { name: 'Cat', x: 425, size: 68 }],
    parts: [
      { name: 'the left paw', figure: 'leftPaw', cam: 0, x: 215 },
      { name: 'the right paw', figure: 'rightPaw', cam: 1, x: 215 },
      { name: 'the cat', figure: 'cymbals', cam: 2, x: 480 },
    ],
    wishes: [
      { say: 'The left paw goes up four times in a turn.', clue: 'Its wheel goes round twice, so two bumps are enough.', check: ([left]) => pops(left!, 4) },
      { say: 'The right paw goes up twice, never with the left.', clue: 'Make every bump as narrow as it goes, then put the right paw’s in the hours when the left is down.', check: ([left, right]) => both(pops(right!, 2), apart(left!, right!)) },
      { say: 'The cat opens the cymbals once, and only with the right paw.', clue: 'One of the right paw’s bumps, copied to the same hour on the cat’s cam.', check: ([, right, cat]) => both(pops(cat!, 1), onlyDuring(cat!, right!)) },
    ],
    scenery: 'bandstand',
    paint: '#c0523a',
    tune: 'wish',
  },
  {
    id: 'star',
    name: 'Follow that star',
    from: 'Three camels, on the way',
    letter: 'We’ve been following a star for some weeks, and it would help to have a model. Two cams on this one. One sends it up and down, and the other takes it from side to side. We’re not mechanical. We’re camels.',
    thanks: 'So that’s how it works. We’ve been walking round in a circle.',
    wheels: [{ name: 'Up and down', x: 160, size: 82 }, { name: 'Side to side', x: 370, size: 82 }],
    parts: [
      { name: 'the star’s height', figure: 'star', cam: 0, x: 340 },
      { name: 'the star’s way across', figure: 'starAcross', cam: 1, x: 340 },
    ],
    wishes: [
      { say: 'The star comes up once, on the left, and goes down on the right.', clue: 'Side to side: right in is the left, and right out is the right. Keep it in while the star comes up, and out while it goes down.', check: ([up, across]) => acrossTheSky(up!, across!) },
      { say: 'It’s highest over the stable, in the middle.', clue: 'At the hour when up and down is right out, side to side should be on the middle ring.', check: ([up, across]) => highestInTheMiddle(up!, across!) },
      { say: 'It goes back behind the hills, where nobody sees.', clue: 'Keep up and down right in for every hour that side to side is on its way back in.', check: ([up, across]) => backUnseen(up!, across!) },
    ],
    scenery: 'desert',
    paint: '#5a4a86',
    tune: 'nowell',
  },
  {
    id: 'reindeer',
    name: 'Four reindeer, one good idea',
    from: 'The stables, North Pole',
    letter: 'Take-off practice. Brenda, then Keith, then Moss, then Little Derek, one after another. There’s one cam for all four of them. Derek is on a rocker, so he does everything the wrong way up. He’s doing his best.',
    thanks: 'Keith cried. Derek has asked to go again.',
    wheels: [{ name: 'All four reindeer', x: 270, size: 70 }],
    parts: [
      { name: 'Little Derek', figure: 'derek', cam: 0, flip: true, x: 104 },
      { name: 'Moss', figure: 'moss', cam: 0, ahead: 9, x: 250 },
      { name: 'Keith', figure: 'keith', cam: 0, x: 402 },
      { name: 'Brenda', figure: 'brenda', cam: 0, ahead: 3, x: 562 },
    ],
    wishes: [
      { say: 'Every reindeer jumps once in a turn.', clue: 'Derek jumps when the rim goes in and the others when it goes out, so the cam needs one bump and one dip.', check: (all) => all.every((m) => pops(m, 1).ok) ? { ok: true, wrong: [] } : no },
      { say: 'Never two in the air together.', clue: 'When nobody should be jumping, stay on the middle ring. That’s halfway for everybody, Derek included.', check: (all) => (all.some((m) => rises(m).length) ? apart(...all) : no) },
      { say: 'Brenda, Keith, Moss, and then Derek.', clue: 'Derek goes three hours after Moss, and Moss three hours after Keith. So put the dip straight across from the bump.', check: (all) => inOrder([all[3]!, all[2]!, all[1]!, all[0]!]) },
    ],
    scenery: 'runway',
    paint: '#3d6d8f',
    tune: 'tannenbaum',
  },
  {
    id: 'clock',
    name: 'The town clock',
    from: 'The Mayor, in full regalia',
    letter: 'The clock on our town hall has a cuckoo, a bear with a hammer and, at my own suggestion, me. The doors are on a rocker, so the cam holds them shut. Nothing about last year is to be mentioned. The cuckoo has a new beak.',
    thanks: 'Magnificent. The hat is exactly right. I’ve declared a holiday, and there was one already.',
    wheels: [{ name: 'Doors', x: 108, size: 52 }, { name: 'Cuckoo', x: 226, size: 52 }, { name: 'Bear', x: 344, size: 52 }, { name: 'Mayor', x: 462, size: 52 }],
    parts: [
      { name: 'the doors', figure: 'doors', cam: 0, flip: true, x: 330 },
      { name: 'the cuckoo', figure: 'cuckoo', cam: 1, x: 330 },
      { name: 'the bear', figure: 'hammer', cam: 2, x: 480 },
      { name: 'the Mayor', figure: 'mayor', cam: 3, x: 130 },
    ],
    wishes: [
      { say: 'The cuckoo comes out once, and only when the doors are open.', clue: 'The doors open when their cam is in. Open them an hour early, and shut them an hour late.', check: ([doors, cuckoo]) => both(pops(cuckoo!, 1), onlyDuring(cuckoo!, doors!)) },
      { say: 'The bear lifts the hammer three times, all while the cuckoo is out.', clue: 'Three bumps, an hour each with an hour between them, take five hours. The cuckoo has to stay out for all of it.', check: ([, cuckoo, bear]) => both(pops(bear!, 3), onlyDuring(bear!, cuckoo!)) },
      { say: 'The Mayor raises his hat for the first stroke, and not for the others.', clue: 'One bump for the Mayor, at the same hour as the first of the bear’s.', check: ([, cuckoo, bear, mayor]) => firstStroke(cuckoo!, bear!, mayor!) },
      { say: 'The doors are shut for at least four hours.', clue: 'Pull the doors’ cam right out for five notches, on the other side from the cuckoo.', check: ([doors]) => downFor(doors!, 4) },
    ],
    scenery: 'townhall',
    paint: '#96422f',
    tune: 'dulci',
  },
];

function acrossTheSky(up: Motion, across: Motion): Verdict {
  let risen = 0;
  let set = 0;
  const wrong: number[] = [];
  for (let i = 0; i < MOMENTS; i++) {
    const next = wrap(i + 1, MOMENTS);
    if (up[i]! < 1 && up[next]! >= 1) {
      risen++;
      if (across[next]! > 1.2) wrong.push(next);
    }
    if (up[i]! >= 1 && up[next]! < 1) {
      set++;
      if (across[i]! < 2.8) wrong.push(i);
    }
  }
  return { ok: risen === 1 && set === 1 && wrong.length === 0, wrong };
}

function highestInTheMiddle(up: Motion, across: Motion): Verdict {
  const top = Math.max(...up);
  const wrong = up.flatMap((v, i) => (v > 3.7 && Math.abs(across[i]! - 2) > 1.05 ? [i] : []));
  return { ok: top > 3.7 && wrong.length === 0, wrong };
}

function backUnseen(up: Motion, across: Motion): Verdict {
  const moves = Math.max(...across) - Math.min(...across) > 2.5;
  const wrong = up.flatMap((v, i) => (across[wrap(i + 1, MOMENTS)]! < across[i]! - 0.05 && Math.max(v, up[wrap(i + 1, MOMENTS)]!) > 0.6 ? [i] : []));
  return { ok: moves && wrong.length === 0, wrong };
}

function inOrder(all: readonly Motion[]): Verdict {
  const starts = all.map((m) => rises(m));
  if (starts.some((s) => s.length !== 1)) return no;
  const first = starts[0]![0]!;
  const after = starts.map((s) => wrap(s[0]! - first, MOMENTS));
  return { ok: after.every((v, i) => i === 0 || v > after[i - 1]!), wrong: [] };
}

function firstStroke(cuckoo: Motion, bear: Motion, mayor: Motion): Verdict {
  const out = rises(cuckoo)[0];
  const hats = rises(mayor);
  const strokes = rises(bear);
  if (out === undefined || hats.length !== 1 || strokes.length === 0) return no;
  // The first after the cuckoo comes out, or as it does.
  const since = (i: number) => wrap(i - out + 2, MOMENTS);
  const first = [...strokes].sort((a, b) => since(a) - since(b))[0]!;
  const wrong = mayor.flatMap((v, i) => {
    if (v <= 1.4) return [];
    const last = [...strokes].sort((a, b) => wrap(i - a + 1, MOMENTS) - wrap(i - b + 1, MOMENTS))[0]!;
    return bear[i]! > 2.6 && last !== first ? [i] : [];
  });
  return { ok: Math.min(wrap(hats[0]! - first, MOMENTS), wrap(first - hats[0]!, MOMENTS)) <= 1 && wrong.length === 0, wrong };
}

export const motionsOf = (toy: Pick<Toy, 'parts' | 'wheels'>, make: (part: Part, fast: boolean) => Motion): Motion[] =>
  toy.parts.map((part) => make(part, toy.wheels[part.cam]!.fast === true));
