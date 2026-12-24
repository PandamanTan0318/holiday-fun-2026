import { describe, expect, it } from 'vitest';
import { Glove } from '../../second-hand/src/hand';
import { LATE, PARTIES } from '../../second-hand/src/parties';
import { follow, Run, SECONDS, type Setup } from '../../second-hand/src/run';
import { EVERY, LEAP, MIDNIGHT, TASKS } from '../../second-hand/src/tasks';
import { seededRandom } from '../helpers/random';

const STEP = 1 / 120;
type Play = (run: Run, glove: Glove) => void;
const guided: Play = (run, glove) => follow(run, glove, STEP);
const idle: Play = (_, glove) => glove.move(45, 80);

function play(setup: Partial<Setup>, how: Play, seed = 1, most = 400): Run {
  const glove = new Glove();
  const run = new Run({ mode: 'party', party: PARTIES[0]!, chance: seededRandom(seed), ...setup }, glove);
  for (let i = 0; i < most / STEP && run.phase !== 'over'; i++) {
    how(run, glove);
    run.step(STEP);
  }
  return run;
}

describe.each(EVERY.map((task) => [task.id, task] as const))('%s', (_, task) => {
  it('can be done at every party, by a hand no quicker than a person’s', () => {
    const failed: string[] = [];
    for (const party of PARTIES) for (let seed = 1; seed <= 25; seed++) {
      const run = play({ mode: 'practice', only: task, party }, guided, seed);
      if (run.done !== 1) failed.push(`${party.year} seed ${seed}`);
    }
    expect(failed).toEqual([]);
  });

  it('can still be done after hours, when it’s much faster', () => {
    let done = 0;
    for (let seed = 1; seed <= 20; seed++) done += play({ mode: 'practice', only: task, party: { ...LATE, pace: 1.9 } }, (run, glove) => follow(run, glove, STEP, 420), seed).done;
    expect(done).toBeGreaterThanOrEqual(15);
  });

  it(task.id === 'button' ? 'is done by leaving it alone' : 'does not do itself, or not often', () => {
    let done = 0;
    for (let seed = 1; seed <= 12; seed++) done += play({ mode: 'practice', only: task }, idle, seed).done;
    if (task.id === 'button') expect(done).toBe(12);
    // The hand can happen to be in the right place.
    else expect(done).toBeLessThanOrEqual(2);
  });

  it('has something to say about it either way', () => {
    expect(task.how.length).toBeGreaterThan(20);
    for (const text of [task.done, task.undone]) expect(text).toMatch(/[.”]$/);
  });
});

describe('a countdown', () => {
  it('has ten seconds, all different, and midnight comes last', () => {
    for (let seed = 1; seed < 20; seed++) {
      const run = play({}, idle, seed);
      expect(run.marks).toHaveLength(SECONDS);
      expect(new Set(run.marks.map(({ task }) => task.id)).size).toBe(SECONDS);
      expect(run.marks.at(-1)!.task).toBe(MIDNIGHT);
    }
  });

  it('lets the new year in when enough is done, and not for sitting still', () => {
    for (const party of PARTIES) {
      expect(play({ party }, guided).passed).toBe(true);
      expect(play({ party }, idle).passed).toBe(false);
    }
  });

  it('brings out what nobody has met first', () => {
    const unmet = TASKS.slice(10, 14).map(({ id }) => id);
    expect(play({ unmet }, idle, 5).marks.map(({ task }) => task.id)).toEqual(expect.arrayContaining(unmet));
  });

  it('has one more second after the last party, only if the year got in', () => {
    const met = (how: Play): boolean => {
      let seen = false;
      play({ party: PARTIES.at(-1)!, leap: true }, (run, glove) => {
        seen ||= run.task === LEAP;
        how(run, glove);
      });
      return seen;
    };
    expect(met(guided)).toBe(true);
    expect(met(idle)).toBe(false);
  });

  it('waits for as long as it takes in that one', () => {
    const run = play({ party: PARTIES.at(-1)!, leap: true }, (now, glove) => (now.leaping ? glove.letGo() : guided(now, glove)));
    expect(run.leaping).toBe(true);
    expect(run.phase).toBe('play');
  });

  it('gives longer seconds to anybody who asks', () => {
    const [plain, slow] = [false, true].map((slow) => new Run({ mode: 'party', party: PARTIES[3]!, chance: seededRandom(3), slow }, new Glove()));
    expect(slow!.limit).toBeGreaterThan(plain!.limit * 1.5);
    expect(play({ party: PARTIES[3]!, slow: true }, guided).passed).toBe(true);
  });
});

