import { HANDS, LAST, barred, beside, bolted, dark, held, move, rowing, where, type Day, type Room, type Thing, type Who } from './day';
import { HAPPENINGS, audible, type Sound } from './happenings';

/** Something you could do now. Doing it takes ten minutes, unless `no` says why you can’t. */
export interface Option {
  readonly id: string;
  readonly label: string;
  readonly no?: string;
  readonly kind: 'do' | 'carry' | 'tell';
}
export interface Said {
  readonly text: string;
  readonly how: 'did' | 'seen' | 'heard';
  readonly happening?: string;
  readonly sound?: Sound;
}
interface Act {
  readonly id: string;
  readonly label: string | ((day: Day) => string);
  readonly kind?: Option['kind'];
  readonly when: (day: Day) => boolean;
  readonly no?: (day: Day) => string | false | undefined;
  readonly do: (day: Day) => Day;
  readonly says: string | ((day: Day) => string);
  readonly sound?: Sound;
}

export const CALLED: Readonly<Record<Thing, string>> = {
  teeth: 'Gran’s teeth',
  pole: 'the hook on a pole',
  string: 'a ball of string',
  battery: 'a battery',
  game: 'the Mortgage box',
  hedgehog: 'a squeaky hedgehog',
  record: 'a dance record',
  fifty: 'a fifty pence piece',
  plate: 'a dinner under foil',
};
export const NAMES: Readonly<Record<Who, string>> = { mum: 'Mum', dad: 'Dad', gran: 'Gran', holly: 'Holly', noel: 'Noel', clive: 'Uncle Clive', kev: 'Kev', dog: 'Biscuit', pym: 'Mrs Pym' };

const with_ = (day: Day, who: Who): boolean => where(who, day) === day.you;
const has = (day: Day, thing: Thing): boolean => day.things[thing] === 'you';
const lying = (day: Day, thing: Thing): boolean => day.things[thing] === day.you;
const full = (day: Day): string | false => held(day).length >= HANDS && 'You’ve only got two hands, and they’re full. Put something down first.';

const PICKED: Readonly<Partial<Record<Thing, string>>> = {
  teeth: 'You take Gran’s teeth. They’re warm, somehow.',
  pole: 'You take the long pole with the hook on the end. It’s for the loft hatch, and for being a knight.',
  string: 'You take the string out of the kitchen drawer, along with a bit of everything else in there.',
  battery: 'You take the battery out of the kitchen drawer and lick it. It works.',
  game: 'You pick up the Mortgage box. It’s heavy with other people’s arguments.',
  hedgehog: 'You find the parcel marked BISCUIT and unwrap it quietly. It’s a rubber hedgehog. It is not a quiet hedgehog.',
  record: 'You open the box marked THE PALAIS, 1955. There’s a dance record in it, and on the sleeve, in Dad’s writing: “Sorry about your foot. Dance again?”',
};
const TAKE: Readonly<Partial<Record<Thing, string>>> = {
  string: 'Take the string from the drawer',
  battery: 'Take the battery from the drawer',
  game: 'Take the Mortgage box',
  hedgehog: 'Unwrap Biscuit’s present',
  record: 'Look in the box marked THE PALAIS, 1955',
  pole: 'Take the hook on a pole',
};
const HOMES: Readonly<Partial<Record<Thing, Room>>> = { string: 'kitchen', battery: 'kitchen', hedgehog: 'living', record: 'attic' };

