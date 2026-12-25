import { at, body, box, face, GOLD, INK, limb, oval, PAPER, PINK, poly, RED, shape, stroke, TEAL, confetti } from '../ink';
import { between, clamp, near, type Task } from '../task';

const GLASS = '#cfeef2';
const FIZZ = '#ffd96b';

export const cork: Task = {
  id: 'cork',
  order: 'Shake it!',
  how: 'Hold the bottle and shake it up and down until the cork goes.',
  seconds: 4.6,
  ground: '#ff9fc6',
  done: 'The cork came out in one go, and so did the lampshade.',
  undone: 'Nobody could open the champagne. They drank the sherry.',
  start() {
    let pressure = 0;
    let lift = 0;
    let held = false;
    return {
      step(seconds, hand, cue) {
        if (hand.pressed && near(hand, 0, 14 + lift, 62)) held = true;
        if (!hand.down) held = false;
        if (held) {
          pressure += Math.min(Math.abs(hand.dy), 14) / 470;
          lift = clamp(lift + hand.dy, -26, 26);
          if (Math.abs(hand.dy) > 3) cue('fizz');
        } else lift *= Math.exp(-8 * seconds);
        pressure = Math.max(0, pressure - 0.06 * seconds);
        if (pressure < 1) return undefined;
        cue('pop');
        return true;
      },
      pose: () => 'grip',
      place: (hand) => (held ? [18, 20 + lift] : [hand.x, hand.y]),
      guide: (hand, time) => ({ x: 0, y: hand.down ? (Math.floor(time * 7) % 2 ? 44 : -16) : 14, down: Math.abs(hand.x) < 30 || hand.down }),
      draw(pen, { verdict, ago, time }) {
        poly(pen, '#e2719f', [-110, 62, 110, 62, 110, 110, -110, 110]);
        const shiver = Math.sin(time * 60) * pressure * 1.6;
        at(pen, shiver, 14 + lift, held ? shiver * 0.03 : 0, 1, () => {
          if (verdict) {
            const far = Math.min(1, ago * 3);
            shape(pen, FIZZ, () => {
              pen.moveTo(-5, -58);
              pen.bezierCurveTo(-8, -80 * far - 50, -30 * far, -96 * far - 40, -46 * far, -60);
              pen.bezierCurveTo(-20 * far, -84, 20 * far, -84, 46 * far, -60);
              pen.bezierCurveTo(30 * far, -96 * far - 40, 8, -80 * far - 50, 5, -58);
            });
          }
          shape(pen, '#2c7a55', () => {
            pen.moveTo(-8, -58);
            pen.lineTo(-8, -28);
            pen.bezierCurveTo(-10, -14, -23, -12, -23, 6);
            pen.lineTo(-23, 48);
            pen.quadraticCurveTo(-23, 54, -17, 54);
            pen.lineTo(17, 54);
            pen.quadraticCurveTo(23, 54, 23, 48);
            pen.lineTo(23, 6);
            pen.bezierCurveTo(23, -12, 10, -14, 8, -28);
            pen.lineTo(8, -58);
            pen.closePath();
          });
          box(pen, GOLD, -9.5, -58, 19, 24, 3);
          box(pen, PAPER, -23, 10, 46, 26, 1);
          stroke(pen, RED, 3, () => { pen.moveTo(-15, 18); pen.lineTo(15, 18); });
          stroke(pen, INK, 2, () => { pen.moveTo(-12, 27); pen.lineTo(12, 27); });
          if (!verdict) shape(pen, '#e0a96d', () => {
            pen.moveTo(-6, -58);
            pen.lineTo(-6, -64 - pressure * 7);
            pen.bezierCurveTo(-13, -68 - pressure * 7, -11, -80 - pressure * 7, 0, -80 - pressure * 7);
            pen.bezierCurveTo(11, -80 - pressure * 7, 13, -68 - pressure * 7, 6, -64 - pressure * 7);
            pen.lineTo(6, -58);
          });
          pen.fillStyle = '#fff';
          for (let i = 0; i < pressure * 14; i++) {
            pen.beginPath();
            pen.arc(((i * 17) % 32) - 16, 50 - ((time * 40 + i * 13) % 40), 1.8, 0, Math.PI * 2);
            pen.fill();
          }
        });
        if (verdict) at(pen, 30 * ago * 3, -66 - ago * 190 + ago * ago * 90, ago * 14, 1, () => oval(pen, '#e0a96d', 0, 0, 7, 10));
      },
    };
  },
};

