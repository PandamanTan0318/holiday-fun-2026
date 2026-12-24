import { describe, expect, it } from 'vitest';
import { Judge, NEAR, pickUp, rate, ready } from '../../herald-angels-swing/src/judge';
import { afterHours, number, rehearsal } from '../../herald-angels-swing/src/numbers';
import { ACTS, PROGRAMME } from '../../herald-angels-swing/src/programme';
import type { Score } from '../../herald-angels-swing/src/score';
import { NEW, played, readBook, swinging } from '../../herald-angels-swing/src/store';
import { Tempo, swung } from '../../herald-angels-swing/src/tempo';
import { BILL, habit } from '../../herald-angels-swing/src/words';

/** The same numbers every time. */
function dice(seed: number): () => number {
  let now = seed;
  return () => {
    now = (now * 1664525 + 1013904223) % 4294967296;
    return now / 4294967296;
  };
}
/** Plays a number through, always `late` by the same amount. */
function robot(score: Score, late = 0, wobble: () => number = () => 0.5): Judge {
  const judge = new Judge(score);
  for (const { hit, time } of judge.results) {
    const at = time + late + (wobble() - 0.5) * 0.1;
    judge.advance(at);
    if (hit.up) judge.release(at);
    else judge.press(at);
  }
  judge.advance(1e6);
  return judge;
}
const everything: [string, Score][] = [
  ...PROGRAMME.map((id): [string, Score] => [id, number(id)]),
  ...ACTS.map((act): [string, Score] => [`rehearsing ${act}`, rehearsal(act)]),
  ...Array.from({ length: 10 }, (_, i): [string, Score] => [`after hours ${i}`, afterHours(dice(i + 1))]),
];

describe('beats and seconds', () => {
  const tempo = new Tempo([{ beat: -8, bpm: 120 }, { beat: 16, bpm: 60 }]);
  it('starts from beat 0', () => {
    expect(tempo.seconds(0)).toBe(0);
    expect(tempo.seconds(-4)).toBe(-2);
    expect(tempo.seconds(18)).toBe(10);
  });
  it('goes there and back', () => {
    for (let beat = -8; beat < 40; beat += 0.7) expect(tempo.beat(tempo.seconds(beat))).toBeCloseTo(beat);
  });
  it('swings only the ands', () => {
    expect([1, 1.5, 4 / 3].map((beat) => swung(beat, 0.75))).toEqual([1, 1.75, 4 / 3]);
  });
});

describe.each(everything)('%s', (_, score) => {
  it('can be played perfectly', () => {
    const judge = robot(score);
    expect(judge.flawless).toBe(true);
    expect(judge.points).toBe(100);
  });
  it('leaves room between one hit and the next', () => {
    const times = score.hits.filter(({ up }) => !up).map(({ at }) => score.tempo.seconds(at));
    const gaps = times.slice(1).map((time, i) => time - times[i]!);
    expect(Math.min(...gaps)).toBeGreaterThan(0.13);
  });
  it('tells you before it asks, and shows the right stage', () => {
    for (const hit of score.hits) {
      expect(hit.cue).toBeLessThanOrEqual(hit.at);
      expect(hit.at).toBeLessThan(score.end);
      if (hit.act === 'hush') continue;
      expect(score.parts.find(({ from, to }) => hit.at >= from && hit.at < to)?.act).toBe(hit.act);
    }
  });
  it('never picks up between being told and having to do it', () => {
    for (let beat = 0; beat < Math.min(score.end, 200); beat += 2.7) {
      const from = pickUp(score, beat);
      expect(from).toBeLessThanOrEqual(beat + 1e-6);
      expect(score.hits.some(({ cue, at }) => cue < from - 1e-3 && at > from - 1e-3)).toBe(false);
    }
  });
  it('is silent in the silences', () => {
    for (const { from, to } of score.stops)
      for (const { at, long } of score.notes) expect(at >= to - 0.02 || at + long <= from + 0.02).toBe(true);
  });
});

