import type { Look } from './face';

/** One step of somebody’s story: what to ask after, and what they say if you do. */
export interface Step {
  readonly ask: string;
  readonly says: string;
}
export interface Guest {
  readonly id: string;
  readonly name: string;
  /** The first party they were at, from 0. */
  readonly from: number;
  /** What they say the first time, which is the only time they say who they are. */
  readonly hello: string;
  /** Asking how it’s spelt. */
  readonly spelt: string;
  /** Notes above middle C, for singing. */
  readonly voice: number;
  readonly look: Look;
  /** What’s changed by a later party. It stays changed. */
  readonly later?: Readonly<Record<number, Partial<Look>>>;
  readonly story: readonly Step[];
}
const step = (ask: string, says: string): Step => ({ ask, says });

export const GUESTS: readonly Guest[] = [
  {
    id: 'moira', name: 'Moira', from: 0, spelt: '“M, O, I… the usual way. It’s on the doorbell.”', voice: 5,
    hello: 'You found us! Come in, come in. Moira. Well, obviously, it’s my house. Mind the hole, that’s going to be the extension.',
    look: { skin: 1, head: 'round', hair: 'cloud', tint: '#c8432b', brows: 'arch', eyes: 'big', nose: 'button', mouth: 'wide', top: 'frock', cloth: '#1f8a70', trim: '#f4d58a', extra: 'earrings', cheeks: true },
    later: { 2: { cloth: '#7a2f6b' }, 3: { tint: '#2d2230' }, 5: { tint: '#c8432b', cloth: '#c98a1b' } },
    story: [
      step('How’s the extension?', 'It’s a hole. But it’s our hole.'),
      step('Is the extension finished?', 'It’s got walls now. It hasn’t got a door. The builder’s still in there.'),
      step('Did the builder get out?', 'He did! We’re engaged.'),
      step('How was the wedding?', 'Lovely. We had it in the extension. Nobody could get in, so it was very intimate.'),
      step('How was the honeymoon?', 'Two weeks in Portugal. He’s extended it.'),
      step('How’s Portugal?', 'Bigger. Spain’s written to us.'),
    ],
  },
  {
    id: 'colin', name: 'Colin', from: 0, spelt: '“One L. I had two, but I lent one to somebody.”', voice: -7,
    hello: 'Colin. We’ve met. Haven’t we? Colin. Excuse the lettuce, I’ve just got a tortoise.',
    look: { skin: 2, head: 'long', hair: 'none', tint: '#4a3324', brows: 'straight', eyes: 'small', nose: 'long', mouth: 'small', beard: 'moustache', top: 'roll', cloth: '#8c2f39', trim: '#8c2f39' },
    later: { 2: { beard: undefined }, 3: { glasses: 'square' }, 4: { hair: 'rug', tint: '#7a4a21' }, 5: { hair: 'none', beard: 'moustache', cloth: '#2f5d8c' } },
    story: [
      step('How’s the tortoise?', 'Flash? He left on Tuesday. He’s nearly at the gate.'),
      step('Did the tortoise get anywhere?', 'As far as the road. There’s a tailback.'),
      step('Has the traffic cleared?', 'It has. Flash was on the news. He’s got an agent now.'),
      step('How’s the tortoise’s agent?', 'Sacked. He’s directing.'),
      step('How’s the tortoise’s film?', 'Eleven hours long. He’s still walking into the first shot.'),
      step('When’s the tortoise’s premiere?', 'Thursday. He set off for it in March.'),
    ],
  },
  {
    id: 'priya', name: 'Priya', from: 0, spelt: '“P, R, I… you know. Like it sounds. Unlike the trombone.”', voice: 7,
    hello: 'Priya, from next door. You’ll have heard my trombone. Everybody has. Sorry.',
    look: { skin: 4, head: 'heart', hair: 'bob', tint: '#1c1420', brows: 'soft', eyes: 'big', nose: 'small', mouth: 'smile', glasses: 'round', top: 'collar', cloth: '#e07a3f', trim: '#fff1d6' },
    later: { 2: { hair: 'long' }, 3: { glasses: undefined }, 4: { hair: 'crop', extra: 'earrings' }, 5: { glasses: 'round', cloth: '#1d6f9e' } },
    story: [
      step('How’s the trombone?', 'I’ve learnt the low note. I’m saving up for the others.'),
      step('Any new notes on the trombone?', 'Three! I’ve joined a band. They’ve asked me to play from the car park.'),
      step('How’s the band?', 'We split up. Musical differences. I was the difference.'),
      step('How’s the solo career?', 'I’m in demand. By ships, mostly.'),
      step('Are the ships still in touch?', 'One of them turned out to be a whale. He’s very attentive.'),
      step('How’s the whale?', 'It’s serious. I’ve met his mother.'),
    ],
  },
  {
    id: 'desmond', name: 'Desmond', from: 0, spelt: '“D, E, S. Then I usually have a sit down.”', voice: -12,
    hello: 'Desmond. Don’t shake that one, it’s got dip on it. I’d sit down, only it’s my knee.',
    look: { skin: 6, head: 'wide', hair: 'tufts', tint: '#f3eee6', brows: 'bushy', eyes: 'small', nose: 'wide', mouth: 'wide', beard: 'full', top: 'bow', cloth: '#31466b', trim: '#d9483b' },
    later: { 1: { trim: '#e6b03a' }, 3: { glasses: 'half' }, 4: { beard: 'moustache' }, 5: { beard: 'full', cloth: '#5a2b4f' } },
    story: [
      step('How’s the knee?', 'It can tell when it’s going to rain. It’s the only one of us that can.'),
      step('Is the knee still doing the weather?', 'It’s been right eleven times. They want it on the radio.'),
      step('How’s the radio going?', 'It does the forecast. I just hold the microphone.'),
      step('Any trouble with the forecast?', 'It said snow, so they shut the airport. It was pins and needles.'),
      step('Have the airport forgiven you?', 'They’ve named a runway after it. The bendy one.'),
      step('Do you ever visit the runway?', 'I can feel it when they land.'),
    ],
  },
  {
    id: 'jean', name: 'Jean', from: 1, spelt: '“J, E, A, N. The E’s silent. I’m not.”', voice: 9,
    hello: 'Jean. With an E. I’ve just started at the gym. Go on, punch me in the stomach. Go on.',
    look: { skin: 0, head: 'egg', hair: 'perm', tint: '#9a7cc4', brows: 'thin', eyes: 'small', nose: 'button', mouth: 'smile', top: 'cardigan', cloth: '#d77a9c', trim: '#fff6ea', extra: 'pearls', old: true, short: true, cheeks: true },
    later: { 2: { tint: '#6fb7a8' }, 3: { tint: '#e58fb0', glasses: 'cat' }, 4: { hair: 'mohawk', tint: '#e5478a' }, 5: { hair: 'perm', tint: '#f0ece6' } },
    story: [
      step('How’s the gym?', 'They won’t let me on the big one. Something about the floor.'),
      step('Did they let you on the big one?', 'I’ve broken the big one.'),
      step('How’s the weightlifting?', 'Nationals in May! I lifted the judge.'),
      step('Is the judge all right?', 'We’re courting. I carry him to the shops.'),
      step('How were the Olympics?', 'Bronze. I’d have had gold, but my bus was due.'),
    ],
  },
  {
    id: 'joan', name: 'Joan', from: 1, spelt: '“J, O, A, N. Not Jean. That’s Jean.”', voice: 0,
    hello: 'Joan. Not Jean, that’s Jean. I’m writing a murder mystery. I know who did it, but I don’t know what they did.',
    look: { skin: 1, head: 'square', hair: 'crop', tint: '#a9adb5', brows: 'straight', eyes: 'narrow', nose: 'long', mouth: 'small', top: 'boiler', cloth: '#e8772e', trim: '#fff1d6' },
    later: { 2: { glasses: 'half' }, 3: { hair: 'bob' }, 4: { cloth: '#3f7d58', extra: 'scarf' }, 5: { hair: 'crop', glasses: undefined } },
    story: [
      step('How’s the murder mystery?', 'I’ve found out what they did. It was parking.'),
      step('Have you finished the book?', 'I have. Nobody dies. They all just apologise.'),
      step('How’s your publisher?', 'He’s vanished! Right after page ninety. It’s marvellous publicity.'),
      step('Any news from the police?', 'They loved it. They’d like a sequel.'),
      step('What’s the sequel about?', 'A New Year’s party. Somebody there isn’t who everybody thinks.'),
    ],
  },
  {
    id: 'tunde', name: 'Tunde', from: 1, spelt: '“T, U, N… as in a ton of dough. I’ve got a ton of dough.”', voice: -3,
    hello: 'Tunde! I’ve left the car running. There’s a sourdough starter in it, and it likes the radio.',
    look: { skin: 6, head: 'square', hair: 'flat', tint: '#17110f', brows: 'thick', eyes: 'big', nose: 'wide', mouth: 'gap', top: 'suit', cloth: '#d99a26', trim: '#fff6e4' },
    later: { 2: { beard: 'goatee' }, 3: { hair: 'none' }, 4: { hair: 'flat', beard: undefined, cloth: '#2b7a78' }, 5: { glasses: 'square' } },
    story: [
      step('How’s the sourdough?', 'Growing! I’ve called her Doreen.'),
      step('Is Doreen still in the car?', 'She’s filled it. I get the bus.'),
      step('Did you get the car back?', 'No, Doreen drives it now. She’s very careful.'),
      step('What’s Doreen up to?', 'She’s on the council. She rose through the ranks.'),
      step('How’s the council?', 'Bins twice a week! I’ve never been prouder.'),
    ],
  },
  {
    id: 'callum', name: 'Callum', from: 2, spelt: '“Two Ls. Colin had one of them for a bit.”', voice: -5,
    hello: 'Callum. I design escape rooms. Is that the only door? Interesting.',
    look: { skin: 0, head: 'long', hair: 'curly', tint: '#d9772b', brows: 'soft', eyes: 'big', nose: 'small', mouth: 'smile', freckles: true, top: 'jumper', cloth: '#3f8f5b', trim: '#f4e6c8' },
    later: { 3: { beard: 'full' }, 4: { beard: undefined, hair: 'crop' }, 5: { hair: 'curly', beard: 'full', cloth: '#8a8f99' } },
    story: [
      step('How are the escape rooms?', 'Four stars! One of them’s still in there. I send in soup.'),
      step('Did they ever get out of your escape room?', 'Through the floor. She’s my business partner now.'),
      step('How’s your business partner?', 'She’s locked me in the office. It’s the best one we’ve done.'),
      step('Did you get out of the office?', 'This morning! What year is it?'),
    ],
  },
  {
    id: 'beatriz', name: 'Beatriz', from: 2, spelt: '“With a Z. It’s two flashes, then one long one.”', voice: 4,
    hello: 'Beatriz. I’m a lighthouse keeper. It’s very bright in here. I like it. It’s a bit much.',
    look: { skin: 3, head: 'egg', hair: 'plait', tint: '#2a1a16', brows: 'thick', eyes: 'big', nose: 'long', mouth: 'wide', top: 'stripes', cloth: '#f6f1e4', trim: '#1f4e79', extra: 'hoops' },
    later: { 3: { hair: 'bun' }, 4: { hair: 'plait', cloth: '#ffd23f', trim: '#1c3f5f' }, 5: { hair: 'long' } },
    story: [
      step('How’s the lighthouse?', 'Two hundred and twelve stairs. My slippers were at the top.'),
      step('Is the light still going round?', 'Somebody turned it the other way. We’ve had ships in the car park.'),
      step('Have you still got ships in the car park?', 'Ferries now. They never buy a ticket.'),
      step('Are the ferries behaving?', 'They’ve all gone off after a whale. It’s got a girlfriend who plays the trombone.'),
    ],
  },
  {
    id: 'winston', name: 'Winston', from: 2, spelt: '“Who’s asking?”', voice: -9,
    hello: 'Winston. I’m retired. I was a spy. I’ve said too much. Sausage roll?',
    look: { skin: 5, head: 'long', hair: 'short', tint: '#d9d5cf', brows: 'arch', eyes: 'narrow', nose: 'long', mouth: 'small', beard: 'pencil', top: 'suit', cloth: '#3b3f4d', trim: '#e9e4d6', extra: 'trilby', old: true },
    later: { 3: { extra: undefined }, 4: { beard: 'full', glasses: 'dark' }, 5: { beard: 'pencil', extra: 'trilby', glasses: undefined } },
    story: [
      step('How’s retirement from being a spy?', 'What spy? Who told you that? Oh, I did. I wasn’t very good at it.'),
      step('Are you writing your memoirs?', 'They’re done. All of it’s crossed out, except “the”.'),
      step('How were the reviews of your memoirs?', '“The”, five stars. They’re making the film.'),
      step('Who’s directing the film of your memoirs?', 'Can’t say. He’s got a shell, and he’s taking his time.'),
    ],
  },
  {
    id: 'pip', name: 'Pip', from: 3, spelt: '“Same backwards. That’s how you tell us apart. Kit isn’t.”', voice: 2,
    hello: 'I’m Pip. The other one’s Kit. I’m the one with the spot on this side. I’ve got a unicycle!',
    look: { skin: 1, head: 'heart', hair: 'left', tint: '#5b3a22', brows: 'soft', eyes: 'big', nose: 'button', mouth: 'smile', top: 'jumper', cloth: '#2f6fb3', trim: '#ffe28a', mole: 'left' },
    later: { 4: { cloth: '#c23b4e' }, 5: { hair: 'curly' } },
    story: [
      step('How’s the unicycle?', 'It only goes left. I’ve been a very long way left.'),
      step('Are you still going left?', 'I fell off, so I’m walking. Still left, though. It’s habit.'),
      step('How far left did you get?', 'All the way round! They were lovely in Peru.'),
    ],
  },
  {
    id: 'kit', name: 'Kit', from: 3, spelt: '“K, I, T. As in first aid. I’ve needed both.”', voice: 2,
    hello: 'Kit. I’m the other one. The spot’s on this side. I collect spoons.',
    look: { skin: 1, head: 'heart', hair: 'right', tint: '#5b3a22', brows: 'soft', eyes: 'big', nose: 'button', mouth: 'smile', top: 'jumper', cloth: '#c23b4e', trim: '#ffe28a', mole: 'right' },
    later: { 4: { cloth: '#2f6fb3' }, 5: { glasses: 'round' } },
    story: [
      step('How’s the spoon collection?', 'I’ve got one!'),
      step('Any more spoons?', 'Two! It’s getting out of hand.'),
      step('How’s the second spoon?', 'It turned out to be a fork. I don’t want to talk about it.'),
    ],
  },
  {
    id: 'ingrid', name: 'Ingrid', from: 3, spelt: '“As it is pronounced. I will wait.”', voice: -2,
    hello: 'Ingrid. I moved here for the quiet. I live under the trombone.',
    look: { skin: 0, head: 'long', hair: 'crown', tint: '#efdca8', brows: 'straight', eyes: 'narrow', nose: 'long', mouth: 'flat', top: 'roll', cloth: '#23242c', trim: '#23242c' },
    later: { 4: { hair: 'long' }, 5: { hair: 'crown', extra: 'muffs' } },
    story: [
      step('Did you find any quiet?', 'There was some on a Wednesday. I enjoyed it.'),
      step('Where did you go for the quiet?', 'I moved beside a lighthouse. It has ferries. They honk.'),
      step('How’s it going with the ferries honking?', 'I bought ear muffs. I didn’t hear that. I assume it was kind.'),
    ],
  },
  {
    id: 'rafferty', name: 'Rafferty', from: 4, spelt: '“Two Fs. Watch closely. Now there’s one.”', voice: -4,
    hello: 'Rafferty. Magician. Is this your watch? No? Whose watch is it?',
    look: { skin: 2, head: 'heart', hair: 'slick', tint: '#1d1a24', brows: 'bushy', eyes: 'narrow', nose: 'long', mouth: 'wide', beard: 'goatee', top: 'cape', cloth: '#5b2a86', trim: '#f2c14e', extra: 'topper' },
    later: { 5: { extra: undefined, beard: undefined } },
    story: [
      step('How’s the magic?', 'I made a rabbit disappear. If you see one, act natural.'),
      step('Did the rabbit turn up?', 'With a solicitor.'),
    ],
  },
  {
    id: 'dot', name: 'Dot', from: 4, spelt: '“It’s only got three. Can’t you spell?”', voice: 12,
    hello: 'I’m Dot. I’m eight and three quarters, and I’m allowed up till midnight. Are you?',
    look: { skin: 5, head: 'round', hair: 'bunches', tint: '#1b1210', brows: 'soft', eyes: 'big', nose: 'button', mouth: 'gap', top: 'dots', cloth: '#e33f4f', trim: '#ffffff', child: true, cheeks: true },
    later: { 5: { hair: 'cloud', cloth: '#6a4fc0' } },
    story: [
      step('Did you stay up till midnight?', 'I had nine fizzy oranges. I can hear colours.'),
      step('What are you going to be when you grow up?', 'A dentist. Open.'),
    ],
  },
  {
    id: 'gwendolyn', name: 'Gwendolyn', from: 4, spelt: '“In full, darling. Never Gwen.”', voice: -1,
    hello: 'Gwendolyn. Never Gwen. I’ve had four husbands, and I’ve kept all the hats.',
    look: { skin: 2, head: 'egg', hair: 'beehive', tint: '#c9ccd6', brows: 'thin', eyes: 'lashes', nose: 'long', mouth: 'lips', glasses: 'cat', top: 'fur', cloth: '#d9a45b', trim: '#4b2c1a', extra: 'earrings', old: true },
    later: { 5: { hair: 'long', glasses: undefined } },
    story: [
      step('How are the husbands?', 'Lovely, all of them. I have them round at Easter, in a row.'),
      step('Any more husbands?', 'Five! I’ve had to get a bigger hatstand.'),
    ],
  },
  {
    id: 'maura', name: 'Maura', from: 5, spelt: '“M, A, U. Not like Moira. She got the vowels as well.”', voice: 5,
    hello: 'Maura. Moira’s sister. She got the house. I got a casserole dish. I’m not bitter.',
    look: { skin: 1, head: 'round', hair: 'cloud', tint: '#c8432b', brows: 'cross', eyes: 'narrow', nose: 'button', mouth: 'flat', top: 'frock', cloth: '#1f8a70', trim: '#f4d58a', extra: 'earrings' },
    story: [step('How’s the casserole dish?', 'It’s a very good dish. It’s got a lid. Has the house got a lid?')],
  },
  {
    id: 'bob', name: 'Bob', from: 5, spelt: '“B, O, B.”', voice: -8,
    hello: 'Bob.',
    look: { skin: 1, head: 'square', hair: 'short', tint: '#a98a63', brows: 'straight', eyes: 'small', nose: 'small', mouth: 'flat', top: 'jumper', cloth: '#c9b391', trim: '#b8a07c' },
    story: [step('How are you, then?', 'Oh, you know. Can’t complain.')],
  },
];
/** From across the road. */
export const QUENTIN: Guest = {
  id: 'quentin', name: 'Quentin', from: 6, spelt: '“Q, U, E… it’s on the invitation.”', voice: 0,
  hello: 'Hello? Sorry. I’m from number 6. I think you’ve been coming to the wrong house.',
  look: { skin: 3, head: 'egg', hair: 'short', tint: '#3b2a20', brows: 'soft', eyes: 'big', nose: 'long', mouth: 'small', glasses: 'round', top: 'cardigan', cloth: '#6b8f71', trim: '#f2ead6', extra: 'scarf' },
  story: [step('How’s the quiche?', 'I made a fresh one every year. I’m quite good at them now.')],
};
export const EVERYONE: readonly Guest[] = [...GUESTS, QUENTIN];
export const guest = (id: string): Guest => EVERYONE.find((each) => each.id === id)!;
export const PARTIES = 6;
/** Who’s at a party. */
export const invited = (party: number): readonly Guest[] => GUESTS.filter((each) => each.from <= party);
export const newcomers = (party: number): readonly Guest[] => GUESTS.filter((each) => each.from === party);

/** How somebody looks at a party. */
export function lookAt(person: Guest, party: number): Look {
  let look = person.look;
  for (let at = person.from + 1; at <= party; at++) if (person.later?.[at]) look = { ...look, ...person.later[at] };
  return look;
}
