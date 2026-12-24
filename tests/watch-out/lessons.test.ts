import { describe, expect, it } from 'vitest';
import { BARS, TUNE } from '../../watch-out/src/audio';
import { Drive, LOOSE, type News, type Reins, WREATH } from '../../watch-out/src/drive';
import { along, EDGE, ground, LAP, surface } from '../../watch-out/src/land';
import { lesson, outing } from '../../watch-out/src/lessons';
import { houses, touching, trees, under } from '../../watch-out/src/places';
import { SEEN, WHERE } from '../../watch-out/src/sights';
import { better, licensed, lessonsPassed, NEW, readRecord } from '../../watch-out/src/store';
import { COURSE, MOST_MINORS, SIGHTS } from '../../watch-out/src/syllabus';
import { seededRandom as dice } from '../helpers/random';
import { drives, sit } from './robot';

const from = (what: { start: ConstructorParameters<typeof Drive>[0]; steps: ConstructorParameters<typeof Drive>[1] }): Drive => new Drive(what.start, what.steps);
const kinds = (news: News[]): string[] => news.map(({ kind }) => kind);

describe('the course', () => {
  it.each(COURSE.map(({ id }) => id))('can be passed: %s', (id) => {
    const plan = lesson(id);
    const drive = from(plan);
    sit(drive, plan.limit ?? 300);
    expect(drive.done).toBe(true);
    expect(drive.minors).toBeLessThan(4);
    if (plan.limit) expect(drive.time).toBeLessThan(plan.limit * 0.6);
  });

  it('can be passed with a wobble', () => {
    const random = dice(8);
    for (const { id } of COURSE) {
      const plan = lesson(id);
      const drive = from(plan);
      let wobble = { turn: 0, climb: 0 };
      sit(drive, plan.limit ?? 400, (now) => {
        if (random() < 0.05) wobble = { turn: random() - 0.5, climb: (random() - 0.5) * 0.8 };
        const { turn, climb, pace } = drives(now);
        return { turn: turn + wobble.turn, climb: climb + wobble.climb, pace };
      });
      expect(drive.done, id).toBe(true);
      expect(drive.minors, id).toBeLessThanOrEqual(MOST_MINORS);
    }
  });

  it('has every wreath in the clear', () => {
    for (const { id } of COURSE)
      for (const step of lesson(id).steps)
        if (step.kind === 'gates')
          for (const { x, y, z } of step.gates) {
            expect(touching(x, y, z, 1.5), `${id} ${x}, ${z}`).toBeUndefined();
            expect(y - surface(x, z)).toBeGreaterThan(3);
          }
  });

  it('lets every chimney be reached on a drive', () => {
    const drive = from(outing());
    sit(drive, 900);
    expect(drive.delivered.size).toBe(houses.length);
  });
});

describe('the sleigh', () => {
  const open = (over: Partial<Record<'x' | 'y' | 'z' | 'heading', number>> = {}): Drive => new Drive({ x: -60, y: 60, z: 160, heading: 0, ...over }, []);

  it('goes where it is steered', () => {
    const [left, right, up] = [open(), open(), open()];
    sit(left, 1, () => ({ ...LOOSE, turn: -1 }));
    left.go({ ...LOOSE, turn: -1 }, 1);
    right.go({ ...LOOSE, turn: 1 }, 1);
    up.go({ ...LOOSE, climb: 1 }, 1);
    expect(left.x).toBeLessThan(-61);
    expect(right.x).toBeGreaterThan(-59);
    expect(up.y).toBeGreaterThan(65);
  });

  it('never leaves the map, goes under the ground or comes to a stop, whatever is done to it', () => {
    const random = dice(3);
    for (let go = 0; go < 40; go++) {
      const drive = open({ x: (random() - 0.5) * 900, z: (random() - 0.5) * 900, y: 120, heading: random() * 7 });
      let reins: Reins = LOOSE;
      for (let t = 0; t < 40; t += 1 / 20) {
        if (random() < 0.06) reins = { turn: random() * 2 - 1, climb: random() * 2 - 1.2, pace: random() * 2 - 1 };
        drive.go(reins, 1 / 20);
        expect(drive.y).toBeGreaterThanOrEqual(surface(drive.x, drive.z) + 0.9);
        expect(Math.hypot(drive.x, drive.z)).toBeLessThan(EDGE + 80);
        expect(Math.abs(drive.pitch)).toBeLessThan(0.8);
        expect(drive.speed).toBeGreaterThan(8);
      }
    }
  });

  it('looks after itself with nobody at the reins, even over the highest mountain', () => {
    for (let n = 0; n < 24; n++) {
      const a = (n / 24) * Math.PI * 2;
      const [x, z] = [-390 + Math.sin(a) * 300, -420 + Math.cos(a) * 300];
      if (Math.hypot(x, z) > EDGE) continue;
      const drive = open({ x, z, y: surface(x, z) + 40, heading: Math.atan2(-390 - x, z + 420) });
      const news = kinds(sit(drive, 20, () => LOOSE));
      expect(news).not.toContain('bump');
    }
  });

  it('bounces off a house, for one minor', () => {
    const { solid } = houses[0]!;
    const drive = open({ x: solid.x, z: solid.z + 60, y: solid.high - 1.5 });
    const news = sit(drive, 3, () => ({ ...LOOSE, climb: -0.3 }));
    expect(news.filter(({ kind }) => kind === 'bump').length).toBeGreaterThan(0);
    expect(drive.minors).toBeGreaterThan(0);
  });

  it('marks nothing once the lesson is over', () => {
    const { solid } = houses[0]!;
    const drive = new Drive({ x: solid.x, y: 60, z: solid.z + 60, heading: 0 }, [{ kind: 'gates', gates: [{ x: solid.x, y: 60, z: solid.z + 58, heading: 0 }] }]);
    drive.go(LOOSE, 0.2);
    expect(drive.done).toBe(true);
    sit(drive, 0);
    for (let t = 0; t < 90; t++) drive.go({ ...LOOSE, climb: -1 }, 1 / 30);
    expect(drive.minors).toBe(0);
  });
});

