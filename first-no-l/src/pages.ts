/** Things and the words they must be, such as `{ dog: 'GROW' }`. Several words mean any of them. */
export type Cond = Readonly<Record<string, string>>;
export type Who = 'Certain' | 'Poor' | 'Angel';
export type Line = readonly [Who, string];
/** Middle of the feet, and size. */
export type Spot = readonly [x: number, y: number, size: number];

export interface Thing {
  readonly id: string;
  /** Every word it can be. The first is how it starts. */
  readonly forms: readonly string[];
  readonly wide: Spot;
  readonly tall: Spot;
  /** Only there while one of these holds. */
  readonly shown?: readonly Cond[];
  /** Changes that something else on the page prevents. Without `to`, every change. */
  readonly locks?: readonly { readonly to?: string; readonly while: Cond; readonly say: string }[];
}

export interface Page {
  readonly id: string;
  readonly name: string;
  /** What has to be done, on show for the whole page. */
  readonly task: string;
  readonly intro: readonly Line[];
  /** Said when the way on opens. */
  readonly outro: Line;
  /** Ls in the pocket at the start, and how many must leave with you. */
  readonly pocket: number;
  readonly carry: number;
  readonly things: readonly Thing[];
  readonly goal: Cond;
  /** Better answers than "no such word" for some of the wrong ones. */
  readonly refusals?: Readonly<Record<string, string>>;
  /** Certain, Poor and the sheep, where they are not one of the things. */
  readonly cast: { readonly wide: readonly (Spot | null)[]; readonly tall: readonly (Spot | null)[] };
}

export const WIDE = [1200, 640] as const;
export const TALL = [660, 880] as const;

