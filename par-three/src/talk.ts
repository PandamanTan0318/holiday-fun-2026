import { called } from './store';
import type { Happening } from './world';

/*
 * The partridge does the commentary, in the hushed voice of somebody who has been
 * told not to put the players off.
 */

const LINES: Partial<Record<Happening['what'] | 'thinking' | 'close' | 'short', readonly string[]>> = {
  knock: ['Off the kerb. You can say you meant that.', 'And the kerb gets a touch.', 'There’s paint on that ball now.'],
  thud: ['Wood. Definitely wood.', 'That’s stopped it.'],
  turtle: ['That’s a turtle, and that’s her asleep.', 'The turtle declines to play through.', 'The dove saw everything.'],
  hen: ['And the hen moves it along. Superb feet.', 'She can’t abide a mess.', 'Voilà. That’s what they say, isn’t it?'],
  squawk: ['That was the hen. The hen has noted it.', 'Sacré bleu, says the hen.'],
  gust: ['Somebody’s calling, and the ball’s taken it personally.', 'That one was long distance.', 'Please hold.'],
  ring: ['Through the hoop!', 'Oh, that’s pretty.'],
  egg: ['Egg on the course. Egg on the course.', 'That one was free range.', 'Scrambled, as we say in the trade.'],
  splash: ['It’s in the water. One stroke, and we say no more about it.', 'Wet. Very wet. That’s a stroke.', 'The frogs have it now. Penalty.'],
  out: ['That has left the course.', 'It’s gone to a better place. Try again.'],
  board: ['She’s got it! All aboard.', 'The swan has it. The swan is a professional.'],
  alight: ['And off you get, dear.', 'Mind the gap.'],
  cow: ['Moo, she says, and I think she speaks for us all.', 'That cow is still moving.', 'Beef on the ice.'],
  lady: ['Cutting in! Bold.', 'Trodden on. She’ll dance it off.', 'The waltz goes on.'],
  lord: ['His lordship is down. So is the ball.', 'Straight into the peerage.', 'Lord. Oh, lord.'],
  pipe: ['Down the pipe. We wait.', 'It’s in the plumbing.'],
  pop: ['And there it is!', 'Out it comes, slightly tartan.'],
  dud: ['Ah. That one isn’t connected to anything.', 'They’ve been meaning to fix that one.'],
  drum: ['Boom.', 'I had a headache before I came.', 'That’s the percussion section.'],
  jump: ['It’s airborne!', 'Look at it go.'],
  lip: ['Oh, off the rim! Off the rim!', 'It looked in and changed its mind.'],
  pear: ['Steady on. I live in that tree.', 'That’s my larder you’re shaking.'],
  thinking: ['A long look at this one. My feet are cold.', 'Take your time. I’ve only got one coat.', 'The gallery has gone very quiet. Some of them have gone home.'],
  close: ['Oh, that’s close. That’s very close.', 'You could blow that in.'],
  short: ['It’s having a little rest there.', 'A sensible stroke. I’m told that’s a compliment.', 'Well, it’s nearer than it was. I think.'],
};

/** How often each thing gets a remark. What is not here always does. */
const CHANCE: Partial<Record<string, number>> = { knock: 0.16, thud: 0.2, drum: 0.3, ring: 0.5, egg: 0.6, cow: 0.6, lady: 0.6, lord: 0.6, gust: 0.7, pop: 0.6, pipe: 0.5, turtle: 0.8 };

const RESULTS: Record<string, readonly string[]> = {
  'Hole in one!': ['I’ve come over all unnecessary. In one!', 'In one. I may have to sit down.', 'One! They’ll be singing about that. They sing about everything here.'],
  'Birdie!': ['A birdie. My favourite kind of anything.', 'Two strokes. Tidy. Very tidy.', 'That’s a birdie, and it takes one to know one.'],
  Par: ['Par. Nobody ever wrote a song about par, but there it is.', 'Three strokes. Exactly what it says on the tin.', 'Par, and no feathers ruffled.'],
  Bogey: ['Four. We’ve all been there. I live there.', 'A bogey. It happens to the best, and also to you.'],
  'Double bogey': ['Five. Like the rings, only less so.', 'Five strokes. You got to see a lot of the course.'],
  'A nice long walk': ['Well, it’s in, and it’s still Christmas.', 'We got there. Some of us have aged.'],
};

const NINETEENTH = ['Straight in the cocoa! Well played. Mind the marshmallows.', 'In the mug. That’s us done. Merry Christmas.'];
const EVENTUALLY = ['You missed a mug that size? It’s in now. Drink it while it’s warm.', 'In the cocoa, by the scenic route. Merry Christmas.'];
const PICKED_UP = ['I’ve picked it up. Eight will do. Shall we move along?'];

export class Commentator {
  private readonly last = new Map<string, number>();

  constructor(private readonly random: () => number = Math.random) {}

  /** One of the lines, though never the same one twice running. */
  private pick(key: string, lines: readonly string[]): string {
    const before = this.last.get(key);
    let next = Math.floor(this.random() * lines.length);
    if (next === before) next = (next + 1) % lines.length;
    this.last.set(key, next);
    return lines[next]!;
  }

  on(what: keyof typeof LINES): string | null {
    const lines = LINES[what];
    if (!lines || this.random() > (CHANCE[what] ?? 1)) return null;
    return this.pick(what, lines);
  }

  result(strokes: number, par: number, sunk: boolean): string {
    if (!sunk) return this.pick('picked up', PICKED_UP);
    if (par === 1) return strokes === 1 ? this.pick('nineteenth', NINETEENTH) : this.pick('eventually', EVENTUALLY);
    const name = called(strokes, par);
    return this.pick(name, RESULTS[name]!);
  }

  round(over: number): string {
    if (over <= -12) return 'I have watched a great deal of golf from up here. That was the best of it.';
    if (over < 0) return 'Under par. The pear tree is yours, if you want it. I’ll need a week to pack.';
    if (over === 0) return 'Level par, on this course, in this weather, with those cows. Bravo.';
    if (over <= 10) return 'A very respectable round. The hens are talking about it.';
    return 'You saw all of the course, and some parts of it twice. Merry Christmas.';
  }
}
