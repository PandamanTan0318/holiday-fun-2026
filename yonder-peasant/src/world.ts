/** Rooms, things and what is known, with nothing typed and nothing drawn. */

export type RoomId =
  | 'solar' | 'battlements' | 'hall' | 'kitchen' | 'cellar' | 'chapel' | 'courtyard' | 'woodshed'
  | 'gate' | 'deep' | 'crisp' | 'even' | 'fence' | 'fountain' | 'hut';

export type Way = 'north' | 'south' | 'east' | 'west' | 'up' | 'down';

export type Flag =
  | 'told' // The page has looked out, and told the King where the peasant lives.
  | 'bootsOn' // The King has his boots, though he may not have stood up yet.
  | 'out' // The King is walking with the page.
  | 'light' // The page has a candle.
  | 'snuffed' // The wind has had it.
  | 'cushioned' // The cat is on the cushion.
  | 'hugging' // Boleslav has the cat.
  | 'thawed' // The tap runs.
  | 'full' // The jug has wine in it.
  | 'thanked'
  | 'read' | 'shown'
  | 'open' // The gate.
  | 'treading' // In the King's footsteps.
  | 'wolf' // Is a friend.
  | 'twigs' // Have been seen.
  | 'sign' // Has been scraped.
  | 'name' // The page knows it.
  | 'pieDown' | 'wineDown' | 'fire'
  | 'sung' | 'orange' // Given.
  | 'named' // The King knows it.
  | 'spoiled'; // The page said it far too early.

export type Ending = 'dine' | 'bed';

export interface State {
  readonly at: RoomId;
  /** What the page is holding, in the order it was picked up. */
  readonly held: readonly string[];
  /** Things that have been given, used up or put somewhere for good. */
  readonly gone: readonly string[];
  readonly flags: readonly Flag[];
  readonly points: readonly string[];
  readonly seen: readonly RoomId[];
  readonly turns: number;
  readonly cold: number;
  /** The last thing mentioned, for "it". */
  readonly it: string | null;
  /** The last person, for "him". */
  readonly him: string | null;
  readonly hint: { readonly about: string; readonly step: number } | null;
  readonly end: Ending | null;
}

export const START: State = {
  at: 'solar', held: [], gone: [], flags: [], points: [], seen: ['solar'], turns: 0, cold: 0, it: null, him: null, hint: null, end: null,
};

export const has = (state: State, flag: Flag): boolean => state.flags.includes(flag);
export const holds = (state: State, id: string): boolean => state.held.includes(id);

/** What earns points, and what the last page says about the ones that got away. */
export const POINTS: readonly { readonly id: string; readonly worth: number; readonly missed: string }[] = [
  { id: 'told', worth: 3, missed: 'Somebody was out of the window.' },
  { id: 'read', worth: 5, missed: 'The table in the hall was wobbling for a reason.' },
  { id: 'shown', worth: 5, missed: 'The King never got his post.' },
  { id: 'cushion', worth: 5, missed: 'The cat could have been comfier.' },
  { id: 'cat', worth: 7, missed: 'Boleslav went without a cuddle.' },
  { id: 'candle', worth: 3, missed: 'It was dark in the cellar.' },
  { id: 'wine', worth: 7, missed: 'The wine stayed in the barrel.' },
  { id: 'thanks', worth: 7, missed: 'The cook was never thanked.' },
  { id: 'logs', worth: 3, missed: 'The logs stayed in the shed.' },
  { id: 'boots', worth: 4, missed: 'The King went without his boots.' },
  { id: 'gate', worth: 7, missed: 'The porter never opened up.' },
  { id: 'steps', worth: 7, missed: 'You never marked his footsteps.' },
  { id: 'wolf', worth: 6, missed: 'Somebody wanted to play fetch.' },
  { id: 'twigs', worth: 6, missed: 'There was a trail in the Even.' },
  { id: 'sign', worth: 3, missed: 'The sign outside the hut wanted a scrape.' },
  { id: 'fire', worth: 3, missed: 'The fire was never lit.' },
  { id: 'orange', worth: 5, missed: 'Saint Nicholas left an orange. It would have made a good present.' },
  { id: 'sung', worth: 5, missed: 'It was somebody’s birthday, and nobody sang.' },
  { id: 'name', worth: 9, missed: 'The King asked you a question.' },
];
export const MOST = POINTS.reduce((sum, { worth }) => sum + worth, 0);
export const score = ({ points }: Pick<State, 'points'>): number => POINTS.reduce((sum, { id, worth }) => sum + (points.includes(id) ? worth : 0), 0);

