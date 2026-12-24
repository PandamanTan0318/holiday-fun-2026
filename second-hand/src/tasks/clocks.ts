import { at, BLUE, BODY, body, box, confetti, DISPLAY, face, GOLD, INK, limb, oval, PAPER, PINK, poly, RED, shape, shout, stroke, TEAL, write } from '../ink';
import { between, clamp, near, pick, shuffle, type Task } from '../task';

export const button: Task = {
  id: 'button',
  order: 'Don’t.',
  how: 'Whatever you do, don’t press the button. Wait.',
  seconds: 3.4,
  careful: true,
  patience: true,
  ground: '#fff0b8',
  done: 'Nobody pressed the button. Nobody will ever know what it did.',
  undone: 'Somebody pressed the button. We’re not to talk about it.',
  start({ chance }) {
    const signs = shuffle(chance, ['Go on.', 'Just once.', 'It’s very smooth.', 'Nobody’s looking.', 'It might be cake.', 'Everyone else has.']);
    let clock = 0;
    let pressed = false;
    return {
      step(seconds, hand, cue) {
        clock += seconds;
        // Fingers that were still busy with the last thing get a moment to stop.
        if (clock < 0.45 || !hand.pressed || !near(hand, 0, 22, 46)) return undefined;
        pressed = true;
        cue('bong');
        return false;
      },
      guide: () => ({ x: 70, y: -20, down: false }),
      draw(pen, { time, verdict }) {
        const throb = pressed ? 0 : Math.sin(time * 7) * 2;
        oval(pen, '#8d93a8', 0, 42, 66, 30);
        oval(pen, '#b9bfd0', 0, 34, 66, 30);
        shape(pen, '#b3262d', () => { pen.ellipse(0, 28, 46, 20, 0, 0, Math.PI); pen.lineTo(-46, pressed ? 20 : 4 - throb); pen.ellipse(0, pressed ? 20 : 4 - throb, 46, 20, 0, Math.PI, 0, true); pen.closePath(); });
        oval(pen, RED, 0, pressed ? 20 : 4 - throb, 46, 20);
        stroke(pen, '#ff9a92', 4, () => pen.ellipse(-4, (pressed ? 18 : 2) - throb, 34, 12, 0, Math.PI * 1.05, Math.PI * 1.45));
        const sign = verdict === false ? 'Oh, you did.' : verdict ? 'Hmph.' : signs[Math.floor(clock / 1.15) % signs.length]!;
        box(pen, PAPER, -64, -70, 128, 34, 8);
        poly(pen, PAPER, [-8, -37, 0, -24, 8, -37], 3, false);
        write(pen, sign, 0, -52, 16, INK, BODY, 600);
        if (verdict === false) for (let i = 0; i < 12; i++) stroke(pen, GOLD, 4, () => { const way = (i / 12) * Math.PI * 2; pen.moveTo(Math.cos(way) * 60, 16 + Math.sin(way) * 34); pen.lineTo(Math.cos(way) * 82, 16 + Math.sin(way) * 54); });
      },
    };
  },
};

