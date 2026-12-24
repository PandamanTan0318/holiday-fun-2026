import { at, BODY, box, confetti, face, body, GOLD, INK, limb, oval, PAPER, poly, RED, shape, stroke, write } from '../ink';
import { between, clamp, near, shuffle, type Task } from '../task';

export const fuse: Task = {
  id: 'fuse',
  order: 'Light it!',
  how: 'Hold the match against the end of the fuse until it catches.',
  seconds: 4.4,
  ground: '#2b3a78',
  done: 'The rocket went up. Next door’s cat has moved out.',
  undone: 'The rocket’s still in its milk bottle, damp.',
  start({ chance, pace }) {
    let clock = between(chance, 0, 6);
    let heat = 0;
    const tip = (): [number, number] => [-34 + Math.sin(clock * 1.9 * pace) * 15, 22 + Math.sin(clock * 2.7 * pace) * 13];
    return {
      step(seconds, hand, cue) {
        clock += seconds;
        const [x, y] = tip();
        if (near(hand, x, y - 3, 14)) {
          heat += seconds / 0.55;
          cue('crackle');
        } else heat = Math.max(0, heat - seconds * 0.7);
        return heat >= 1 ? true : undefined;
      },
      pose: () => 'grip',
      place: (hand) => [hand.x + 9, hand.y + 15],
      guide: () => { const [x, y] = tip(); return { x, y: y - 3, down: false }; },
      draw(pen, { hand, verdict, ago, time }) {
        poly(pen, '#e8eefc', [-110, 74, 110, 74, 110, 110, -110, 110]);
        for (let i = 0; i < 18; i++) oval(pen, '#fff', Math.sin(i * 4.3) * 92, Math.cos(i * 7.1) * 50 - 34, 1.4, 1.4, 0);
        const up = verdict ? Math.max(0, ago - 0.2) ** 2 * 420 : 0;
        const [x, y] = tip();
        at(pen, 26, 24 - up, Math.sin(time * 40) * (verdict ? 0.03 : 0), 1, () => {
          limb(pen, '#e0a96d', 4, () => { pen.moveTo(16, -20); pen.lineTo(16, 44); }, 2.4);
          if (verdict) shape(pen, GOLD, () => { pen.moveTo(-10, 30); pen.quadraticCurveTo(0, 64 + Math.sin(time * 50) * 10, 10, 30); }, 2.4);
          box(pen, RED, -14, -34, 28, 62, 3);
          for (const band of [-20, 0, 20]) stroke(pen, PAPER, 5, () => { pen.moveTo(-12, band); pen.lineTo(12, band - 6); });
          poly(pen, GOLD, [-20, -34, 0, -66, 20, -34]);
        });
        if (up < 5) limb(pen, PAPER, 2.6, () => { pen.moveTo(20, 52); pen.bezierCurveTo(4, 76, -16, y + 30, x, y); }, 2);
        box(pen, 'rgb(200 235 240 / 75%)', 30, 40, 24, 38, 7);
        if (heat > 0 && !verdict) for (let i = 0; i < 6; i++) stroke(pen, GOLD, 2.4, () => { const way = i + time * 9; pen.moveTo(x, y); pen.lineTo(x + Math.cos(way) * (6 + heat * 13), y + Math.sin(way) * (6 + heat * 13)); });
        // The match, burning at the hand's own spot.
        limb(pen, '#e8c08a', 3.4, () => { pen.moveTo(hand.x, hand.y); pen.lineTo(hand.x + 9, hand.y + 15); }, 2);
        shape(pen, '#ff8c2e', () => { pen.moveTo(hand.x - 6, hand.y - 1); pen.bezierCurveTo(hand.x - 10, hand.y - 12, hand.x, hand.y - 16, hand.x + Math.sin(time * 17) * 3, hand.y - 25); pen.bezierCurveTo(hand.x + 4, hand.y - 15, hand.x + 10, hand.y - 11, hand.x + 6, hand.y - 1); pen.closePath(); }, 2.4);
        oval(pen, GOLD, hand.x, hand.y - 5, 3, 5, 0);
        if (verdict) confetti(pen, ago - 0.6, 26, -70, 20);
      },
    };
  },
};

