import { ROOMS } from './rooms';
import { read, solve, type State } from './rules';

export interface Question {
  readonly id: number;
  readonly room: number;
  readonly state: State;
}
export interface Answer {
  readonly id: number;
  /** The next step, `null` if there is no way from here, or nothing if it is too far to see. */
  readonly next?: number | null;
}

/** Looks for a way through, off to one side, because the bigger rooms take a while. */
addEventListener('message', ({ data }: MessageEvent<Question>) => {
  const way = solve(read(ROOMS[data.room]!.plan), data.state);
  const answer: Answer = way ? { id: data.id, next: way[0]! } : way === null ? { id: data.id, next: null } : { id: data.id };
  postMessage(answer);
});