describe('a finger that is already down', () => {
  const held = (id: string, move: (time: number) => readonly [number, number]): Run => {
    const only = EVERY.find((task) => task.id === id)!;
    const glove = new Glove();
    const run = new Run({ mode: 'practice', party: PARTIES[0]!, chance: seededRandom(2), only }, glove);
    glove.press();
    for (let i = 0; i < 1200 && run.phase !== 'over'; i++) {
      glove.move(...move(run.time));
      run.step(STEP);
    }
    return run;
  };

  it('has hold of the bottle when the shaking starts', () => {
    expect(held('cork', (time) => [0, 14 + Math.sin(time * 22) * 40]).done).toBe(1);
  });

  it('keeps hold of the big hand, however far ahead it gets', () => {
    expect(held('midnight', (time) => (time < 0.05 ? [-55, -18] : [0, -80])).done).toBe(1);
  });

  it('does not press the button, or cut the cake', () => {
    expect(held('button', () => [0, 20]).done).toBe(1);
    expect(held('cake', () => [0, 0]).marks[0]!.done).toBe(false);
  });

  it('can pull the zip as fast and as far as it likes', () => {
    for (const top of [-46, -85]) expect(held('zip', (time) => (time < 0.1 ? [0, 62] : [0, top])).done).toBe(1);
  });

  it('can push the old year as hard as it likes', () => {
    expect(held('old-year', (time) => [Math.min(80, -40 + time * 200), 12]).done).toBe(1);
  });

  it('does not set off the popper, and can be aimed at the cake', () => {
    expect(held('uncle', () => [0, -32]).done).toBe(0);
    const only = EVERY.find(({ id }) => id === 'cake')!;
    const glove = new Glove();
    const run = new Run({ mode: 'practice', party: PARTIES[0]!, chance: seededRandom(2), only }, glove);
    glove.move(-80, 0);
    glove.press();
    for (let i = 0; i < 1200 && run.phase !== 'over'; i++) {
      if (run.phase === 'play') {
        const { x, y } = run.play.guide(run.hand, run.time);
        glove.move(x, y);
        if (run.time > 1) glove.letGo();
      }
      run.step(STEP);
    }
    expect(run.done).toBe(1);
  });
});

describe('after hours', () => {
  it('ends at the third slip', () => {
    expect(play({ mode: 'late' }, idle).slips).toBe(3);
  });

  it('goes on, faster, and never deals the same thing twice running', () => {
    let quickest = 0;
    const run = play({ mode: 'late' }, (now, glove) => {
      quickest = Math.max(quickest, now.pace);
      guided(now, glove);
    }, 4, 200);
    expect(run.at).toBeGreaterThan(20);
    expect(quickest).toBeGreaterThan(LATE.pace * 1.5);
    run.marks.slice(1).forEach(({ task }, i) => expect(task).not.toBe(run.marks[i]!.task));
  });
});

describe('the hand', () => {
  it('stays inside the dial, however far away the pointer is', () => {
    const glove = new Glove();
    glove.move(900, -400);
    const { x, y } = glove.step(STEP);
    expect(Math.hypot(x, y)).toBeLessThan(95);
  });

  it('feels a tap that came and went between two steps, once', () => {
    const glove = new Glove();
    glove.press();
    glove.letGo();
    expect(glove.step(STEP)).toMatchObject({ pressed: true, down: true });
    expect(glove.step(STEP)).toMatchObject({ pressed: false, down: false, released: true });
    expect(glove.step(STEP)).toMatchObject({ pressed: false, released: false });
  });

  it('counts two quick taps as two', () => {
    const glove = new Glove();
    for (let i = 0; i < 2; i++) {
      glove.press();
      glove.letGo();
    }
    expect(Array.from({ length: 5 }, () => glove.step(STEP).pressed)).toEqual([true, false, true, false, false]);
  });

  it('does not drag anything when a finger lands somewhere new', () => {
    const glove = new Glove();
    glove.move(-50, 0, true);
    expect(glove.step(STEP).dx).toBe(0);
    glove.move(-40, 0);
    expect(glove.step(STEP).dx).toBe(10);
  });

  it('walks with the arrow keys', () => {
    const glove = new Glove();
    glove.walkX = 1;
    // A tap is a nudge, and holding on gets there.
    for (let i = 0; i < 9; i++) glove.step(STEP);
    expect(glove.step(STEP).x).toBeLessThan(9);
    for (let i = 0; i < 24; i++) glove.step(STEP);
    expect(glove.step(STEP).x).toBeGreaterThan(30);
  });

  it.each([0.15, 0.25, 0.35])('can shake the bottle with the arrow keys, %d seconds a stroke', (stroke) => {
    for (const party of PARTIES.slice(0, 5)) {
      const only = EVERY.find(({ id }) => id === 'cork')!;
      const run = play({ mode: 'practice', only, party }, (now, glove) => {
        if (now.phase !== 'play') return;
        glove.press();
        const into = now.time % (stroke * 2);
        // A gap between one key and the other.
        glove.walkY = into % stroke < 0.02 ? 0 : into < stroke ? 1 : -1;
      });
      expect(run.done, String(party.year)).toBe(1);
    }
  });
});