export const pour: Task = {
  id: 'pour',
  order: 'Pour one!',
  how: 'Hold to pour, and let go between the two lines.',
  seconds: 4.8,
  ground: '#2fb8a6',
  done: 'Everybody had a full glass, and nobody had a wet sleeve.',
  undone: 'The carpet had most of it. The carpet had a lovely night.',
  start({ chance, pace }) {
    const low = between(chance, 0.5, 0.72);
    const high = low + 0.17;
    let level = 0;
    let tilt = 0;
    let flow = 0;
    return {
      step(seconds, hand, cue) {
        const pouring = hand.down;
        tilt = clamp(tilt + (pouring ? 6 : -9) * seconds, 0, 1);
        flow = tilt > 0.55 && pouring ? 1 : 0;
        level += flow * 0.46 * pace * seconds;
        if (flow) cue('fizz');
        if (level > 1.04) {
          cue('smash');
          return false;
        }
        if (pouring || tilt >= 0.4 || level < low) return undefined;
        return level <= high;
      },
      pose: () => 'grip',
      place: () => [58, -34 - tilt * 8],
      guide: () => ({ x: 20, y: 0, down: level < low + 0.05 }),
      draw(pen, { verdict, ago }) {
        poly(pen, '#1f8c80', [-110, 70, 110, 70, 110, 110, -110, 110]);
        // A coupe would be right, but a tall one is easier to judge.
        const top = -28;
        const deep = 78;
        const full = Math.min(level, 1);
        shape(pen, GLASS, () => {
          pen.moveTo(-30, top);
          pen.lineTo(-23, top + deep);
          pen.quadraticCurveTo(-20, top + deep + 8, 0, top + deep + 8);
          pen.quadraticCurveTo(20, top + deep + 8, 23, top + deep);
          pen.lineTo(30, top);
        });
        if (full > 0) {
          const y = top + deep - full * deep;
          const wide = 23 + full * 7;
          shape(pen, FIZZ, () => {
            pen.moveTo(-wide, y);
            pen.lineTo(-23, top + deep);
            pen.quadraticCurveTo(-20, top + deep + 8, 0, top + deep + 8);
            pen.quadraticCurveTo(20, top + deep + 8, 23, top + deep);
            pen.lineTo(wide, y);
            pen.closePath();
          });
          pen.fillStyle = '#fffbe8';
          for (let i = 0; i < 9; i++) {
            pen.beginPath();
            pen.arc(((i * 13) % 38) - 19, y + 5 + ((i * 23) % Math.max(8, full * deep - 6)), 2, 0, Math.PI * 2);
            pen.fill();
          }
        }
        for (const mark of [low, high]) stroke(pen, RED, 4, () => { pen.moveTo(-41, top + deep - mark * deep); pen.lineTo(-31, top + deep - mark * deep); pen.moveTo(31, top + deep - mark * deep); pen.lineTo(41, top + deep - mark * deep); });
        stroke(pen, INK, 3, () => { pen.moveTo(0, top + deep + 8); pen.lineTo(0, 68); });
        if (level > 1) shape(pen, FIZZ, () => { pen.moveTo(-30, top); pen.bezierCurveTo(-46, 10, -40, 60, -60, 72); pen.lineTo(60, 72); pen.bezierCurveTo(40, 60, 46, 10, 30, top); });
        if (flow && verdict === null) limb(pen, FIZZ, 5, () => { pen.moveTo(8, -58); pen.quadraticCurveTo(0, -50, 0, top + deep - full * deep); }, 2);
        at(pen, 50, -44, -0.55 - tilt * 0.98, 0.72, () => {
          shape(pen, '#2c7a55', () => { pen.moveTo(-7, -58); pen.lineTo(-7, -26); pen.bezierCurveTo(-9, -12, -21, -10, -21, 6); pen.lineTo(-21, 54); pen.lineTo(21, 54); pen.lineTo(21, 6); pen.bezierCurveTo(21, -10, 9, -12, 7, -26); pen.lineTo(7, -58); pen.closePath(); });
          box(pen, PAPER, -21, 12, 42, 24, 1);
        });
        if (verdict) confetti(pen, ago, 0, top);
      },
    };
  },
};

