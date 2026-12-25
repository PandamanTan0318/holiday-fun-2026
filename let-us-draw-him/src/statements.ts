import type { Look } from './look';

/** What there is to draw, in the order it’s asked for. */
export const KINDS = ['face', 'hand', 'coat', 'boot', 'beast', 'ride', 'wish'] as const;
export type Kind = (typeof KINDS)[number];
/** Everything that’s evidence. The last page isn’t. */
export const EVIDENCE = KINDS.slice(0, 6);

export interface Statement {
  readonly kind: Kind;
  /** Printed at the top of the sheet. */
  readonly form: string;
  /** Printed smaller, under it. */
  readonly rule: string;
  /** Which side it goes, for things that go. */
  readonly arrow?: boolean;
  readonly who: string;
  readonly where: string;
  /** Three witnesses’ worth from each witness. Nobody ever tells it the same way twice. */
  readonly tellings: readonly (readonly string[])[];
  /** On the button that finishes it. */
  readonly done: string;
}

export const STATEMENTS: readonly Statement[] = [
  {
    kind: 'face',
    form: 'Exhibit A: his face',
    rule: 'Head only. Hats count as head.',
    who: 'Mrs Edna Pell',
    where: '4 Cinder Lane',
    tellings: [
      [
        'I came down for a glass of water and there he was, in my mince pies. Big round face. Like a plate.',
        'A white beard. A lot of it. It had pie in it.',
        'Little eyes, very bright. Like a robin that’s done something.',
        'And a red hat with a bobble on. Indoors.',
      ],
      [
        'He turned round, and it was a long face. Long as a wet Sunday. I thought, well, he works nights.',
        'A moustache, curled up at the ends like a fancy banister.',
        'A big nose, and red. I put that down to the sherry. My sherry.',
        'And spectacles, right at the end of it. He looked at me over them, and I apologised.',
      ],
      [
        'It was mostly eyebrows. I’ve owned smaller cats.',
        'Pink cheeks. Two of them, like a pair of iced buns.',
        'He was smiling with all his teeth, and there was a gap, and he was whistling through it.',
        'And a paper crown. Green. It had slipped.',
      ],
    ],
    done: 'That’s him',
  },
  {
    kind: 'hand',
    form: 'Exhibit B: a hand',
    rule: 'One will do. Fingers up, wrist at the bottom.',
    who: 'Biscuit, a dog',
    where: '9 Cinder Lane. Constable Nibs speaks some Dog.',
    tellings: [
      [
        'Hand! Down the chimney! Just a HAND!',
        'It had a mitten on. A big green mitten. I have thought about it ever since.',
        'There was white fluff round the top, like a rabbit. It was NOT a rabbit. I checked.',
        'It patted me. I told nobody. I’m telling you.',
      ],
      [
        'Hand! Out of the chimney! With FINGERS! I counted them. There were lots.',
        'It was pink, and it smelled of every house in the world.',
        'It had a ring on. Or a biscuit. I was very excited.',
        'It gave me half a carrot. I don’t like carrots. It was the best thing I’ve ever eaten.',
      ],
      [
        'Glove! A glove came down the chimney, and there was somebody IN it!',
        'It was black, with one finger poking out of a hole.',
        'Something shiny round the wrist. It jingled. I have to go now. No, I’m back.',
        'It scratched behind my ear. The left one. THE LEFT ONE.',
      ],
    ],
    done: 'That’s it! That’s it!',
  },
  {
    kind: 'coat',
    form: 'Exhibit C: his coat',
    rule: 'Neck to knees. No arms, please. Arms are another form.',
    who: 'Kevin, a snowman',
    where: 'The village green, since Tuesday',
    tellings: [
      [
        'I was standing on the green. I’m always standing on the green. And this coat went by.',
        'Red, right down to the knees, with white fur round the edges. You notice, when you’ve only got a scarf.',
        'A big black belt, and a buckle like a garden gate.',
        'And he was round. I’m saying that as somebody who’s round.',
      ],
      [
        'It was more of a dressing gown. Tartan. Or he’d walked through a gate.',
        'There were patches on it, all different. Somebody loves that man, and she can’t match.',
        'Big pockets, with things hanging out. I saw a trumpet.',
        'Three buttons. Coal. I know coal when I see it.',
      ],
      [
        'Green, all the way down. I thought, that hedge has somewhere to be.',
        'Thin, like a hat stand. I’d have lent him some of me.',
        'He’d a long stripy scarf. It went past about a minute after he did.',
        'And there were gold stars all over. Or holes, with him shining through. I’m not an expert. I’ve a carrot for a nose.',
      ],
    ],
    done: 'That’s the coat',
  },
  {
    kind: 'boot',
    form: 'Exhibit D: a boot',
    rule: 'One boot. We’ll assume there’s another.',
    arrow: true,
    who: 'Poppy Marsh, aged 6¾',
    where: '12 Cinder Lane',
    tellings: [
      [
        'I wasn’t up. I was under the tree, not being up. And I only saw a boot.',
        'It was really, really big, and it was black.',
        'It had white fluff on the top and snow on the bottom. The snow came off. I’ve kept it. It’s in my pocket. Oh.',
        'It had a buckle, and it squeaked. He said shhh to it.',
      ],
      [
        'I was behind the sofa, for science. And a boot came past.',
        'It was a wellington. A yellow one. With a duck on.',
        'Its toe went up at the end, like a slide.',
        'It was on the wrong foot. I can tell, because I do that.',
      ],
      [
        'I was in the airing cupboard. You can see out under the door. There was one boot, and then the other one, the same.',
        'Red, with a green lace. It was about a mile of lace.',
        'And a bell on it. On a BOOT. So then everybody knows!',
        'There was a hole in the end, and I saw his toe. It waved.',
      ],
    ],
    done: 'That’s the boot',
  },
  {
    kind: 'beast',
    form: 'Exhibit E: what was pulling it',
    rule: 'One will do. There were eight.',
    arrow: true,
    who: 'Miss Winifred Crewe',
    where: 'The churchyard, with binoculars',
    tellings: [
      [
        'I’d gone out for the owls. At ten past two something came over the church, and it wasn’t an owl. Write that down.',
        'Four legs, long ones, all of them going. Brown, and paler underneath.',
        'It had a small tree on its head. Two small trees. One each side.',
        'The one in front had a red nose. I don’t mean a cold. I could read by it.',
      ],
      [
        'Large, shaggy and orange. I’ve been right through my bird book, and it’s nearest to a goose.',
        'It had horns. And a bell round its neck, as if anybody could have missed it.',
        'Very short legs. It was running all the same, on nothing at all, and I do admire that.',
        'It looked straight at me and put its tongue out. A very long one. Purple.',
      ],
      [
        'I thought, heron. And then I thought, no, Winifred. Spots.',
        'A long neck, with a scarf on. The scarf was doing well to get round.',
        'Tiny wings. They weren’t helping. I think they were only being polite.',
        'And an expression. You know when a horse has been told a secret?',
      ],
    ],
    done: 'That’s the bird',
  },
  {
    kind: 'ride',
    form: 'Exhibit F: the vehicle',
    rule: 'Leave him out. He’ll want to get in later.',
    arrow: true,
    who: 'Mr Toller, traffic warden',
    where: 'Cinder Lane, both sides',
    tellings: [
      [
        'It was parked on a roof. No lights, no ticket, no tyres.',
        'It had runners, where the wheels ought to be. Two big curly ones. Gold.',
        'Red, with a high back. Like an armchair that’s joined the Navy.',
        'And a sack on it as big as a shed. Not tied down. I’ve made a note of that.',
      ],
      [
        'It was a bathtub. I’ve given tickets to worse.',
        'It had wheels. I counted three. I went all the way round again, and I still counted three.',
        'There was a flag on the back and a horn on the front. He used the horn. At ME.',
        'And parcels, all the way up. I’ve seen neater landslides.',
      ],
      [
        'It was a shed. An ordinary shed, coming down Cinder Lane at chimney height.',
        'It had a chimney of its own, with smoke coming out. For practice, I suppose.',
        'Skis on the bottom. One of them was a plank.',
        'And fairy lights all round the door. They were nice, actually. Don’t put that.',
      ],
    ],
    done: 'That’s the vehicle',
  },
  {
    kind: 'wish',
    form: 'The last page',
    rule: '',
    who: 'You',
    where: 'The station, ten to six in the morning',
    tellings: [
      [
        'There’s one page left in the book, and there’s one witness we’ve never asked.',
        'You were seven once. You might still be. And there was something you wanted, so much that you couldn’t say it out loud.',
        'Nobody’s going to look. There’s only me here, and I’m looking out of the window.',
        'Go on. Draw that.',
      ],
    ],
    done: 'That’s what I wanted',
  },
];
export const statement = (kind: Kind): Statement => STATEMENTS.find((each) => each.kind === kind)!;

