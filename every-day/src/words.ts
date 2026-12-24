import { bolted, dark, lovely, perfect, rowing, squeaking, where, type Daft, type Day, type Photo, type Room, type Who, type Wrong } from './day';

export const PLACES: Readonly<Record<Room, string>> = {
  attic: 'The attic',
  ours: 'Your room, and Holly’s',
  landing: 'The landing',
  bathroom: 'The bathroom',
  living: 'The living room',
  hall: 'The hall',
  kitchen: 'The kitchen',
  pym: 'Mrs Pym’s, next door',
  path: 'The front path',
  garden: 'The back garden',
};

type Line = readonly [from: number, text: string];
const last = (t: number, lines: readonly Line[]): string => lines.reduce((now, [from, text]) => (t >= from ? text : now), '');

/** What somebody’s up to, for anyone in the room with them. */
export function doing(who: Who, day: Day): string {
  const { t } = day;
  if (t >= 58) {
    if (who === 'dad') return day.coming ? 'Dad’s been told to stand still, and he likes it.' : 'Dad’s setting the timer on the camera. He’ll have ten seconds.';
    if (who === 'pym' && day.coming) return 'Mrs Pym is telling everybody where to stand. Everybody’s doing it.';
  }
  switch (who) {
    case 'mum':
      return last(t, [
        [0, 'Mum’s putting the turkey in. It’s winning.'],
        [3, 'Mum’s doing sprouts. She’s done forty.'],
        [6, 'Mum’s saying “You shouldn’t have”, and keeping the wrapping paper.'],
        [10, 'Mum’s peeling, stirring, basting and listening to the radio.'],
        [20, 'Mum’s got four pans going and a spoon behind her ear.'],
        [31, 'Mum’s shouting down the phone to Maureen in Australia.'],
        [34, day.eaten ? 'Mum’s opening beans.' : 'Mum’s draining sprouts. She can’t see for steam.'],
        [35, day.eaten ? 'Mum’s doing toast.' : 'Mum’s making everybody have more sprouts.'],
        [40, day.gift ? 'Mum’s humming a waltz.' : 'Mum’s looking at an ironing board cover.'],
        [45, day.gift ? 'Mum’s washing up, in three-four time.' : 'Mum’s washing up, very loudly.'],
        [55, dark(day) ? 'Mum’s looking for the candles in the dark.' : 'Mum’s having a sit down with a mint. It’s her first today.'],
        [58, day.gift ? 'Mum’s got the record under her arm. She won’t put it down.' : 'Mum’s wearing the smile she keeps for Dad’s photographs.'],
      ]);
    case 'dad':
      if (rowing(day)) return 'Dad’s washing the car, in the dark, in December.';
      return last(t, [
        [0, 'Dad’s asleep in the chair. He was up till four putting a tricycle together.'],
        [6, 'Dad’s giving out the presents and reading all the labels wrong.'],
        [10, 'Dad’s mending Noel’s new robot. It was working when he started.'],
        [16, day.gift ? 'Dad’s in the shed, humming, and wrapping something square.' : 'Dad’s in the shed, wrapping something flat and floppy.'],
        [24, 'Dad’s saying hello to his brother through his teeth.'],
        [25, 'Dad’s having a small sherry with Uncle Clive.'],
        [35, 'Dad’s having seconds.'],
        [40, day.gift ? 'Dad’s looking at Mum the way you look at pudding.' : 'Dad’s explaining about the pocket.'],
        [43, day.played === 'game' ? 'Dad’s buying a hotel.' : 'Dad’s being a book, or possibly a door.'],
        [55, 'Dad’s asleep with his mouth open.'],
      ]);
    case 'gran':
      if (bolted(day)) return 'Gran’s bolted herself in.';
      if (!day.teethIn && t >= 58) return 'Gran’s come down with a scarf over her mouth. It’s only for the photograph.';
      return last(t, [
        [0, day.teethIn ? 'Gran’s eating toast, because she can.' : 'Gran’s dunking a biscuit. She never puts her teeth in before her tea.'],
        [6, day.teethIn ? 'Gran’s unwrapping slippers, and biting the ribbon off.' : 'Gran’s unwrapping slippers. She says they’re “thmashing”.'],
        [8, day.teethIn ? 'Gran’s settling into the good chair.' : 'Gran’s on her way to put her teeth in.'],
        [9, 'Gran’s in the good chair, with a paper hat on already.'],
        [16, 'Gran’s having forty winks. She’s on about twelve.'],
        [30, 'Gran’s doing the crossword in pen.'],
        [35, 'Gran’s eating walnuts whole, to show off.'],
        [40, 'Gran’s telling everybody who’s dead.'],
        [45, 'Gran’s on the sherry.'],
        [58, 'Gran’s practising her smile.'],
      ]);
    case 'holly':
      if (day.met !== null && t >= day.met) return t < 26 ? 'Holly and Kev are saying “So” to each other.' : t < 58 ? 'Holly’s wearing a badge with a K on it, and being nice to people.' : 'Holly’s smiling. On purpose.';
      return last(t, [
        [0, 'Holly’s washed her hair twice, and it isn’t even nine.'],
        [6, 'Holly’s opening presents and looking at the clock.'],
        [10, 'Holly’s brushing her hair, with the transistor radio in her ear. She’s not waiting for anybody. She says so.'],
        [20, 'Holly’s looking at the clock as if it owes her money.'],
        [26, 'Holly’s facing the wall.'],
        [35, 'Holly’s having one pea at a time.'],
        [40, 'Holly’s facing the other wall.'],
        [58, 'Holly’s come down, and that’s all she’s doing.'],
      ]);
    case 'noel':
      return last(t, [
        [0, 'Noel’s out of his cot. He’s two, and he’s got the look of somebody with an idea.'],
        [5, day.things.teeth === 'elsewhere' && !day.teethIn ? 'Noel’s clacking.' : 'Noel’s trying all the doors.'],
        [6, 'Noel’s playing with a box. The present was in it.'],
        [16, 'Noel’s putting sprouts in the washing machine.'],
        [35, day.eaten ? 'Noel’s got beans in his ear.' : 'Noel’s got gravy in his ear.'],
        [40, 'Noel’s dancing to nothing.'],
        [45, 'Noel’s asleep on your bed, face down, with a shoe on.'],
        [58, 'Noel’s been held up for the camera like a cup.'],
      ]);
    case 'clive':
      if (rowing(day)) return 'Uncle Clive’s got his arms folded, and Park Avenue still stuck to him.';
      return last(t, [
        [24, 'Uncle Clive’s taking his driving gloves off, one finger at a time.'],
        [25, 'Uncle Clive’s wiggling his fingers and looking at your ears.'],
        [35, 'Uncle Clive’s doing the one about the sprout and the bishop.'],
        [40, 'Uncle Clive’s undone a button.'],
        [43, day.played === 'game' ? 'Uncle Clive’s the banker. He’s sitting very still.' : 'Uncle Clive’s being King Kong.'],
        [58, 'Uncle Clive’s standing at the front, where he can be seen.'],
      ]);
    case 'kev':
      if (day.met !== null) return 'Kev’s holding a cup of tea in both hands and grinning at it.';
      return where('kev', day) === 'path' ? 'Kev from the chip shop is on the step, pressing the bell.' : 'Kev’s reading the barometer. It says CHANGE.';
    case 'dog':
      if (squeaking(day)) return 'Biscuit’s got his hedgehog. Squeak.';
      if (day.eaten) return 'Biscuit’s lying on his back. He’s a different shape.';
      return last(t, [
        [0, 'Biscuit’s sitting by the oven, being good at it.'],
        [6, day.things.hedgehog === 'living' && !day.dropped.includes('hedgehog') ? 'Biscuit’s sniffing a parcel with his name on.' : 'Biscuit’s looking for a parcel with his name on.'],
        [10, 'Biscuit’s watching the oven door as if it was the telly.'],
        [30, day.squeak !== null && t > day.squeak ? 'Biscuit’s worn out. He’s got a rubber hedgehog’s nose in his whiskers.' : 'Biscuit’s looking at the turkey. The turkey’s looking worried.'],
        [35, 'Biscuit’s under the table, catching sprouts.'],
        [40, 'Biscuit’s asleep on everybody’s feet.'],
      ]);
    case 'pym':
      return day.coming
        ? 'Mrs Pym’s polishing a lens and singing to herself.'
        : last(t, [
            [0, 'Mrs Pym’s at her window. She gives you a small wave, in case it’s for her.'],
            [20, 'Mrs Pym’s feeding a robin. She calls it Gerald.'],
            [30, 'Mrs Pym’s laying one place at the table.'],
            [40, 'Mrs Pym’s waiting for the Queen, with her good shoes on.'],
            [42, 'Mrs Pym’s standing up for the Queen, on her own.'],
            [44, 'Mrs Pym’s doing a jigsaw. It’s of a lot of people.'],
            [47, 'Mrs Pym’s pulling a cracker with herself. She’s lost.'],
            [54, 'Mrs Pym’s at her window. She’s watching yours.'],
          ]);
  }
}

