import { between, CRUISE, type Drive, LOOSE, type News, type Reins, SLOW, type Spot } from '../../watch-out/src/drive';
import { clamp, surface } from '../../watch-out/src/land';
import { solidsNear } from '../../watch-out/src/places';

const turnTo = (drive: Drive, x: number, z: number): number => {
  const want = Math.atan2(x - drive.x, drive.z - z);
  return Math.atan2(Math.sin(want - drive.heading), Math.cos(want - drive.heading));
};
function towards(drive: Drive, to: Spot, pace: number): Reins {
  const off = turnTo(drive, to.x, to.z);
  const far = Math.hypot(to.x - drive.x, to.z - drive.z);
  const slope = Math.atan2(to.y - drive.y, Math.max(8, far));
  // Too close to turn in to: carry straight on and come round again.
  const orbiting = far < 45 && Math.abs(off) > 1.1;
  return { turn: orbiting ? 0 : clamp(off * 3, -1, 1), climb: clamp((slope - drive.pitch * 0.25) / 0.5, -1, 1), pace };
}
/** The tallest thing on the way. */
function tallest(drive: Drive, reach: number): number {
  let top = 0;
  for (let far = 0; far < reach; far += 6) {
    const x = drive.x + Math.sin(drive.heading) * far;
    const z = drive.z - Math.cos(drive.heading) * far;
    top = Math.max(top, surface(x, z));
    for (const { stuff, high, ridge, w, d, x: sx, z: sz } of solidsNear(x, z)) if (stuff !== 'bridge' && Math.hypot(sx - x, sz - z) < Math.hypot(w, d) / 2 + 6) top = Math.max(top, high + ridge);
  }
  return top;
}

/** A careful pupil. */
export function drives(drive: Drive): Reins {
  const { step } = drive;
  if (!step) return LOOSE;
  if (step.kind === 'gates') {
    const gate = step.gates[drive.gate]!;
    const far = between(drive, gate);
    // Line up with it first, from in front.
    const lead = Math.min(26, far * 0.45);
    const aim = { x: gate.x - Math.sin(gate.heading) * lead, y: gate.y, z: gate.z + Math.cos(gate.heading) * lead };
    return towards(drive, far > 30 ? aim : gate, -0.6);
  }
  if (step.kind === 'park') {
    const { pad } = step;
    const far = Math.hypot(pad.x - drive.x, pad.z - drive.z);
    const y = far > 70 ? Math.max(pad.y + 22, tallest(drive, 60) + 9) : pad.y + 2 + far * 0.3;
    return towards(drive, { x: pad.x, y, z: pad.z }, far > 90 ? 0 : -1);
  }
  if (drive.aim().target) drive.drop();
  const [target] = [...drive.wanted].filter(({ id }) => !drive.parcels.some(({ to }) => to?.id === id)).sort((a, b) => between(a.at(drive.time), drive) - between(b.at(drive.time), drive));
  if (!target) return LOOSE;
  const far = between(target.at(drive.time), drive);
  const at = target.at(drive.time + Math.max(0, far - 25) / CRUISE);
  return towards(drive, { ...at, y: Math.max(at.y + 13, tallest(drive, 45) + 7) }, far > 160 ? 0.7 : (SLOW - CRUISE) / CRUISE);
}

export function sit(drive: Drive, seconds: number, how: (drive: Drive) => Reins = drives): News[] {
  const news: News[] = [];
  for (let t = 0; t < seconds && !drive.done; t += 1 / 30) news.push(...drive.go(how(drive), 1 / 30));
  return news;
}
