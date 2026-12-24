import { HOST, YOU, angel, sheep, type Look } from './angels';
import type { Judge, Result } from './judge';
import { PAPER, clamp, cloud, cut, disc, ease, fading, frond, letters, line, mix, snip, star, type Pen, type Point } from './scissors';
import type { Act } from './programme';
import type { Score, Sign } from './score';

/** What a scene gets to see. The middle of the stage is 0, 0, and at least 320 each way is in sight. */
export interface View {
  readonly pen: Pen;
  readonly wide: number;
  readonly tall: number;
  /** Now, as heard. */
  readonly beat: number;
  readonly score: Score;
  readonly judge: Judge;
  /** Your last press. */
  readonly last: { readonly beat: number; readonly good: boolean; readonly count: number } | null;
  readonly held: boolean;
  /** Counts the silences for you. */
  readonly easy: boolean;
  /** For people who would rather things kept still. */
  readonly calm: boolean;
}

const TAU = Math.PI * 2;
const since = (v: View): number => (v.last ? v.beat - v.last.beat : 99);
/** How sorry everybody is about the last one, from 1 to 0. */
function oops(v: View, act: Act): number {
  let worst = 0;
  for (const { hit, mark } of v.judge.results) {
    if (hit.at > v.beat) break;
    if (mark === 'missed' && hit.act === act) worst = Math.max(worst, fading(v.beat - hit.at, 2));
  }
  return worst;
}
const signs = (v: View, what: Sign['what'], from: number, to: number): Sign[] => v.score.signs.filter((one) => one.what === what && one.at >= v.beat + from && one.at <= v.beat + to);
const hits = (v: View, act: Act, from: number, to: number): Result[] => v.judge.results.filter(({ hit }) => hit.act === act && hit.at >= v.beat + from && hit.at <= v.beat + to);
/** The band nods along. */
const nod = (v: View, much = 6): number => (v.calm ? 0 : Math.abs(Math.sin(v.beat * Math.PI)) * much);
/** 0 with hands apart, 1 together, counting down to the beat at `d` = 0. */
const together = (d: number): number => (d < -0.4 || d > 0.55 ? 0 : d < 0 ? ease(1 + d / 0.4) : d < 0.16 ? 1 : 1 - ease((d - 0.16) / 0.39));

/** Blocks of colour, pinned up edge to edge. */
function patchwork(pen: Pen, W: number, H: number, colours: readonly string[], columns: readonly number[], split: readonly number[]): void {
  let from = -W;
  columns.forEach((share, i) => {
    const to = i === columns.length - 1 ? W : from + share * 2 * W;
    const y = -H + 2 * H * split[i]!;
    pen.fillStyle = colours[(i * 2) % colours.length]!;
    pen.fillRect(from - 1, -H, to - from + 2, y + H);
    pen.fillStyle = colours[(i * 2 + 1) % colours.length]!;
    pen.fillRect(from - 1, y, to - from + 2, H - y);
    from = to;
  });
}
function sparkle(pen: Pen, x: number, y: number, much: number, colour: string, reach = 30): void {
  if (much <= 0) return;
  const out = reach + (1 - much) * 42;
  for (let i = 0; i < 7; i++) {
    const angle = -Math.PI / 2 + (i - 3) * 0.42;
    line(pen, colour, 6 * much + 1, [[x + Math.cos(angle) * out, y + Math.sin(angle) * out], [x + Math.cos(angle) * (out + 20 * much), y + Math.sin(angle) * (out + 20 * much)]]);
  }
}

export interface Scene {
  /** What never moves. Kept as a picture. */
  readonly back: (pen: Pen, wide: number, tall: number) => void;
  readonly draw: (v: View) => void;
}

/* ------------------------------------------------------------------------------------------- Clap */
const clap: Scene = {
  back(pen, W, H) {
    patchwork(pen, W, H, [PAPER.blue, PAPER.magenta, PAPER.sky, PAPER.blue, PAPER.magenta, PAPER.violet, PAPER.blue, PAPER.orange], [0.22, 0.3, 0.26, 0.22], [0.62, 0.42, 0.55, 0.36]);
    frond(pen, PAPER.night, -W * 0.8, H * 0.5, -1.3, 330, 6);
    frond(pen, PAPER.lime, W * 0.82, H * 0.45, -1.9, 340, 6);
    frond(pen, PAPER.pink, -W * 0.4, -H * 0.85, 0.7, 230, 5);
    for (const [x, y, size] of [[-0.62, -0.55, 26], [0.9, -0.88, 30], [0.62, -0.6, 22], [0.36, -0.86, 16]] as const) star(pen, PAPER.yellow, x * W, y * H, size, x);
  },
  draw(v) {
    const { pen } = v;
    const sorry = oops(v, 'clap');
    const near = signs(v, 'clap', -0.6, 0.45);
    const theirs = Math.max(0, ...near.map(({ at }) => together(v.beat - at)));
    const yours = Math.max(together(since(v)), 0);
    cloud(pen, PAPER.cream, 0, 186, Math.max(760, v.wide * 1.7), 120);
    [HOST[0]!, HOST[1]!, YOU, HOST[3]!].forEach((look, i) => {
      const you = look === YOU;
      const shut = you ? yours : theirs;
      const good = !you || !!v.last?.good;
      angel(pen, look, {
        x: -234 + i * 156,
        y: 182,
        dip: nod(v, 9),
        lean: v.calm ? 0 : Math.sin(v.beat * Math.PI * 0.5) * 0.035,
        flap: shut,
        left: [mix(-66, -7, shut), mix(-128, -108, shut)],
        right: [mix(66, 7, shut), mix(-128, -108, shut)],
        mouth: you ? sorry * 0.7 : shut > 0.8 ? 0.35 : 0,
        glance: !you && sorry ? (i < 2 ? 1 : -1) : 0,
        cross: !you && sorry > 0.3,
        over: (at) => {
          if (you && good) sparkle(at, 0, -150, fading(since(v), 0.4), PAPER.yellow, 84);
        },
      });
    });
    const crowd = signs(v, 'crowd', -3, 3);
    const keen = Math.max(0, ...signs(v, 'crowd', -0.6, 0.45).map(({ at }) => together(v.beat - at)));
    const many = Math.max(3, Math.ceil(v.wide / 150));
    for (let i = -many; i <= many; i++) sheep(pen, i * 152 + 20, Math.min(v.tall - 6, 306), 0.95, crowd.length ? keen : 0.2, nod(v, 5));
  },
};