export const year: Task = {
  id: 'year',
  order: ({ year }) => `Make it ${year}!`,
  how: 'Tap a number to turn it on by one, until the year’s right.',
  seconds: 4.8,
  ground: '#ee6c5b',
  done: 'The calendar was right on the very first day, which is a record.',
  undone: 'The calendar was wrong until some time in April.',
  start({ chance, party }) {
    const wanted = [...String(party.year)].map(Number);
    const digits = [...wanted];
    // The last always needs turning, and one other.
    const other = Math.floor(chance() * 3);
    digits[3] = (wanted[3]! + 10 - 1 - Math.floor(chance() * 2)) % 10;
    digits[other] = (wanted[other]! + 10 - 1 - Math.floor(chance() * 2)) % 10;
    const flips = [0, 0, 0, 0];
    let right = 0;
    const spot = (i: number): number => (i - 1.5) * 41;
    return {
      step(seconds, hand, cue) {
        for (let i = 0; i < 4; i++) flips[i] = Math.max(0, flips[i]! - seconds * 7);
        const found = hand.pressed ? digits.findIndex((_, i) => Math.abs(hand.x - spot(i)) < 20.5 && Math.abs(hand.y - 4) < 44) : -1;
        if (found >= 0) {
          digits[found] = (digits[found]! + 1) % 10;
          flips[found] = 1;
          cue('tick');
        }
        right = digits.every((digit, i) => digit === wanted[i]) ? right + seconds : 0;
        return right > 0.22 ? true : undefined;
      },
      guide: (hand, time) => { const i = Math.max(0, digits.findIndex((digit, n) => digit !== wanted[n])); return { x: spot(i), y: 4, down: near(hand, spot(i), 4, 14) && digits[i] !== wanted[i] && Math.floor(time * 8) % 2 === 0 }; },
      draw(pen, { verdict, ago }) {
        box(pen, '#8b2f3c', -90, -44, 180, 96, 10);
        for (const x of [-54, 54]) limb(pen, '#e9eef5', 5, () => { pen.moveTo(x, -58); pen.lineTo(x, -34); }, 2.6);
        digits.forEach((digit, i) => {
          const x = spot(i);
          box(pen, PAPER, x - 18, -30, 36, 68, 4);
          write(pen, String(digit), x, 6, 40, digit === wanted[i] ? INK : RED);
          stroke(pen, INK, 2, () => { pen.moveTo(x - 18, 4); pen.lineTo(x + 18, 4); });
          if (flips[i]) shape(pen, '#ffe9c4', () => pen.rect(x - 18, 4 - 34 * flips[i]!, 36, 34 * flips[i]!));
        });
        if (verdict) confetti(pen, ago, 0, -20);
      },
    };
  },
};

export const pigeons: Task = {
  id: 'pigeons',
  order: 'Mind the pigeons!',
  how: 'The ball’s coming down the tower. Move from side to side, and take it through the gaps.',
  seconds: 4.8,
  ground: '#a9d8ff',
  done: 'The ball came down on time, and so did all the pigeons.',
  undone: 'The ball met a pigeon. The pigeon won.',
  start({ chance, pace }) {
    const speed = 92 * pace;
    let last = 0;
    const rows = Array.from({ length: 4 }, (_, i) => {
      const way = last > 12 ? -1 : last < -12 ? 1 : chance() < 0.5 ? -1 : 1;
      last = clamp(last + way * between(chance, 28, 50), -44, 44);
      return { y: 78 + i * 88, gap: last, passed: false };
    });
    let down = 0;
    let x = 0;
    const Y = -26;
    return {
      step(seconds, hand, cue) {
        down += speed * seconds;
        // It hangs from a rope, so it takes a moment to follow.
        x += (clamp(hand.x, -72, 72) - x) * Math.min(1, 13 * seconds);
        for (const row of rows) {
          const y = row.y - down;
          if (Math.abs(y - Y) < 15 && Math.abs(x - row.gap) > 24) {
            cue('smash');
            return false;
          }
          if (!row.passed && y < Y - 15) {
            row.passed = true;
            cue('whoosh');
          }
        }
        return rows.at(-1)!.passed ? true : undefined;
      },
      pose: () => 'grip',
      guide: () => ({ x: rows.find(({ passed }) => !passed)?.gap ?? 0, y: 20, down: false }),
      draw(pen, { time, verdict, ago }) {
        poly(pen, '#d9c7a8', [-26, -110, 26, -110, 26, 110, -26, 110]);
        for (let i = 0; i < 8; i++) {
          const y = ((i * 32 - down) % 256 + 256) % 256 - 120;
          stroke(pen, '#b9a47e', 2.5, () => { pen.moveTo(-24, y); pen.lineTo(24, y); pen.moveTo(i % 2 ? -8 : 10, y); pen.lineTo(i % 2 ? -8 : 10, y + 32); });
        }
        rows.forEach((row, n) => {
          const y = row.y - down;
          if (y < -120 || y > 120) return;
          for (let bird = -110; bird <= 110; bird += 27) {
            const bx = bird + (n % 2) * 9;
            if (Math.abs(bx - row.gap) < 37) continue;
            const flap = Math.sin(time * 16 + bird);
            const scare = verdict === false ? ago * 90 : 0;
            at(pen, bx + Math.sign(bx) * scare, y - scare, 0, 1, () => {
              oval(pen, '#8d93b5', 0, 0, 12, 8);
              oval(pen, '#6f78a3', 9, -7, 5.4);
              poly(pen, GOLD, [13, -8, 19, -6, 13, -4], 1.8);
              oval(pen, '#fff', 10, -8, 1.8, 1.8, 0);
              shape(pen, '#b9bfe0', () => { pen.moveTo(5, -3); pen.quadraticCurveTo(-4, -6 - flap * 15, -14, -4 - flap * 13); pen.quadraticCurveTo(-8, 4, 5, -3); }, 2.4);
            });
          }
        });
        stroke(pen, INK, 2.6, () => { pen.moveTo(x * 0.4, -110); pen.lineTo(x, Y - 15); });
        oval(pen, GOLD, x, Y, 15);
        for (const way of [-1, 1]) stroke(pen, INK, 1.6, () => pen.ellipse(x, Y, 6, 15, 0, way < 0 ? Math.PI / 2 : -Math.PI / 2, way < 0 ? Math.PI * 1.5 : Math.PI / 2));
        stroke(pen, INK, 1.6, () => { pen.moveTo(x - 15, Y); pen.lineTo(x + 15, Y); });
        oval(pen, '#fff', x - 6, Y - 7, 3, 3, 0);
        if (verdict === false) for (let i = 0; i < 7; i++) at(pen, x + Math.cos(i) * ago * 60, Y + Math.sin(i) * ago * 60, i + ago * 4, 1, () => shape(pen, '#b9bfe0', () => pen.ellipse(0, 0, 7, 2.6, 0, 0, Math.PI * 2), 1.6));
      },
    };
  },
};

