import { describe, expect, it } from 'vitest';
import { Layout, square, SQUARES } from '../../tinsel-line/src/layout';
import { dice, surprise } from '../../tinsel-line/src/surprise';
import { along, stepLength, Train, type News, type Step } from '../../tinsel-line/src/train';

function lay(...way: [number, number][]): Layout {
  const layout = new Layout();
  way.forEach(([x, z], i) => i > 0 && layout.connect(square(...way[i - 1]!), square(x, z)));
  return layout;
}
const RING: [number, number][] = [
  [5, 4], [6, 4], [7, 4], [8, 4], [9, 4], [9, 5], [9, 6], [9, 7], [8, 7], [7, 7], [6, 7], [5, 7], [5, 6], [5, 5], [5, 4],
];

function put(layout: Layout, wagons = 3): Train {
  const train = new Train(() => layout, dice(1));
  train.wanted = wagons;
  train.relay();
  return train;
}

function run(train: Train, seconds: number, each: () => void = () => undefined): News[] {
  const news: News[] = [];
  for (let i = 0; i < seconds * 30; i++) {
    news.push(...train.advance(1 / 30));
    each();
  }
  return news;
}

describe('the way a train goes', () => {
  it('leaves a square where the next begins, facing the same way', () => {
    const steps: Step[] = [
      { at: square(5, 5), from: 3, to: 1 }, { at: square(6, 5), from: 3, to: 2 }, { at: square(6, 6), from: 0, to: 3 }, { at: square(5, 6), from: 1, to: null },
    ];
    for (let i = 1; i < steps.length; i++) {
      const end = along(steps[i - 1]!, stepLength(steps[i - 1]!));
      const start = along(steps[i]!, 0);
      for (const part of ['x', 'z', 'dx', 'dz'] as const) expect(start[part], `${part} of ${i}`).toBeCloseTo(end[part]);
    }
  });
});

describe('the train', () => {
  it('goes round a loop without a jump', () => {
    const train = put(lay(...RING));
    expect(train.wagons).toBe(3);
    const seen = new Set<number | null>();
    let last = train.spot(0);
    run(train, 30, () => {
      const spot = train.spot(0);
      expect(Math.hypot(spot.x - last.x, spot.z - last.z)).toBeLessThan(0.05);
      last = spot;
      seen.add(train.square);
    });
    expect(seen.size).toBe(14);
  });

  it('turns back at the end of the line, engine last, without a jump', () => {
    const train = put(lay([4, 5], [5, 5], [6, 5], [7, 5], [8, 5], [9, 5]), 2);
    let last = [0, 1, 2].map((i) => train.spot(i));
    const news = run(train, 40, () => {
      const now = [0, 1, 2].map((i) => train.spot(i));
      now.forEach((spot, i) => expect(Math.hypot(spot.x - last[i]!.x, spot.z - last[i]!.z)).toBeLessThan(0.06));
      // It never turns round on the spot.
      now.forEach((spot, i) => expect(spot.dx).toBeCloseTo(last[i]!.dx));
      last = now;
      for (const spot of now) expect(spot.x).toBeGreaterThan(4);
    });
    expect(news.filter(({ kind }) => kind === 'buffers').length).toBeGreaterThan(5);
  });

  it('brings as many wagons as there is room for, and stays away from track that is too short', () => {
    expect(put(lay([5, 5], [6, 5]), 5).wagons).toBe(0);
    expect(put(lay([5, 5], [6, 5], [7, 5]), 5).wagons).toBeLessThan(5);
    expect(put(new Layout()).running).toBe(false);
  });

  it('keeps going when track far away changes, and moves when its own is lifted', () => {
    const layout = lay(...RING);
    const train = put(layout);
    run(train, 5);
    const spot = train.spot(0);
    layout.connect(square(0, 8), square(1, 8));
    train.relay();
    expect(train.spot(0)).toEqual(spot);
    train.wanted = 5;
    train.relay();
    expect(train.wagons).toBe(5);
    layout.clear(train.square!);
    train.relay();
    expect(train.running).toBe(true);
    run(train, 20);
  });

  it('changes the points behind it', () => {
    const layout = lay(...RING);
    for (const z of [4, 5, 6]) layout.connect(square(7, z), square(7, z + 1));
    const train = put(layout);
    const news = run(train, 60);
    expect(news.filter(({ kind }) => kind === 'points').length).toBeGreaterThan(3);
  });

  it.each([0, 3])('carries whoever sits behind it smoothly, with %i wagons', (wagons) => {
    const bent = lay([4, 3], [5, 3], [6, 3], [6, 4], [6, 5], [7, 5], [8, 5], [9, 5], [9, 6]);
    for (const layout of [lay(...RING), bent, surprise(dice(13))]) {
      const train = put(layout, wagons);
      let turned = train.reversed;
      const seat = () => train.spot(0, train.reversed ? 1.2 : -1.2);
      let last = seat();
      run(train, 60, () => {
        const now = seat();
        if (train.reversed === turned) expect(Math.hypot(now.x - last.x, now.z - last.z)).toBeLessThan(0.12);
        turned = train.reversed;
        last = now;
      });
    }
  });

  it('goes on where the line was carried on behind it', () => {
    const layout = lay([4, 5], [5, 5], [6, 5], [7, 5], [8, 5]);
    const train = put(layout, 2);
    layout.connect(square(4, 5), square(3, 5));
    layout.connect(square(3, 5), square(2, 5));
    train.relay();
    let least = 9;
    run(train, 30, () => (least = Math.min(least, train.spot(2).x)));
    expect(least).toBeLessThan(3.5);
  });

  it('stands still at speed 0', () => {
    const train = put(lay(...RING));
    train.speed = 0;
    const before = train.spot(0);
    run(train, 3);
    expect(train.spot(0)).toEqual(before);
  });

  it('takes toys from one station to the next', () => {
    const layout = lay(...RING);
    layout.place(square(7, 3), 'station');
    layout.place(square(7, 8), 'station');
    const train = put(layout);
    const news = run(train, 60);
    const count = (kind: string) => news.filter((item) => item.kind === kind).length;
    expect(count('board')).toBeGreaterThan(4);
    expect(count('alight')).toBe(train.carried);
    expect(train.carried).toBeGreaterThan(4);
    expect(count('stop') - count('go')).toBeLessThanOrEqual(1);
  });

  it('never gets lost on any made-up layout, at any speed', () => {
    for (let seed = 0; seed < 60; seed++) {
      const layout = surprise(dice(seed));
      const train = put(layout, 5);
      expect(train.wagons).toBe(5);
      train.speed = seed % 2 ? 1 : 2;
      let last = train.spot(0);
      run(train, 120, () => {
        const spot = train.spot(0);
        expect(Math.hypot(spot.x - last.x, spot.z - last.z)).toBeLessThan(0.08);
        expect(train.square! < SQUARES && layout.hasTrack(train.square!)).toBe(true);
        last = spot;
      });
      expect(train.carried).toBeGreaterThan(0);
    }
  });
});