/* ------------------------------------------------------------------------------------------- Echo */
const echo: Scene = {
  back(pen, W, H) {
    patchwork(pen, W, H, [PAPER.orange, PAPER.pink, PAPER.red, PAPER.orange, PAPER.pink, PAPER.magenta], [0.5, 0.28, 0.22], [0.7, 0.52, 0.66]);
    frond(pen, PAPER.green, -W * 0.96, H * 0.4, -1.1, 300, 6);
    frond(pen, PAPER.green, W * 0.98, H * 0.2, -2.1, 330, 7);
    frond(pen, PAPER.lime, W * 0.5, -H, 1.9, 200, 5);
    // Boughs of holly.
    for (const [x, y, turn] of [[-0.6, -0.86, 0.3], [0.1, -0.93, 0.1], [0.75, -0.8, -0.4]] as const) {
      frond(pen, PAPER.green, x * W - 60, y * H, turn, 130, 3, 34);
      disc(pen, PAPER.red, x * W, y * H + 14, 11);
      disc(pen, PAPER.red, x * W + 20, y * H + 8, 11);
    }
    cloud(pen, PAPER.cream, -165, 262, 380, 110);
    cloud(pen, PAPER.cream, 185, 272, 330, 100);
  },
  draw(v) {
    const { pen } = v;
    const sung = signs(v, 'fa', -0.5, 0).at(-1);
    const open = sung ? fading(v.beat - sung.at, sung.long + 0.2) : 0;
    const la = v.last?.good ? fading(since(v), 0.5) : 0;
    const sorry = oops(v, 'echo');
    // Whose turn it is, and what was sung.
    const now = v.judge.results.find(({ hit }) => hit.act === 'echo' && hit.at > v.beat - 0.9);
    const bar = 4;
    if (now && now.hit.cue - v.beat < 0.5) {
      const from = now.hit.cue;
      const place = (beat: number) => -262 + (beat / bar) * 560;
      snip(pen, PAPER.black, [[-306, -276], [308, -284], [302, -104], [-300, -98]]);
      line(pen, '#fdf5e355', 3, [[-280, -192], [282, -192]]);
      const mine = v.beat - from >= bar - 0.35;
      for (const sign of v.score.signs)
        if (sign.what === 'fa' && sign.at >= from - 0.01 && sign.at < from + bar - 0.01 && sign.at <= v.beat) {
          const pop = v.calm ? 1 : 1 + fading(v.beat - sign.at, 0.3) * 0.5;
          letters(pen, 'FA', place(sign.at - from), -232, 31 * pop, mine ? '#8d8696' : PAPER.pink, -0.08, 0);
        }
      for (const { hit, mark } of v.judge.results)
        if (hit.act === 'echo' && Math.abs(hit.cue - from) < 0.01) {
          const x = place(hit.at - from - bar);
          if (mark && mark !== 'missed') letters(pen, 'LA', x, -146, mark === 'spot' ? 33 : 27, PAPER.yellow, 0.08, 0);
          else if (mine) disc(pen, mark ? PAPER.red : '#fdf5e366', x, -146, 7, 7, 0);
        }
      const sweep = v.beat - from - (mine ? bar : 0);
      if (sweep > -0.35 && sweep < bar) star(pen, mine ? PAPER.yellow : PAPER.pink, place(Math.max(-0.3, sweep)), mine ? -112 : -268, 13, v.calm ? 0 : v.beat, 5, 0);
    }
    angel(pen, HOST[3]!, { x: -165, y: 252, size: 1.32, dip: nod(v, 8), mouth: open, shut: open > 0.4, flap: open, lean: -open * 0.05, left: [-70 - open * 18, -96 - open * 46], right: [70 + open * 18, -96 - open * 46], glance: open ? 0 : 0.9 });
    angel(pen, YOU, { x: 185, y: 262, size: 1.02, dip: nod(v, 8), mouth: Math.max(la, sorry * 0.4), shut: la > 0.4, flap: la, lean: la * 0.05, left: [-60 - la * 16, -92 - la * 40], right: [60 + la * 16, -92 - la * 40], glance: la ? 0 : -0.9 });
  },
};

