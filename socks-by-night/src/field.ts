import { CREAM, drawDog, drawSheep, drawSock, GOLD, INK, outline, puff, ROSE, star, TAU, ULTRAMARINE, VELLUM, VERDIGRIS, VERMILION, WOOD, type Pen } from './beasts';
import { dice, foldWalls, HIGH, WIDE, type Flock, type Sheep } from './flock';
import type { Page, Point, Segment } from './pages';

const SNOW = '#8ba6cd';

interface Said {
  readonly text: string;
  readonly at: Point;
  readonly loud: boolean;
  age: number;
}

/** The field, seen the way a monk would draw it: the ground from above and everything on it from the side. */
export class Field {
  private readonly pen: Pen;
  private readonly ground = document.createElement('canvas');
  private readonly tracks = document.createElement('canvas');
  private readonly night = document.createElement('canvas');
  private scale = 1;
  private tall = false;
  private wide = 0;
  private high = 0;
  private flock: Flock | null = null;
  private seed = 1;
  private readonly faces = new Map<number, 1 | -1>();
  private readonly trodden = new Map<number, number>();
  private dogFace: 1 | -1 = 1;
  private said: Said[] = [];
  private rings: { at: Point; age: number }[] = [];
  private flakes: { x: number; y: number; r: number }[] = [];
  private barking = 0;
  private time = 0;
  /** How far the glory has got, from 0 to 1. */
  glory = 0;
  singing = 0;
  sock = 0;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.pen = canvas.getContext('2d')!;
    const chance = dice(5);
    this.flakes = Array.from({ length: 70 }, () => ({ x: chance(), y: chance(), r: 1 + chance() * 2 }));
  }

  open(flock: Flock, seed: number, sock: number): void {
    this.flock = flock;
    this.seed = seed;
    this.sock = sock;
    this.faces.clear();
    this.trodden.clear();
    this.said = [];
    this.rings = [];
    this.glory = 0;
    this.singing = 0;
    this.barking = 0;
    this.paint();
  }

  /** Hang the field the way up that fits best, and paint it that size. */
  fit(width: number, height: number): void {
    const tall = height > width;
    const scale = Math.max(0.05, Math.min(width / (tall ? HIGH : WIDE), height / (tall ? WIDE : HIGH)));
    const dots = Math.min(2, devicePixelRatio || 1);
    const w = Math.round((tall ? HIGH : WIDE) * scale);
    const h = Math.round((tall ? WIDE : HIGH) * scale);
    if (this.tall === tall && this.wide === w && this.high === h && this.canvas.width === Math.round(w * dots)) return;
    this.tall = tall;
    this.wide = w;
    this.high = h;
    this.scale = scale * dots;
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.canvas.width = Math.round(w * dots);
    this.canvas.height = Math.round(h * dots);
    this.paint();
  }
  /** Where in the field a place on the screen is. */
  under(clientX: number, clientY: number): Point {
    const box = this.canvas.getBoundingClientRect();
    const a = (clientX - box.left) / (box.width || 1);
    const b = (clientY - box.top) / (box.height || 1);
    return this.tall ? { x: b * WIDE, y: a * HIGH } : { x: a * WIDE, y: b * HIGH };
  }
  /** Which way in the field a way on the screen is. */
  along(right: number, down: number): Point {
    return this.tall ? { x: down, y: right } : { x: right, y: down };
  }
  private on(p: Point): Point {
    return this.tall ? { x: p.y, y: p.x } : p;
  }
  /** Beasts are drawn bigger on small screens, or there'd be nothing to see. */
  private get beast(): number {
    const shown = this.wide / (this.tall ? HIGH : WIDE);
    return Math.max(1, Math.min(1.3, 0.66 / shown));
  }

  say(text: string, at: Point, loud = false): void {
    this.said.push({ text, at: { ...at }, loud, age: 0 });
  }
  bark(at: Point): void {
    this.barking = 0.28;
    this.rings.push({ at: { ...at }, age: 0 });
  }

  // ---- What doesn't move ----

  private paint(): void {
    const { flock, canvas } = this;
    if (!flock || !this.wide) return;
    for (const sheet of [this.ground, this.tracks]) {
      sheet.width = canvas.width;
      sheet.height = canvas.height;
    }
    this.night.width = Math.ceil(canvas.width / 4);
    this.night.height = Math.ceil(canvas.height / 4);
    const pen = this.ground.getContext('2d')!;
    pen.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    this.paintGround(pen, flock.page);
  }

  private paintGround(pen: Pen, page: Page): void {
    const chance = dice(this.seed * 97 + 3);
    const wide = this.tall ? HIGH : WIDE;
    const high = this.tall ? WIDE : HIGH;
    pen.fillStyle = SNOW;
    pen.fillRect(0, 0, wide, high);
    for (let i = 0; i < 46; i++) {
      const x = chance() * wide;
      const y = chance() * high;
      const r = 60 + chance() * 130;
      const wash = pen.createRadialGradient(x, y, 0, x, y, r);
      const colour = chance() < 0.62 ? '178,199,228' : '104,134,181';
      wash.addColorStop(0, `rgba(${colour},.5)`);
      wash.addColorStop(1, `rgba(${colour},0)`);
      pen.fillStyle = wash;
      pen.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // Drifts, in the curls that they used for clouds, water and hair alike.
    pen.lineCap = 'round';
    for (let i = 0; i < 30; i++) {
      const x = chance() * wide;
      const y = chance() * high;
      const long = 34 + chance() * 60;
      pen.beginPath();
      pen.moveTo(x, y);
      pen.quadraticCurveTo(x + long * 0.45, y - long * 0.3, x + long, y - 2);
      pen.quadraticCurveTo(x + long * 1.18, y + 5, x + long * 1.06, y + 10);
      pen.quadraticCurveTo(x + long * 0.94, y + 11, x + long * 0.96, y + 4);
      pen.lineWidth = 2.2;
      pen.strokeStyle = 'rgba(244,248,255,.75)';
      pen.stroke();
    }
    for (let i = 0; i < 90; i++) {
      const x = chance() * wide;
      const y = chance() * high;
      if (i % 3 === 0) {
        // Grass that is having a hard winter.
        pen.beginPath();
        for (const lean of [-6, -2, 3, 7]) {
          pen.moveTo(x + lean * 0.3, y);
          pen.quadraticCurveTo(x + lean * 0.4, y - 6, x + lean, y - 10 - Math.abs(lean % 3));
        }
        pen.lineWidth = 1.5;
        pen.strokeStyle = '#3d5a63';
        pen.stroke();
      } else {
        pen.fillStyle = 'rgba(250,252,255,.7)';
        for (const [dx, dy] of [[0, -3], [-3, 2], [3, 2]] as const) {
          pen.beginPath();
          pen.arc(x + dx, y + dy, 1.4, 0, TAU);
          pen.fill();
        }
      }
    }
    for (const { x, y, rx, ry } of page.ice ?? []) this.paintIce(pen, this.on({ x, y }), this.tall ? ry : rx, this.tall ? rx : ry, chance);
    // It goes under the bridge, whatever the sheep think.
    if (page.water?.length) this.paintWater(pen, page.water.flat().map((p) => this.on(p)));
    for (const bridge of page.bridges ?? []) this.paintBridge(pen, bridge);
    for (const fold of page.folds) this.paintFloor(pen, fold, chance);
    const stones: { x: number; y: number; wattle: boolean }[] = [];
    const lay = ([ax, ay, bx, by]: Segment, wattle: boolean): void => {
      const from = this.on({ x: ax, y: ay });
      const to = this.on({ x: bx, y: by });
      const long = Math.hypot(to.x - from.x, to.y - from.y);
      const count = Math.max(1, Math.round(long / (wattle ? 17 : 21)));
      for (let i = 0; i <= count; i++) stones.push({ x: from.x + ((to.x - from.x) * i) / count, y: from.y + ((to.y - from.y) * i) / count, wattle });
    };
    for (const wall of page.walls ?? []) lay(wall, false);
    for (const fold of page.folds) for (const wall of foldWalls(fold).walls) lay(wall, true);
    stones.sort((a, b) => a.y - b.y);
    for (const { x, y, wattle } of stones) (wattle ? paintStake : paintStone)(pen, x, y, chance);
    // The edge of the picture, ruled twice.
    pen.lineWidth = 7;
    pen.strokeStyle = GOLD;
    pen.strokeRect(3.5, 3.5, wide - 7, high - 7);
    pen.lineWidth = 1.6;
    pen.strokeStyle = INK;
    pen.strokeRect(0.8, 0.8, wide - 1.6, high - 1.6);
    pen.strokeRect(7.5, 7.5, wide - 15, high - 15);
  }

  private paintIce(pen: Pen, at: Point, rx: number, ry: number, chance: () => number): void {
    pen.beginPath();
    pen.ellipse(at.x, at.y, rx + 5, ry + 5, 0, 0, TAU);
    pen.lineWidth = 17;
    pen.strokeStyle = '#eef4fb';
    pen.stroke();
    pen.beginPath();
    pen.ellipse(at.x, at.y, rx, ry, 0, 0, TAU);
    outline(pen, '#cfe6e6', 2);
    pen.save();
    pen.clip();
    pen.lineCap = 'round';
    for (let i = 0; i < 34; i++) {
      const x = at.x + (chance() * 2 - 1) * rx;
      const y = at.y + (chance() * 2 - 1) * ry;
      const long = 20 + chance() * 70;
      pen.beginPath();
      pen.moveTo(x, y);
      pen.quadraticCurveTo(x + long / 2, y - 9 * chance(), x + long, y - long * 0.22);
      pen.lineWidth = 1 + chance() * 2;
      pen.strokeStyle = i % 3 ? 'rgba(255,255,255,.9)' : 'rgba(77,128,148,.45)';
      pen.stroke();
    }
    pen.restore();
    this.fish(pen, at.x - rx * 0.35, at.y + ry * 0.45, 0.35);
  }

  private fish(pen: Pen, x: number, y: number, alpha: number): void {
    pen.save();
    pen.globalAlpha = alpha;
    pen.translate(x, y);
    pen.beginPath();
    pen.moveTo(-26, -9);
    pen.lineTo(-14, 0);
    pen.lineTo(-26, 9);
    pen.lineTo(-19, 0);
    pen.closePath();
    outline(pen, ROSE);
    pen.beginPath();
    pen.ellipse(3, 0, 20, 9, 0, 0, TAU);
    outline(pen, ROSE);
    pen.beginPath();
    pen.arc(14, -2, 2.4, 0, TAU);
    outline(pen, '#fff', 1);
    pen.beginPath();
    pen.arc(17, 4, 3, Math.PI, TAU);
    pen.stroke();
    pen.restore();
  }

  private paintWater(pen: Pen, points: readonly Point[]): void {
    const trace = (aside: number): void => {
      pen.beginPath();
      let last: Point = points[0]!;
      points.forEach((p, i) => {
        const before = points[Math.max(0, i - 1)]!;
        const after = points[Math.min(points.length - 1, i + 1)]!;
        const long = Math.hypot(after.x - before.x, after.y - before.y) || 1;
        const x = p.x + ((after.y - before.y) / long) * aside;
        const y = p.y - ((after.x - before.x) / long) * aside;
        if (i === 0) pen.moveTo(x, y);
        else {
          pen.quadraticCurveTo(last.x, last.y, (last.x + x) / 2, (last.y + y) / 2);
          if (i === points.length - 1) pen.lineTo(x, y);
        }
        last = { x, y };
      });
    };
    pen.lineCap = 'round';
    pen.lineJoin = 'round';
    for (const [width, colour] of [[64, '#eef4fb'], [50, INK], [46, ULTRAMARINE]] as const) {
      trace(0);
      pen.lineWidth = width;
      pen.strokeStyle = colour;
      pen.stroke();
    }
    pen.setLineDash([22, 13]);
    for (const [aside, colour] of [[-14, '#6f92d6'], [-5, '#e8effa'], [5, '#6f92d6'], [14, '#e8effa']] as const) {
      trace(aside);
      pen.lineDashOffset = aside * 3;
      pen.lineWidth = 2;
      pen.strokeStyle = colour;
      pen.stroke();
    }
    pen.setLineDash([]);
    const middle = points[points.length - 2]!;
    this.fish(pen, middle.x, middle.y + 26, 1);
  }

  private paintBridge(pen: Pen, { x, y }: Point): void {
    const half = 52;
    const wide = 60;
    for (let i = -5; i <= 5; i++) {
      const a = this.on({ x: x + (i / 5.5) * half - 5, y: y - wide });
      const b = this.on({ x: x + (i / 5.5) * half + 5, y: y + wide });
      pen.beginPath();
      pen.rect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y));
      outline(pen, i % 2 ? '#a8713f' : '#bb8550', 1.4);
    }
    for (const side of [-1, 1]) {
      const a = this.on({ x: x - half - 6, y: y + side * wide });
      const b = this.on({ x: x + half + 6, y: y + side * wide });
      pen.lineCap = 'round';
      for (const [width, colour] of [[10, INK], [6.4, WOOD]] as const) {
        pen.beginPath();
        pen.moveTo(a.x, a.y);
        pen.lineTo(b.x, b.y);
        pen.lineWidth = width;
        pen.strokeStyle = colour;
        pen.stroke();
      }
    }
  }

  private paintFloor(pen: Pen, fold: Page['folds'][number], chance: () => number): void {
    const a = this.on(fold);
    const b = this.on({ x: fold.x + fold.w, y: fold.y + fold.h });
    pen.fillStyle = fold.stable ? '#e6c877' : '#d9bb72';
    pen.fillRect(a.x, a.y, b.x - a.x, b.y - a.y);
    pen.lineWidth = 1.3;
    for (let i = 0; i < 130; i++) {
      const x = a.x + 6 + chance() * (b.x - a.x - 24);
      const y = a.y + 6 + chance() * (b.y - a.y - 12);
      pen.beginPath();
      pen.moveTo(x, y);
      pen.lineTo(x + 6 + chance() * 10, y + (chance() - 0.5) * 9);
      pen.strokeStyle = i % 3 ? '#b38a3c' : '#f3df9f';
      pen.stroke();
    }
  }

  // ---- What does ----

  advance(seconds: number): void {
    this.time += seconds;
    this.barking = Math.max(0, this.barking - seconds);
    this.singing = Math.max(0, this.singing - seconds);
    for (const said of this.said) said.age += seconds;
    this.said = this.said.filter(({ age }) => age < 1.7);
    for (const ring of this.rings) ring.age += seconds;
    this.rings = this.rings.filter(({ age }) => age < 0.5);
    this.tread();
  }

  /** Leave footprints. */
  private tread(): void {
    const { flock } = this;
    if (!flock) return;
    const pen = this.tracks.getContext('2d')!;
    pen.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    pen.fillStyle = 'rgba(62,87,134,.38)';
    const step = (id: number, thing: { x: number; y: number; vx: number; vy: number; walked: number }, size: number): void => {
      const last = this.trodden.get(id) ?? 0;
      if (thing.walked - last < 15) return;
      this.trodden.set(id, thing.walked);
      const p = this.on(thing);
      const v = this.on({ x: thing.vx, y: thing.vy });
      const long = Math.hypot(v.x, v.y) || 1;
      const side = Math.floor(thing.walked / 15) % 2 ? 5 : -5;
      pen.beginPath();
      pen.ellipse(p.x - (v.y / long) * side, p.y + (v.x / long) * side, size * 1.3, size, Math.atan2(v.y, v.x), 0, TAU);
      pen.fill();
    };
    for (const one of flock.sheep) if (!one.asleep && !one.onIce && one.fold === null) step(one.id, one, 2.5);
    if (flock.dog.leap < 0.2) step(-1, flock.dog, 2.9);
  }

  draw(still = false): void {
    const { pen, flock } = this;
    if (!flock || !this.wide) return;
    const { page, dog } = flock;
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.drawImage(this.ground, 0, 0);
    pen.drawImage(this.tracks, 0, 0);
    pen.setTransform(this.scale, 0, 0, this.scale, 0, 0);

    const things: { y: number; draw: () => void }[] = [];
    const put = (at: Point, draw: () => void, size = 1, deeper = 0): void => {
      const p = this.on(at);
      things.push({
        y: p.y + deeper,
        draw: () => {
          pen.save();
          pen.translate(p.x, p.y);
          pen.scale(size, size);
          draw();
          pen.restore();
        },
      });
    };
    for (const tree of page.trees ?? []) put(tree, () => paintTree(pen, tree.r, (tree.x * 7 + tree.y) % 3), 1, 6);
    for (const house of page.houses ?? []) put({ x: house.x + house.w / 2, y: house.y + house.h / 2 }, () => paintCottage(pen, this.time, still), 1, 40);
    (page.hurdles ?? []).forEach((hurdle, i) => {
      const at = { x: (hurdle[0] + hurdle[2]) / 2, y: (hurdle[1] + hurdle[3]) / 2 };
      const from = this.on({ x: hurdle[0], y: hurdle[1] });
      const to = this.on({ x: hurdle[2], y: hurdle[3] });
      const middle = this.on(at);
      put(at, () => paintHurdle(pen, { x: from.x - middle.x, y: from.y - middle.y }, { x: to.x - middle.x, y: to.y - middle.y }, flock.broken.has(i)));
    });
    (page.cradles ?? []).forEach((cradle, i) => put(cradle, () => paintCradle(pen, cradle.holds, flock.opened.has(i), still ? 0 : this.time + i * 2)));
    page.folds.forEach((fold) => {
      const { gate } = foldWalls(fold);
      for (const at of [{ x: gate[0], y: gate[1] }, { x: gate[2], y: gate[3] }]) put(at, () => paintPost(pen, fold.mark, still ? 0 : this.time), 1, 1);
      if (fold.stable) {
        const deep = { left: { x: fold.x + fold.w - 96, y: fold.y + fold.h / 2 }, right: { x: fold.x + 96, y: fold.y + fold.h / 2 }, top: { x: fold.x + fold.w / 2, y: fold.y + fold.h - 96 }, bottom: { x: fold.x + fold.w / 2, y: fold.y + 96 } }[fold.gate];
        put(deep, () => paintStable(pen, still ? 0 : this.time), 1, 30);
      }
    });
    if (flock.sock) {
      const { sock } = flock;
      put(sock, () => {
        pen.rotate(0.5);
        pen.scale(0.85, 0.85);
        drawSock(pen, this.sock);
        if (!still) star(pen, -13, -22, 4 + Math.sin(this.time * 4) * 3, '#fff', 0.8);
      });
    }

    const beast = this.beast;
    for (const one of flock.sheep) {
      if (one.asleep) {
        put(one, () => paintLump(pen, still ? 0 : this.time + one.id), beast);
        continue;
      }
      put(one, () => {
        shadow(pen, one.kind === 'lamb' ? 14 : one.kind === 'ram' ? 25 : 20);
        if (one.temper === 'pawing') paintTemper(pen, this.time);
        drawSheep(pen, this.look(one));
      }, beast);
    }
    const speed = Math.hypot(dog.vx, dog.vy);
    const vx = this.on({ x: dog.vx, y: dog.vy }).x;
    if (Math.abs(vx) > 14) this.dogFace = vx > 0 ? 1 : -1;
    put(dog, () => {
      shadow(pen, 24 - dog.leap * 7);
      pen.translate(0, -30 * dog.leap);
      drawDog(pen, { face: this.dogFace, walked: dog.walked, speed, barking: this.barking > 0, dizzy: dog.dizzy > 0, time: still ? 0 : this.time });
    }, beast);
    things.sort((a, b) => a.y - b.y);
    for (const thing of things) thing.draw();

    for (const { at, age } of this.rings) {
      const p = this.on(at);
      pen.beginPath();
      for (let i = 0; i < 14; i++) {
        const angle = (i / 14) * TAU + 0.2;
        const from = 34 + age * 270;
        pen.moveTo(p.x + Math.cos(angle) * from, p.y - 16 + Math.sin(angle) * from);
        pen.lineTo(p.x + Math.cos(angle) * (from + 22), p.y - 16 + Math.sin(angle) * (from + 22));
      }
      pen.lineCap = 'round';
      pen.lineWidth = 4;
      pen.strokeStyle = `rgba(198,61,34,${1 - age * 2})`;
      pen.stroke();
    }
    if (!still) this.snowfall();
    if (page.dark) this.dim(flock);
    if (this.glory > 0) this.shine(flock);
    this.speak();
  }

  private look(one: Sheep) {
    const v = this.on({ x: one.vx, y: one.vy });
    const speed = Math.hypot(v.x, v.y);
    let face = this.faces.get(one.id) ?? (one.id % 2 ? 1 : -1);
    if (Math.abs(v.x) > 9) face = v.x > 0 ? 1 : -1;
    if (one.temper === 'pawing') face = this.on(this.flock!.dog).x > this.on(one).x ? 1 : -1;
    this.faces.set(one.id, face);
    return {
      kind: one.kind, mark: one.mark, face, walked: one.walked, fear: one.fear, moving: speed > 6, ice: one.onIce && speed > 25, cover: one.cover,
      eating: speed < 6 && one.fear < 0.1 && this.singing <= 0 && (one.id * 1.7 + this.time) % 7 < 4.5, angry: one.kind === 'ram', dizzy: one.temper === 'dizzy',
      singing: this.singing > 0 && one.fold !== null, time: this.time + one.id,
    };
  }

  private snowfall(): void {
    const { pen } = this;
    const wide = this.tall ? HIGH : WIDE;
    const high = this.tall ? WIDE : HIGH;
    pen.fillStyle = 'rgba(255,255,255,.85)';
    pen.beginPath();
    for (const { x, y, r } of this.flakes) {
      const fall = (y + this.time * (0.02 + r * 0.012)) % 1;
      const px = ((x + Math.sin(this.time * 0.5 + y * 20) * 0.012 + 1) % 1) * wide;
      pen.moveTo(px + r, fall * high);
      pen.arc(px, fall * high, r, 0, TAU);
    }
    pen.fill();
  }

  /** Paint the night over it, with holes where there is a light. */
  private dim(flock: Flock): void {
    const { night, pen } = this;
    const dark = night.getContext('2d')!;
    dark.setTransform(1, 0, 0, 1, 0, 0);
    dark.globalCompositeOperation = 'source-over';
    dark.clearRect(0, 0, night.width, night.height);
    const alpha = 0.955 * (1 - this.glory);
    dark.fillStyle = `rgba(13,17,48,${alpha})`;
    dark.fillRect(0, 0, night.width, night.height);
    dark.setTransform(this.scale / 4, 0, 0, this.scale / 4, 0, 0);
    dark.globalCompositeOperation = 'destination-out';
    const hole = (at: Point, r: number): void => {
      const p = this.on(at);
      const light = dark.createRadialGradient(p.x, p.y - 14, r * 0.3, p.x, p.y - 14, r);
      light.addColorStop(0, 'rgba(0,0,0,1)');
      light.addColorStop(0.6, 'rgba(0,0,0,.75)');
      light.addColorStop(1, 'rgba(0,0,0,0)');
      dark.fillStyle = light;
      dark.fillRect(p.x - r, p.y - 14 - r, r * 2, r * 2);
    };
    hole(flock.dog, 215);
    for (const fold of flock.page.folds) hole(foldWalls(fold).middle, 190);
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.imageSmoothingEnabled = true;
    pen.drawImage(night, 0, 0, this.canvas.width, this.canvas.height);
    pen.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    // Everybody's eyes.
    for (const one of flock.sheep) {
      if (one.asleep || one.fold !== null) continue;
      if (Math.hypot(one.x - flock.dog.x, one.y - flock.dog.y) < 160 || (this.time + one.id * 1.3) % 4 < 0.15) continue;
      const p = this.on(one);
      const side = (this.faces.get(one.id) ?? 1) * 17;
      pen.fillStyle = one.kind === 'wolf' ? '#ff8d5c' : '#ffe9a3';
      for (const x of [-3.4, 3.4]) {
        pen.beginPath();
        pen.ellipse(p.x + side + x, p.y - 29, 2.3, 2.7, 0, 0, TAU);
        pen.fill();
      }
    }
  }

  private shine(flock: Flock): void {
    const { pen, glory } = this;
    const fold = flock.page.folds[0]!;
    const p = this.on({ x: fold.x + fold.w / 2, y: fold.y + fold.h / 2 });
    pen.save();
    // Everything the colour of gold leaf, and then lit.
    pen.globalCompositeOperation = 'color';
    pen.fillStyle = `rgba(226,170,50,${0.62 * glory})`;
    pen.fillRect(0, 0, WIDE, WIDE);
    pen.globalCompositeOperation = 'soft-light';
    const light = pen.createRadialGradient(p.x, p.y, 20, p.x, p.y, 1200 * glory + 30);
    light.addColorStop(0, `rgba(255,226,130,${0.95 * glory})`);
    light.addColorStop(0.6, `rgba(255,205,90,${0.6 * glory})`);
    light.addColorStop(1, 'rgba(255,205,90,0)');
    pen.fillStyle = light;
    pen.fillRect(0, 0, WIDE, WIDE);
    pen.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 28; i++) {
      const angle = (i / 28) * TAU + this.time * 0.03;
      pen.beginPath();
      pen.moveTo(p.x + Math.cos(angle) * 190, p.y + Math.sin(angle) * 190);
      pen.lineTo(p.x + Math.cos(angle) * (190 + 900 * glory), p.y + Math.sin(angle) * (190 + 900 * glory));
      pen.lineWidth = i % 2 ? 2 : 4;
      pen.strokeStyle = `rgba(255,222,120,${0.5 * glory})`;
      pen.stroke();
    }
    pen.restore();
  }

  /** What has just been said, on little scrolls. */
  private speak(): void {
    const { pen } = this;
    const big = this.beast;
    const wide = this.tall ? HIGH : WIDE;
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    for (const { text, at, loud, age } of this.said) {
      const p = this.on(at);
      const size = (loud ? 34 : 27) * big;
      pen.font = `${size}px 'Pirata One', serif`;
      const half = pen.measureText(text).width / 2 + 14 * big;
      const pop = Math.min(1, age * 7);
      const x = Math.max(half + 12, Math.min(wide - half - 12, p.x));
      const y = Math.max(size + 10, p.y - 62 * big - age * 16);
      pen.save();
      pen.globalAlpha = Math.min(1, (1.7 - age) * 3);
      pen.translate(x, y);
      pen.scale(pop, pop);
      const tall = size * 0.62;
      pen.beginPath();
      pen.moveTo(-half, -tall);
      pen.quadraticCurveTo(0, -tall - 6, half, -tall);
      pen.quadraticCurveTo(half + 9, 0, half, tall);
      pen.quadraticCurveTo(0, tall - 6, -half, tall);
      pen.quadraticCurveTo(-half - 9, 0, -half, -tall);
      pen.closePath();
      outline(pen, VELLUM, 2);
      pen.fillStyle = loud ? ULTRAMARINE : VERMILION;
      pen.fillText(text, 0, -1);
      pen.restore();
    }
  }
}