export const trays: Task = {
  id: 'trays',
  order: 'Catch them!',
  how: 'Move the tray from side to side, under each glass as it falls.',
  seconds: 4.6,
  ground: '#8fb8ff',
  done: 'Three glasses fell off the piano and three glasses were caught.',
  undone: 'Mind your feet by the piano.',
  start({ chance, pace }) {
    const drops: { x: number; at: number; caught: boolean }[] = [];
    let last = 0;
    for (let i = 0; i < 3; i++) {
      // Far enough apart to be a run, near enough to be possible.
      const way = last > 20 ? -1 : last < -20 ? 1 : chance() < 0.5 ? -1 : 1;
      last = clamp(last + way * between(chance, 34, 62), -56, 56);
      drops.push({ x: last, at: (0.1 + i * 0.95) / pace, caught: false });
    }
    let clock = 0;
    let x = 0;
    let slip = -1;
    const fall = 1.15 / pace;
    const heightOf = (since: number): number => -104 + 156 * (since / fall) ** 2;
    return {
      step(seconds, hand, cue) {
        clock += seconds;
        x = clamp(hand.x, -66, 66);
        for (const [i, drop] of drops.entries()) {
          if (drop.caught || clock < drop.at || heightOf(clock - drop.at) < 44) continue;
          if (Math.abs(x - drop.x) > 21) {
            slip = i;
            cue('smash');
            return false;
          }
          drop.caught = true;
          cue('clink');
        }
        return drops.every(({ caught }) => caught) ? true : undefined;
      },
      pose: () => 'flat',
      place: () => [x - 6, 64],
      guide: () => ({ x: drops.find(({ caught }) => !caught)?.x ?? 0, y: 50, down: false }),
      draw(pen, { time }) {
        poly(pen, '#5f8fe6', [-110, 76, 110, 76, 110, 110, -110, 110]);
        const cup = (): void => {
          shape(pen, GLASS, () => { pen.moveTo(-10, -22); pen.bezierCurveTo(-10, -8, -4, -6, 0, -6); pen.bezierCurveTo(4, -6, 10, -8, 10, -22); pen.closePath(); });
          stroke(pen, INK, 3, () => { pen.moveTo(0, -6); pen.lineTo(0, 0); pen.moveTo(-6, 0); pen.lineTo(6, 0); });
          shape(pen, FIZZ, () => { pen.moveTo(-9, -17); pen.bezierCurveTo(-8, -8, -4, -7, 0, -7); pen.bezierCurveTo(4, -7, 8, -8, 9, -17); pen.closePath(); }, 2);
        };
        drops.forEach((drop, i) => {
          if (drop.caught) {
            at(pen, x + (i - 1) * 15, 49, 0, 0.9, cup);
          } else if (i === slip) {
            for (let n = 0; n < 6; n++) at(pen, drop.x + (n - 2.5) * 9, 76 - Math.abs(Math.sin(n * 2)) * 8, n, 1, () => poly(pen, GLASS, [-4, 3, 0, -5, 4, 3], 2));
          } else if (clock > drop.at - 0.5) {
            const y = clock > drop.at ? heightOf(clock - drop.at) : -104;
            at(pen, drop.x, Math.min(y, 76) + 10, clock > drop.at ? Math.sin(time * 9 + i) * 0.25 : 0, 1, cup);
            // Where it's going to land.
            stroke(pen, 'rgb(35 25 66 / 45%)', 2.5, () => pen.ellipse(drop.x, 77, 13, 3.5, 0, 0, Math.PI * 2));
          }
        });
        shape(pen, '#e9eef5', () => pen.ellipse(x, 52, 30, 6, 0, 0, Math.PI * 2));
        stroke(pen, '#fff', 2, () => pen.ellipse(x, 51, 22, 3, 0, Math.PI, Math.PI * 2));
      },
    };
  },
};

