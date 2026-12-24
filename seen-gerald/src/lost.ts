import type { Traits } from './looks';
import type { PlaceId } from './places';

/** Somebody who has been mislaid. */
export interface Lost {
  readonly id: string;
  readonly name: string;
  /** What the person at the booth says. Every trait is in it, and nothing else that would mislead. */
  readonly plea: string;
  readonly traits: Traits;
  readonly place: PlaceId;
  /** What they say on being found. */
  readonly found: string;
  /** The only kind of evening on which what they say makes sense, if not all of them. */
  readonly only?: Twist;
}
/** What is different about an evening. */
export type Twist = 'plain' | 'costumes' | 'dark' | 'santas';

export interface Evening {
  readonly name: string;
  readonly about: string;
  readonly twist: Twist;
  readonly lost: readonly Lost[];
}

export const SUNDAYS: readonly Evening[] = [
  {
    name: 'First Sunday',
    about: 'The market is open, and people are already going missing.',
    twist: 'plain',
    lost: [
      { id: 'klaus', name: 'Klaus', plea: 'My husband went to get one small tree. Green coat, moustache and, by now, the tree.', traits: { coat: 'green', face: 'moustache', holds: 'tree' }, place: 'west', found: 'It looked small in the field.' },
      { id: 'ida', name: 'Ida', plea: 'My daughter. Yellow coat, plaits and a balloon. She’ll tell you she’s five. She’s four.', traits: { build: 'child', coat: 'yellow', hair: 'plaits', holds: 'balloon' }, place: 'carousel-side', found: 'I’m not lost. I’m five.' },
      { id: 'trombonist', name: 'Our trombonist', plea: 'Wandered off in the middle of a verse. Top hat, trombone. You’d think we’d hear it.', traits: { hat: 'top', holds: 'trombone' }, place: 'south', found: 'I had forty bars’ rest!' },
      { id: 'otto', name: 'Grandpa Otto', plea: 'White beard, blue scarf, and he’s brought his skis. There isn’t a hill.', traits: { face: 'beard', hairColour: 'white', scarf: 'blue', holds: 'skis' }, place: 'snowmen', found: 'There’s always a hill if you’re patient.' },
      { id: 'greta', name: 'Greta', plea: 'My sister’s out on the ice in earmuffs and a red spotted coat. She never learned how to stop.', traits: { coat: 'red', pattern: 'dots', hat: 'earmuffs' }, place: 'ice', found: 'Tell her I’ll come off when it melts!' },
      { id: 'hedwig', name: 'Aunt Hedwig', plea: 'Purple coat, headscarf, goose under one arm. It isn’t her goose.', traits: { coat: 'purple', hat: 'headscarf', holds: 'goose' }, place: 'east', found: 'We’ve talked it over, and it’s coming with me.' },
      { id: 'bruno', name: 'Bruno', plea: 'My pastry chef. Chef’s hat, glasses, and a pretzel he hasn’t paid for.', traits: { hat: 'chef', glasses: true, holds: 'pretzel' }, place: 'tree', found: 'It’s research.' },
      { id: 'lindqvist', name: 'Mr Lindqvist', plea: 'My boss. Black striped coat, bowler hat. He said he’d be “networking”. I think he’s on the carousel.', traits: { coat: 'black', pattern: 'stripes', hat: 'bowler' }, place: 'carousel', found: 'This horse and I are in a meeting.' },
    ],
  },
  {
    name: 'Second Sunday',
    about: 'It’s the costume competition. That won’t help.',
    twist: 'costumes',
    lost: [
      { id: 'anton', name: 'Anton', plea: 'My brother came as a snowman. So did everyone. He’s the one who needs his glasses.', traits: { costume: 'snowman', glasses: true }, place: 'snowmen', found: 'I’ve been talking to that one for an hour. It’s snow.', only: 'costumes' },
      { id: 'nutcracker', name: 'The third nutcracker', plea: 'There should be three of us in uniform. The other one has his teddy bear with him.', traits: { costume: 'nutcracker', holds: 'teddy' }, place: 'west', found: 'He gets nervous if I leave him at home. The bear, I mean.' },
      { id: 'emil', name: 'Emil', plea: 'My little boy is a penguin, and he’s very committed. He has a fish. A real one.', traits: { build: 'child', costume: 'penguin', holds: 'fish' }, place: 'ice', found: 'Honk.' },
      { id: 'uwe', name: 'Uncle Uwe', plea: 'He’s a Christmas tree with a beard. Before you ask, yes, I’ve looked where they sell the trees. Briefly.', traits: { costume: 'tree', face: 'beard' }, place: 'tree-lot', found: 'Somebody’s offered twelve euros. I’m thinking about it.' },
      { id: 'magda', name: 'Magda', plea: 'My wife wouldn’t dress up. Orange checked coat, beret. She’s going to win, isn’t she?', traits: { coat: 'orange', pattern: 'checks', hat: 'beret' }, place: 'tree', found: 'Second prize. For “woman in coat”.', only: 'costumes' },
      { id: 'crumb', name: 'Crumb', plea: 'He’s a gingerbread man, and he’s carrying an umbrella in case of milk.', traits: { costume: 'gingerbread', holds: 'umbrella' }, place: 'south', found: 'You can’t be too careful.' },
      { id: 'angel', name: 'Our angel', plea: 'She’s on stage in five minutes. Wings, halo and, last I saw, a sausage.', traits: { costume: 'angel', holds: 'sausage' }, place: 'east', found: 'Fear not! I’m nearly finished.' },
      { id: 'pudding', name: 'Doctor Pfaff', plea: 'My dentist is dressed as a pudding. Moustache. I need to ask him about this toffee.', traits: { costume: 'pudding', face: 'moustache' }, place: 'carousel-side', found: 'Don’t tell me it was the toffee.' },
    ],
  },
  {
    name: 'Third Sunday',
    about: 'Somebody plugged in one more string of lights. Bring your lantern.',
    twist: 'dark',
    lost: [
      { id: 'electrician', name: 'The electrician', plea: 'Yellow coat, ladder. You’ll have noticed that we need him.', traits: { coat: 'yellow', holds: 'ladder' }, place: 'carousel-side', found: 'Nobody touch the green switch. Which of you touched it?', only: 'dark' },
      { id: 'nan', name: 'Nan', plea: 'Pink coat, white hair in a bun, and her knitting. She won’t have noticed it’s dark.', traits: { coat: 'pink', hair: 'bun', hairColour: 'white', holds: 'yarn' }, place: 'west', found: 'Is it? I thought I’d dropped a stitch.', only: 'dark' },
      { id: 'felix', name: 'Felix', plea: 'My little boy. Green coat with spots, antlers, and until further notice he’s a reindeer.', traits: { build: 'child', coat: 'green', pattern: 'dots', hat: 'antlers' }, place: 'pen', found: 'They said I could stay.' },
      { id: 'tenor', name: 'Our tenor', plea: 'Took the only lantern and left. Black coat, red scarf. You can’t miss him. We can’t see a thing.', traits: { coat: 'black', scarf: 'red', holds: 'lantern' }, place: 'south', found: 'I was looking for you lot!', only: 'dark' },
      { id: 'sanne', name: 'Sanne', plea: 'My flatmate. Fur hat, teddy bear. She isn’t afraid of the dark, she says. The bear is.', traits: { hat: 'fur', holds: 'teddy' }, place: 'east', found: 'He’s being very brave.' },
      { id: 'baker', name: 'Joost', plea: 'He’s got ginger curls, a blue coat and my birthday cake. It’s the cake I’m worried about.', traits: { coat: 'blue', hair: 'curly', hairColour: 'ginger', holds: 'cake' }, place: 'tree', found: 'It’s all here. I’ve checked the middle.' },
      { id: 'mayor', name: 'The mayor', plea: 'Came to open something. Top hat, enormous scissors. It’s dark, and we’d like the scissors back.', traits: { hat: 'top', holds: 'scissors' }, place: 'snowballs', found: 'I declare this… what is this? Open!', only: 'dark' },
      { id: 'piet', name: 'Piet', plea: 'Bald, orange coat, dragging a sledge. He’s pulled it here from Utrecht.', traits: { coat: 'orange', hair: 'bald', holds: 'sledge' }, place: 'snowmen', found: 'It’s downhill on the way back.' },
    ],
  },
  {
    name: 'Fourth Sunday',
    about: 'The Santas have come. All of them.',
    twist: 'santas',
    lost: [
      { id: 'cat-santa', only: 'santas', name: 'My Santa', plea: 'He’s wearing a Santa hat. I know. He’s the one who brought the cat.', traits: { hat: 'santa', holds: 'cat' }, place: 'west', found: 'She wanted to see the baubles. That was a mistake.' },
      { id: 'blue-santa', name: 'Sven', plea: 'There was one blue coat left in the shop. Santa hat, blue coat. We don’t discuss it.', traits: { hat: 'santa', coat: 'blue' }, place: 'east', found: 'I’m Santa on his day off.' },
      { id: 'ginger-santa', name: 'Father Kowalski', plea: 'Santa hat, glasses, and a beard so ginger you could toast bread on it.', traits: { hat: 'santa', hairColour: 'ginger', face: 'beard', glasses: true }, place: 'grotto', found: 'I’m in the queue to see myself.' },
      { id: 'furious', name: 'Bernard', plea: 'My brother is not a Santa, and he’s furious. Bowler hat, umbrella.', traits: { hat: 'bowler', holds: 'umbrella' }, place: 'tree', found: 'Eleven children. Eleven have told me what they want.', only: 'santas' },
      { id: 'small-santa', name: 'Lotte', plea: 'The smallest Santa on the ice. She’s eating a baguette. Don’t get in the way of either.', traits: { build: 'child', hat: 'santa', holds: 'baguette' }, place: 'ice', found: 'Ho ho ho. That’s all I know.' },
      { id: 'trombone-santa', name: 'The band’s Santa', plea: 'He has a Santa hat and a trombone, and he’s only been asked to bring one of them again.', traits: { hat: 'santa', holds: 'trombone' }, place: 'carousel', found: 'It echoes better when you go round.' },
      { id: 'striped-santa', name: 'Mr Okafor', plea: 'Red coat, but with stripes. Moustache. He read the invitation as “smart casual Santa”.', traits: { coat: 'red', pattern: 'stripes', face: 'moustache' }, place: 'snowballs', found: 'I feel I’ve brought something new to it.' },
      { id: 'santa', name: 'The real one', plea: 'I can’t say who I work for. White beard, Santa hat, and he won’t put the sack down.', traits: { hat: 'santa', hairColour: 'white', face: 'beard', holds: 'sack' }, place: 'south', found: 'Keep your voice down. It’s my only night out.' },
    ],
  },
];

export const EVERYBODY: readonly Lost[] = SUNDAYS.flatMap(({ lost }) => lost);

/** What Gerald has made off with, evening by evening. */
export const LOOT = ['sausages', 'glove', 'bauble', 'santa-hat'] as const;
export type Loot = (typeof LOOT)[number];

export const GERALD = {
  name: 'Gerald',
  plea: 'That’s everyone. So has anybody seen Gerald? Sausage dog, antlers. He was here a minute ago.',
  hints: ['He’s off! Follow the paw prints.', 'Nearly! He’s quicker than he looks. More paw prints.'],
  caught: {
    sausages: 'Got him. And eleven sausages, all of them slightly chewed.',
    glove: 'Got him. And somebody’s left glove. He only ever takes the left.',
    bauble: 'Got him. And a bauble from the very top of the tree. Nobody wants to know how.',
    'santa-hat': 'Got him. And a Santa hat, which leaves one very cold Santa.',
  } satisfies Record<Loot, string>,
} as const;
