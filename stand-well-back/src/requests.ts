/** What people in Little Drenching have asked for. It can all be done in one show. */
import { own } from './crowd';
import { isHeart, mainly } from './shells';
import { BAR, inOrder, shellOf, STEPS, type Show } from './show';

export interface Request {
  readonly id: string;
  readonly from: string;
  readonly asks: string;
  /** In plain words. */
  readonly wants: string;
  readonly done: (show: Show) => boolean;
  /** What the paper says about it. */
  readonly yes: string;
  readonly no: string;
}

const QUIET = BAR * 2;
const ASKED: readonly Request[] = [
  {
    id: 'pell',
    from: 'Mrs Pell, Church Lane',
    asks: 'I’m behind the church, so I only ever get what goes over the steeple. Could some of it go up a bit further?',
    wants: 'Five near the top of the sky',
    done: ({ cues }) => cues.filter(({ y }) => y >= 0.8).length >= 5,
    yes: 'Mrs Pell of Church Lane saw all of it over the steeple, and has asked for the church to stay where it is.',
    no: 'Mrs Pell of Church Lane reports that the church was very nice.',
  },
  {
    id: 'light',
    from: 'Angus, the lighthouse',
    asks: 'Nobody does anything at my end. I’m not complaining. I flash every ten seconds and nobody’s ever said ooh.',
    wants: 'Three over the lighthouse',
    done: ({ cues }) => cues.filter(({ x }) => x <= 0.22).length >= 3,
    yes: 'Angus at the lighthouse had three of his own, and flashed back.',
    no: 'Angus at the lighthouse says he wasn’t expecting anything, and that he was right.',
  },
  {
    id: 'harbour',
    from: 'The harbourmaster',
    asks: 'Red to the left and green to the right, at the same moment. It’s nothing to do with fireworks. It’s the law of the sea.',
    wants: 'A red one on the left and a green one on the right, together',
    done: (show) => {
      const sides = (pot: number, side: (x: number) => boolean) => show.cues.filter((cue) => side(cue.x) && mainly(shellOf(show, cue.shell) ?? { id: '', name: '', round: false, size: 0, stars: [] }) === pot);
      const green = sides(4, (x) => x > 0.5);
      return sides(1, (x) => x < 0.5).some(({ at }) => green.some((other) => other.at === at));
    },
    yes: 'With red to the left and green to the right, two ferries came in perfectly and one of them wasn’t due.',
    no: 'The harbourmaster found the lights “confusing”, as did a ferry, which is now in the bandstand.',
  },
  {
    id: 'colin',
    from: 'Colin',
    asks: 'I’m going to ask Dawn something. I need it quiet for two bars, so that she can hear me, and then a heart. Don’t tell her.',
    wants: 'Two bars with nothing, and then a heart',
    done: (show) => {
      const cues = inOrder(show.cues);
      return cues.some((cue) => {
        const shell = shellOf(show, cue.shell);
        const before = cues.filter(({ at }) => at < cue.at).at(-1)?.at ?? 0;
        return !!shell && isHeart(shell) && cue.at - before >= QUIET;
      });
    },
    yes: 'In a quiet moment Colin asked Dawn something. Then there was a heart, and she said yes.',
    no: 'Colin asked Dawn something. She said “WHAT?” He’ll try again next year.',
  },
  {
    id: 'major',
    from: 'Dr Amos, and Major',
    asks: 'Major’s a big dog, but he’s not a brave one. Are there any little ones you could do, a few in a row, so he can get used to it?',
    wants: 'Four small ones, one after another',
    done: (show) => {
      // Any that go off together are one bang, as far as a dog's concerned.
      const bangs = new Map<number, boolean>();
      for (const { at, shell } of inOrder(show.cues)) bangs.set(at, bangs.get(at) !== false && shellOf(show, shell)?.size === 0);
      let run = 0;
      return [...bangs.values()].some((small) => (run = small ? run + 1 : 0) >= 4);
    },
    yes: 'Major the dog came out from under Dr Amos’s coat for four small ones, and was heard to wag.',
    no: 'Major the dog has been under Dr Amos’s coat since midnight. Dr Amos is still in it.',
  },
  {
    id: 'school',
    from: 'Class 3',
    asks: 'Miss says you can make your own. Please can we see one you made and not one out of the box. Please can it be good.',
    wants: 'One you packed yourself, twice',
    done: (show) => show.cues.filter(({ shell }) => own(shellOf(show, shell))).length >= 2,
    yes: 'Class 3 were shown one that didn’t come out of a box, and have been asking what’s in everything since.',
    no: 'Class 3 noticed that they’d all come out of a box. Class 3 notice everything.',
  },
  {
    id: 'band',
    from: 'The band',
    asks: 'We don’t ask for much. We can’t see it, we’re facing the other way. But it would be nice to hear one land on the beat.',
    wants: 'One on the first beat of the bar, four bars running',
    done: ({ cues }) => {
      const firsts = new Set(cues.filter(({ at }) => at % BAR === 0).map(({ at }) => at / BAR));
      return [...firsts].some((bar) => [1, 2, 3].every((on) => firsts.has(bar + on)));
    },
    yes: 'For four bars together the bangs were in time, and the bass drum was given the rest of the night off.',
    no: 'The band played on, to a beat that the fireworks didn’t share.',
  },
  {
    id: 'mayor',
    from: 'The Mayor',
    asks: 'FINISH ON SOMETHING. Last year it just stopped. I was still pointing.',
    wants: 'Eight in the last two bars',
    done: ({ cues }) => cues.filter(({ at }) => at >= STEPS - QUIET).length >= 8,
    yes: 'It finished on something. The Mayor was still pointing when it was over, but on purpose.',
    no: 'The Mayor would like it known that he was still pointing when it stopped.',
  },
];
/** One with nothing in it doesn't count for anything. */
const seen = (show: Show): Show => ({ ...show, cues: show.cues.filter(({ shell }) => shellOf(show, shell)?.stars.some(Boolean)) });
export const REQUESTS: readonly Request[] = ASKED.map((each) => ({ ...each, done: (show) => each.done(seen(show)) }));
export const met = (show: Show): string[] => REQUESTS.filter(({ done }) => done(show)).map(({ id }) => id);