const takes = (['teeth', 'pole', 'string', 'battery', 'game', 'hedgehog', 'record', 'plate', 'fifty'] as const).map((thing): Act => {
  /** Hasn’t been picked up yet, so it’s still in its box or drawer. */
  const home = (day: Day): boolean => HOMES[thing] === day.you && !day.dropped.includes(thing);
  return {
    id: `take:${thing}`,
    label: (day) => (thing === 'teeth' ? (day.posted ? 'Fish Gran’s teeth out of the manger' : 'Take Gran’s teeth') : ((thing in HOMES ? home(day) && TAKE[thing] : TAKE[thing]) || `Pick up ${CALLED[thing]}`)),
    kind: 'carry',
    when: (day) => lying(day, thing),
    no: (day) => (thing === 'hedgehog' && home(day) && day.t < 6 && '“Not till nine o’clock,” says Dad, with his eyes shut. How does he do that?') || (thing === 'game' && rowing(day) && 'It’s evidence, says Dad. Nobody’s to touch it.') || (thing === 'game' && day.played === 'game' && 'They’re in the middle of a game. You’d need an army.') || full(day),
    do: (day) => ({ ...move(day, thing, 'you'), posted: thing === 'teeth' ? false : day.posted }),
    says: (day) => (thing === 'teeth' && day.posted ? 'You fish Gran’s teeth out of the manger and put Baby Jesus back how he was.' : ((thing in HOMES ? home(day) && PICKED[thing] : PICKED[thing]) || `You pick up ${CALLED[thing]}.`)),
    ...(thing === 'hedgehog' ? { sound: 'squeak' as const } : {}),
  };
});
const drops = (['teeth', 'pole', 'string', 'battery', 'game', 'hedgehog', 'record', 'plate', 'fifty'] as const).map((thing): Act => ({
  id: `drop:${thing}`,
  label: `Put down ${CALLED[thing]}`,
  kind: 'carry',
  when: (day) => has(day, thing),
  do: (day) => ({ ...move(day, thing, day.you), dropped: day.dropped.includes(thing) ? day.dropped : [...day.dropped, thing] }),
  says: (day) => {
    if (thing !== 'game') return `You put down ${CALLED[thing]}.`;
    if (day.played) return 'You put the Mortgage box down. It can come out again next year.';
    return ['living', 'hall', 'kitchen'].includes(day.you) ? 'You put the Mortgage box down. Dad’s bound to spot it there.' : 'You put the Mortgage box where Dad would never think of looking.';
  },
}));

const TOLD: Readonly<Partial<Record<Who, string>>> = {
  mum: 'You tell Mum it’s been Christmas over and over. She feels your forehead, looks at the selection box, and counts what’s left.',
  dad: 'You tell Dad it keeps being Christmas. “Feels like it, doesn’t it,” says Dad.',
  gran: 'You tell Gran you’ve lived this day before. “So have I, love,” says Gran. “About sixty times. You get used to the sprouts.”',
  holly: 'You tell Holly it’s been Christmas again and again. “So nothing I do today matters?” she says, and cheers up for a second.',
  noel: 'You tell Noel. He nods. He’s known for ages.',
  clive: 'You tell Uncle Clive it’s the same day every day. “Then you’ll have heard this one,” he says, and you have.',
};

