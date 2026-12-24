import { FLOOR, WIDE, type Id } from '../../pursued-by-a-goose/src/cast';
import { Critic } from '../../pursued-by-a-goose/src/critic';
import { Director, wanted, type News } from '../../pursued-by-a-goose/src/director';
import type { Play } from '../../pursued-by-a-goose/src/plays';
import { middle, Stage, type Happening } from '../../pursued-by-a-goose/src/stage';

const STEP = 1 / 60;

/** Puts a play on the way that the page does, for somebody who does as they are told. */
export class Show {
  readonly stage = new Stage();
  readonly director: Director;
  readonly critic = new Critic();
  readonly news: News[] = [];
  readonly happened: Happening[] = [];
  private clock = 0;

  constructor(readonly play: Play) {
    this.stage.set = play.set;
    this.stage.light = play.light;
    this.director = new Director(play, this.stage);
  }

  run(seconds: number, each?: () => void): void {
    for (let left = seconds; left > 0; left -= STEP) {
      each?.();
      this.stage.tick(STEP);
      const happenings = this.stage.take();
      this.happened.push(...happenings);
      this.critic.watch(STEP, happenings, (happening) => this.director.asked(happening));
      this.news.push(...this.director.tick(STEP, happenings));
      this.clock += STEP;
    }
  }

  get over(): boolean {
    return this.news.some(({ type }) => type === 'over');
  }

  /** Take `id` somewhere by hand, at the speed of a hand. */
  private drag(id: Id, to: { x: number; y: number }): void {
    const actor = this.stage.get(id);
    const from = actor.on ? actor : { x: to.x, y: FLOOR + 60 };
    const start = { x: from.x, y: from.y };
    let part = 0;
    this.run(0.7, () => {
      part = Math.min(1, part + STEP / 0.5);
      this.stage.hold(id, { x: start.x + (to.x - start.x) * part, y: start.y + (to.y - start.y) * part });
    });
    this.stage.letGo(id);
  }

  /** Do what the line says. */
  obey(): void {
    const { line } = this.director;
    if (!line || !this.director.waiting) return this.run(1);
    const { stage } = this;
    const { cue } = line;
    if ('light' in cue) stage.shine(cue.light);
    else if ('noise' in cue) stage.makeNoise(cue.noise);
    else if ('on' in cue) stage.enter(cue.on, this.play.cast[cue.on]!);
    else if ('up' in cue) this.drag(cue.up, { x: this.play.cast[cue.up]!, y: 200 });
    else if ('down' in cue) this.drag(cue.down, { x: stage.get(cue.down).x, y: FLOOR });
    else if ('at' in cue) this.drag(cue.at, cue);
    else if ('near' in cue) {
      const other = middle(stage.get(cue.near[1]));
      const mine = stage.get(cue.near[0]);
      this.drag(cue.near[0], { x: other.x - 40, y: Math.min(FLOOR, other.y + (mine.y - middle(mine).y)) });
    } else if ('act' in cue) stage.act(cue.act);
    else if ('shake' in cue) {
      const { x, y } = stage.get(cue.shake);
      let time = 0;
      this.run(1.4, () => stage.hold(cue.shake, { x: x + Math.sin((time += STEP) * 20) * 50, y }));
      stage.letGo(cue.shake);
    } else if ('bump' in cue) {
      const { x } = stage.get(cue.bump[1]);
      this.drag(cue.bump[0], { x: x - 150, y: FLOOR });
      this.drag(cue.bump[0], { x: x - 40, y: FLOOR });
    } else {
      for (const id of wanted(cue)) {
        if (!stage.get(id).on) continue;
        if (stage.get(id).shy) this.drag('goose', { x: stage.get(id).x, y: FLOOR });
        else this.drag(id, { x: stage.get(id).x < WIDE / 2 ? 5 : WIDE - 5, y: FLOOR });
      }
    }
    this.run(1);
  }
}
