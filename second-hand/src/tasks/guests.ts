import { at, BLUE, body, box, confetti, face, GOLD, INK, limb, oval, PAPER, PINK, poly, RED, shape, stroke, TEAL, write, type Face } from '../ink';
import { between, clamp, near, pick, shuffle, type Task } from '../task';

export const kiss: Task = {
  id: 'kiss',
  order: 'Snap the kiss!',
  how: 'Tap to take the photograph while they’re kissing, not before and not after.',
  seconds: 4.8,
  careful: true,
  ground: '#ff6b5e',
  done: 'There’s a photograph of the kiss. It’s going on the piano.',
  undone: 'There’s a photograph of two people’s chins.',
  start({ chance, pace }) {
    const period = 1.7 / pace;
    const offset = between(chance, 0.15, 0.4) * period;
    let clock = offset;
    let shot = 0;
    /** 0 apart, 1 touching. They stay together a moment, being keen. */
    const close = (): number => clamp((1 - Math.cos((clock / period) * Math.PI * 2)) * 0.62, 0, 1);
    return {
      step(seconds, hand, cue) {
        clock += seconds;
        if (!hand.pressed) return undefined;
        shot = close();
        cue('snap');
        return shot > 0.93;
      },
      guide: () => ({ x: 0, y: 30, down: close() > 0.97 }),
      draw(pen, { verdict, ago }) {
        const lean = verdict === null ? close() : shot;
        poly(pen, '#d94f43', [-110, 66, 110, 66, 110, 110, -110, 110]);
        const x = 54 - lean * 37;
        at(pen, -x, 0, lean * 0.12, 1.35, () => {
          at(pen, 0, 22, 0, 1, () => body(pen, INK, 46, 60));
          face(pen, { skin: '#c98a5c', hair: '#1f1530', cut: 'quiff', eyes: lean > 0.6 ? 'shut' : 'open', mouth: lean > 0.4 ? 'kiss' : 'smile', cheeks: true });
        });
        at(pen, x, 0, -lean * 0.12, 1.35, () => {
          at(pen, 0, 22, 0, 1, () => body(pen, GOLD, 44, 60));
          face(pen, { skin: '#f7cfa6', hair: '#b5472c', cut: 'curls', eyes: lean > 0.6 ? 'shut' : 'open', mouth: lean > 0.4 ? 'kiss' : 'smile', cheeks: true });
        });
        if (lean > 0.93) at(pen, 0, -52, 0, 1 + Math.sin(clock * 12) * 0.08, () => shape(pen, PINK, () => { pen.moveTo(0, 12); pen.bezierCurveTo(-22, -4, -10, -18, 0, -6); pen.bezierCurveTo(10, -18, 22, -4, 0, 12); }));
        // The viewfinder.
        for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) stroke(pen, '#fff', 4, () => { pen.moveTo(sx * 62, sy * 34 + 2); pen.lineTo(sx * 62, sy * 52 + 2); pen.lineTo(sx * 44, sy * 52 + 2); });
        if (verdict !== null && ago < 0.25) {
          pen.fillStyle = `rgb(255 255 255 / ${1 - ago * 4})`;
          pen.fillRect(-110, -110, 220, 220);
        }
      },
    };
  },
};

