import type { Vec } from './geometry';

/** The course is this big, with the tee on the left. Upright screens turn it on its side. */
export const WIDTH = 160;
export const HEIGHT = 100;

export type Shape = readonly Vec[];

/** One hole: its kerbs, what lies on the ground, and who is standing about. */
export interface Hole {
  /** The day of Christmas. The thirteenth is the clubhouse. */
  readonly day: number;
  readonly name: string;
  /** The line of the song. */
  readonly verse: string;
  readonly hint: string;
  readonly par: number;
  readonly tee: Vec;
  readonly cup: Vec;
  /** How far from the middle of the cup the ball still drops, if it is not the usual. */
  readonly mouth?: number;
  /** The kerb all the way round. */
  readonly edge: Shape;
  /** Kerbs across the green. */
  readonly kerbs?: readonly Shape[];
  readonly water?: readonly Shape[];
  /** Dry ways over the water. */
  readonly bridges?: readonly Shape[];
  readonly ice?: readonly Shape[];
  /** Deep snow, which stops a ball soon. */
  readonly drifts?: readonly Shape[];
  /** The green falls away towards the middle of these. */
  readonly bowls?: readonly { readonly at: Vec; readonly reach: number; readonly pull: number }[];
  readonly ramps?: readonly Ramp[];
  readonly tree?: Vec;
  readonly turtles?: readonly { readonly from: Vec; readonly to: Vec; readonly speed: number }[];
  readonly hens?: readonly Hen[];
  readonly birds?: readonly { readonly at: Vec; readonly facing: number }[];
  readonly rings?: readonly { readonly at: Vec; readonly facing: number }[];
  readonly geese?: readonly Goose[];
  readonly swans?: Swans;
  readonly cows?: readonly Vec[];
  readonly dances?: readonly Dance[];
  readonly lords?: readonly { readonly at: Vec; readonly late: number }[];
  /** Pipes by their ends. `to` is the end it comes out of. */
  readonly pipes?: readonly { readonly at: Vec; readonly facing: number; readonly to: number }[];
  readonly drums?: readonly Vec[];
}

export interface Ramp {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

export interface Hen {
  readonly at: Vec;
  /** Where she puts a ball that stops beside her. */
  readonly to: Vec;
  /** How fast it should still be going when it gets there. */
  readonly pace: number;
}

export interface Goose {
  readonly at: Vec;
  /** Where her eggs roll to. */
  readonly to: Vec;
  readonly every: number;
  readonly late: number;
  readonly speed: number;
}

export interface Swans {
  readonly lap: Shape;
  readonly count: number;
  readonly speed: number;
  /** Where on the lap, from 0 to 1, a passenger gets off. */
  readonly stop: number;
  readonly shore: Vec;
}

export interface Dance {
  readonly at: Vec;
  readonly reach: number;
  readonly count: number;
  /** Turns a second. */
  readonly speed: number;
}
