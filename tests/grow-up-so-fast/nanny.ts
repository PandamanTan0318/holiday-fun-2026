import { choose, dose, feed, type Food, type Game, type Life, lights, momentOf, month, needs, played, refuses, step, sweep, talk } from '../../grow-up-so-fast/src/life';
import type { Trait } from '../../grow-up-so-fast/src/moments';

/** Somebody to look after it. `slow` is how many seconds they take to notice anything. */
export interface Nanny {
  readonly slow: number;
  readonly likes: Trait | 'all';
  readonly skill?: number;
  /** Whether they ever do these. */
  readonly sweeps?: boolean;
  readonly leaps?: boolean;
  /** Whether they see to things before they’re asked. */
  readonly keen?: boolean;
}
const FOOD: Readonly<Record<Trait, Food>> = { merry: 'good', wise: 'proper', wild: 'gossip', kind: 'proper', proper: 'proper' };
const GAME: Readonly<Record<Trait, Game>> = { merry: 'skip', wise: 'rates', wild: 'pans', kind: 'skip', proper: 'rates' };
const ALL: readonly Trait[] = ['merry', 'wise', 'wild', 'kind', 'proper'];

export function raise(life: Life, { slow, likes, skill = 0.7, sweeps = true, leaps = false, keen = false }: Nanny): Life {
  let wait = slow;
  let turn = 0;
  for (let i = 0; i < 40_000 && !life.over; i++) {
    step(life, 0.1);
    const want = likes === 'all' ? ALL[turn % 5]! : likes;
    if (life.asking) {
      const { options } = momentOf(life);
      const at = options.findIndex((option) => option.trait === want);
      choose(life, (at < 0 ? turn % 3 : at) as 0 | 1 | 2);
      turn++;
      continue;
    }
    const [need] = needs(life).filter((each) => sweeps || each !== 'mondays');
    if (leaps && month(life) === 1 && !life.leapt && !refuses(life, 'play')) played(life, 'skip', 1, 10);
    if (keen && !need && i % 5 === 0) {
      if (life.mondays) sweep(life);
      else if (life.asleep) continue;
      else if (life.tum < 62 && !refuses(life, 'feed')) feed(life, life.sweets >= 3 ? 'proper' : FOOD[want]);
      else if (life.fun < 62 && !refuses(life, 'play')) played(life, GAME[want], skill);
      else if (life.pep < 62) lights(life);
      continue;
    }
    if (!need) {
      // Nothing’s wrong, so there’s time for a talk now and then.
      if (i % 170 === 0 && want !== 'merry' && want !== 'wild' && !refuses(life, 'talk')) talk(life, want === 'proper' ? 'told' : want === 'wise' ? 'story' : 'there');
      wait = slow;
      continue;
    }
    if ((wait -= 0.1) > 0) continue;
    wait = slow;
    turn++;
    if (need === 'ill') dose(life);
    else if (need === 'mondays') sweep(life);
    else if (need === 'naughty') talk(life, want === 'proper' ? 'told' : want === 'kind' ? 'there' : 'story');
    else if (need === 'pep') lights(life);
    else if (need === 'tum' && !refuses(life, 'feed')) feed(life, life.sweets >= 3 ? 'proper' : FOOD[want]);
    else if (need === 'fun' && !refuses(life, 'play')) played(life, GAME[want], skill);
  }
  return life;
}
