import type { Id, Light, Noise, SetName } from './cast';

/** What has to happen on the stage before the play goes on. */
export type Cue =
  | { readonly on: Id }
  /** All of them off. */
  | { readonly off: readonly Id[] }
  | { readonly near: readonly [Id, Id] }
  | { readonly at: Id; readonly x: number; readonly y: number; readonly within: number }
  /** Its feet higher than the tops of the hats, or on the ground. */
  | { readonly up: Id }
  | { readonly down: Id }
  | { readonly act: Id; readonly times?: number }
  | { readonly shake: Id }
  | { readonly bump: readonly [Id, Id]; readonly times: number }
  | { readonly light: Light }
  | { readonly noise: Noise };

export type Effect =
  | { readonly do: 'enter'; readonly id: Id; readonly x: number; readonly shy?: boolean }
  | { readonly do: 'usher' | 'remove' | 'act' | 'poorly' | 'better' | 'startle' | 'unpin' | 'loose' | 'brave'; readonly id: Id }
  | { readonly do: 'pin'; readonly id: Id; readonly x: number; readonly y: number }
  | { readonly do: 'grow' };

export type Reaction = 'laugh' | 'gasp' | 'aww' | 'clap' | 'cheer' | 'cough';

export interface Line {
  /** A couplet for the audience. */
  readonly say: readonly [string, string];
  /** What the puppeteer is to do about it. */
  readonly stage: string;
  readonly cue: Cue;
  readonly react: Reaction;
  /** When the line is read, and once the cue has been met. */
  readonly first?: readonly Effect[];
  readonly then?: readonly Effect[];
}

export interface Play {
  readonly id: string;
  readonly title: string;
  /** Under the title on its playbill. */
  readonly boast: string;
  readonly set: SetName;
  readonly light: Light;
  /** Whom the puppeteer has, and where each stands when it comes on by itself. */
  readonly cast: Partial<Record<Id, number>>;
  readonly lines: readonly Line[];
}

export const CHIMNEY = { x: 560, top: 268 } as const;

