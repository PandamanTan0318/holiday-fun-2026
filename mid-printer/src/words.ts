import { backwards, FINE, INKS, MENU, trouble, type Ink, type Machine } from './machine';

export const NAMES: Readonly<Record<Ink, string>> = { soot: 'Soot', holly: 'Holly', star: 'Star', berry: 'Berry' };
const JAM = [{ way: 'right', turns: 2 }, { way: 'left', turns: 3 }, { way: 'right', turns: 2 }] as const;
export const ALARM = '2512';

export interface Job {
  readonly time: string;
  readonly name: string;
  /** Stuck to the front of it. */
  readonly note: string;
  readonly machine: Machine;
  /** What’s on the sheet, once it’s out. */
  readonly lines: readonly string[];
  readonly after: string;
}
/** Christmas Eve, in the parish office. */
export const JOBS: readonly Job[] = [
  {
    time: '2:05', name: 'The order of service', note: 'Could you run off the carol sheets for six o’clock? It’ll only take you two minutes. Joy (Rev.)',
    machine: { ...FINE, paper: null }, lines: ['Carols by Candlelight', 'Six o’clock', 'Mince pies, if Graham’s brought them'], after: 'One down. That was easy.',
  },
  {
    time: '2:20', name: 'Verse one, first half', note: 'It’s making a noise like my uncle. Is that normal? J.',
    machine: { ...FINE, tinsel: 5, heaven: 1 }, lines: ['In the bleak midwinter,', 'frosty wind made moan,'], after: 'It’s stopped moaning. You’re left holding about four feet of tinsel.',
  },
  {
    time: '2:50', name: 'The next line', note: 'Did they move it when they did the carpet? They were told not to move it. J.',
    machine: { ...FINE, latches: [true, false, false], heaven: 2 }, lines: ['Earth stood hard as iron,'], after: 'It’s got the hang of this verse now.',
  },
  {
    time: '3:25', name: 'And the next one', note: 'Heating’s off till six, sorry. Keep your coat on. J.',
    machine: { ...FINE, lumps: { soot: 2, holly: 0, star: 3, berry: 1 }, heaven: 3 }, lines: ['water like a stone.'], after: 'Lovely colours. It’s doing the errors in order, isn’t it?',
  },
  {
    time: '4:10', name: 'Verse one, second half', note: 'Good news, it says there’s nothing wrong with it! J.',
    machine: { ...FINE, dark: 0, heaven: 4 }, lines: ['Snow had fallen,', 'snow on snow, snow on snow,', 'in the bleak midwinter,', 'long ago.'], after: 'That’s the whole first verse, and it’s only dark outside.',
  },
  {
    time: '4:45', name: 'The one with the angels', note: 'Graham had a go while you were at the loo. He says he hardly touched it. J.',
    machine: { ...FINE, jam: JAM, heaven: 6 }, lines: ['Angels and archangels', 'may have gathered there,', 'cherubim and seraphim', 'thronged the air.'], after: 'Three angels, all in the works. They’re a bit creased.',
  },
  {
    time: '5:15', name: 'The last verse', note: 'It’s asking for money now?? J.',
    machine: { ...FINE, code: backwards(ALARM), heaven: 2 }, lines: ['What can I give him,', 'poor as I am?', 'If I were a shepherd', 'I would bring a lamb;'], after: 'There’s only the end of it to go. Then you can switch it off and go home.',
  },
  {
    time: '5:40', name: 'The end of the last verse', note: 'People are arriving!! What does it WANT? J.',
    machine: { ...FINE, lonely: true, heaven: 3 }, lines: ['If I were a wise man', 'I would do my part;', 'yet what I can I give him:', 'give my heart.'], after: '',
  },
];
export const LAST = JOBS.length - 1;

/** What it’s got to say about itself, if anybody ever goes and looks. */
const about = (it: Machine): readonly string[] => [`MIDWINTER 4000 SERIAL 4000-${it.serial}`, 'LETTERS PRINTED 61,204', 'LETTERS RECEIVED 0', 'THANK YOUS 1 (WAS FOR THE PHOTOCOPIER)', 'DAYS SWITCHED OFF EACH CHRISTMAS 12'];
const SAYS = {
  door: (it: Machine) => (it.open === 'tray' ? 'TRAY OPEN' : `DOOR ${it.open!.toUpperCase()} OPEN`),
  tray: () => 'TRAY EMPTY',
  guide: () => 'PAPER NOT AS DESCRIBED',
  fan: () => 'FROSTY WIND MADE MOAN',
  drum: () => 'EARTH STOOD HARD AS IRON',
  lumps: () => 'WATER LIKE A STONE',
  gone: () => 'INK MISSED. COME HOME',
  jam: () => 'ANGELS AND ARCHANGELS MAY HAVE GATHERED THERE',
  heaven: () => 'HEAVEN CANNOT HOLD IT',
  code: () => 'WHAT CAN I GIVE HIM POOR AS I AM. ENTER CODE',
  letter: (it: Machine) => (it.paper === 'letter' ? 'LOAD LETTER. NOT THAT KIND' : 'LOAD LETTER'),
} as const;
/** What’s on the little green screen. */
export function screen(it: Machine): string {
  if (!it.on) return '';
  const said = ((): string => {
    if (it.menu) {
      const { at, digits } = it.menu;
      const item = MENU[at]!;
      if (item === 'about' && digits) return about(it)[digits[0]!]!;
      const value = digits?.join('');
      const words = {
        darkness: digits ? `DARKNESS <${value}>` : `DARKNESS ${it.dark}${it.dark ? '' : ' (SAVES INK)'}`,
        language: `LANGUAGE ENGLISH${it.loud ? ' (LOUDER)' : ''}`,
        code: digits ? `CODE ${value}${'-'.repeat(4 - digits.length)}` : 'DEPARTMENT CODE',
        about: 'ABOUT ME',
        leave: 'LEAVE MENU',
      } as const;
      return `${at + 1}/${MENU.length} ${words[item]}`;
    }
    const matter = it.tried ? trouble(it) : it.open ? 'door' : null;
    return matter ? SAYS[matter](it) : it.tried ? 'READY AGAIN' : 'READY';
  })();
  return it.loud ? `${said}!!` : said;
}