export const wireless: Task = {
  id: 'wireless',
  order: 'Tune it in!',
  how: 'Move from side to side until the crackle clears, and stay there.',
  seconds: 5,
  ground: '#d6f0a0',
  done: 'Everybody heard the chimes, live, from a clock that isn’t you. You’re over it.',
  undone: 'They welcomed the new year with the shipping forecast.',
  start({ chance }) {
    let target = between(chance, -60, 60);
    if (Math.abs(target) < 18) target += target < 0 ? -22 : 22;
    let x = 0;
    let good = 0;
    const clear = (): number => Math.exp(-(((x - target) / 17) ** 2));
    return {
      step(seconds, hand, cue) {
        x = clamp(hand.x, -70, 70);
        const near = Math.abs(x - target) < 7;
        good = near ? good + seconds : Math.max(0, good - seconds * 2);
        if (!near) cue('crackle');
        if (good < 0.5) return undefined;
        cue('bong');
        return true;
      },
      pose: () => 'grip',
      place: () => [x * 0.7, 56],
      guide: () => ({ x: target, y: 40, down: false }),
      draw(pen, { party, time, verdict }) {
        const signal = verdict ? 1 : clear();
        const telly = party.year >= 1950;
        poly(pen, '#a8cf62', [-110, 72, 110, 72, 110, 110, -110, 110]);
        if (telly) stroke(pen, INK, 3, () => { pen.moveTo(0, -52); pen.lineTo(-26, -84); pen.moveTo(0, -52); pen.lineTo(26, -84); });
        shape(pen, party.year >= 1999 ? '#6c7486' : '#a65f39', () => telly ? pen.roundRect(-72, -54, 144, 112, 12) : (pen.moveTo(-60, 58), pen.lineTo(-60, -16), pen.bezierCurveTo(-60, -84, 60, -84, 60, -16), pen.lineTo(60, 58), pen.closePath()));
        pen.save();
        pen.beginPath();
        if (telly) pen.roundRect(-58, -44, 116, 74, 12);
        else pen.arc(0, -14, 34, 0, Math.PI * 2);
        pen.fillStyle = telly ? '#cfe6ea' : GOLD;
        pen.fill();
        pen.clip();
        if (telly) {
          at(pen, (1 - signal) * Math.sin(time * 50) * 16, -8, 0, 1.15, () => {
            at(pen, 0, 24, 0, 1, () => body(pen, '#3a3f6b', 52, 40));
            face(pen, { skin: '#f3c39b', hair: '#3a2a2a', cut: 'quiff', eyes: 'happy', mouth: Math.sin(time * 14) > 0 ? 'grin' : 'smile' });
          });
        } else for (let i = -4; i < 5; i++) stroke(pen, '#8a5630', 4, () => { pen.moveTo(i * 9, -50); pen.lineTo(i * 9, 24); });
        // Snow, the other kind.
        for (let i = 0; i < (1 - signal) * 120; i++) {
          pen.fillStyle = i % 2 ? INK : '#fff';
          const spin = Math.floor(time * 24) * 17;
          pen.fillRect((((i * 53 + spin * 7) % 120) - 60), (((i * 31 + spin * 3) % 90) - 52), 9, 3.4);
        }
        pen.restore();
        stroke(pen, INK, 3, () => { if (telly) pen.roundRect(-58, -44, 116, 74, 12); else pen.arc(0, -14, 34, 0, Math.PI * 2); });
        box(pen, PAPER, -56, telly ? 36 : 32, 112, 15, 3);
        for (let i = 0; i <= 14; i++) stroke(pen, INK, 1.6, () => { pen.moveTo(-49 + i * 7, telly ? 38 : 34); pen.lineTo(-49 + i * 7, telly ? 43 : 39); });
        poly(pen, RED, [x * 0.7 - 4, telly ? 54 : 50, x * 0.7, telly ? 37 : 33, x * 0.7 + 4, telly ? 54 : 50], 2);
        if (signal > 0.5) for (let i = 0; i < 3; i++) stroke(pen, INK, 3, () => { const r = 12 + i * 9 + ((time * 14) % 9); pen.moveTo(74 + r, -20); pen.arc(66, -8, r, -0.7, 0.7); });
      },
    };
  },
};