/* ------------------------------------------------------------------------------------------ Catch */
const PAN: Point = [52, -78];
const catching: Scene = {
  back(pen, W, H) {
    patchwork(pen, W, H, [PAPER.night, PAPER.night, PAPER.violet, PAPER.blue, PAPER.night, PAPER.night], [0.34, 0.36, 0.3], [0.5, 0.62, 0.5]);
    disc(pen, PAPER.cream, W * 0.72, -H * 0.66, 58);
    disc(pen, PAPER.night, W * 0.72 + 22, -H * 0.66 - 12, 48, 48, 0);
    cut(pen, PAPER.lilac, [[-W - 60, 170], [-W * 0.6, 120], [-W * 0.2, 176], [W * 0.3, 130], [W * 0.7, 180], [W + 60, 140], [W + 90, H + 60], [-W - 90, H + 60]]);
    cut(pen, PAPER.cream, [[-W - 60, 210], [-260, 206], [-60, 240], [W * 0.4, 214], [W + 60, 250], [W + 90, H + 80], [-W - 90, H + 80]]);
    for (const [x, tall] of [[0.52, 150], [0.72, 190], [0.92, 140], [-0.95, 170]] as const) {
      snip(pen, PAPER.brown, [[x * W - 7, 262], [x * W + 7, 262], [x * W + 6, 210], [x * W - 6, 210]]);
      frond(pen, PAPER.green, x * W, 236, -Math.PI / 2, tall, 5, tall * 0.42);
    }
  },
  draw(v) {
    const { pen, wide: W, tall: H } = v;
    // Every one you hit lights a star.
    const all = v.judge.results.filter(({ hit }) => hit.act === 'catch');
    const lit = all.filter(({ mark }) => mark && mark !== 'missed').length;
    const stars = Math.min(all.length, 48);
    for (let i = 0; i < stars; i++) {
      const [x, y] = [Math.sin(i * 12.9) * W * 0.95, -H * 0.95 + Math.abs(Math.sin(i * 7.3)) * H * 0.95];
      const on = i < Math.ceil((lit * stars) / Math.max(1, all.length));
      star(pen, on ? PAPER.yellow : '#fdf5e326', x, y, on ? 12 : 5, i, 5, 0);
    }
    const thrown = signs(v, 'throw', -5.5, 0.4);
    const latest = thrown.at(-1);
    const flung = latest ? clamp(1 - Math.abs(v.beat - latest.at) / 0.4) : 0;
    [[HOST[4]!, -262, 262], [HOST[1]!, -168, 276]].forEach(([look, x, y], i) => {
      const mine = latest && Math.round(latest.at) % 2 === i ? flung : 0;
      shepherd(pen, look as Look, x as number, y as number, mine, nod(v, 5));
    });
    cloud(pen, PAPER.cream, 160, 128, 270, 88);
    const swing = fading(since(v), 0.55);
    const miss = all.find(({ hit, mark }) => mark === 'missed' && v.beat - hit.at > 0.1 && v.beat - hit.at < 1.6);
    const tip: Point = [mix(-34, -72, swing), mix(-64, -126, swing)];
    angel(pen, YOU, {
      x: 150,
      y: 120,
      dip: nod(v, 6),
      left: tip,
      right: [58, -86],
      glance: -1,
      mouth: miss ? 0.5 : swing * 0.4,
      flap: swing,
      over: (at) => {
        at.save();
        at.translate(...tip);
        at.rotate(mix(-0.5, -1.35, swing));
        line(at, PAPER.brown, 10, [[0, 4], [0, -30]]);
        disc(at, PAPER.black, 0, -58, 32, 32);
        disc(at, '#4a4658', 0, -58, 23, 23, 0);
        at.restore();
        if (miss) {
          cut(at, '#ffffff', [[-34, -190], [-16, -206], [8, -200], [30, -204], [36, -178], [26, -158], [30, -140], [6, -148], [-12, -138], [-20, -156], [-38, -166]], 2);
          disc(at, PAPER.black, -11, -174, 4.5, 4.5, 0);
          disc(at, PAPER.black, 12, -174, 4.5, 4.5, 0);
        }
      },
    });
    for (const one of thrown) {
      const at = one.at + one.long;
      const go = (v.beat - one.at) / one.long;
      if (go < 0) continue;
      const result = v.judge.results.find(({ hit }) => hit.act === 'catch' && Math.abs(hit.at - at) < 0.01);
      const good = result?.mark === 'spot' || result?.mark === 'near';
      const from: Point = [-206, 150];
      if (good && v.beat >= at - 0.2) {
        const away = v.beat - at;
        const [x, y] = [PAN[0] + away * 260, PAN[1] - away * 480];
        if (y > -H - 40) {
          disc(pen, '#ffffff', x, y, 15, 15, 0);
          if (away < 0.35) sparkle(pen, PAN[0], PAN[1], 1 - away / 0.35, PAPER.yellow);
        }
      } else if (go < 1.12) {
        const arc = one.which === 1 ? 50 : one.which === 2 ? 210 : 620;
        const x = mix(from[0], PAN[0], go);
        const y = mix(from[1], PAN[1], go) - 4 * arc * go * (1 - go);
        disc(pen, '#ffffff', x, y, 17, 17);
        disc(pen, '#c9d6f5', x + 5, y + 5, 7, 7, 0);
        // It's up there somewhere.
        if (y < -H + 14) snip(pen, PAPER.yellow, [[x - 14, -H + 88], [x + 14, -H + 88], [x, -H + 68]], 0);
      }
    }
  },
};
function shepherd(pen: Pen, look: Look, x: number, y: number, fling: number, dip: number): void {
  pen.save();
  pen.translate(x, y);
  pen.scale(0.82, 0.82);
  pen.translate(0, dip);
  const hand: Point = [mix(44, 58, fling), mix(-66, -150, fling)];
  cut(pen, look.robe, [[-22, -112], [22, -112], [44, -10], [30, 0], [0, -5], [-30, 0], [-44, -10]]);
  snip(pen, look.trim, [[-33, -60], [33, -60], [36, -48], [-36, -48]], 0);
  line(pen, look.robe, 17, [[-20, -100], [-46, -70]]);
  disc(pen, look.skin, -48, -66, 10, 10, 0);
  line(pen, look.robe, 17, [[20, -100], hand]);
  disc(pen, look.skin, ...hand, 10, 10, 0);
  disc(pen, look.skin, 0, -136, 26, 28);
  cut(pen, PAPER.cream, [[-32, -112], [-33, -146], [-16, -168], [16, -168], [33, -146], [32, -112], [23, -118], [24, -146], [-24, -146], [-23, -118]], 2);
  snip(pen, look.trim, [[-31, -152], [31, -152], [29, -143], [-29, -143]], 0);
  for (const ex of [-6, 12]) disc(pen, PAPER.black, ex, -134, 3.6, 4.2, 0);
  disc(pen, '#5c1022', 4, -119, 6, 2 + fling * 5, 0);
  pen.restore();
}

