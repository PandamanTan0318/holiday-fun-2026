import type { Pen } from './crayon';
import { cutOut, fit, put, type Cutout } from './cutouts';
import type { Drawings } from './store';
import { EVIDENCE, type Kind } from './statements';
import { CRAYONS } from './strokes';

export type Cast = Readonly<Partial<Record<Kind, Cutout>>>;

export function castOf(drawings: Drawings, most = 520, takes?: number, kinds: readonly Kind[] = [...EVIDENCE, 'wish']): Cast {
  const cast: Partial<Record<Kind, Cutout>> = {};
  for (const kind of kinds) {
    const cut = drawings[kind] && cutOut(drawings[kind], most, takes);
    if (cut) cast[kind] = cut;
  }
  return cast;
}

export interface Pose {
  readonly time: number;
  /** 0 is standing still, 1 is a full stride. */
  readonly walk?: number;
  /** 0 is by his side, 1 is a wave. */
  readonly wave?: number;
  /** Boots both pointing the way he’s going, and not one each way. */
  readonly sideways?: boolean;
  /** Only down to the waist, for sitting in things. */
  readonly sitting?: boolean;
}

const PAPER = '#f7f1e3';
/** Every part’s most, when he’s one tall. Whatever shape they’ve been drawn, they get no bigger. */
const MOST = { face: [0.46, 0.4], coat: [0.62, 0.46], boot: [0.23, 0.17], hand: [0.16, 0.17] } as const;

/** Him, standing on the pen’s origin. He’s only got what’s been drawn. */
export function drawMan(pen: Pen, cast: Cast, tall: number, { time, walk = 0, wave = 0, sideways = false, sitting = false }: Pose): void {
  const { face, coat, boot, hand } = cast;
  const size = (kind: keyof typeof MOST, cut: Cutout): number => fit(cut, MOST[kind][0] * tall, MOST[kind][1] * tall);
  const stride = Math.sin(time * 7) * walk;
  const bounce = -Math.abs(Math.cos(time * 7)) * walk * 0.025 * tall - Math.sin(time * 2.1) * 0.004 * tall;
  const bootSize = boot ? size('boot', boot) : 0;
  const bootHigh = boot ? boot.h * bootSize : 0.02 * tall;

  if (boot && !sitting) {
    for (const side of [-1, 1]) {
      pen.save();
      pen.translate(side * 0.11 * tall + (sideways ? stride * side * 0.11 * tall : 0), -Math.max(0, stride * side) * 0.05 * tall);
      if (!sideways) pen.scale(side, 1);
      pen.rotate(sideways ? stride * side * 0.22 : 0.05);
      put(pen, boot, time + side, bootSize, 0.5, 1);
      pen.restore();
    }
  }
  const coatSize = coat ? size('coat', coat) : 0;
  const [coatWide, coatHigh] = coat ? [coat.w * coatSize, coat.h * coatSize] : [0.3 * tall, 0.36 * tall];
  const hem = sitting ? 0 : -bootHigh * 0.72;
  pen.save();
  pen.translate(0, hem + bounce);
  pen.rotate(stride * 0.03 + Math.sin(time * 1.3) * 0.012);
  if (coat) put(pen, coat, time, coatSize, 0.5, 1);
  const shoulder = -coatHigh * 0.8;
  if (coat || hand) {
    const sleeve = coat ? CRAYONS[coat.look.main]!.hex : '#2b2624';
    for (const side of [-1, 1]) {
      const swing = side * stride * 0.5 + Math.sin(time * 1.7 + side) * 0.04;
      const up = side > 0 ? wave : 0;
      // Down by the side is 0.35 out from straight down. All the way up is over his head.
      const turn = 0.35 + up * 2.1 + (up ? Math.sin(time * 8) * 0.22 * up : swing);
      const reach = 0.25 * tall;
      const [fromX, fromY] = [side * Math.min(coatWide * 0.4, 0.22 * tall), shoulder];
      const [toX, toY] = [fromX + side * Math.sin(turn) * reach, fromY + Math.cos(turn) * reach];
      const [elbowX, elbowY] = [(fromX + toX) / 2 + side * 0.03 * tall, (fromY + toY) / 2 + 0.03 * tall];
      pen.lineCap = 'round';
      for (const [colour, width] of [[PAPER, 0.092], [sleeve, 0.07]] as const) {
        pen.strokeStyle = colour;
        pen.lineWidth = width * tall;
        pen.beginPath();
        pen.moveTo(fromX, fromY);
        pen.quadraticCurveTo(elbowX, elbowY, toX, toY);
        pen.stroke();
      }
      if (!hand) continue;
      pen.save();
      pen.translate(toX, toY);
      pen.scale(side, 1);
      // Drawn with the fingers up.
      pen.rotate(Math.PI - turn);
      put(pen, hand, time + side * 0.4, size('hand', hand), 0.5, 0.86);
      pen.restore();
    }
  }
  if (face) {
    pen.translate(0, -coatHigh * 0.93);
    pen.rotate(Math.sin(time * 1.9) * 0.035 - stride * 0.04);
    put(pen, face, time + 0.3, size('face', face), 0.5, 1);
  }
  pen.restore();
}
/** The vehicle, him in it, and as many of the eight as there’s room for, all going right. The origin’s under the vehicle. */
export function drawTeam(pen: Pen, cast: Cast, size: number, time: number, pairs = 4): void {
  const { ride, beast } = cast;
  const rideSize = ride ? fit(ride, size, size * 0.8) : 0;
  const [rideWide, rideHigh] = ride ? [ride.w * rideSize, ride.h * rideSize] : [0, 0];
  const beastSize = beast ? fit(beast, size * 0.5, size * 0.56) : 0;
  const bob = (i: number): number => Math.sin(time * 5 + i * 1.1) * size * 0.025;
  const spot = (pair: number, far: number): [number, number] => [rideWide / 2 + size * (0.4 + pair * 0.44 + far * 0.12), -rideHigh * 0.12 - far * size * 0.13 - pair * size * 0.05 + bob(pair * 2 + far)];

  if (beast) {
    pen.strokeStyle = '#d9b45a';
    pen.lineWidth = size * 0.012;
    for (const far of [1, 0]) {
      pen.beginPath();
      pen.moveTo(rideWide * 0.3, -rideHigh * 0.45);
      for (let pair = 0; pair < pairs; pair++) {
        const [x, y] = spot(pair, far);
        pen.lineTo(x, y - size * 0.16);
      }
      pen.stroke();
    }
    for (const far of [1, 0]) {
      for (let pair = pairs - 1; pair >= 0; pair--) {
        const [x, y] = spot(pair, far);
        pen.save();
        pen.translate(x, y);
        pen.rotate(Math.sin(time * 5 + pair * 1.1 + far + 1) * 0.07);
        put(pen, beast, time + pair * 0.31 + far * 0.17, beastSize, 0.5, 0.9);
        pen.restore();
      }
    }
  }
  pen.save();
  pen.translate(0, bob(-1));
  pen.rotate(Math.sin(time * 5 - 1) * 0.02);
  pen.save();
  pen.translate(-rideWide * 0.02, -rideHigh * 0.42);
  drawMan(pen, cast, size * 0.92, { time, wave: 1, sitting: true });
  pen.restore();
  if (ride) put(pen, ride, time, rideSize, 0.5, 1);
  pen.restore();
}
