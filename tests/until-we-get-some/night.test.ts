import { describe, expect, it } from 'vitest';
import { Bowl, DEEP, FOODS, PUDDING, RIM, sizeOf } from '../../until-we-get-some/src/bowl';
import { EVERY, GONE, marksFor, Night, QUICK, SPILLS, starsIn, STEP, TIDY } from '../../until-we-get-some/src/night';
import { NIGHTS, SINGERS, singerOf, TUNES, UNDER, VERSES } from '../../until-we-get-some/src/singers';
import { doorstepNote, FRESH, goesOn, readDiary, tonight, wrote } from '../../until-we-get-some/src/store';

const TICK = 1 / 60;
function dice(seed = 1): () => number {
  let a = seed;
  return () => ((a = (a * 16807) % 2147483647) - 1) / 2147483646;
}
const run = (it: { tick(seconds: number): void }, seconds: number) => {
  for (let t = 0; t < seconds; t += TICK) it.tick(TICK);
};

/** Somebody sensible: puts like on like, and otherwise wherever's lowest. */
function choose({ bowl, next }: Night): number {
  const reach = Bowl.reach(next);
  const size = FOODS[next]!.size;
  let [best, most] = [0, -Infinity];
  for (let x = -reach; x <= reach; x += 0.35) {
    let [y, on] = [DEEP - size, -1];
    for (const each of bowl.lumps) {
      const [far, both] = [Math.abs(each.x - x), sizeOf(each) + size];
      const top = far < both ? each.y - Math.sqrt(both * both - far * far) : y;
      if (top < y) [y, on] = [top, each.kind];
    }
    const good = y * 1.2 + (on === next ? 12 : 0) - (on < 0 ? 0 : Math.abs(on - next) * 0.6) - Math.abs(x - (next - 4)) * 0.25 - (y < 0 ? 20 : 0);
    if (good > most) [best, most] = [x, good];
  }
  return best;
}
function play(which: number, seed: number, drops = 220): Night {
  const night = new Night(which, dice(seed));
  for (let t = 0; !night.over && drops > 0; t++) {
    if (t % 30 === 0) for (const guest of [...night.guests]) night.serve(guest);
    if (night.stirs && night.bowl.full > 0.9 && t % 120 === 0) night.stir();
    if (t % 40 === 0 && night.drop(choose(night))) drops--;
    night.tick(TICK);
    night.said.length = 0;
  }
  return night;
}

describe('the bowl', () => {
  it('makes the next thing up out of any two alike', () => {
    for (let kind = 0; kind < PUDDING; kind++) {
      const bowl = new Bowl(dice());
      bowl.add(kind, -0.1, 5, false);
      bowl.add(kind, 0.1, 5 - FOODS[kind]!.size * 2, false);
      run(bowl, 2);
      expect(bowl.lumps.map((each) => each.kind)).toEqual([kind + 1]);
    }
  });
  it('has nothing bigger than a figgy pudding, so two are none', () => {
    const bowl = new Bowl(dice());
    bowl.add(PUDDING, -2, 5, false);
    bowl.add(PUDDING, 2, 5, false);
    run(bowl, 2);
    expect(bowl.lumps).toEqual([]);
    expect(bowl.said.map(({ kind }) => kind)).toContain('both');
  });
  it('keeps hold of things that don’t go together, and they settle down', () => {
    const bowl = new Bowl(dice());
    [0, 5, 1, 4, 2, 3].forEach((kind, i) => {
      bowl.drop(kind, (i % 3) - 1);
      run(bowl, 0.5);
    });
    run(bowl, 4);
    expect(bowl.lumps).toHaveLength(6);
    for (const each of bowl.lumps) {
      expect(Math.hypot(each.vx, each.vy), FOODS[each.kind]!.name).toBeLessThan(0.7);
      expect(Math.abs(each.x) + sizeOf(each)).toBeLessThan(RIM + 0.1);
      expect(each.y + sizeOf(each)).toBeLessThan(DEEP + 0.1);
    }
  });
  it('says when something’s gone over the edge', () => {
    const bowl = new Bowl(dice());
    bowl.add(2, RIM + 1.4, -2, false);
    run(bowl, 3);
    expect(bowl.lumps).toEqual([]);
    expect(bowl.said).toContainEqual(expect.objectContaining({ kind: 'spill', what: 2 }));
  });
  it('gives up the highest one that’s landed, and never one that’s still in the air', () => {
    const bowl = new Bowl(dice());
    bowl.drop(1, 0);
    expect(bowl.take(1)).toBeUndefined();
    run(bowl, 1.5);
    expect(bowl.take(1)?.kind).toBe(1);
    expect(bowl.lumps).toEqual([]);
  });
});

