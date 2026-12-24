import { AUNTS } from '../../aunts-go-marching/src/aunts';
import { Battle, FACE, felt, type Placed } from '../../aunts-go-marching/src/battle';
import { ACROSS, along, DOWN, lengthOf, toughAt, waveOf, type House } from '../../aunts-go-marching/src/houses';
import { at, costOfNext, THINGS, type Branch, type Stats, type ThingId } from '../../aunts-go-marching/src/things';

/** Tiles of carpet within reach, counting both ways in. */
function reach(house: House, x: number, y: number, range: number): number {
  let count = 0;
  for (const way of house.ways) for (let gone = 0.3; gone < lengthOf(way); gone += 0.25) {
    const spot = along(way, gone);
    if (Math.hypot(spot.x - x, spot.y - y) <= range) count += 0.25;
  }
  // It can only make so much fuss at once, however far it reaches.
  return (count / house.ways.length) ** 0.6;
}

/** What it is worth a second against whoever is coming next. */
function value(battle: Battle, kind: ThingId, stats: Stats): number {
  const groups = waveOf(battle.house, Math.min(battle.wave + 1, battle.waves));
  const { flavour, way } = THINGS[kind];
  if (way === 'help') {
    return 0;
  }
  let sum = 0;
  let all = 0;
  for (const { kind: who, count } of groups) {
    const weight = count * AUNTS[who].fuss;
    all += weight;
    const crowd = Math.min(3, count);
    if (way === 'seat') sum += weight * (AUNTS[who].brisk ? 0 : felt({ kind: who }, stats.fuss * 2, flavour, true) * 0.6 * (stats.seats ?? 1) + 2);
    else if (way === 'around') sum += weight * (felt({ kind: who }, stats.fuss, flavour) / stats.every * crowd * 0.7 + (AUNTS[who].brisk ? 0 : (stats.slow ?? 0) * 12));
    else sum += (weight * Math.min(AUNTS[who].fuss * toughAt(battle.house, battle.wave + 1), felt({ kind: who }, stats.fuss, flavour)) * (stats.splash ? Math.min(crowd, 1 + stats.splash) : Math.min(crowd, stats.seats ?? 1))) / stats.every;
  }
  return sum / all;
}

/** Buys the best thing it can think of between waves. It never looks further ahead than the next knock. */
export function shop(battle: Battle, only?: readonly ThingId[]): void {
  for (let guard = 0; guard < 60; guard++) {
    let best: { worth: number; cost: number; act: () => void } | null = null;
    const consider = (worth: number, cost: number, act: () => void): void => {
      if (cost <= battle.purse && worth / cost > (best ? best.worth / best.cost : 0)) best = { worth, cost, act };
    };
    for (const kind of only ?? battle.house.things) {
      const { stats, cost } = THINGS[kind];
      const base = value(battle, kind, stats);
      const same = battle.things.filter((thing) => thing.kind === kind).length;
      for (let x = 0; x < ACROSS; x++) for (let y = 0; y < DOWN; y++) {
        if (!battle.isFree(x, y)) continue;
        // Everything of one sort is a bad idea.
        if (kind === 'gramophone') {
          const helped = battle.things.filter((thing) => thing.kind !== 'gramophone' && battle.hurryOf(thing) === 1 && Math.hypot(thing.x - x, thing.y - y) <= stats.range);
          consider(helped.reduce((all, thing) => all + 0.25 * worthOf(battle, thing), 0), cost, () => battle.place(kind, x, y));
        } else consider((base * reach(battle.house, x, y, stats.range)) / (1 + same * 0.12), cost, () => battle.place(kind, x, y));
      }
    }
    for (const thing of battle.things) {
      const cost = costOfNext(thing.kind, thing.level);
      if (cost === null || thing.kind === 'gramophone') continue;
      const now = worthOf(battle, thing);
      for (const branch of (thing.level === 2 ? [0, 1] : [0]) as Branch[]) {
        const { stats } = at(thing.kind, thing.level === 1 ? 2 : 3, branch);
        consider(value(battle, thing.kind, stats) * reach(battle.house, thing.x, thing.y, stats.range) - now, cost, () => battle.improve(thing, branch));
      }
    }
    const choice = best as { cost: number; act: () => void } | null;
    if (!choice) return;
    choice.act();
  }
}
const worthOf = (battle: Battle, thing: Placed): number => {
  const stats = battle.statsOf(thing);
  return value(battle, thing.kind, stats) * reach(battle.house, thing.x, thing.y, stats.range);
};

/** Play an evening through. */
export function play(house: House, options: { only?: readonly ThingId[]; buys?: boolean; until?: number; baby?: boolean } = {}): Battle {
  const battle = new Battle(house);
  const { only, buys = true, until = Infinity, baby = true } = options;
  while (!battle.over && battle.wave < until) {
    if (buys) shop(battle, only);
    battle.letIn();
    for (let i = 0; !battle.quiet && !battle.over; i++) {
      battle.step();
      if (i > 30 * 600) throw new Error('Nobody is getting anywhere');
      if (buys && i % 90 === 0) shop(battle, only);
      if (baby && battle.kisses < FACE && battle.aunts.some((aunt) => aunt.kind !== 'nana' && battle.toGo(aunt) < 2)) battle.showBaby();
      battle.tell();
    }
  }
  return battle;
}