const RANKS: readonly [number, string][] = [
  [MOST, 'the Best Page in the Book'], [90, 'a Front Page'], [80, 'a Page Turner'], [60, 'a Full Page'], [40, 'a Half Page'], [20, 'a Dog-Eared Page'], [1, 'a Loose Page'], [0, 'a Blank Page'],
];
export const rank = (points: number): string => RANKS.find(([least]) => points >= least)![1];

export interface Room {
  readonly name: string;
  /** What "go to" calls it. */
  readonly names: readonly string[];
  readonly ways: Partial<Record<Way, RoomId>>;
  /** Words in {braces} can be pressed. {seen|typed} types something else. */
  readonly look: (state: State) => string;
}

const outdoors: readonly RoomId[] = ['courtyard', 'woodshed', 'battlements', 'gate', 'deep', 'crisp', 'even', 'fence', 'fountain'];
export const isOut = (at: RoomId): boolean => outdoors.includes(at);
/** Past the gate. */
export const isAway = (at: RoomId): boolean => ['deep', 'crisp', 'even', 'fence', 'fountain', 'hut'].includes(at);

export const ROOMS: Readonly<Record<RoomId, Room>> = {
  solar: {
    name: 'The King’s chamber',
    names: ['solar', 'chamber', 'bedroom', 'kings chamber', 'kings room', 'room'],
    ways: { up: 'battlements', down: 'hall' },
    look: (state) =>
      has(state, 'out')
        ? `The {King} has one more look out of the {window}, from habit. The {fire} is low, and the {tapestry} hasn’t got any better.${holds(state, 'penny') || state.gone.includes('penny') ? '' : ` There’s a ${holds(state, 'cushion') || state.gone.includes('cushion') ? '{penny}' : '{cushion}'} on the {window seat|seat}.`} Stairs go up to the battlements and down to the hall.`
        : `There’s a good {fire}, a bad {tapestry} and one tall {window}. {King Wenceslas|king} is looking out of it, ${has(state, 'bootsOn') ? 'in his {boots}' : 'in his {slippers}'}. He has been looking out of it since lunch.${holds(state, 'cushion') || state.gone.includes('cushion') ? (holds(state, 'penny') || state.gone.includes('penny') ? '' : ' There’s a {penny} on the {window seat|seat}.') : ' There’s a fat {cushion} on the {window seat|seat}.'} Stairs go up to the battlements and down to the hall.`,
  },
  battlements: {
    name: 'The battlements',
    names: ['battlements', 'roof', 'tower', 'top'],
    ways: { down: 'solar' },
    look: (state) =>
      `The wind up here has come a long way to see you. There’s a frozen {flag}, some {icicles}, and all of {Bohemia}, in white.${state.gone.includes('boots') || holds(state, 'boots') ? '' : ' Somebody has left a pair of enormous {boots} out in the snow.'} The stairs go down.`,
  },
  hall: {
    name: 'The great hall',
    names: ['hall', 'great hall'],
    ways: { up: 'solar', west: 'kitchen', east: 'chapel', south: 'courtyard' },
    look: (state) =>
      `The feast is over, and the {guests} are asleep in it. A {minstrel} is still playing, in case. ${
        has(state, 'hugging')
          ? '{Boleslav}, the King’s brother, is asleep with a {cat} in his arms, and smiling, which nobody has seen before.'
          : '{Boleslav}, the King’s brother, is asleep too, with his arms round a {jug}.'
      } The {long table|table} ${holds(state, 'letters') ? 'wobbles.' : 'has some {paper|letters} folded up under one leg.'} The kitchen is west, the chapel is east, the courtyard is south, and stairs go up.`,
  },
  kitchen: {
    name: 'The kitchen',
    names: ['kitchen'],
    ways: { east: 'hall', down: 'cellar' },
    look: (state) =>
      `It’s hot, and there are two hundred {dirty plates|plates}. The {cook} is sitting among them, ${has(state, 'thanked') ? 'humming.' : 'looking at nothing.'}${has(state, 'thanked') ? '' : ' On the shelf behind her is one last {pie}.'} Steps go down to the cellar, and the hall is east.`,
  },
  cellar: {
    name: 'The cellar',
    names: ['cellar', 'wine cellar'],
    ways: { up: 'kitchen' },
    look: (state) =>
      has(state, 'light')
        ? `${has(state, 'snuffed') ? 'By the light from the kitchen you can see' : 'Your {candle} shows you'} one very large {barrel} with a ${has(state, 'thawed') ? '{tap}, dripping' : 'frozen {tap}'}, and one very small {mouse}, who would rather you hadn’t. The steps go up.`
        : 'It’s dark. It’s the sort of dark that has things to bang your shin on. The steps go up.',
  },
  chapel: {
    name: 'The chapel',
    names: ['chapel', 'church'],
    ways: { west: 'hall' },
    look: (state) => `It’s quiet enough to hear the wax. {Saint Stephen|saint} stands in the corner, since it’s his day${has(state, 'light') ? '' : ', and somebody has lit him a {candle}'}. There’s a {poor box|box} by the door. The hall is west.`,
  },
  courtyard: {
    name: 'The courtyard',
    names: ['courtyard', 'yard'],
    ways: { north: 'hall', east: 'woodshed', south: 'gate' },
    look: (state) =>
      `The {snow} lies round about here, with great big {drifts|snow} in the corners.${has(state, 'out') ? ' Wherever the King has walked, his {footsteps} are steaming.' : ' There’s a {snowman}, with a crown on.'} The hall is north, the woodshed is east, and the castle gate is south.`,
  },
  woodshed: {
    name: 'The woodshed',
    names: ['woodshed', 'shed', 'wood shed'],
    ways: { west: 'courtyard' },
    look: (state) =>
      state.gone.includes('logs') || holds(state, 'logs')
        ? `There’s ${holds(state, 'cat') || has(state, 'hugging') ? 'not much left but sawdust' : 'a {cat} on a {cushion}, and some sawdust'}, and a {robin}. The courtyard is west.`
        : `It smells of Christmas. There’s a stack of {pine logs|logs}${holds(state, 'cat') || has(state, 'hugging') ? '' : has(state, 'cushioned') ? ', and next to it a {cat} on a {cushion}, asleep' : ', and on top of it a {cat}, asleep'}. A {robin} is on the handle of the {spade}. The courtyard is west.`,
  },
  gate: {
    name: 'The castle gate',
    names: ['gate', 'castle gate', 'gatehouse'],
    ways: { north: 'courtyard', south: 'deep' },
    look: (state) =>
      has(state, 'open')
        ? 'The {gate} is open, and the night is coming in. The {porter} is holding it for you, sideways, with his good side out. The snow is south and the courtyard is north.'
        : 'The {gate} is shut, and the {porter} is sitting against it with a {lantern} and a list. The courtyard is north. Everything else in the world is south.',
  },
  deep: {
    name: 'The Deep',
    names: ['deep'],
    ways: { north: 'gate', south: 'crisp' },
    look: (state) =>
      has(state, 'treading')
        ? 'The {snow} is over your head on both sides, but the King’s {footsteps} go through it like a row of warm baths. They go south. The castle is north.'
        : 'The {snow} comes up to your chin. The {King} is striding off south through it as if it were a carpet, leaving {footsteps} the size of bathtubs. It’s very cold, and getting darker. The castle is north.',
  },
  crisp: {
    name: 'The Crisp',
    names: ['crisp'],
    ways: { north: 'deep', south: 'even' },
    look: (state) =>
      `The {snow} here has a crust on it. Every step sounds like somebody eating toast in church. ${has(state, 'wolf') ? 'The {wolf} is running round you in circles.' : 'There’s a {wolf} in the way, and it’s looking at you with its head low.'} The Deep is north and the Even is south.`,
  },
  even: {
    name: 'The Even',
    names: ['even'],
    ways: { north: 'crisp' },
    look: (state) =>
      `There’s nothing here. It’s perfectly flat and perfectly white, and it’s the same in every direction, including up. ${has(state, 'twigs') ? 'A trail of {twigs} goes off across the {snow}.' : 'You could walk across this {snow} all night, and by the look of it people have.'} Far behind you is one small {light}.`,
  },
  fence: {
    name: 'The forest fence',
    names: ['fence', 'forest fence'],
    ways: { north: 'even', east: 'fountain' },
    look: () => 'This is the {forest fence|fence}, with the {forest} right against it and the {mountain} on top. It’s all exactly where you said it would be, and you’re as surprised as anyone. A path goes east along the fence, and the Even is north.',
  },
  fountain: {
    name: 'Saint Agnes’ fountain',
    names: ['fountain', 'saint agnes fountain', 'st agnes fountain'],
    ways: { west: 'fence', south: 'hut' },
    look: (state) =>
      `The {fountain} has frozen in the middle of a splash. Behind it is a very small {hut} with a very small {window}, a {door}, and a wooden {sign} ${has(state, 'sign') ? 'that says STEPHEN’S' : 'covered in frost'}. ${has(state, 'fire') ? 'Smoke is coming out of the {chimney}, in one long happy line.' : 'There’s no smoke from the {chimney}.'} The door is south and the fence is west.`,
  },
  hut: {
    name: 'The hut',
    names: ['hut', 'house', 'cottage'],
    ways: { north: 'fountain' },
    look: (state) =>
      `It’s one room, and it’s all been tidied. The {table} is laid for twelve, with a {paper hat|hats} on every plate. ${has(state, 'pieDown') || has(state, 'wineDown') ? `On it ${has(state, 'pieDown') && has(state, 'wineDown') ? 'are the {pie} and the {wine|jug}' : has(state, 'pieDown') ? 'is the {pie}' : 'is the {wine|jug}'}. ` : ''}${has(state, 'fire') ? 'The {fire|hearth} is roaring. ' : 'The {hearth} is swept, and cold. '}The {peasant} doesn’t know what to do with his hands. Neither does the {King}. There’s a stool by the {window}.`,
  },
};