export const grandad: Task = {
  id: 'grandad',
  order: 'Wake him up!',
  how: 'Tap his nose, over and over, until he wakes.',
  seconds: 4,
  ground: '#3fa7a0',
  done: 'Grandad was awake for it. He says he was awake all along.',
  undone: 'Grandad slept through it, with his mouth open.',
  start({ pace }) {
    let awake = 0;
    let honk = 0;
    return {
      step(seconds, hand, cue) {
        honk = Math.max(0, honk - seconds * 5);
        awake = Math.max(0, awake - 0.13 * pace * seconds);
        if (hand.pressed && near(hand, 0, -4, 34)) {
          awake += 0.17;
          honk = 1;
          cue('honk');
        }
        return awake >= 1 ? true : undefined;
      },
      guide: (hand, time) => ({ x: 0, y: 0, down: near(hand, 0, -4, 20) && Math.floor(time * 13) % 2 === 0 }),
      draw(pen, { verdict, time, ago }) {
        shape(pen, '#8b2f3c', () => pen.roundRect(-78, -74, 156, 170, 34));
        shape(pen, '#a8414f', () => pen.roundRect(-94, 14, 34, 90, 16));
        shape(pen, '#a8414f', () => pen.roundRect(60, 14, 34, 90, 16));
        const breath = Math.sin(time * 2.4) * (verdict ? 0 : 1);
        at(pen, 0, 58 + breath, 0, 1, () => body(pen, '#6d7f58', 104, 60));
        const start = verdict ? Math.max(0, 1 - ago * 4) * 12 : 0;
        at(pen, 0, -8 - start, breath * 0.03, 2.5, () => {
          face(pen, { skin: '#f7cfa6', cut: 'bald', eyes: verdict ? 'wide' : 'shut', mouth: verdict ? 'oh' : 'flat', moustache: '#f4f4f4', brow: verdict ? 'up' : 'cross', cheeks: true });
          for (const side of [-1, 1]) shape(pen, '#f4f4f4', () => { pen.moveTo(side * 16, -8); pen.bezierCurveTo(side * 26, -12, side * 26, 6, side * 17, 6); pen.closePath(); }, 1.6);
          const red = Math.round(150 - awake * 90);
          oval(pen, `rgb(238 ${red} ${red})`, 0, 3, 6 + honk * 2.5, 5.5 - honk * 1.5, 1.8);
        });
        if (!verdict) for (let i = 0; i < 3; i++) {
          const rise = (time * 0.5 + i / 3) % 1;
          write(pen, 'z', 44 + rise * 26, -40 - rise * 44, 10 + rise * 14, PAPER);
        }
      },
    };
  },
};

export const zip: Task = {
  id: 'zip',
  order: 'Zip her up!',
  how: 'Take hold of the zip at the bottom, and draw it up along the curve.',
  seconds: 5,
  ground: '#f9b4d2',
  done: 'Aunt Beryl was done up in time, and she stayed done up.',
  undone: 'Aunt Beryl spent midnight with her back to a wall.',
  start({ chance }) {
    const bend = between(chance, 15, 24) * (chance() < 0.5 ? -1 : 1);
    const curve = (t: number): [number, number] => [Math.sin(t * Math.PI * 2) * bend, 62 - t * 106];
    let t = 0;
    let held = false;
    return {
      step(seconds, hand, cue) {
        const [x, y] = curve(t);
        if (hand.pressed && near(hand, x, y, 24)) held = true;
        if (!hand.down) held = false;
        if (!held) return undefined;
        let best = t;
        let least = Infinity;
        for (let to = Math.max(0, t - 0.04); to <= 1; to += 0.01) {
          const [px, py] = curve(to);
          // Pulling on past the collar is only keen.
          const far = Math.hypot(hand.x - px, clamp(hand.y, -44, 62) - py);
          if (far < least) [best, least] = [to, far];
        }
        // It catches in the cloth when it's pulled sideways.
        if (least > 34) {
          held = false;
          cue('squeak');
          return undefined;
        }
        if (least < 22) {
          // However quick the hand is, the zip goes tooth by tooth.
          if (Math.abs(best - t) > 0.008) cue('zip');
          t = clamp(best, t - 3 * seconds, t + 3 * seconds);
        }
        return t >= 0.985 ? true : undefined;
      },
      pose: () => 'grip',
      place: (hand) => { const [x, y] = curve(t); return held ? [x, y + 12] : [hand.x, hand.y]; },
      guide: (hand) => { const [x, y] = curve(clamp(held ? t + 0.05 : t, 0, 1)); return { x, y, down: held || near(hand, x, y, 9) }; },
      draw(pen, { verdict }) {
        // Seen from behind, looking over her shoulder at whoever is so slow.
        shape(pen, '#f7cfa6', () => pen.roundRect(-16, -70, 32, 40, 10));
        shape(pen, '#f7cfa6', () => { pen.moveTo(-60, -18); pen.bezierCurveTo(-52, -46, -20, -46, 0, -46); pen.bezierCurveTo(20, -46, 52, -46, 60, -18); pen.lineTo(52, 40); pen.lineTo(-52, 40); });
        shape(pen, '#7b3fa0', () => {
          pen.moveTo(-60, -20);
          pen.bezierCurveTo(-54, 10, -44, 20, -46, 40);
          pen.bezierCurveTo(-52, 60, -84, 80, -86, 110);
          pen.lineTo(86, 110);
          pen.bezierCurveTo(84, 80, 52, 60, 46, 40);
          pen.bezierCurveTo(44, 20, 54, 10, 60, -20);
          pen.bezierCurveTo(40, -34, 20, -40, 0, -46);
          pen.bezierCurveTo(-20, -40, -40, -34, -60, -20);
        });
        for (let i = 0; i < 16; i++) oval(pen, '#9d5ec2', Math.sin(i * 5.1) * 50, 4 + ((i * 29) % 100), 3, 3, 0);
        // Still open above the zip, and wider the further it has to go.
        const open = (1 - t) * 17;
        const along = Array.from({ length: 21 }, (_, i) => t + ((1 - t) * i) / 20);
        if (t < 0.98) shape(pen, '#f7cfa6', () => {
          for (const at of along) { const [x, y] = curve(at); pen.lineTo(x - open * Math.sqrt((at - t) / (1 - t + 0.001)), y); }
          for (const at of along.reverse()) { const [x, y] = curve(at); pen.lineTo(x + open * Math.sqrt((at - t) / (1 - t + 0.001)), y); }
        }, 2.6);
        stroke(pen, '#e8d9ff', 4, () => { for (let i = 0; i <= 20; i++) pen.lineTo(...curve((t * i) / 20)); });
        if (t < 0.98) stroke(pen, 'rgb(255 255 255 / 80%)', 2, () => { pen.setLineDash([3, 6]); for (let i = 0; i <= 20; i++) pen.lineTo(...curve(t + ((1 - t) * i) / 20)); });
        pen.setLineDash([]);
        const [x, y] = curve(t);
        box(pen, GOLD, x - 7, y - 5, 14, 11, 3);
        oval(pen, GOLD, x, y + 13, 4.5, 7);
        at(pen, 4, -76, 0.1, 1.1, () => {
          face(pen, { skin: '#f7cfa6', hair: '#c9c2d8', cut: 'curls', eyes: verdict ? 'happy' : 'open', mouth: verdict ? 'grin' : 'flat', brow: verdict ? 'up' : 'cross', cheeks: true });
          for (const side of [-1, 1]) oval(pen, GOLD, side * 17, 12, 3.4);
        });
      },
    };
  },
};