describe('the judge', () => {
  it('forgives a sloppy player, and nobody who isn’t there', () => {
    for (const id of PROGRAMME) {
      expect(robot(number(id), 0.02, dice(3)).points, id).toBeGreaterThan(80);
      const absent = new Judge(number(id));
      absent.advance(1e6);
      expect(absent.points).toBe(0);
    }
  });
  it('is not impressed by hammering', () => {
    for (const id of PROGRAMME) {
      const judge = new Judge(number(id));
      for (let time = 0; time < number(id).tempo.seconds(number(id).end); time += 0.12) {
        judge.advance(time);
        judge.press(time);
        judge.release(time + 0.05);
      }
      expect(judge.points, id).toBeLessThan(55);
    }
  });
  it('wants the whole of a held note', () => {
    const judge = new Judge(number('kings'));
    const [down, up] = judge.results as [Judge['results'][0], Judge['results'][0]];
    judge.press(down.time);
    expect(judge.holding).toBe(down);
    expect(judge.release(down.time + 0.2)?.kind).toBe('missed');
    expect([down.mark, up.mark]).toEqual(['spot', 'missed']);
  });
  it('counts a note that never started as one slip', () => {
    const judge = new Judge(number('kings'));
    expect(judge.advance(judge.results[1]!.time + 1)).toHaveLength(1);
    expect(judge.results[1]!.mark).toBe('missed');
  });
  it('forgets what happened after the place it goes back to', () => {
    const judge = robot(number('clap'), 0.03);
    judge.press(9.99);
    judge.rewind(16);
    expect(judge.results.filter(({ mark }) => mark).every(({ hit }) => hit.at < 16)).toBe(true);
    expect(judge.press(judge.results.find(({ mark }) => !mark)!.time).kind).toBe('hit');
  });
  it('notices a habit', () => {
    expect(robot(number('clap'), 0.06).habit).toBeCloseTo(0.06);
    expect(habit(0.01)).toBeNull();
    expect(habit(-0.05)).toContain('early');
    expect(NEAR).toBeLessThan(0.2);
  });
  it('rates', () => expect([[100, true], [100, false], [60, false], [10, false]].map(([points, halo]) => rate(points as number, halo as boolean))).toEqual(['halo', 'swinging', 'tapping', 'square']));
});

describe('a rehearsal', () => {
  /** Plays a rehearsal until it's happy, and says at which go that was. */
  const learn = (act: (typeof ACTS)[number], extra: (judge: Judge, time: number) => void): number | null => {
    const judge = new Judge(rehearsal(act));
    for (const { hit, time } of judge.results) {
      extra(judge, time);
      if (hit.up) judge.release(time);
      else judge.press(time);
      if (hit.go > 1 && ready(judge)) return hit.go;
    }
    return null;
  };
  it.each(ACTS)('of %s is over as soon as you have the hang of it', (act) => {
    const go = learn(act, () => undefined);
    expect(go).not.toBeNull();
    // At the third or fourth, once the first has been shown.
    expect(go).toBeLessThanOrEqual(4);
  });
  it('isn’t fooled by clapping on every beat', () => {
    const { tempo } = rehearsal('clap');
    expect(learn('clap', (judge, time) => tempo.beat(time) % 1 < 0.01 && judge.press(time - tempo.each(0)))).toBeNull();
  });
});

describe('after hours', () => {
  it('uses every act, never twice running, and speeds up', () => {
    const score = afterHours(dice(9));
    const acts = score.parts.map(({ act }) => act);
    expect(new Set(acts.slice(0, 7)).size).toBe(7);
    expect(acts.some((act, i) => act === acts[i + 1])).toBe(false);
    expect(score.tempo.each(400)).toBeLessThan(score.tempo.each(0));
  });
});

describe('what is saved', () => {
  it('keeps the best of everything', () => {
    let book = played(NEW, 'clap', 90, false);
    book = played(book, 'clap', 40, true);
    expect(book.best.clap).toEqual({ points: 90, halo: true });
    expect(swinging(book)).toBe(1);
    expect(readBook(JSON.stringify(book))).toEqual(book);
  });
  it.each([null, '', '{', '7', '{"best":{"clap":{"points":900}},"nudge":"x","late":1.5}'])('starts afresh from %j', (text) => expect(readBook(text)).toEqual(NEW));
  it('has a review for everything', () => {
    for (const id of PROGRAMME) expect(Object.values(BILL[id].says).every((one) => one.length > 10)).toBe(true);
  });
});