export interface Thing {
  readonly id: string;
  /** Nouns first. Every word in any of them counts as one of its words. */
  readonly names: readonly string[];
  /** What the page would call it: "the pie". */
  readonly called: string;
  readonly at: readonly RoomId[];
  readonly look: string | ((state: State) => string);
  readonly who?: true;
  /** It can be picked up, once whatever is in the way is out of it. */
  readonly carry?: true;
}

const thing = (id: string, names: string, called: string, at: string, look: Thing['look'], more: Pick<Thing, 'who' | 'carry'> = {}): Thing => ({
  id, names: names.split(','), called, at: at.split(' ').filter(Boolean) as RoomId[], look, ...more,
});
const who = { who: true } as const;
const carry = { carry: true } as const;

export const THINGS: readonly Thing[] = [
  thing('king', 'king,wenceslas,king wenceslas,good king wenceslas,sire,majesty,monarch,master', 'the King', 'solar', (state) =>
    has(state, 'out')
      ? 'He’s striding about in his boots with his crown on crooked. He hasn’t been out for a while, and he’s having a lovely time.'
      : 'He’s large, kind and good, in that order. He’s in his dressing gown and his crown, and there’s a patch of steam on the window where he’s been breathing.', who),
  thing('window', 'window,windows,glass,pane,view', 'the window', 'solar', 'You look out. (It’s what windows are for.)'),
  thing('seat', 'seat,window seat', 'the window seat', 'solar', (state) => (holds(state, 'cushion') || state.gone.includes('cushion') ? (holds(state, 'penny') || state.gone.includes('penny') ? 'It’s a stone seat, with a royal dent in it.' : 'It’s a stone seat. There’s a {penny} on it, where the cushion was.') : 'It’s a stone seat with a {cushion} on it.')),
  thing('cushion', 'cushion,pillow,fat cushion,velvet cushion', 'the cushion', 'solar', (state) => (has(state, 'cushioned') ? 'It’s a velvet cushion with a cat on it. It’s hard to see where one stops.' : 'It’s red velvet, stuffed with goose, and warm from the fire.'), carry),
  thing('penny', 'penny,coin,money,silver penny', 'the penny', 'solar', 'It has the King’s head on it, from the side. It’s a good likeness, especially the nose.', carry),
  thing('fire', 'fire,fireplace,flames', 'the fire', 'solar', 'It’s down to its last log. The King doesn’t like to bother anybody.'),
  thing('tapestry', 'tapestry,bad tapestry', 'the tapestry', 'solar', 'It shows the King doing something brave with a dragon. He says he was mostly just standing near it.'),
  thing('slippers', 'slippers,slipper', 'the slippers', 'solar', (state) => (holds(state, 'slippers') ? 'They have little crowns on the toes. They’re still warm.' : 'They have little crowns on the toes. You couldn’t go out in the snow in those.'), carry),
  thing('peasant-far', 'peasant,man,poor man,yonder peasant,figure', 'the peasant', 'solar battlements', (state) => (has(state, 'told') ? 'He’s very small from here. He keeps bending down for a stick, and he keeps stopping to look up at the castle.' : 'You’d have to look out of the window.')),

  thing('flag', 'flag,frozen flag', 'the flag', 'battlements', 'It has frozen solid, halfway through a flutter. The lion on it looks embarrassed.'),
  thing('icicles', 'icicles,icicle', 'the icicles', 'battlements', 'They’re as long as you are. You decide that they’re better up here than down there.'),
  thing('bohemia', 'bohemia,view,kingdom,land,country,mountain,forest,hut', 'Bohemia', 'battlements', (state) => `It’s all white. A good league away, right against the forest fence, there’s one hut with ${has(state, 'fire') ? 'smoke coming out of it, for once' : 'no smoke coming out of it'}.`),
  thing('boots', 'boots,boot,enormous boots,big boots', 'the boots', 'battlements', (state) => (has(state, 'bootsOn') ? 'They fit him, which is more than they’d do for anybody else.' : 'You remember these. The King put them out on the sixth of December, for Saint Nicholas to fill, and then he couldn’t find his boots. They’re the size of buckets.'), carry),
  thing('orange', 'orange,fruit', 'the orange', '', 'It’s the only orange in Bohemia. It’s nearly too bright to look at. It was in the toe of the left boot, where Saint Nicholas puts them.', carry),

  thing('guests', 'guests,guest,bishop,bishops,people,sleepers,feast', 'the guests', 'hall', 'There are two hundred of them, with a bishop here and there. One of them is using a trifle as a pillow.', who),
  thing('minstrel', 'minstrel,lute,musician,singer,bard,song,carol', 'the minstrel', 'hall', 'He has a lute and a faraway look. He’s singing about a king who looks out of a window, and as far as you can tell he’s making it up just before it happens. If you ever want a HINT, he’s your man.', who),
  thing('boleslav', 'boleslav,brother,uncle,kings brother', 'Boleslav', 'hall', (state) => (has(state, 'hugging') ? 'He’s fast asleep with his nose in the cat. All the lines have gone out of his forehead. You have a feeling that this is going to save everybody a lot of trouble in a few years.' : 'He’s the King’s brother, and he’s always so cross. Even asleep, he’s cross, and he’s holding that {jug} as if it’s the only thing that was ever nice to him.'), who),
  thing('jug', 'jug,flagon,wine,jug of wine,pitcher,bottle', 'the jug', 'hall', (state) => (has(state, 'full') ? 'It’s a big brown jug, full to the brim with red wine.' : `It’s a big brown jug, and it’s empty.${holds(state, 'jug') ? '' : ' It has two arms round it.'}`), carry),
  thing('table', 'table,long table,leg,table leg', 'the table', 'hall', (state) => (holds(state, 'letters') ? 'It wobbles. A pear rolls slowly to one end, thinks, and rolls back.' : 'It’s sixty feet long and has one bad leg. Somebody has propped it up with a thick wad of folded {paper|letters}.')),
  thing('letters', 'letters,letter,paper,papers,invitation,invitations,post,mail,envelope,wad,folded paper', 'the letters', 'hall', (state) => (has(state, 'read') ? 'There are eleven, one for every year. “You are warmly invited to the Feast of Stephen. Do come. Bring a bottle.” The last one just says “Do come.” There’s a hole where the table leg stood on the name.' : 'There are eleven of them, folded small, all addressed to the King. None of them has been opened. You could READ them.'), carry),

  thing('cook', 'cook,chef', 'the cook', 'kitchen', (state) => (has(state, 'thanked') ? 'She’s pink, and she’s humming. She has started on tomorrow’s bread, for fun.' : 'She has been up since Tuesday. She made a dinner for two hundred people, and they ate it, and then they went to sleep. Not one of them said a word about it.'), who),
  thing('pie', 'pie,flesh,meat,food,last pie,ham', 'the pie', 'kitchen', 'It’s the size of a cartwheel. There’s a pastry king on the lid, looking out of a pastry window.', carry),
  thing('plates', 'plates,plate,dirty plates,dishes,washing up', 'the plates', 'kitchen', 'Every one of them has been scraped clean, which is a kind of compliment, but not the kind that you can hear.'),

  thing('barrel', 'barrel,cask,wine', 'the barrel', 'cellar', 'It says WINE on it, and under that, in smaller letters, FOR BEST.'),
  thing('tap', 'tap,frozen tap,spigot,ice', 'the tap', 'cellar', (state) => (has(state, 'thawed') ? 'It’s dripping, in a helpful way.' : 'It has a beard of ice, and it won’t turn.')),
  thing('mouse', 'mouse', 'the mouse', 'cellar', 'It’s holding a crumb behind its back.'),
  thing('dark', 'dark,darkness', 'the dark', 'cellar', 'It’s all you can see.'),

  thing('saint', 'saint,saint stephen,st stephen,statue', 'Saint Stephen', 'chapel', 'It’s his feast today, so somebody has dusted him. The label says SAINT STEPHEN, 26 DECEMBER. He has the look of a man whose birthday is always the day after a bigger one.'),
  thing('candle', 'candle,light,flame', 'the candle', 'chapel', (state) => (has(state, 'snuffed') ? 'It’s gone out. The wind outside the gate saw to that.' : 'It’s fat and yellow, and it’s good for hours.'), carry),
  thing('box', 'box,poor box', 'the poor box', 'chapel', 'It says FOR THE POOR. Somebody has given a button, and it’s got stuck in the slot. There’s a queue of things behind it.'),

  thing('snow', 'snow,drifts,drift,snowball,crust,trail', 'the snow', 'battlements courtyard woodshed gate deep crisp even fence fountain', (state) =>
    state.at === 'even' ? '' : state.at === 'deep' ? 'It’s deep.' : state.at === 'crisp' ? 'It’s crisp.' : 'It’s deep, and crisp, and even. The minstrel has put it very well.'),
  thing('snowman', 'snowman,crown', 'the snowman', 'courtyard', 'You made him. He’s got a paper crown and he’s looking out. The King was so pleased that he saluted it.'),
  thing('footsteps', 'footsteps,footstep,footprints,footprint,steps,prints,tracks,dinted snow', 'the footsteps', '', 'They’re huge, and there’s steam coming off them. You put a hand in one. It’s warm! It’s as warm as a bath.'),
  thing('sky', 'sky,moon,stars,frost,wind', 'the sky', 'battlements courtyard gate deep crisp even fence fountain', 'The moon is very bright tonight, though the frost is cruel.'),

  thing('cat', 'cat,kitty,puss,ginger cat,cat on cushion', 'the cat', 'woodshed', (state) => (has(state, 'hugging') ? 'It’s purring so loudly that the spoons are moving.' : has(state, 'cushioned') ? 'It’s asleep on the cushion, in a perfect circle. You could pick up the whole thing.' : 'It’s large and ginger. It has found the softest log and it isn’t happy with it. It opens one eye, in case you’ve brought something better.'), who),
  thing('logs', 'logs,log,pine logs,pine,wood,firewood,fuel,winter fuel,stick,sticks,stack', 'the pine logs', 'woodshed', 'They’re good dry pine, and they’d burn like anything.', carry),
  thing('robin', 'robin,bird', 'the robin', 'woodshed', 'It looks at you, first with one side and then with the other. It would like to be on the front of something.'),
  thing('spade', 'spade,shovel,handle', 'the spade', 'woodshed', 'It belongs to the robin, really.'),

  thing('gate', 'gate,castle gate,portcullis,doors,bolt', 'the gate', 'gate', (state) => (has(state, 'open') ? 'It’s open.' : 'It’s oak, a foot thick, and it has a porter against it.')),
  thing('porter', 'porter,guard,gatekeeper,watchman', 'the porter', 'gate', 'He has a big moustache and a small lantern. On his list it says: NOBODY OUT. KING’S ORDERS. Under that are four marks, and the words MEN SAYING THEY’RE THE KING.', who),
  thing('lantern', 'lantern,lamp,list', 'the lantern', 'gate', 'It’s the porter’s. He says that there’s a form.'),

  thing('wolf', 'wolf,dog,shape,beast', 'the wolf', 'crisp', (state) => (has(state, 'wolf') ? 'Its tongue is hanging out. It’s got a stick, and it’s got friends.' : 'It’s big and grey, with its head low and its back end up. It isn’t looking at the pie. It isn’t even looking at your throat. It’s looking very hard at the {logs}.'), who),

  thing('twigs', 'twigs,twig,stick,sticks,trail,winter fuel', 'the twigs', 'even', (state) => (has(state, 'twigs') ? 'Somebody has walked this way with an armful of winter fuel and a hole in the armful. The trail goes off to the south-ish.' : 'What twigs?')),
  thing('light', 'light,castle,small light,window', 'the light', 'even', 'It’s the King’s window. He left the fire in. It looks very far away and, from here, a bit lonely.'),
  thing('nothing', 'nothing', 'the nothing', 'even', 'It’s very well done.'),

  thing('fence', 'fence,forest fence,path', 'the fence', 'fence fountain', 'It’s a good fence. It’s right against the forest.'),
  thing('forest', 'forest,trees,tree,wood', 'the forest', 'fence', 'It’s dark, and full of trees keeping still.'),
  thing('mountain', 'mountain', 'the mountain', 'fence', 'You’re underneath it. You did say.'),
  thing('fountain', 'fountain,splash,agnes,saint agnes,water,ice', 'the fountain', 'fountain', 'Saint Agnes is holding a lamb, and they both have icicles on their chins. The splash is still in the air, waiting for April.'),
  thing('hut', 'hut,house,cottage,dwelling', 'the hut', 'fountain', 'It’s about as big as the King’s bed. The step has been swept, and there’s a holly wreath, and there’s a little path through the snow, just in case.'),
  thing('door', 'door', 'the door', 'fountain', 'It’s shut. You could KNOCK.'),
  thing('hutwindow', 'window,small window', 'the window', 'fountain', 'There’s a face at it. It goes away again very quickly.'),
  thing('sign', 'sign,wooden sign,frost,board', 'the sign', 'fountain', (state) => (has(state, 'sign') ? 'It says STEPHEN’S. Under that, in newer paint, it says ALL WELCOME.' : 'There’s something painted on it, but it’s under half an inch of frost.')),
  thing('chimney', 'chimney,smoke', 'the chimney', 'fountain', (state) => (has(state, 'fire') ? 'It’s smoking away as if it had never stopped.' : 'It’s got snow in it. He must have run out of wood, or been saving it for something.')),

  thing('peasant', 'peasant,stephen,man,poor man,host', 'the peasant', 'hut', (state) => `${has(state, 'name') ? 'Stephen has' : 'He has'} a grey beard, a clean collar and a paper hat, and he’s looking at the King as if he’s seen him somewhere before. A good league off, probably, and in a window.`, who),
  thing('huttable', 'table,plates,chairs,chair,plate', 'the table', 'hut', (state) => (has(state, 'pieDown') && has(state, 'wineDown') ? 'It looks like a feast now.' : 'It’s laid for twelve, with every kind of chair, and a bucket. There’s nothing on the plates.')),
  thing('hats', 'hats,hat,paper hat,paper hats,crown', 'the paper hats', 'hut', 'He’s made them himself. They’ve been folded and unfolded a good few times. Eleven, you’d guess.'),
  thing('hearth', 'hearth,fire,fireplace,grate', 'the hearth', 'hut', (state) => (has(state, 'fire') ? 'It’s blazing, and the wolf has the best bit of the rug.' : 'It’s been swept out ready. There are nine small wet twigs in it, trying their best.')),
  thing('hutlookout', 'window,stool,castle,light', 'the window', 'hut', 'You sit on the stool and look out. There’s the snow, and the hill, and the castle. There’s one light in it, high up, and it’s the King’s. Whoever sits here must have seen him standing there every night for years.'),
];