const VERSES: readonly (readonly [string, string])[] = [
  ['Should auld acquaintance be forgot…', 'and never brought to mind'],
  ['We’ll tak a cup o’ kindness yet…', 'for auld lang syne'],
  ['And surely ye’ll be your pint-stowp…', 'and surely I’ll be mine'],
  ['We twa hae run about the braes…', 'and pou’d the gowans fine'],
  ['And there’s a hand, my trusty fiere…', 'and gie’s a hand o’ thine'],
];
const WRONG = ['and has anyone seen my coat', 'and something something wine', 'la la la, la la, la time', 'and did I leave the oven on', 'and Gary’s in the pine', 'and mine’s a half of lime', 'and who are all these people', 'and that’s my foot, not thine'];

export const verse: Task = {
  id: 'verse',
  order: 'What’s next?',
  how: 'Nobody knows the words. Tap the line that comes next.',
  seconds: 6.4,
  careful: true,
  ground: '#b7a3f5',
  done: 'Somebody knew the words. The rest hummed respectfully.',
  undone: 'Everybody sang something different, and all of it was “la”.',
  start({ chance }) {
    const [line, next] = pick(chance, VERSES);
    const choices = shuffle(chance, [next, ...shuffle(chance, WRONG).slice(0, 2)]);
    let chosen: number | null = null;
    const spot = (i: number): number => 2 + i * 30;
    return {
      step(_, hand, cue) {
        if (!hand.pressed) return undefined;
        const found = choices.findIndex((_, i) => Math.abs(hand.y - spot(i)) < 14 && Math.abs(hand.x) < 82);
        if (found < 0) return undefined;
        chosen = found;
        cue('pat');
        return choices[found] === next;
      },
      guide: (hand) => { const y = spot(choices.indexOf(next)); return { x: 0, y, down: near(hand, 0, y, 9) }; },
      draw(pen, { verdict, time }) {
        for (const [i, x] of [-46, 0, 46].entries()) at(pen, x, -62 + Math.sin(time * 6 + i * 2) * 2, Math.sin(time * 3 + i) * 0.08, 0.72, () => {
          at(pen, 0, 22, 0, 1, () => body(pen, [TEAL, RED, BLUE][i]!, 54, 30));
          face(pen, { skin: ['#f7cfa6', '#8a5a3c', '#f3c39b'][i]!, hair: ['#d9682f', '#1f1530', '#bdb6c9'][i]!, cut: (['long', 'short', 'bun'] as const)[i]!, eyes: 'happy', mouth: Math.sin(time * 7 + i * 2) > 0 ? 'oh' : 'grin', hat: [GOLD, PINK, TEAL][i]! });
        });
        box(pen, PAPER, -86, -36, 172, 21, 6);
        fit(pen, line, 0, -25, 11, 162);
        choices.forEach((choice, i) => {
          const right = verdict !== null && choice === next;
          const wrong = verdict !== null && chosen === i && !right;
          const wide = 164 - i * 14;
          box(pen, right ? '#8fe08a' : wrong ? '#ff8a7d' : '#fff', -wide / 2, spot(i) - 12.5, wide, 25, 12);
          fit(pen, choice, 0, spot(i) + 0.5, 11.5, wide - 16);
        });
      },
    };
  },
};

