import { hen, partridge, pine, watcher } from '../../par-three/src/figures';
import { SIZE, type Pen, type Scene } from './scene';

const GROUND = 330;
const CUP = 262;
const TAU = Math.PI * 2;
/** Seconds from one putt to the next, and how long the ball rolls. */
const EVERY = 4.2;
const ROLL = 1.5;

/** The last green, where the ball always drops when somebody is watching. */
export class ParThree implements Scene {
  private time = 0;
  private putt = 0;
  private watched = 0;
  private fright = 0;

  ground(): number {
    return GROUND + 34;
  }

  advance(seconds: number, lively: boolean): void {
    this.time += seconds;
    this.putt = (this.putt + seconds * (lively ? 1.5 : 0.8)) % EVERY;
    this.watched += ((lively ? 1 : 0) - this.watched) * (1 - Math.exp(-5 * seconds));
    this.fright = Math.max(0, this.fright - seconds * 0.8);
  }

  jolt(): void {
    this.fright = 1;
  }

  draw(pen: Pen): void {
    const sky = pen.createLinearGradient(0, 0, 0, GROUND);
    sky.addColorStop(0, '#8fc7dc');
    sky.addColorStop(1, '#fbe3d2');
    pen.fillStyle = sky;
    pen.fillRect(0, 0, SIZE, SIZE);
    pen.fillStyle = '#f7f5f0';
    pen.beginPath();
    pen.moveTo(0, 250);
    pen.quadraticCurveTo(110, 205, 230, 246);
    pen.quadraticCurveTo(330, 270, SIZE, 226);
    pen.lineTo(SIZE, SIZE);
    pen.lineTo(0, SIZE);
    pen.fill();
    const stand = (x: number, y: number, size: number, draw: () => void): void => {
      pen.save();
      pen.translate(x, y);
      pen.scale(size, size);
      draw();
      pen.restore();
    };
    for (const [x, y, size] of [[52, 254, 6], [104, 246, 4.6], [352, 252, 5.6], [310, 256, 4]] as const) stand(x, y, size, () => pine(pen, 1, x));

    pen.fillStyle = '#3c9c7c';
    pen.beginPath();
    pen.ellipse(SIZE / 2, GROUND + 20, 230, 74, 0, 0, TAU);
    pen.fill();
    pen.save();
    pen.clip();
    pen.fillStyle = '#47aa88';
    for (let x = -40; x < SIZE; x += 76) {
      pen.beginPath();
      pen.moveTo(x, SIZE);
      pen.lineTo(x + 70, 240);
      pen.lineTo(x + 106, 240);
      pen.lineTo(x + 38, SIZE);
      pen.fill();
    }
    pen.restore();

    const rolling = Math.min(1, this.putt / ROLL);
    const in_ = this.putt > ROLL && this.putt < ROLL + 1.7;
    const joy = in_ ? Math.abs(Math.sin(this.time * 9)) : 0;
    [150, 186, 318].forEach((x, i) => stand(x, 284 - joy * 8 * ((i % 2) + 0.6), 5, () => watcher(pen, i * 7 + 1, joy)));

    pen.fillStyle = '#12243f';
    pen.beginPath();
    pen.ellipse(CUP, GROUND, 19, 8, 0, 0, TAU);
    pen.fill();
    pen.strokeStyle = '#fff4df';
    pen.lineWidth = 6;
    pen.beginPath();
    pen.moveTo(CUP, GROUND + 2);
    pen.lineTo(CUP, 132);
    pen.stroke();
    const wave = Math.sin(this.time * 3) * 5;
    pen.fillStyle = '#e2432f';
    pen.beginPath();
    pen.moveTo(CUP, 140);
    pen.quadraticCurveTo(CUP - 40, 136 + wave, CUP - 84, 164 + wave);
    pen.quadraticCurveTo(CUP - 40, 180 + wave, CUP, 190);
    pen.fill();
    const flap = this.fright > 0 ? Math.abs(Math.sin(this.time * 24)) : joy * this.watched;
    stand(CUP, 130 - this.fright * 34 - joy * 9, 9.5, () => partridge(pen, -1, flap));
    stand(92, 338, 6.6, () => hen(pen, 1, 0, this.fright * 0.6, this.time));

    if (in_ || this.putt > ROLL) return;
    const eased = 1 - (1 - rolling) ** 2;
    const x = 40 + (CUP - 40) * eased;
    const y = GROUND + 30 * (1 - eased);
    pen.fillStyle = 'rgb(29 43 79 / 25%)';
    pen.beginPath();
    pen.ellipse(x + 4, y + 8, 13, 5, 0, 0, TAU);
    pen.fill();
    pen.fillStyle = '#ffc93c';
    pen.strokeStyle = '#1d2b4f';
    pen.lineWidth = 2.5;
    pen.beginPath();
    pen.arc(x, y - 3, 11, 0, TAU);
    pen.fill();
    pen.stroke();
    pen.fillStyle = '#e2432f';
    const spin = eased * 16;
    if (Math.cos(spin) > 0) {
      pen.beginPath();
      pen.arc(x + Math.sin(spin) * 7, y - 3, 3.6, 0, TAU);
      pen.fill();
    }
  }
}