describe('the edge of the bowl', () => {
  it('is no place to sit', () => {
    for (const kind of [0, 2, 3]) for (const x of [RIM - 0.05, RIM + 0.001, RIM + 0.05, -RIM - 0.02]) {
      const bowl = new Bowl(dice());
      bowl.add(kind, x, -FOODS[kind]!.size - 0.25, false);
      run(bowl, 4);
      const [each] = bowl.lumps;
      expect(!each || each.y > 2, `${kind} at ${x}`).toBe(true);
    }
  });
  it('isn’t where anything goes for being in the air when it’s shaken', () => {
    const bowl = new Bowl(dice());
    bowl.drop(0, 9);
    run(bowl, 0.28);
    bowl.shake(7, 1);
    run(bowl, 3);
    expect(bowl.lumps).toHaveLength(1);
  });
});

describe('the nights', () => {
  it('only has people who exist, wanting things that exist', () => {
    for (const { who, name, first } of NIGHTS) {
      expect(first).toBeLessThanOrEqual(STEP);
      for (const [id, want] of who) expect(singerOf(id) && FOODS[want], `${id} on ${name}`).toBeTruthy();
      expect(new Set(who.map(([id]) => id)).size, name).toBe(who.length);
    }
  });
  it('has somebody new on every night of the first five', () => {
    const met = new Set<string>();
    for (const { who } of NIGHTS.slice(0, 5)) {
      expect(who.some(([id]) => !met.has(id))).toBe(true);
      who.forEach(([id]) => met.add(id));
    }
  });
  it.each(NIGHTS.map(({ name }, i) => [name, i] as const))('can be got through on %s', (_, which) => {
    const goes = [7, 98, 190, 281].map((seed) => play(which, seed));
    expect(goes.some(({ over }) => over === 'won')).toBe(true);
    expect(goes.map(marksFor).reduce((a, b) => a | b) & QUICK, `quickest: ${Math.min(...goes.map(({ verses }) => verses))}`).toBeTruthy();
  });
  it('sings a bar to a drop, and brings somebody else at the end of the verse', () => {
    const night = new Night(1, dice());
    expect(night.guests).toHaveLength(2);
    for (let i = 0; i < 8; i++) {
      expect(night.drop(i % 2 ? 1 : -1)).toBe(true);
      expect(night.drop(0)).toBe(false);
      run(night, 0.5);
    }
    run(night, 1);
    expect(night.guests).toHaveLength(3);
    expect([night.verse, night.bar, night.verses]).toEqual([1, 0, 1]);
    expect(night.said.filter(({ kind }) => kind === 'shake')).toHaveLength(1);
  });
  it('hands over what’s wanted, and nothing else', () => {
    const night = new Night(0, dice());
    const guest = night.guests[0]!;
    expect(night.serve(guest)).toBe(false);
    night.bowl.add(guest.want, 0, 5, false);
    run(night, 1.5);
    expect(night.serve(guest)).toBe(true);
    expect(night.served).toBe(1);
    expect(night.serve(guest)).toBe(false);
  });
  it('is over when the dog’s had three', () => {
    const night = new Night(0, dice());
    for (let i = 0; i < SPILLS + 1; i++) night.bowl.add(i, i % 2 ? RIM + 2 : -RIM - 2, i * -2, false);
    run(night, 3);
    expect(night.over).toBe('lost');
    expect(night.said.filter(({ kind }) => kind === 'lost')).toHaveLength(1);
    expect(night.drop(0)).toBe(false);
    expect(marksFor(night)).toBe(0);
  });
  it('goes on for ever after Christmas Eve, with room on the step', () => {
    const night = play(EVERY, 5, 160);
    expect(night.served).toBeGreaterThan(8);
    expect(night.over).not.toBe('won');
    expect(night.guests.length).toBeLessThanOrEqual(STEP);
    expect(new Set(night.guests.map(({ spot }) => spot)).size).toBe(night.guests.length);
  });
  it('gives a star each for going, for tidiness and for speed', () => {
    const going = { over: 'won', which: 0 } as const;
    expect(marksFor({ ...going, spilled: 0, verses: 1 })).toBe(GONE | TIDY | QUICK);
    expect(marksFor({ ...going, spilled: 2, verses: 1 })).toBe(GONE | QUICK);
    expect(starsIn(marksFor({ ...going, spilled: 0, verses: 99 }))).toBe(2);
  });
});