function shadow(pen: Pen, size: number): void {
  pen.beginPath();
  pen.ellipse(0, 1, size, size * 0.3, 0, 0, TAU);
  pen.fillStyle = 'rgba(38,57,102,.38)';
  pen.fill();
}

function paintStone(pen: Pen, x: number, y: number, chance: () => number): void {
  const wide = 11 + chance() * 3;
  pen.beginPath();
  pen.roundRect(x - wide, y - 17, wide * 2, 26, 7);
  outline(pen, ['#b9ab97', '#a3968a', '#c7b79d', '#99908c'][Math.floor(chance() * 4)]!);
  puff(pen, x, y - 18, wide, 4.5, 6, chance());
  outline(pen, '#f6f9ff', 1.3);
}

function paintStake(pen: Pen, x: number, y: number, chance: () => number): void {
  pen.beginPath();
  pen.roundRect(x - 9.5, y - 14, 19, 18, 3);
  outline(pen, '#a4733f', 1.4);
  pen.beginPath();
  for (const row of [-9, -4, 1]) {
    pen.moveTo(x - 9, y + row);
    pen.quadraticCurveTo(x, y + row + (chance() < 0.5 ? 3 : -3), x + 9, y + row);
  }
  pen.lineWidth = 1.2;
  pen.strokeStyle = INK;
  pen.stroke();
  pen.beginPath();
  pen.roundRect(x - 3, y - 23 - chance() * 3, 6, 27, 2.4);
  outline(pen, '#c08c52', 1.4);
}