function fit(pen: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, wide: number): void {
  pen.font = `600 ${size}px ${BODY}`;
  write(pen, text, x, y, size * Math.min(1, wide / pen.measureText(text).width), INK, BODY, 600);
}

export const balloon: Task = {
  id: 'balloon',
  order: 'Keep it up!',
  how: 'Don’t let the balloon touch the floor. Bump it from underneath. There’s no need to press.',
  seconds: 5,
  patience: true,
  ground: '#ff8fa3',
  done: 'The balloon never touched the floor. It’s the most anybody achieved all year.',
  undone: 'The balloon touched the floor, and the floor was lava, so that was that.',
  start({ chance, pace }) {
    let [x, y, vx, vy] = [between(chance, -30, 30), -52, between(chance, 24, 40) * (chance() < 0.5 ? -1 : 1), 0];
    let wait = 0;
    return {
      step(seconds, hand, cue) {
        wait -= seconds;
        vy += 74 * pace * pace * seconds;
        vy = Math.min(vy, 78 * pace);
        x += vx * seconds;
        y += vy * seconds;
        if (Math.abs(x) > 58) {
          x = Math.sign(x) * 58;
          vx = -vx;
        }
        if (y < -62) {
          y = -62;
          vy = Math.max(vy, 0);
        }
        if (wait <= 0 && vy > -20 && near(hand, x, y + 8, 31)) {
          vy = -88 * pace;
          vx = clamp((x - hand.x) * 2.6 + vx * 0.5, -46, 46) * pace;
          wait = 0.3;
          cue('pat');
        }
        if (y < 50) return undefined;
        cue('pop');
        return false;
      },
      pose: () => 'flat',
      guide: () => ({ x: x - Math.sign(x) * -4, y: Math.min(80, y + (vy > 0 && y > -5 ? 26 : 60)), down: false }),
      draw(pen, { verdict, time, ago }) {
        for (let i = 0; i < 7; i++) shape(pen, i % 2 ? '#ff7a2e' : '#ff5a2e', () => { pen.moveTo(-110 + i * 32, 110); pen.lineTo(-110 + i * 32, 74 + Math.sin(time * 3 + i) * 3); pen.quadraticCurveTo(-94 + i * 32, 62 + Math.sin(time * 3 + i) * 5, -78 + i * 32, 74 + Math.sin(time * 3 + i + 1) * 3); pen.lineTo(-78 + i * 32, 110); }, 2.6);
        if (verdict === false) {
          for (let i = 0; i < 8; i++) at(pen, x + Math.cos(i * 0.8) * ago * 80, 50 + Math.sin(i * 0.8) * ago * 80, i, 1, () => poly(pen, BLUE, [-6, 4, 0, -7, 6, 4], 2.4));
          return;
        }
        stroke(pen, INK, 2.2, () => { pen.moveTo(x, y + 26); pen.quadraticCurveTo(x + Math.sin(time * 5) * 8, y + 38, x - vx * 0.1, y + 50); });
        poly(pen, BLUE, [x - 5, y + 29, x, y + 22, x + 5, y + 29], 2.6);
        at(pen, x, y, vx * 0.004, 1, () => {
          oval(pen, BLUE, 0, 0, 22, 25);
          stroke(pen, '#cfe0ff', 4, () => pen.ellipse(-1, 0, 14, 17, 0, Math.PI * 1.05, Math.PI * 1.4));
          pen.font = `400 9px ${DISPLAY}`;
          write(pen, 'HNY', 0, 3, 11, PAPER);
        });
      },
    };
  },
};

