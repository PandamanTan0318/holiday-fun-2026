import { PALETTE, skyAt } from '../../src/render/palette';
import { drawPanda, type Pose } from '../../src/render/panda';
import { drawCrowd, drawGrowth, drawHills, drawPeaks, drawSky } from '../../src/render/scenery';
import { ellipse } from '../../src/render/shapes';
import { drawSnowball } from '../../src/render/snowball';
import { SIZE, type Pen, type Scene } from './scene';

const SLOPE = 0.15;
const PANDA_X = 196;
const PANDA_SIZE = 56;
const DIZZY_SECONDS = 2.4;

/**
 * The panda's mountain, painted with the game's own drawing code. The panda
 * waves until someone comes near, then sets off in a growing snowball.
 */
export class Mountain implements Scene {
  private time = 0;
  private scroll = 700;
  /** Size of the snowball, from 0 for none to 1. */
  private ball = 0;
  private roll = 0;
  private dizzy = 0;

  ground(x: number): number {
    return 292 + (x - SIZE / 2) * SLOPE;
  }

  advance(seconds: number, lively: boolean): void {
    this.time += seconds;
    this.dizzy = Math.max(0, this.dizzy - seconds);
    const rolling = lively && this.dizzy === 0;
    this.ball = rolling ? Math.min(1, this.ball + seconds * 0.4) : Math.max(0, this.ball - seconds * 5);
    const speed = this.ball > 0 ? 120 + this.ball * 190 : 0;
    this.scroll += speed * 0.3 * seconds;
    this.roll += (speed / this.radius) * seconds;
  }

  jolt(): void {
    this.dizzy = DIZZY_SECONDS;
  }

  private get radius(): number {
    return PANDA_SIZE + 8 + this.ball * 34;
  }

  draw(pen: Pen): void {
    const view = { width: SIZE, height: SIZE };
    pen.save();
    // Wider than the glass, which brings the moon in from the edge.
    pen.translate(-90, 0);
    drawSky(pen, { width: 510, height: 460 }, skyAt(0), this.time);
    pen.restore();
    drawPeaks(pen, view, 236, this.scroll * 0.4);
    drawHills(pen, view, PALETTE.nearHills, 292, this.scroll);
    drawGrowth(pen, view, 292, this.scroll);
    drawCrowd(pen, view, 292, this.scroll, this.ball, this.time);

    const snow = pen.createLinearGradient(0, 260, 0, SIZE);
    snow.addColorStop(0, PALETTE.snow);
    snow.addColorStop(1, '#b7c9e8');
    pen.fillStyle = snow;
    pen.beginPath();
    pen.moveTo(0, this.ground(0));
    pen.lineTo(SIZE, this.ground(SIZE));
    pen.lineTo(SIZE, SIZE);
    pen.lineTo(0, SIZE);
    pen.fill();

    const rolling = this.ball > 0;
    const foot = this.ground(PANDA_X) + 6;
    ellipse(pen, 'rgb(127 155 208 / 45%)', PANDA_X, foot + 2, (rolling ? this.radius : PANDA_SIZE) * 0.95, 9, SLOPE);
    pen.save();
    if (rolling) {
      pen.translate(PANDA_X, foot - this.radius);
      drawSnowball(pen, this.radius, this.roll, 0);
      pen.rotate(this.roll);
      drawPanda(pen, PANDA_SIZE * 0.72, { pose: 'tucked', joy: 0.3 + this.ball * 0.7, time: this.time });
    } else {
      pen.translate(PANDA_X, foot - PANDA_SIZE * 1.18);
      const pose: Pose = this.dizzy > 0 ? 'dizzy' : 'waving';
      if (this.dizzy > 0) pen.rotate(Math.sin(this.time * 7) * 0.1 * Math.min(1, this.dizzy));
      drawPanda(pen, PANDA_SIZE, { pose, joy: 0.5, time: this.time });
    }
    pen.restore();
  }
}