function paintPost(pen: Pen, mark: Page['folds'][number]['mark'], time: number): void {
  const glow = pen.createRadialGradient(0, -48, 2, 0, -48, 64);
  glow.addColorStop(0, 'rgba(255,226,130,.75)');
  glow.addColorStop(1, 'rgba(255,226,130,0)');
  pen.fillStyle = glow;
  pen.fillRect(-64, -112, 128, 128);
  pen.beginPath();
  pen.roundRect(-5, -36, 10, 42, 3);
  outline(pen, WOOD);
  pen.beginPath();
  pen.roundRect(-9, -58, 18, 22, 4);
  outline(pen, VERMILION);
  pen.beginPath();
  pen.ellipse(0, -45 - Math.sin(time * 9), 4, 7 + Math.sin(time * 11), 0, 0, TAU);
  pen.fillStyle = '#ffe27a';
  pen.fill();
  if (!mark) return;
  pen.beginPath();
  pen.moveTo(0, -60);
  pen.lineTo(0, -98);
  pen.lineWidth = 3;
  pen.strokeStyle = INK;
  pen.stroke();
  const wave = Math.sin(time * 3) * 3;
  pen.beginPath();
  pen.moveTo(1, -98);
  pen.quadraticCurveTo(18, -102 + wave, 36, -97);
  pen.lineTo(36, -69);
  pen.quadraticCurveTo(18, -73 + wave, 1, -69);
  pen.closePath();
  outline(pen, CREAM);
  pen.beginPath();
  if (mark === 'cross') {
    pen.moveTo(10, -84);
    pen.lineTo(28, -84);
    pen.moveTo(19, -93);
    pen.lineTo(19, -75);
  } else pen.arc(19, -84, 8, 0, TAU);
  pen.lineWidth = 5;
  pen.strokeStyle = mark === 'cross' ? VERMILION : ULTRAMARINE;
  pen.stroke();
}