export const gramophone: Task = {
  id: 'gramophone',
  order: 'Wind it up!',
  how: 'Hold the handle and go round and round.',
  seconds: 5,
  ground: '#ffd9a0',
  done: 'There was music. There was even some in tune.',
  undone: 'The music ran down in the middle of a slow one, and got slower.',
  start() {
    let turned = 0;
    let angle = 0.6;
    let held = false;
    return {
      step(_, hand, cue) {
        const [cx, cy] = [26, 34];
        const to = Math.atan2(hand.y - cy, hand.x - cx);
        if (hand.pressed && Math.hypot(hand.x - cx, hand.y - cy) < 62) {
          held = true;
          angle = to;
        }
        if (!hand.down) held = false;
        if (!held || Math.hypot(hand.x - cx, hand.y - cy) < 5) return undefined;
        const by = Math.atan2(Math.sin(to - angle), Math.cos(to - angle));
        const before = turned;
        turned += clamp(Math.abs(by), 0, 0.6);
        angle = to;
        if (Math.floor(before / 1.2) !== Math.floor(turned / 1.2)) cue('tick');
        return turned >= Math.PI * 4.4 ? true : undefined;
      },
      pose: () => 'grip',
      place: (hand) => (held ? [26 + Math.cos(angle) * 34, 34 + Math.sin(angle) * 34] : [hand.x, hand.y]),
      guide: (hand) => { const way = Math.atan2(hand.y - 34, hand.x - 26) + 0.55; return { x: 26 + Math.cos(way) * 26, y: 34 + Math.sin(way) * 26, down: true }; },
      draw(pen, { time, verdict }) {
        const spin = clamp(turned / (Math.PI * 4.4), 0, 1);
        const pulse = verdict ? Math.sin(time * 16) * 0.05 : 0;
        poly(pen, '#e8a95f', [-110, 70, 110, 70, 110, 110, -110, 110]);
        at(pen, -34, -34, -0.3, 1 + pulse, () => {
          shape(pen, GOLD, () => { pen.moveTo(12, 42); pen.bezierCurveTo(4, 20, -10, 8, -38, 6); pen.bezierCurveTo(-52, -24, -20, -56, 24, -44); pen.bezierCurveTo(28, -14, 20, 6, 24, 40); pen.closePath(); });
          oval(pen, '#a3512a', -6, -21, 34, 24, 3, -0.42);
          oval(pen, INK, -2, -16, 12, 8, 0, -0.42);
        });
        box(pen, '#8b4a2b', -62, 14, 104, 56, 4);
        box(pen, '#a65f39', -54, 24, 88, 36, 3);
        oval(pen, INK, -10, 12, 46, 8);
        oval(pen, RED, -10, 11, 12, 3, 0);
        // Round the handle's own middle, whatever way it's going.
        const [hx, hy] = [26 + Math.cos(angle) * 34, 34 + Math.sin(angle) * 34];
        limb(pen, '#e9eef5', 6, () => { pen.moveTo(26, 34); pen.lineTo(hx, hy); });
        oval(pen, GOLD, 26, 34, 7);
        oval(pen, RED, hx, hy, 9);
        if (!verdict) stroke(pen, INK, 3, () => { pen.arc(26, 34, 50, angle + 0.35, angle + 1.1); });
        for (let i = 0; i < Math.round(spin * 5); i++) {
          const rise = (time * 0.6 + i * 0.21) % 1;
          write(pen, i % 2 ? '♪' : '♫', -58 + i * 14 + Math.sin(time * 4 + i) * 5, -44 - rise * 36, 17, INK, BODY, 600);
        }
      },
    };
  },
};

