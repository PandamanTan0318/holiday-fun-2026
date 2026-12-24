import { hint } from './hints';
import { match, parse, room, split, type Command } from './words';
import { BY_ID, MOST, POINTS, ROOMS, START, has, here, holds, isAway, isOut, rank, score, type Flag, type RoomId, type State, type Thing, type Way } from './world';

export interface Line {
  /** `place` is the name of a room, and `meta` is the machine talking. */
  readonly kind: 'typed' | 'place' | 'text' | 'meta' | 'score' | 'end';
  readonly text: string;
}
/** What the page around the game has to do something about. */
export type Aside = 'undo' | 'restart' | 'help' | 'map';
export interface Turn {
  readonly state: State;
  readonly lines: readonly Line[];
  readonly aside?: Aside;
}

interface Change {
  readonly say: string;
  readonly flags?: readonly Flag[];
  readonly take?: readonly string[];
  readonly gone?: readonly string[];
  readonly points?: readonly string[];
  readonly to?: RoomId;
  readonly end?: State['end'];
  /** It takes no time. */
  readonly free?: boolean;
}

const add = <T>(list: readonly T[], more: readonly T[] = []): readonly T[] => [...list, ...more.filter((one) => !list.includes(one))];
const cap = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);
const list = (names: readonly string[]): string => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`);

export const ways = (state: State): Partial<Record<Way, RoomId>> => (state.at === 'even' && state.points.includes('twigs') ? { ...ROOMS.even.ways, south: 'fence' } : ROOMS[state.at].ways);
const called = (state: State, one: Thing): string => (one.id === 'peasant' && has(state, 'name') ? 'Stephen' : one.called);
/** The King is dressed, provisioned and about to go. */
const provisioned = (state: State): boolean => holds(state, 'pie') && holds(state, 'logs') && holds(state, 'jug') && has(state, 'full');

export function opening(): readonly Line[] {
  return [
    { kind: 'text', text: 'Bohemia, the Feast of Stephen, about teatime. You’re the page. It isn’t a big part, but you’re in every scene.' },
    { kind: 'place', text: ROOMS.solar.name },
    { kind: 'text', text: ROOMS.solar.look(START) },
    { kind: 'text', text: '“Hither, page, and stand by me,” says the {King}. “If thou know’st it, telling. Yonder {peasant}, who is he?” You’d better look out of the {window}.' },
  ];
}

const FINALE = (state: State): string => {
  const parts = [
    `“Sire,” you say, “this is Stephen.” The King takes his crown off, because it’s rude to wear one indoors, and Stephen gives him a paper one. “I’ve seen you,” says Stephen. “Up there. One light on, and one fellow at the window, every night, for years. I used to say to myself, who is he? But there was nobody here to ask.”`,
    has(state, 'shown')
      ? '“I got your invitations,” says the King. “All of them. Today.” He’s gone the colour of the wine. “I’m eleven years late.” “You brought a bottle, though,” says Stephen.'
      : '“You must have had my invitations,” says Stephen. “Eleven of them.” The King looks at you. You think about the table in the hall, and one leg of it in particular.',
    `So you dine, all ${has(state, 'wolf') ? 'four of you, counting the {wolf}, and everybody does count the {wolf}' : 'three of you'}. ${has(state, 'orange') ? 'The orange goes round one piece at a time, to make it last. ' : ''}${has(state, 'sung') ? 'There’s more singing. ' : ''}The King does his dragon story, and admits that he was only standing near it.`,
    'It’s very late when somebody thinks of the window. A good league off, the castle is dark, for once. There’s nobody up there looking out. He’s come to see for himself.',
  ];
  return parts.join('\n');
};

// ---------------------------------------------------------------- What people say

const topicOf = (text: string, whom = ''): string => {
  const about: readonly [RegExp, string][] = [
    [whom === 'peasant' ? /\b(name|who (is|are|he)|who$|called|himself|yourself)\b|\bwho$/ : /\b(name|who|called|himself|he|peasant|man)\b/, 'who'], [/\b(birthday|feast|day|party|saint|hats?|invitations?|letters?|post|paper)\b/, 'feast'], [/\b(window|castle|light|king|wenceslas|monarch|sire)\b/, 'king'],
    [/\b(pie|flesh|food|meat|dinner)\b/, 'pie'], [/\b(wine|jug|drink|bottle|barrel|tap)\b/, 'wine'], [/\b(logs?|wood|fuel|pine|fire|twigs?|sticks?)\b/, 'logs'], [/\b(boots?|slippers?)\b/, 'boots'], [/\b(cat)\b/, 'cat'], [/\b(boleslav|brother)\b/, 'boleslav'],
    [/\b(gate|way|out|outside|key)\b/, 'gate'], [/\b(cook)\b/, 'cook'], [/\b(song|lute|music|carol|verse|hint|help|clue)\b/, 'song'], [/\b(snow|weather|night|cold|wolf|footsteps?)\b/, 'snow'],
  ];
  return about.find(([test]) => test.test(text))?.[1] ?? '';
};

function speak(state: State, one: Thing, about: string): Change {
  const topic = topicOf(about, one.id);
  switch (one.id) {
    case 'king': {
      if (state.at === 'hut') return { say: dinner(state) ? '“Page,” whispers the King, out of the side of his crown. “Yonder peasant. Who IS he?” It would be good manners to introduce them.' : '“I’m so pleased we came,” says the King. “Are we going to feed him, page? I said that we’d see him dine.”' };
      if (has(state, 'out')) return { say: topic === 'boots' ? '“Lovely and roomy,” says the King. “Walk behind me, page, if thou art cold. Tread in my footsteps. I’m told I’m a very warm person.”' : '“Isn’t it all BIG?” says the King. He means outdoors.' };
      if (!has(state, 'told')) return { say: '“Yonder {peasant},” says the King. “Out there in the snow. Who is he? Where and what his dwelling? Have a look, page. My breath’s got all over the good bit of the {window}.”' };
      if (ready(state)) return setOff();
      if (topic === 'boots') return { say: has(state, 'bootsOn') ? '“Best boots I ever had,” he says.' : '“I had some lovely boots,” says the King. “I put them out for Saint Nicholas, and I’ve never seen them since. Somewhere high up, so that he’d notice.”' };
      if (topic === 'boleslav') return { say: '“My brother’s a bit cross,” says the King. “I expect it’s nothing. He just needs something to love.”' };
      if (topic === 'feast') return { say: has(state, 'read') && !has(state, 'shown') ? '“What post?” says the King. You could show him.' : '“It’s the Feast of Stephen,” says the King. “I’ve never liked to ask who that is.”' };
      if (topic === 'who') return { say: '“You know his address to the nearest fountain,” says the King, “but not his name. Never mind. We’ll go and ask him.”' };
      const wants = [holds(state, 'pie') ? '' : 'flesh', holds(state, 'jug') && has(state, 'full') ? '' : 'wine', holds(state, 'logs') ? '' : 'pine logs'].filter(Boolean);
      return { say: wants.length ? `“Bring me ${list(wants)}, page,” says the King. “Thou and I shall see him dine.${has(state, 'bootsOn') ? '”' : ' And if you should see my boots…”'}` : '“That’s everything!” says the King. “Now, I can’t go out in {slippers}. I did have some boots. I put them out for Saint Nicholas, somewhere high up, so that he’d notice.”' };
    }
    case 'cook':
      if (has(state, 'thanked')) return { say: topic === 'wine' ? '“Down the steps,” says the cook. “The tap freezes up. You want a flame on that.”' : '“Two hundred dinners,” says the cook, “and one thank you. That’s all it takes, you know. It isn’t much.”' };
      if (topic === 'pie') return { say: '“Everybody WANTS pie,” says the cook. “They all want it. Two hundred of them, and not one of them said a word when they’d had it.” She puts a hand over it.' };
      if (topic === 'wine') return { say: '“Down the steps,” says the cook. “Mind, it’s dark.”' };
      return { say: '“Oh, it’s you,” says the cook. “Did they like it? They didn’t say. Nobody ever does say.”' };
    case 'minstrel':
      return topic && topic !== 'song' ? { say: '“I only do the one song,” says the minstrel. “But it’s about everything. Ask me for a HINT and I’ll give you the next verse.”' } : { ...hinted(state) };
    case 'boleslav':
      return { say: has(state, 'hugging') ? '“Mmf,” says Boleslav. “Who’s a good boy?” He may mean anybody.' : '“Mmf,” says Boleslav, and holds the {jug} tighter. “Mine.”' };
    case 'guests':
      return { say: '“Couldn’t eat another thing,” says a bishop, and is gone again.' };
    case 'cat':
      return { say: 'You tell the cat all about it. The cat looks at a place slightly behind you.' };
    case 'porter':
      if (has(state, 'open')) return { say: '“Mind how you go, Your Majesty,” says the porter. “And you, small one.”' };
      return { say: has(state, 'out') ? '“Nobody out. King’s orders,” says the porter. “But I AM the King,” says the King. “’Course you are, sir,” says the porter. “We’ve had four tonight. I’d need to see a likeness.”' : '“Nobody out. King’s orders,” says the porter. “If it’s for the King, he can come and tell me himself.”' };
    case 'wolf':
      return { say: has(state, 'wolf') ? 'The wolf says “Wuff,” quite clearly.' : 'You say “Nice dog.” The wolf’s ears go up a very little, and its eyes go back to the {logs}.' };
    case 'peasant':
      if (has(state, 'out') && topic === 'who' && !/\bking\b/.test(about)) return { say: '“Stephen,” says the peasant. “Same as the day. It’s my birthday. I do put it in the invitations, but I think it confuses people.” You look at the twelve plates. You look at the {King}, who is dying to be told.', flags: ['name'] };
      if (topic === 'feast') return { say: `“It’s my birthday,” he says. “I ask everybody, every year. The hats are from the first one.” ${has(state, 'shown') ? 'The King makes a small noise.' : '“I expect that people are busy.”'}` };
      if (topic === 'king') return { say: '“I like to see that light on,” he says. “I always think, well, there’s two of us up.”' };
      if (topic === 'logs') return { say: '“I’ve been saving up twigs,” he says. “I like to have it warm, in case somebody comes.”' };
      return { say: '“Come in, come in,” says the peasant. “Sit anywhere. Not the bucket. Well, the bucket’s very good, actually.”' + (has(state, 'name') ? ' He keeps looking at the King.' : ' He hasn’t said his {name|ask the peasant his name}. You could ask.') };
    default:
      return { say: `You have a word with ${called(state, one)}. It’s a bit one-sided.` };
  }
}

const dinner = (state: State): boolean => has(state, 'pieDown') && has(state, 'wineDown') && has(state, 'fire');
function hinted(state: State): Change & { readonly hint: State['hint'] } {
  const { text, next } = hint(state);
  return { say: text, hint: next, free: true };
}

/** Somebody says who the peasant is. */
function name(state: State, to: Thing | null, said: string): Change {
  if (to && to.id !== 'king') return { say: to.id === 'peasant' ? '“That’s me,” says Stephen.' : `${cap(called(state, to))} nods, but it’s the King who asked.` };
  if (!/\bstephen\b/.test(said)) return { say: '“Is that his name?” says the King. You admit that it probably isn’t.' };
  // It says so on the hut, for anyone who has scraped it.
  if (!has(state, 'name') && !(has(state, 'sign') && state.at === 'hut') && state.at !== 'solar') return { say: state.at === 'hut' ? '“Is he?” whispers the King. “Hadn’t you better ask him?”' : '“Stephen?” says the King. “He might be. We’ll ask him, when we get there.”' };
  if (!has(state, 'name') && !(has(state, 'sign') && state.at === 'hut'))
    return { say: '“Stephen,” you say. The King looks at the window, and then at you. “How can you possibly know that?” he says. You can’t. It feels like something that you found out later. “Well, we shall go and ask him,” says the King, “and do it properly.”', flags: ['spoiled'] };
  if (state.at !== 'hut') return { say: '“Stephen!” says the King. “Tell me again when we’re with him. It’s ruder the other way.”' };
  if (!dinner(state)) return { say: `“Stephen!” says the King, trying it out. “We must do this properly, page. ${[has(state, 'fire') ? '' : 'Logs on the fire.', has(state, 'pieDown') ? '' : 'Pie on the table.', has(state, 'wineDown') ? '' : 'Wine.'].filter(Boolean).join(' ')} Then introduce us.”` };
  return { say: FINALE(state), flags: ['named'], points: ['name'], end: 'dine' };
}

// ---------------------------------------------------------------- Handing things over

function departure(state: State, first: string): Change {
  // Both the boots and the shopping, in whichever order they came.
  const got = { flags: ['bootsOn'], gone: ['boots'], take: ['slippers'], points: ['boots'] } as const;
  if (!has(state, 'told')) return { say: `${first} “Now all I want is somewhere to go,” he says. “Yonder {peasant}, page. Who IS he?”`, ...got };
  if (!provisioned(state)) return { say: `${first} “Now for ${list([holds(state, 'pie') ? '' : 'the flesh', holds(state, 'jug') && has(state, 'full') ? '' : 'the wine', holds(state, 'logs') ? '' : 'the pine logs'].filter(Boolean))},” he says. “Thou and I shall see him dine.”`, ...got };
  return { say: `${first} “Flesh!” he says, counting on his fingers. “Wine! Pine logs! Boots! Page and monarch, forth we go.” And he goes forth, straight into the door frame, and then through the door. The King will be right behind you now, wherever you go.`, ...got, flags: ['bootsOn', 'out'] };
}

function give(state: State, what: Thing, to: Thing): Change {
  const key = `${what.id}>${to.id}`;
  const letters: Change = { say: 'He opens all eleven. It takes a while, because he reads each one twice. “‘The Feast of Stephen,’” he says. “I thought that they were reminders.” He folds them up again, very carefully. “Somebody’s been inviting me to his party, page. For eleven YEARS.” He’d like to know who, but there’s a hole where the name was.', flags: ['read', 'shown'], points: ['read', 'shown'] };
  switch (key) {
    case 'letters>king':
      return has(state, 'shown') ? { say: 'He has them by heart now.' } : letters;
    case 'boots>king':
      return departure(state, '“My BOOTS!” says the King. He hops round the room getting them on. He gives you his {slippers} to look after.');
    case 'cushion>king':
      return { say: '“You have it,” says the King. “I’ve been standing up all day.”' };
    case 'orange>king':
      return { say: '“Saint Nicholas remembered!” says the King. He holds it for a while and gives it back. “Keep it, page. We might meet somebody who hasn’t had one.”' };
    case 'penny>king':
      return { say: 'The King looks at it, and turns sideways, and looks at it out of the corner of his eye. “It’s the nose,” he says.' };
    case 'candle>king':
      return { say: has(state, 'snuffed') ? '“It was a good candle,” says the King.' : '“You’ll need it,” says the King. “It’s dark in the cellar.”' };
    case 'pie>king':
    case 'jug>king':
    case 'logs>king':
      if (what.id === 'jug' && !has(state, 'full')) return { say: '“That’s a very nice jug,” says the King. “I think that the wine goes in it.”' };
      return state.at === 'hut' ? { say: '“Not for me,” whispers the King. “For him!”' } : { say: '“Good, good,” says the King. “You hang on to it. I’d only put it down somewhere.”' };
    case 'slippers>king':
      return { say: '“You keep those warm for me,” says the King.' };
    case 'letters>peasant':
      return { say: '“You kept them!” he says. The table leg isn’t mentioned.' };
    case 'pie>peasant':
    case 'pie>huttable':
      return serve(state, 'pie');
    case 'jug>peasant':
    case 'jug>huttable':
      return serve(state, 'jug');
    case 'logs>peasant':
    case 'logs>hearth':
      return stoke(state);
    case 'orange>peasant':
    case 'orange>huttable':
      return { say: 'He takes it in both hands. He smells it. He doesn’t say anything for a bit, and then he puts it in the middle of the table, where everybody can see it. “I’ve never had one,” he says. “I’ve heard of them.”', flags: ['orange'], gone: ['orange'], points: ['orange'] };
    case 'slippers>peasant':
      return { say: '“Oh, I couldn’t,” he says, looking at the little crowns. The King’s feet will want them later.' };
    case 'cat>boleslav':
      return { say: 'You lower the cat, cushion and all, on to Boleslav. His arms come up. He sighs. He lets go of the {jug}, and you catch it. Boleslav says “Mine,” but in a completely different voice.', flags: ['hugging'], gone: ['cat', 'cushion'], take: ['jug'], points: ['cat'] };
    case 'cushion>boleslav':
      return { say: 'He gives it a squeeze, finds that it isn’t alive, and pushes it off. He seems to want something that will hug him back.' };
    case 'slippers>boleslav':
      return { say: 'He has a sniff in his sleep and turns his face away.' };
    case 'cushion>cat':
      return settle();
    case 'pie>cat':
      return { say: 'The cat has had some already. That explains a corner.' };
    case 'penny>porter':
      if (!has(state, 'out')) return { say: '“Handsome fellow,” says the porter, giving it back. “If he turns up, I’ll let him out.”' };
      if (has(state, 'open')) return { say: 'He’s seen it, and he’s still blushing.' };
      return { say: 'The porter holds the penny up beside the King. “Would you mind turning sideways, sir?” The King turns sideways. There’s a long silence, with a nose in it. “Oh, my,” says the porter. He crosses something off his list, and opens the {gate}, and won’t have the penny back near him until you put it in his pocket.', flags: ['open'], gone: ['penny'], points: ['gate'] };
    case 'letters>porter':
      return { say: '“These are addressed to the King,” says the porter. “It doesn’t say he’s one.” He gives the King a kind look.' };
    case 'pie>porter':
      return { say: '“Is that a bribe?” says the porter. You say no. “Shame,” says the porter.' };
    case 'penny>cook':
      return { say: '“I don’t want PAYING,” says the cook. That isn’t what’s missing.' };
    case 'jug>cook':
      return { say: '“The wine’s down there, love,” says the cook.' };
    case 'letters>cook':
      return { say: '“At least somebody writes,” says the cook.' };
    case 'orange>cook':
      return { say: '“Bless you, no,” says the cook. “You give that to somebody who hasn’t got a kitchen.”' };
    case 'orange>minstrel':
      return { say: '“It isn’t in the song,” says the minstrel, sadly.' };
    case 'penny>minstrel':
      return { say: '“No requests,” says the minstrel. “It’s only got the one tune.”' };
    case 'penny>box':
      return { say: 'It won’t go past the button.' };
    case 'pie>wolf':
      return { say: 'The wolf has a polite sniff. Then it looks at the {logs}, and at you, and at the {logs}. Its back end is starting to wag.' };
    case 'orange>wolf':
      return { say: 'The wolf looks at it, and at you, as if you hadn’t been listening.' };
    case 'logs>wolf':
      return fetch(state);
    case 'king>porter':
      return speak(state, to, '');
    case 'jug>tap':
    case 'jug>barrel':
      return fill(state);
    case 'candle>tap':
    case 'candle>barrel':
      return thaw(state);
    case 'logs>fire':
      return { say: '“That’s kind,” says the King, “but save them for him. He’s got to come all that way for a twig.”' };
    default:
  }
  if (to.id === 'peasant') return { say: 'He admires it very much, and gives it back.' };
  if (to.id === 'mouse') return { say: 'The mouse already has a crumb. It doesn’t want to seem greedy.' };
  if (to.who) return { say: `${cap(called(state, to))} ${to.id === 'boleslav' || to.id === 'guests' ? 'would have to be awake to want that' : 'doesn’t need that'}.` };
  return { say: `You try it, and nothing comes of it. You take ${what.called} back.` };
}

const settle = (): Change => ({ say: 'You put the {cushion} down. The {cat} looks at it, and is on it. You didn’t see it move. It goes round three times and falls asleep. The {logs} are all yours.', flags: ['cushioned'], gone: ['cushion'], points: ['cushion'] });
function thaw(state: State): Change {
  if (has(state, 'thawed')) return { say: 'It’s thawed. Any more, and you’ll be mulling it.' };
  if (!has(state, 'light')) return { say: 'You’d need a flame for that.' };
  return { say: `You hold the candle under the {tap}. Its beard drips, and slides, and falls off.${holds(state, 'jug') && !has(state, 'full') ? ' It would run now, if you were to fill something.' : ' It would run now, if you had something to fill.'}`, flags: ['thawed'] };
}
function serve(state: State, what: 'pie' | 'jug'): Change {
  const last = has(state, 'fire') && has(state, what === 'pie' ? 'wineDown' : 'pieDown');
  const so = what === 'pie' ? 'It only just fits on the table. The peasant walks all the way round it. “There’s a little king in a window,” he says.' : 'You pour out four cups, since you never know. It’s the good one, the one FOR BEST, and the King says that this is what it was for.';
  return { say: `${so}${last ? nudge(state) : ''}`, flags: [what === 'pie' ? 'pieDown' : 'wineDown'], gone: [what] };
}
const nudge = (state: State): string => (has(state, 'name') ? ' The King has your sleeve. “Now, page,” he whispers. “Who is he?” It’s time to introduce them.' : ' The King pulls your sleeve. “We can’t just sit down, page,” he whispers. “We haven’t been introduced. Who IS he?” You could ask the {peasant} his name.');
function stoke(state: State): Change {
  const last = has(state, 'pieDown') && has(state, 'wineDown');
  return { say: `You build it up the way that you do at home. There’s nothing to light it with. The King, trying to help, gives the bottom log a nudge with his boot, and it catches. Nobody knows where to look. “They do run warm,” says the King.${last ? nudge(state) : ''}`, flags: ['fire'], gone: ['logs'], points: ['fire'] };
}
function fetch(state: State): Change {
  if (has(state, 'wolf')) return { say: 'You throw it, and the wolf brings it back. You could do this all night. The wolf would like to.' };
  return { say: 'You throw a log as far as you can. The {wolf} goes after it like a cannonball, right over the horizon. It’s quiet. Then it comes all the way back, and puts the log down on your foot, and SITS. It turns out that nobody had ever thrown it one before. You’ve got a wolf.', flags: ['wolf'], points: ['wolf'] };
}

const tread = (state: State): Change => ({ say: `You step into the King’s {footsteps}, and it’s like getting into a bath. Heat is in the very sod that he has printed. Your toes come back one by one. ${has(state, 'treading') ? 'On you go.' : '“You see?” says the King. “I’m told that it’s a saint thing. I think it’s just good circulation.”'}`, to: 'crisp', flags: ['treading'], points: ['steps'] });

// ---------------------------------------------------------------- Going places

function move(state: State, to: RoomId): Change {
  if (state.at === 'gate' && to === 'deep' && !has(state, 'open')) return { say: has(state, 'out') ? '“Nobody out,” says the {porter}. “King’s orders.” “I’m the King,” says the King. “’Course you are, sir,” says the porter. “We’ve had four tonight. Have you got anything with your face on it?”' : '“Nobody out,” says the {porter}. “King’s orders. If the King wants you out, he can come down here and say so.”' };
  if (state.at === 'deep' && to === 'crisp' && !has(state, 'treading')) return { say: '' };
  if (state.at === 'crisp' && to === 'even' && !has(state, 'wolf')) return { say: 'You take one step to the left. So does the {wolf}. You take one to the right. So does the {wolf}. It keeps glancing at the {logs} under your arm.' };
  if (state.at === 'fountain' && to === 'hut' && !state.seen.includes('hut')) return { say: 'The {door} is shut, and it’s somebody’s house. You ought to knock.' };
  const first = !state.seen.includes(to);
  if (to === 'deep' && first) return { say: 'You go out, page and monarch, through the rude wind’s wild lament. It blows out your {candle} and very nearly you.', to, flags: ['snuffed'] };
  if (to === 'solar' && ready(state)) return { ...setOff(), to };
  return { say: '', to };
}
/** He goes when he has seen who it's for, and has his boots and his shopping. */
const ready = (state: State): boolean => !has(state, 'out') && has(state, 'told') && has(state, 'bootsOn') && provisioned(state);
const setOff = (): Change => ({ say: 'The King turns round, and sees what you’re carrying. “Flesh!” he says. “Wine! Pine logs!” He’s got his boots on already. He’s had them on for ages. “Page and monarch, forth we go!” He’ll be right behind you now, wherever you go.', flags: ['out'] });

const LOST = ['You walk for a good long while, and get here.', 'You set off in a straight line. The Even has other ideas, and brings you back.', 'You pass some {footsteps}. They’re yours.'];
const FROZEN = [
  'You try to go on. The snow lets you have about nine inches. Up ahead, the King’s {footsteps} are steaming.',
  'The night is darker now, and the wind blows stronger. You can’t feel your nose, though you can see it.',
  'Fails your heart, you know not how. The King calls back over his shoulder. “Mark my {footsteps}, good my page!”',
  'You can go no longer. Well, you can go a bit longer. But not much.',
];

/** Rooms on the way from here to there, among the ones that have been seen. */
function route(state: State, to: RoomId): readonly RoomId[] | null {
  const from = new Map<RoomId, RoomId | null>([[state.at, null]]);
  const queue: RoomId[] = [state.at];
  for (const at of queue) {
    if (at === to) {
      const path: RoomId[] = [];
      for (let one: RoomId | null = to; one && one !== state.at; one = from.get(one) ?? null) path.unshift(one);
      return path;
    }
    for (const next of Object.values(ways({ ...state, at }))) if (!from.has(next) && state.seen.includes(next)) {
      from.set(next, at);
      queue.push(next);
    }
  }
  return null;
}

// ---------------------------------------------------------------- Everything else

const NOT = ['Nothing happens, in a festive way.', 'That doesn’t seem to help.', 'You think about it, and don’t.', 'It isn’t in the song.'];
const pick = (state: State, from: readonly string[]): string => from[state.turns % from.length]!;

function act(state: State, command: Command): Change & { readonly hint?: State['hint']; readonly it?: string } {
  const things = here(state);
  const find = (phrase: string): Thing | null => {
    if (/^(it|them)$/.test(phrase)) return things.find(({ id }) => id === state.it) ?? null;
    if (/^(him|her|he|she)$/.test(phrase)) {
      // The last person mentioned, or else whoever is here to be meant.
      const people = things.filter(({ id, who }) => who && !holds(state, id));
      return people.find(({ id }) => id === state.him) ?? people.find(({ id }) => id !== 'king' && id !== 'wolf' && id !== 'guests') ?? people[0] ?? null;
    }
    // Things in the hand and people come before the wallpaper.
    return match(phrase, [...things].sort((a, b) => Number(holds(state, b.id)) - Number(holds(state, a.id))));
  };
  const lost = (phrase: string): Change => {
    const elsewhere = match(phrase, [...BY_ID.values()]);
    return { say: elsewhere ? (state.at === 'cellar' && !has(state, 'light') ? 'It’s too dark to see anything.' : `You can’t see any ${phrase} here.`) : `You don’t need to do anything about “${phrase}”.`, free: true };
  };
  const { rest, one, between, two } = command;
  const first = one ? find(one) : null;
  const second = two ? find(two) : null;
  const which = (verb: string): Change => (one ? lost(one) : { say: `What do you want to ${verb}?`, free: true });
  const it = (first ?? second)?.id;
  const done = (change: Change): Change & { it?: string } => (it ? { ...change, it } : change);
  const night = state.at === 'cellar' && !has(state, 'light');

  /** "Give the king the pie" and "give pie to king". */
  const pair = (): [Thing | null, Thing | null, string] => {
    if (between && ['to', 'at', 'for', 'with', 'about', 'of', 'on', 'onto', 'in', 'into', 'under', 'next to', 'by', 'against', 'near', 'over', 'inside'].includes(between)) {
      return [first, second, first ? two : one];
    }
    const words = rest.split(' ');
    for (let i = 1; i < words.length; i++) {
      const who = find(words.slice(0, i).join(' '));
      const what = find(words.slice(i).join(' '));
      if (who && what) return [what, who, ''];
    }
    return [first, null, first ? '' : one || rest];
  };

  // The King says to mark them, tread in them, and walk behind him.
  if (state.at === 'deep' && ['tread', 'follow', 'in', 'go', 'goto', 'stand', 'jump', 'use', 'climb', 'take'].includes(command.act) && /foot|print|steps|them|behind|after|king|him/.test(rest)) return tread(state);
  // Nothing but a name, or "this is Stephen".
  if (command.bare && /\bstephen\b/.test(rest) && (state.at === 'hut' || state.at === 'solar') && things.some(({ id }) => id === 'king')) return name(state, null, rest);

  switch (command.act) {
    case 'look':
      return { say: ROOMS[state.at].look(state), free: true };
    case 'lookout':
      if (state.at === 'solar') {
        if (has(state, 'open')) return { say: `There’s the snow, and the moon, and a long line of steaming footprints going south. ${has(state, 'fire') ? 'A good league off, there’s a lit window.' : 'Whoever he is, he’s gone in.'}` };
        if (has(state, 'told')) return { say: 'There’s the snow, and the moon, and a very small {peasant} with a very small stick. He stops, and looks up. He seems to be looking at you.' };
        return {
          say: 'You breathe on the {window} and rub it. The snow lies round about, deep and crisp and even, and a poor man is going across it, bending down for sticks. “Sire,” you hear yourself say, “he lives a good league hence, underneath the mountain, right against the forest fence, by Saint Agnes’ fountain.”\nThe {King} looks at you. “That’s very exact,” he says. “But who IS he?” You’ve no idea.\n“Then bring me flesh, and bring me wine,” says the King. “Bring me pine logs hither. Thou and I shall see him dine, when we bear them thither. You bring them. I’ll bear.”' + (has(state, 'bootsOn') && provisioned(state) ? '\nThen he sees what you’re carrying. He’s got his boots on already. “Oh!” he says. “Then page and monarch, forth we go!” He’ll be right behind you now, wherever you go.' : ''),
          flags: has(state, 'bootsOn') && provisioned(state) ? ['told', 'out'] : ['told'], points: ['told'],
        };
      }
      if (state.at === 'hut') return { say: BY_ID.get('hutlookout')!.look as string };
      if (state.at === 'fountain') return { say: BY_ID.get('hutwindow')!.look as string };
      return isOut(state.at) ? { say: 'You’re out already. You look anyway.', free: true } : { say: 'There’s no window here to look out of.', free: true };
    case 'lookup':
      return { say: isOut(state.at) ? 'The moon is very bright tonight, though the frost is cruel. There’s one star that looks as if it’s going somewhere.' : 'There’s a ceiling, and it’s doing its job.' };
    case 'lookback':
      return { say: isAway(state.at) ? 'You can see the castle. There’s one small light in it, high up. It must look like that every night, from here.' : 'It’s all still there.' };
    case 'examine': {
      if (!first) return which('look at');
      if (first.id === 'window' && state.at === 'solar') return act(state, { ...command, act: 'lookout' });
      if (first.id === 'peasant-far' && !has(state, 'told')) return state.at === 'solar' ? act(state, { ...command, act: 'lookout' }) : done({ say: 'There’s a dot out there, near the forest, bending down. You’d see more from the King’s window.' });
      if (first.id === 'snow' && state.at === 'even')
        return done(has(state, 'twigs') ? { say: 'The {twigs} go off across it, one every few feet.' } : { say: 'You get down and look along the top of it. It isn’t quite empty after all. There’s a {twig}, and further on another one, and another. Somebody has been this way with an armful of winter fuel, dropping bits.', flags: ['twigs'] });
      return done({ say: typeof first.look === 'string' ? first.look : first.look(state) });
    }
    case 'go': {
      if (!command.way) {
        const to = rest ? room(rest) : null;
        return to ? act(state, { ...command, act: 'goto', rest }) : { say: rest ? `You can’t go “${rest}” from here.` : `Which way? You can go ${list(Object.keys(ways(state)))}.`, free: true };
      }
      const to = ways(state)[command.way];
      if (state.at === 'even' && !to) return { say: has(state, 'twigs') ? 'You could walk about in circles, or you could follow the {twigs}.' : pick(state, LOST) };
      if (!to) return { say: `You can’t go ${command.way} from here. You can go ${list(Object.keys(ways(state)))}.`, free: true };
      return move(state, to);
    }
    case 'in':
      if (rest && !find(rest) && room(rest)) return act(state, { ...command, act: 'goto' });
      if (state.at === 'fountain') return move(state, 'hut');
      if (state.at === 'gate') return move(state, 'deep');
      if (state.at === 'courtyard') return move(state, rest && first?.id === 'gate' ? 'gate' : 'hall');
      return { say: 'You’re as in as you can get.', free: true };
    case 'out': {
      if (first && holds(state, first.id)) return act(state, { ...command, act: second ? 'put' : 'drop' });
      const to = ({ hut: 'fountain', hall: 'courtyard', courtyard: 'gate', gate: 'deep', cellar: 'kitchen', chapel: 'hall', kitchen: 'hall', woodshed: 'courtyard', solar: 'hall', battlements: 'solar' } as Partial<Record<RoomId, RoomId>>)[state.at];
      return to ? move(state, to) : { say: 'You couldn’t be more out.', free: true };
    }
    case 'climb':
      if (first && ['fence', 'mountain', 'gate'].includes(first.id)) return done({ say: 'You get one leg over and think better of it.' });
      if ((first ?? second)?.id === 'window') return done({ say: 'It’s a long way down, and there are stairs.' });
      if (ways(state).up && !first) return move(state, ways(state).up!);
      return first ? done({ say: pick(state, NOT) }) : which('climb');
    case 'take': {
      if (!rest) return which('take');
      if (first?.id === 'candle' && ['tap', 'barrel'].includes(second?.id ?? '')) return done(thaw(state));
      if (state.at === 'cellar' && /^wine\b/.test(one) && !has(state, 'full')) return holds(state, 'jug') ? { ...fill(state), it: 'jug' } : { say: 'You’d need something to put it in.' };
      if (/^(all|everything)$/.test(rest)) {
        const loose = things.filter(({ id, carry }) => carry && !holds(state, id));
        return { say: loose.length ? `One thing at a time. There’s ${list(loose.map((each) => `the {${each.called.replace(/^the /, '')}|${each.id}}`))}.` : 'There’s nothing here that you need.', free: true };
      }
      if (between === 'off' || between === 'from') return first ? done(take(state, first)) : lost(one);
      // The words for one thing can hold an "and", when several are asked for at once.
      return first ? done(take(state, first)) : which('take');
    }
    case 'drop':
      if (!first) return which('put down');
      if (first.id === 'cushion' && state.at === 'woodshed' && holds(state, 'cushion')) return done(settle());
      if (state.at === 'hut' && first.id === 'pie' && holds(state, 'pie')) return done(serve(state, 'pie'));
      if (state.at === 'hut' && first.id === 'jug' && holds(state, 'jug')) return done(serve(state, 'jug'));
      return done({ say: holds(state, first.id) ? (first.id === 'cat' ? 'The cat doesn’t want to be put down. It has only just got you how it likes you.' : 'If you put it down, the King will only ask you where it is. That’s what pages are for.') : 'You aren’t holding that.' });
    case 'put':
    case 'give':
    case 'show': {
      if (state.at === 'cellar' && /^wine\b/.test(one) && holds(state, 'jug') && !has(state, 'full')) return { ...fill(state), it: 'jug' };
      const [what, to, missing] = pair();
      if (!what) return missing ? lost(missing) : { say: `What do you want to ${command.act}?`, free: true };
      // "Bring me the logs", and "feed the wolf".
      if (command.act === 'give' && !to && what.who && !holds(state, what.id)) return { say: `Give ${called(state, what)} what?`, free: true, it: what.id };
      if (!holds(state, what.id) && !(what.id === 'letters' && has(state, 'read'))) {
        if (what.id === 'king' && to?.id === 'porter') return speak(state, to, '');
        if (what.id === 'king' && to?.id === 'peasant') return name(state, null, 'stephen');
        if (what.carry && to) return { say: `You aren’t holding ${what.called}.`, free: true, it: what.id };
        return { say: what.id === 'cat' ? 'You’d have to pick it up first.' : `You haven’t got ${called(state, what)} to give.`, free: true, it: what.id };
      }
      if (what.id === 'cushion' && state.at === 'woodshed' && command.act === 'put') return { ...settle(), it: 'cat' };
      if (!to) {
        if (missing) return lost(missing);
        const all = things.filter(({ id, who }) => who && !holds(state, id));
        const others = all.filter(({ id }) => id !== 'king' && (id !== 'wolf' || !has(state, 'wolf')));
        const people = others.length ? others : all;
        if (command.act === 'put' || people.length !== 1) return { say: `${command.act === 'put' ? 'Put' : cap(command.act)} it ${command.act === 'put' ? 'where' : 'to whom'}?`, free: true, it: what.id };
        return { ...give(state, what, people[0]!), it: what.id };
      }
      if (what.id === to.id) return { say: 'You have a go at that, and get slightly dizzy.', free: true };
      if (what.id === 'cushion' && ['logs', 'cat', 'snow'].includes(to.id) && state.at === 'woodshed') return { ...settle(), it: 'cat' };
      if (['pie', 'jug', 'orange', 'logs'].includes(what.id) && state.at === 'hut' && to.id === 'king') return { say: '“Not for me,” whispers the King. “For him!”', it: what.id };
      return { ...give(state, what, to), it: what.id };
    }
    case 'throw': {
      const [what, to] = pair();
      if (/snowball|snow/.test(rest) && isOut(state.at)) return act(state, { ...command, act: 'snowball' });
      if (!what) return which('throw');
      if (!holds(state, what.id)) return done({ say: 'You aren’t holding that.' });
      if (what.id === 'logs' && things.some(({ id }) => id === 'wolf')) return { ...fetch(state), it: 'wolf' };
      return { say: what.id === 'cat' ? 'You both know that isn’t going to happen.' : to?.who ? 'That would be a funny way to give somebody something.' : 'You’d only have to go and fetch it. You aren’t a wolf.', it: what.id };
    }
    case 'talk':
      if (!first) {
        const people = things.filter(({ who, id }) => who && !holds(state, id));
        if (rest) return lost(rest);
        return people.length === 1 ? { ...speak(state, people[0]!, ''), it: people[0]!.id } : { say: people.length ? `Who to? There’s ${list(people.map((each) => called(state, each)))}.` : 'You talk to yourself. You agree with most of it.', free: true };
      }
      return done(speak(state, first, two));
    case 'askfor':
    case 'ask': {
      // "Ask him his name" is never about the King's.
      if (state.at === 'hut' && /^(him|he|what)\b.*\bname\b|^name\b|^(him )?who\b/.test(rest)) return { ...speak(state, BY_ID.get('peasant')!, 'name'), it: 'peasant' };
      const who = first?.who ? first : null;
      if (who) return { ...speak(state, who, two), it: who.id };
      // "Ask the peasant his name", with nothing in between.
      const words = rest.split(' ');
      for (let i = words.length - 1; i > 0; i--) {
        const someone = find(words.slice(0, i).join(' '));
        if (someone?.who) return { ...speak(state, someone, words.slice(i).join(' ')), it: someone.id };
      }
      const people = things.filter(({ who: talks, id }) => talks && !holds(state, id));
      const best = people.find(({ id }) => id === 'peasant') ?? people.find(({ id }) => !['king', 'wolf', 'guests', 'boleslav', 'cat'].includes(id)) ?? people[0];
      if (match(rest, [...BY_ID.values()])?.who && !best) return lost(rest);
      return best ? { ...speak(state, best, rest), it: best.id } : { say: 'There’s nobody here to ask.', free: true };
    }
    case 'introduce':
      if (/^(me|myself|wolf|you)\b/.test(rest)) return { say: 'It’s nicely done, but that isn’t who the King was asking about.' };
      return !things.some(({ id }) => id === 'king') ? { say: 'There’s nobody here to introduce.', free: true } : state.at !== 'hut' ? { say: '“We’ve met,” says the King.' } : has(state, 'name') || has(state, 'sign') ? name(state, null, 'stephen') : { say: '“Sire, this is,” you say, and stop. You never asked him his {name|ask peasant about name}.' };
    case 'tell':
    case 'say': {
      const words = rest.split(' ');
      const king = things.some(({ id }) => id === 'king');
      // "Say hello to Stephen" is talking to him. "Say Stephen" is the answer.
      const hello = /^(hello|hi|goodbye|thanks?|sorry|merry|welcome)\b|\b(hello|goodbye|joke|nice|hat|thanks?)\b/.test(rest) || (command.act === 'tell' && first?.id === 'peasant' && !/^(him|he)\b/.test(rest) && rest !== 'stephen name');
      if (state.at === 'hut' && command.act === 'say' && /\bwhat name\b|\b(what is|what|who|whats)\b/.test(rest)) return { ...speak(state, BY_ID.get('peasant')!, 'name'), it: 'peasant' };
      if (state.at === 'hut' && hello) return { ...speak(state, BY_ID.get('peasant')!, 'hello'), it: 'peasant' };
      if (state.at === 'hut' && king && has(state, 'name') && (/\bstephen\b/.test(rest) || /^(name|answer|king|him( name)?|king (name|answer|who)\b.*)$/.test(rest))) return name(state, null, 'stephen');
      if (things.some(({ id }) => id === 'cook') && !/\b(not|wasnt|isnt|terrible|awful|horrible|bad|king|wants?)\b/.test(rest) && /\b(thanks?|well done|delicious|lovely|nice|good|great|best|wonderful|perfect|enjoyed|loved|liked|tasty|yummy|brilliant|amazing)\b/.test(rest)) return act(state, { ...command, act: 'thank', one: 'cook', rest: 'cook' });
      let to: Thing | null = command.act === 'tell' ? first : second;
      if (command.act === 'tell' && !to) for (let i = words.length - 1; i > 0 && !to; i--) to = find(words.slice(0, i).join(' '));
      if (/\bstephen\b/.test(rest) && king && (to === null || to.id === 'king' || to.id === 'peasant')) return name(state, to?.id === 'peasant' && command.act === 'tell' ? to : null, rest);
      if (to?.id === 'king' && has(state, 'name') && /\b(name|who|peasant|him|he)\b/.test(rest)) return name(state, null, 'stephen');
      if (/\b(thank|thanks)\b/.test(rest)) return act(state, { ...command, act: 'thank', one: to ? to.names[0]! : '', rest: '' });
      if (/\bbirthday\b/.test(rest)) return act(state, { ...command, act: 'sing', rest: 'happy birthday', one: 'happy birthday' });
      if (/\b(lives|league|hence|mountain|fence|fountain)\b/.test(rest) && state.at === 'solar') return act(state, { ...command, act: 'lookout' });
      if (/\b(please)\b/.test(rest)) return { say: 'It’s nice of you to say so.' };
      if (to) return { ...speak(state, to, `${between === 'about' || between === 'for' || between === 'of' ? two : words.slice(1).join(' ')}`), it: to.id };
      return { say: rest ? `“${cap(rest)},” you say. ${things.some(({ who, id }) => who && !['cat', 'guests', 'boleslav'].includes(id)) ? 'There’s some nodding.' : 'Nobody disagrees.'}` : 'What do you want to say?' };
    }
    case 'thank': {
      const people = things.filter(({ who, id }) => who && !holds(state, id));
      const cook = people.find(({ id }) => id === 'cook');
      const who = (first?.who ? first : cook) ?? first ?? people.find(({ id }) => id !== 'king') ?? people[0];
      if (!who || (one && !first && !cook)) return one ? lost(one) : { say: 'You’re thankful, in a general way.' };
      if (who.id === 'cook') {
        if (has(state, 'thanked')) return { say: '“Get away with you,” says the cook, extremely pleased.', it: 'cook' };
        return { say: '“Thank you for dinner,” you say. “It was the best one yet.” The cook looks at you. Her chin goes. “Was it?” she says. “Was it all right? Were the parsnips…?” The parsnips were perfect. She blows her nose on a goose, and before you know it you’re holding the {pie}. “You take that. You TAKE it.”', flags: ['thanked'], take: ['pie'], points: ['thanks'], it: 'cook' };
      }
      return { say: who.id === 'boleslav' || who.id === 'guests' ? 'It’s the thought that counts.' : who.who ? `${cap(called(state, who))} looks very pleased. People don’t do it enough.` : 'It’s never too late to be polite to a thing.', it: who.id };
    }
    case 'pet':
    case 'hug':
    case 'kiss': {
      if (!first) return which(command.act);
      const say: Record<string, string> = {
        cat: 'It allows it.', wolf: has(state, 'wolf') ? 'It falls over so that you can do the other side.' : 'You hold out a hand. It puts a cold nose in it, and then looks at the {logs}.', king: '“Oh!” says the King. “Yes. Why not?” Kings hardly ever get one.',
        cook: 'She smells of nutmeg. It’s very nice, but it isn’t what she’s waiting to hear.', peasant: 'It turns out that it’s been about eleven years.', boleslav: has(state, 'hugging') ? 'He’s got one, thanks.' : 'He’d much rather have something with fur on.', porter: 'He puts it on his list.', robin: 'It’s off before you’ve started.', snowman: 'You’re both very cold afterwards.', mouse: 'It would rather shake hands.',
      };
      return done({ say: say[first.id] ?? 'It’s that sort of day. You feel better, and it feels the same.' });
    }
    case 'wake':
      if (!first) return which('wake');
      return done({ say: first.id === 'boleslav' ? (has(state, 'hugging') ? 'You wouldn’t dare. Look at him.' : 'You’ve seen Boleslav when he’s just woken up. So have the walls.') : first.id === 'cat' ? 'It’s awake. It just isn’t doing anything about it.' : first.id === 'guests' ? 'One of them says “Seconds?” and goes back under.' : 'That’s awake already, as far as it goes.' });
    case 'push':
      if (!first) return which('move');
      if (first.id === 'tap') return done(has(state, 'thawed') ? (holds(state, 'jug') ? fill(state) : { say: 'It runs. You shut it off quickly, before the mouse gets ideas. You need something to put it in.' }) : { say: 'It’s frozen. You need to thaw it.' });
      if (first.id === 'cat') return done({ say: 'You push the cat. The cat becomes heavier.' });
      if (first.id === 'cushion' || first.id === 'letters' || first.id === 'boots') return done(take(state, first));
      if (first.id === 'table') return done({ say: 'It wobbles.' });
      return done({ say: pick(state, NOT) });
    case 'open':
      if (!first) return which('open');
      if (first.id === 'gate') return done(has(state, 'open') ? { say: 'It’s open.' } : move(state, 'deep'));
      if (first.id === 'door') return act(state, { ...command, act: 'knock' });
      if (first.id === 'letters') return act(state, { ...command, act: 'read' });
      if (first.id === 'tap') return act(state, { ...command, act: 'push' });
      if (first.id === 'window' && state.at === 'solar') return done({ say: 'The snow comes in to see what it’s missing. You shut it again.' });
      return done({ say: first.id === 'pie' ? 'If you lift the lid now, you’ll never get the king back on.' : 'It doesn’t open.' });
    case 'close':
      return first ? done({ say: 'It’s better as it is.' }) : which('close');
    case 'knock':
      if (state.at === 'fountain') {
        if (state.seen.includes('hut')) return move(state, 'hut');
        return { say: 'You knock. There’s a rattle, and a thump, and somebody saying “Oh! Oh!” and moving a chair. The door opens. It’s him, in a paper hat. He looks at you, and at the pie, and up, and up, at the {King}.\n“You came,” he says.', to: 'hut', it: 'peasant' };
      }
      return { say: state.at === 'hut' ? 'You’re in. It worked.' : 'You knock on the nearest thing. It’s for luck.' };
    case 'ring':
      return { say: 'There’s nothing to ring. The minstrel wishes that there were.' };
    case 'read':
      if (!first) return which('read');
      if (first.id === 'letters') {
        if (!holds(state, 'letters')) return done({ say: 'They’re under the leg of the table. You’d have to take them first.' });
        return done({ say: `There are eleven, one a year, all for the King. “You are warmly invited to the Feast of Stephen. There will be hats. Do come. Bring a bottle.” They get shorter as they go along. The last one just says “Do come.” The table leg has made a hole where the name was.${has(state, 'shown') ? '' : ' He ought to see these.'}`, flags: ['read'], points: ['read'] });
      }
      if (first.id === 'sign' && !has(state, 'sign')) return done({ say: 'It’s all frost. It wants a scrape.' });
      return done({ say: typeof first.look === 'string' ? first.look : first.look(state) });
    case 'wear':
      if (!first) return which('put on');
      if (first.id === 'slippers') return done(holds(state, 'slippers') ? { say: 'You put them on over your shoes. They’re like two warm boats, with crowns on.' } : { say: 'He’s wearing them.' });
      if (first.id === 'boots') return done({ say: has(state, 'bootsOn') ? 'They’re taken.' : 'You get in one. All of you. They must be the King’s.' });
      if (first.id === 'hats') return done({ say: 'You put on a paper hat. It’s a rule. The King has two on.' });
      if (first.id === 'cat') return done({ say: 'It’s already wearing you.' });
      return done({ say: 'It isn’t your size, or your century.' });
    case 'remove':
      return first?.carry && !holds(state, first.id) ? done(take(state, first)) : { say: 'It’s the middle of winter. You keep everything on.' };
    case 'eat':
    case 'taste':
      if (!first) return which(command.act);
      return done({ say: ({ pie: has(state, 'pieDown') ? 'In a minute. You haven’t all been introduced.' : 'Your hand gets as far as the crust. No. It’s for him.', orange: 'You’ve never had one. Somebody else might never have had one either.', snow: 'It tastes of nothing, but very well.', candle: 'Not again.', icicles: 'It tastes of roof.', jug: 'You’re eleven.' } as Record<string, string>)[first.id] ?? (first.who ? 'You aren’t that sort of page.' : 'You’ve just had a feast. You aren’t that hungry.') });
    case 'drink':
      if (first?.id === 'fountain') return done({ say: 'You’d have to wait until April.' });
      return { say: has(state, 'full') || state.at === 'cellar' ? 'It says FOR BEST, and you’re eleven.' : 'You could do with a hot milk, now that you come to mention it.' };
    case 'light':
      if (first?.id === 'hearth' || first?.id === 'logs') return done(state.at === 'hut' ? (has(state, 'fire') ? { say: 'It’s lit.' } : holds(state, 'logs') ? stoke(state) : { say: 'There’s nothing to burn.' }) : { say: 'Those are for the peasant.' });
      if (first?.id === 'candle') return done({ say: has(state, 'snuffed') ? 'You’ve nothing to light it with.' : 'It’s lit. That’s what was so good about it.' });
      if (first?.id === 'tap') return done(thaw(state));
      return night ? { say: 'You’d need something to light. There’s always a candle or two in a chapel.' } : first ? done({ say: 'You’d better not. It’s Christmas, and everything’s flammable.' }) : which('light');
    case 'snuff':
      return first?.id === 'candle' ? done({ say: has(state, 'snuffed') ? 'The wind got there first.' : 'You nearly do. Then you think about the cellar.' }) : { say: 'You blow. It makes no difference, but it’s fun.' };
    case 'thaw':
      if (!first) return which('thaw');
      if (['tap', 'barrel'].includes(first.id)) return done(thaw(state));
      return done({ say: ['fountain', 'icicles', 'sign', 'flag'].includes(first.id) ? 'It would take until April, and April’s coming anyway.' : 'It’s warm enough, thank you.' });
    case 'fill': {
      const jug = things.find(({ id }) => id === 'jug');
      if (first && first.id !== 'jug' && first.id !== 'barrel') return done({ say: 'It isn’t that sort of container.' });
      if (!jug || !holds(state, 'jug')) return { say: jug ? 'Boleslav has a very good hold of it.' : 'You’ve nothing to fill.' };
      return { ...fill(state), it: 'jug' };
    }
    case 'pour':
      if (state.at === 'hut' && holds(state, 'jug')) return { ...serve(state, 'jug'), it: 'jug' };
      return state.at === 'cellar' && holds(state, 'jug') ? { ...fill(state), it: 'jug' } : { say: 'Not here. It’s for him.' };
    case 'hit':
      if (first?.id === 'tap' || first?.id === 'barrel') return done({ say: 'It goes bong. The mouse puts its paws over its ears.' + (has(state, 'thawed') ? '' : ' The tap stays frozen.') });
      if (first?.id === 'snowman') return done({ say: 'You couldn’t. He’s got your scarf on.' });
      return first?.who ? done({ say: `It’s the season of goodwill, and also ${first.id === 'boleslav' ? 'he’s got a knife somewhere' : 'you like them'}.` }) : { say: 'It’s the season of goodwill.' };
    case 'scrape':
    case 'clean':
      if (!first) return which(command.act);
      if (second?.id === 'sign' || (/^(frost|ice)$/.test(one) && state.at === 'fountain')) return act(state, { ...command, one: 'sign', two: '' });
      if (first.id === 'sign') return done(has(state, 'sign') ? { say: 'It’s as clear as it’s going to get. STEPHEN’S. ALL WELCOME.' } : { say: 'You go at it with your sleeve. The frost comes off in long curls. STEPHEN’S, it says, and under that, in newer paint, ALL WELCOME. You think that Stephen is a funny name for a hut.', flags: ['sign'], points: ['sign'] });
      if (first.id === 'plates') return done({ say: 'You do one. There are a hundred and ninety-nine left. The cook says that it’s the thought that counts, and that somebody might try saying the thought.' });
      if (first.id === 'window' && state.at === 'solar') return act(state, { ...command, act: 'lookout' });
      return done({ say: 'You make it slightly cleaner, and feel slightly better.' });
    case 'sing': {
      const birthday = /birthday/.test(rest);
      if (state.at === 'hut' && (birthday || has(state, 'name'))) {
        if (has(state, 'sung')) return { say: 'You do it again, with the twiddly bit. He joins in this time.' };
        return { say: 'You start to sing. It’s a tune that nobody has ever heard, because it hasn’t been written yet, but everybody picks it up at once. The King does a low part. The peasant stands quite still in his paper hat, all the way to the end. “Nobody’s ever,” he says, and has to go and look at the fire.', flags: ['sung'], points: ['sung'] };
      }
      if (birthday) return { say: 'It’s bound to be somebody’s.' };
      return { say: state.at === 'hall' ? 'You join in with the minstrel. You both seem to know what happens next.' : state.at === 'crisp' && has(state, 'wolf') ? 'The wolf takes the top line.' : 'You sing the one about the king who looks out of a window. It has a good beat for walking.' };
    }
    case 'dance':
      return { say: has(state, 'out') ? 'The King says “Oh, are we?” and joins in, with the boots.' : 'You do a short one. Nobody saw.' };
    case 'jump':
      return { say: state.at === 'deep' ? 'You go in further.' : 'You jump. It’s fine.' };
    case 'pray':
      return { say: state.at === 'chapel' ? 'You say one for everybody who’s out in it.' : 'You say a quick one.' };
    case 'sleep':
      if (has(state, 'out')) return { say: '“Not now, page,” says the King. “We’re in the middle of a verse.”' };
      if (isOut(state.at)) return { say: 'It’s far too cold to lie down in, however soft it looks.' };
      return { say: 'It’s been a long day, and it’s warm in here, and you only sit down for a minute.\nWhen you wake up, it’s the twenty-seventh. The King is still at the window. “He’s gone in,” says the King. “I never found out who he was.” You both look at the snow for a while.\nIt isn’t how the song goes.', end: 'bed' };
    case 'wait':
      return { say: ({ even: 'You wait. The nothing goes on.', crisp: 'You wait. The wolf waits as well. It’s better at it.', solar: 'You stand by the King. He seems to like it.' } as Partial<Record<RoomId, string>>)[state.at] ?? 'Time passes, in its Christmas jumper.' };
    case 'smell':
      return { say: ({ kitchen: 'Goose, sage, onions, and a sort of sadness.', woodshed: 'Pine. You could stay here all day.', cellar: 'Wine, damp and mouse.', hall: 'Two hundred people who’ve had sprouts.', chapel: 'Wax and old hymns.', hut: has(state, 'fire') ? 'Pie and pine smoke, and orange if you’re lucky.' : 'Clean floor.' } as Partial<Record<RoomId, string>>)[state.at] ?? 'It smells of snow, which is to say of nothing, very cold.' };
    case 'listen':
      return { say: ({ hall: 'The minstrel is on the verse about you.', chapel: 'You can hear the wax.', crisp: 'Crunch, says the snow, whenever you breathe.', even: 'Nothing. It’s doing it on purpose.', battlements: 'The wind is doing its wild lament. It’s very rude.', kitchen: has(state, 'thanked') ? 'The cook is humming.' : 'Somebody is trying not to sniff.', hut: 'Two men are being shy at each other.' } as Partial<Record<RoomId, string>>)[state.at] ?? 'Very faintly, there’s a lute.' };
    case 'dig':
      return { say: isOut(state.at) ? 'You dig for a while. There’s snow under it.' : 'Not indoors.' };
    case 'follow':
    case 'tread':
      if (first?.id === 'twigs' || (state.at === 'even' && /twig|stick|trail|tracks/.test(rest))) return has(state, 'twigs') ? { say: 'You go from twig to twig. The {wolf} would like to pick them all up, and has to be spoken to. The King says that it’s like being read to. And then there’s a fence.', to: 'fence', points: ['twigs'] } : { say: 'What trail? It’s all just {snow}.' };
      if (first?.id === 'wolf') return { say: 'You follow the wolf, which is following you. It takes some time to sort out.', it: 'wolf' };
      if (state.at === 'deep' && (command.act === 'follow' || first)) return tread(state);
      if (first?.id === 'footsteps' || first?.id === 'king') return done({ say: has(state, 'out') ? 'You step where he’s stepped. It’s lovely and warm. You’ll remember that.' : 'He isn’t going anywhere yet.' });
      return first ? done({ say: 'It isn’t going anywhere.' }) : which(command.act === 'follow' ? 'follow' : 'step in');
    case 'sit':
      return { say: state.at === 'hut' ? 'You take the bucket. It IS very good.' : state.at === 'solar' ? 'You sit in the royal dent. There’s room for three of you.' : 'You have a little sit-down.' };
    case 'stand':
      if (state.at === 'solar' && !has(state, 'told')) return { say: 'You stand by him. He smells of toast. “If thou know’st it, telling,” he says, and nods at the {window}.' };
      return { say: 'You’re standing. You’ve been standing the whole time.' };
    case 'count':
      return { say: /plate|chair|hat/.test(rest) && state.at === 'hut' ? 'There are twelve. You count the people. There are three.' : 'You get to eleven and lose your place.' };
    case 'buy':
      return { say: 'It’s the twenty-sixth. Everything’s shut.' };
    case 'wave':
      return { say: state.at === 'solar' || state.at === 'battlements' ? 'You wave. A long way off, somebody very small waves back.' : 'You wave. It can’t hurt.' };
    case 'bow':
      return { say: things.some(({ id }) => id === 'king') ? '“There’s no need for that,” says the King, and bows back.' : 'Very nice.' };
    case 'use': {
      const [what, to] = pair();
      if (!what) return which('use');
      if (to) return act(state, { ...command, act: 'give', between: 'to' });
      return done({ say: 'How? Try a plainer verb.', free: true });
    }
    case 'snowball':
      return { say: isOut(state.at) ? (has(state, 'out') ? 'You get the King on the back of the crown. There’s an awful silence. Then he bends down, very slowly, and makes one the size of a pig.' : 'You throw one at the castle. It’s a hit.') : 'There’s no snow in here, and the cook would like to keep it that way.' };
    case 'magic':
      return { say: 'The nearest thing you’ve got to magic is a saint’s feet, and those come later.', free: true };
    case 'xyzzy':
      return { say: 'A hollow voice says “Wrong carol.”', free: true };
    case 'yes':
    case 'no':
      return { say: command.act === 'yes' ? 'Good.' : 'Fair enough.', free: true };
    case 'hello':
      return things.some(({ who, id }) => who && !['cat', 'boleslav', 'guests'].includes(id) && !holds(state, id)) ? { say: 'You say hello. Everybody who’s awake says it back.' } : { say: 'Hello.', free: true };
    case 'swear':
      return { say: '“Page,” says somebody. You didn’t think that anybody could hear.' };
    case 'who':
      if (state.at === 'hut' && command.act === 'who') return { ...speak(state, BY_ID.get('peasant')!, 'name'), it: 'peasant' };
      return { say: /am i/.test(rest) || !rest ? 'That’s what the King would like to know. You’re the page, if you meant you.' : 'That’s the question.', free: true };
    case 'dunno':
      return { say: things.some(({ id }) => id === 'king') && state.at === 'solar' && !has(state, 'told') ? '“No,” says the King. “Nor do I. Have a look, page. The {window}’s just there.”' : 'That’s all right. There’s always a {HINT|hint}.' };
    case 'snowman':
      return { say: isOut(state.at) ? 'You make a small one. It looks out, the way that they do.' : 'You’d need some snow.' };
    case 'sorry':
      return { say: 'That’s all right.', free: true };
    case 'goodbye':
      return { say: 'You can’t go yet. You’re in the next verse.', free: true };
    case 'hide':
      return { say: 'You hide. Nobody looks for you. You come out again.' };
    case 'play':
      if (things.some(({ id }) => id === 'wolf') && holds(state, 'logs')) return { ...fetch(state), it: 'wolf' };
      return { say: 'You are.', free: true };
    case 'hint':
      return hinted(state);
    case 'inventory':
      return { say: state.held.length ? `You’re carrying ${list(state.held.map((id) => `{${id === 'jug' && has(state, 'full') ? 'a jug of wine' : id === 'cat' ? 'a cat on a cushion' : BY_ID.get(id)!.called}|${id}}`))}.` : 'You’re carrying nothing at all. It’s a strange feeling, for a page.', free: true };
    case 'score':
      return { say: `You have ${score(state)} out of ${MOST} points, in ${state.turns} ${state.turns === 1 ? 'turn' : 'turns'}. That makes you ${rank(score(state))}.`, free: true };
    case 'save':
      return { say: 'It saves itself. You can go and have your tea.', free: true };
    case 'goto': {
      const to = room(rest);
      if (first && !to) return done({ say: 'You’re near enough.', free: true });
      if (!to) return { say: `You don’t know a place called “${rest}”.`, free: true };
      if (to === state.at) return { say: 'You’re there.', free: true };
      return { say: 'You don’t know the way there yet.', free: true };
    }
    default:
      return { say: pick(state, NOT), free: true };
  }
}

function fill(state: State): Change {
  if (has(state, 'full')) return { say: 'It’s full.' };
  if (state.at !== 'cellar') return { say: 'What with? The wine’s in the cellar.' };
  if (!has(state, 'light')) return { say: 'You can’t even see the barrel.' };
  if (!has(state, 'thawed')) return { say: 'The {tap} is frozen solid. It has a beard. You need to thaw it.' };
  return { say: 'It goes glug, and then glug, and then glug. The jug is full, and it’s heavy, and it smells of summer.', flags: ['full'], points: ['wine'] };
}

function take(state: State, one: Thing): Change {
  if (holds(state, one.id)) return { say: 'You’ve got that.', free: true };
  switch (one.id) {
    case 'cushion':
      return has(state, 'cushioned') ? take(state, BY_ID.get('cat')!) : { say: 'You take the {cushion}. It’s still warm. There’s a {penny} underneath.', take: ['cushion'] };
    case 'cat':
      if (has(state, 'hugging')) return { say: 'You couldn’t. Look at his face.' };
      if (!has(state, 'cushioned')) return { say: 'You try. The cat goes heavy all at once, the way they can. It weighs more than the logs. It would need a very good reason to get up off there.' };
      return { say: 'You pick up the cushion, and the cat comes with it, still asleep. It’s like carrying a loaf that purrs.', take: ['cat'] };
    case 'logs':
      if (!has(state, 'cushioned')) return { say: 'There’s a {cat} on them. You put a hand on a log. The cat puts a hand on your hand.' };
      return { say: 'You take as many as you can see over.', take: ['logs'], points: ['logs'] };
    case 'penny':
      return { say: 'You pick up the {penny}. The King’s on it, sideways.', take: ['penny'] };
    case 'boots':
      if (has(state, 'bootsOn')) return { say: 'He’s in them.' };
      return { say: 'You tip the snow out of the {boots}. Something bright rolls out of the left one. It’s an {orange}! Saint Nicholas has been. You take that too.', take: ['boots', 'orange'] };
    case 'slippers':
      return { say: 'His feet are in them.' };
    case 'jug':
      if (has(state, 'wineDown')) return { say: 'It’s for the table.' };
      return { say: 'You give it a little tug. {Boleslav} growls in his sleep and holds on tighter. He needs something to hold.' };
    case 'letters':
      return { say: 'You slide them out from under the leg. The {table} lurches, and a pear rolls all the way to the bishop. They’re not just paper. They’re {letters}, and they’re all for the King, and nobody has opened one.', take: ['letters'] };
    case 'pie':
      if (has(state, 'pieDown')) return { say: 'It’s for everybody.' };
      return { say: 'The {cook} moves it back. “Oh, it’s always TAKE,” she says. “It’s never anything else, is it?”' };
    case 'candle':
      return { say: 'You take the {candle}. You ask first. The {saint} doesn’t mind.', take: ['candle'], flags: ['light'], points: ['candle'] };
    case 'twigs':
      return { say: 'You leave them where they are. They’re pointing somewhere.' };
    case 'snow':
      return { say: 'You take some. It leaves.' };
    case 'peasant-far':
      return { say: 'He’s a good league hence.' };
    default:
  }
  if (one.who) return { say: `${cap(called(state, one))} wouldn’t like it.` };
  return { say: pick(state, ['It’s better where it is.', 'You’ve got enough to carry.', 'You don’t need that.']) };
}

function apply(state: State, change: Change & { readonly hint?: State['hint']; readonly it?: string }): State {
  const gone = add(state.gone, change.gone);
  const moved = change.to !== undefined && change.to !== state.at;
  return {
    ...state,
    at: change.to ?? state.at,
    held: add(state.held, change.take).filter((id) => !(change.gone ?? []).includes(id)),
    gone,
    flags: add(state.flags, change.flags),
    points: add(state.points, change.points),
    seen: change.to ? add(state.seen, [change.to]) : state.seen,
    turns: state.turns + (change.free ? 0 : 1),
    it: change.it ?? (moved && !(state.it && holds(state, state.it)) ? null : state.it),
    him: change.it && BY_ID.get(change.it)?.who ? change.it : moved ? null : state.him,
    hint: change.hint === undefined ? state.hint : change.hint,
    end: change.end ?? null,
  };
}

function step(state: State, command: Command, guess?: string): Turn {
  const lines: Line[] = guess ? [{ kind: 'meta', text: `(${guess}, presumably)` }] : [];
  if (command.act === 'undo' || command.act === 'restart' || command.act === 'help' || command.act === 'map') return { state, lines: [], aside: command.act };
  // A long walk is a lot of short ones.
  if (command.act === 'goto' || command.act === 'in' || command.act === 'go') {
    const to = command.way ? null : room(command.rest);
    const next = to && Object.values(ways(state)).includes(to);
    const path = to && next ? [to] : to && to !== state.at && state.seen.includes(to) ? route(state, to) : null;
    if (path && path.length) {
      let now = state;
      for (const next of path) {
        const change = move(now, next);
        now = apply(now, change);
        if (change.say) lines.push({ kind: 'text', text: change.say });
        if (now.at !== next) break;
      }
      return finish(state, now, lines);
    }
  }
  const change = act(state, command);
  const next = apply(state, change);
  if (change.say) lines.push({ kind: 'text', text: change.say });
  return finish(state, next, lines);
}

function finish(before: State, after: State, lines: Line[]): Turn {
  let state = after;
  if (state.at !== before.at) {
    lines.push({ kind: 'place', text: ROOMS[state.at].name }, { kind: 'text', text: ROOMS[state.at].look(state) });
    if (has(state, 'out') && !isAway(state.at)) {
      const with_: Partial<Record<RoomId, string>> = {
        kitchen: '“Was it you who made the parsnips?” says the King. The cook has to sit down.', chapel: 'The King nods to the saint, as one does in the trade.', hall: 'The King tiptoes. In those boots, it’s mostly a gesture.', cellar: 'The King says good evening to the mouse.', courtyard: 'The King salutes the place where the snowman would like to be saluted.', woodshed: 'The robin gets on the King’s crown, and there’s nothing to be done about it.', battlements: 'The King waves at the whole of Bohemia, in case.',
      };
      const say = with_[state.at];
      if (say && !before.flags.includes('open') && before.turns % 2 === 0) lines.push({ kind: 'text', text: say });
    }
  } else if (state.at === 'deep' && !has(state, 'treading') && state.turns > before.turns) {
    if (state.cold >= FROZEN.length) {
      state = { ...state, at: 'gate', cold: 0, it: null };
      lines.push(
        { kind: 'text', text: 'You can go no longer. A very large hand comes down and picks you up by the hood. The King carries you back to the gate under one arm, like a loaf, and the porter gives you some soup. “I ought to have said,” says the King. “Tread in my footsteps, good my page. It’s much warmer.”' },
        { kind: 'place', text: ROOMS.gate.name },
        { kind: 'text', text: ROOMS.gate.look(state) },
      );
    } else {
      lines.push({ kind: 'text', text: FROZEN[state.cold]! });
      state = { ...state, cold: state.cold + 1 };
    }
  }
  if (state.at !== 'deep' && state.cold) state = { ...state, cold: 0 };
  const gained = score(state) - score(before);
  if (gained > 0) lines.push({ kind: 'score', text: `Your score has gone up by ${gained}. It’s ${score(state)} out of ${MOST}.` });
  if (state.end) {
    const missed = POINTS.filter(({ id }) => !state.points.includes(id));
    lines.push({ kind: 'end', text: state.end === 'dine' ? 'THE END' : 'THE END, SORT OF' });
    lines.push({ kind: 'meta', text: `You scored ${score(state)} out of ${MOST}, in ${state.turns} turns, and that makes you ${rank(score(state))}.${state.end === 'dine' && missed.length ? ` ${missed.map((one) => one.missed).join(' ')}` : ''} {UNDO|undo} takes back the last thing you did, and {RESTART|restart} starts again.` });
  }
  return { state, lines };
}

/** Do whatever was typed. Several commands in one go stop at the first that ends something. */
export function play(state: State, typed: string): Turn {
  const lines: Line[] = [];
  let now = state;
  const parts = split(typed);
  if (parts.length === 0) return { state, lines: [{ kind: 'meta', text: 'Pardon?' }] };
  for (const part of parts) {
    const asked = parse(part);
    if ('blank' in asked) {
      if (parts.length === 1) lines.push({ kind: 'meta', text: 'Pardon?' });
      continue;
    }
    if ('unknown' in asked) {
      lines.push({ kind: 'meta', text: `I don’t know the word “${asked.unknown}”. I’m only 48K.` });
      return { state: now, lines };
    }
    if (now.end && !['undo', 'restart', 'help', 'map', 'score'].includes(asked.command.act)) {
      lines.push({ kind: 'meta', text: 'That was the end. You can {UNDO|undo} it, or {RESTART|restart}.' });
      return { state: now, lines };
    }
    // "Put the pie on the table and the wine on the table."
    const parts_ = asked.command.rest.split(' and ');
    if (/^(put|give|show)$/.test(asked.command.act) && parts_.length > 1 && parts_.every((one) => / (on|in|to|under|into|onto) /.test(one))) {
      for (const one of parts_) {
        const turn = play(now, `${asked.command.act} ${one}`);
        lines.push(...turn.lines);
        now = turn.state;
        if (now.end) return { state: now, lines };
      }
      continue;
    }
    // "Give him the pie and the orange." Whoever got the first gets the rest.
    const whom = /^(give|show)$/.test(asked.command.act) && !asked.command.two ? /^(him|king|peasant|stephen|cook|porter|boleslav|minstrel|wolf) (.+ and .+)$/.exec(asked.command.rest) : null;
    if (whom) {
      for (const one of whom[2]!.split(' and ')) {
        const turn = play(now, `${asked.command.act} ${one} to ${whom[1]}`);
        lines.push(...turn.lines);
        now = turn.state;
      }
      continue;
    }
    const several = /^(take|give|put|show|drop)$/.test(asked.command.act) && / and /.test(` ${asked.command.rest} `) ? asked.command : null;
    // "Take the logs and the pie", and "give the pie and the wine to him".
    if (several) {
      const each = (several.one || several.rest).split(' and ');
      for (const one of each) {
        const turn = step(now, { ...several, one, rest: one + (several.two ? ` ${several.between} ${several.two}` : '') }, asked.guess);
        lines.push(...turn.lines);
        now = turn.state;
        if (now.end) return { state: now, lines };
      }
      continue;
    }
    const at = now.at;
    const turn = step(now, asked.command, asked.guess);
    lines.push(...turn.lines);
    now = turn.state;
    if (turn.aside) return { state: now, lines, aside: turn.aside };
    if (now.end) break;
    // Whatever was going to happen next was meant for the other room.
    if (asked.command.act === 'go' && now.at === at && parts.length > 1) break;
  }
  return { state: now, lines };
}

// ---------------------------------------------------------------- Playing by pressing

/** Things worth doing with something, for people who would rather press than type. */
export function offers(state: State, phrase: string): readonly string[] {
  const things = here(state);
  const sorted = [...things].sort((a, b) => Number(holds(state, b.id)) - Number(holds(state, a.id)));
  const one = things.find(({ id }) => id === phrase) ?? match(phrase, sorted);
  if (!one) return parseable(phrase) ? [phrase] : [];
  const mine = holds(state, one.id);
  const say = one.id === 'peasant' && has(state, 'name') ? 'Stephen' : one.called.replace(/^the /i, '').toLowerCase().replace('king', 'King').replace('boleslav', 'Boleslav').replace('saint', 'Saint').replace('bohemia', 'Bohemia');
  const out: string[] = [];
  if (one.id === 'window' && state.at === 'solar') return ['look out of the window', 'wave'];
  if (one.id === 'peasant-far' && !has(state, 'told') && state.at === 'solar') return ['look out of the window'];
  out.push(`look at the ${say}`.replace('the Stephen', 'Stephen').replace('the Boleslav', 'Boleslav').replace('the Saint', 'Saint').replace('the Bohemia', 'Bohemia'));
  const the = out[0]!.slice(8);
  if (one.carry && !mine && !(one.id === 'boots' && has(state, 'bootsOn')) && !(one.id === 'pie' && has(state, 'pieDown')) && !(one.id === 'jug' && has(state, 'wineDown'))) out.push(`take ${the}`);
  if (one.id === 'cat' && !mine && !has(state, 'hugging')) out.push(`take ${the}`, `stroke ${the}`);
  if (one.who && one.id !== 'cat') out.push(`talk to ${the}`);
  const more: Partial<Record<string, readonly string[]>> = {
    cook: ['ask the cook for pie', 'thank the cook', 'hug the cook'], minstrel: ['ask the minstrel for a hint'], letters: mine ? ['read the letters'] : [], sign: ['scrape the sign'], door: ['knock on the door'], hut: ['knock on the door'],
    footsteps: ['tread in the footsteps'], twigs: ['follow the twigs'], logs: mine && things.some(({ id }) => id === 'wolf') ? ['throw a log'] : [], wolf: ['stroke the wolf', ...(holds(state, 'logs') ? ['throw a log'] : [])], jug: mine && state.at === 'cellar' && has(state, 'light') ? ['fill the jug'] : [],
    tap: ['turn the tap', ...(holds(state, 'candle') ? ['thaw the tap'] : []), ...(holds(state, 'jug') ? ['fill the jug'] : [])], barrel: holds(state, 'jug') ? ['fill the jug'] : [], slippers: mine ? ['put on the slippers'] : [], snow: ['make a snowball'],
    hats: ['put on a paper hat'], king: ['hug the King', ...(state.at === 'hut' && has(state, 'name') ? ['tell the King his name'] : []), ...(state.at === 'deep' ? ['follow the King'] : [])], peasant: ['ask the peasant his name', ...(has(state, 'name') ? ['sing happy birthday', 'introduce him to the King'] : [])], gate: ['open the gate'], hearth: holds(state, 'logs') ? ['put the logs on the fire'] : [], fire: [],
    boleslav: ['wake Boleslav'], mouse: [], robin: [], window: [], spade: ['dig'],
  };
  out.push(...(more[one.id] ?? []));
  if (mine) {
    if (one.id === 'cushion' && state.at === 'woodshed') out.push('put the cushion next to the cat');
    if (one.id === 'candle' && state.at === 'cellar') out.push('thaw the tap');
    if (state.at === 'hut' && one.id === 'pie') out.push('put the pie on the table');
    if (state.at === 'hut' && one.id === 'jug') out.push('put the wine on the table');
    if (state.at === 'hut' && one.id === 'logs') out.push('put the logs on the fire');
    for (const { id, who: person, called: name_ } of things) if (person && !holds(state, id) && !(state.at === 'hut' && ['pie', 'jug', 'logs'].includes(one.id)) && id !== 'guests') out.push(`${['king', 'porter', 'cook', 'minstrel'].includes(id) ? 'show' : 'give'} ${the} to ${id === 'peasant' && has(state, 'name') ? 'Stephen' : name_}`);
  } else if (one.id === 'cat' && holds(state, 'cushion') && !has(state, 'cushioned')) out.push('put the cushion next to the cat');
  return [...new Set(out)];
}
const parseable = (phrase: string): boolean => 'command' in parse(phrase);
