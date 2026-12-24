/** Everything there is to bury, in order of height. */
export interface Landmark {
  readonly id: string;
  /** As in “over the …”. */
  readonly name: string;
  readonly metres: number;
  /** Power of ten of all the snow this winter that it takes. */
  readonly at: number;
  /** The front page of the Little Shivering Gazette. */
  readonly news: string;
  readonly robin: string;
}

const list: readonly (readonly [id: string, name: string, metres: number, at: number, news: string, robin: string])[] = [
  ['mat', 'the doormat', 0.02, 1.7, 'A LIGHT DUSTING. Everybody agrees it’s very pretty', 'Ooh. It’s settling.'],
  ['daisy', 'the last daisy', 0.07, 2.4, 'LAST DAISY GONE. First daisy due in March, as usual', 'That’ll do nicely, I’d have thought.'],
  ['hedgehog', 'a hedgehog', 0.16, 3.1, 'HEDGEHOG UNDER SNOW. Asleep at the time, still is', 'Don’t wake him.'],
  ['welly', 'the tops of wellies', 0.32, 3.8, 'IT’S GONE OVER THE TOPS. Socks “a write-off”', 'I’m up to my knees. I’ve got quite high knees.'],
  ['gnome', 'the garden gnomes', 0.6, 4.5, 'GNOMES MISSING. Owner “not that worried”', 'He was a dreadful bore about that fish.'],
  ['bench', 'the park bench', 0.95, 5.1, 'NOWHERE TO SIT, say people who were only going to sit', 'More room for me.'],
  ['postbox', 'the post box', 1.6, 5.7, 'LAST POSTING DATE WAS YESTERDAY, it turns out', 'My Christmas cards are in there.'],
  ['snowman', 'the snowman', 2.4, 6.3, 'SNOWMAN SNOWED UNDER. “Never felt better,” says snowman', 'He looks right at home.'],
  ['bus', 'the number nine bus', 4.4, 6.9, 'NUMBER NINE RUNNING LATE. Also not running', 'Two more behind it, I shouldn’t wonder.'],
  ['cottage', 'the chimneys', 8, 7.5, 'FATHER CHRISTMAS TO USE STAIRS', 'You can see right into the bedrooms. I’m not looking.'],
  ['oak', 'the old oak', 18, 8.1, 'OWL ASKS TO BE PUT THROUGH TO SOMEBODY SENIOR', 'That was my tree, actually.'],
  ['church', 'the church spire', 46, 8.7, 'WEATHERCOCK SAYS “SNOW”. Weathercock taken seriously at last', 'Carols are at six. Bring a rope.'],
  ['wheel', 'the big wheel', 135, 9.2, 'BIG WHEEL STILL TURNING. Nobody can find the man', 'Whee, he said, politely.'],
  ['eiffel', 'the Eiffel Tower', 330, 9.7, 'FRANCE HAS NOTICED', 'I don’t think that one’s ours.'],
  ['tallest', 'the tallest building there is', 830, 10.2, 'WORLD’S TALLEST BUILDING NOW A CELLAR', 'It’s hot there, usually. They’re thrilled.'],
  ['nevis', 'Ben Nevis', 1345, 10.7, 'BEN NEVIS NOW A DIP. Climbers climb down', 'Is it me or is the air a bit thin?'],
  ['everest', 'Mount Everest', 8849, 11.2, 'EVEREST CLIMBED BY EVERYBODY, by standing still', 'I’ve planted a very small flag.'],
  ['plane', 'the flight to Tenerife', 12_000, 11.7, 'FLIGHT TO TENERIFE NOW A BUS', 'They waved. I waved.'],
  ['balloon', 'a balloon somebody let go of', 38_000, 12.2, 'BALLOON FOUND. Dot Pottle, 7, to be told', 'Oh! I’ll hang on to that for her.'],
  ['lights', 'the Northern Lights', 110_000, 12.7, 'NORTHERN LIGHTS NOW THE LOWER LIGHTS', 'It’s like walking on a jelly.'],
  ['station', 'the space station', 408_000, 13.2, 'ASTRONAUT OPENS DOOR, SHUTS DOOR', 'I’ve been lent a helmet.'],
  ['earth', 'the whole width of the world', 12_742_000, 13.7, 'WORLD “IN THERE SOMEWHERE”', 'We may have overdone it.'],
  ['telly', 'the telly satellites', 35_786_000, 14.2, 'NO TELLY. Families forced to describe film to each other', 'It’s only the one with the elf.'],
  ['moon', 'the Moon', 384_400_000, 14.7, 'MOON GOES IN. Cow stuck on far side', 'I always thought it’d be bigger.'],
  ['venus', 'Venus', 4.1e10, 15.2, 'VENUS COOLS OFF', 'She says it’s the first nice day she’s had.'],
  ['sun', 'the Sun', 1.496e11, 15.7, 'HISS', 'Somebody’s going to be cross about that.'],
  ['neptune', 'the last of the planets', 4.3e12, 16.2, 'THAT’S ALL THE PLANETS. Pluto “used to being left out”', 'Pluto sends his love.'],
  ['comets', 'the place where comets come from', 7.5e14, 16.7, 'COMETS HOME FOR CHRISTMAS', 'They’re all related. You can tell by the hair.'],
  ['star', 'the nearest star', 4e16, 17.2, 'STAR TURNS OUT TO BE QUITE NEAR', 'Funny. It’s got a little wire coming out of it.'],
  ['glass', 'whatever that is', 9e16, 17.7, 'SKY FOUND TO BE CURVED, COLD, AND SLIGHTLY SMEARED', 'It’s glass. Why is there glass?'],
];

export const LANDMARKS: readonly Landmark[] = list.map(([id, name, metres, at, news, robin]) => ({ id, name, metres, at, news, robin }));

/** How many of them a winter’s snow has covered. */
export function covered(total: number): number {
  const power = Math.log10(Math.max(total, 1e-9));
  let count = 0;
  while (count < LANDMARKS.length && power >= LANDMARKS[count]!.at - 1e-9) count++;
  return count;
}

/** How deep it is, in metres. Passes through the height of every landmark at the right moment. */
export function depthOf(total: number): number {
  const first = LANDMARKS[0]!;
  if (total <= 0) return 0;
  const power = Math.log10(total);
  if (power <= first.at) return (first.metres * total) / 10 ** first.at;
  const next = Math.min(LANDMARKS.length - 1, covered(total));
  const above = LANDMARKS[next]!;
  const below = LANDMARKS[next - 1]!;
  const share = Math.min(1, (power - below.at) / (above.at - below.at));
  return 10 ** (Math.log10(below.metres) + share * (Math.log10(above.metres) - Math.log10(below.metres)));
}