/** The helpline’s recorded, so it only ever knows about one thing at a time. */
export function helpline(it: Machine, asked = it.tried): string {
  if (!it.on && it.tinsel) return `Keep pulling until it’s all out${it.open === 'c' ? '' : '. It’s behind door C'}. You can switch it back on after that.`;
  if (!it.on) return `${it.open ? 'Shut the door. ' : ''}Have you tried turning it off and on again? You’ve done the first half. The switch is on the right-hand side, near the bottom.`;
  const matter = trouble({ ...it, open: null });
  // You can’t get at one door from inside another.
  const first = it.open ? 'Shut that door. ' : '';
  const inside = (door: string, words: string): string => `${it.open === door ? '' : first}${it.open === door ? '' : door === 'tray' ? 'Open the paper tray. ' : `Open door ${door.toUpperCase()}. `}${words}`;
  switch (matter) {
    case 'tray': return inside('tray', 'Put some A4 in it. It’s the pack that says A4.');
    case 'guide': return inside('tray', 'The slider has to match the paper. It can’t tell by looking.');
    case 'fan': return `There’s something in the fan. ${it.open ? 'Shut the door, and switch' : 'Switch'} it off first, or it’ll have your sleeve. Then open door C and keep pulling.`;
    case 'drum': {
      const up = it.serial <= 3 ? 'down, up, down' : it.serial <= 6 ? 'up, up, down' : 'down, down, up';
      return inside('a', `Your serial number ends in ${it.serial}, so the three latches go ${up}.`);
    }
    case 'lumps': return inside('a', 'Take out each ink that’s gone hard, and shake it until it’s runny. Then put it back where it was. You did look where it was?');
    case 'gone': if (it.out.some((ink) => it.lumps[ink])) return inside('a', 'There’s an ink on the shelf that’s still lumpy. Keep shaking it, and then put it back.');
      return inside('a', `${INKS.some((ink, i) => it.slots[i] && it.slots[i] !== ink) ? 'Some of the inks are in the wrong slots. Take those out first' : 'Put the inks back'}. From the left, they go Soot, Holly, Star, Berry.`);
    case 'jam': return inside('b', 'Look for the corner that’s sticking out, and turn the knob that way until you can get hold of it.');
    case 'heaven': return `${first}Heaven’s the tray on the top. It’s full. Take everything out.`;
    case 'code': return 'It wants a department code. Somebody will have written it down, because somebody always does. Try inside the doors.';
    case 'letter': if (!asked) return 'It hasn’t said that there’s anything wrong yet. Press Go, and see what it says.';
      return it.paper === 'letter' ? 'You’ve loaded Letter, which is a size. It says it wants a letter. There’s a pen on the table.' : 'It says load letter. So I’d load a letter.';
    default:
  }
  if (it.dark === 0) return 'If they’re coming out blank, somebody’s turned the darkness down to nothing. It’s the first thing in the menu.';
  if (INKS.some((ink, i) => it.slots[i] !== ink)) return inside('a', 'If the colours are wrong, so are the inks. Take out any that are in the wrong slot. From the left, they go Soot, Holly, Star, Berry.');
  return it.open ? 'There’s nothing wrong with it. Shut the door, and press Go.' : 'There’s nothing wrong with it. Press Go.';
}
export const HOLDS = ['Thank you for calling Midwinter. Everybody’s gone home, so this is a recording.', 'Your call’s important to us. It’s the only one we’ve had.', 'You’re caller number one. You’ve been caller number one since Tuesday.', 'Please have your printer ready.'] as const;

