import { describe, expect, it } from 'vitest';
import { BAR, BARS, PARTS, WORDS } from '../../do-you-hear/src/carol';
import { asks, CALLS, connect, evening, happy, next, over, ready, request, spoken, written, type Night } from '../../do-you-hear/src/night';
import { SOCKETS, TURNS, VILLAGE, type Turn, type Who } from '../../do-you-hear/src/people';
import { MANNERS, read, SETTLED, settled, TALKS } from '../../do-you-hear/src/script';
import { readBest, readNight, writeNight } from '../../do-you-hear/src/store';
import { room } from '../../do-you-hear/src/rooms';

/** Every way an evening can have gone. */
function everyEvening(): Set<Turn>[] {
  const seen = new Map<string, Set<Turn>>([['', new Set<Turn>()]]);
  for (const done of seen.values())
    for (const turn of TURNS)
      if (ready(done, turn)) {
        const then = new Set(TURNS.filter((one) => done.has(one) || one === turn));
        seen.set([...then].join(' '), then);
      }
  return [...seen.values()];
}
const EVENINGS = everyEvening();
/** The Vicar only spreads the news once Mrs. Tripp has had it. */
const during = (done: Set<Turn>, rung: Night['rung'] = {}, heard = ['tripp-vicar']): Night => ({ ...evening(), done, rung, heard: new Set(heard) });

function play(pick: (night: Night) => readonly [Who, Who]): Night {
  let night = evening();
  while (!over(night)) night = connect(night, ...pick(night)).night;
  return night;
}
const helpful = (night: Night): readonly [Who, Who] | undefined => {
  for (const from of night.lit) for (const to of SOCKETS) if (from !== to && connect(night, from, to).does) return [from, to];
  return undefined;
};
const obliging = (night: Night): readonly [Who, Who] => [night.lit[0]!, request(night, night.lit[0]!).to ?? 'clock'];

describe('the evening', () => {
  it('can go a lot of ways', () => expect(EVENINGS.length).toBeGreaterThan(200));

  it('can all be put right, with plenty of calls to spare', () => {
    const night = play((now) => helpful(now) ?? obliging(now));
    expect(night.done.size).toBe(TURNS.length);
    expect(happy(night.done)).toEqual(VILLAGE);
    expect(night.calls).toBeLessThan(CALLS / 2);
  });

  it('is never put right by doing only as you are told', () => {
    const night = play(obliging);
    expect(night.calls).toBe(CALLS);
    expect(night.done.size).toBe(0);
  });

  it('always has somebody ringing who can be helped, and a hint about it', () => {
    for (const done of EVENINGS) {
      const turn = next(done);
      if (done.size === TURNS.length) {
        expect(turn).toBeUndefined();
        continue;
      }
      expect(ready(done, turn!)).toBe(true);
      const from = TALKS.filter((talk) => talk.does === turn && (!talk.when || talk.when(during(done))) && asks(during(done), talk.caller).some((ask) => !talk.asked || talk.asked === ask.to));
      expect(from, `${turn} after ${[...done].join(' ')}`).not.toEqual([]);
    }
  });

  it('gives everybody a proper conversation with whoever they asked for', () => {
    for (const done of EVENINGS)
      for (const who of VILLAGE)
        asks(during(done), who).forEach((ask, nth) => {
          if (!ask.to) return;
          const { talk } = connect(during(done, { [who]: nth }), who, ask.to);
          expect(talk, `${who} to ${ask.to} after ${[...done].join(' ')}`).toBeDefined();
          expect(talk!.does, `${who} to ${ask.to}, just by asking`).toBeUndefined();
        });
  });

  it('only shows what has been put right once', () => {
    for (const done of EVENINGS) for (const talk of TALKS) if (talk.does && (!talk.when || talk.when(during(done)))) expect(ready(done, talk.does)).toBe(true);
  });

  it('takes a wrong number well', () => {
    const { lines, does, night } = connect(evening(), 'tripp', 'toby');
    expect(lines.map(({ who }) => who)).toEqual(['toby', 'tripp', 'toby']);
    expect(does).toBeUndefined();
    expect(night.calls).toBe(1);
  });

  it('does not repeat a conversation in full', () => {
    const first = connect(evening(), 'tripp', 'vicar');
    const again = connect({ ...first.night, rung: {} }, 'tripp', 'vicar');
    expect(again.lines).toHaveLength(2);
    expect(again.learnt).toEqual([]);
  });

  it('tells the time', () => {
    expect([written(0), written(7), written(36)]).toEqual(['6.00', '7.10', '12.00']);
    expect([spoken(0), spoken(7), spoken(33)]).toEqual(['six o’clock', 'seven ten', 'eleven thirty']);
  });
});