/** Talking is free. This is what they say. */
export function talk(who: Who, day: Day): string {
  const { t } = day;
  switch (who) {
    case 'mum':
      if (t >= 31 && t < 34) return '“NOT NOW, ROBIN, I’M IN AUSTRALIA.”';
      if (t >= 34 && day.eaten) return '“Every year I say it. Shut that dog out. Give that dog something else to think about. Does anybody listen?”';
      return last(t, [
        [0, '“Merry Christmas, Robin! You can help by being somewhere else, love.”'],
        [6, '“A satsuma! You lucky thing. Mind where that wrapping paper goes, it’s for next year.”'],
        [10, day.bell ? '“Who’s mended that bell? It wasn’t your dad. It’s been dead since Tuesday.”' : '“That doorbell’s been dead since Tuesday. There’s a battery in the kitchen drawer, if your dad would ever look. He won’t ever look.”'],
        [20, '“It wants to rest for half an hour when it comes out, the turkey. So do I.”'],
        [34, '“Two minutes! Tell them two minutes! Don’t tell them, they’ll come!”'],
        [35, '“Eat your sprouts. There’s plenty. There’s always plenty. I don’t know who I think’s coming.”'],
        [40, day.gift ? '“He trod on my foot, you know. The very first dance.”' : '“It’s lovely,” says Mum. “It’s got a pocket.”'],
        [45, day.gift ? '“Go and be with everybody, love. I’m having a nice time in here with my feet.”' : '“Eighteen years,” says Mum to a saucepan. “A pocket.”'],
        [58, '“Stand up straight, love, and don’t do the face.”'],
      ]);
    case 'dad':
      if (rowing(day)) return '“He did it with the bicycle, he did it with the train set and he’s done it with Mayfair Gardens.”';
      return last(t, [
        [0, '“Mmf. Is it four yet? Leave the tree, it’s perfectly safe.”'],
        [6, '“This one’s for… Buscuit? Who’s Buscuit?”'],
        [10, '“There’s one screw left over. There’s always one left over. It’s when there’s none you want to worry.”'],
        [16, day.gift ? '“Not a word to your mum, now. Not a word.”' : '“Do you think your mum would like an ironing board cover? It’s got a pocket. …No. No, I didn’t think so either.”'],
        [24, '“Be nice to your Uncle Clive. One of us has to.”'],
        [35, '“We’ll have a game of Mortgage after the Queen. It always ends in a row, but it’s tradition.”'],
        [40, day.gift ? '“I owe you one, Robin. I owe you about nine.”' : '“What’s wrong with it? It’s got a POCKET.”'],
        [55, '“Zzz. Ten seconds. I can make it in ten seconds. Zzz.”'],
        [58, day.coming ? '“I’ve never stood still for one of these,” says Dad. “I don’t know what to do with my face.”' : '“Ten seconds,” says Dad, stretching. “I nearly did it last year.”'],
      ]);
    case 'gran':
      if (bolted(day)) return '“I’m noth coming outh!”';
      if (!day.teethIn && t >= 58) return '“Jutht take it,” says Gran.';
      if (!day.teethIn && t >= 6) return '“Thlipperth!” says Gran. “Thmathing. I’ll jutht go and put my teeth in.”';
      if (!day.teethIn) return '“Morning, love. Mind my teeth if you go up. They’re in the glath in the bathroom.”';
      return last(t, [
        [0, '“Your mum and dad met at the Palais, you know. 1955. He trod on her foot. She kept the record. It’ll be up in the attic with everything else that matters.”'],
        [16, '“Poor Kitty Pym next door. All on her own since Arthur. Took every wedding in this town for forty years, and nobody takes hers.”'],
        [30, '“They’re all the same, tricks. It’s only ever the one coin, and it’s only ever behind your ear. You let him, love, he’s got nothing else.”'],
        [35, day.thanked ? '“You took Kitty a dinner? That’s the nicest thing I’ve heard all day,” says Gran, and gives you a walnut.' : '“Mrs Pym won’t come if you just ask her. She’s proud. You’ve to take her something, and give her a job.”'],
        [45, day.meter ? '“Somebody’s fed that meter,” says Gran. “I can tell. It’s got a look about it.”' : dark(day) ? '“Fifty pence, it wants, that meter,” says Gran in the dark. “It’ll be behind somebody’s ear.”' : '“That meter wants feeding. It always runs out when it’s dark.”'],
      ]);
    case 'holly':
      if (day.met !== null && t >= day.met) return '“He made it himself. It’s a K. Don’t you dare tell Dad.” She gives you half her selection box.';
      return last(t, [
        [0, '“Go away, Robin. What time is it? Go away. What time is it, though?”'],
        [10, '“Nobody’s coming. Why, has somebody come? Shout if the bell goes. I can’t hear a thing up here with this in. Not that I’m bothered.”'],
        [20, '“You didn’t hear the bell, did you? No. No, nor did I.”'],
        [26, '“Ten to eleven, he said. I hate everybody, and I hate chips.”'],
        [58, '“Just take it.”'],
      ]);
    case 'noel':
      if (day.things.teeth === 'elsewhere' && !day.teethIn && t >= 4 && t < 7) return 'Noel opens his mouth. There are a lot of teeth in there.';
      return last(t, [
        [0, '“Teef,” says Noel.'],
        [6, day.posted ? 'Noel points at the manger. “Teef.”' : '“Box,” says Noel.'],
        [16, '“Dog eat turkey,” says Noel. You ask him when. “Phone,” says Noel.'],
        [35, '“More,” says Noel. He’s wearing it.'],
        [40, '“Tree fall down,” says Noel, looking at it.'],
        [45, 'Noel says something about ducks, but he’s asleep.'],
        [58, '“Cheese,” says Noel. He wants some cheese.'],
      ]);
    case 'clive':
      if (rowing(day)) return '“I was minding it for him,” says Uncle Clive. “With my bottom.”';
      return last(t, [
        [24, '“Who’s this strange man?” says Uncle Clive, about you. He does this every year.'],
        [25, '“Magic’s all in the fingers. Come here and lend me your ear. You’ll get it back.”'],
        [35, '“So the bishop says, ‘That’s not a sprout!’” Uncle Clive has to be thumped on the back.'],
        [40, '“I hope it’s Mortgage. I like Mortgage. I always win at Mortgage.”'],
        [43, day.played === 'game' ? '“I’ve got a feeling in my bottom about this one,” says Uncle Clive. “I think I’m going to win.”' : '“Did you see my King Kong? I need something taller. That tree’d do.”'],
        [50, day.fallen ? '“Nobody told me it wasn’t fixed on.”' : '“Solid as a rock, that tree,” says Uncle Clive. “I gave it everything.”'],
        [58, '“Get my good side,” says Uncle Clive. “It’s this one. No, this one.”'],
      ]);
    case 'kev':
      if (day.met !== null) return '“She said ‘Oh, it’s you,’” says Kev. “I AM me.”';
      return where('kev', day) === 'path' ? '“I pressed it,” says Kev. “I’ve been pressing it. Is she in?”' : '“I can wait,” says Kev. “I’ve got until ten to twelve. Then it’s my nan’s.”';
    case 'dog':
      if (squeaking(day)) return 'Squeak, says Biscuit.';
      if (day.eaten) return 'Biscuit burps. He isn’t sorry.';
      return t < 10 ? 'Biscuit gives you a paw. Then he takes it back, in case he needs it.' : t < 30 ? 'You tell Biscuit to stay. He’s staying. He’s staying right there by that oven.' : 'Biscuit’s listening, but not to you.';
    case 'pym':
      if (day.coming) return t < 58 ? '“Tall ones at the back,” says Mrs Pym. “Is there a tall one?”' : '“Nobody say cheese,” says Mrs Pym. “Say ‘Boxing Day’.”';
      if (day.thanked) return '“That was every wedding from 1931 to 1971,” says Mrs Pym. “I do miss telling people where to stand.”';
      return last(t, [
        [0, '“Merry Christmas, dear. Isn’t it quiet? I do like it quiet,” says Mrs Pym, and leaves the door open a bit longer than she needs to.'],
        [20, '“You’ve a houseful, haven’t you?” says Mrs Pym. “I can hear you all through the wall. No, don’t stop.”'],
        [40, '“They’ll be putting the Queen on in a minute,” says Mrs Pym. “She’s company.”'],
        [42, '“She’s looking well,” says Mrs Pym. “I do like a hat.”'],
        [44, day.played === 'charades' ? '“I saw your uncle’s King Kong,” says Mrs Pym. “Is it always King Kong?”' : '“Is it that board game again?” says Mrs Pym. “I’d better put the wireless on, before the shouting.”'],
        [52, '“I always watch you having your photograph taken,” says Mrs Pym. “Your dad’s ever so quick, isn’t he? Not quick enough.”'],
      ]);
  }
}

