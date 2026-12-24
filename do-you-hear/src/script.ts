import type { Turn, Who } from './people';

/** What a call needs to know about the night so far. */
export interface Story {
  readonly done: ReadonlySet<Turn>;
  readonly heard: ReadonlySet<string>;
}
export type Mood = 'plain' | 'glad' | 'sad' | 'shock' | 'cross';
export interface Line {
  /** Nobody, for something that happens. */
  readonly who: Who | null;
  readonly mood: Mood;
  readonly text: string;
}
export type Note = readonly [Who, string];
export interface Talk {
  readonly id: string;
  readonly caller: Who;
  readonly to: Who;
  readonly lines: readonly Line[];
  readonly notes: readonly Note[];
  readonly does?: Turn;
  readonly when?: (story: Story) => boolean;
  /** Only if the caller had asked for this one. */
  readonly asked?: Who;
}
export interface Ask {
  readonly to: Who | null;
  readonly line: Line;
  readonly when?: (story: Story) => boolean;
}

const MOODS: Record<string, Mood> = { ':': 'plain', ':)': 'glad', ':(': 'sad', ':o': 'shock', ':<': 'cross' };
/** Curly quotes, so that the script can be typed with straight ones. */
export const curl = (text: string): string => text.replace(/(^|[\s(—])"/g, '$1“').replace(/"/g, '”').replace(/'/g, '’');

export function read(script: string): Line[] {
  return script
    .trim()
    .split('\n')
    .map((row) => {
      const match = /^\s*(?:(\w+)(:[)(o<]?)|\*)\s+(.+)$/.exec(row);
      if (!match) throw new Error(`Cannot read "${row}"`);
      return { who: (match[1] as Who | undefined) ?? null, mood: MOODS[match[2] ?? ':']!, text: curl(match[3]!) };
    });
}

const talks: Talk[] = [];
interface Extra {
  notes?: readonly Note[];
  does?: Turn;
  when?: Talk['when'];
  asked?: Who;
}
function talk(caller: Who, to: Who, script: string, extra: Extra = {}): void {
  const { notes = [], ...rest } = extra;
  const nth = talks.filter((t) => t.caller === caller && t.to === to).length;
  talks.push({ id: `${caller}-${to}${nth ? `-${nth + 1}` : ''}`, caller, to, lines: read(script), notes: notes.map(([who, text]) => [who, curl(text)]), ...rest });
}
/** The same talk whichever of them rang, but for how it starts. */
function either(a: Who, b: Who, ifA: string, ifB: string, script: string, extra: Extra): void {
  talk(a, b, `${ifA.trim()}\n${script.trim()}`, extra);
  talk(b, a, `${ifB.trim()}\n${script.trim()}`, extra);
}
const after = (...turns: Turn[]) => (story: Story) => turns.every((turn) => story.done.has(turn));
const before = (...turns: Turn[]) => (story: Story) => !turns.some((turn) => story.done.has(turn));

// ---- The calls that put something right ----

either('ted', 'augusta',
  `
  augusta: Muffling Hall. Do speak quietly, I have a guest.
  ted:( Ted Mossop, your ladyship. I'm ringing round about Duchess.
  augusta: Which Duchess?`,
  `
  ted: Mossop's.
  augusta: This isn't the Navy. Never mind. I have a guest here who came in out of the storm, and he won't give his name.
  ted:( I'm no good for company, your ladyship. I've lost Duchess.
  augusta: Which Duchess?`,
  `
  ted: My sow. Twenty-six stone. Pink. One ear that flops.
  augusta: How curious. My guest has an ear that flops.
  ted: Has he.
  augusta: He's eaten the sprouts, the fruit and the bowl the fruit was in. I put it down to the war.
  ted:o Your ladyship, have you got your spectacles on?
  augusta: I sat on them on Tuesday.
  ted: Hold the telephone out to him, would you?
  * There's a long, contented grunt.
  ted:) DUCHESS! You stop there, my beauty! I'll come for you soon as my tractor starts!
  augusta:( Oh. I thought he was a colonel.`,
  { when: before('pig'), does: 'pig', notes: [['ted', "Duchess is safe at the Hall. Now his tractor won't start."], ['augusta', 'Her guest was a pig. She liked having somebody to talk to.']] });

either('ted', 'joan',
  `
  joan: Spriggs's Garage. If you want my dad, he's retired. If you want it fixed, it's me.
  ted:( Ted Mossop. My tractor won't go, and I've a sow to fetch from the Hall.`,
  `
  ted: Mossop's. Be quick, I'm trying to start a tractor with a kettle.
  joan: You've got a tractor?
  ted:( I've got a big cold ornament.`,
  `
  joan: What's she doing?
  ted: She goes "nnnnn".
  joan: Not "nnnnn-uh"?
  ted: No. Just "nnnnn".
  joan:) That's your glow plug. Warm it on the stove and hit it with a spoon. I'll wait.
  * A stove door. A spoon. A great deal of coughing, and then a roar.
  ted:) She's GOING! What do I owe you?
  joan:) I built a snowplough in October, Mr. Mossop. Eleven foot, out of a bus. All it wants is a tractor.
  ted:o And nobody would lend you one?
  joan: The Council said "How sweet".
  ted:) Get your coat on. We'll do the whole village.`,
  { when: (s) => after('pig')(s) && before('plough')(s), does: 'plough', notes: [['joan', 'Her plough is out, on the front of the tractor. The village roads are open.'], ['ted', 'Out ploughing with Joan, and Duchess riding behind.']] });

const lostSister = [
  `
  gale: Muffling Halt. If it's about the 6.14, it's in a snowdrift.
  desmond: I didn't ask for you, sir. I'm trying to find a ship. My sister was coming today.`,
  `
  desmond: Clarke's Bakery. We're shut, but I'm lonely, so go ahead.
  gale: Muffling Halt here. I've a train in a snowdrift, and nineteen people in my waiting room.
  desmond:( Then you've troubles of your own. My sister was coming today. I met every train till they stopped.`,
  `
  gale: Coming from where?
  desmond: Kingston, Jamaica. Green hat. She'd have a hat box, and an opinion.
  gale:o Would she play dominoes?
  desmond:o Would she WIN at dominoes?
  gale: She's had my whistle off me, and she's playing for the clock. Madam! MADAM! It's for you!
  * Somebody takes the telephone, firmly.
  desmond:) Pearl? PEARL! No, it isn't always like this! I don't know who told you that! I told you that!
  desmond:) Mr. Gale, don't let her out of your sight. I've a black cake here that's been in rum since August, and thirty loaves nobody's fetched.`,
] as const;
either('desmond', 'gale', lostSister[0], lostSister[1], `${lostSister[2]}
  gale:( We'd be glad of any of it. But there's four foot of snow between us.`,
  { when: before('pearl', 'plough'), does: 'pearl', notes: [['desmond', "Pearl's safe at the Halt. He has thirty loaves and a black cake for the passengers, and no way through the snow."], ['gale', 'His nineteen passengers are hungry. Desmond has bread, but the road is under four foot of snow.']] });
either('desmond', 'gale', lostSister[0], lostSister[1], `${lostSister[2]}
  gale:( We'd be glad of any of it. We're down to one mint. Have you anything that would get here?
  desmond:( I've a bread van with no wheels showing.`,
  { when: (s) => after('plough')(s) && before('pearl')(s), does: 'pearl', notes: [['desmond', "Pearl's safe at the Halt. He has thirty loaves and a black cake for the passengers, and his van's stuck."], ['gale', 'His nineteen passengers are hungry. Desmond has bread, but no way to bring it.']] });

const loaded: Extra = { when: (s) => after('plough', 'pearl')(s) && before('supper')(s), does: 'supper', notes: [['gale', 'Everybody at the Halt has had supper. Somebody has put a paper hat on the signal.']] };
talk('desmond', 'joan', `
  joan: Garage. Well, plough. I've only stopped to thaw my eyebrows.
  desmond: Miss Spriggs, does your road go past the Halt?
  joan: It does now.
  desmond: Would it stop at a bakery on the way? I've thirty loaves, a black cake and me.
  joan: There's a pig on the back.
  desmond: Is she friendly?
  joan:) She's warm. Bring a blanket.
  desmond:) Then tell my sister I'm coming by sleigh. She'll never believe the pig.`, loaded);
talk('gale', 'joan', `
  joan: Garage. Well, plough. I've only stopped to thaw my eyebrows.
  gale:( Halt here. I've nineteen people eating one mint. There's bread at Clarke's, if anyone could get to it.
  joan: I went past Clarke's ten minutes ago.
  gale:o PAST it?
  joan: I'm in a plough, Mr. Gale. It's going past things that makes it a plough.
  gale: Could you go past it and stop?
  joan:) Put the kettle on. Three of us and a pig.`, loaded);
const byTed = (caller: 'desmond' | 'gale') => `
  ted:) Mossop's! Can't stop! Only came back for my other hat!
  ${caller}: Mr. Mossop, there's nineteen hungry people at the Halt, and thirty loaves at the bakery.
  ted: And what's in between?
  ${caller}: Snow.
  ted:) Not for long there isn't. JOAN! LEFT AT THE BAKERY!
  * An engine, a cheer and a pig.
  ${caller}:) I think that was a yes.`;
talk('desmond', 'ted', byTed('desmond'), loaded);
talk('gale', 'ted', byTed('gale'), loaded);

either('queenie', 'gale',
  `
  gale: Muffling Halt. Nothing's running but my nose.
  queenie:( That's not the doctor. I want the doctor! Oh, this blessed telephone!`,
  `
  queenie:( Fox and Firkin, we're full, I'm sorry, and unless you're a doctor I've not got time!
  gale: I'm not a doctor. I'm Mr. Gale at the Halt.`,
  `
  queenie: There's a girl in my stable having a baby. In a STABLE. I'd no rooms! I'll never hear the end of it from the Vicar!
  gale: Has she got long?
  queenie:o She's got about ten minutes, and I've got a barmaid and a bucket!
  gale:o Hold on. There's a gentleman here off the train with a black bag. He strapped up a cook's ankle. DOCTOR NAYAR, SIR?
  * Footsteps. A calm voice says "Hot water, clean towels, and tell her she's doing well."
  queenie: He says you're doing well, love! He says push! No, not you, Mr. Gale!
  * Quite a lot happens. Then somebody very new says "Waaaaah."
  queenie:) It's a boy! Oh, he's all cross and purple! He's like my dad!
  gale:) Ladies and gentlemen, the {time} has arrived.`,
  { when: before('baby'), does: 'baby', notes: [['queenie', "There's a baby boy in her stable, born by telephone. She's wrapped him in a bar towel."], ['gale', "Doctor Nayar's in his waiting room, off the 6.14."]] });

either('tripp', 'queenie',
  `
  queenie: Fox and Firkin.
  tripp:< Oh. It's you. I asked for somebody else.`,
  `
  tripp: Post Office, Winifred Tripp speaking.
  queenie:< Oh, for heaven's sake. I never asked for you.`,
  `
  queenie: Well, you've got me, so you can say it. Nineteen years, Win.
  tripp:< It was Mother's trifle bowl, Queenie.
  queenie:< I KNOW whose bowl it was!
  * Nobody says anything. Behind Queenie, somebody small starts to cry.
  tripp:o Is that him? Is that the baby?
  queenie:( I've got him in a bar towel. It says "Stout" on it.
  tripp: I've got the shawl.
  queenie:o Not Mother's shawl.
  tripp: In tissue paper. I was keeping it for when one of us needed it.
  queenie:( Win?
  tripp:( Yes?
  queenie:) I've still got the bowl. Come and have some trifle.`,
  { when: (s) => after('baby')(s) && before('sisters')(s), does: 'sisters', notes: [['tripp', 'She’s taking the shawl round to the Fox, as soon as she’s shut the Post Office. Mother would have been pleased.'], ['queenie', 'She and Winifred are speaking. Neither of them has stopped yet.']] });

talk('dunnock', 'pym', `
  * You put him through to somebody who isn't a clock.
  pym: School H—
  dunnock: No need to say anything, Miss. You never do. I'll go straight in.
  dunnock: Enid. I've checked your locks every night for two years. There's nothing wrong with your locks.
  pym:o ...
  dunnock:( It's only that it's the nicest bit of my day. I'm forty-one, I've a pension and a bicycle, and I'd like to ask you to marry me.
  dunnock: And then I'd stop there and look at my boots. How did it sound?
  pym: At the third stroke...
  dunnock:o That's not her usual voice.
  pym:) ...it will be yes, Albert. Precisely.
  * Pip. Pip. Pip. That's eleven children, all doing the pips.`,
  { asked: 'clock', when: before('engaged'), does: 'engaged', notes: [['dunnock', 'Engaged. He has dropped his helmet in the coal.'], ['pym', 'Engaged to Albert Dunnock. The children want to know who gets the bicycle.']] });

either('toby', 'pocket',
  `
  pocket: Pocket.
  toby: Is that the North Pole?`,
  `
  toby: Hello? Is that the North Pole ringing me BACK?
  pocket:o I must have the wrong number.`,
  `
  pocket: The... who's this?
  toby: It's Toby. I'm six. You've got the right voice. Have you got a beard?
  pocket: I have, as it happens.
  toby: Is it white? Is your suit red?
  pocket:( It's in the wardrobe. It's not been out since my Elsie died.
  toby:( You have to put it on. It's TONIGHT.
  * A long creak, like a wardrobe, or like a man getting up who hadn't planned to.
  pocket:) Ho.
  toby:o ...
  pocket:) Ho, ho, HO! Now then, young Toby. What's it to be?
  toby:) I don't want anything. Mummy's at work, and Nan's asleep in her teeth. I just wanted to see if you were all right.
  pocket:) D'you know, lad, I believe I am. Look out of your window. Three doors up. I'll wave.`,
  { when: before('santa'), does: 'santa', notes: [['toby', 'He has met Father Christmas, who lives three doors up.'], ['pocket', 'The red suit still fits. He is going round to Toby and his Nan for breakfast.']] });

either('augusta', 'surgery',
  `
  surgery: Doctor's out! Doctor's out! Who's a clever boy?
  augusta: I beg your pardon?`,
  `
  augusta: Muffling Hall.
  surgery: Number, please! Where's Gussie?
  augusta:o I beg your pardon?`,
  `
  surgery: Gussie! Gussie, old girl! Splice the mainbrace!
  augusta:o Nobody calls me that. Nobody's called me that since...
  surgery: Where's Gussie? Mind the step, Gussie. That's my girl.
  augusta:( That's Hector. That's the Admiral. That's exactly how he said it.
  augusta:( You're Bosun. I gave you to the doctor. I couldn't bear it, you see. You had his voice.
  surgery: Goodnight, Gussie. Warm enough?
  * It's a while before anybody says anything.
  augusta:) Yes, Hector. Quite warm enough, thank you.
  augusta:) Bosun, would you care to come home? There's a great deal of fruit. Well, there was.
  surgery: Who's a clever boy?
  augusta:) You are. You always were.`,
  { when: (s) => after('plough')(s) && before('admiral')(s), does: 'admiral', notes: [['augusta', "Bosun is coming home. He has the Admiral's voice."], ['surgery', 'He has found Gussie.']] });

either('vicar', 'pym',
  `
  pym: School House. Speak up. I've eleven children here, and three of them are the back of a camel.
  vicar:( Miss Pym, it's Loft. I'm ringing round to say there'll be no carols.`,
  `
  vicar:( The Vicarage. If it's about the carols, I'm so sorry.
  pym: It's about the children. They're all still here in their costumes, and they won't stop.`,
  `
  vicar:( I can't get into the church, the shovel's broken, and the organ's got a frog in it.
  pym: You could have these. They've been singing at me since three o'clock.
  vicar:( How I'd love to hear them.
  pym: Well, that's easily done. Children! Sing to the Vicar! Not you, Michael, you're a sheep.
  * Eleven voices, a long way off, and as clear as frost. One of them goes "baa".
  vicar:o Miss Pym! I can hear them!
  pym: That's what it's for, Vicar. It's a telephone.
  vicar:) But if I can hear them from here, then anybody could hear anybody! Operator? Are you there? I know you're there.
  vicar:) How many of us could you put through AT ONCE?`,
  { when: before('carols'), does: 'carols', notes: [['vicar', "He wants the whole village on one line at midnight. Whoever's happy by then will sing."], ['pym', "Her children will sing to anybody who'll listen."]] });

// ---- The calls people ask for ----

talk('tripp', 'vicar', `
  vicar: The Vicarage.
  tripp: It's only Winifred, Vicar. What time are the carols?
  vicar:( There aren't any, Mrs. Tripp. The church has snow up to the pulpit, and I've broken the shovel. I hit a font.
  tripp:o No carols? On Christmas Eve?
  vicar:( I've nobody to sing them, and nowhere to do it. I'm sitting here in my cassock with a boiled egg.
  tripp: Well, I shan't tell a soul.
  * She's going to tell everybody.`,
  { when: before('carols'), notes: [['vicar', "The church is full of snow. He's nobody to sing the carols."]] });
talk('tripp', 'vicar', `
  vicar:) The Vicarage!
  tripp: It's only Winifred, Vicar. What time are the carols?
  vicar:) Midnight, Mrs. Tripp! By telephone!
  tripp:o By TELEPHONE?
  vicar:) Everybody at home, and everybody together. But not a word. I'd like it to be a surprise.
  tripp: Well, I shan't tell a soul.
  * She's going to tell everybody.`,
  { when: after('carols') });
talk('tripp', 'dunnock', `
  dunnock: Police House.
  tripp: Constable, there's a light on at Abel Pocket's.
  dunnock: He lives there, Mrs. Tripp.
  tripp: He never puts it on! He's sat in the dark since Elsie went. And he was such a lovely Father Christmas at the infants' party. That red suit! That laugh!
  dunnock: Would you like me to arrest him?
  tripp:< I'd like somebody to talk to him.`,
  { when: before('santa'), notes: [['pocket', "Used to be Father Christmas at the infants' party. He still has the red suit."]] });
talk('tripp', 'dunnock', `
  dunnock: Police House.
  tripp: Constable, there's a man in red on Abel Pocket's step, waving at the houses.
  dunnock: That IS Abel Pocket, Mrs. Tripp.
  tripp:o He's got the suit on? He's got the SUIT on?
  dunnock: Shall I have a word?
  tripp:) Don't you dare. I'm waving back.`,
  { when: after('santa') });
talk('tripp', 'pocket', `
  pocket: Pocket.
  tripp: Abel, it's Winifred. Queenie's had a baby. I mean, not HER. In her stable.
  pocket: You'll be going round, then.
  tripp:< I will not. We don't speak. Not since the trifle bowl.
  pocket: My Elsie and I had a row about a wheelbarrow once. Three days. I'd give anything for those three days.
  tripp:( ...
  tripp:( I've still got Mother's christening shawl, you know. I've got it here on the counter.`,
  { when: after('baby'), notes: [['tripp', 'She wants to see the baby, and has a christening shawl for it. She and Queenie are sisters, and haven’t spoken for nineteen years.']] });
talk('tripp', 'queenie', `
  queenie: Fox and Firkin.
  tripp:< Is that Queenie Marsh?
  queenie:< Is that Winifred Tripp?
  * They both hang up at once. It's the most they've agreed on since 1938.`,
  { when: before('baby'), notes: [['tripp', 'Sister of Queenie at the Fox. They haven’t spoken for nineteen years.'], ['queenie', 'Sister of Winifred at the Post Office. There was a trifle bowl.']] });
talk('queenie', 'tripp', `
  tripp: Post Office.
  queenie:< I asked for a DOCTOR, not a busybody!
  tripp:< Queenie Marsh, I'd know that voice anywhere. I've been avoiding it since 1938.
  * They race each other to hang up. It's a tie.`,
  { when: before('baby'), notes: [['tripp', 'Sister of Queenie at the Fox. They haven’t spoken for nineteen years.'], ['queenie', 'Sister of Winifred at the Post Office. There was a trifle bowl.']] });

talk('vicar', 'trunks', `
  trunks: Trunks. Stoat Magna. Beryl.
  vicar: I'd like the Bishop, please. I want to ask whether it counts as Christmas if nobody comes.
  trunks: Lines are down past here, my love. I can't get you a bishop. I could get you the Stoat Magna chip shop.
  vicar:( What would they say, do you think?
  trunks: They'd say come early.`,
  { notes: [['trunks', 'The lines are down past Stoat Magna. Nobody can ring out of the valley tonight.']] });
talk('vicar', 'ted', `
  ted: Mossop's.
  vicar: Mr. Mossop, have you a shovel I might borrow?
  ted:( I've a shovel. I've no pig. I'd swap.
  vicar:o I haven't got your pig.
  ted: That's what everybody says.`,
  { when: before('pig'), notes: [['ted', "His pig's gone missing."]] });
talk('vicar', 'tripp', `
  tripp: Post Office.
  vicar: Mrs. Tripp, might you let people know there aren't any carols?
  tripp: I let them know at ten past six, Vicar.
  vicar: You rang everybody?
  tripp: I opened the window.
  tripp: It's Enid Pym I feel for. Eleven children stuck at the school with her, all dressed up and singing their hearts out, and nobody to hear them.`,
  { when: (s) => before('carols')(s) && s.heard.has('tripp-vicar'), notes: [['pym', 'Kept at the school with eleven children, who are singing and singing.']] });

talk('dunnock', 'pym', `
  pym: School House.
  dunnock: Ah. Miss Pym. Enid. Miss Pym. It's the constable. It's Albert. It's the police.
  pym: Good evening, Albert.
  dunnock: I was wondering.
  pym: Yes?
  dunnock:( How your locks were.
  pym:( They're the same as last night. And Tuesday.
  dunnock:( Good. Good locks. Goodnight.
  * He puts the telephone down, and then, faintly, his head.`,
  { asked: 'pym', when: before('engaged'), notes: [['dunnock', "There's something he can't say to Enid Pym. It isn't about locks."]] });
talk('dunnock', 'clock', `
  clock: At the third stroke, it will be {time}, precisely.
  dunnock: Right. Good evening. "Enid," I'd say. "Enid, I've checked your locks every night for two years."
  clock: At the third stroke...
  dunnock: "There's nothing wrong with your locks. Will you marry me?"
  * Pip. Pip. Pip.
  dunnock:) See, I can say it to YOU. You're a very good listener, Miss. Same time later?`,
  { when: before('engaged'), notes: [['dunnock', 'He rings the Speaking Clock to practise proposing to Enid Pym. He never listens to who answers.']] });
talk('dunnock', 'augusta', `
  augusta: Muffling Hall.
  dunnock:o Lady Augusta! Is something the matter?
  augusta: You rang me, Constable.
  dunnock: So I did. Is something the matter?
  augusta: I've a gentleman here who came in out of the snow. He hasn't said a word. He's eaten a cushion.
  dunnock: Is he dangerous?
  augusta: He's on the chaise longue.`,
  { when: before('pig'), notes: [['augusta', "A stout, silent stranger came in out of the snow, and he's eating everything. She can't find her spectacles."]] });

talk('queenie', 'surgery', `
  surgery: Doctor's out! Doctor's out!
  queenie:o Out WHERE?
  surgery: Doctor's on the train! Mind the gap! Two at bedtime!
  queenie:( Is there anybody there who isn't a parrot?
  surgery: Who's a clever boy?
  queenie:( It's a girl! She's in my stable! And she's going to have a baby!
  surgery: Splice the mainbrace!`,
  { when: before('baby'), notes: [['queenie', "There's a girl having a baby in her stable, and she can't find the doctor."], ['surgery', "The doctor's out. He's on the train, says the parrot."]] });
talk('queenie', 'trunks', `
  trunks: Trunks. Stoat Magna. Beryl.
  queenie:( An ambulance! For the Fox and Firkin!
  trunks: Oh, my love, it's stuck behind the gritter, and the gritter's stuck behind the ambulance.
  queenie:( There's a girl having a baby in my stable!
  trunks:o In a stable? Has she tried... no. I don't suppose you'd have a room.
  queenie:( Don't.`,
  { when: before('baby'), notes: [['queenie', "There's a girl having a baby in her stable, and she can't find the doctor."], ['trunks', 'The lines are down past Stoat Magna. Nobody can ring out of the valley tonight.']] });
talk('queenie', 'vicar', `
  vicar: The Vicarage.
  queenie: Vicar, I've a baby here wants christening, and he's nothing to wear but a bar towel.
  vicar:o A baby? Tonight? At the INN?
  queenie:< In the stable. Go on. Say it.
  vicar:) I wasn't going to say anything.
  queenie:( We'd a lovely shawl in our family. My sister's got it. Of course I shan't ask.`,
  { when: after('baby'), notes: [['queenie', 'Her sister Winifred has the family christening shawl. She won’t ask for it.']] });

talk('augusta', 'trunks', `
  trunks: Trunks. Stoat Magna. Beryl.
  augusta: Fortnum's, please. I have a guest who's eaten my supper, and I'd like another.
  trunks: Lines are down, my lady. Who's your guest?
  augusta: He won't say. He came in with the snow, very stout, very pink, and lay down by the fire. I expect he's a colonel.
  trunks: Has he a moustache?
  augusta: He has a great many whiskers, and no conversation.`,
  { when: before('pig'), notes: [['augusta', "A stout, silent stranger came in out of the snow, and he's eating everything. She can't find her spectacles."], ['trunks', 'The lines are down past Stoat Magna. Nobody can ring out of the valley tonight.']] });
talk('augusta', 'queenie', `
  queenie: Fox and Firkin, and it had better be quick.
  augusta: A crate of stout to the Hall, please. My guest has started on the curtains.
  queenie: Who've you got up there, my lady?
  augusta: I haven't my spectacles. He's stout, he's pink, and he snores with his mouth shut.
  queenie: I was married to one of those.`,
  { when: before('pig'), notes: [['augusta', "A stout, silent stranger came in out of the snow, and he's eating everything. She can't find her spectacles."]] });
talk('augusta', 'trunks', `
  trunks: Trunks. Stoat Magna. Beryl.
  augusta: The Admiralty, please.
  trunks: The lines are down, my lady. Is it urgent?
  augusta:( No. It's only that my husband used to pick up the telephone there. "Is that you, Gussie?" he'd say. Before I'd even spoken.
  trunks:( I could say it, if you like.
  augusta: That's very kind, Beryl. It wouldn't be the same.
  augusta: He taught the parrot to say it. I gave the parrot away.`,
  { when: (s) => after('plough')(s) && before('admiral')(s), notes: [['augusta', 'Her husband the Admiral called her Gussie. So did his parrot, and she gave it away.']] });
talk('augusta', 'surgery', `
  surgery: Gussie! Where's Gussie?
  augusta:o What did you say?
  surgery: Doctor's out!
  augusta:( I'm so sorry. For a moment I thought... no. I've a guest to see to. Goodbye.`,
  { when: before('plough'), notes: [['augusta', 'The parrot at the Surgery said "Gussie", and she went very quiet.']] });
talk('surgery', 'augusta', `
  augusta: Muffling Hall. Quietly, please, I have a guest.
  surgery: Where's Gussie?
  augusta:o Who IS this?
  surgery: Number, please! Number, please!
  * She hangs up. She doesn't let go of the telephone for a while.`,
  { when: before('plough'), notes: [['augusta', 'The parrot at the Surgery said "Gussie", and she went very quiet.']] });

talk('ted', 'dunnock', `
  dunnock: Police House.
  ted:( I want to report a missing person.
  dunnock: Name?
  ted:( Duchess.
  dunnock: Description?
  ted: Twenty-six stone, pink, lovely eyes. One ear flops. Went through the fence at four o'clock.
  dunnock: Is this a pig, Ted?
  ted:( She's not JUST a pig.
  dunnock: I'll keep an eye out. She'll be somewhere warm, with food. Pigs are cleverer than us.`,
  { when: before('pig'), notes: [['ted', "Duchess, his sow, has gone missing. Twenty-six stone, pink, one ear flops."]] });
talk('ted', 'gale', `
  gale: Muffling Halt.
  ted: Has my pig got on a train?
  gale: There's only been one train, and that's got nineteen on it. I've counted. There's a cook, a doctor, and a lady in a green hat who's winning at dominoes.
  ted: Is anybody pink?
  gale: Everybody's blue, Ted. The stove's gone out.`,
  { when: before('pig', 'baby', 'pearl'), notes: [['gale', "The 6.14's stuck. In his waiting room there's a cook, a doctor, and a lady in a green hat who's winning at dominoes."]] });
talk('ted', 'surgery', `
  surgery: Doctor's out!
  ted:( It's not for me, it's for my tractor. She's gone cold, and she won't turn over. All she says is "nnnnn".
  surgery: Nnnnn!
  ted:) That's it! That's it exactly!
  surgery: Two at bedtime!`,
  { when: (s) => after('pig')(s) && before('plough')(s), notes: [['ted', "Duchess is safe at the Hall. Now his tractor won't start."]] });
talk('ted', 'joan', `
  joan: Garage. Have you got a tractor?
  ted:( I've no time for tractors, girl! I've lost my pig!
  joan: So that's a yes.`,
  { when: before('pig'), notes: [['joan', "She keeps asking for a tractor."], ['ted', "Won't talk about anything till he's found his pig."]] });
talk('joan', 'ted', `
  ted:( Mossop's. Have you got my pig?
  joan: No. Have you got a tractor?
  ted:( I've no time for tractors, girl! I've lost my pig!
  * He's gone. He did have a tractor, though. You could hear him not starting it.`,
  { when: before('pig'), notes: [['joan', "She keeps asking for a tractor."], ['ted', "Won't talk about anything till he's found his pig."]] });

talk('pym', 'dunnock', `
  dunnock: Police House.
  pym: Albert, it's Enid. I wondered if you'd like to come and check my locks.
  dunnock:o What's wrong with them?
  pym: Nothing. Nothing's ever wrong with them.
  dunnock:( Oh. Well, that's good.
  pym:( Yes. Isn't it.
  * You could knit something in the silence.`,
  { when: before('engaged'), notes: [['pym', 'She asks the constable to look at her locks. There’s nothing wrong with her locks.']] });
talk('pym', 'tripp', `
  tripp: Post Office.
  pym: Mrs. Tripp, would you tell eleven mothers that I've still got them all, and they're quite safe?
  tripp: Are they behaving?
  pym:( They're singing. It was charming at three o'clock. They've done every carol there is. I'd pay somebody to come and listen instead of me.
  tripp: And has the constable been?
  pym:( He asked about my locks.
  tripp: Oh, that daft man.`,
  { when: before('carols'), notes: [['pym', "Keeping eleven children safe at the school. They won't stop singing. She wishes somebody else could hear them."]] });
talk('pym', 'tripp', `
  tripp: Post Office.
  pym: Mrs. Tripp, would you tell eleven mothers to stay by the telephone at midnight?
  tripp: I told them at ten past. Is there a solo?
  pym: There's a camel.
  tripp: And has the constable been?
  pym:( He asked about my locks.
  tripp: Oh, that daft man.`,
  { when: after('carols') });
talk('pym', 'desmond', `
  desmond: Clarke's Bakery.
  pym: Mr. Clarke, I've eleven children in costume here. Could one play a shepherd on a mince pie?
  desmond: A mince pie each, and one over for the camel. I'll put them by with your name on.
  pym:o How did you know about the camel?
  desmond:) Miss Pym, I can hear the camel.`, {});

talk('gale', 'trunks', `
  trunks: Trunks. Stoat Magna. Beryl.
  gale: Railway Control, please. I've the 6.14 in a drift, and nineteen people in a room for eight.
  trunks: Lines are down, my love. Are they all right?
  gale: They're cold, they're hungry, and a lady from Jamaica's won my whistle at dominoes. I'm not allowed to be without a whistle.`,
  { when: before('pearl'), notes: [['gale', "The 6.14's stuck. One of his passengers is a lady from Jamaica, who won his whistle at dominoes."], ['trunks', 'The lines are down past Stoat Magna. Nobody can ring out of the valley tonight.']] });
talk('gale', 'augusta', `
  augusta: Muffling Hall.
  gale: Mr. Gale at the Halt, my lady. We've your cook here. She's turned her ankle, but there's a gentleman with a black bag who's seen to it.
  augusta: How very sensible of him. Is she comfortable?
  gale: She's sat on the mail. We've had no supper, my lady. There's nineteen of us, and a tin of mints.
  augusta: I'd send something down, but it's all been eaten.`,
  { when: before('baby', 'supper'), notes: [['gale', "One of his passengers is a gentleman with a black bag, who knows about ankles."]] });
talk('gale', 'augusta', `
  augusta: Muffling Hall.
  gale:) Mr. Gale at the Halt, my lady. We've your cook here, and she's had a very good supper. She says the crust wanted another minute.
  augusta: She always does. How is she?
  gale: She's turned her ankle, but there's a gentleman with a black bag off the train who's seen to it.
  augusta: How very sensible of him.`,
  { when: (s) => after('supper')(s) && before('baby')(s), notes: [['gale', "One of his passengers is a gentleman with a black bag, who knows about ankles."]] });
talk('gale', 'tripp', `
  tripp: Post Office.
  gale:( Have you anything to eat over there, Mrs. Tripp?
  tripp: I've stamps.
  gale: Nineteen people, and we've finished the mints. There's a doctor here says you can live three weeks without food, but he's looking at the coal.
  tripp: It wants somebody with an oven, and somebody with a way through the snow. All I've got is gum.`,
  { when: before('supper'), notes: [['gale', "Nineteen hungry passengers, and one of them's a doctor. He needs food, and a way to get it there."]] });

talk('joan', 'trunks', `
  trunks: Trunks. Stoat Magna. Beryl.
  joan: County Council. Roads. It's Joan Spriggs, about my snowplough.
  trunks: Lines are down, my love. You've got a snowplough?
  joan: Eleven foot. I made it out of a bus. It only wants a tractor on the back. I've written to them four times.
  trunks: What did they say?
  joan:< They said "How sweet".`,
  { when: before('plough'), notes: [['joan', 'She has built a snowplough out of a bus. All it needs is a tractor to push it.'], ['trunks', 'The lines are down past Stoat Magna. Nobody can ring out of the valley tonight.']] });
talk('joan', 'dunnock', `
  dunnock: Police House.
  joan: Constable, how much can you push?
  dunnock: On the bicycle?
  joan: I've got an eleven-foot plough here, and nothing to push it with.
  dunnock: I could ring my bell behind it.
  joan: Who's got a tractor, then?
  dunnock: Only Ted Mossop, and he's not himself.`,
  { when: before('plough'), notes: [['joan', 'She has built a snowplough out of a bus. All it needs is a tractor to push it.'], ['ted', 'The only man in the village with a tractor.']] });
talk('joan', 'pocket', `
  pocket: Pocket.
  joan: Mr. Pocket, it's Joan. Dad says you had a tractor.
  pocket: Sold it to Ted Mossop, the year my Elsie died. I'd nowhere left to drive it to.
  joan:( Are you all right, Mr. Pocket?
  pocket: I ring the Speaking Clock. She's got a nice voice.
  joan:( That's not the same as company.
  pocket: She's never once been out.`,
  { when: before('plough', 'santa'), notes: [['pocket', 'On his own since Elsie died. He rings the Speaking Clock for company.'], ['ted', 'The only man in the village with a tractor.'], ['joan', 'She wants a tractor.']] });

talk('desmond', 'trunks', `
  trunks: Trunks. Stoat Magna. Beryl.
  desmond: Southampton docks, please. The boat from Kingston. My sister was on it.
  trunks: Lines are down, my love. When's she due?
  desmond:( Today! On the 6.14! I was on the platform till they shut the line. It never came.
  trunks: Well, a train's got to be somewhere.
  desmond:( It's her first Christmas here. I told her it hardly ever snows.`,
  { when: before('pearl'), notes: [['desmond', 'His sister Pearl was coming today from Kingston, Jamaica, on the 6.14. It never came.'], ['trunks', 'The lines are down past Stoat Magna. Nobody can ring out of the valley tonight.']] });
talk('desmond', 'tripp', `
  tripp: Post Office.
  desmond: Mrs. Tripp, is there a telegram for me? From Pearl?
  tripp: No, love. What does she look like? I'll put it about.
  desmond: Green hat. She'll be telling somebody they're playing dominoes wrong.
  tripp: And you've baked for her, I suppose.
  desmond:( I've baked for forty. I didn't know what to do with my hands.`,
  { when: before('pearl'), notes: [['desmond', 'His sister Pearl hasn’t come. She wears a green hat and plays dominoes. He’s baked far too much.']] });
talk('desmond', 'dunnock', `
  dunnock: Police House.
  desmond: Constable, have the police got a sledge?
  dunnock: We've got a bicycle.
  desmond: I need to get thirty loaves to the Halt.
  dunnock: You want something with an engine and a big shovel on the front.
  desmond: Has anybody got one of those?
  dunnock: Well, now. You'd have to ask at the Garage, wouldn't you?`,
  { when: (s) => after('pearl')(s) && before('supper')(s), notes: [['desmond', "He needs a lift to the Halt for thirty loaves, from something with a plough on the front."]] });
talk('desmond', 'joan', `
  joan: Garage. Have you got a tractor?
  desmond: I've got a bread van.
  joan: How's it doing?
  desmond:( It's a bread hill.
  joan: I've a plough here that would dig you out in a minute, if I'd anything to push it.`,
  { when: before('plough'), notes: [['joan', 'She has built a snowplough out of a bus. All it needs is a tractor to push it.']] });
talk('gale', 'joan', `
  joan: Garage. Have you got a tractor?
  gale: I've got a train.
  joan:o Does it go?
  gale:( No.
  joan: Then we've both got half of something.`,
  { when: before('plough'), notes: [['joan', 'She has a plough, and needs a tractor to push it.']] });

talk('pocket', 'clock', `
  clock: At the third stroke, it will be {time}, precisely.
  pocket: Evening, my dear. Only me.
  clock: At the third stroke...
  pocket: I had a tin of soup. Tomato. It's not much of a night out there, is it?
  * Pip. Pip. Pip.
  pocket:( No. Well. I shan't keep you. You've a lot of people to tell.`,
  { when: before('santa'), notes: [['pocket', 'On his own since Elsie died. He rings the Speaking Clock for company.']] });
talk('pocket', 'tripp', `
  tripp: Post Office.
  pocket: Winifred. Were there any cards?
  tripp:( Not today, Abel. Are you doing anything tomorrow?
  pocket: I thought I'd have the other tin.
  tripp: You were such a lovely Father Christmas. Have you still got the suit?
  pocket: It's in the wardrobe. I don't open that side.`,
  { when: before('santa'), notes: [['pocket', "Used to be Father Christmas at the infants' party. He still has the red suit."]] });
talk('pocket', 'surgery', `
  surgery: Who's a clever boy?
  pocket: Not me, I'm afraid.
  surgery: Doctor's out!
  pocket: That's all right. How are you?
  surgery: Mind the step!
  pocket:) D'you know, that's good advice.`, {});

talk('toby', 'trunks', `
  trunks: Trunks. Stoat Magna. Beryl.
  toby: The North Pole, please. I want Father Christmas.
  trunks: Oh, bless you. The lines are down, my love.
  toby:o ALL the way?
  trunks: Can't your mum help?
  toby: She's at work at the Fox. Nan's asleep in her teeth. I only want to ask if he's all right, because of the snow.
  trunks:( I'm sure there's somebody who'd love to be asked that.`,
  { when: before('santa'), notes: [['toby', "He's six, and he wants to ask Father Christmas if he's all right in the snow."]] });
talk('toby', 'dunnock', `
  dunnock: Police House.
  toby: Father Christmas is missing.
  dunnock:o Since when?
  toby: Since LAST year. Can you look for a man with a white beard and a red suit?
  dunnock: Did he used to come to the infants' party?
  toby: Not any more. He stopped.
  dunnock: So he did. That was after... yes. Somebody ought to give him a ring.`,
  { when: before('santa'), notes: [['toby', "He's six, and he's looking for a man with a white beard and a red suit. There used to be one at the infants' party."]] });

// ---- Wrong numbers worth having ----

talk('toby', 'clock', `
  clock: At the third stroke, it will be {time}, precisely.
  toby: Is it bedtime?
  clock: Precisely.
  toby:( Oh.`, {});
talk('toby', 'vicar', `
  vicar: The Vicarage.
  toby: Are you Father Christmas?
  vicar: No, but we've a mutual friend.
  toby: Have you got a beard?
  vicar:( I tried in 1949. The Bishop wrote to me.`, {});
talk('toby', 'surgery', `
  surgery: Number, please!
  toby: Are you a reindeer?
  surgery: Who's a clever boy?
  toby:) ME!
  * They go on like this for some time.`, {});
talk('toby', 'augusta', `
  augusta: Muffling Hall.
  toby: Is your house very big, and is there a man in it with a white beard?
  augusta: Several. They're paintings.`, {});
talk('toby', 'ted', `
  ted: Mossop's.
  toby: Have you got any reindeer?
  ted: I've sheep.
  toby: Can they fly?
  ted: Not on purpose.`, {});
talk('toby', 'pym', `
  pym: School House.
  toby:o Miss! It's Toby! I'm not at school, I had a cough!
  pym: Toby Bell, why aren't you in bed?
  toby: Are you ALWAYS there, Miss?
  pym:) I live here, dear. We don't just put you in the cupboard.`, {});
talk('dunnock', 'queenie', `
  queenie: Fox and Firkin.
  dunnock: Will you marry me?
  queenie:o Albert Dunnock!
  dunnock:o That's not you, Miss.
  queenie: No, it isn't, and it's not me you want, either. Try it on HER, love.`,
  { asked: 'clock', when: before('engaged'), notes: [['dunnock', "He'll propose to whoever picks up, as long as he thinks it's the Speaking Clock."]] });
talk('dunnock', 'pocket', `
  pocket: Pocket.
  dunnock: Will you marry me?
  pocket: I'd have to think about it.
  dunnock:o Mr. Pocket! I thought you were the clock!
  pocket: No. I ring her too, though. Lovely woman. Never interrupts.`,
  { asked: 'clock', when: before('engaged', 'santa'), notes: [['dunnock', "He'll propose to whoever picks up, as long as he thinks it's the Speaking Clock."], ['pocket', 'On his own since Elsie died. He rings the Speaking Clock for company.']] });
talk('vicar', 'clock', `
  clock: At the third stroke, it will be {time}, precisely.
  vicar: I had hoped for somebody higher up.
  clock: Precisely.`, {});
talk('vicar', 'queenie', `
  queenie: Fox and Firkin, and don't you start.
  vicar: I haven't said anything.
  queenie:< I'd have GIVEN her a room, Vicar, if I'd had a room!
  vicar: Mrs. Marsh, who are we talking about?`,
  { when: before('baby'), notes: [['queenie', "She's turned a girl away for want of a room. The girl's in the stable."]] });
talk('vicar', 'surgery', `
  surgery: Splice the mainbrace!
  vicar: Good evening, Bosun. Is the doctor in?
  surgery: Where's Gussie?
  vicar: I don't believe I know a Gussie. Was she the Admiral's?`,
  { when: before('admiral'), notes: [['surgery', "The parrot's called Bosun. He used to belong to the Admiral, and he keeps asking for Gussie."]] });
talk('pocket', 'augusta', `
  augusta: Muffling Hall.
  pocket: Beg pardon, my lady. You're not who I asked for.
  augusta: It's late, Mr. Pocket. It seems to be late every night, don't you find?
  pocket:( I do, my lady.
  augusta: Well. Goodnight.
  pocket: Goodnight, my lady.
  * Neither of them hangs up for a moment.`, { when: before('admiral') });
talk('augusta', 'clock', `
  clock: At the third stroke, it will be {time}, precisely.
  augusta: That's what you said last time.`, {});
talk('surgery', 'clock', `
  clock: At the third stroke...
  surgery: At the third stroke...
  clock: Precisely.
  surgery: Precisely.
  * Pip. Pip. Pip.
  surgery:) PIP!`, {});
talk('surgery', 'dunnock', `
  dunnock: Police House.
  surgery: Help! Help! Doctor's out!
  dunnock:o I'm on my way!
  dunnock: Hold on. Is this the parrot again?
  surgery: Who's a clever boy?
  dunnock:( Not me. I had one boot on.`, {});
talk('surgery', 'trunks', `
  trunks: Trunks. Stoat Magna. Beryl.
  surgery: Trunks! Stoat Magna! Beryl!
  trunks:o Who's this?
  surgery: Who's this?
  trunks:) Oh, you're good. You want to come and work here.`, {});
talk('surgery', 'vicar', `
  vicar: The Vicarage.
  surgery: Gussie! Where's Gussie?
  vicar: Bosun, is that you? There's no Gussie here. You want whoever the Admiral was married to.`,
  { when: before('admiral'), notes: [['surgery', "The parrot's called Bosun. He used to belong to the Admiral, and he wants somebody called Gussie."]] });
talk('joan', 'gale', `
  gale: Muffling Halt.
  joan: Can I borrow your engine?
  gale:o For how long?
  joan: How long's it stuck for?`, { when: before('plough') });

export const TALKS: readonly Talk[] = talks;

/** What stops being news, and when. */
export const SETTLED: readonly (readonly [string, Turn])[] = (
  [
    ['gone missing', 'pig'], ["found his pig", 'pig'], ['silent stranger', 'pig'],
    ["tractor won't start", 'plough'], ['needs a tractor', 'plough'], ['is a tractor', 'plough'], ['for a tractor', 'plough'], ['wants a tractor', 'plough'], ['with a tractor', 'plough'],
    ['It never came', 'pearl'], ["hasn't come", 'pearl'],
    ['no way through', 'supper'], ["van's stuck", 'supper'], ['hungry', 'supper'], ['needs a lift', 'supper'],
    ["can't find the doctor", 'baby'], ['black bag', 'baby'], ['for want of a room', 'baby'],
    ["haven't spoken", 'sisters'], ['trifle bowl', 'sisters'], ["won't ask for it", 'sisters'],
    ["can't say to Enid", 'engaged'], ['practise proposing', 'engaged'], ["He'll propose", 'engaged'], ['her locks', 'engaged'],
    ['for company', 'santa'], ['wants to ask Father Christmas', 'santa'], ['looking for a man', 'santa'], ['He still has', 'santa'],
    ['went very quiet', 'admiral'], ['gave it away', 'admiral'], ['asking for Gussie', 'admiral'], ['called Gussie', 'admiral'], ['liked having somebody', 'admiral'],
    ['nobody to sing', 'carols'], ['could hear them', 'carols'], ['singing and singing', 'carols'],
  ] as const
).map(([part, turn]) => [curl(part), turn]);
export const settled = ([, text]: Note, done: ReadonlySet<Turn>): boolean => SETTLED.some(([part, turn]) => done.has(turn) && text.includes(part));

// ---- What they ask you for ----

const ask = (to: Who | null, script: string, when?: Ask['when']): Ask => ({ to, line: read(script)[0]!, ...(when ? { when } : {}) });
export const ASKS: Partial<Record<Who, readonly Ask[]>> = {
  tripp: [
    ask('vicar', "tripp: The Vicarage, please, dear. I want to know what time the carols are.", before('sisters')),
    ask('dunnock', "tripp: The Police House, dear. I've seen a light.", before('sisters')),
    ask('pocket', "tripp: Nine Church Lane. Not the Fox. I'm not asking for the Fox. I only happen to have heard there's a baby at the Fox.", (s) => after('baby')(s) && before('sisters')(s)),
  ],
  vicar: [
    ask('tripp', "vicar:( The Post Office, please, Operator. I've some sad news to spread, and she's quicker than a bell.", (s) => before('carols')(s) && s.heard.has('tripp-vicar')),
    ask('trunks', "vicar:( Trunks, please. I should like a word with the Bishop.", before('carols')),
    ask('ted', "vicar:( Mossop's Farm? I'm looking for a shovel. Or a miracle, but I'd start with a shovel.", (s) => before('carols', 'pig')(s)),
  ],
  dunnock: [
    ask('pym', "dunnock: The School House, please, Miss. It's police business. It's sort of police business.", before('engaged')),
    ask('clock', "dunnock: The Speaking Clock, please, Miss. No reason.", before('engaged')),
    ask('clock', "dunnock:( The Speaking Clock again, Miss. I nearly had it that time.", before('engaged')),
  ],
  queenie: [
    ask('surgery', "queenie:o The doctor! Quick as you like! There's a girl in my stable!", before('baby')),
    ask('trunks', "queenie:o Get me Trunks! Get me an ambulance! Get me ANYBODY with a bag!", before('baby')),
    ask('vicar', "queenie: The Vicarage. And not the Post Office. I shouldn't dream of asking the Post Office.", (s) => after('baby')(s) && before('sisters')(s)),
  ],
  augusta: [
    ask('trunks', "augusta: Good evening. I should like Fortnum's. A gentleman has eaten my supper.", before('pig')),
    ask('queenie', "augusta: The public house, please. My guest looks thirsty.", before('pig')),
    ask('trunks', "augusta:( The Admiralty, please, if they're still up. It's gone so quiet here.", (s) => after('plough')(s) && before('admiral')(s)),
  ],
  surgery: [
    ask(null, "surgery: Number, please! Number, please! Where's Gussie?", before('admiral')),
    ask(null, "surgery: Doctor's out! Splice the mainbrace! Gussie! GUSSIE!", before('admiral')),
  ],
  ted: [
    ask('dunnock', "ted:( Police. I want to report a missing person. She's called Duchess.", before('pig')),
    ask('gale', "ted:( Try the Railway Halt. She might have got on a train. She's cleverer than you'd think.", before('pig', 'baby', 'pearl')),
    ask('surgery', "ted:( Get me the doctor. It's my tractor. She's gone all cold.", (s) => after('pig')(s) && before('plough')(s)),
  ],
  pym: [
    ask('tripp', "pym: The Post Office, please. I'm sorry about the noise. That's the camel.", before('engaged')),
    ask('dunnock', "pym: The Police House, please. It's about my locks. It's always about my locks.", before('engaged')),
    ask('desmond', "pym: The Bakery, please, before the shepherds turn on each other.", before('engaged', 'supper')),
  ],
  gale: [
    ask('trunks', "gale:( Trunks, please. I've a train where there oughtn't to be one.", before('pearl')),
    ask('augusta', "gale: Muffling Hall, please. We've got their cook.", before('baby')),
    ask('tripp', "gale:( The Post Office. She sells biscuits, doesn't she? Tell me she sells biscuits.", before('supper')),
  ],
  joan: [
    ask('trunks', "joan: Trunks, please. The Council. They'll be sorry they said \"sweet\".", before('plough')),
    ask('dunnock', "joan: The Police House. How strong is he, do you know?", before('plough')),
    ask('pocket', "joan: Nine Church Lane. Dad says old Mr. Pocket had a tractor once.", before('plough', 'santa')),
  ],
  desmond: [
    ask('trunks', "desmond:( Trunks, please, Operator. I need a ship.", before('pearl')),
    ask('tripp', "desmond:( The Post Office. Somebody must have heard something. SHE must have heard something.", before('pearl')),
    ask('dunnock', "desmond: The Police House, please. I need to get a great deal of bread through a great deal of snow.", (s) => after('pearl')(s) && before('supper')(s)),
  ],
  pocket: [
    ask('clock', "pocket: Just the Speaking Clock, please, my dear. I like to know.", before('santa')),
    ask('tripp', "pocket: Post Office, please. In case there was a card.", before('santa')),
    ask('clock', "pocket: The Speaking Clock again, if she's not busy.", before('santa')),
  ],
  toby: [
    ask('trunks', "toby: Hello. The North Pole, please.", before('santa')),
    ask('dunnock', "toby: Can I have the police? I've lost Father Christmas.", before('santa')),
  ],
};

// ---- Everybody else, and wrong numbers ----

/** How each of them picks up, how they take a wrong number, and what they say when they get one. */
export const MANNERS: Record<Who, { answer: string; wrong: string; oops: string }> = {
  vicar: { answer: "vicar: The Vicarage.", wrong: "vicar: No, no, don't apologise. Every wrong number is somebody's right one.", oops: "vicar:( Oh dear. I seem to have been put through to the wrong person. It's a parable, really." },
  tripp: { answer: "tripp: Post Office.", wrong: "tripp: Wrong number? Well, don't ring off, dear. What's the news?", oops: "tripp: That's not who I asked for. Still, now I've got you, what are you having for your dinner?" },
  dunnock: { answer: "dunnock: Police House.", wrong: "dunnock: No harm done. I'll put it down as an incident.", oops: "dunnock:o You're not who I wanted. Sorry. Carry on. Lock up." },
  queenie: { answer: "queenie: Fox and Firkin.", wrong: "queenie: Wrong number, love, and I've a bar four deep.", oops: "queenie:< That's never who I asked for! Is the operator ASLEEP?" },
  augusta: { answer: "augusta: Muffling Hall.", wrong: "augusta: You have the wrong number. How nice. Do stay on.", oops: "augusta: You're not who I asked for. I shan't make a fuss. I was brought up not to." },
  surgery: { answer: "surgery: Doctor's out!", wrong: "surgery: Who's a clever boy? Not you! Not you!", oops: "surgery: Wrong number! Wrong number! Where's Gussie?" },
  ted: { answer: "ted: Mossop's.", wrong: "ted: Wrong number? You want to clear the snow off your dial.", oops: "ted: I didn't want you. No offence. Mind how you go." },
  pym: { answer: "pym: School House.", wrong: "pym: Wrong number, dear. Sit up straight and try again.", oops: "pym: I'm so sorry, I asked for somebody else. BALTHAZAR, PUT THAT DOWN. Not you." },
  gale: { answer: "gale: Muffling Halt.", wrong: "gale: You want the other platform, as it were.", oops: "gale: That's not who I asked for. We apologise for any inconvenience." },
  joan: { answer: "joan: Garage.", wrong: "joan: Wrong number. Nothing's broken, then? Shame.", oops: "joan: Crossed wires. I could fix that board of hers, you know, if she'd let me at it." },
  desmond: { answer: "desmond: Clarke's Bakery.", wrong: "desmond: Wrong number, my friend. Have a bun anyway.", oops: "desmond: You're not who I asked for. Happy Christmas, all the same." },
  pocket: { answer: "pocket: Pocket.", wrong: "pocket: Wrong number? That's all right. It was nice to hear it ring.", oops: "pocket: Oh. That's not who I wanted. Well, it's a voice, isn't it?" },
  toby: { answer: "toby: Hello, I'm Toby, I'm six, and I'm not supposed to answer.", wrong: "toby: You've got the wrong number. It's all right. I do that with sums.", oops: "toby: You're not him. Do you know him?" },
  clock: { answer: "clock: At the third stroke, it will be {time}, precisely.", wrong: "clock: Precisely.", oops: "clock: Precisely." },
  trunks: { answer: "trunks: Trunks. Stoat Magna. Beryl.", wrong: "trunks: You didn't want me? Nobody ever wants me, my love. They want who's behind me.", oops: "trunks: Crossed line." },
};