function paintTree(pen: Pen, r: number, sort: number): void {
  shadow(pen, r * 1.5);
  pen.beginPath();
  pen.moveTo(-7, 6);
  pen.quadraticCurveTo(-3, -20, -6, -52);
  pen.lineTo(6, -52);
  pen.quadraticCurveTo(3, -20, 8, 6);
  pen.closePath();
  outline(pen, WOOD);
  // Three sorts of tree, none of which has ever grown.
  const leaf = [VERDIGRIS, '#2f6a68', '#587c45'][sort]!;
  const crowns: readonly (readonly [number, number, number])[] = sort === 0 ? [[-r * 0.8, -52, r * 0.8], [r * 0.8, -54, r * 0.8], [0, -84, r]] : sort === 1 ? [[0, -52, r * 1.15], [0, -84, r * 0.9], [0, -110, r * 0.62]] : [[0, -74, r * 1.4]];
  for (const [x, y, size] of crowns) {
    puff(pen, x, y, size, size * 0.86, 9, 0.3);
    outline(pen, leaf);
    pen.beginPath();
    for (let i = 0; i < 7; i++) {
      const angle = i * 2.4;
      const far = size * 0.24 * Math.sqrt(i);
      const px = x + Math.cos(angle) * far;
      const py = y + 4 + Math.sin(angle) * far;
      pen.moveTo(px - 3, py);
      pen.quadraticCurveTo(px, py - 5, px + 3, py);
    }
    pen.lineWidth = 1.5;
    pen.strokeStyle = '#a9cfa0';
    pen.stroke();
    pen.beginPath();
    pen.moveTo(x - size * 0.92, y - size * 0.42);
    pen.quadraticCurveTo(x - size * 0.4, y - size * 1.4, x + size * 0.1, y - size * 1.12);
    pen.quadraticCurveTo(x + size * 0.75, y - size * 1.2, x + size * 0.95, y - size * 0.4);
    pen.quadraticCurveTo(x + size * 0.5, y - size * 0.75, x + size * 0.25, y - size * 0.45);
    pen.quadraticCurveTo(x - size * 0.2, y - size * 0.8, x - size * 0.92, y - size * 0.42);
    pen.closePath();
    outline(pen, '#f6f9ff', 1.4);
  }
  if (sort !== 2) return;
  // An owl, or possibly a bishop.
  pen.beginPath();
  pen.ellipse(3, -70, 8, 11, 0, 0, TAU);
  outline(pen, '#d8b27a', 1.4);
  for (const x of [0, 6.4]) {
    pen.beginPath();
    pen.arc(x, -74, 3, 0, TAU);
    outline(pen, '#fff', 1);
    pen.beginPath();
    pen.arc(x, -74, 1.1, 0, TAU);
    pen.fillStyle = INK;
    pen.fill();
  }
}