/* ------------------------------------------------------------------------------------------ March */
const march: Scene = {
  back(pen, W, H) {
    pen.fillStyle = PAPER.cream;
    pen.fillRect(-W, -H, 2 * W, 2 * H);
  },
  draw(v) {
    const { pen, wide: W, tall: H } = v;
    const coming = v.score.signs.find((one) => one.what === 'step' && one.at > v.beat - 0.2);
    const off = coming?.which === 1;
    const roll = v.calm ? 0 : v.beat * 62;
    // The whole town changes colour with the beat.
    pen.fillStyle = off ? PAPER.blue : PAPER.green;
    pen.fillRect(-W, -H, 2 * W, 2 * H);
    const shades = off ? [PAPER.sky, PAPER.violet, PAPER.lilac, PAPER.sea] : [PAPER.lime, PAPER.yellow, PAPER.sea, PAPER.orange];
    const every = 170;
    for (let i = Math.floor((roll * 0.5 - W) / every) - 1; i * every - roll * 0.5 < W + every; i++) {
      const x = i * every - roll * 0.5;
      const k = ((i % 4) + 4) % 4;
      const top = -[150, 210, 110, 180][k]!;
      snip(pen, shades[k]!, [[x, 200], [x + 4, top], [x + 74, top - (k % 2 ? 46 : 0)], [x + 144, top + 4], [x + 150, 200]]);
      for (let row = 0; row < 3; row++) for (const col of [34, 92]) snip(pen, off ? PAPER.yellow : PAPER.night, [[x + col, top + 44 + row * 78], [x + col + 27, top + 42 + row * 78], [x + col + 26, top + 88 + row * 78], [x + col + 1, top + 90 + row * 78]], 0);
    }
    snip(pen, PAPER.night, [[-W - 9, 188], [W + 9, 180], [W + 9, H + 9], [-W - 9, H + 9]]);
    for (let i = Math.floor((roll - W) / 120) - 1; i * 120 - roll < W + 120; i++) snip(pen, '#fdf5e340', [[i * 120 - roll, 268], [i * 120 - roll + 62, 266], [i * 120 - roll + 50, 280], [i * 120 - roll - 12, 282]], 0);

    const taken = v.score.signs.filter((one) => one.what === 'step' && one.at <= v.beat);
    const step = taken.at(-1);
    const sorry = oops(v, 'march');
    const five = [HOST[0]!, HOST[1]!, YOU, HOST[2]!, HOST[4]!];
    five.forEach((look, i) => {
      const you = look === YOU;
      const count = you ? (v.last?.count ?? 0) : taken.length;
      const ago = you ? since(v) : step ? v.beat - step.at : 99;
      const next = coming ? coming.at - v.beat : 9;
      // Down on the beat, and up again on the way to the next one.
      const lift = ago > 1.4 ? 0 : clamp(ago / 0.5) * (next < 0.18 ? clamp(next / 0.18) : 1);
      const [a, b] = count % 2 ? [lift, 0] : [0, lift];
      const dip = v.calm ? 0 : fading(ago, 0.35) * 12;
      const x = -264 + i * 132;
      const twirl = v.calm ? 0 : Math.sin(v.beat * Math.PI * 0.5 + i * 0.2) * 0.16;
      angel(pen, look, {
        x,
        y: 236,
        size: 0.92,
        dip,
        feet: [a, b],
        left: [-52, -84],
        right: [44, -150 - lift * 10],
        glance: !you && sorry ? (i < 2 ? 1 : -1) : 0,
        mouth: you ? sorry * 0.6 : 0,
        flap: lift * 0.4,
        over: (at) => {
          at.save();
          at.translate(44, -150 - lift * 10);
          at.rotate(0.12 + twirl);
          line(at, PAPER.black, 5, [[0, 12], [0, -118]]);
          for (let k = 0; k < 4; k++) snip(at, k % 2 ? look.trim : look.robe, [[0, -122], [-60 + k * 30, -82 + (k % 3 ? 0 : 6)], [-30 + k * 30, -82 + (k === 3 ? 6 : 0)]], k ? 0 : 3);
          at.restore();
        },
      });
      if (you && v.last?.good && since(v) < 0.4) sparkle(pen, x, 268, fading(since(v), 0.4), PAPER.yellow);
    });
  },
};