/** What went wrong, as it’s written under the photograph and in the diary. */
export const WENT_WRONG: Readonly<Record<Wrong, { readonly name: string; readonly wrong: string; readonly right: string; readonly hints: readonly [string, string, string] }>> = {
  teeth: {
    name: 'Gran’s teeth',
    wrong: 'Gran hasn’t got her teeth in.',
    right: 'Gran’s got her teeth in.',
    hints: ['They start the day in a glass in the bathroom. They don’t stay there long.', 'Noel takes them at twenty to nine. Follow him, or get there first.', 'Take them before 8:40, or fish them out of the manger in the living room after 9:10. Give them to Gran, or post them under the bathroom door.'],
  },
  holly: {
    name: 'Holly’s face',
    wrong: 'Holly isn’t speaking to anybody.',
    right: 'Holly’s smiling.',
    hints: ['She’s waiting for somebody. She’d never say who, or when, but she keeps looking at the clock.', 'Kev comes to the front door at ten to eleven. The doorbell’s dead.', 'Put the battery from the kitchen drawer in the bell on the front path before 10:50. Or be in the hall to let Kev in, then run and tell Holly.'],
  },
  turkey: {
    name: 'The turkey',
    wrong: 'Biscuit had the turkey. Everybody else had beans.',
    right: 'Everybody’s full of turkey.',
    hints: ['Be in the kitchen when the phone rings.', 'Nobody can hold Biscuit back. He needs something better to do at twenty past one.', 'There’s a present for him under the tree. It only keeps him busy for an hour, so give it to him between 12:20 and 1:10.'],
  },
  present: {
    name: 'Mum’s present',
    wrong: 'Dad gave Mum an ironing board cover.',
    right: 'Mum won’t let go of the record.',
    hints: ['Dad needs a better present for Mum before twenty to three.', 'Gran knows how they met. You can understand her when she’s got her teeth in.', 'Their record’s in the attic. The pole for the loft hatch is in the bathroom, so get it before Gran bolts the door. Give the record to Dad when Mum’s not there.'],
  },
  game: {
    name: 'Dad and Uncle Clive',
    wrong: 'Dad and Uncle Clive aren’t speaking.',
    right: 'Dad and Uncle Clive are standing together, on purpose.',
    hints: ['It’s that board game. It’s always that board game.', 'They can’t have a row about a game they can’t find.', 'Take the Mortgage box out of the living room before 3:10 and put it down somewhere that isn’t the hall or the kitchen.'],
  },
  tree: {
    name: 'The tree',
    wrong: 'The tree fell down.',
    right: 'The tree’s standing up.',
    hints: ['It isn’t perfectly safe.', 'It wants tying up, and Dad won’t let you do it while he’s looking.', 'Get the string from the kitchen drawer. Dad’s in the garden from 10:40 till 12. Tie the tree up while he’s out, or during dinner.'],
  },
  meter: {
    name: 'The lights',
    wrong: 'The electric ran out.',
    right: 'The lights are on.',
    hints: ['The meter in the hall takes fifty pence pieces, and none of the grown-ups has got one. They say.', 'Uncle Clive does have one. He finds it in the same place every year.', 'Let Uncle Clive do his coin trick when he’s in the living room, then feed the meter in the hall.'],
  },
  pym: {
    name: 'The window next door',
    wrong: 'Mrs Pym’s on her own.',
    right: 'Mrs Pym’s here.',
    hints: ['Look at the photograph. Look out of its window.', 'She won’t come if you only ask. She likes to be some use.', 'When there’s a proper dinner on the table, ask Mum about her in the kitchen. Take her the plate, then ask her to take the photograph.'],
  },
};