function paintLump(pen: Pen, time: number): void {
  pen.beginPath();
  pen.moveTo(-25, 3);
  pen.quadraticCurveTo(-22, -20, -2, -22 - Math.sin(time * 1.6) * 1.5);
  pen.quadraticCurveTo(21, -20, 26, 3);
  pen.quadraticCurveTo(0, 9, -25, 3);
  pen.closePath();
  outline(pen, '#f6f9ff');
  // One ear is always left out.
  pen.beginPath();
  pen.ellipse(15, -17, 7, 3, -0.7, 0, TAU);
  outline(pen, '#ecd6b4', 1.4);
  pen.beginPath();
  pen.moveTo(-14, -6);
  pen.quadraticCurveTo(-6, -13, 4, -9);
  pen.lineWidth = 1.4;
  pen.strokeStyle = '#a9bfde';
  pen.stroke();
  pen.font = "19px 'Pirata One', serif";
  pen.textAlign = 'center';
  pen.fillStyle = INK;
  const up = (time * 0.5) % 1;
  pen.globalAlpha = Math.sin(up * Math.PI);
  pen.fillText('z', 21 + up * 9, -25 - up * 17);
  pen.globalAlpha = 1;
}

function paintHurdle(pen: Pen, from: Point, to: Point, broken: boolean): void {
  const posts = 6;
  pen.lineCap = 'round';
  const at = (i: number): Point => ({ x: from.x + ((to.x - from.x) * i) / posts, y: from.y + ((to.y - from.y) * i) / posts });
  if (!broken)
    for (const up of [-26, -13]) {
      for (const [width, colour] of [[7.4, INK], [4.2, '#d79a55']] as const) {
        pen.beginPath();
        pen.moveTo(from.x, from.y + up);
        pen.lineTo(to.x, to.y + up);
        pen.lineWidth = width;
        pen.strokeStyle = colour;
        pen.stroke();
      }
    }
  for (let i = 0; i <= posts; i++) {
    const p = at(i);
    pen.save();
    pen.translate(p.x, p.y);
    if (broken) {
      if (i === 0 || i === posts) pen.rotate(i ? 0.5 : -0.5);
      else {
        // Bits.
        pen.translate((i % 2 ? 26 : -20) + i * 4, (i % 3) * 12 - 10);
        pen.rotate(i * 1.9);
      }
      pen.scale(1, 0.62);
    }
    pen.beginPath();
    pen.roundRect(-3.6, -35, 7.2, 38, 3);
    outline(pen, '#d79a55', 1.5);
    pen.restore();
  }
}