/** The last second is always this one: the big hand's asleep, and it's a minute to. */
export const midnight: Task = {
  id: 'midnight',
  order: 'Strike midnight!',
  how: 'The big hand’s asleep. Take hold of it and drag it up to twelve. It’s heavy, so don’t let go.',
  seconds: 6.2,
  ground: '#fff1c9',
  done: 'Midnight was on time.',
  undone: 'Midnight was a bit late. People had to say “three, two, one” four times.',
  start({ pace }) {
    let angle = -1.25;
    let held = false;
    let snore = 0.7;
    let twitch = 0;
    return {
      step(seconds, hand, cue) {
        const [tx, ty] = [Math.sin(angle) * 58, -Math.cos(angle) * 58];
        const to = Math.atan2(hand.x, -hand.y);
        if (hand.down && (near(hand, tx, ty, 32) || (held && Math.abs(to - angle) < 1.1))) held = true;
        else held = false;
        snore -= seconds;
        twitch = Math.max(0, twitch - seconds * 2.4);
        if (snore < 0) {
          snore = 1.25 / pace;
          twitch = 1;
          cue('snore');
        }
        if (held) angle += clamp(to - angle, -0.7 * seconds, 0.62 * seconds);
        else angle -= 0.3 * pace * seconds;
        angle = Math.max(-1.35, angle - twitch * 0.2 * pace * seconds);
        if (angle < -0.03) return undefined;
        cue('bong');
        return true;
      },
      pose: () => 'grip',
      place: (hand) => (held ? [Math.sin(angle) * 62, -Math.cos(angle) * 62] : [hand.x, hand.y]),
      guide: (hand) => { const way = held ? Math.min(0.15, angle + 0.35) : angle; return { x: Math.sin(way) * 58, y: -Math.cos(way) * 58, down: held || near(hand, Math.sin(angle) * 58, -Math.cos(angle) * 58, 16) }; },
      draw(pen, { verdict, time }) {
        for (let i = 1; i <= 12; i++) {
          const way = (i / 12) * Math.PI * 2;
          write(pen, String(i), Math.sin(way) * 80, -Math.cos(way) * 80, i === 12 ? 21 : 13, i === 12 ? RED : INK);
        }
        // The little hand got there an hour ago.
        limb(pen, RED, 8, () => { pen.moveTo(0, 0); pen.lineTo(0, -28); });
        oval(pen, '#fff', 0, -36, 10);
        const turn = verdict ? 0 : angle + Math.sin(time * 30) * twitch * 0.015;
        at(pen, 0, 0, turn, 1, () => {
          limb(pen, '#3a3f6b', 12, () => { pen.moveTo(0, 14); pen.lineTo(0, -40); });
          bigHand(pen, !verdict, time);
        });
        oval(pen, GOLD, 0, 0, 8);
        if (!verdict) for (let i = 0; i < 3; i++) {
          const rise = (time * 0.5 + i / 3) % 1;
          write(pen, 'z', Math.sin(angle) * 70 - 14 - rise * 12, -Math.cos(angle) * 70 - 16 - rise * 20, 8 + rise * 11);
        }
        if (verdict) shout(pen, 'BONG', 0, 44, 34, 150, GOLD);
      },
    };
  },
};