export interface Page {
  readonly name: string;
  readonly words: readonly string[];
  readonly table?: readonly (readonly [string, string])[];
  readonly picture?: 'latches' | 'inks' | 'corner' | 'doors';
}
/** It was translated from the Finnish, by somebody who’d been to Finland. */
export const MANUAL: readonly Page[] = [
  { name: 'Welcome to your Midwinter', words: ['Congratulations on your printer. It’s been looking forward to meeting you.', 'Press Go to print. If it can’t, the screen will tell you why, in its own way.'], table: [['Door A', 'the drum and the inks'], ['Door B', 'where the paper goes past'], ['Door C', 'the fan'], ['The tray', 'at the bottom, for paper that’s going in'], ['Heaven', 'at the top, for paper that’s come out']], picture: 'doors' },
  { name: 'What it says', words: ['Your Midwinter was programmed by a choirmaster.'], table: [['Frosty wind made moan', 'the fan, page 3'], ['Earth stood hard as iron', 'the drum, page 4'], ['Water like a stone', 'the inks, page 5'], ['Angels and archangels', 'a jam, page 6'], ['Heaven cannot hold it', 'it can’t. Empty it'], ['Poor as I am', 'money, page 8'], ['Load letter', 'load a letter']] },
  { name: 'The fan', words: ['The fan keeps it cool. It’s behind door C.', 'If anything’s got into it, switch the printer off before you pull. The fan was made for a larger printer, and it knows it.', 'It’s warm behind there, and dry, and nobody ever looks. Please look.'] },
  { name: 'The drum', words: ['The drum’s locked with three latches whenever the printer’s moved. Put them back like this, going by the last number of the serial number. You’ll find that inside door B.'], table: [['0 to 3', 'down, up, down'], ['4 to 6', 'up, up, down'], ['7 to 9', 'down, down, up']], picture: 'latches' },
  { name: 'The inks', words: ['There are four: Soot, Holly, Star and Berry. In the cold they go lumpy. Take one out and shake it until it isn’t.', 'The labels wear off the slots, so it’s as well to remember where they go. Soot’s on the far left. Holly and Berry don’t speak, so they’re never next to each other. Star’s somewhere to the left of Berry.', 'If the holly’s come out red, they’re in the wrong order.'], picture: 'inks' },
  { name: 'Jams', words: ['Open door B. There’ll be a corner sticking out, on the left or on the right.', 'Turn the knob towards the corner until there’s enough to hold, and then take it out. If you turn it the other way the printer will think that you want it back.', 'There’s often another one behind it.'], picture: 'corner' },
  { name: 'When there’s nothing wrong', words: ['Sometimes it’ll say that it’s printed, and it won’t have. This is called snow.', 'Press Menu. The first thing is Darkness, which goes from 0 to 5. Press OK to change it, the arrows to choose, and OK when you’re done. We don’t know who asked for 0.', 'There’s a page in the menu called About Me. Nobody’s ever read it.'] },
  { name: 'Money', words: ['Your Midwinter can charge each department for what it prints. The code goes into the menu, under Department Code. Use the arrows for each number, and OK for the next.', 'Never write the code down. Never stick it inside a door.'] },
  { name: 'Looking after it', words: ['Keep it warm. Keep it dry. Say something to it now and then.', 'It isn’t alive. We’ve checked. But it does run better.', 'If you’re closing over Christmas, please don’t just switch it off.'] },
];
/** Stuck up inside other people’s, and yours. */
export const noteC = (it: Machine): string => (it.code ? `Alarm: ${backwards(it.code)}. DON’T write this down!!` : 'This side out. K.');
export const noteB = (it: Machine): string => (it.code ? 'Printer code = same as the alarm, but BACKWARDS (clever). Alarm’s inside C.' : 'Not a shelf.');

/** For anybody who doesn’t know how to start. */
export const LETTERS = ['Dear Printer, thank you for all the carol sheets. I’m sorry about Graham.', 'Dear Printer, how are you? It’s cold here too. I hope that it isn’t too quiet at Christmas.', 'Dear Printer, I’ve been cross with you since five past two, and I don’t think it was your fault.'] as const;
export const REPLY = ['Dear You,', 'Thank you for your letter. I’ve printed 61,204 letters, and they were all to somebody else.', 'I’m sorry about this afternoon. When the last job’s done I get switched off until January, so I was trying not to get to the last job.', 'I can’t be off this year. Please look behind door C. I haven’t told anybody.', 'Yours, and only ever yours,', 'Midwinter 4000'] as const;
export const ROBIN = 'There’s a robin asleep next to the fan, where it’s warm. It’s been building a nest. It was using your tinsel.';
export const NEST = 'You put the tinsel back. It has a good look at you, and it lets you.';
export const ENDING = 'You’re late, and you’ve got a hundred and twenty carol sheets that are still warm. You turn off the lights. You leave the printer on.';
export const CLIENTS = ['The North Pole, Accounts', 'Three Kings Removals', 'The Partridge, Pear Tree Lane', 'Ebenezer Scrooge, Moneylender', 'St Agatha’s Fountain', 'The Snowman (come early)', 'Jacob Marley, Chains and Boxes', 'The Bethlehem Inn', 'Herod’s, Complaints', 'Mrs Claus, Upstairs Office', 'The Royal David’s City Council', 'Twelve Drummers Ltd'] as const;