/* ------------------------------------------------------------------------------------------ Ships */
/** How far a ship goes in a beat. */
const KNOTS = 236;
const ships: Scene = {
  back(pen, W, H) {
    patchwork(pen, W, H, [PAPER.orange, PAPER.orange, PAPER.yellow, PAPER.pink, PAPER.orange, PAPER.magenta], [0.3, 0.4, 0.3], [0.4, 0.3, 0.36]);
    disc(pen, PAPER.red, -W * 0.5, -H * 0.5, 80);
    cloud(pen, PAPER.cream, W * 0.55, -H * 0.62, 210, 66);
    cloud(pen, PAPER.cream, -W * 0.72, -H * 0.76, 170, 50);
    cut(pen, PAPER.violet, [[-W - 40, 40], [-W * 0.7, -60], [-W * 0.4, -6], [0, -34], [W * 0.4, -90], [W * 0.75, -20], [W + 40, -50], [W + 40, 160], [-W - 40, 160]]);
  },
  draw(v) {
    const { pen, wide: W, tall: H } = v;
    const wave = (y: number, colour: string, size: number, drift: number) => {
      const step = 76;
      const shift = v.calm ? 0 : (((v.beat * drift) % step) + step) % step;
      const points: Point[] = [];
      for (let x = -W - step * 2; x <= W + step * 2; x += step / 2) points.push([x + shift, y + (Math.round((x + W) / (step / 2)) % 2 ? -size : size)]);
      cut(pen, colour, [...points, [W + 200, H + 90], [-W - 200, H + 90]]);
    };
    wave(66, PAPER.sea, 9, 12);
    const seen = hits(v, 'ships', -(W + 90) / KNOTS, (W + 90) / KNOTS);
    // Where to say hello to them.
    snip(pen, PAPER.cream, [[-6, -150], [6, -150], [5, 190], [-5, 190]]);
    const flap = v.calm ? 0 : Math.sin(v.beat * 5) * 5;
    snip(pen, PAPER.red, [[5, -148], [66, -130 + flap], [5, -108]]);
    for (const { hit, mark } of seen) {
      const x = (v.beat - hit.at) * KNOTS;
      const quick = v.score.signs.some((one) => one.what === 'ship' && Math.abs(one.at + one.long - hit.at) < 0.01 && one.which === 1);
      ship(pen, x, 70 + (v.calm ? 0 : Math.sin(v.beat * 3 + hit.at) * 5), quick, mark, v.calm ? 0 : Math.sin(v.beat * 3 + hit.at * 2) * 0.05);
    }
    wave(112, '#0b6f86', 11, -18);
    const pop = v.last?.good ? fading(since(v), 0.45) : 0;
    const sorry = oops(v, 'ships');
    // The harbour wall.
    snip(pen, PAPER.black, [[-120, 262], [118, 256], [140, H + 20], [-140, H + 20]]);
    snip(pen, PAPER.brown, [[-132, 246], [132, 242], [132, 266], [-132, 270]]);
    angel(pen, YOU, {
      x: -48,
      y: 250,
      size: 0.86,
      dip: nod(v, 6) + pop * 8,
      left: [-52, -84],
      right: [54, -112 - pop * 14],
      mouth: Math.max(pop * 0.6, sorry * 0.4),
      flap: pop,
      glance: -0.8,
      over: (at) => {
        at.save();
        at.translate(54, -112 - pop * 14);
        at.rotate(0.08);
        snip(at, PAPER.magenta, [[-7, 12], [7, 12], [19, -46], [-19, -46]]);
        snip(at, PAPER.yellow, [[-14, -24], [14, -24], [16, -34], [-16, -34]], 0);
        at.restore();
        if (sorry) for (let i = 0; i < 6; i++) disc(at, PAPER.sky, -40 + i * 16, -214 + (1 - sorry) * 190 + (i % 3) * 14, 5, 8, 0);
      },
    });
    if (pop)
      for (let i = 0; i < 16; i++) {
        const [out, turn] = [(1 - pop) * (90 + (i % 5) * 34), (i / 16) * 1.9 - 0.95];
        snip(pen, [PAPER.yellow, PAPER.pink, PAPER.cream, PAPER.lime][i % 4]!, [0, 1, 2, 3].map((c): Point => [4 + Math.sin(turn) * out + Math.cos(i + c * 1.57) * 7, 108 - Math.cos(turn) * out + Math.sin(i + c * 1.57) * 7]), 0);
      }
  },
};
function ship(pen: Pen, x: number, y: number, quick: boolean, mark: Result['mark'], tilt: number): void {
  const happy = mark === 'spot' || mark === 'near';
  pen.save();
  pen.translate(x, y);
  pen.rotate(tilt);
  // Small enough to go nose to tail.
  pen.scale(0.86, 0.94);
  line(pen, PAPER.brown, 6, [[0, 0], [0, -112]]);
  cut(pen, happy ? PAPER.yellow : quick ? PAPER.magenta : PAPER.cream, [[4, -104], [30, -78], [38, -44], [30, -20], [4, -18]]);
  cut(pen, happy ? PAPER.orange : quick ? PAPER.pink : PAPER.sky, [[-4, -94], [-28, -62], [-33, -20], [-4, -20]]);
  snip(pen, PAPER.red, [[0, -124], [-24, -116], [0, -108]]);
  cut(pen, quick ? PAPER.violet : PAPER.blue, [[-46, -12], [-30, -6], [26, -6], [48, -16], [36, 18], [18, 27], [-20, 27], [-38, 14]]);
  for (const px of [-16, 2, 20]) disc(pen, PAPER.cream, px, 7, 5, 5, 0);
  if (mark === 'missed') letters(pen, '?', 0, -140, 30, PAPER.cream);
  pen.restore();
}