export const grapes: Task = {
  id: 'grapes',
  order: 'Twelve grapes!',
  how: 'One for every stroke of midnight, as in Spain. Hold and sweep over all twelve.',
  seconds: 4.4,
  ground: '#b9e769',
  done: 'Twelve grapes for luck. The year owes you one.',
  undone: 'There were grapes left over, so that’s the luck gone.',
  start({ chance }) {
    const rows = [4, 4, 3, 1];
    const left = rows.flatMap((count, row) => Array.from({ length: count }, (_, i) => ({ x: (i - (count - 1) / 2) * 24 + between(chance, -3, 3), y: -48 + row * 23 + between(chance, -2, 2), eaten: false })));
    let chew = 0;
    return {
      step(seconds, hand, cue) {
        chew = Math.max(0, chew - seconds);
        if (!hand.down) return undefined;
        // All along the sweep, however quick.
        const long = Math.max(1, Math.ceil(Math.hypot(hand.dx, hand.dy) / 6));
        for (let i = 0; i < (hand.pressed ? 1 : long); i++) {
          const spot = { x: hand.x - (hand.dx * i) / long, y: hand.y - (hand.dy * i) / long };
          for (const grape of left) {
            if (grape.eaten || !near(spot, grape.x, grape.y, 13)) continue;
            grape.eaten = true;
            chew = 0.3;
            cue('munch');
          }
        }
        return left.every(({ eaten }) => eaten) ? true : undefined;
      },
      guide: (hand) => { const next = left.filter(({ eaten }) => !eaten).sort((a, b) => Math.hypot(a.x - hand.x, a.y - hand.y) - Math.hypot(b.x - hand.x, b.y - hand.y))[0]; return { x: next?.x ?? 0, y: next?.y ?? 0, down: true }; },
      draw(pen, { verdict, time }) {
        const count = left.filter(({ eaten }) => eaten).length;
        at(pen, 0, 66, 0, 1, () => {
          at(pen, 0, 26, 0, 1, () => body(pen, RED, 74, 40));
          const full = 1 + count * 0.012;
          at(pen, 0, 0, 0, 1, () => {
            pen.scale(full, 1);
            face(pen, { skin: '#f3c39b', hair: '#3a2a2a', cut: 'bun', eyes: verdict ? 'happy' : 'wide', mouth: chew > 0.15 ? 'oh' : verdict ? 'grin' : chew > 0 ? 'wobble' : 'oh', cheeks: count > 4 });
          });
        });
        limb(pen, '#8a6a3a', 4, () => { pen.moveTo(0, -84); pen.quadraticCurveTo(3, -72, 0, -60); }, 2.4);
        shape(pen, '#4c9a4a', () => { pen.moveTo(2, -74); pen.bezierCurveTo(14, -92, 34, -84, 36, -72); pen.bezierCurveTo(24, -62, 10, -64, 2, -74); });
        left.forEach((grape, i) => {
          if (grape.eaten) return;
          oval(pen, i % 3 ? '#7fc241' : '#9ad455', grape.x, grape.y + Math.sin(time * 3 + i) * 0.7, 12);
          oval(pen, '#e9ffc4', grape.x - 4, grape.y - 4, 2.6, 2.6, 0);
        });
      },
    };
  },
};