/** What a witness says about the drawing. It only depends on what’s there, and it’s never a mark out of ten. */
export function remark(kind: Kind, { box, colours, main, share, strokes, ink, bits }: Look): string {
  const across = box.w / box.h;
  const small = Math.max(box.w, box.h) < 330;
  const all = colours.length >= 7;
  const pick = (lines: Partial<Record<Kind, string>>, otherwise: string): string => lines[kind] ?? otherwise;
  if (strokes === 1) return pick({ hand: 'One line! ONE LINE! That’s it!', boot: 'You only did one line and it’s still him. How?' }, 'One line, and that’s him to the life.');
  if (small) return pick({ face: 'Smaller than I remember. But then I’d not got my glasses on.', hand: 'It’s small! It was far away! That’s RIGHT!', beast: 'Small. Yes. It was a good way up.', ride: 'That’s about the size of it. From where I was standing.' }, 'It’s a bit small. So was I, I was a long way off.');
  if (all) return pick({ face: 'Every colour in the box. That’s him. He was a lot, for that time of night.', coat: 'All those colours. I’ve only ever been the one.', boot: 'It’s got ALL the colours. That’s how you know it’s his.' }, 'You’ve used the whole box. Good. So did he.');
  if (bits >= 9) return pick({ face: 'It’s in a few pieces, but so was I.', beast: 'Rather scattered. It was moving at the time.' }, 'There were bits coming off it, yes. You’ve got all the bits.');
  if (across > 2.4) return pick({ face: 'I’d forgotten how wide he was. You try to put it out of your mind.', coat: 'Wide. I’ve never felt so slim.' }, 'It was wide, wasn’t it? You’ve caught the width.');
  if (across < 0.42) return pick({ face: 'That’s it. He went up and up.', hand: 'LONG hand. For chimneys.', coat: 'Tall. He made me feel like two snowballs. I am two snowballs.' }, 'Tall. That’s right. It went on for some time.');
  if (ink > 0.6) return pick({ hand: 'You used all the paper! GOOD!', boot: 'You nearly ran out of paper! I do that.' }, 'There’s not much paper left, is there? That’s how it felt at the time.');
  if (share > 0.55) {
    const said = SAID[main];
    if (said) return pick({ [said.kind]: said.line }, said.any);
  }
  return pick(
    {
      face: 'That’s him. That’s him to the life. I’d know that anywhere.',
      hand: 'That’s the HAND! That’s the hand! Can I keep it?',
      coat: 'That’s the coat. It suited him. I didn’t say so at the time, and I’ve thought about it since.',
      boot: 'That’s it! That’s the actual one!',
      beast: 'That’s it exactly. I shall put it down as a goose.',
      ride: 'That’s it. I’ll need a copy, for the ticket.',
    },
    'That’s it.',
  );
}
/** By crayon, when there’s hardly anything else. */
const SAID: Readonly<Record<number, { readonly kind: Kind; readonly line: string; readonly any: string }>> = {
  0: { kind: 'coat', line: 'Black. He’d been down chimneys. It might have been any colour to start with.', any: 'It was dark. You’ve got that. It was very dark.' },
  1: { kind: 'beast', line: 'Red. Yes. I’d told myself it was the sunset. At two in the morning.', any: 'That’s the red. That’s the exact red.' },
  2: { kind: 'face', line: 'Orange. I didn’t like to say it. I’m glad you did.', any: 'It was orange, wasn’t it? I thought nobody’d believe me.' },
  3: { kind: 'face', line: 'That yellow. He lit up the whole larder.', any: 'Yellow. You could see it from the coast.' },
  4: { kind: 'face', line: 'I’d forgotten he was green. You block these things out.', any: 'Green. I’d have said greener, but yes.' },
  5: { kind: 'face', line: 'Blue. Well, it was a cold night.', any: 'It was that blue. I’ve not been able to look at the sky.' },
  6: { kind: 'coat', line: 'Purple. That’s not a coat, that’s a decision.', any: 'Purple. I said to myself at the time, that’s purple.' },
  7: { kind: 'ride', line: 'Brown. Sensible. It doesn’t show the soot.', any: 'Brown, yes. It didn’t show the soot.' },
  8: { kind: 'boot', line: 'It WAS pink. Told you. I told everybody.', any: 'Pink. There. I’m not going mad.' },
  9: { kind: 'coat', line: 'White. Good man.', any: 'White on white. It was snowing. That’s just how it looked.' },
};

