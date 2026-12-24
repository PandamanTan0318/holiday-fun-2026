import { boat, type Gate, type Start, type Step, truck, type Target } from './drive';
import { LAP, RAILS, surface, along } from './land';
import { ARCH, BARN, BRIDGE, type House, houses, pads, SCHOOL, spans, type Town } from './places';
import type { LessonId } from './syllabus';

export interface Lesson {
  readonly start: Start;
  readonly steps: readonly Step[];
  /** Where the night mail sets off from. */
  readonly train: number;
  /** Seconds until sunrise, if that matters. */
  readonly limit?: number;
}

/** Points to go through, each so high over whatever is there. The wreaths face along the way. */
export function wreaths(points: readonly (readonly [x: number, over: number, z: number])[]): Gate[] {
  return points.map(([x, over, z], i) => {
    const [ax, , az] = points[Math.max(0, i - 1)]!;
    const [bx, , bz] = points[Math.min(points.length - 1, i + 1)]!;
    return { x, y: surface(x, z) + over, z, heading: Math.atan2(bx - ax, az - bz) };
  });
}
export const chimney = ({ id, who, pot }: House): Target => ({ id, name: who, at: () => pot });
const some = (town: Town, nths: readonly number[]): Target[] => nths.map((n) => chimney(houses.find(({ id }) => id === `${town}-${n}`)!));

/** The gaps under the railway that are nearest to the river, going downstream. */
const under = (z: number): { x: number; y: number; z: number; heading: number } => {
  const near = spans.filter((span) => Math.abs(span.z - z) < 70 && span.x > 150 && span.x < 290);
  // Halfway between two legs, over the lowest ground.
  const legs = near.map((span, i) => ({ span, i })).filter(({ span }) => span.leg);
  let best = near[0]!;
  let low = Infinity;
  legs.slice(1).forEach(({ i }, n) => {
    const middle = near[Math.round((i + legs[n]!.i) / 2)]!;
    const ground = surface(middle.x, middle.z);
    const off = Math.abs(middle.x - 215);
    if (ground + off * 0.02 < low) {
      low = ground + off * 0.02;
      best = middle;
    }
  });
  return { x: best.x, y: Math.max(surface(best.x, best.z) + 4.5, RAILS - 8), z: best.z, heading: best.heading + Math.PI / 2 };
};
export const ARCHES = [under(-65), under(330)] as const;
const facing = (gate: { x: number; y: number; z: number; heading: number }, way: number): Gate => {
  // Through it from the side we are coming from.
  const turned = Math.cos(gate.heading - way) < 0 ? gate.heading + Math.PI : gate.heading;
  return { ...gate, heading: turned };
};
const off = ({ x, y, z, heading }: Gate, paces: number, up = 0): Gate => ({ x: x + Math.sin(heading) * paces, y: y + up, z: z - Math.cos(heading) * paces, heading });

const field: Start = { x: SCHOOL.x, y: SCHOOL.floor + 1, z: SCHOOL.z + 12, heading: 0 };

function moving(): Lesson {
  return {
    train: 0,
    start: field,
    steps: [
      {
        kind: 'gates',
        gates: wreaths([
          [-60, 12, 170], [-104, 17, 128], [-138, 22, 70], [-142, 24, 0], [-124, 26, -72], [-64, 28, -128], [20, 24, -138], [96, 18, -112],
          [148, 28, -48], [150, 40, 30], [112, 46, 96], [50, 34, 142], [-6, 28, 176],
        ]),
      },
    ],
  };
}