describe('the carol', () => {
  it('has eight bars to a verse, each with notes that fill it', () => {
    VERSES.forEach((verse, i) => {
      expect(verse).toHaveLength(8);
      expect(TUNES[i]).toHaveLength(8);
      // Everybody comes in a beat before the first bar, and takes that off the last.
      expect(TUNES[i]!.map((bar) => bar.reduce((sum, [, beats]) => sum + beats, 0))).toEqual([4, 3, 3, 3, 3, 3, 3, 3]);
    });
    for (const verse of UNDER) expect(verse).toHaveLength(8);
  });
  it('has a voice, a hello and a thank you for everybody', () => {
    for (const { hello, thanks, loud } of SINGERS) expect(hello && thanks && loud > 0).toBeTruthy();
  });
});

describe('the diary', () => {
  it.each([null, '', '{', '7', '[]', '{"nights":7,"most":-1}', '{"nights":[8,-1,"x",null,2.5,6]}'])('starts fresh from %j', (text) => expect(readDiary(text)).toEqual(FRESH));
  it('keeps the best of each star, whichever go it came from', () => {
    const diary = wrote(wrote(FRESH, 1, GONE | TIDY), 1, GONE | QUICK);
    expect(readDiary(JSON.stringify(diary)).nights[1]).toBe(7);
  });
  it('knows which night’s next', () => {
    expect(tonight(FRESH)).toBe(0);
    expect(tonight({ nights: [1, 1, 0, 1, 0, 0], most: 0 })).toBe(2);
    expect(tonight({ nights: [1, 1, 1, 1, 1, 1], most: 0 })).toBe(EVERY);
    expect(goesOn(FRESH)).toBe(false);
    expect(goesOn({ nights: [0, 0, 0, 0, 0, 1], most: 0 })).toBe(true);
  });
  it('has a line for the home page', () => {
    expect(doorstepNote(null)).toBeNull();
    expect(doorstepNote('{"nights":[7,1]}')).toBe('2 of 6 nights seen off');
    expect(doorstepNote('{"nights":[7,1,1,1,1,3]}')).toBe('9 of 18 stars');
    expect(doorstepNote('{"nights":[7,1,1,1,1,3],"most":14}')).toBe('14 singers fed in one night');
  });
});

describe('coming and going', () => {
  it('doesn’t stand anybody new on top of whoever’s just been fed', () => {
    const night = new Night(EVERY, () => 0.4);
    while (night.guests.length > 1) night.guests.pop();
    const [last] = night.guests;
    night.bowl.add(last!.want, 0, 5, false);
    for (let i = 0; i < 180; i++) night.tick(1 / 60);
    expect(night.serve(last!)).toBe(true);
    expect(night.guests).toHaveLength(1);
    expect(night.guests[0]!.spot).not.toBe(last!.spot);
  });
  it('lets whoever’s new say hello before anybody changes their mind', () => {
    const night = new Night(2);
    night.guests.splice(0, night.guests.length, { key: 99, spot: 0, singer: SINGERS.find(({ does }) => does === 'fickle')!, want: 2 });
    night.said = [];
    for (let i = 0; i < 8; i++) {
      night.drop(0);
      for (let t = 0; t < 60; t++) night.tick(1 / 60);
    }
    expect(night.said.filter(({ kind }) => kind === 'arrive' || kind === 'changed').map(({ kind }) => kind)).toEqual(['arrive', 'changed']);
  });
});