const ACTS: readonly Act[] = [
  // ------------------------------------------------------------ Gran
  {
    id: 'teeth',
    label: (day) => (with_(day, 'gran') ? 'Give Gran her teeth' : 'Post Gran’s teeth under the bathroom door'),
    when: (day) => has(day, 'teeth') && (with_(day, 'gran') || (day.you === 'landing' && bolted(day))),
    do: (day) => ({ ...move(day, 'teeth', 'elsewhere'), teethIn: true }),
    says: (day) => (with_(day, 'gran') ? 'You give Gran her teeth. She has a look at them, gives them a wipe, and in they go. “Ooh,” she says. “That’s better. Now, who wants telling what?”' : 'You post Gran’s teeth under the door. There’s a click, and a rattle, and Gran comes out like a film star. “Who wants telling what?” she says.'),
    sound: 'nice',
  },
  // ------------------------------------------------------------ The attic
  {
    id: 'ladder',
    label: 'Hook down the loft ladder',
    when: (day) => day.you === 'landing' && !day.ladder && has(day, 'pole'),
    do: (day) => ({ ...move(day, 'pole', 'elsewhere'), ladder: true }),
    says: 'You hook the hatch and pull. The ladder comes down with sixteen years of dust, and you hang the pole up beside it.',
    sound: 'click',
  },
  {
    id: 'box:broken',
    label: 'Look in the box marked XMAS (BROKEN)',
    when: (day) => day.you === 'attic',
    do: (day) => day,
    says: 'It’s the good decorations. The broken ones are on the tree.',
  },
  {
    id: 'box:mice',
    label: 'Look in the box marked NOT MICE',
    when: (day) => day.you === 'attic',
    do: (day) => day,
    says: 'It’s mice.',
    sound: 'squeak',
  },
  {
    id: 'record',
    label: 'Give Dad the dance record',
    when: (day) => has(day, 'record') && with_(day, 'dad'),
    no: (day) => (day.t >= 40 ? 'It’s too late now. She’s had the ironing board cover.' : with_(day, 'mum') && 'Not with Mum standing there!'),
    do: (day) => ({ ...move(day, 'record', 'elsewhere'), gift: true }),
    says: '“I trod on her foot to this,” says Dad. He looks at it for a long time. Then he looks at the ironing board cover he’s bought her. “Robin,” he says, “you have saved my life,” and he hides it up his jumper.',
    sound: 'nice',
  },
  // ------------------------------------------------------------ Holly and Kev
  {
    id: 'bell',
    label: 'Put the battery in the doorbell',
    when: (day) => day.you === 'path' && has(day, 'battery') && !day.bell,
    do: (day) => ({ ...move(day, 'battery', 'elsewhere'), bell: true, met: where('kev', day) === 'path' ? day.t + 1 : day.met }),
    says: (day) => `You prise the back off the doorbell and swap the battery. The old one’s growing fur.${where('kev', day) === 'path' ? ' Kev has another go. DING DONG! Holly’s there before it’s stopped.' : ''}`,
    sound: 'click',
  },
  {
    id: 'door',
    label: 'Open the front door',
    when: (day) => (day.you === 'hall' || day.you === 'path') && where('kev', day) === 'path',
    do: (day) => ({ ...day, kevIn: true }),
    says: '“Is Holly in?” says Kev, to the doormat. You let him into the hall. He’s got a present the size of a matchbox, and he’s holding it as if it might go off.',
  },
  {
    id: 'fetch',
    label: 'Tell Holly there’s a boy in the hall',
    when: (day) => with_(day, 'holly') && where('kev', day) === 'hall' && day.met === null,
    do: (day) => ({ ...day, met: day.t + 1 }),
    says: '“There’s a boy in the hall,” you say. Holly’s gone before you get to “hall”.',
    sound: 'nice',
  },
  // ------------------------------------------------------------ Biscuit
  {
    id: 'hedgehog',
    label: 'Give Biscuit his hedgehog',
    when: (day) => has(day, 'hedgehog') && with_(day, 'dog'),
    do: (day) => ({ ...move(day, 'hedgehog', 'elsewhere'), squeak: day.t + 1 }),
    says: 'Biscuit takes the hedgehog as if it was made of glass. Then off he goes to the garden with it. Squeak. Squeak. Squeak. That’ll keep him busy for an hour, and not a minute more.',
    sound: 'squeak',
  },
  {
    id: 'putout',
    label: 'Put Biscuit out in the garden',
    when: (day) => day.you === 'kitchen' && with_(day, 'dog'),
    do: (day) => day,
    says: 'You push Biscuit out of the back door. He opens it again with his nose. He’s been able to do that since August.',
  },
  {
    id: 'cracker',
    label: 'Pull a cracker with Biscuit',
    when: (day) => day.t >= 35 && with_(day, 'dog') && !day.hat,
    do: (day) => ({ ...day, hat: true }),
    says: 'Bang! Biscuit wins. He gets a purple hat, a tiny set of screwdrivers and a joke about a reindeer, and he keeps the hat on.',
    sound: 'click',
  },
  // ------------------------------------------------------------ The living room
  {
    id: 'tie',
    label: 'Tie the tree to the curtain rail',
    when: (day) => day.you === 'living' && has(day, 'string') && !day.tied && !day.fallen,
    no: (day) => with_(day, 'dad') && '“Leave that alone,” says Dad. “It’s perfectly safe.” You’ll have to do it when he’s not in the room.',
    do: (day) => ({ ...move(day, 'string', 'elsewhere'), tied: true }),
    says: 'Round the trunk, over the curtain rail, twice round the radiator, and a granny knot for luck. It’d take a gorilla to shift that.',
  },
  {
    id: 'chocolate',
    label: 'Eat a chocolate off the tree',
    when: (day) => day.you === 'living' && day.chocolates < 3,
    do: (day) => ({ ...day, chocolates: day.chocolates + 1 }),
    says: (day) => ['You eat a chocolate bell. You fold the foil back so it looks full.', 'You eat a chocolate Father Christmas, feet first, so he won’t see it coming.', 'You eat four chocolate parcels and a bauble. The bauble wasn’t chocolate. You feel a bit green.'][day.chocolates]!,
  },
  {
    id: 'coin',
    label: 'Let Uncle Clive do his coin trick',
    when: (day) => day.you === 'living' && with_(day, 'clive') && day.t < 58 && day.things.fifty === 'elsewhere' && !day.meter,
    no: (day) => (rowing(day) ? 'Uncle Clive’s got his arms folded. He isn’t in the mood for magic.' : full(day)),
    do: (day) => move(day, 'fifty', 'you'),
    says: '“What’s that behind your ear?” says Uncle Clive, and it’s a fifty pence piece. It’s got fluff on it. “Don’t spend it all at once,” he says.',
  },
  // ------------------------------------------------------------ The meter
  {
    id: 'meter',
    label: 'Feed the electric meter',
    when: (day) => day.you === 'hall' && has(day, 'fifty') && !day.meter,
    do: (day) => ({ ...move(day, 'fifty', 'elsewhere'), meter: true }),
    says: (day) => (dark(day) ? 'You feel for the slot, and in it goes. Clunk! The whole house comes on at once, and a cheer goes up.' : 'You put the fifty pence in the electric meter and turn the handle. The needle swings all the way round to FULL.'),
    sound: 'click',
  },
  // ------------------------------------------------------------ Mrs Pym
  {
    id: 'ask',
    label: 'Ask Mum about Mrs Pym next door',
    when: (day) => day.you === 'kitchen' && with_(day, 'mum') && day.things.plate === 'elsewhere' && !day.thanked,
    no: (day) => (day.t < 35 ? '“On her own? Today? Oh, that’s not right,” says Mum. “Ask me again when I’ve got this dinner on the table.”' : day.eaten ? '“If there was any dinner I’d send her some,” says Mum, opening beans. “I can’t send her beans.”' : full(day)),
    do: (day) => move(day, 'plate', 'you'),
    says: '“On her own? Today?” says Mum. She piles up a dinner till the foil won’t shut. “You take her that. And I won’t hear no.”',
  },
  {
    id: 'plate',
    label: 'Give Mrs Pym her dinner',
    when: (day) => with_(day, 'pym') && has(day, 'plate') && !day.coming,
    do: (day) => ({ ...move(day, 'plate', 'elsewhere'), thanked: true }),
    says: '“For me?” says Mrs Pym. She looks under the foil for quite a long time. “All those potatoes,” she says. Behind her, all up the stairs, there are photographs: weddings, babies, a whole town in its best hats.',
    sound: 'nice',
  },
  {
    id: 'invite',
    label: 'Ask Mrs Pym to come round',
    when: (day) => day.you === 'pym' && with_(day, 'pym') && !day.coming,
    do: (day) => day,
    says: (day) => (day.thanked ? '“You are kind,” says Mrs Pym. “But I’d only be sitting there. I like to be some use, you see.”' : '“Oh, no, dear,” says Mrs Pym. “You don’t want me. I’ve got a boiled egg.”'),
  },
  {
    id: 'camera',
    label: 'Ask Mrs Pym to take the photograph',
    when: (day) => day.you === 'pym' && with_(day, 'pym') && !day.coming,
    no: (day) => !day.thanked && '“I’m sure your dad manages very nicely,” says Mrs Pym. She’s got one hand on the door. You need something to say hello with.',
    do: (day) => ({ ...day, coming: true }),
    says: '“Dad always comes out blurry,” you say. Mrs Pym stands up very straight. “Forty years,” she says, “and I never had one blurry father. Six o’clock? I’ll get my coat.”',
    sound: 'nice',
  },
  // ------------------------------------------------------------ The garden
  {
    id: 'snowman',
    label: (day) => ['Start a snowman', 'Give the snowman a head', 'Give the snowman Dad’s hat'][day.snowman]!,
    when: (day) => day.you === 'garden' && day.snowman < 3,
    do: (day) => ({ ...day, snowman: day.snowman + 1 }),
    says: (day) => ['You roll a snowman’s bottom half. It’s got some lawn in it.', 'You give the snowman a head and two bits of coal. He looks worried, so you give him a smile.', 'You fetch Dad’s good hat out of the shed. It looks better on the snowman. He can see right in at the living room window.'][day.snowman]!,
  },
  // ------------------------------------------------------------ Telling them
  ...(Object.keys(TOLD) as Who[]).map(
    (who): Act => ({
      id: `tell:${who}`,
      label: `Tell ${NAMES[who]} it keeps being Christmas`,
      kind: 'tell',
      when: (day) => with_(day, who) && !day.told.includes(who) && (who !== 'gran' || day.teethIn || day.t < 6),
      do: (day) => ({ ...day, told: [...day.told, who] }),
      says: TOLD[who]!,
    }),
  ),
  ...takes,
  ...drops,
];