function paintCottage(pen: Pen, time: number, still: boolean): void {
  pen.translate(0, 40);
  pen.beginPath();
  pen.rect(-74, -78, 148, 80);
  outline(pen, '#ead9b6', 2);
  pen.beginPath();
  for (const x of [-50, 50, 20]) {
    pen.moveTo(x, -78);
    pen.lineTo(x, 2);
  }
  pen.moveTo(-74, -42);
  pen.lineTo(74, -42);
  pen.lineWidth = 5;
  pen.strokeStyle = WOOD;
  pen.stroke();
  pen.beginPath();
  pen.roundRect(-34, -52, 38, 54, [19, 19, 0, 0]);
  outline(pen, VERMILION, 2);
  pen.beginPath();
  pen.rect(27, -66, 17, 17);
  outline(pen, '#ffdd7c', 2);
  pen.beginPath();
  pen.moveTo(-92, -70);
  pen.quadraticCurveTo(-62, -122, -44, -132);
  pen.lineTo(46, -132);
  pen.quadraticCurveTo(66, -120, 92, -70);
  pen.closePath();
  outline(pen, '#cfa04c', 2);
  pen.beginPath();
  for (let x = -80; x <= 80; x += 14) {
    pen.moveTo(x * 0.62, -122);
    pen.lineTo(x, -78);
  }
  pen.lineWidth = 1.4;
  pen.strokeStyle = '#8f6426';
  pen.stroke();
  puff(pen, 0, -130, 48, 9, 9);
  outline(pen, '#f6f9ff');
  if (still) return;
  for (let i = 0; i < 3; i++) {
    const up = (time * 0.25 + i / 3) % 1;
    pen.globalAlpha = 0.6 * (1 - up);
    puff(pen, 34 + up * 24, -146 - up * 46, 7 + up * 9, 5 + up * 6, 7);
    pen.fillStyle = '#f4f0ea';
    pen.fill();
  }
  pen.globalAlpha = 1;
}