export const BY_ID: ReadonlyMap<string, Thing> = new Map(THINGS.map((one) => [one.id, one]));

/** Which things can be seen or touched from where the page is. */
export function here(state: State): readonly Thing[] {
  const dark = state.at === 'cellar' && !has(state, 'light');
  return THINGS.filter(({ id, at }) => {
    if (state.held.includes(id)) return true;
    if (dark) return id === 'dark';
    if (id === 'king') return has(state, 'out') ? true : at.includes(state.at);
    if (id === 'wolf') return has(state, 'wolf') ? isAway(state.at) : at.includes(state.at);
    if (id === 'footsteps') return has(state, 'out') && isOut(state.at) && !['woodshed', 'battlements'].includes(state.at);
    if (id === 'boots') return has(state, 'bootsOn') ? has(state, 'out') || state.at === 'solar' : state.at === 'battlements';
    if (id === 'cat') return has(state, 'hugging') ? state.at === 'hall' : at.includes(state.at);
    if (id === 'cushion') return has(state, 'hugging') ? false : has(state, 'cushioned') ? state.at === 'woodshed' : at.includes(state.at);
    if (id === 'penny') return at.includes(state.at) && !state.gone.includes('penny') && (holds(state, 'cushion') || state.gone.includes('cushion'));
    if (id === 'pie') return has(state, 'pieDown') ? state.at === 'hut' : at.includes(state.at);
    if (id === 'jug') return has(state, 'wineDown') ? state.at === 'hut' : at.includes(state.at);
    if (id === 'slippers') return at.includes(state.at) && !has(state, 'bootsOn');
    if (id === 'peasant-far') return at.includes(state.at) && !has(state, 'open');
    if (id === 'dark') return false;
    if (id === 'twigs') return state.at === 'even' && has(state, 'twigs');
    if (state.gone.includes(id)) return false;
    return at.includes(state.at);
  });
}