export const oldYear: Task = {
  id: 'old-year',
  order: 'Push him out!',
  how: 'The old year won’t leave. Hold, and push him to the right until he’s through the door.',
  seconds: 4.8,
  ground: '#c9a4f0',
  done: 'The old year left by the front door, complaining.',
  undone: 'The old year’s still in the kitchen, telling somebody about March.',
  start({ pace }) {
    let x = -8;
    let pushed = 0;
    let behind = false;
    return {
      step(seconds, hand, cue) {
        const before = x;
        // Once there's a hand on his back, it stays there until it's lifted.
        behind = hand.down && (behind || (Math.abs(hand.y - 12) < 62 && hand.x < x + 26));
        if (behind && hand.x + 24 > x) x = Math.min(x + 58 * seconds, Math.max(x, hand.x + 24));
        if (x <= before) x -= 13 * pace * seconds;
        x = Math.max(-44, x);
        pushed = x > before ? pushed + seconds : 0;
        if (pushed > 0.3) {
          pushed = 0;
          cue('step');
        }
        if (x < 74) return undefined;
        cue('thud');
        return true;
      },
      pose: () => 'flat',
      guide: (hand) => ({ x: hand.x > x - 16 && !hand.down ? x - 40 : x - 8, y: hand.x > x - 16 && !hand.down ? 82 : 12, down: hand.x <= x - 12 || pushed > 0 || hand.down }),
      draw(pen, { party, verdict, time }) {
        poly(pen, '#a67bd9', [-110, 72, 110, 72, 110, 110, -110, 110]);
        box(pen, '#1d2553', 52, -52, 60, 124, 2);
        for (const [sx, sy] of [[66, -34], [80, -14], [70, 10], [88, -40]] as const) oval(pen, '#fff', sx, sy, 1.6, 1.6, 0);
        shape(pen, null, () => { pen.moveTo(52, 72); pen.lineTo(52, -52); pen.lineTo(112, -52); }, 5, PAPER);
        if (verdict) {
          box(pen, '#b5472c', 52, -52, 60, 124, 2);
          oval(pen, GOLD, 62, 14, 3.6);
          return;
        }
        const shuffleBy = Math.sin(time * 9) * 3;
        at(pen, x, 0, 0.16, 1, () => {
          limb(pen, '#e9eef5', 6, () => { pen.moveTo(-12, 62); pen.lineTo(-14 + shuffleBy, 72); pen.moveTo(12, 62); pen.lineTo(12 - shuffleBy, 72); });
          shape(pen, '#e9e2f5', () => { pen.moveTo(-14, -8); pen.bezierCurveTo(-28, 20, -30, 50, -28, 66); pen.lineTo(28, 66); pen.bezierCurveTo(30, 40, 22, 10, 14, -8); pen.closePath(); });
          shape(pen, RED, () => { pen.moveTo(-18, 0); pen.lineTo(24, 52); pen.lineTo(12, 60); pen.lineTo(-24, 14); pen.closePath(); });
          at(pen, 1, 30, 0.88, 1, () => write(pen, String(party.year - 1), 0, 0.5, 11, PAPER));
          at(pen, 0, -24, -0.1, 1.15, () => face(pen, { skin: '#f3c39b', cut: 'bald', eyes: 'open', mouth: 'flat', brow: 'cross', beard: '#f4f4f4', moustache: '#ffffff' }));
        });
      },
    };
  },
};