function paintCradle(pen: Pen, holds: 'baby' | 'cat' | 'sheep', opened: boolean, time: number): void {
  pen.rotate(Math.sin(time * 2) * 0.09);
  pen.beginPath();
  pen.moveTo(-30, 0);
  pen.quadraticCurveTo(0, 15, 30, 0);
  pen.lineWidth = 6.5;
  pen.strokeStyle = INK;
  pen.stroke();
  pen.lineWidth = 3.4;
  pen.strokeStyle = WOOD;
  pen.stroke();
  const gone = opened && holds === 'sheep';
  if (!gone) {
    puff(pen, 4, -24, 20, 9, 9);
    outline(pen, CREAM);
    pen.save();
    pen.translate(-15, -30);
    // They all have the same bonnet.
    puff(pen, 0, 0, 11, 11, 9);
    outline(pen, '#fff');
    pen.beginPath();
    pen.ellipse(0, 1, 8, 8.4, 0, 0, TAU);
    outline(pen, !opened ? '#e9c9a6' : holds === 'cat' ? '#4a4152' : '#f0c8a8', 1.3);
    if (opened && holds === 'cat') {
      for (const x of [-5, 5]) {
        pen.beginPath();
        pen.moveTo(x - 3, -5);
        pen.lineTo(x, -15);
        pen.lineTo(x + 3, -5);
        pen.closePath();
        outline(pen, '#4a4152', 1.2);
        pen.beginPath();
        pen.ellipse(x * 0.65, -0.5, 2.2, 2.6, 0, 0, TAU);
        pen.fillStyle = '#e6d34c';
        pen.fill();
      }
    } else {
      pen.beginPath();
      for (const x of [-3.4, 3.4]) {
        pen.moveTo(x - 2, -0.5);
        pen.quadraticCurveTo(x, opened ? -3.4 : 2, x + 2, -0.5);
      }
      pen.lineWidth = 1.2;
      pen.strokeStyle = INK;
      pen.stroke();
      if (opened) {
        pen.beginPath();
        pen.ellipse(0, 5, 3.4, 2.8, 0, 0, TAU);
        pen.fillStyle = '#8c2320';
        pen.fill();
      }
    }
    pen.restore();
  }
  pen.beginPath();
  pen.moveTo(-28, -24);
  pen.lineTo(28, -20);
  pen.lineTo(23, 3);
  pen.lineTo(-23, 3);
  pen.closePath();
  outline(pen, '#c08c52');
  star(pen, 0, -9, 6, GOLD, 1.1);
}

