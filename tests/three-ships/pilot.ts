import { sails, type Point } from '../../three-ships/src/chart';
import { Harbour, listens, type Ship } from '../../three-ships/src/harbour';
import { RIGS, type Watch } from '../../three-ships/src/watches';
import { seededRandom } from '../helpers/random';

const EVERY = 0.5;

/** Where it’ll be at each half second from now. */
function ahead(ship: Ship, line: readonly Point[], seconds: number): readonly Point[] {
  const { speed } = RIGS[ship.kind];
  let [x, y] = [ship.x, ship.y];
  let way = ship.way;
  const left = [...line];
  const spots: Point[] = [];
  for (let t = 0; t < seconds; t += EVERY) {
    spots.push([x, y]);
    let far = speed * EVERY;
    while (left.length && far > 0) {
      const [nx, ny] = left[0]!;
      const step = Math.hypot(nx - x, ny - y);
      if (step) way = Math.atan2(ny - y, nx - x);
      if (step > far) {
        [x, y, far] = [x + Math.cos(way) * far, y + Math.sin(way) * far, 0];
      } else {
        [x, y, far] = [nx, ny, far - step];
        left.shift();
        if (!left.length && ship.bound !== -1) return spots;
      }
    }
    if (far > 0) [x, y] = [x + Math.cos(way) * far, y + Math.sin(way) * far];
  }
  return spots;
}

/** How close two ships come, with room for whatever they’re towing. */
function closest(one: Ship, mine: readonly Point[], two: Ship, theirs: readonly Point[]): number {
  const [a, b] = [RIGS[one.kind], RIGS[two.kind]];
  let least = Infinity;
  for (let i = 0; i < Math.min(mine.length, theirs.length); i++) {
    for (const back of [0, ...a.tail.map((far) => Math.round(far / a.speed / EVERY))]) for (const other of [0, ...b.tail.map((far) => Math.round(far / b.speed / EVERY))]) {
      const [p, q] = [mine[i - back], theirs[i - other]];
      if (p && q) least = Math.min(least, Math.hypot(p[0] - q[0], p[1] - q[1]) - a.room - b.room);
    }
  }
  return least;
}

/** Bring in a whole watch. A careful pilot goes round people, and a careless one draws everybody the shortest line and hopes. */
export function pilot(watch: Watch, seed: number, careful = true, most = 600): Harbour {
  const random = seededRandom(seed);
  const harbour = new Harbour(watch, random);
  const steer = seededRandom(seed + 1);
  let think = 0;
  while (!harbour.over && harbour.time < most) {
    harbour.step(1 / 30);
    harbour.tell();
    think -= 1 / 30;
    if (think > 0) continue;
    think = careful ? 0.3 : 1.5;
    for (const ship of harbour.ships.filter(listens)) {
      const others = harbour.ships.filter((one) => one !== ship);
      const theirs = others.map((one) => ahead(one, one.line, listens(one) && !one.line.length ? 5 : 40));
      const danger = (): number => {
        const mine = ahead(ship, ship.line, ship.line.length ? 40 : 6);
        return Math.min(...others.map((one, i) => closest(ship, mine, one, theirs[i]!)), Infinity);
      };
      const goal = harbour.home(ship)!;
      if (!careful) {
        if (!ship.line.length && ship.arrived) harbour.plot(ship, goal);
        continue;
      }
      if (ship.line.length && danger() > 10) continue;
      const kept = { line: ship.line, bound: ship.bound, safe: ship.line.length ? danger() : -50 };
      for (let tries = 0; tries < 14 && kept.safe < 18; tries++) {
        if (tries) {
          const via: Point = [40 + steer() * 720, 40 + steer() * 720];
          if (!sails(harbour.sea, ...via, 16) || !harbour.plot(ship, via)) continue;
          // And then on home from there.
          const [x, y] = [ship.x, ship.y];
          const first = ship.line;
          [ship.x, ship.y] = first[first.length - 1]!;
          harbour.plot(ship, goal);
          [ship.x, ship.y] = [x, y];
          ship.line = [...first, ...ship.line];
        } else harbour.plot(ship, goal);
        const safe = danger();
        if (safe > kept.safe + 1) Object.assign(kept, { line: ship.line, bound: ship.bound, safe });
      }
      ship.line = kept.line;
      ship.bound = kept.bound;
    }
  }
  return harbour;
}