interface Caller extends Face {
  readonly tall: boolean;
  readonly coat: string;
  readonly gift: 'coal' | 'fish' | 'teapot';
}

export const firstFoot: Task = {
  id: 'first-foot',
  order: 'The tall dark one!',
  how: 'In Scotland the first one in should be tall and dark, and bring coal. Tap the right caller.',
  seconds: 3.6,
  careful: true,
  ground: '#5b8def',
  done: 'A tall dark stranger came in first, with a lump of coal. That’s luck, and heating.',
  undone: 'The first one over the doorstep was Derek. It’s going to be a Derek sort of year.',
  start({ chance }) {
    const callers: Caller[] = shuffle(chance, [
      { tall: true, skin: '#c98a5c', hair: '#1f1530', cut: 'quiff', eyes: 'open', mouth: 'smile', coat: '#3a3f6b', gift: 'coal' },
      { tall: true, skin: '#f7cfa6', hair: '#f2d06b', cut: pick(chance, ['short', 'long'] as const), eyes: 'open', mouth: 'grin', coat: '#7b3fa0', gift: 'fish' },
      { tall: false, skin: '#c98a5c', hair: '#1f1530', cut: pick(chance, ['short', 'bun'] as const), eyes: 'open', mouth: 'grin', coat: '#c8452b', gift: 'teapot' },
    ]);
    let chosen: number | null = null;
    const spot = (i: number): number => (i - 1) * 54;
    return {
      step(_, hand, cue) {
        if (!hand.pressed) return undefined;
        const found = callers.findIndex((_, i) => Math.abs(hand.x - spot(i)) < 26 && Math.abs(hand.y) < 82);
        if (found < 0) return undefined;
        chosen = found;
        cue('thud');
        return callers[found]!.gift === 'coal';
      },
      guide: (hand) => { const x = spot(callers.findIndex(({ gift }) => gift === 'coal')); return { x, y: 10, down: near(hand, x, 10, 8) }; },
      draw(pen, { verdict, time }) {
        poly(pen, '#e8eefc', [-110, 66, 110, 66, 110, 110, -110, 110]);
        pen.fillStyle = '#fff';
        for (let i = 0; i < 26; i++) {
          pen.beginPath();
          pen.arc(((i * 47 + Math.sin(time + i) * 6) % 200) - 100, ((i * 31 + time * 24) % 170) - 100, 1.8, 0, Math.PI * 2);
          pen.fill();
        }
        callers.forEach((caller, i) => {
          const lift = chosen === i ? 1.08 : 1;
          const head = caller.tall ? -44 : 4;
          at(pen, spot(i), 72, Math.sin(time * 2 + i) * 0.02, lift, () => {
            pen.translate(0, -72);
            at(pen, 0, head + 22, 0, 1, () => body(pen, caller.coat, 40, 50 - head));
            at(pen, 0, head, 0, 1, () => face(pen, { ...caller, mouth: chosen === i ? (verdict ? 'grin' : 'oh') : caller.mouth }));
            at(pen, 0, head + 48, 0, 1, () => {
              if (caller.gift === 'coal') poly(pen, INK, [-11, 6, -8, -7, 3, -10, 11, -2, 9, 8, -2, 10], 2);
              else if (caller.gift === 'fish') {
                poly(pen, '#a9d5e8', [10, 0, 19, -7, 19, 7], 2.4);
                oval(pen, '#a9d5e8', -2, 0, 14, 7, 2.4);
                oval(pen, INK, -10, -1, 1.6, 1.6, 0);
              } else {
                oval(pen, PINK, 0, 1, 11, 9, 2.4);
                stroke(pen, INK, 2.6, () => { pen.moveTo(-10, 1); pen.quadraticCurveTo(-18, -2, -18, -9); pen.moveTo(10, -4); pen.quadraticCurveTo(20, 1, 10, 6); });
              }
            });
          });
        });
        for (const x of [-27, 27]) stroke(pen, 'rgb(255 255 255 / 40%)', 2, () => { pen.moveTo(x, -70); pen.lineTo(x, 60); });
      },
    };
  },
};

