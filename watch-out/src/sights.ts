import { ground } from './land';
import type { SightId } from './syllabus';

interface Place {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly heading: number;
}
const on = (x: number, z: number, up = 0, heading = 0): Place => ({ x, y: Math.max(0, ground(x, z)) + up, z, heading });
const still = (place: Place) => (): Place => place;

/** Where each sight is, at any time. */
export const WHERE: Readonly<Record<SightId, (time: number) => Place>> = {
  // Round and round the village, on a bicycle.
  santa: (time) => {
    const a = 2.4 + time * 0.035;
    return on(Math.sin(a) * 136, -Math.cos(a) * 136, 0, a + Math.PI / 2);
  },
  pupil: still(on(-235, -20)),
  yeti: still(on(-300, -290, 0, 2.4)),
  whale: (time) => ({ x: -190 + Math.sin(time * 0.05) * 26, y: Math.sin(time * 0.6) * 1.2, z: 640, heading: 1.2 }),
  balloon: (time) => ({ x: 70 + Math.sin(time * 0.04) * 30, y: 104 + Math.sin(time * 0.3) * 3, z: -330 + Math.cos(time * 0.04) * 24, heading: time * 0.05 }),
  saucer: (time) => on(-425, -60, 24 + Math.sin(time * 1.4) * 1.2, time * 0.8),
  picnic: (time) => ({ x: -290, y: 0.6 + Math.sin(time * 0.8) * 0.25, z: 560, heading: 0.4 }),
  skaters: still(on(-340, 170)),
  henge: still(on(-490, 290)),
  cat: still(on(405, -140, 63)),
};
/** Kept free of trees: where, and how much. */
export const CLEAR: readonly (readonly [x: number, z: number, room: number])[] = [[-425, -60, 30], [-235, -20, 12], [-300, -290, 16], [-490, 290, 34]];
/** From how far away it counts as seen. */
export const SEEN = 62;