export const keys: Task = {
  id: 'keys',
  order: 'Find the keys!',
  how: 'They’re under the coats on the bed. Tap coats to fling them off, then tap the keys.',
  seconds: 5,
  ground: '#7fd1c7',
  done: 'The keys turned up, under the ninth coat.',
  undone: 'Somebody’s locked out. They’re dancing on the doorstep to keep warm.',
  start({ chance }) {
    const colours = shuffle(chance, ['#c8452b', '#3a3f6b', '#d99a2b', '#6d7f58', '#7b3fa0', '#a3512a', '#4d7ea8']);
    const spots = shuffle(chance, [[-40, -26], [2, -34], [42, -22], [-44, 18], [0, 8], [42, 20], [-4, 40]] as [number, number][]);
    const coats = spots.map(([x, y], i) => ({ x: x + between(chance, -4, 4), y: y + between(chance, -4, 4), turn: between(chance, -0.7, 0.7), colour: colours[i]!, off: 0 }));
    const under = coats[Math.floor(chance() * 5)]!;
    const [kx, ky] = [under.x, under.y];
    const covers = (coat: (typeof coats)[number], x: number, y: number): boolean => coat.off === 0 && Math.hypot(x - coat.x, y - coat.y) < 25;
    return {
      step(seconds, hand, cue) {
        for (const coat of coats) if (coat.off > 0) coat.off += seconds;
        if (!hand.pressed) return undefined;
        const top = coats.filter((coat) => covers(coat, hand.x, hand.y)).at(-1);
        if (top) {
          top.off = seconds;
          cue('whoosh');
          return undefined;
        }
        if (!near(hand, kx, ky, 20)) return undefined;
        cue('clink');
        return true;
      },
      guide: (hand, time) => { const top = coats.filter((coat) => covers(coat, kx, ky)).at(-1); return { x: kx, y: ky, down: near(hand, kx, ky, 8) && Math.floor(time * (top ? 6 : 5)) % 2 === 0 }; },
      draw(pen, { verdict, time }) {
        box(pen, PAPER, -84, -60, 168, 130, 10);
        for (let i = 0; i < 4; i++) stroke(pen, '#cfe9e4', 6, () => { pen.moveTo(-80, -30 + i * 26); pen.lineTo(80, -30 + i * 26); });
        for (const x of [-42, 42]) box(pen, '#fff', x - 32, -78, 64, 26, 10);
        const ring = (): void => {
          stroke(pen, INK, 7, () => pen.arc(0, -6, 7, 0, Math.PI * 2));
          stroke(pen, GOLD, 3, () => pen.arc(0, -6, 7, 0, Math.PI * 2));
          for (const turn of [-0.4, 0.35]) at(pen, 0, 0, turn, 1, () => { box(pen, GOLD, -2.5, 0, 5, 20, 1, 2.4); box(pen, GOLD, 2, 13, 5, 4, 0.5, 2); });
        };
        at(pen, kx, ky, verdict ? Math.sin(time * 20) * 0.3 : 0.4, verdict ? 1.7 : 1.1, ring);
        coats.forEach((coat, i) => {
          const gone = coat.off * coat.off;
          if (coat.off > 0.7) return;
          const way = i % 2 ? 1 : -1;
          at(pen, coat.x + way * gone * 420, coat.y - coat.off * 160 + gone * 190, coat.turn + way * coat.off * 5, 1.12, () => {
            shape(pen, coat.colour, () => {
              pen.moveTo(-9, -21);
              pen.lineTo(-29, -8);
              pen.lineTo(-24, 6);
              pen.lineTo(-15, 1);
              pen.lineTo(-18, 25);
              pen.lineTo(18, 25);
              pen.lineTo(15, 1);
              pen.lineTo(24, 6);
              pen.lineTo(29, -8);
              pen.lineTo(9, -21);
              pen.closePath();
            });
            poly(pen, PAPER, [-9, -21, 0, -4, 9, -21], 2);
            stroke(pen, INK, 2, () => { pen.moveTo(0, -4); pen.lineTo(0, 25); });
            for (const y of [6, 16]) oval(pen, INK, 5, y, 1.8, 1.8, 0);
          });
        });
      },
    };
  },
};