describe('the script', () => {
  it('is only spoken by the two on the line', () => {
    for (const { id, caller, to, lines } of TALKS) {
      for (const { who, text } of lines) {
        expect([caller, to, null], id).toContain(who);
        expect(text, id).not.toMatch(/['"]|\*/);
        // Room on the smallest phone.
        expect(text.length, `${id}: ${text}`).toBeLessThan(160);
      }
    }
    expect(new Set(TALKS.map(({ id }) => id)).size).toBe(TALKS.length);
    for (const who of SOCKETS) for (const row of Object.values(MANNERS[who])) expect(read(row)[0]!.who).toBe(who);
  });

  it('reads moods and stage directions', () => {
    expect(read(`ted:( It's "gone".\n* A pig.`)).toEqual([
      { who: 'ted', mood: 'sad', text: 'It’s “gone”.' },
      { who: null, mood: 'plain', text: 'A pig.' },
    ]);
    expect(() => read('nothing')).toThrow();
  });

  it('crosses out old news, and nothing that has only just been said', () => {
    const notes = TALKS.flatMap((talk) => talk.notes);
    for (const [part] of SETTLED) expect(notes.some(([, text]) => text.includes(part)), part).toBe(true);
    for (const { id, notes: said, does } of TALKS) if (does) for (const note of said) expect(settled(note, new Set([does])), `${id}: ${note[1]}`).toBe(false);
  });

  it('has a picture of everybody, before and after', () => {
    for (const who of SOCKETS) for (const done of [new Set<Turn>(), new Set(TURNS)]) expect(room(who, 'glad', done)).not.toMatch(/undefined|NaN| id=/);
  });
});

describe('Silent Night', () => {
  it('has four parts that keep time', () => {
    for (const notes of Object.values(PARTS)) {
      const last = notes.at(-1)!;
      expect(last.at + last.long).toBe((BARS - 1) * BAR);
      for (const { at, long } of notes) expect((at % BAR) + long).toBeLessThanOrEqual(BAR);
    }
    expect(WORDS.every(([bar]) => bar % 4 === 0)).toBe(true);
  });
});

describe('what is kept', () => {
  it('puts an evening back as it was', () => {
    let night = evening();
    for (let i = 0; i < 9; i++) night = connect(night, ...(helpful(night) ?? obliging(night))).night;
    expect(readNight(writeNight(night))).toEqual(night);
  });

  it.each([null, '', 'nonsense', '[]', '{"calls":0}', '{"calls":"3"}'])('starts afresh from %j', (text) => {
    expect(readNight(text)).toBeNull();
  });

  it('leaves out what makes no sense', () => {
    const night = readNight('{"calls":4,"lit":["ted","ted","nobody"],"done":["pig","moon"],"notes":[["ted","A pig."],["moon","No."],7],"last":{"ted":-1},"heard":[3]}')!;
    expect([...night.done]).toEqual(['pig']);
    expect(night.notes).toEqual([['ted', 'A pig.']]);
    expect(night.lit).toHaveLength(3);
    expect(night.lit[0]).toBe('ted');
  });

  it.each([['13', 13], ['14', 0], ['x', 0], [null, 0]])('reads %j voices as %i', (text, voices) => expect(readBest(text)).toBe(voices));
});
