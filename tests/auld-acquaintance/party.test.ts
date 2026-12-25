import { describe, expect, it } from 'vitest';
import { circle, fair, names, plan, questions } from '../../auld-acquaintance/src/evening';
import { described } from '../../auld-acquaintance/src/face';
import { EVERYONE, guest, GUESTS, invited, lookAt, PARTIES } from '../../auld-acquaintance/src/guests';
import { BLANK, NAMELESS, readBook, tidy, TO_TELL, told } from '../../auld-acquaintance/src/store';
import { ABOUT, AFTER, AWKWARD, CONFESSIONS, GOODBYES, KNOCK, YEARS } from '../../auld-acquaintance/src/words';

/** The same party every time, for a given number. */
function dice(seed: number): () => number {
  let at = seed * 7919 + 1;
  return () => {
    at = (at * 48271) % 2147483647;
    return at / 2147483647;
  };
}
const parties = Array.from({ length: PARTIES }, (_, i) => i);
const seeds = Array.from({ length: 60 }, (_, i) => i);

describe('the guests', () => {
  it('has eighteen of them by the last party, and never fewer than before', () => {
    const counts = parties.map((party) => invited(party).length);
    expect(counts[0]).toBe(4);
    expect(counts.at(-1)).toBe(18);
    expect([...counts].sort((a, b) => a - b)).toEqual(counts);
  });
  it('gives nobody else’s name, or their question, to anybody', () => {
    expect(new Set(EVERYONE.map((each) => each.name)).size).toBe(EVERYONE.length);
    const asks = EVERYONE.flatMap((each) => each.story.map((step) => step.ask));
    expect(new Set(asks).size).toBe(asks.length);
  });
  it('never has two at a party you can’t tell apart, and never describes them by name', () => {
    for (const party of parties) {
      const looks = invited(party).map((each) => described(lookAt(each, party)));
      expect(new Set(looks).size).toBe(looks.length);
    }
    for (const each of EVERYONE) expect(described(lookAt(each, each.from))).not.toContain(each.name);
  });
  it('can always be told apart by their descriptions, whichever years they’ve come from', () => {
    const seen = new Map<string, string>();
    for (const each of GUESTS)
      for (let party = each.from; party < PARTIES; party++) {
        const look = described(lookAt(each, party));
        expect(seen.get(look) ?? each.id).toBe(each.id);
        seen.set(look, each.id);
      }
  });
});

describe('an evening', () => {
  it('has everybody say hello, and meets the new ones first', () => {
    for (const party of parties)
      for (const seed of seeds) {
        const events = plan(party, dice(seed));
        const here = invited(party).map((each) => each.id).sort();
        expect(events.flatMap((event) => (event.kind === 'greet' ? [event.who] : [])).sort()).toEqual(here);
        const fresh = GUESTS.filter((each) => each.from === party).map((each) => each.id);
        expect(events.slice(0, fresh.length).map((event) => event.kind === 'meet' && event.who)).toEqual(fresh);
      }
  });
  it('asks for things to be taken to somebody who’s there to take them', () => {
    for (const party of parties)
      for (const seed of seeds)
        for (const event of plan(party, dice(seed))) {
          if (event.kind !== 'fetch') continue;
          expect(event.faces.filter((face) => face === event.who)).toHaveLength(1);
          expect(new Set(event.faces).size).toBe(event.faces.length);
          for (const face of event.faces) expect(guest(face).from).toBeLessThanOrEqual(party);
        }
  });
  it('never introduces anybody to themselves, their twin or their sister', () => {
    const family = ['pip kit', 'kit pip', 'moira maura', 'maura moira'];
    for (const party of parties)
      for (let seed = 0; seed < 400; seed++)
        for (const event of plan(party, dice(seed))) {
          if (event.kind !== 'introduce') continue;
          expect(event.to).toBeTruthy();
          expect(event.who).not.toBe(event.to);
          expect(family).not.toContain(`${event.who} ${event.to}`);
        }
  });
  it('shows you the only thing that tells the twins apart, and the sisters', () => {
    expect(fair('pip', { back: true })).toEqual({});
    expect(fair('maura', { mask: 2 })).toEqual({});
    expect(fair('kit', { dark: true })).toEqual({ dark: true });
    expect(fair('colin', { back: true })).toEqual({ back: true });
  });
  it('offers the right name once, among six different ones', () => {
    for (const party of parties)
      for (const seed of seeds)
        for (const { id, name } of invited(party)) {
          const offered = names(id, invited(party).map((each) => each.id), 6, dice(seed));
          expect(offered).toHaveLength(6);
          expect(new Set(offered).size).toBe(6);
          expect(offered).toContain(name);
        }
  });
  it('offers three different things to ask, one of them the next part of their story', () => {
    for (const party of parties)
      for (const person of invited(party)) {
        const heard = { [person.id]: 1 };
        const asks = questions(person, heard, party, invited(party).map((each) => each.id), dice(party + 3));
        expect(new Set(asks).size).toBe(3);
        const next = person.story[Math.min(1, party - person.from, person.story.length - 1)]!;
        expect(asks).toContain(next.ask);
      }
  });
  it('can tell you everything by the last party', () => {
    for (const each of GUESTS) expect(each.story.length).toBeLessThanOrEqual(PARTIES - each.from);
  });
  it('goes round everybody for the song', () => {
    for (const party of parties) expect([...circle(party, dice(party))].sort()).toEqual(invited(party).map((each) => each.id).sort());
  });
  it('has something to say about every year, by people who are there', () => {
    expect(YEARS).toHaveLength(PARTIES);
    expect(ABOUT).toHaveLength(PARTIES);
    expect(GOODBYES).toHaveLength(PARTIES - 1);
    for (const { who } of [...KNOCK, ...CONFESSIONS, ...AFTER]) expect(guest(who)).toBeDefined();
    for (const party of parties) {
      const moment = AWKWARD[party];
      if (moment) expect(guest(moment.who).from).toBeLessThanOrEqual(party);
    }
  });
});

describe('the address book', () => {
  it('starts again from anything it can’t read', () => {
    for (const text of [null, '', '{', 'null', '[]', '7', '"no"']) expect(readBook(text)).toEqual(BLANK);
  });
  it('keeps what makes sense, and drops what doesn’t', () => {
    const book = readBook(JSON.stringify({ been: 99, heard: { moira: 50, nobody: 2, colin: -1 }, known: ['colin', 'nobody', 3], sang: { 0: 18, 9: 4 }, ended: 'yes', streak: 2.5, you: 4 }));
    expect(book).toEqual({ ...BLANK, been: 6, heard: { moira: 6 }, known: ['colin'], sang: { 0: 4 } });
  });
  it('always has something to call you once they’ve asked', () => {
    expect(readBook('{"ended":true}').you).toBe(NAMELESS);
    expect(tidy('  Jo   Ann ')).toBe('Jo Ann');
    expect(tidy('x'.repeat(90))).toHaveLength(24);
  });
  it('comes back as it was', () => {
    const book = { ...BLANK, been: 6, heard: { quentin: 1, moira: 2 }, known: ['moira', 'bob'], sang: { 5: 17 }, you: 'Jo', ended: true, patient: true, streak: 31 };
    expect(readBook(JSON.stringify(book))).toEqual(book);
  });
  it('can be filled', () => {
    expect(told({ ...BLANK, heard: Object.fromEntries(EVERYONE.map((each) => [each.id, each.story.length])) })).toBe(TO_TELL);
  });
});