export const dog: Task = {
  id: 'dog',
  order: 'Calm him down!',
  how: 'He’s frightened of the bangs. Hold and stroke him, back and forth.',
  seconds: 4.8,
  ground: '#ffd2c2',
  done: 'Biscuit slept through the fireworks with his chin on somebody’s shoe.',
  undone: 'Biscuit’s under the bath, and he’s taken the ham.',
  start({ chance, pace }) {
    let calm = 0;
    let bang = between(chance, 0.5, 0.9);
    let start = 0;
    return {
      step(seconds, hand, cue) {
        start = Math.max(0, start - seconds * 3);
        bang -= seconds * pace;
        if (bang < 0) {
          bang = 1.5;
          start = 1;
          calm = Math.max(0, calm - 0.12);
          cue('pop');
        }
        if (hand.down && ((hand.x + 6) / 80) ** 2 + ((hand.y - 16) / 56) ** 2 < 1) {
          calm += Math.min(Math.hypot(hand.dx, hand.dy), 9) / 390;
          if (Math.abs(hand.dx) > 2) cue('pat');
        }
        return calm >= 1 ? true : undefined;
      },
      pose: () => 'flat',
      guide: (hand, time) => ({ x: -6 + (Math.floor(time * 5) % 2 ? 48 : -48), y: 18, down: Math.abs(hand.x) < 70 }),
      draw(pen, { verdict, time }) {
        box(pen, '#4a3d8f', 24, -84, 52, 48, 3);
        stroke(pen, PAPER, 4, () => { pen.moveTo(50, -84); pen.lineTo(50, -36); pen.moveTo(24, -60); pen.lineTo(76, -60); });
        if (start > 0) for (let i = 0; i < 8; i++) stroke(pen, GOLD, 3, () => { const way = (i / 8) * Math.PI * 2; pen.moveTo(62 + Math.cos(way) * 4, -72 + Math.sin(way) * 4); pen.lineTo(62 + Math.cos(way) * (18 - start * 10), -72 + Math.sin(way) * (18 - start * 10)); });
        oval(pen, RED, 0, 74, 88, 15);
        const shake = verdict ? 0 : Math.sin(time * 55) * (1 - calm) * 1.8 - start * 6;
        const sink = calm * 8;
        at(pen, shake, sink, 0, 1, () => {
          limb(pen, '#c98a4b', 9, () => { pen.moveTo(60, 46); pen.quadraticCurveTo(82, 30 + (verdict ? Math.sin(time * 14) * 12 : 30), 78, 16 + (verdict ? Math.sin(time * 14) * 14 : 44)); });
          shape(pen, '#e0a05c', () => { pen.moveTo(-34, 66); pen.bezierCurveTo(-44, 10, 0, 0, 30, 10); pen.bezierCurveTo(72, 18, 74, 66, 66, 68); pen.closePath(); });
          oval(pen, '#c98a4b', 34, 28, 14, 10, 0);
          for (const x of [-26, 48]) shape(pen, '#e0a05c', () => pen.roundRect(x, 58, 26, 13, 6));
          at(pen, -36, 8, 0, 1.5, () => {
            oval(pen, '#e0a05c', 0, 0, 20, 18);
            const ear = verdict ? 6 : -14 * (1 - calm) - start * 6 + 6;
            for (const side of [-1, 1]) shape(pen, '#8a5630', () => { pen.moveTo(side * 13, -13); pen.bezierCurveTo(side * 30, -18 + ear, side * 30, 4 + ear, side * 20, 10 + ear); pen.bezierCurveTo(side * 16, 2, side * 18, -4, side * 13, -13); }, 2.2);
            oval(pen, PAPER, 0, 8, 11, 8.5, 2.2);
            oval(pen, INK, 0, 4, 4, 2.8, 0);
            for (const x of [-7, 7]) {
              if (calm > 0.7) stroke(pen, INK, 2.2, () => pen.arc(x, -4, 3.4, 0.3, Math.PI - 0.3));
              else {
                oval(pen, '#fff', x, -4, 4.6, 5.4, 1.8);
                oval(pen, INK, x + 1, -5, 1.8, 2.2, 0);
              }
            }
            stroke(pen, INK, 2, () => { if (calm > 0.7) { pen.arc(-2.5, 9, 2.6, 0, Math.PI); pen.moveTo(5, 9); pen.arc(2.5, 9, 2.6, 0, Math.PI); } else { pen.moveTo(-5, 12); pen.quadraticCurveTo(-2, 9, 0, 12); pen.quadraticCurveTo(2, 15, 5, 12); } });
          });
        });
      },
    };
  },
};