/** Over the pictures between statements. The remark goes after them. */
export const CUTAWAYS: Readonly<Record<Exclude<Kind, 'wish'>, readonly string[]>> = {
  face: ['By eleven o’clock his face was on every wall in Little Dithering.', 'We’d had a reward printed as well. One mince pie. We’d had a better one, but he’d eaten it.'],
  hand: ['We put out a plate at number nine, and Nibs hid behind the clock.', 'It was just a hand. It was all we’d got.'],
  coat: ['Twenty to one. He came along behind the gasworks wall.', 'Nobody ever saw his feet. Nobody’d drawn them yet.'],
  boot: ['After that he’d got boots, and everybody heard him.', 'There were footprints on every roof. They went up to the chimney and they stopped.'],
  beast: ['Ten past two, the roof of the Methodist hall. Eight of them.', 'They were exactly alike, all eight. I remember thinking that was odd.'],
  ride: ['We got him on the speed camera at twenty-five to four.', 'Four thousand and eleven miles an hour, in a thirty.'],
};

export const PARADE = [
  'At four o’clock he walked in and gave himself up. He said he’d seen the posters, and could he have one.',
  'So we held an identity parade. Mrs Pell couldn’t choose. She said, ask the one who drew him.',
];
export type Suspect = 'him' | 'clive' | 'gnome' | 'kevin' | 'stand' | 'before';
export const NOT_HIM: Readonly<Record<Exclude<Suspect, 'him'>, string>> = {
  clive: 'That’s Clive, from the grotto at Bunce’s. The beard’s on elastic.',
  gnome: 'That’s a garden gnome. It’s from my garden. I’d wondered.',
  kevin: 'That’s Kevin. He’s a witness. He only came in for the warm, and it’s not doing him any good.',
  stand: 'That’s the hat stand. We were one short.',
  before: 'That’s a man from another year. He looks just like his sketch as well. Funny, that.',
};
export const ITS_HIM = 'That’s him. He looks exactly like your drawing. I mean exactly.';