describe('a parcel', () => {
  it('goes where the gold ring says', () => {
    const drive = from(lesson('drops'));
    let promised = 0;
    const news = sit(drive, 120, (now) => {
      const { target } = now.aim();
      if (target && now.drop()) promised++;
      return drives(now);
    });
    expect(news.filter(({ kind }) => kind === 'home')).toHaveLength(8);
    expect(news.filter(({ kind }) => kind === 'missed')).toHaveLength(0);
    expect(promised).toBeGreaterThan(0);
  });

  it('is a minor if it misses, but only when somebody was waiting for one', () => {
    for (const [id, minors] of [['drops', 1], ['off', 0]] as const) {
      const drive = from(lesson(id));
      sit(drive, 1, () => ({ ...LOOSE, climb: 1 }));
      expect(drive.aim().target).toBeUndefined();
      expect(drive.drop()).toBe(true);
      const news = sit(drive, 5, () => ({ ...LOOSE, climb: 1 }));
      expect(kinds(news)).toContain('missed');
      expect(drive.minors).toBe(minors);
    }
  });
});

describe('parking', () => {
  it('has to be done slowly', () => {
    const { steps } = lesson('park');
    const step = steps[0]!;
    if (step.kind !== 'park') throw new Error('Not parking');
    const { pad } = step;
    const at = { x: pad.x - 60, y: pad.y + 14, z: pad.z, heading: Math.PI / 2 };
    const down = (pace: number) => (drive: Drive): Reins => ({ turn: 0, climb: drive.x > pad.x - 50 ? -0.85 : 0, pace });
    expect(kinds(sit(new Drive(at, steps), 4, down(1)))).toContain('fast');
    const gently = new Drive(at, steps);
    expect(kinds(sit(gently, 5, down(-1)))).toContain('parked');
    expect(gently.minors).toBe(0);
  });

  it('forgives a hard landing on the roof or field that was asked for', () => {
    for (const step of lesson('park').steps) {
      if (step.kind !== 'park') continue;
      const drive = new Drive({ x: step.pad.x - 34, y: step.pad.y + 20, z: step.pad.z, heading: Math.PI / 2 }, [step]);
      const news = sit(drive, 1.9, () => ({ ...LOOSE, climb: -1 }));
      expect(kinds(news), step.pad.id).toContain('fast');
      expect(news.filter((one) => one.kind === 'bump' && one.minor && one.stuff !== 'house'), step.pad.id).toEqual([]);
    }
  });
});

describe('the valley', () => {
  it('has trees and houses on dry land', () => {
    expect(trees.length).toBeGreaterThan(900);
    for (const { x, z } of trees) expect(ground(x, z)).toBeGreaterThan(2);
    for (const { pot } of houses) expect(ground(pot.x, pot.z)).toBeGreaterThan(2);
  });

  it('has a chimney on every house that a parcel can get into', () => {
    for (const { pot } of houses) expect(under(pot.x, pot.y + 0.2, pot.z)).toBeUndefined();
  });

  it('has a railway that joins up', () => {
    const [a, b] = [along(0), along(LAP - 0.01)];
    expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(0.1);
  });

  it('has odd things where they can be flown to', () => {
    for (const { id } of SIGHTS)
      for (let time = 0; time < 200; time += 9) {
        const { x, y, z } = WHERE[id](time);
        expect(Math.hypot(x, z), id).toBeLessThan(EDGE);
        expect(y - 175, id).toBeLessThan(SEEN * 0.6);
      }
  });
});

describe('Jingle Bells', () => {
  it('has as many bars of tune as of chords, and no note over a bar line', () => {
    let at = 0;
    for (const [, long] of TUNE) {
      expect((at % 8) + long).toBeLessThanOrEqual(8);
      at += long;
    }
    expect(at).toBe(BARS * 8);
  });
});

describe('the record', () => {
  it('is read back as it was, without what makes no sense', () => {
    const text = JSON.stringify({ passed: { off: { minors: 0, seconds: 44 }, low: { minors: 'x' }, moon: { minors: 1, seconds: 1 } }, seen: ['whale', 'moon', 'whale'], drops: 12 });
    expect(readRecord(text)).toEqual({ passed: { off: { minors: 0, seconds: 44 } }, seen: ['whale'], drops: 12 });
  });

  it.each([null, '', 'nonsense', '[]', '7', 'null'])('starts afresh from %j', (text) => expect(readRecord(text)).toEqual(NEW));

  it('prefers a clean sheet to a quick one', () => {
    expect(better({ minors: 0, seconds: 90 }, { minors: 1, seconds: 30 })).toBe(true);
    expect(better({ minors: 1, seconds: 31 }, { minors: 1, seconds: 30 })).toBe(false);
    expect(better({ minors: 9, seconds: 9 }, undefined)).toBe(true);
  });

  it('knows a licence when it sees one', () => {
    const record = { ...NEW, passed: { test: { minors: 3, seconds: 200 } } };
    expect([lessonsPassed(record), licensed(record), licensed(NEW)]).toEqual([1, true, false]);
  });
});

it('has wreaths wide enough for a sleigh', () => expect(WREATH).toBeGreaterThan(5));