export const picture: Task = {
  id: 'picture',
  order: 'Straighten it!',
  how: 'Hold the picture and turn it until it’s level, then let go.',
  seconds: 4.4,
  ground: '#6d9f71',
  done: 'Great-aunt Maud was hung straight. She still looks cross, but level.',
  undone: 'Great-aunt Maud was left crooked, and she knows who did it.',
  start({ chance }) {
    let angle = between(chance, 0.3, 0.55) * (chance() < 0.5 ? -1 : 1);
    let held: number | null = null;
    let steady = 0;
    return {
      step(seconds, hand, cue) {
        const to = Math.atan2(hand.y - -58, hand.x);
        if (hand.pressed && Math.hypot(hand.x, hand.y + 58) > 12) held = to;
        if (!hand.down) held = null;
        if (held !== null) {
          const by = to - held;
          angle = clamp(angle + Math.atan2(Math.sin(by), Math.cos(by)), -0.8, 0.8);
          held = to;
        }
        const level = Math.abs(angle) < 0.055;
        steady = level && Math.hypot(hand.dx, hand.dy) < 1.6 ? steady + seconds : 0;
        if ((!level || hand.down) && steady < 0.3) return undefined;
        cue('squeak');
        return true;
      },
      pose: () => 'grip',
      guide: (hand) => ({ x: hand.down ? clamp(hand.x + Math.sin(angle) * 92, -80, 80) : 0, y: 34, down: hand.down ? Math.abs(angle) > 0.03 : hand.y > 25 && Math.abs(angle) > 0.055 }),
      draw(pen, { verdict }) {
        for (let i = -5; i < 6; i++) stroke(pen, '#7fb183', 5, () => { pen.moveTo(i * 20, -110); pen.lineTo(i * 20, 78); });
        poly(pen, '#e8dcc0', [-110, 78, 110, 78, 110, 110, -110, 110]);
        const turn = verdict ? 0 : angle;
        at(pen, 0, -72, turn, 1, () => {
          stroke(pen, INK, 2.6, () => { pen.moveTo(-34, 30); pen.lineTo(0, 0); pen.lineTo(34, 30); });
          box(pen, GOLD, -48, 28, 96, 104, 4);
          box(pen, '#41304f', -37, 39, 74, 82, 2);
          pen.save();
          pen.beginPath();
          pen.rect(-36, 40, 72, 80);
          pen.clip();
          at(pen, 0, 104, 0, 1, () => body(pen, '#1f1530', 66, 40));
          at(pen, 0, 78, 0, 1.2, () => face(pen, { skin: '#f3d9c0', hair: '#bdb6c9', cut: 'bun', eyes: verdict ? 'open' : 'shut', mouth: verdict ? 'flat' : 'sad', brow: 'cross' }));
          pen.restore();
        });
        oval(pen, INK, 0, -73, 3.4, 3.4, 0);
        // What level looks like, for comparison.
        box(pen, '#a65f39', -110, 70, 220, 9, 0);
      },
    };
  },
};