export const uncle: Task = {
  id: 'uncle',
  order: 'Cover him!',
  how: 'The popper points at the hand. Tap to fire it at the man who isn’t enjoying himself.',
  seconds: 4.4,
  careful: true,
  ground: '#ffb347',
  done: 'Uncle Clive was covered in streamers, and very nearly smiled.',
  undone: 'Uncle Clive remains uncovered. He’s asked for his coat.',
  start({ chance, pace }) {
    let clock = between(chance, 0, 6);
    let ready = 0;
    let shot: { angle: number; age: number } | null = null;
    let aim = -Math.PI / 2;
    let hitAt = 0;
    const spot = (): number => Math.sin(clock * 1.15 * pace) * 54;
    return {
      step(seconds, hand, cue) {
        clock += seconds;
        ready -= seconds;
        if (Math.hypot(hand.x, hand.y - 74) > 6) aim = Math.atan2(Math.min(hand.y, 60) - 74, hand.x);
        if (hand.pressed && ready <= 0) {
          shot = { angle: aim, age: 0 };
          ready = 0.55;
          cue('pop');
        }
        if (!shot) return undefined;
        shot.age += seconds;
        const far = shot.age * 520;
        const [x, y] = [Math.cos(shot.angle) * far, 74 + Math.sin(shot.angle) * far];
        if (Math.abs(x - spot()) < 25 && Math.abs(y + 32) < 34) {
          hitAt = spot();
          cue('pat');
          return true;
        }
        if (far > 230) shot = null;
        return undefined;
      },
      guide: (hand, time) => { const x = spot() + Math.cos(clock * 1.15 * pace) * 13 * pace; return { x, y: -32, down: Math.abs(hand.x - x) < 9 && hand.y < -10 && Math.floor(time * 6) % 2 === 0 }; },
      draw(pen, { verdict, time, ago }) {
        poly(pen, '#e8912a', [-110, 30, 110, 30, 110, 110, -110, 110]);
        const x = verdict ? hitAt : spot();
        at(pen, x, -34, verdict ? 0 : Math.sin(time * 8) * 0.03, 1.15, () => {
          at(pen, 0, 22, 0, 1, () => body(pen, '#7d8597', 50, 34));
          face(pen, { skin: '#f3c39b', hair: '#6b6b6b', cut: 'short', eyes: 'open', mouth: verdict && ago > 0.4 ? 'smile' : 'flat', brow: verdict ? 'up' : 'cross', moustache: '#6b6b6b' });
          if (!verdict) return;
          const colours = [RED, GOLD, TEAL, BLUE, PINK];
          for (let i = 0; i < 9; i++) stroke(pen, colours[i % 5]!, 3.4, () => { const s = (i - 4) * 5.4; pen.moveTo(s, -22 + Math.abs(i - 4) * 3); pen.bezierCurveTo(s - 7, -6, s + 9, 6, s - 2, 20 + (i % 3) * 9); });
        });
        if (shot && !verdict) for (let i = 0; i < 9; i++) {
          const far = shot.age * 520 - (i % 3) * 9;
          const angle = shot.angle + (i - 4) * 0.035;
          if (far > 0) box(pen, [RED, GOLD, TEAL, PINK][i % 4]!, Math.cos(angle) * far - 3, 74 + Math.sin(angle) * far - 3, 6, 5, 1, 1.6);
        }
        at(pen, 0, 74, aim + Math.PI / 2, 1, () => {
          shape(pen, TEAL, () => { pen.moveTo(-9, 16); pen.lineTo(-16, -22); pen.lineTo(16, -22); pen.lineTo(9, 16); pen.closePath(); });
          oval(pen, INK, 0, -22, 16, 4.5);
          stroke(pen, GOLD, 4, () => { pen.moveTo(-12, -6); pen.lineTo(12, -6); });
        });
        if (verdict) confetti(pen, ago, x, -40, 16);
      },
    };
  },
};

