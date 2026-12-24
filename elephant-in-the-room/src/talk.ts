import { capital, isElephant, the, type Gift, type Tag } from './gifts';
import type { GuestId } from './guests';
import type { Mood } from './party';

type Lines = readonly string[];
interface Voice {
  readonly opens: Readonly<Record<Mood, Lines>>;
  readonly takes: Lines;
  readonly robbed: Lines;
  /** An elephant has arrived in their lap. */
  readonly elephant: Lines;
  /** She has gone. */
  readonly freed: Lines;
  readonly keeps: Lines;
}

/** `{it}` is the present, as in "the trifle". */
const VOICES: Readonly<Record<GuestId, Voice>> = {
  nana: {
    opens: {
      wow: ['Now that is a present. Who do I thank?', 'Oh, I had one of these! In the war, or possibly at the war.'],
      smile: ['That’ll see me out nicely.', 'Very thoughtful. Somebody raised you properly.'],
      meh: ['Lovely. I’ll put it with the others.', 'Well. It’s the wrapping that counts.'],
      ugh: ['I’ve buried better.', 'Is there a receipt in the box, dear?'],
    },
    takes: ['I’m eighty-six. Hand it over.', 'You weren’t using {it}, were you, love.'],
    robbed: ['I shall remember this. I remember everything.', 'Take it. I’ve changed the will.'],
    elephant: ['We had one of these in the scullery.', 'Feet off the rug, madam.'],
    freed: ['She was better company than most of you.'],
    keeps: ['I’m perfectly happy with what I’ve got. Write that down.'],
  },
  desmond: {
    opens: {
      wow: ['GET IN! Look at that! LOOK AT IT!', 'Nobody move. Nobody touch it. I’m in love.'],
      smile: ['Oh, I can work with this.', 'Not bad! Not bad at all, that!'],
      meh: ['It’s a grower, I expect.', 'Right. OK. Who’s got something better?'],
      ugh: ['This is something you’d get from work.', 'I’m not angry. I’m just going to stand in the kitchen.'],
    },
    takes: ['Yoink! That’s what we call banter.', 'I’ll be having {it}, thank you very much!'],
    robbed: ['That’s not banter. When I do it, it’s banter.', 'Oi! I’d already named it!'],
    elephant: ['Can she do a trumpet solo?', 'Is this what it’s like for other people?'],
    freed: ['Well, she’s left a dent.'],
    keeps: ['Mine’s the best one here and I’ll fight all of you.'],
  },
  pippa: {
    opens: {
      wow: ['It’s nearly a pony! It’s SO nearly a pony!', 'I’m going to call it Susan!'],
      smile: ['Ooh. I can put this next to where the pony goes.', 'I love it. I didn’t know I would.'],
      meh: ['It isn’t a pony, is it.', 'Thank you very much for my thing.'],
      ugh: ['I wrote PONY. I underlined it.', 'Is there something behind it? Is it outside?'],
    },
    takes: ['I saw {it} first, with my eyes.', 'You can visit. On Sundays.'],
    robbed: ['This is how villains start.', 'I’m telling. I don’t know who. Everybody.'],
    elephant: ['Is she a sort of pony?', 'I asked for one with less nose.'],
    freed: ['Goodbye, Susan.'],
    keeps: ['We’ve bonded now. It’s too late.'],
  },
  okafor: {
    opens: {
      wow: ['My goodness. I have a shelf exactly this wide.', 'I’ve wanted one since 1961. I measured up.'],
      smile: ['Now that will come in handy.', 'Very practical. I’m quite moved.'],
      meh: ['How kind. I’m sure there’s a manual.', 'It’s certainly an object.'],
      ugh: ['I’ll keep it at yours, if I may.', 'I live in quite a small flat, you see.'],
    },
    takes: ['I’m so sorry. I’m so sorry. I do need {it}.', 'Forgive me. I’ll mow your lawn all year.'],
    robbed: ['No, no, please. Go ahead. I’m fine.', 'Of course. I’ll just hold this cushion.'],
    elephant: ['Does she fold?', 'I’ll have to ask the residents’ association.'],
    freed: ['She was no trouble. She was some trouble.'],
    keeps: ['I couldn’t possibly. I’ve already read the instructions.'],
  },
  sylvia: {
    opens: {
      wow: ['Darling. DARLING. Somebody dim the lights.', 'It’s me. It’s me, as an object.'],
      smile: ['It’ll look divine with everybody else’s things.', 'Well, hello, you.'],
      meh: ['How brave.', 'And is this from a shop, darling?'],
      ugh: ['I’ve come out in something.', 'I’d sooner have had the elephant.'],
    },
    takes: ['It was wasted on you, darling.', 'I’ll just look after {it}. For ever.'],
    robbed: ['That was my colour, you beast.', 'I’ve divorced people for less.'],
    elephant: ['She’s wearing it better than I am.', 'White? After Christmas?'],
    freed: ['She’ll want alimony.'],
    keeps: ['I’ve got what I came for. And two of your spoons.'],
  },
  barry: {
    opens: {
      wow: ['That’s going straight on the spreadsheet!', 'It’s enormous. It’s so enormous. Thank you.'],
      smile: ['Good solid present, that.', 'I’d call that excellent value.'],
      meh: ['It’s within budget.', 'I’ll allow it.'],
      ugh: ['My eyes are going. Are my eyes going?', 'I’ll need to fill in a form about this.'],
    },
    takes: ['I’ve run the numbers, and {it}’s mine.', 'I’m reallocating this.'],
    robbed: ['That’s coming out of your expenses.', 'I had plans for that. I had a chart.'],
    elephant: ['Atchoo. Is she looking at me? Atchoo.', 'She’s not deductible.'],
    freed: ['I can breathe! Was that my trifle?'],
    keeps: ['I’ve depreciated it already. I’m stuck with it.'],
  },
  panda: {
    opens: {
      wow: ['(It has started eating the wrapping paper.)', '(It holds it up to the light, and sighs.)'],
      smile: ['(It nods, once.)', '(It pats the present. Then it pats you.)'],
      meh: ['(It looks inside. It looks underneath.)', '(It tries a corner. It isn’t food.)'],
      ugh: ['(It puts it gently on the floor and looks away.)', '(It has turned its chair to face the wall.)'],
    },
    takes: ['(It simply walks over and picks up {it}.)', '(It doesn’t ask.)'],
    robbed: ['(It watches it go. It will be watching for years.)', '(It eats a cushion.)'],
    elephant: ['(They look at each other. They seem to have met.)'],
    freed: ['(It waves.)'],
    keeps: ['(It’s asleep on top of it.)'],
  },
  ted: {
    opens: {
      wow: ['Zzz… best Christmas since… zzz…', 'Hm? Oh! Oh, that’s just the thing. Zzz…'],
      smile: ['Zzz… ta, love… zzz…', 'Very nice. Is it over? Zzz…'],
      meh: ['Zzz… put it in the shed… zzz…', 'Hm? Is that the door? Zzz…'],
      ugh: ['Zzz… no… not the bees… zzz…', 'WHO’S THAT? Oh. Zzz…'],
    },
    takes: ['Zzz…'],
    robbed: ['Zzz… mind the step… zzz…', 'Hm? I was holding something. Zzz…'],
    elephant: ['Zzz… heavy blanket… lovely… zzz…'],
    freed: ['Zzz… draughty… zzz…'],
    keeps: ['Zzz…'],
  },
};