/* ------------------------------------------------------------------------------------------ Kings */
const kings: Scene = {
  back(pen, W, H) {
    patchwork(pen, W, H, [PAPER.violet, PAPER.night, PAPER.night, PAPER.violet, PAPER.magenta, PAPER.night], [0.36, 0.34, 0.3], [0.44, 0.6, 0.3]);
    star(pen, PAPER.yellow, -W * 0.55, -H * 0.62, 74, 0, 8, 4, 0.36);
    star(pen, PAPER.cream, -W * 0.55, -H * 0.62, 34, 0.39, 8, 0, 0.4);
    for (let i = 0; i < 16; i++) star(pen, PAPER.cream, Math.sin(i * 5.7) * W * 0.96, -H + Math.abs(Math.sin(i * 3.1)) * H * 0.8, 6 + (i % 3) * 3, i, 5, 0);
    cut(pen, PAPER.magenta, [[-W - 60, 150], [-W * 0.5, 80], [0, 150], [W * 0.5, 96], [W + 60, 160], [W + 60, H + 60], [-W - 60, H + 60]]);
    cut(pen, PAPER.orange, [[-W - 60, 220], [-W * 0.4, 200], [W * 0.1, 232], [W * 0.6, 196], [W + 60, 230], [W + 60, H + 60], [-W - 60, H + 60]]);
    frond(pen, PAPER.green, W * 0.94, 200, -1.9, 230, 6);
    frond(pen, PAPER.green, W * 0.96, 200, -1.2, 200, 6);
  },
  draw(v) {
    const { pen } = v;
    const sorry = oops(v, 'kings');
    const notes = signs(v, 'note', -8, 0.6);
    const down = v.judge.results.filter(({ hit }) => hit.act === 'kings');
    [HOST[4]!, HOST[1]!, YOU].forEach((look, i) => {
      const you = i === 2;
      const x = -216 + i * 214;
      let blow = 0;
      let much = 0;
      let long = 0;
      let good = true;
      if (you) {
        const at = down.reduce((found, { hit }, n) => (!hit.up && hit.at < v.beat + 1.5 ? n : found), -1);
        const [start, end] = [down[at], down[at + 1]];
        if (start && end && v.beat < end.hit.at + 0.8) {
          long = end.hit.at - start.hit.at;
          const running = v.held && start.mark && start.mark !== 'missed';
          much = running || end.mark === 'spot' || end.mark === 'near' ? clamp((v.beat - start.hit.at) / long, 0, 1.12) : 0;
          blow = running ? 1 : 0;
          good = start.mark !== 'missed' && end.mark !== 'missed';
        }
        if (v.held) blow = 1;
      } else {
        const note = notes.filter(({ which }) => which === i).at(-1);
        if (note && v.beat < note.at + note.long + 0.8) {
          long = note.long;
          much = clamp((v.beat - note.at) / long);
          blow = v.beat >= note.at && v.beat < note.at + long ? 1 : 0;
        }
      }
      const bob = v.calm ? 0 : Math.sin(v.beat * (TAU / 3) + i * 2) * 4;
      camel(pen, x, 252 + bob, i, blow, v.calm ? 0 : v.beat + i);
      // How long the note is, cut out of ribbon.
      if (long) {
        const each = Math.min(30, 170 / long);
        const [left, y] = [x - 74, -118 - (i % 2) * 6];
        snip(pen, '#0b082366', [[left, y - 15], [left + each * long, y - 17], [left + each * long, y + 15], [left, y + 16]], 0);
        if (much > 0) snip(pen, good ? look.robe : PAPER.red, [[left, y - 15], [left + each * long * much, y - 16], [left + each * long * much, y + 15], [left, y + 16]], 3);
        line(pen, PAPER.cream, 5, [[left + each * long, y - 22], [left + each * long, y + 22]]);
        for (let beat = 1; beat < long - 0.1; beat++) line(pen, '#fdf5e366', 2, [[left + each * beat, y - 9], [left + each * beat, y + 9]]);
      }
      king(pen, look, x, 160 + bob, blow, clamp(much), you ? sorry : 0, !you && sorry > 0.2 ? 1 : 0);
    });
  },
};
function camel(pen: Pen, x: number, y: number, i: number, up: number, step: number): void {
  const coat = ['#c98a4b', '#e0b070', '#b5713a'][i]!;
  pen.save();
  pen.translate(x, y);
  for (const [lx, phase] of [[-46, 0], [-26, 2], [30, 1], [50, 3]] as const) line(pen, coat, 13, [[lx, -40], [lx + Math.sin(step * (TAU / 3) + phase) * 9, 22]]);
  cut(pen, coat, [[-70, -50], [-52, -86], [-22, -92], [0, -84], [22, -92], [50, -84], [64, -60], [56, -30], [20, -22], [-40, -22], [-66, -30]]);
  const lift = -up * 14;
  cut(pen, coat, [[46, -66], [68, -62], [82, -92 + lift], [84, -122 + lift], [110, -120 + lift], [116, -134 + lift], [98, -148 + lift], [76, -150 + lift], [64, -134 + lift], [62, -100 + lift]]);
  disc(pen, PAPER.black, 90, -136 + lift, 3.6, 3.6, 0);
  line(pen, PAPER.brown, 3, [[100, -124 + lift], [113, -127 + lift]]);
  cut(pen, [PAPER.sky, PAPER.pink, PAPER.magenta][i]!, [[-34, -92], [30, -92], [36, -44], [24, -36], [0, -42], [-26, -36], [-38, -46]], 2);
  pen.restore();
}
function king(pen: Pen, look: Look, x: number, y: number, blow: number, much: number, sorry: number, glance: number): void {
  pen.save();
  pen.translate(x - 4, y);
  cut(pen, look.robe, [[-24, -92], [22, -92], [42, 2], [0, 8], [-42, 2]]);
  disc(pen, look.skin, 0, -120, 28 + blow * 3, 29);
  cut(pen, look.hair === PAPER.cream ? PAPER.lilac : PAPER.black, [[-27, -118], [-16, -104], [14, -104], [28, -118], [24, -86], [0, -72], [-24, -86]], 2);
  snip(pen, PAPER.yellow === look.robe ? PAPER.cream : PAPER.yellow, [[-28, -138], [-32, -172], [-14, -154], [0, -178], [14, -154], [32, -172], [28, -138]]);
  disc(pen, look.trim, 0, -147, 5, 5, 0);
  for (const ex of [-8, 13])
    if (blow) line(pen, PAPER.black, 3, [[ex - 5, -122], [ex, -125], [ex + 5, -122]]);
    else disc(pen, PAPER.black, ex + glance * 3, -124, 3.8, 4.6, 0);
  if (blow) for (const cx of [-14, 24]) disc(pen, '#e2453a88', cx, -110, 8, 7, 0);
  if (sorry > 0.2) disc(pen, '#5c1022', 4, -101, 6, 6 * sorry + 2, 0);
  // The trombone, held out to the right, with the slide going in and out.
  pen.translate(10, -100);
  pen.rotate(-0.1 - blow * 0.16);
  const reach = 62 + ease(much) * 34;
  const brass = PAPER.yellow === look.robe ? '#f29a1f' : '#f2b01e';
  line(pen, brass, 6, [[0, 0], [reach, 0], [reach + 8, 7], [reach, 14], [14, 14]]);
  line(pen, brass, 7, [[16, 14], [-30, 20], [-38, 8], [-28, -4], [38, -16]]);
  snip(pen, brass, [[34, -20], [66, -42], [72, 6], [36, -11]]);
  disc(pen, look.skin, reach - 12, 8, 9, 9, 0);
  disc(pen, look.skin, 8, 10, 9, 9, 0);
  pen.restore();
}