const words = (text: string | ((day: Day) => string), day: Day): string => (typeof text === 'string' ? text : text(day));

export function options(day: Day): Option[] {
  if (day.t >= LAST) return [];
  return ACTS.filter(({ when }) => when(day)).map((act) => {
    const no = act.no?.(day);
    return { id: act.id, label: words(act.label, day), kind: act.kind ?? 'do', ...(no ? { no } : {}) };
  });
}

/** Time goes on: ten more minutes of what everybody else is doing. */
function pass(before: Day, said: Said[]): Day {
  let day: Day = { ...before, t: before.t + 1 };
  for (const one of HAPPENINGS) {
    if (one.at !== day.t || (one.when && !one.when(day))) continue;
    const sound = one.sound ? { sound: one.sound } : {};
    if (one.rooms.includes(day.you)) said.push({ text: one.seen, how: 'seen', happening: one.id, ...sound });
    else if (audible(one, day.you)) said.push({ text: one.heard!, how: 'heard', happening: one.id, ...sound });
    if (one.do) day = one.do(day);
  }
  return day;
}

/** Ten minutes of your day: `wait`, `go:` a room beside this one, or an option. Null if it can’t be done. */
export function act(day: Day, id: string): { readonly day: Day; readonly said: readonly Said[] } | null {
  if (day.t >= LAST) return null;
  const said: Said[] = [];
  if (id === 'wait') return { day: pass(day, said), said };
  if (id.startsWith('go:')) {
    const to = id.slice(3) as Room;
    if (!beside(day.you, to) || barred(day, to)) return null;
    // You’re through the door as the clock moves on.
    return { day: pass({ ...day, you: to, up: true }, said), said };
  }
  const one = ACTS.find((act) => act.id === id);
  if (!one || !one.when(day) || one.no?.(day)) return null;
  said.push({ text: words(one.says, day), how: 'did', ...(one.sound ? { sound: one.sound } : {}) });
  return { day: pass(one.do(day), said), said };
}

/** The same day again, up to wherever you like. Stops at anything that can’t be done. */
export function relive(morning: Day, did: readonly string[]): Day {
  let day = morning;
  for (const id of did) {
    const next = act(day, id);
    if (!next) break;
    day = next.day;
  }
  return day;
}
