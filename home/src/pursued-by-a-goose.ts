import { drawCurtain } from '../../pursued-by-a-goose/src/house';
import { FLOOR } from '../../pursued-by-a-goose/src/cast';
import { Rig, Workshop } from '../../pursued-by-a-goose/src/rig';
import { ACT, Stage, type Actor } from '../../pursued-by-a-goose/src/stage';
import { SIZE, type Pen, type Scene } from './scene';

const GROUND = 366;
const TAU = Math.PI * 2;
/** From one side to the other, and out of sight at both. */
const LAP = 640;
const CHASED = ['snowman', 'pip', 'santa'] as const;

/** A tiny shadow theatre, where somebody is always being chased across. */
export class PursuedByAGoose implements Scene {
  private readonly stage = new Stage();
  private readonly workshop = new Workshop();
  private readonly rigs = new Map(([...CHASED, 'goose'] as const).map((id) => [id, new Rig(this.stage.get(id))]));
  private time = 0;
  private open = 0;
  private hop = 0;
  /** How far the chase has got, over every lap. */
  private run = LAP * 0.46;

  ground(): number {
    return GROUND;
  }

  advance(seconds: number, lively: boolean): void {
    this.time += seconds;
    this.open += ((lively ? 1 : 0) - this.open) * (1 - Math.exp(-6 * seconds));
    this.hop = Math.max(0, this.hop - seconds * 1.1);
    this.run += seconds * (46 + 120 * this.open);
    this.place();
    // It honks whenever it is watched.
    const goose = this.stage.get('goose');
    goose.acting = this.open > 0.5 && goose.acting <= 0 ? ACT : Math.max(0, goose.acting - seconds);
    for (const rig of this.rigs.values()) rig.step(seconds);
  }

  jolt(): void {
    this.hop = 1;
    this.stage.act('goose');
  }

  private get lap(): number {
    return Math.floor(this.run / LAP);
  }

  private get prey(): Actor {
    return this.stage.get(CHASED[this.lap % CHASED.length]!);
  }

  private place(): void {
    const way = this.lap % 2 ? -1 : 1;
    const along = (this.run % LAP) - LAP / 2;
    const goose = this.stage.get('goose');
    for (const [actor, behind] of [[this.prey, 0], [goose, 132]] as const) {
      actor.on = true;
      actor.dir = way;
      actor.x = way * (along + 66 - behind);
      actor.y = FLOOR - Math.abs(Math.sin(this.time * 9 + behind)) * 34 * this.hop;
    }
  }

  draw(pen: Pen, scale: number): void {
    const glow = pen.createRadialGradient(SIZE / 2, 205, 10, SIZE / 2, 205, 230 + Math.sin(this.time * 7) * 4);
    glow.addColorStop(0, '#fff0bd');
    glow.addColorStop(0.5, '#ffc060');
    glow.addColorStop(1, '#d86a2a');
    pen.fillStyle = glow;
    pen.fillRect(0, 0, SIZE, SIZE);

    this.place();
    const size = 1.02;
    this.workshop.sized(scale * size);
    // Hills and a village, further from the screen.
    pen.fillStyle = 'rgb(29 10 17 / 28%)';
    pen.beginPath();
    pen.moveTo(0, 300);
    pen.quadraticCurveTo(90, 240, 190, 290);
    pen.quadraticCurveTo(300, 230, SIZE, 292);
    pen.lineTo(SIZE, SIZE);
    pen.lineTo(0, SIZE);
    pen.fill();
    pen.save();
    pen.translate(SIZE / 2, GROUND - FLOOR * size);
    pen.scale(size, size);
    for (const actor of [this.prey, this.stage.get('goose')]) this.rigs.get(actor.id as 'goose')!.draw(pen, this.workshop, 0);
    pen.restore();
    pen.fillStyle = '#1d0a11';
    pen.fillRect(0, GROUND - 2, SIZE, SIZE);

    // The curtain stands a little open, and opens further to be looked at.
    pen.save();
    pen.scale(SIZE / 800, SIZE / 470);
    drawCurtain(pen, 0.3 - 0.12 * this.open);
    pen.restore();
    pen.fillStyle = '#7d1424';
    pen.beginPath();
    pen.rect(0, 0, SIZE, 52);
    for (let x = 30; x < SIZE; x += 60) pen.ellipse(x, 52, 30, 20, 0, 0, TAU);
    pen.fill();
    pen.fillStyle = '#b3202c';
    pen.beginPath();
    pen.rect(0, 0, SIZE, 36);
    for (let x = 30; x < SIZE; x += 60) pen.ellipse(x, 36, 30, 19, 0, 0, TAU);
    pen.fill();
  }
}