export const cake: Task = {
  id: 'cake',
  order: 'Exactly half!',
  how: 'Move the knife to the middle of the cake, and tap to cut. It cuts when you let go, so you can hold it and take aim.',
  seconds: 4.4,
  careful: true,
  ground: '#ffc93c',
  done: 'The twins got exactly half each, and had to find something else to fight about.',
  undone: 'One twin got more cake. It will come up at the wedding.',
  start({ chance }) {
    const wide = between(chance, 62, 112);
    const from = between(chance, -70, 70 - wide);
    const middle = from + wide / 2;
    let cut: number | null = null;
    let x = 0;
    let ready = false;
    let aimed = 0;
    return {
      step(_, hand, cue) {
        x = clamp(hand.x, -76, 76);
        // A press left over from the last job doesn't count, unless it's being aimed.
        aimed = hand.down ? aimed + Math.abs(hand.dx) : 0;
        ready ||= hand.pressed || aimed > 8;
        if (!ready || hand.down) return undefined;
        cut = x;
        cue('squeak');
        return Math.abs(cut - middle) <= 6.5 && cut > from;
      },
      pose: () => 'grip',
      place: () => [x, cut === null ? -66 : -10],
      guide: (hand) => ({ x: middle, y: -10, down: !ready && Math.abs(hand.x - middle) < 2 }),
      draw(pen, { verdict, ago }) {
        const mood = verdict === null ? 'flat' : verdict ? 'grin' : 'sad';
        for (const side of [-1, 1]) {
          at(pen, side * 46, -48, 0, 0.95, () => {
            at(pen, 0, 24, 0, 1, () => body(pen, side < 0 ? TEAL : PINK, 48, 30));
            const robbed = verdict === false && cut !== null && Math.sign(cut - middle) === side;
            face(pen, { skin: '#f7cfa6', hair: '#d9682f', cut: side < 0 ? 'quiff' : 'long', eyes: verdict ? 'happy' : 'open', mouth: robbed ? 'oh' : verdict === false ? 'grin' : mood, brow: robbed ? 'cross' : 'up', cheeks: true });
          });
        }
        poly(pen, '#e2a81f', [-110, 48, 110, 48, 110, 110, -110, 110]);
        oval(pen, PAPER, 0, 54, 84, 9);
        const gap = cut === null ? 0 : Math.min(7, ago * 40);
        const slice = (a: number, b: number, shift: number): void => {
          if (b - a < 1) return;
          box(pen, '#b9713d', a + shift, 6, b - a, 44, 4);
          shape(pen, '#fffaf0', () => {
            pen.moveTo(a + shift, 24);
            pen.lineTo(a + shift, 2);
            pen.lineTo(b + shift, 2);
            pen.lineTo(b + shift, 22);
            for (let n = 4; n > 0; n--) pen.quadraticCurveTo(a + shift + ((n - 0.5) / 4) * (b - a), n % 2 ? 36 : 26, a + shift + ((n - 1) / 4) * (b - a), 24);
          });
        };
        if (cut === null || cut <= from || cut >= from + wide) slice(from, from + wide, 0);
        else {
          slice(from, cut, -gap);
          slice(cut, from + wide, gap);
        }
        if (cut === null) stroke(pen, 'rgb(35 25 66 / 55%)', 2, () => { pen.setLineDash([4, 5]); pen.moveTo(x, 2); pen.lineTo(x, 50); });
        pen.setLineDash([]);
        const y = cut === null ? -12 : 44;
        shape(pen, '#e9eef5', () => { pen.moveTo(x - 3, y - 36); pen.lineTo(x + 5, y - 36); pen.lineTo(x + 5, y - 6); pen.quadraticCurveTo(x + 4, y + 2, x - 3, y + 4); pen.closePath(); });
        box(pen, INK, x - 5, y - 58, 11, 24, 4);
      },
    };
  },
};