export const PLAYS: readonly Play[] = [
  {
    id: 'dinner',
    title: 'The Snowman Who Came to Dinner',
    boast: 'A warm comedy. Perhaps too warm.',
    set: 'kitchen',
    light: 'amber',
    cast: { granny: 280, snowman: 520, pudding: 400 },
    lines: [
      { say: ['One Christmas Eve, with the wind in a roar,', 'Old Granny was sweeping the snow from her floor.'], stage: 'Bring Granny on.', cue: { on: 'granny' }, react: 'clap' },
      { say: ['Who should come ringing, so late and so cold?', 'It can’t be the carollers. They’ve all been told.'], stage: 'Ring the bell.', cue: { noise: 'bell' }, react: 'gasp', then: [{ do: 'act', id: 'granny' }] },
      { say: ['In came a stranger, round and polite,', 'and most of the draught came in with him that night.'], stage: 'Bring on the Snowman.', cue: { on: 'snowman' }, react: 'aww' },
      { say: ['He took off his hat, as a gentleman does.', '(Nobody asked him how cold he was.)'], stage: 'Tap the Snowman, so that he tips his hat.', cue: { act: 'snowman' }, react: 'aww' },
      { say: ['“There’s pudding,” said Granny. “It’s mostly brandy.”', '“How kind,” said the Snowman. “I’ll have what is handy.”'], stage: 'Take the Pudding to the Snowman.', cue: { near: ['pudding', 'snowman'] }, react: 'laugh', then: [{ do: 'remove', id: 'pudding' }, { do: 'act', id: 'snowman' }] },
      { say: ['“And do warm your toes by the fire,” she said.', 'A thought tried to form in the Snowman’s head.'], stage: 'Take the Snowman to the fire.', cue: { at: 'snowman', x: 672, y: 420, within: 80 }, react: 'gasp', then: [{ do: 'poorly', id: 'snowman' }] },
      { say: ['“I feel,” said the Snowman, “a little bit small.”', '“The window!” cried Granny, and ran down the hall.'], stage: 'Let the cold in: turn the lamp blue.', cue: { light: 'blue' }, react: 'cheer', then: [{ do: 'better', id: 'snowman' }] },
      { say: ['He rose up like dough, till he felt so grand', 'he danced to the tune of a one-man band.'], stage: 'Shake the Snowman, so that he dances.', cue: { shake: 'snowman' }, react: 'clap' },
      { say: ['And there we would leave them, the best of friends,', 'but that isn’t how one of our evenings ends.'], stage: 'Exit the Snowman, pursued by a goose. Get him off!', cue: { off: ['snowman'] }, react: 'cheer', first: [{ do: 'loose', id: 'snowman' }] },
    ],
  },
  {
    id: 'star',
    title: 'The Star Who Slipped',
    boast: 'With a real Moon, at great expense.',
    set: 'street',
    light: 'amber',
    cast: { star: 400, moon: 610, pip: 250 },
    lines: [
      { say: ['Put out the daylight and bring on the dark.', 'There’s frost on the chimneys and snow in the park.'], stage: 'Turn the lamp blue.', cue: { light: 'blue' }, react: 'gasp' },
      { say: ['Up came the Moon, in the cap he wears', 'to look as though none of it’s his affairs.'], stage: 'Hang the Moon up high.', cue: { up: 'moon' }, react: 'aww' },
      { say: ['And up came a Star, who was ever so small,', 'and hadn’t been out in the sky at all.'], stage: 'Hang the Star up, too.', cue: { up: 'star' }, react: 'aww' },
      { say: ['“Stand still,” said the Moon. “You’re supposed to glow.”', 'She danced, which is how these accidents go.'], stage: 'Shake the Star, so that she dances.', cue: { shake: 'star' }, react: 'laugh' },
      { say: ['She slipped. She said something too rude to repeat,', 'and landed head first in the snow in the street.'], stage: 'Bring the Star down to the ground.', cue: { down: 'star' }, react: 'gasp', then: [{ do: 'poorly', id: 'star' }] },
      { say: ['Along came young Pip, with a lantern to see by,', 'who’d never had much of a star to have tea by.'], stage: 'Bring Pip over to the Star.', cue: { near: ['pip', 'star'] }, react: 'aww' },
      { say: ['She gave a small sniff and a bit of a cough,', 'and on came the light that the landing knocked off.'], stage: 'Tap the Star, to light her up.', cue: { act: 'star' }, react: 'clap', then: [{ do: 'better', id: 'star' }] },
      { say: ['“Hold tight,” said the Moon, and he leaned right down.', 'It was the best view that there’d been of the town.'], stage: 'Carry the Star back up to the Moon.', cue: { near: ['star', 'moon'] }, react: 'cheer', then: [{ do: 'act', id: 'moon' }] },
      { say: ['And there we would leave them, with all put right,', 'if nothing had followed Pip home that night.'], stage: 'Exit Pip, pursued by a goose. Run!', cue: { off: ['pip'] }, react: 'cheer', first: [{ do: 'loose', id: 'pip' }] },
    ],
  },
  {
    id: 'nutcracker',
    title: 'The Nutcracker, Shortened',
    boast: 'All of the plot. None of the sitting.',
    set: 'ballroom',
    light: 'amber',
    cast: { clara: 230, nutcracker: 340, mouse: 560, slipper: 150 },
    lines: [
      { say: ['We’ve cut the first act, for the sake of your trains.', 'It’s Clara. It’s Christmas. That’s all it contains.'], stage: 'Bring on Clara.', cue: { on: 'clara' }, react: 'clap' },
      { say: ['Her present was wooden, with terrible teeth.', 'She loved him at once for the person beneath.'], stage: 'Bring the Nutcracker over to Clara.', cue: { near: ['nutcracker', 'clara'] }, react: 'aww', then: [{ do: 'act', id: 'nutcracker' }] },
      { say: ['The clock counted twelve, and then something grew.', 'It may have been Clara. It may have been you.'], stage: 'Strike midnight on the bell.', cue: { noise: 'bell' }, react: 'gasp', then: [{ do: 'grow' }] },
      { say: ['Up through the floor came a terrible thing,', 'with whiskers, a grudge, and the hat of a king.'], stage: 'Bring on the Mouse King.', cue: { on: 'mouse' }, react: 'gasp', then: [{ do: 'act', id: 'mouse' }] },
      { say: ['“Unhand her!” the Nutcracker cried. “Have at you!”', '(He’d not had much practice. He’s mostly a statue.)'], stage: 'Knock those two together, three times.', cue: { bump: ['nutcracker', 'mouse'], times: 3 }, react: 'laugh' },
      { say: ['The swordplay was dreadful. It went on all night,', 'till Clara threw something to finish the fight.'], stage: 'Hit the Mouse King with the Slipper.', cue: { near: ['slipper', 'mouse'] }, react: 'laugh', then: [{ do: 'poorly', id: 'mouse' }, { do: 'startle', id: 'mouse' }] },
      { say: ['The King said his exit would be a retreat,', 'and left very quickly, and smelling of feet.'], stage: 'Take the Mouse King off.', cue: { off: ['mouse'] }, react: 'cheer' },
      { say: ['Now sweets from all over come in for a dance.', 'They’re not in the budget. We’re leaving it to chance.'], stage: 'Turn the lamp rose, for the ballet.', cue: { light: 'rose' }, react: 'aww' },
      { say: ['She danced every part that the music could call:', 'the flowers, the snowflakes, the coffee, and all.'], stage: 'Shake Clara, so that she dances.', cue: { shake: 'clara' }, react: 'clap' },
      { say: ['And that would have been a most elegant close,', 'but something was breathing on somebody’s toes.'], stage: 'Exit the Nutcracker, pursued by a goose. Go!', cue: { off: ['nutcracker'] }, react: 'cheer', first: [{ do: 'loose', id: 'nutcracker' }] },
    ],
  },
  {
    id: 'roof',
    title: 'Something on the Roof',
    boast: 'A gripping drama. He is gripped by a chimney.',
    set: 'roof',
    light: 'blue',
    cast: { cat: 200, reindeer: 300, santa: 400 },
    lines: [
      { say: ['’Twas night on the rooftops, as cold as a pin.', 'The Cat had gone out, and she wouldn’t come in.'], stage: 'Bring on the Cat.', cue: { on: 'cat' }, react: 'aww' },
      { say: ['A jingle! A jangle! It came from up high.', 'You don’t often see that much deer in the sky.'], stage: 'Fly the Reindeer up over the roof.', cue: { up: 'reindeer' }, react: 'gasp' },
      { say: ['And after the Reindeer, and puffing, and late,', 'came Santa, who’d recently put on some weight.'], stage: 'Bring on Santa.', cue: { on: 'santa' }, react: 'clap' },
      { say: ['He looked at the chimney. He thought, “I’ll be fine.”', 'He’d thought the same thing back in seventy-nine.'], stage: 'Lift Santa into the top of the chimney.', cue: { at: 'santa', x: CHIMNEY.x, y: CHIMNEY.top + 20, within: 58 }, react: 'laugh', then: [{ do: 'pin', id: 'santa', x: CHIMNEY.x, y: CHIMNEY.top + 78 }] },
      { say: ['He went in as far as the second mince pie.', '“Ho ho,” he remarked, in a voice rather high.'], stage: 'Give him a wiggle: tap Santa three times.', cue: { act: 'santa', times: 3 }, react: 'laugh' },
      { say: ['It’s no good just pulling. You need a surprise.', 'A noise, for example, of notable size.'], stage: 'Roll the thunder.', cue: { noise: 'thunder' }, react: 'gasp', then: [{ do: 'startle', id: 'cat' }, { do: 'act', id: 'cat' }, { do: 'act', id: 'santa' }] },
      { say: ['The Cat left the roof, and came back the same way,', 'but Santa stayed put. He’d have been there all day.'], stage: 'Bring the Reindeer to pull Santa out.', cue: { near: ['reindeer', 'santa'] }, react: 'cheer', then: [{ do: 'unpin', id: 'santa' }] },
      { say: ['Out came the stockings, the sack and the man,', 'as black as the inside of somebody’s pan.'], stage: 'Tap Santa, for a proper ho ho ho.', cue: { act: 'santa' }, react: 'clap' },
      { say: ['And there we would leave him, with presents to bring,', 'but who’s that behind him? Who’s flapping a wing?'], stage: 'Exit Santa, pursued by a goose. Hurry!', cue: { off: ['santa'] }, react: 'cheer', first: [{ do: 'loose', id: 'santa' }] },
    ],
  },
  {
    id: 'goose',
    title: 'The Goose',
    boast: 'The other side of the story. You are the goose.',
    set: 'pond',
    light: 'amber',
    cast: { goose: 400 },
    lines: [
      { say: ['You’ll know me by now. I’m the one at the end.', 'I’ve been in four plays, and I’ve not made a friend.'], stage: 'Bring on the Goose.', cue: { on: 'goose' }, react: 'gasp', then: [{ do: 'enter', id: 'snowman', x: 640, shy: true }] },
      { say: ['The Snowman was first. He was minding his nose.', 'I thought I’d say hello. You know how that goes.'], stage: 'Go and say hello to the Snowman.', cue: { off: ['snowman'] }, react: 'laugh', then: [{ do: 'enter', id: 'nutcracker', x: 170, shy: true }] },
      { say: ['The next one had teeth, and I thought, “We’re alike.”', 'He went like a man who’s remembered his bike.'], stage: 'Go and say hello to the Nutcracker.', cue: { off: ['nutcracker'] }, react: 'laugh', then: [{ do: 'enter', id: 'santa', x: 120, shy: true }, { do: 'enter', id: 'clara', x: 590, shy: true }, { do: 'enter', id: 'pip', x: 700, shy: true }] },
      { say: ['Then more of them came, and I ran up to greet them.', 'I can’t think what gave them the thought that I’d eat them.'], stage: 'Go and say hello to everybody.', cue: { off: ['santa', 'clara', 'pip'] }, react: 'laugh' },
      { say: ['It’s quiet on stage when there’s nobody there.', 'You notice the dark, and you notice the air.'], stage: 'Turn the lamp blue.', cue: { light: 'blue' }, react: 'aww' },
      { say: ['I honked, just the once, and not terribly loud.', 'It’s not what you’d do if you’d come with a crowd.'], stage: 'Tap the Goose, for one small honk.', cue: { act: 'goose' }, react: 'aww', then: [{ do: 'brave', id: 'pip' }, { do: 'enter', id: 'pip', x: 640 }, { do: 'enter', id: 'pudding', x: 560 }] },
      { say: ['But somebody heard me. It’s Pip, with a light,', 'and pudding, for geese who’ve had that sort of night.'], stage: 'Go to the Pudding.', cue: { near: ['goose', 'pudding'] }, react: 'aww', then: [{ do: 'act', id: 'pip' }, { do: 'enter', id: 'snowman', x: 110 }, { do: 'enter', id: 'nutcracker', x: 215 }, { do: 'enter', id: 'clara', x: 320 }, { do: 'enter', id: 'santa', x: 730 }] },
      { say: ['And back they all came, in a bit of a row.', '“You want to be in it? Well, why not say so?”'], stage: 'Turn the lamp amber.', cue: { light: 'amber' }, react: 'cheer', then: [{ do: 'act', id: 'snowman' }, { do: 'act', id: 'santa' }, { do: 'act', id: 'clara' }, { do: 'act', id: 'nutcracker' }] },
      { say: ['So that’s how it ends, and with nobody chased.', 'I danced, and I’m told that I danced with good taste.'], stage: 'Shake the Goose, so that it dances.', cue: { shake: 'goose' }, react: 'cheer', then: [{ do: 'act', id: 'snowman' }, { do: 'act', id: 'santa' }, { do: 'act', id: 'clara' }, { do: 'act', id: 'nutcracker' }, { do: 'act', id: 'pip' }] },
    ],
  },
];