function low(): Lesson {
  const barn = { x: BARN.x, y: BARN.floor + 6, z: BARN.z, heading: 0 };
  const bridge = { x: BRIDGE.x, y: 7, z: BRIDGE.z, heading: 0 };
  const arch = { x: ARCH.x, y: ARCH.floor + 7.5, z: ARCH.z, heading: Math.PI / 2 };
  const north = facing(ARCHES[0], 0);
  const south = facing(ARCHES[1], 0);
  return {
    train: LAP * 0.6,
    start: { x: BARN.x, y: BARN.floor + 8, z: BARN.z + 66, heading: 0 },
    steps: [
      { kind: 'gates', gates: [barn], say: 'Straight through the barn. Both doors are open. I checked one of them.' },
      {
        kind: 'gates',
        gates: [...wreaths([[24, 22, 128], [92, 26, 128], [150, 22, 190], [182, 24, 270], [222, 24, 372]]), off(south, -42, 4), south, off(south, 50, 1), ...wreaths([[232, 8, 190]]), bridge, ...wreaths([[213, 8, 10]]), off(north, -34, 1), north, ...wreaths([[207, 13, -102]])],
        say: 'Now the river. If you can see the sky, you’re too high.',
      },
      { kind: 'gates', gates: [...wreaths([[225, 20, -168]]), off(arch, -36, 1), arch, off(arch, 26, 14)], say: 'Last one. The town arch. They’ve only just mended it.' },
    ],
  };
}

function test(): Lesson {
  const arch = { x: ARCH.x, y: ARCH.floor + 7.5, z: ARCH.z, heading: Math.PI / 2 };
  return {
    limit: 360,
    train: LAP * 0.12,
    start: field,
    steps: [
      { kind: 'gates', gates: wreaths([[-60, 14, 160], [-34, 30, 96]]), say: 'This is the test, so I’m not allowed to help. Move off when you’re ready.' },
      { kind: 'drops', targets: some('village', [1, 4, 8, 11, 14]), say: 'Five in the village, please.' },
      { kind: 'gates', gates: [...wreaths([[200, 26, -120]]), off(arch, -40, 1), arch], say: 'Into town by the arch.' },
      { kind: 'drops', targets: some('town', [2, 5, 9, 12, 15]), say: 'Five in town.' },
      { kind: 'park', pad: pads.store, say: 'Park on Bauble & Sons.' },
      { kind: 'drops', targets: [truck(2, LAP * 0.12), truck(3, LAP * 0.12)], say: 'Two for the night mail, wherever it’s got to.' },
      { kind: 'drops', targets: some('harbour', [2, 5, 8]), say: 'Three at the harbour.' },
      { kind: 'park', pad: pads.school, say: 'And home. In the field, by the L.' },
    ],
  };
}

const MAKERS: Record<LessonId, () => Lesson> = {
  off: moving,
  drops: () => ({ train: 200, start: { ...field, y: SCHOOL.floor + 1 }, steps: [{ kind: 'drops', targets: some('village', [0, 2, 3, 5, 7, 10, 12, 15]) }] }),
  low,
  moving: () => ({
    train: LAP * 0.78,
    start: { ...along(LAP * 0.78 - 130), y: 40 },
    steps: [
      { kind: 'drops', targets: [1, 2, 3, 4].map((n) => truck(n, LAP * 0.78)), say: 'That’s the night mail. Four open trucks, one parcel each. Get behind it and stay there.' },
      { kind: 'drops', targets: [0, 1, 2].map(boat), say: 'Now three boats. They go round and round. Nobody’s told them.' },
    ],
  }),
  fog: () => ({ train: LAP * 0.3, start: { x: -120, y: 34, z: 380, heading: Math.PI / 2 }, steps: [{ kind: 'drops', targets: some('harbour', [0, 2, 4, 5, 7, 8, 10]) }] }),
  park: () => ({
    train: LAP * 0.4,
    start: { x: -20, y: 46, z: 340, heading: 1.9 },
    steps: [
      { kind: 'park', pad: pads.market, say: 'The fish market. Whoa, drift down onto the flat bit, and stop.' },
      { kind: 'park', pad: pads.store, say: 'Bauble & Sons, in town. Customer parking.' },
      { kind: 'park', pad: pads.school, say: 'And back to the school. It’s a field. You can’t miss.' },
    ],
  }),
  test,
};
export const lesson = (id: LessonId): Lesson => MAKERS[id]();
/** No lesson: every chimney there is, and nobody counting. */
export const outing = (): Lesson => ({ train: LAP * 0.45, start: field, steps: [{ kind: 'drops', targets: houses.map(chimney) }] });
