import { DAPPLE, goat, goose, house, person, smokestack, tree } from '../../lost-in-translation/src/cuts';
import { BLUE, cut, flower, LEAF, ORANGE, paint, PINK, PLUM, put, RED, round, SHADE, SKY, WHITE, YELLOW, type Art } from '../../lost-in-translation/src/paper';
import { SIZE, type Pen, type Scene } from './scene';

const BACK: readonly Art[] = [
  cut(BLUE, `M0 0H${SIZE}V${SIZE}H0z`),
  cut(YELLOW, round(96, 96, 28)),
  cut(ORANGE, round(96, 96, 17)),
  cut(SKY, `M0 250Q110 180 220 236Q320 190 ${SIZE} 220V${SIZE}H0z`),
  put(tree(), 66, 268, { size: 0.72 }),
  put(tree(LEAF), 122, 250, { size: 0.5 }),
  put([put(smokestack(), 34, -112, { size: 0.9 }), ...house(PLUM, PINK)], 312, 262, { size: 0.95 }),
  put(house(RED, YELLOW), 204, 252, { size: 0.62 }),
  cut(SHADE, `M0 296Q120 268 220 296Q320 280 ${SIZE} 290V${SIZE}H0z`),
  ...[80, 170, 260, 340].flatMap((x, i) => flower(x, 372 + (i % 2) * 8, 10, BLUE, WHITE, 8)),
];
/** What they’re saying is nobody’s business until you’ve been. */
const SAYING: readonly Art[] = [cut(WHITE, 'M-62 -34Q-62 -46 -50 -46H50Q62 -46 62 -34V-6Q62 6 50 6H8L-10 30L-14 6H-50Q-62 6 -62 -6z')];
const BLOOMS = [PINK, YELLOW, RED] as const;

/** A child, two goats and a goose, all trying to tell you something. */
export class LostInTranslation implements Scene {
  private time = 0;
  private startled = 0;

  ground(x: number): number {
    return 306 + Math.sin(x / 60) * 6;
  }
  advance(seconds: number, lively: boolean): void {
    this.time += seconds * (lively ? 1.8 : 0.8);
    this.startled = Math.max(0, this.startled - seconds);
  }
  jolt(): void {
    this.startled = 1.2;
  }
  draw(pen: Pen): void {
    const { time, startled } = this;
    const hop = (late: number): number => -Math.abs(Math.sin(time * 5 + late)) * (3 + startled * 34);
    paint(pen, BACK);
    paint(pen, [
      put(goat(DAPPLE[1]), 140, 322 + hop(0.5), { way: -1, size: 0.95 }),
      put(goose(BLUE), 318, 344 + hop(2), { size: 0.86, way: -1, turn: Math.sin(time * 2) * 3 }),
      put(person('child', 'up'), 218, 344 + hop(0), { turn: Math.sin(time * 3) * 2.5 }),
      put(goat(DAPPLE[0]), 94, 362 + hop(1.3)),
    ]);
    const words = Math.floor(time * 2) % 5;
    if (!words) return;
    paint(pen, [put([...SAYING, ...BLOOMS.slice(0, words).flatMap((petals, i) => flower(-36 + i * 36, -20, 14, petals, petals === YELLOW ? RED : YELLOW, 6))], 232, 176)]);
  }
}
