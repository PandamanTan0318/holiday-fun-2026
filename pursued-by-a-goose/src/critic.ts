import { kindOf } from './cast';
import type { Play, Reaction } from './plays';
import type { Happening } from './stage';

/** Things a puppeteer can do that nobody asked for. Each is worth a rose. */
export const LIBERTIES = ['dance', 'throw', 'kiss', 'racket', 'lights', 'ham', 'heckler'] as const;
export type Liberty = (typeof LIBERTIES)[number];
/** Roses for getting to the end at all. */
const TURNED_UP = 3;
export const MOST_ROSES = TURNED_UP + LIBERTIES.length;
/** Taps before it counts as hamming it up. */
const HAMMY = 3;
/** Seconds of nothing before somebody coughs. */
const RESTLESS = 14;

/** Watches the show, for the audience tonight and the newspaper tomorrow. */
export class Critic {
  readonly taken = new Map<Liberty, number>();
  private acts = 0;
  private quiet = 0;
  private hush = 0;
  private length = 0;

  get roses(): number {
    return TURNED_UP + this.taken.size;
  }

  get seconds(): number {
    return this.length;
  }

  private note(liberty: Liberty): void {
    this.taken.set(liberty, (this.taken.get(liberty) ?? 0) + 1);
  }

  /** Somebody in the audience has been told to be quiet. */
  shush(): void {
    this.note('heckler');
    this.quiet = 0;
  }

  /** `wanted` says whether the play asked for it. */
  watch(seconds: number, happenings: readonly Happening[], wanted: (happening: Happening) => boolean): Reaction | null {
    this.length += seconds;
    this.quiet += seconds;
    this.hush -= seconds;
    let reaction: Reaction | null = null;
    for (const happening of happenings) {
      if (happening.type !== 'off') this.quiet = 0;
      if (wanted(happening) || ('scripted' in happening && happening.scripted)) continue;
      reaction = this.judge(happening) ?? reaction;
    }
    if (this.quiet > RESTLESS) {
      this.quiet = 0;
      return 'cough';
    }
    if (!reaction || this.hush > 0) return null;
    this.hush = 1.6;
    return reaction;
  }

  private judge(happening: Happening): Reaction | null {
    switch (happening.type) {
      case 'kiss':
        this.note('kiss');
        return 'aww';
      case 'shake':
        this.note('dance');
        return 'laugh';
      case 'thump':
        this.note('throw');
        return 'laugh';
      case 'noise':
        this.note('racket');
        return happening.noise === 'thunder' ? 'gasp' : null;
      case 'light':
        this.note('lights');
        return null;
      case 'act':
        if (kindOf(happening.id).prop) return null;
        this.acts++;
        if (this.acts >= HAMMY) this.note('ham');
        return this.acts % 4 === 0 ? 'laugh' : null;
      case 'bite':
      case 'flee':
      case 'strain': return 'laugh';
      default: return null;
    }
  }
}

export interface Review {
  readonly headline: string;
  readonly body: readonly string[];
  /** What was missing. Null for a perfect show. */
  readonly advice: string | null;
}

const HEADLINES: readonly (readonly [number, string])[] = [
  [MOST_ROSES, 'Genius. Goose.'],
  [8, 'I wept. I was bitten.'],
  [6, 'A triumph, with feathers'],
  [4, 'Promising, if damp'],
  [0, 'A play has occurred'],
];

const ABOUT: Readonly<Record<string, string>> = {
  dinner: 'Few comedies dare to put a snowman beside an open fire. Fewer still serve him brandy first.',
  star: 'The fall of the Star drew a scream from row two. It was me. I was in row two.',
  nutcracker: 'At last, a Nutcracker that lets one catch the early train. The slipper is the performance of the season.',
  roof: 'I have seen men get stuck in their parts, but never in one so sooty.',
  goose: 'I came to be frightened of the goose. I left having offered it a lift home.',
};

type Remark = (times: number) => string;
const PRAISE: Readonly<Record<Liberty, Remark>> = {
  dance: (times) => (times > 2 ? 'The dancing broke out so often that I now suspect it of being contagious.' : 'Somebody danced for no reason. More should.'),
  throw: (times) => (times > 2 ? `Members of the cast were dropped ${times} times, and landed it every time.` : 'One actor was dropped from a great height, and stayed in character.'),
  kiss: () => 'There was a kiss that is not in the script. The lady beside me had to be fanned.',
  racket: (times) => (times > 4 ? `Whoever has the noises made ${times} of them unasked, and should be found and thanked, loudly.` : 'The unexpected noises were very good, once I was back in my seat.'),
  lights: (times) => (times > 4 ? 'The lamp changed colour so often that my neighbour proposed marriage to it.' : 'The lighting had ideas of its own, and some were excellent.'),
  ham: () => 'One performer bowed at every opportunity, and at several that were not.',
  heckler: () => 'A noisy person in the stalls was dealt with, firmly and from the stage.',
};
const LACKED: Readonly<Record<Liberty, string>> = {
  dance: 'It wanted only a dance that nobody had asked for. Shake somebody!',
  throw: 'I did hope to see somebody dropped from a height.',
  kiss: 'Would it have hurt to stand two of them nose to nose, and wait?',
  racket: 'The noises were made only when they were called for. Such restraint is not theatre.',
  lights: 'The lamp did as it was told, and no more. A pity.',
  ham: 'I like an actor who bows too much. Tap them, for goodness’ sake.',
  heckler: 'And would someone please have a word with the audience? One tap would do it.',
};

export function review(play: Play, critic: Critic): Review {
  const { roses, taken, seconds } = critic;
  const missing = LIBERTIES.filter((liberty) => !taken.has(liberty));
  // The best of it is what happened least, or it would all be about the noises.
  const best = LIBERTIES.filter((liberty) => taken.has(liberty)).sort((a, b) => taken.get(a)! - taken.get(b)!).slice(0, 2);
  const pace = seconds < 75 ? 'It was over so fast that my toffee was still wrapped.' : seconds > 420 ? 'It was long. I have grown a beard, and am fond of it.' : null;
  return {
    headline: HEADLINES.find(([least]) => roses >= least)![1],
    body: [ABOUT[play.id] ?? '', ...best.map((liberty) => PRAISE[liberty](taken.get(liberty)!)), pace ?? ''].filter(Boolean),
    // A different thing each time, so that there is always something new to try.
    advice: missing.length ? LACKED[missing[(play.title.length + roses) % missing.length]!] : null,
  };
}