/** A big soft glove with a face, at the end of a shaft that points up. */
export function bigHand(pen: CanvasRenderingContext2D, asleep: boolean, time = 0): void {
  const fingers = [[-17, -62, -13, -50], [-7, -70, -5, -52], [5, -71, 4, -52], [15, -64, 12, -50], [22, -44, 10, -42]] as const;
  for (const pass of [0, 1]) for (const [x0, y0, x1, y1] of fingers) stroke(pen, pass ? '#fff' : INK, pass ? 11 : 17, () => { pen.moveTo(x0, y0 + (asleep ? 6 : 0)); pen.lineTo(x1, y1); });
  oval(pen, '#fff', 0, -48, 19, 17);
  pen.fillStyle = '#fff';
  pen.fillRect(-13, -64, 26, 12);
  for (const x of [-7, 7]) stroke(pen, INK, 2.2, () => { if (asleep) pen.arc(x, -49, 3.4, 0.2, Math.PI - 0.2); else pen.arc(x, -47, 3.4, Math.PI + 0.2, -0.2); });
  if (asleep) oval(pen, '#7a1f3d', 0, -41, 2.6 + Math.sin(time * 5), 2.6 + Math.sin(time * 5), 2);
  else stroke(pen, INK, 2.2, () => pen.arc(0, -44, 5, 0.3, Math.PI - 0.3));
  box(pen, '#fff', -15, -35, 30, 9, 4);
}

/** A second that the party in 2027 doesn't know about, with nothing to get done. */
export const leap: Task = {
  id: 'leap',
  order: 'One more',
  how: 'There’s nothing to do. Take the hand.',
  seconds: Infinity,
  ground: '#ffd9e6',
  done: 'And there’s a hand, my trusty friend.',
  undone: '',
  start() {
    let held = 0;
    let holding = false;
    return {
      step(seconds, hand, cue) {
        const was = holding;
        holding = hand.down && near(hand, -14, 10, 40);
        if (holding && !was) cue('pat');
        held = holding ? held + seconds : 0;
        return held > 0.9 ? true : undefined;
      },
      pose: () => 'flat',
      place: (hand) => (holding || held > 0 ? [2, 0] : [hand.x, hand.y]),
      guide: (hand) => ({ x: -14, y: 10, down: near(hand, -14, 10, 14) }),
      draw(pen, { verdict, time, ago }) {
        const warm = pen.createRadialGradient(0, 0, 10, 0, 0, 100);
        warm.addColorStop(0, '#fff6e3');
        warm.addColorStop(1, '#ffc2d6');
        pen.fillStyle = warm;
        pen.fillRect(-110, -110, 220, 220);
        const shake = verdict ? Math.sin(ago * 6) * 5 * Math.exp(-ago * 0.7) : 0;
        const sway = holding || verdict ? shake : Math.sin(time * 2) * 3;
        limb(pen, '#3a3f6b', 13, () => { pen.moveTo(-120, 60); pen.quadraticCurveTo(-90, 46 + sway, -64, 24 + sway); });
        at(pen, -34, 8 + sway, 0.95, 1.15, () => {
          pen.translate(0, 48);
          bigHand(pen, false);
        });
        const said = (text: string, y: number, from: number, size: number): void => {
          pen.globalAlpha = clamp((time - from) * 1.5, 0, 1);
          fit(pen, text, 0, y, size, 150);
          pen.globalAlpha = 1;
        };
        if (!verdict) {
          said('The big hand’s awake.', -66, 0.3, 12);
          said('There’s one second nobody was counting.', 58, 1.4, 11);
          said('It’s for you.', 73, 2.6, 12);
        } else {
          fit(pen, 'And there’s a hand, my trusty fiere,', 0, -66, 12, 150);
          fit(pen, 'and gie’s a hand o’ thine.', 0, 66, 12, 150);
        }
      },
    };
  },
};
