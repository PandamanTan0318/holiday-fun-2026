import { CONFIG } from './config';
import { nextRandom } from './random';
import type { Bamboo, Course, Hazard, Zone } from './types';

const C = CONFIG.course;

/** How hard the slope is at a distance: 0 at the start, approaching 1. */
export function difficultyAt(distance: number): number {
  return 1 - Math.exp(-Math.max(0, distance) / CONFIG.difficultyDistance);
}

export function speedAt(distance: number): number {
  return mix([CONFIG.speed, CONFIG.topSpeed], difficultyAt(distance));
}

/** The zones in the order they come. After the last, the first comes again. */
export const ZONES: readonly Zone[] = ['slopes', 'grove', 'boulders', 'crevasses'];

export function zoneAt(distance: number): Zone {
  return ZONES[Math.floor(Math.max(0, distance) / C.zoneLength) % ZONES.length] ?? 'slopes';
}

/** Upward speed given to the panda by a burst. */
export function hopSpeed(snow: number): number {
  return CONFIG.baseHopSpeed + snow * CONFIG.hopSpeedPerSnow;
}

/** Seconds in the air after a burst. The panda starts at the ball's centre. */
export function flightSeconds(snow: number): number {
  const up = hopSpeed(snow);
  return (up + Math.sqrt(up * up + 2 * CONFIG.gravity * snow)) / CONFIG.gravity;
}

function mix([from, to]: readonly [number, number], amount: number): number {
  return from + (to - from) * amount;
}

export function createCourse(seed: number): Course {
  return {
    hazards: [],
    bamboo: [],
    random: seed >>> 0,
    nextId: 1,
    nextHazardAt: CONFIG.speed * C.firstHazardSeconds,
  };
}

/**
 * Generate the slope ahead of `distance` and forget what is far behind.
 *
 * Every hazard can be cleared: the next one is never closer than the longest
 * flight that a burst at the last moment can make, plus time to react.
 */
export function extendCourse(course: Course, distance: number): Course {
  if (course.nextHazardAt > distance + C.ahead) return course;

  let { random, nextId, nextHazardAt } = course;
  const keepFrom = distance - C.behind;
  const hazards: Hazard[] = [...course.hazards];
  const bamboo: Bamboo[] = [...course.bamboo];
  const roll = () => {
    const result = nextRandom(random);
    random = result.state;
    return result.value;
  };
  const addBamboo = (at: number) => {
    // The golden shoots are the ones that hang highest.
    const reach = roll();
    const height = mix(C.bambooHeight, reach);
    const golden = reach > 1 - C.goldenChance && at >= C.goldenFrom;
    bamboo.push({ id: nextId++, at, height, golden, caught: false });
  };

  while (nextHazardAt <= distance + C.ahead) {
    const at = nextHazardAt;
    const difficulty = difficultyAt(at);
    const speed = speedAt(at);
    const zone = C.zones[zoneAt(at)];

    let width: number;
    if (roll() < mix(C.gapChance, difficulty) * zone.gaps) {
      width = mix(C.gapSeconds, roll()) * speed;
      hazards.push({ kind: 'gap', id: nextId++, at, width });
    } else {
      width = mix(C.rockWidth, roll());
      const height = mix([C.minRockHeight, mix(C.maxRockHeight, difficulty)], roll());
      hazards.push({ kind: 'rock', id: nextId++, at, width, height, crushed: false });
    }
    if (roll() < C.bambooOverHazardChance * zone.bamboo) addBamboo(at + width / 2);

    const landing = at + speed * flightSeconds(CONFIG.maxSnow);
    const recovery = mix(C.recoverySeconds, difficulty);
    const slack = mix(C.slackSeconds, difficulty) * roll();
    nextHazardAt = landing + speed * (recovery + slack);
    if (roll() < C.bambooInClearChance * zone.bamboo) addBamboo((landing + nextHazardAt) / 2);
  }
  return {
    hazards: hazards.filter((h) => h.at + h.width > keepFrom),
    bamboo: bamboo.filter((b) => b.at > keepFrom),
    random,
    nextId,
    nextHazardAt,
  };
}