/* ------------------------------------------------------------------------------------------- Hush */
const hush: Scene = {
  back(pen, W, H) {
    patchwork(pen, W, H, [PAPER.night, PAPER.blue, PAPER.blue, PAPER.night, PAPER.night, PAPER.violet], [0.3, 0.4, 0.3], [0.66, 0.5, 0.62]);
    disc(pen, PAPER.cream, -W * 0.66, -H * 0.62, 52);
    for (let i = 0; i < 18; i++) star(pen, PAPER.cream, Math.sin(i * 8.1 + 1) * W * 0.96, -H + Math.abs(Math.sin(i * 4.7)) * H * 0.75, 5 + (i % 4) * 3, i, 5, 0);
    cloud(pen, PAPER.lilac, 0, 100, Math.max(820, W * 1.9), 130);
  },
  draw(v) {
    const { pen, wide: W, tall: H } = v;
    const which = v.score.stops.findIndex(({ from, to }) => v.beat >= from - 0.05 && v.beat < to + 0.05);
    const stop = v.score.stops[which];
    const dark = stop ? Math.min(clamp((v.beat - stop.from) / 0.6), clamp((stop.to - v.beat) / 0.15)) : 0;
    const sorry = oops(v, 'hush');
    const ring = v.last?.good ? since(v) : 99;
    const sway = v.calm ? 0 : Math.sin(v.beat * (Math.PI / v.score.meter)) * 0.04;
    // The orchestra.
    [HOST[2]!, HOST[0]!, HOST[1]!, HOST[4]!].forEach((look, i) => {
      const x = [-262, -132, 132, 262][i]!;
      const bow = stop || v.calm ? 0 : Math.sin(v.beat * Math.PI) * 13;
      angel(pen, look, {
        x,
        y: 118,
        size: 0.84,
        lean: stop ? 0 : sway,
        shut: !stop && !sorry,
        glance: x < 0 ? 1 : -1,
        cross: sorry > 0.3,
        left: [-30 - bow, -84],
        right: i % 2 ? [34, -110] : [44 + bow, -86],
        over: (at) => {
          if (i % 2) {
            // A clarinet.
            line(at, PAPER.black, 9, [[0, -146], [34, -86]]);
            snip(at, PAPER.black, [[28, -92], [42, -96], [50, -72], [30, -68]], 0);
          } else {
            // A cello.
            cut(at, PAPER.brown, [[-15, -98], [15, -98], [12, -74], [24, -44], [0, -30], [-24, -44], [-12, -74]]);
            line(at, PAPER.black, 5, [[0, -96], [0, -142]]);
            line(at, PAPER.cream, 4, [[-44 + bow, -60], [48 + bow, -68]]);
          }
        },
      });
    });
    cloud(pen, PAPER.cream, 0, 268, Math.max(620, W * 1.2), 90);
    if (dark > 0) {
      pen.save();
      pen.globalAlpha = dark * 0.86;
      pen.fillStyle = '#080716';
      pen.beginPath();
      pen.rect(-W, -H, 2 * W, 2 * H);
      pen.ellipse(0, 140, 158, 186, 0, 0, TAU, true);
      pen.fill();
      pen.restore();
      // Only the eyes.
      if (dark > 0.7)
        for (const x of [-262, -132, 132, 262])
          for (const ex of [-10, 10]) {
            disc(pen, PAPER.cream, x + ex, 118 - 143.6, 6.3, 7.1, 0);
            disc(pen, PAPER.black, x + ex + (x < 0 ? 3 : -3), 118 - 142.8, 3.7, 4.4, 0);
          }
    }
    const tap = fading(since(v), 0.5);
    angel(pen, YOU, {
      x: 0,
      y: 258,
      size: 1.12,
      dip: nod(v, stop ? 0 : 3),
      left: [-46, -146],
      right: [mix(52, 8, tap), mix(-98, -92, tap)],
      mouth: sorry * 0.8,
      glance: stop ? 0 : -0.6,
      over: (at) => {
        const tilt = ring < 3 && !v.calm ? Math.sin(ring * 9) * 0.12 * (1 - ring / 3) : 0;
        at.save();
        at.translate(-46, -146);
        at.rotate(tilt);
        line(at, PAPER.cream, 2.5, [[0, 0], [0, 20]]);
        line(at, '#0b082344', 8, [[-22, 65], [1, 26], [32, 64], [-8, 66]]);
        line(at, ring < 0.4 ? PAPER.yellow : '#dfe6f2', 7, [[-24, 60], [0, 20], [30, 60], [-10, 61]]);
        at.restore();
        line(at, '#dfe6f2', 5, [[mix(52, 8, tap), mix(-98, -92, tap)], [mix(26, -20, tap), mix(-128, -98, tap)]]);
      },
    });
    if (ring < 3)
      for (const lag of [0, 0.4, 0.8]) {
        const go = ring - lag;
        if (go < 0 || go > 2) continue;
        pen.beginPath();
        pen.arc(-50, 142, 34 + go * 190, 0, TAU);
        pen.globalAlpha = 1 - go / 2;
        pen.strokeStyle = PAPER.yellow;
        pen.lineWidth = 5;
        pen.stroke();
        pen.globalAlpha = 1;
      }
    if (stop) {
      const beats = Math.round(stop.to - stop.from);
      if (v.easy)
        // Moons, to count by.
        for (let i = 0; i <= beats; i++) {
          const x = (i - beats / 2) * Math.min(44, 560 / beats);
          const come = v.beat >= stop.from + i - 0.04;
          if (i === beats) star(pen, PAPER.yellow, x, -190, 21, 0, 5, 0);
          else disc(pen, come ? PAPER.cream : '#fdf5e33d', x, -190, i % v.score.meter ? 8 : 12, i % v.score.meter ? 8 : 12, 0);
        }
      else cat(pen, mix(-W - 80, W + 80, clamp((v.beat - stop.from) / (beats * 1.13))), H > 330 ? 316 : 300, v.beat);
    }
  },
};
/** Nothing to do with anything. Please don't look at the cat. */
function cat(pen: Pen, x: number, y: number, beat: number): void {
  pen.save();
  pen.translate(x, y);
  const coat = PAPER.orange;
  for (const [lx, phase] of [[-32, 0], [-20, 2.6], [22, 1.6], [34, 4]] as const) line(pen, coat, 9, [[lx, -26], [lx + Math.sin(beat * 7.3 + phase) * 9, 0]]);
  cut(pen, coat, [[-44, -34], [-30, -52], [20, -50], [40, -44], [42, -26], [0, -20], [-40, -22]]);
  line(pen, coat, 9, [[-40, -40], [-60, -62], [-54 + Math.sin(beat * 2) * 8, -88]]);
  disc(pen, coat, 48, -56, 19, 17);
  snip(pen, coat, [[33, -64], [36, -86], [48, -72]], 0);
  snip(pen, coat, [[50, -72], [62, -86], [64, -62]], 0);
  for (const ex of [46, 60]) disc(pen, PAPER.yellow, ex, -58, 4.6, 5, 0);
  for (const ex of [47, 61]) disc(pen, PAPER.black, ex, -58, 1.8, 4.6, 0);
  pen.restore();
}

export const SCENES: Record<Act, Scene> = { clap, echo, catch: catching, march, ships, kings, hush };