/** Those who have just seen what they always wanted. */
const AT_LAST = 'I’ve wanted one all my life. I never told anybody.';

/** Takes each line in turn, so that nobody repeats themselves straight away. */
export class Voices {
  private readonly used = new Map<string, number>();

  constructor(private readonly start: number) {}

  private pick(key: string, lines: Lines, gift: Gift): string {
    const count = this.used.get(key) ?? this.start;
    this.used.set(key, count + 1);
    return lines[count % lines.length]!.replace('{it}', the(gift));
  }

  opens(who: GuestId, gift: Gift, mood: Mood): string {
    const voice = VOICES[who];
    if (isElephant(gift)) return mood === 'wow' ? this.atLast(who) : this.pick(`${who}elephant`, voice.elephant, gift);
    return this.pick(who + mood, voice.opens[mood], gift);
  }

  takes(who: GuestId, gift: Gift): string {
    return isElephant(gift) ? this.atLast(who) : this.pick(`${who}takes`, VOICES[who].takes, gift);
  }

  says(who: GuestId, when: 'robbed' | 'freed' | 'keeps', gift: Gift): string {
    if (when === 'robbed' && isElephant(gift)) return who === 'panda' ? '(It waves.)' : who === 'ted' ? 'Zzz…' : 'Oh no. What a shame. Goodbye.';
    return this.pick(who + when, VOICES[who][when], gift);
  }

  private atLast(who: GuestId): string {
    return who === 'panda' ? '(It’s crying. It’s so happy.)' : who === 'ted' ? 'Zzz… Nellie… you came back… zzz…' : AT_LAST;
  }
}

/** What feeling a parcel tells you. */
export const FELT: Readonly<Record<Tag | 'hush', string>> = {
  tasty: 'Something in there smells of lunch.',
  noisy: 'It went boing, and then it went on going boing.',
  alive: 'You shook it. It shook you back.',
  useful: 'It feels sensible. You can hear it being sensible.',
  shiny: 'There’s a glint through a gap in the paper.',
  big: 'There’s a lot more in there than there’s room for.',
  old: 'It smells of somebody’s attic.',
  cosy: 'It’s soft, and it gives when you squeeze it.',
  hush: 'Nothing. Not a sound. It’s as if something’s holding its breath.',
};

export const RAVES: Lines = ['“I’ve never been so happy! Nobody look at it!”', '“Oh, it’s PERFECT. I’d hate it if somebody took it.”', '“This? This is what Christmas is FOR!”'];
export const POLITE: Lines = ['“Oh. How… useful.”', '“You shouldn’t have. No, really.”', '“It’s, um. It’s certainly a present.”'];

/** The last word on the evening. */
export function verdict(won: boolean, hearts: number, gift: Gift): string {
  if (isElephant(gift)) return won ? 'You went home with an elephant, and so, in a way, did everybody.' : 'She followed you home. She’s very sorry about the front door.';
  if (won) return hearts === 5 ? 'It’s exactly what you wanted, and you only had to upset your whole family.' : 'It isn’t perfect, but nobody else’s is any better, and that’s the main thing.';
  if (hearts >= 4) return 'A lovely present. Somebody else’s is lovelier. You’re not going to mention it.';
  if (hearts >= 2) return `${capital(the(gift))} it is, then. You said thank you, and you nearly sounded as if you meant it.`;
  return 'You’ve hidden it in the hedge. You’ll come back for it in spring, or you won’t.';
}