function paintTemper(pen: Pen, time: number): void {
  for (const side of [-1, 1])
    for (let i = 0; i < 2; i++) {
      const out = (time * 2.4 + i / 2) % 1;
      pen.globalAlpha = 1 - out;
      puff(pen, side * (30 + out * 16), -34 - out * 8, 3 + out * 5, 3 + out * 4, 6);
      outline(pen, '#fff', 1.1);
    }
  pen.globalAlpha = 1;
}

function halo(pen: Pen, x: number, y: number, r: number): void {
  pen.beginPath();
  pen.arc(x, y, r, 0, TAU);
  outline(pen, '#f1c64c', 1.4);
}

function paintStable(pen: Pen, time: number): void {
  pen.translate(0, 34);
  star(pen, 0, -196, 21 + Math.sin(time * 2) * 2.5, '#ffd95e', 2);
  pen.beginPath();
  pen.rect(-50, -104, 100, 106);
  outline(pen, '#6d4326', 2);
  for (const x of [-52, 52]) {
    pen.beginPath();
    pen.rect(x - 5, -108, 10, 112);
    outline(pen, '#b9803f');
  }
  // Two people who have had a long day.
  for (const [x, robe, hood] of [[-26, ULTRAMARINE, '#e9f0fb'], [27, VERMILION, '#7d5a3a']] as const) {
    halo(pen, x, -62, 15);
    pen.beginPath();
    pen.moveTo(x - 17, 0);
    pen.quadraticCurveTo(x - 14, -50, x, -56);
    pen.quadraticCurveTo(x + 14, -50, x + 17, 0);
    pen.closePath();
    outline(pen, robe);
    pen.beginPath();
    pen.arc(x, -62, 9.5, 0, TAU);
    outline(pen, hood);
    pen.beginPath();
    pen.ellipse(x - Math.sign(x) * 2, -60, 6, 7, 0, 0, TAU);
    outline(pen, '#f0cda6', 1.2);
    pen.beginPath();
    for (const dx of [-2.4, 2.4]) {
      pen.moveTo(x - Math.sign(x) * 2 + dx - 1.4, -61);
      pen.lineTo(x - Math.sign(x) * 2 + dx + 1.4, -61);
    }
    pen.moveTo(x - Math.sign(x) * 2 - 2, -56.4);
    pen.quadraticCurveTo(x - Math.sign(x) * 2, -55, x - Math.sign(x) * 2 + 2, -56.4);
    pen.lineWidth = 1;
    pen.stroke();
  }
  halo(pen, 0, -30, 10);
  pen.beginPath();
  pen.ellipse(3, -25, 13, 6, 0, 0, TAU);
  outline(pen, '#fff', 1.3);
  pen.beginPath();
  pen.arc(-6, -28, 5, 0, TAU);
  outline(pen, '#f0cda6', 1.2);
  pen.beginPath();
  pen.moveTo(-18, -22);
  pen.lineTo(18, -22);
  pen.lineTo(12, -8);
  pen.lineTo(16, 3);
  pen.moveTo(-12, -8);
  pen.lineTo(-16, 3);
  pen.moveTo(-18, -22);
  pen.lineTo(-12, -8);
  pen.lineTo(12, -8);
  pen.lineTo(18, -22);
  outline(pen, '#c08c52');
  pen.beginPath();
  pen.moveTo(-72, -98);
  pen.lineTo(0, -160);
  pen.lineTo(72, -98);
  pen.closePath();
  outline(pen, '#cfa04c', 2);
  pen.beginPath();
  pen.moveTo(-60, -110);
  pen.quadraticCurveTo(-20, -152, 0, -166);
  pen.quadraticCurveTo(24, -150, 60, -110);
  pen.quadraticCurveTo(36, -120, 22, -128);
  pen.quadraticCurveTo(0, -136, -20, -126);
  pen.quadraticCurveTo(-36, -122, -60, -110);
  pen.closePath();
  outline(pen, '#f6f9ff', 1.6);
}

