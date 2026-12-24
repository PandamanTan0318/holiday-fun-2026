import { arrive, choices, FED_UP, START, type Night, type Trip } from './night';
import { PLACES } from './places';

/** The best night there is, found by keeping the best way to every state a stork could be in. */
export function bestTrip(night: Night): Trip {
  const reach = PLACES.map((_, at) => choices(night, { ...START, stops: [at] }));
  const ways = PLACES.map(() => new Map<number, Trip>());
  const keep = (at: number, trip: Trip): void => {
    const key = (trip.held | (trip.given << 6)) * (FED_UP + 1) + trip.fuss;
    const old = ways[at]!.get(key);
    if (!old || trip.cheers > old.cheers || (trip.cheers === old.cheers && trip.stops.length > old.stops.length)) ways[at]!.set(key, trip);
  };
  let best = START;
  PLACES.forEach((_, at) => {
    keep(at, arrive(night, START, at).trip);
    // Places are in order of midnight, so every way here has been found by now.
    for (const trip of ways[at]!.values()) {
      if (trip.cheers > best.cheers || (trip.cheers === best.cheers && trip.stops.length > best.stops.length)) best = trip;
      for (const next of reach[at]!) keep(next, arrive(night, trip, next).trip);
    }
  });
  return best;
}