export const DAFT_ONES: Readonly<Record<Daft, { readonly name: string; readonly caption: string; readonly clue: string }>> = {
  bed: { name: 'The lie-in', caption: 'You never got up. Dad carried you down for the photograph.', clue: 'Christmas is better in bed.' },
  green: { name: 'One too many', caption: 'You’re green. It was the bauble.', clue: 'There’s chocolate on that tree.' },
  grin: { name: 'What big teeth', caption: 'Those aren’t your teeth.', clue: 'Somebody else could wear them.' },
  missing: { name: 'Where’s Robin?', caption: 'You’re not in it.', clue: 'Six o’clock in the living room. Or not.' },
  snowman: { name: 'The visitor', caption: 'There’s a snowman looking in.', clue: 'The back garden’s full of snow.' },
  loopy: { name: 'Under observation', caption: 'You told them all. They’ve put a thermometer in your mouth.', clue: 'Somebody ought to be told what’s going on. Five of them.' },
  hat: { name: 'The purple hat', caption: 'Biscuit won’t take his hat off.', clue: 'After dinner, somebody under the table wants a cracker.' },
  lot: { name: 'The full set', caption: 'Everything went wrong. Every single thing.', clue: 'Get up, and don’t help at all.' },
};

export function verdict(photo: Photo): string {
  if (perfect(photo)) return 'Everybody’s in it';
  if (lovely(photo)) return 'Nothing went wrong';
  if (photo.daft.includes('bed')) return 'You slept through it';
  if (photo.daft.includes('missing')) return 'Where’s Robin?';
  const wrong = photo.wrong.filter((one) => one !== 'pym').length;
  return ['', 'So close', 'Nearly a nice one', 'It’s been better', 'It’s been a day', 'Oh dear', 'Oh dear, oh dear', 'Say cheese, somebody'][wrong] ?? '';
}

/** Another morning. The first ones have something to say; after that they take turns. */
export function morning(count: number): string {
  const first = [
    'The radio comes on. It’s Deck the Halls, on the organ. It’s Christmas Day!',
    'The radio comes on. It’s Deck the Halls, on the organ. It’s Christmas Day. Hang on.',
    'Deck the Halls. The organ. It’s Christmas Day, and it was Christmas Day yesterday, and nobody else seems to have noticed.',
    'Deck the Halls again. Your satsuma’s back in your stocking. You wished it could be Christmas every day, and somebody was listening.',
  ];
  const later = [
    'Deck the Halls. You could play the organ yourself by now.',
    'Fa la la la la. The jigsaw of Leicester’s back in its paper.',
    'Deck the Halls. You know every la.',
    'Christmas Day. You know what everybody’s getting.',
    'Deck the Halls. You’ve started to hear the organist sigh.',
    'Christmas morning. You’ve never been so good at it.',
  ];
  return first[count - 1] ?? later[(count - 1 - first.length) % later.length]!;
}