export const dance: Task = {
  id: 'dance',
  order: 'Dance!',
  how: 'Walk your fingers on to each tile as it lights up. There’s no need to press.',
  seconds: 5,
  ground: '#2a1f5c',
  done: 'You danced. Two fingers, no sense of shame, and the whole room clapped.',
  undone: 'Nobody danced. They stood round the edge and nodded.',
  start({ chance }) {
    const steps: number[] = [];
    while (steps.length < 5) {
      const next = Math.floor(chance() * 9);
      if (next !== (steps.at(-1) ?? 4)) steps.push(next);
    }
    let on = 0;
    const spot = (tile: number): [number, number] => [((tile % 3) - 1) * 42, (Math.floor(tile / 3) - 1) * 34 + 26];
    return {
      step(_, hand, cue) {
        const [x, y] = spot(steps[on]!);
        if (Math.abs(hand.x - x) > 19 || Math.abs(hand.y - y) > 16) return undefined;
        cue('step');
        return ++on === steps.length ? true : undefined;
      },
      pose: () => 'walk',
      guide: () => { const [x, y] = spot(steps[on] ?? 4); return { x, y, down: false }; },
      draw(pen, { time, verdict }) {
        const colours = [RED, GOLD, TEAL, PINK, BLUE];
        for (let i = 0; i < 6; i++) {
          pen.fillStyle = `rgb(255 255 255 / ${7 + 5 * Math.sin(time * 5 + i)}%)`;
          pen.beginPath();
          pen.moveTo(0, -72);
          const way = 0.5 + i * 0.42 + Math.sin(time + i) * 0.1;
          pen.lineTo(Math.cos(way) * 240, -72 + Math.sin(way) * 240);
          pen.lineTo(Math.cos(way + 0.16) * 240, -72 + Math.sin(way + 0.16) * 240);
          pen.fill();
        }
        stroke(pen, PAPER, 2, () => { pen.moveTo(0, -110); pen.lineTo(0, -80); });
        oval(pen, '#cfd8ea', 0, -66, 17);
        for (let i = -1; i < 2; i++) stroke(pen, INK, 1.6, () => { pen.ellipse(0, -66, 17, Math.abs(i * 9), 0, 0, Math.PI * 2); });
        for (let i = -1; i < 2; i++) stroke(pen, INK, 1.6, () => { pen.ellipse(0, -66, Math.abs(((time * 14 + i * 11) % 34) - 17), 17, 0, 0, Math.PI * 2); });
        for (let tile = 0; tile < 9; tile++) {
          const [x, y] = spot(tile);
          const lit = verdict ? Math.floor(time * 8 + tile) % 2 === 0 : steps[on] === tile;
          box(pen, lit ? colours[(verdict ? tile : on) % 5]! : '#4a3d8f', x - 19.5, y - 15.5, 39, 31, 4);
          if (lit && !verdict) stroke(pen, '#fff', 3, () => pen.roundRect(x - 14, y - 10, 28, 20, 3));
        }
      },
    };
  },
};