export const PAGES: readonly Page[] = [
  {
    id: 'fields',
    name: 'Fields, as they lay',
    task: 'Find an L for the angel, and a way out of the field.',
    intro: [
      ['Angel', 'Behold! I bring you a sign. It said NOEL when I left. The L’s come off.'],
      ['Certain', 'We’ll find you another. There’s an L in all sorts of things.'],
      ['Poor', 'There’s one in this cold.'],
    ],
    outro: ['Certain', 'One hole, one L. Through we go, and mind the hedge.'],
    pocket: 0,
    carry: 1,
    things: [
      { id: 'poor', forms: ['COLD', 'COD', 'CLOD'], wide: [330, 540, 1.35], tall: [200, 790, 1.35] },
      { id: 'hoe', forms: ['HOE', 'HOLE'], wide: [655, 470, 1.15], tall: [490, 560, 1.1] },
      { id: 'plants', forms: ['PLANTS', 'PANTS'], wide: [965, 510, 1.15], tall: [500, 805, 1.1] },
    ],
    goal: { hoe: 'HOLE' },
    cast: { wide: [[130, 570, 1.25], null, [500, 590, 0.8]], tall: [[110, 575, 1.05], null, [320, 590, 0.65]] },
  },
  {
    id: 'wall',
    name: 'A wall, with a dog',
    task: 'Get over the wall.',
    intro: [
      ['Certain', 'The town’s just over this wall. All we need is a ladder.'],
      ['Poor', 'That’s an adder.'],
      ['Certain', 'It’s nearly a ladder.'],
    ],
    outro: ['Poor', 'I’ve just climbed a snake. Nobody will ever believe me.'],
    pocket: 1,
    carry: 1,
    things: [
      { id: 'dog', forms: ['GROWL', 'GROW'], wide: [300, 545, 1.15], tall: [185, 575, 1.1] },
      {
        id: 'adder', forms: ['ADDER', 'LADDER'], wide: [660, 540, 1.3], tall: [480, 575, 1.25],
        locks: [{ while: { dog: 'GROWL' }, say: 'The dog won’t let anybody near it. Listen to that growl.' }],
      },
      { id: 'pie', forms: ['PIE', 'PILE'], wide: [975, 545, 1.05], tall: [490, 805, 1] },
    ],
    goal: { dog: 'GROW', adder: 'LADDER' },
    cast: { wide: [[110, 580, 1.1], [480, 590, 1.05], [815, 600, 0.75]], tall: [[95, 810, 1.05], [215, 820, 1], [325, 830, 0.65]] },
  },
  {
    id: 'flood',
    name: 'The river, visiting',
    task: 'Cross the flood. An ark needs a helm, and two of everything.',
    intro: [
      ['Certain', 'Ah. We’ll want an ark, then. Animals in twos. Everybody knows how it goes.'],
      ['Poor', 'We’ve one goat, one owl and a hem that’s come down.'],
      ['Certain', 'Then we’re half way there.'],
    ],
    outro: ['Certain', 'Two goats, two owls, two shepherds and a sheep. All aboard.'],
    pocket: 1,
    carry: 1,
    things: [
      { id: 'lark', forms: ['LARK', 'ARK'], wide: [650, 365, 1.45], tall: [440, 430, 1.4] },
      { id: 'flood', forms: ['FLOOD', 'FOOD'], wide: [1010, 420, 1.15], tall: [150, 430, 0.95] },
      { id: 'man', forms: ['GLOAT', 'GOAT'], wide: [480, 585, 1], tall: [120, 815, 0.95] },
      { id: 'toe', forms: ['OW', 'OWL'], wide: [825, 585, 1], tall: [330, 815, 0.95] },
      { id: 'hem', forms: ['HEM', 'HELM'], wide: [255, 570, 1.2], tall: [540, 815, 1.05] },
    ],
    goal: { lark: 'ARK', flood: 'FLOOD', man: 'GOAT', toe: 'OWL', hem: 'HELM' },
    refusals: { LOW: 'His spirits are low enough already.' },
    cast: { wide: [[95, 575, 1.2], null, [1010, 600, 0.75]], tall: [[425, 660, 0.78], null, [290, 640, 0.5]] },
  },
  {
    id: 'hill',
    name: 'A hill, in the way',
    task: 'Clear the path, and get the sledge going.',
    intro: [
      ['Certain', 'Down the hill by sledge. Five minutes.'],
      ['Poor', 'There’s a drift, and I don’t like the look of what’s behind it. And there’s an imp who says the sledge is his.'],
      ['Certain', 'Ten minutes.'],
    ],
    outro: ['Poor', 'How do you stop it?'],
    pocket: 1,
    carry: 1,
    things: [
      {
        id: 'flake', forms: ['FLAKE', 'FAKE'], wide: [905, 380, 1.15], tall: [500, 400, 1.1],
        shown: [{ shove: 'SHOVEL' }],
      },
      { id: 'shove', forms: ['SHOVE', 'SHOVEL'], wide: [250, 535, 1.15], tall: [160, 520, 1.1] },
      {
        id: 'sledge', forms: ['SLEDGE', 'SEDGE'], wide: [735, 555, 1.15], tall: [470, 645, 1.1],
        locks: [{ while: { imp: 'IMP' }, say: 'The imp says it’s his, and the imp bites.' }],
      },
      {
        id: 'imp', forms: ['IMP', 'LIMP'], wide: [505, 555, 0.95], tall: [255, 820, 0.95],
        locks: [{ to: 'IMP', while: { ice: 'ICE' }, say: 'Leave him be. He’s only just nodded off.' }],
      },
      {
        id: 'ice', forms: ['LICE', 'ICE'], wide: [1010, 575, 1.1], tall: [510, 830, 1.05],
        locks: [{ to: 'ICE', while: { imp: 'IMP' }, say: 'The imp has hold of the sheep. It won’t let go while it’s this lively.' }],
      },
    ],
    goal: { shove: 'SHOVEL', flake: 'FAKE', sledge: 'SLEDGE', imp: 'LIMP', ice: 'ICE' },
    cast: { wide: [[80, 570, 1.05], [375, 590, 1], null], tall: [[75, 800, 1], [340, 600, 0.9], null] },
  },
  {
    id: 'kings',
    name: 'Three kings, parked',
    task: 'Get the kings’ cart moving. It’s going our way.',
    intro: [
      ['Poor', 'Somebody’s clamped a cart. There’s a wheel off it, too.'],
      ['Certain', 'And a camel came, it says here. It doesn’t say where it went.'],
    ],
    outro: ['Certain', 'Kings, a camel and a lift into town. This is what comes of asking nicely.'],
    pocket: 1,
    carry: 1,
    things: [
      { id: 'came', forms: ['CAME', 'CAMEL'], wide: [880, 440, 1.5], tall: [475, 420, 1.4] },
      {
        id: 'pearl', forms: ['PEARL', 'PEAR'], wide: [600, 440, 1.05], tall: [235, 430, 1],
        locks: [{ while: { came: 'CAME' }, say: 'It’s on top of a very tall king. You’d have to be sitting on something enormous to reach it.' }],
      },
      {
        id: 'gold', forms: ['GOLD'], wide: [340, 440, 1], tall: [90, 600, 0.95],
      },
      {
        id: 'clamp', forms: ['CLAMP', 'CAMP'], wide: [670, 590, 1.05], tall: [430, 610, 1],
        locks: [{ to: 'CAMP', while: { whee: 'WHEE' }, say: 'The clamp’s holding the cart up. Take it off now and the whole lot falls over.' }],
      },
      {
        id: 'whee', forms: ['WHEE', 'WHEEL'], wide: [410, 590, 1.05], tall: [240, 825, 1],
        locks: [{ to: 'WHEE', while: { clamp: 'CAMP' }, say: 'The clamp’s off, so the wheel stays on.' }],
      },
    ],
    goal: { came: 'CAMEL', whee: 'WHEEL', clamp: 'CAMP' },
    refusals: { GOD: 'Certain and Poor look at each other, and then at the sky. Better not.', CALME: 'Nobody here is calme.' },
    cast: { wide: [[100, 580, 1.15], [225, 590, 1.05], [1040, 595, 0.8]], tall: [[90, 825, 1], [390, 835, 0.9], [545, 835, 0.65]] },
  },
  {
    id: 'gate',
    name: 'The town gate',
    task: 'Get past the watchman and through the gate.',
    intro: [
      ['Poor', 'The sign says HALT, he’s got a club, and there’s a toll.'],
      ['Certain', 'And nobody can reach the sign, because of the fight.'],
      ['Poor', 'I liked it in the field.'],
    ],
    outro: ['Poor', 'He waved. He waved the bear’s paw as well.'],
    pocket: 1,
    carry: 1,
    things: [
      {
        id: 'sign', forms: ['HALT', 'HAT'], wide: [860, 285, 1], tall: [480, 340, 1.05],
        locks: [{ while: { fight: 'FIGHT' }, say: 'It’s too high up. What this wants is some stairs.' }],
      },
      { id: 'fight', forms: ['FIGHT', 'FLIGHT'], wide: [540, 545, 1.35], tall: [185, 560, 1.25] },
      {
        id: 'club', forms: ['CLUB', 'CUB'], wide: [860, 575, 1.2], tall: [490, 615, 1.1],
        locks: [{ while: { sign: 'HALT' }, say: 'He does what the sign says, and so must you. It says HALT.' }],
      },
      {
        id: 'pay', forms: ['PAY', 'PLAY'], wide: [1065, 575, 1.05], tall: [470, 830, 1.05],
        locks: [{ while: { club: 'CLUB' }, say: 'Hands off the toll box. He’s still got the club.' }],
      },
    ],
    goal: { sign: 'HAT', club: 'CUB', pay: 'PLAY' },
    cast: { wide: [[110, 580, 1.2], [250, 590, 1.1], [365, 600, 0.8]], tall: [[95, 815, 1.05], [215, 825, 1], [320, 835, 0.65]] },
  },
  {
    id: 'bakery',
    name: 'The bakery, open late',
    task: 'You can’t visit a baby without a cake. Help bake one.',
    intro: [
      ['Certain', 'We can’t turn up with nothing. We’ll bring a cake.'],
      ['Poor', 'There’s no flour. There’s a four.'],
      ['Certain', 'Flour in a sack, cake in a pan, pan on a flame. I’ve seen it done.'],
    ],
    outro: ['Certain', 'It’s only slightly on fire. Bring it along.'],
    pocket: 1,
    carry: 1,
    things: [
      {
        id: 'fame', forms: ['FAME', 'FLAME'], wide: [860, 395, 1.2], tall: [490, 395, 1.15],
        locks: [{ to: 'FLAME', while: { flan: 'FAN' }, say: 'That fan would blow it straight out again.' }],
      },
      {
        id: 'flan', forms: ['FLAN', 'FAN'], wide: [605, 385, 1], tall: [250, 385, 1],
        locks: [{ to: 'FAN', while: { fame: 'FLAME' }, say: 'A fan, next to that flame? It’s a small shop.' }],
      },
      {
        id: 'four', forms: ['FOUR', 'FLOUR'], wide: [470, 575, 1.1], tall: [490, 610, 1.05],
        locks: [
          { to: 'FLOUR', while: { slack: 'SLACK' }, say: 'And keep it in what? It’ll go everywhere. Find a sack.' },
          { to: 'FOUR', while: { plan: 'PAN' }, say: 'The baker’s using that.' },
        ],
      },
      {
        id: 'slack', forms: ['SLACK', 'SACK'], wide: [1040, 580, 1.1], tall: [480, 830, 1.05],
        locks: [{ to: 'SLACK', while: { four: 'FLOUR' }, say: 'He’s full of flour. Let him go now and so does all of it.' }],
      },
      {
        id: 'plan', forms: ['PLAN', 'PAN'], wide: [740, 580, 1.1], tall: [180, 610, 1.05],
        locks: [{ to: 'PAN', while: { four: 'FOUR' }, say: 'The baker won’t give up the plan until there’s some flour to go with it.' }],
      },
    ],
    goal: { fame: 'FLAME', four: 'FLOUR', slack: 'SACK', plan: 'PAN' },
    cast: { wide: [[120, 575, 1.2], [265, 585, 1.1], [355, 600, 0.6]], tall: [[95, 820, 1.05], [215, 830, 1], [325, 840, 0.6]] },
  },
  {
    id: 'inn',
    name: 'An inn, with no room',
    task: 'Get in, and get a civil answer.',
    intro: [
      ['Certain', 'We’ll ask here. Somebody will have seen a baby.'],
      ['Poor', 'It’s bolted. There’s an oaf in the hall, and I can hear cymbals.'],
    ],
    outro: ['Poor', 'Round the back, they said. In the stable. They were ever so nice about it.'],
    pocket: 1,
    carry: 1,
    things: [
      { id: 'bolt', forms: ['BOLT', 'BOT', 'BLOT'], wide: [430, 560, 1.15], tall: [180, 590, 1.1] },
      {
        id: 'oaf', forms: ['OAF', 'LOAF'], wide: [660, 565, 1.25], tall: [460, 600, 1.2],
        shown: [{ bolt: 'BOT' }],
        locks: [
          { to: 'OAF', while: { clash: 'CASH' }, say: 'And have him back in the way? No.' },
          { to: 'OAF', while: { peasant: 'PLEASANT' }, say: 'And have him back in the way? No.' },
        ],
      },
      {
        id: 'clash', forms: ['CLASH', 'CASH'], wide: [860, 565, 1], tall: [300, 825, 0.95],
        shown: [{ bolt: 'BOT' }],
        locks: [
          { while: { oaf: 'OAF' }, say: 'There’s no getting past the oaf.' },
          { to: 'CLASH', while: { peasant: 'PLEASANT' }, say: 'And spoil that good mood?' },
        ],
      },
      {
        id: 'peasant', forms: ['PEASANT', 'PLEASANT'], wide: [1050, 565, 1.15], tall: [535, 830, 1.05],
        shown: [{ bolt: 'BOT' }],
        locks: [
          { while: { oaf: 'OAF' }, say: 'There’s no getting past the oaf.' },
          { to: 'PLEASANT', while: { clash: 'CLASH' }, say: 'Nobody could be pleasant through that racket. Or before they’ve been paid.' },
        ],
      },
      { id: 'pane', forms: ['PANE', 'PLANE', 'PANEL'], wide: [430, 280, 0.95], tall: [430, 330, 0.95] },
    ],
    goal: { bolt: 'BOT', oaf: 'LOAF', clash: 'CASH', peasant: 'PLEASANT' },
    refusals: { BOTL: 'So nearly a bottle.' },
    cast: { wide: [[100, 580, 1.2], [225, 590, 1.1], [320, 600, 0.65]], tall: [[80, 820, 1], [180, 830, 0.95], null] },
  },
  {
    id: 'yard',
    name: 'The yard, in the dark',
    task: 'A pig is asleep against the stable door. She’d move for a bowl of peas, if she could see it.',
    intro: [
      ['Poor', 'Somebody’s playing an electric guitar out here, in the wind, in the dark.'],
      ['Certain', 'Then what we need is a lamp. And less wind. And some supper for a pig.'],
    ],
    outro: ['Certain', 'There she goes. After you.'],
    pocket: 1,
    carry: 1,
    things: [
      {
        id: 'wind', forms: ['BLOW', 'BOW', 'BOWL'], wide: [290, 330, 1.05], tall: [180, 350, 1.05],
        locks: [{ to: 'BLOW', while: { amp: 'LAMP' }, say: 'The lamp would go straight out.' }],
      },
      {
        id: 'amp', forms: ['AMP', 'LAMP'], wide: [390, 575, 1.05], tall: [180, 610, 1],
        locks: [{ to: 'LAMP', while: { wind: 'BLOW' }, say: 'It won’t stay lit in this wind.' }],
      },
      {
        id: 'spit', forms: ['SPIT', 'SPLIT', 'SPILT'], wide: [630, 480, 1.1], tall: [470, 440, 1.1],
        shown: [{ amp: 'LAMP' }],
      },
      {
        id: 'pleas', forms: ['PLEAS', 'PEAS'], wide: [670, 612, 0.85], tall: [470, 625, 0.85],
        shown: [{ amp: 'LAMP', spit: 'SPLIT' }, { amp: 'LAMP', pleas: 'PEAS' }],
        locks: [{ to: 'PLEAS', while: { spit: 'SPIT SPILT' }, say: 'The singers have gone in. There’s nobody left to say it.' }],
      },
      { id: 'sow', forms: ['SOW', 'SLOW'], wide: [960, 570, 1.45], tall: [480, 830, 1.25] },
    ],
    goal: { wind: 'BOWL', amp: 'LAMP', pleas: 'PEAS', sow: 'SOW' },
    refusals: { PEALS: 'Peals of what? Laughter? The pig isn’t laughing.' },
    cast: { wide: [[100, 580, 1.15], [215, 590, 1.05], [1150, 612, 0.7]], tall: [[90, 820, 1], [205, 830, 0.95], [310, 840, 0.6]] },
  },
  {
    id: 'stable',
    name: 'The stable',
    task: 'Set the stable to rights, and get a baby to sleep.',
    intro: [
      ['Poor', 'Oh.'],
      ['Certain', 'It isn’t quite how I pictured it. The roof drips, there’s a drummer, and somebody’s brought salmon.'],
      ['Poor', 'Then let’s help.'],
    ],
    outro: ['Poor', 'That was our last L. I don’t mind. It’s the best place for it.'],
    pocket: 1,
    carry: 0,
    things: [
      { id: 'word', forms: ['WORD', 'WORLD'], wide: [600, 215, 1], tall: [330, 290, 1] },
      { id: 'lox', forms: ['LOX', 'OX'], wide: [335, 395, 1.2], tall: [130, 470, 1.1] },
      { id: 'lass', forms: ['LASS', 'ASS'], wide: [945, 395, 1.2], tall: [535, 470, 1.1] },
      {
        id: 'cot', forms: ['COLT', 'COT', 'CLOT'], wide: [600, 470, 1.25], tall: [330, 550, 1.1],
        locks: [{ while: { seep: 'SLEEP' }, say: 'There’s a baby asleep in it.' }],
      },
      {
        id: 'seep', forms: ['SEEP', 'SLEEP'], wide: [770, 330, 0.85], tall: [530, 608, 0.7],
        locks: [
          { to: 'SLEEP', while: { boom: 'BOOM' }, say: 'Not with that drum going.' },
          { to: 'SLEEP', while: { cot: 'COLT CLOT' }, say: 'Sleep where? There’s no cot.' },
          { to: 'SEEP', while: { knee: 'KNEEL' }, say: 'On to their heads? Let them be.' },
        ],
      },
      {
        id: 'boom', forms: ['BOOM', 'BLOOM'], wide: [1090, 590, 1.05], tall: [525, 840, 0.86],
        locks: [{ to: 'BOOM', while: { seep: 'SLEEP' }, say: 'We’ve only just got the baby off.' }],
      },
      {
        id: 'knee', forms: ['KNEE', 'KNEEL'], wide: [185, 595, 1.2], tall: [180, 820, 1.2],
        locks: [{ to: 'KNEEL', while: { seep: 'SEEP' }, say: 'In a puddle? Not until the drip’s seen to.' }],
      },
    ],
    goal: { word: 'WORLD', lox: 'OX', lass: 'ASS', cot: 'COT', seep: 'SLEEP', boom: 'BLOOM', knee: 'KNEEL' },
    cast: { wide: [null, null, [470, 605, 0.75]], tall: [null, null, [345, 840, 0.65]] },
  },
  {
    id: 'sky',
    name: 'The Lend',
    task: 'The angel’s still waiting for that L.',
    intro: [
      ['Angel', 'Well? Did you find one?'],
      ['Certain', 'We found dozens. We gave the last one away.'],
      ['Poor', 'There isn’t an L left anywhere. I’ve looked at everything on this page.'],
    ],
    outro: ['Angel', 'Oh, that’s it. That’s the one.'],
    pocket: 0,
    carry: 0,
    things: [
      { id: 'lend', forms: ['LEND', 'END'], wide: [600, 610, 1], tall: [330, 840, 1] },
      { id: 'sign', forms: ['NOE', 'NOEL'], wide: [600, 425, 1.45], tall: [330, 420, 1.6] },
    ],
    goal: { lend: 'END', sign: 'NOEL' },
    refusals: { NOLE: 'It has to say NOEL. Certain is certain.', NLOE: 'The angel says that’s not how it goes.', LNOE: 'The angel says that’s not how it goes.' },
    cast: { wide: [[270, 560, 1.2], [935, 560, 1.15], [1060, 580, 0.8]], tall: [[140, 700, 1.1], [500, 700, 1.05], [330, 715, 0.7]] },
  },
];