export const QUESTIONS = [
  { ask: 'Where were you tonight?', answer: 'Number one. Then number two. It goes on like that.' },
  { ask: 'Whose mince pies were they?', answer: 'There was a note with them, Sergeant. It had my name on. It had yours at the bottom, one year.' },
  { ask: 'What’s wrong with the door?', answer: 'Nothing’s wrong with doors. But I’ve a key for every one of them, and you try finding it in the dark, in mittens.' },
  { ask: 'What are those animals?', answer: 'I was hoping you’d tell me. I’ve got eight.' },
  { ask: 'Why give yourself up?', answer: 'I wanted to see who’d done the drawing. I like to say thank you, and I hardly ever get the chance.' },
] as const;
/** How many have to be asked before there’s one left. */
export const ENOUGH = 3;
export const LAST_QUESTION = 'Why does nobody agree what you look like?';

/** The rest of the interview. `old` is when Sergeant Holt’s drawing comes out of the drawer. */
export const CONFESSION: readonly { readonly who: 'him' | 'holt'; readonly line: string; readonly old?: true }[] = [
  { who: 'him', line: 'Because I don’t look like anything, Sergeant. Not until somebody draws me.' },
  { who: 'him', line: 'It’s the same every December. Somebody sits down with a crayon and sticks their tongue out, and whatever they draw, I put it on and go to work.' },
  { who: 'him', line: 'This year it was you. I’ve been halfway round the world in this nose. I wouldn’t change a line of it.' },
  { who: 'holt', line: 'I drew him once. I was seven. I’ve never shown anybody. I couldn’t do legs, so I gave him wheels.', old: true },
  { who: 'him', line: 'I remember the wheels, Marjorie. That was a good year.', old: true },
];
export const LET_GO = 'We’d nothing on him. Only what you’d given him.';
export const FLIGHT = ['He’d half the world still to do, and three hours to do it in.', 'I’ve lived in this town for sixty years. I’d never noticed it was in colour.'];
export const MORNING = ['It was on your desk when you got back with the tea. There wasn’t a label. It was only wrapped in the last page.', 'He’d had to go by the drawing. He always does.'];
