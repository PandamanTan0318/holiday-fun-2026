import { describe, expect, it } from 'vitest';
import { look } from '../../let-us-draw-him/src/look';
import { NIBS } from '../../let-us-draw-him/src/nibs';
import { TUNE } from '../../let-us-draw-him/src/sound';
import { CUTAWAYS, EVIDENCE, KINDS, remark, STATEMENTS } from '../../let-us-draw-him/src/statements';
import { casesSoFar, close, MOST_CASES, newCase, next, NOTHING, readFiles, TELLINGS, writeFiles, type Case, type Files } from '../../let-us-draw-him/src/store';
import type { Drawing } from '../../let-us-draw-him/src/strokes';

const full = (number: number, drawings = NIBS): Case => ({ number, telling: 0, drawings, free: true });

describe('the files', () => {
  it('come back as they were left', () => {
    const files: Files = { open: { number: 2, telling: 1, drawings: { face: NIBS.face }, free: false, draft: NIBS.hand }, closed: [full(1)] };
    expect(readFiles(writeFiles(files))).toEqual(files);
  });
  it.each([null, '', 'null', '7', '[]', '{"open":7,"closed":7}', '{"open":{"number":0,"telling":0,"drawings":{}}}', '{"open":{"number":1,"telling":9,"drawings":{}}}', '{"open":{"number":1,"telling":0,"drawings":null}}'])('are empty for %j', (saved) => expect(readFiles(saved)).toEqual(NOTHING));
  it('don’t count anything after a gap, or a closed case with something missing', () => {
    const { face, coat } = NIBS;
    expect(readFiles(writeFiles({ open: { number: 1, telling: 0, drawings: { face, coat }, free: false }, closed: [full(1, { face } as typeof NIBS)] }))).toEqual({ open: { number: 1, telling: 0, drawings: { face }, free: false }, closed: [] });
  });
  it('keep the last few cases, and fewer if they’re enormous', () => {
    expect(readFiles(writeFiles({ open: null, closed: Array.from({ length: 9 }, (_, i) => full(i + 1)) })).closed.map(({ number }) => number)).toEqual([4, 5, 6, 7, 8, 9]);
    const huge: Drawing = [{ colour: 0, width: 0, points: Array.from({ length: 8000 }, (_, i) => (i * 7) % 1000) }];
    const heavy = Object.fromEntries(KINDS.map((kind) => [kind, huge])) as unknown as typeof NIBS;
    const text = writeFiles({ open: null, closed: Array.from({ length: MOST_CASES }, (_, i) => full(i + 1, heavy)) });
    expect(text.length).toBeLessThan(450_000);
    expect(readFiles(text).closed.at(-1)!.number).toBe(MOST_CASES);
  });
  it('number each case after the last, and have it told another way', () => {
    expect(newCase(NOTHING)).toEqual({ number: 1, telling: 0, drawings: {}, free: false });
    expect(newCase({ open: null, closed: [full(3)] })).toMatchObject({ number: 4, telling: 3 % TELLINGS });
    expect(casesSoFar({ open: full(5), closed: [] })).toBe(4);
  });
  it('close a case, without losing one from another tab', () => {
    const [files, closed] = close({ open: full(2), closed: [full(1)] }, full(2));
    expect(files).toEqual({ open: null, closed: [full(1), full(2)] });
    expect(closed.number).toBe(2);
    expect(close(files, full(2))[0].closed).toHaveLength(2);
    const [both, other] = close(files, full(2, { ...NIBS, wish: NIBS.boot }));
    expect(other.number).toBe(3);
    expect(both.closed.map(({ number }) => number)).toEqual([1, 2, 3]);
  });
  it('know who’s next', () => {
    expect(next({ ...full(1), drawings: {} })).toBe('face');
    expect(next({ ...full(1), drawings: { face: NIBS.face } })).toBe('hand');
    expect(next(full(1))).toBeNull();
  });
});

describe('the witnesses', () => {
  it('each tell it every way, and the last page only once', () => {
    expect(STATEMENTS.map(({ kind }) => kind)).toEqual(KINDS);
    for (const { kind, tellings } of STATEMENTS) {
      expect(tellings).toHaveLength(kind === 'wish' ? 1 : TELLINGS);
      for (const telling of tellings) expect(telling).toHaveLength(4);
    }
    for (const kind of EVIDENCE) expect(CUTAWAYS[kind as keyof typeof CUTAWAYS]).toHaveLength(2);
  });
  it('have something to say about anything at all', () => {
    const drawings: Drawing[] = [
      ...Object.values(NIBS),
      [{ colour: 0, width: 0, points: [500, 500, 510, 510] }],
      [{ colour: 9, width: 2, points: [100, 100, 900, 900] }, { colour: 9, width: 2, points: [900, 100, 100, 900] }],
      [{ colour: 5, width: 1, points: [20, 500, 980, 500] }, { colour: 5, width: 1, points: [20, 540, 980, 540] }],
      [{ colour: 5, width: 1, points: [500, 20, 500, 980] }, { colour: 5, width: 1, points: [540, 20, 540, 980] }],
    ];
    for (const kind of EVIDENCE) for (const drawing of drawings) expect(remark(kind, look(drawing)!)).toMatch(/[.?!]$/);
  });
  it('notice what’s in front of them', () => {
    const green = look([0, 1, 2, 3].map((i) => ({ colour: 4, width: 2, points: [200, 200 + i * 150, 800, 200 + i * 150] })))!;
    expect(remark('face', green)).toContain('green');
    expect(remark('face', look([{ colour: 1, width: 1, points: [200, 200, 800, 700] }])!)).toContain('One line');
  });
});

it('the tune is eight bars long', () => expect(TUNE.reduce((sum, [, beats]) => sum + beats, 0)).toBe(32));
