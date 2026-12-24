import {
  CanvasTexture, Color, DirectionalLight, Group, HemisphereLight, Mesh, MeshBasicMaterial, NeutralToneMapping, PCFShadowMap, PerspectiveCamera,
  Plane, PlaneGeometry, PointLight, Raycaster, RingGeometry, Scene, Sprite, SpriteMaterial, SRGBColorSpace, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { bauble, cat, cheese, child, fatherChristmas, mouse, present, sleepingCat, slipper, sweeper, type Figure } from './figures';
import { beside, blocked, lookouts, parcels, santa, type Creature, type Face, type Plan, type Room, type State, type Turn } from './rules';
import { burrow, clear, place, scenery, WALL, wallOf, type Look } from './scenery';

/** How long a step takes to see, in seconds. */
const STEP = 0.16;
/** The one with the sack should be easy to find, even on a phone. */
const BIG = 1.18;
/** How a figure turns to face up, right, down and left. */
const TURNS = [Math.PI, Math.PI / 2, 0, -Math.PI / 2] as const;
const BEAMS: Record<Creature, string> = { child: '#ffe66e', cat: '#a8f24e', santa: '#ffb09e', sweeper: '#fff' };
const COLD = { sky: new Color('#a9b4ff'), ground: new Color('#54386b'), light: new Color('#c9d2ff'), behind: new Color('#1d1738') };
const WARM = { sky: new Color('#ffe9cf'), ground: new Color('#8a4f4a'), light: new Color('#ffdca8'), behind: new Color('#3a1f3c') };

export interface Frame {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

/** Whether the processor has to draw, for want of a graphics card. */
function drawsBySoftware(): boolean {
  const gl = document.createElement('canvas').getContext('webgl2');
  const names = gl?.getExtension('WEBGL_debug_renderer_info');
  const name = gl && names ? String(gl.getParameter(names.UNMASKED_RENDERER_WEBGL)) : '';
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
}

function picture(wide: number, tall: number, paint: (pen: CanvasRenderingContext2D) => void): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = wide;
  canvas.height = tall;
  paint(canvas.getContext('2d')!);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** Something on its way from one square to the next. */
class Mover {
  private readonly from = new Vector3();
  private readonly to = new Vector3();
  private turnFrom = 0;
  private turnTo = 0;
  private time = 1;
  private length = STEP;
  private hop = 0;

  constructor(
    readonly group: Group,
    readonly bounce: number,
  ) {}

  jump(x: number, z: number, turn = this.turnTo): void {
    this.to.set(x, 0, z);
    this.from.copy(this.to);
    this.turnFrom = this.turnTo = turn;
    this.time = 1;
    this.settle(1);
  }

  go(x: number, z: number, turn: number | null = null, length = STEP): void {
    this.from.copy(this.group.position).setY(0);
    this.to.set(x, 0, z);
    this.turnFrom = this.group.rotation.y;
    if (turn !== null) this.turnTo = turn;
    // The short way round.
    this.turnFrom = this.turnTo + (((((this.turnFrom - this.turnTo) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    this.hop = this.from.distanceTo(this.to) > 0.01 ? this.bounce : 0;
    this.length = length;
    this.time = 0;
  }

  /** Lean into something that won't move, and back. */
  bump(x: number, z: number): void {
    this.from.set(this.to.x + x * 0.22, 0, this.to.z + z * 0.22);
    this.turnFrom = this.turnTo;
    this.hop = 0;
    this.length = STEP;
    this.time = 0;
  }

  get moving(): boolean {
    return this.time < 1;
  }

  advance(seconds: number): void {
    if (this.time >= 1) return;
    this.time = Math.min(1, this.time + seconds / this.length);
    this.settle(this.time);
  }

  private settle(time: number): void {
    const eased = 1 - (1 - time) ** 2;
    this.group.position.lerpVectors(this.from, this.to, eased);
    this.group.position.y = Math.sin(Math.PI * time) * this.hop;
    this.group.rotation.y = this.turnFrom + (this.turnTo - this.turnFrom) * eased;
  }
}

interface Puff {
  readonly thing: Mesh<RingGeometry, MeshBasicMaterial> | Sprite;
  readonly length: number;
  readonly wait: number;
  age: number;
}

/** What can be seen of a room, and of who is up and about in it. */
export class World {
  /** Nothing sways or drifts. */
  still = false;
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(26, 1, 0.5, 80);
  private readonly sky = new HemisphereLight(COLD.sky, COLD.ground, 1.5);
  private readonly moon = new DirectionalLight(COLD.light, 2);
  private readonly lamp = new PointLight('#ffb55e', 0, 12, 1.5);
  private readonly candle = new PointLight('#ffdca0', 2.2, 2.6, 1.6);
  private readonly plain: boolean;
  private readonly sharp: number;
  private readonly beamShape = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5);
  private readonly ringShape = new RingGeometry(0.86, 1, 48).rotateX(-Math.PI / 2);
  private readonly beamPrint: CanvasTexture;
  private readonly feetPrint: CanvasTexture;
  private readonly squarePrint: CanvasTexture;
  private readonly arrowPrint: CanvasTexture;
  private readonly glowPrint: CanvasTexture;
  private readonly wishPrint: SpriteMaterial;
  private readonly homePrint: SpriteMaterial;
  private readonly words = new Map<string, SpriteMaterial>();

  private room: Room | null = null;
  private inside = new Group();
  private readonly holes = new Map<number, Group>();
  private mouse: { figure: Figure; mover: Mover } | null = null;
  private baubles: Mover[] = [];
  private cats: { awake: Figure; asleep: Figure; mover: Mover; up: boolean }[] = [];
  private children: { figure: Figure; mover: Mover }[] = [];
  private sweepers: { mover: Mover; arrow: Mesh }[] = [];
  private santa: { figure: Figure; mover: Mover } | null = null;
  private readonly steps: { mesh: Mesh; along: number }[] = [];
  private readonly parcels = new Map<number, Group>();
  private cheese: Group | null = null;
  /** Bubbles over the doors that still want something. */
  private readonly wishes = new Map<number, Sprite>();
  private readonly families: { group: Group; door: number }[] = [];
  private beams = new Group();
  private puffs: Puff[] = [];
  private state: State | null = null;
  private frame: Frame = { left: 0, top: 0, right: 1, bottom: 1 };
  private readonly size = { wide: 1, tall: 1 };
  /** The size the canvas has now. */
  private drawn = '';
  private time = 0;
  private warmth = 0;
  private snore = 0;
  private stirred = 1;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.plain = drawsBySoftware();
    this.sharp = this.plain ? 0.6 : Math.min(devicePixelRatio || 1, 2);
    this.renderer = new WebGLRenderer({ canvas, antialias: !this.plain });
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.shadowMap.enabled = !this.plain;
    this.renderer.shadowMap.type = PCFShadowMap;
    canvas.addEventListener('webglcontextrestored', () => this.stir());
    this.scene.background = COLD.behind.clone();
    const { moon } = this;
    moon.castShadow = !this.plain;
    moon.shadow.mapSize.set(1024, 1024);
    moon.shadow.normalBias = 0.03;
    moon.shadow.radius = 4;
    moon.position.set(-3.5, 9, 4.5);
    Object.assign(moon.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 20 });
    this.scene.add(this.sky, moon, this.lamp, this.candle, this.inside, this.beams);

    this.beamPrint = picture(64, 64, (pen) => {
      const across = pen.createLinearGradient(0, 0, 64, 0);
      for (const [at, alpha] of [[0, 0], [0.1, 0.75], [0.5, 1], [0.9, 0.75], [1, 0]] as const) across.addColorStop(at, `rgb(255 255 255 / ${alpha})`);
      pen.fillStyle = across;
      pen.fillRect(0, 0, 64, 64);
    });
    this.feetPrint = picture(64, 64, (pen) => {
      pen.fillStyle = '#fff';
      for (const [x, y] of [[21, 20], [43, 48]] as const) {
        pen.beginPath();
        pen.ellipse(x, y - 4, 6.5, 9, 0, 0, 7);
        pen.ellipse(x, y + 9, 5, 4.5, 0, 0, 7);
        pen.fill();
      }
    });
    this.squarePrint = picture(96, 96, (pen) => {
      pen.strokeStyle = '#fff';
      pen.lineWidth = 7;
      pen.setLineDash([16, 11]);
      pen.strokeRect(14, 14, 68, 68);
      pen.setLineDash([]);
      pen.lineWidth = 5;
      pen.beginPath();
      pen.moveTo(48, 22);
      pen.lineTo(48, 74);
      pen.moveTo(22, 48);
      pen.lineTo(74, 48);
      pen.stroke();
    });
    this.arrowPrint = picture(64, 64, (pen) => {
      pen.strokeStyle = '#fff';
      pen.lineWidth = 9;
      pen.lineCap = pen.lineJoin = 'round';
      for (const y of [18, 38]) {
        pen.beginPath();
        pen.moveTo(16, y);
        pen.lineTo(32, y + 13);
        pen.lineTo(48, y);
        pen.stroke();
      }
    });
    this.glowPrint = picture(64, 64, (pen) => {
      const out = pen.createRadialGradient(32, 32, 2, 32, 32, 32);
      out.addColorStop(0, 'rgb(255 255 255 / 0.9)');
      out.addColorStop(1, 'rgb(255 255 255 / 0)');
      pen.fillStyle = out;
      pen.fillRect(0, 0, 64, 64);
    });
    this.wishPrint = this.bubble((pen) => {
      pen.fillStyle = '#d23a4c';
      pen.fillRect(38, 42, 52, 38);
      pen.fillRect(34, 34, 60, 13);
      pen.fillStyle = '#ffcf66';
      pen.fillRect(59, 34, 10, 46);
      pen.strokeStyle = '#ffcf66';
      pen.lineWidth = 6;
      pen.beginPath();
      pen.ellipse(54, 26, 9, 5, 0.5, 0, 7);
      pen.moveTo(83, 26);
      pen.ellipse(74, 26, 9, 5, -0.5, 0, 7);
      pen.stroke();
    });
    this.homePrint = this.bubble((pen) => {
      pen.fillStyle = '#d23a4c';
      pen.beginPath();
      pen.moveTo(30, 54);
      pen.lineTo(64, 22);
      pen.lineTo(98, 54);
      pen.fill();
      pen.fillStyle = '#1f8a86';
      pen.fillRect(40, 54, 48, 28);
      pen.fillStyle = '#ffcf66';
      pen.beginPath();
      pen.arc(64, 68, 8, Math.PI, 0);
      pen.lineTo(72, 82);
      pen.lineTo(56, 82);
      pen.fill();
    });
  }

  /** A speech bubble with a picture in it. */
  private bubble(paint: (pen: CanvasRenderingContext2D) => void): SpriteMaterial {
    const map = picture(128, 128, (pen) => {
      pen.fillStyle = '#fffaf2';
      pen.strokeStyle = '#1d1738';
      pen.lineWidth = 5;
      pen.beginPath();
      pen.arc(64, 54, 48, Math.PI * 0.62, Math.PI * 2.38);
      pen.lineTo(64, 122);
      pen.closePath();
      pen.fill();
      pen.stroke();
      paint(pen);
    });
    return new SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
  }

  /** Furnish a room. */
  open(plan: Plan, room: Room, look: Look): void {
    this.empty();
    this.room = room;
    const { inside } = this;
    inside.add(scenery(plan, room, look));
    for (const [at, soft] of room.slipper.entries()) if (soft) inside.add(this.put(slipper(), room, at));
    for (const at of [room.home, ...room.doors]) this.holes.set(at, new Group());
    for (const one of this.holes.values()) inside.add(one);

    const { start } = room;
    const figure = mouse();
    const under = this.print(this.glowPrint, '#ffe9b0', 0.4);
    under.scale.setScalar(1.25);
    figure.group.add(under);
    figure.body.scale.setScalar(BIG);
    this.mouse = { figure, mover: new Mover(figure.group, 0.16) };
    this.baubles = start.baubles.map((_, i) => new Mover(bauble(i), 0));
    this.cats = start.cats.map((_, i) => {
      const [awake, asleep] = [cat(i), sleepingCat(i)];
      const group = new Group();
      group.add(awake.group, asleep.group);
      return { awake, asleep, mover: new Mover(group, 0.05), up: false };
    });
    this.children = start.children.map((_, i) => {
      const one = child(i);
      return { figure: one, mover: new Mover(one.group, 0) };
    });
    this.sweepers = start.sweepers.map((_, i) => {
      const arrow = this.print(this.arrowPrint, '#8dffc0', 0.8);
      arrow.scale.setScalar(0.6);
      inside.add(arrow);
      return { mover: new Mover(sweeper(i).group, 0), arrow };
    });
    if (room.walk.length > 0) {
      const him = fatherChristmas();
      this.santa = { figure: him, mover: new Mover(him.group, 0.07) };
      for (const [along, at] of room.walk.entries()) {
        const [x, z] = place(room, at);
        const next = room.walk[along + 1];
        const to = next === undefined ? null : place(room, next);
        const feet = this.print(this.feetPrint, '#ffc4b8', 0.75);
        feet.position.set(x, 0.02, z);
        feet.scale.setScalar(0.62);
        if (to) feet.rotation.y = Math.atan2(to[0] - x, to[1] - z);
        inside.add(feet);
        this.steps.push({ mesh: feet, along });
        if (!room.leaves.has(at)) continue;
        const outline = this.print(this.squarePrint, '#ffc4b8', 0.75);
        outline.position.set(x, 0.022, z);
        inside.add(outline);
        this.steps.push({ mesh: outline, along });
      }
    }
    for (const mover of this.movers()) inside.add(mover.group);
    if (room.cheese !== null) {
      this.cheese = this.put(cheese(), room, room.cheese);
      inside.add(this.cheese);
    }
    for (const [i, at] of [room.home, ...room.doors].entries()) {
      const wish = new Sprite(i ? this.wishPrint : this.homePrint);
      wish.scale.setScalar(0.62);
      wish.renderOrder = 8;
      const { out } = wallOf(room, at);
      const [x, y, z] = this.at(at, 0.95);
      wish.position.set(x + out[0] * 0.2, y, z + out[1] * 0.35);
      wish.userData.y = y;
      this.wishes.set(at, wish);
      inside.add(wish);
    }
    this.warmth = 0;
    this.show(start);
    this.fit();
  }

  private put(thing: Group, room: Room, at: number): Group {
    const [x, z] = place(room, at);
    thing.position.set(x, 0, z);
    return thing;
  }

  private print(map: CanvasTexture, colour: string, opacity: number): Mesh<PlaneGeometry, MeshBasicMaterial> {
    const mesh = new Mesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map, color: colour, transparent: true, opacity, depthWrite: false }));
    mesh.position.y = 0.02;
    mesh.renderOrder = 2;
    return mesh;
  }

  private *movers(): Generator<Mover> {
    if (this.mouse) yield this.mouse.mover;
    if (this.santa) yield this.santa.mover;
    yield* this.baubles;
    for (const { mover } of [...this.cats, ...this.children, ...this.sweepers]) yield mover;
  }

  private empty(): void {
    this.hush();
    // The prints are used again in the next room.
    this.inside.traverse((one) => {
      if (one instanceof Mesh && this.prints.has((one.material as MeshBasicMaterial).map)) (one.material as MeshBasicMaterial).map = null;
    });
    clear(this.inside);
    this.scene.remove(this.inside);
    this.inside = new Group();
    this.scene.add(this.inside);
    this.clearBeams();
    this.holes.clear();
    this.wishes.clear();
    this.parcels.clear();
    this.steps.length = this.families.length = 0;
    this.mouse = this.santa = this.cheese = this.state = null;
    this.baubles = [];
    this.cats = [];
    this.children = [];
    this.sweepers = [];
  }

  private get prints(): Set<unknown> {
    return new Set([this.beamPrint, this.feetPrint, this.squarePrint, this.arrowPrint, this.glowPrint]);
  }

  /** Show how things stand. After a turn everybody walks there, and otherwise they are just there. */
  show(state: State, turn: Turn | null = null, way: Face | null = null): void {
    const { room } = this;
    if (!room || !this.mouse) return;
    this.stir();
    const before = this.state;
    this.state = state;
    const set = (mover: Mover, at: number, face: number | null, length = STEP): void => {
      const [x, z] = place(room, at);
      if (turn && !this.still) mover.go(x, z, face, length);
      else mover.jump(x, z, face ?? undefined);
    };

    this.mouse.figure.group.visible = true;
    this.mouse.figure.group.scale.setScalar(1);
    set(this.mouse.mover, state.mouse, way === null ? (turn ? null : 0) : TURNS[way]);
    this.baubles.forEach((mover, i) => {
      const at = state.baubles[i]!;
      const [x, z] = place(room, at);
      const far = Math.hypot(x - mover.group.position.x, z - mover.group.position.z);
      set(mover, at, null, STEP * Math.max(1, far * 0.55));
    });
    this.cats.forEach((one, i) => {
      const now = state.cats[i]!;
      one.up = now.after !== null;
      one.awake.group.visible = one.up;
      one.asleep.group.visible = !one.up;
      set(one.mover, now.at, TURNS[now.face]);
    });
    this.children.forEach(({ mover }, i) => set(mover, state.children[i]!.at, TURNS[state.children[i]!.face]));
    this.sweepers.forEach(({ mover, arrow }, i) => {
      const { at, face } = state.sweepers[i]!;
      set(mover, at, TURNS[face]);
      const next = beside(room, at, face);
      const open = next >= 0 && !room.slipper[next] && (next === state.mouse || !blocked(room, state, next));
      const [x, z] = place(room, open ? next : at);
      arrow.position.set(x, 0.021, z);
      arrow.rotation.y = TURNS[face];
      arrow.visible = open;
    });
    const him = santa(room, state);
    if (this.santa) {
      const gone = !him && before !== null && santa(room, before) !== null && turn !== null;
      this.santa.figure.group.visible = him !== null;
      if (him) set(this.santa.mover, him.at, TURNS[him.face]);
      if (gone) this.sparkle(this.santa.mover.group.position);
    }
    for (const { mesh, along } of this.steps) mesh.visible = along > state.santa;

    const left = new Set(parcels(room, state));
    for (const [at, group] of this.parcels) group.visible = left.has(at);
    for (const at of left) {
      if (this.parcels.has(at)) continue;
      const parcel = this.put(present(this.parcels.size), room, at);
      this.parcels.set(at, parcel);
      this.inside.add(parcel);
    }
    if (this.cheese) this.cheese.visible = !state.cheese;

    for (const [at, group] of this.holes) {
      const door = room.doors.indexOf(at);
      const lit = door < 0 ? state.given === (1 << room.doors.length) - 1 : (state.given & (1 << door)) === 0;
      this.wishes.get(at)!.visible = lit && !state.won;
      if (group.userData.lit === lit) continue;
      group.userData.lit = lit;
      clear(group);
      group.clear();
      group.add(burrow(room, at, door < 0, lit));
    }
    room.doors.forEach((at, door) => {
      const has = (state.given & (1 << door)) !== 0;
      const family = this.families.find((one) => one.door === door);
      if (family) family.group.visible = has;
      else if (has) this.families.push({ door, group: this.family(room, at) });
    });

    this.shine(room, state);
    this.candle.position.set(...this.at(state.mouse, 0.9));
    if (!turn) {
      this.hush();
      return;
    }
    if (turn.noise !== null) {
      this.ripple(turn.noise);
      this.say(turn.pushed === null ? 'creak!' : 'clink!', turn.noise, turn.pushed === null ? '#ffd79a' : '#c8f4ff', 1.1);
    }
    state.cats.forEach((now, i) => {
      const was = before?.cats[i];
      if (was && was.after === null && now.after !== null) this.say('?', now.at, '#c9f56b', 1);
    });
    if (before && state.given !== before.given) this.say('♥', state.mouse, '#ff9fb4', 1.4);
    if (before && state.cheese !== before.cheese) this.say('cheese!', state.mouse, '#ffe28a', 1.2);
  }

  private at(square: number, y: number): [number, number, number] {
    const [x, z] = place(this.room!, square);
    return [x, y, z];
  }

  /** Take down everything that floats. */
  private hush(): void {
    for (const { thing } of this.puffs) {
      this.scene.remove(thing);
      if (thing instanceof Mesh) thing.material.dispose();
    }
    this.puffs = [];
  }

  /** Two mice in nightcaps, come out to look at their present. */
  private family(room: Room, at: number): Group {
    const { turn, out } = wallOf(room, at);
    const [x, z] = place(room, at);
    const group = new Group();
    for (const [i, side] of [-0.4, 0.4].entries()) {
      const one = mouse();
      one.group.scale.setScalar(i ? 0.6 : 0.74);
      one.group.position.set(side, 0, 0.14 + i * 0.05);
      one.group.rotation.y = -side * 0.8;
      group.add(one.group);
    }
    group.position.set(x + out[0] * 0.44, 0, z + out[1] * 0.44);
    group.rotation.y = turn;
    this.inside.add(group);
    return group;
  }

  private clearBeams(): void {
    for (const beam of this.beams.children) ((beam as Mesh).material as MeshBasicMaterial).dispose();
    this.beams.clear();
  }

  /** Light up every square that somebody sees. */
  private shine(room: Room, state: State): void {
    this.clearBeams();
    for (const { by, at, face, seen } of lookouts(room, state)) {
      if (seen.length === 0) continue;
      const beam = new Mesh(this.beamShape, new MeshBasicMaterial({ map: this.beamPrint, color: BEAMS[by], transparent: true, opacity: 0.66, depthWrite: false, toneMapped: false }));
      const [x, z] = place(room, at);
      const turn = TURNS[face];
      beam.position.set(x + Math.sin(turn) * 0.45, 0.016 + this.beams.children.length * 0.001, z + Math.cos(turn) * 0.45);
      beam.rotation.y = turn;
      beam.scale.set(0.96, 1, seen.length + 0.05);
      beam.renderOrder = 1;
      this.beams.add(beam);
    }
  }

  /** The mouse tried to go where it can't. */
  bump(way: Face): void {
    if (this.still || !this.mouse) return;
    const [x, z] = [[0, -1], [1, 0], [0, 1], [-1, 0]][way]!;
    this.mouse.mover.bump(x!, z!);
    this.stir();
  }

  /** Whoever saw the mouse makes sure that everybody knows. */
  caught(state: State): void {
    const { room } = this;
    if (!room || !state.caught) return;
    const { by, which } = state.caught;
    const at = by === 'santa' ? (santa(room, state)?.at ?? state.mouse) : { cat: state.cats, child: state.children, sweeper: state.sweepers }[by][which]!.at;
    this.say('!', at, '#fff', 1.6, 0.12);
    if (at !== state.mouse) this.say('!', state.mouse, '#ff8fa0', 1.6, 0.25);
  }

  /** Everybody has a present, and the mouse is home. */
  finish(): void {
    if (this.mouse) this.mouse.figure.group.visible = false;
    if (!this.room) return;
    for (const at of [this.room.home, ...this.room.doors]) this.say('♥', at, '#ff9fb4', 2, 0.2);
    this.sparkle(new Vector3(...this.at(this.room.home, 0)));
  }

  /** Point out a square. */
  point(square: number): void {
    this.ripple(square, '#ffffff', 0.55);
  }

  private ripple(square: number, colour = '#ffe3b0', far = 3.2): void {
    if (this.still) return;
    for (const wait of [0, 0.14]) {
      const thing = new Mesh(this.ringShape, new MeshBasicMaterial({ color: colour, transparent: true, depthWrite: false }));
      thing.position.set(...this.at(square, 0.05));
      thing.userData.far = far;
      this.add({ thing, length: 0.75, wait, age: 0 });
    }
  }

  private sparkle(from: Vector3): void {
    if (this.still) return;
    for (let i = 0; i < 9; i++) {
      const thing = new Sprite(this.word('✦', ['#ffe28a', '#fff', '#ff9fb4'][i % 3]!));
      thing.position.set(from.x + Math.cos(i * 2.4) * 0.35, 0.2 + (i % 4) * 0.25, from.z + Math.sin(i * 2.4) * 0.2);
      thing.scale.multiplyScalar(0.5);
      this.add({ thing, length: 0.9, wait: i * 0.04, age: 0 });
    }
  }

  private say(text: string, square: number, colour: string, length: number, wait = 0): void {
    const thing = new Sprite(this.word(text, colour));
    thing.position.set(...this.at(square, 1.05));
    const { width, height } = this.word(text, colour).map!.image as HTMLCanvasElement;
    thing.scale.set((width / height) * 0.62, 0.62, 1);
    thing.renderOrder = 9;
    this.add({ thing, length, wait, age: 0 });
  }

  private add(puff: Puff): void {
    puff.thing.visible = false;
    this.scene.add(puff.thing);
    this.puffs.push(puff);
  }

  private word(text: string, colour: string): SpriteMaterial {
    const key = text + colour;
    let made = this.words.get(key);
    if (!made) {
      const map = picture(Math.max(100, 40 + text.length * 52), 100, (pen) => {
        pen.font = '700 78px "Cherry Swash", Georgia, serif';
        pen.textAlign = 'center';
        pen.textBaseline = 'middle';
        pen.lineWidth = 16;
        pen.lineJoin = 'round';
        pen.strokeStyle = '#1d1738';
        pen.strokeText(text, pen.canvas.width / 2, 52);
        pen.fillStyle = colour;
        pen.fillText(text, pen.canvas.width / 2, 52);
      });
      made = new SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
      this.words.set(key, made);
    }
    return made;
  }

  resize(wide: number, tall: number, frame: Frame): void {
    this.size.wide = wide;
    this.size.tall = tall;
    this.frame = frame;
    this.fit();
  }

  private fit(): void {
    const { wide, tall } = this.size;
    if (wide < 2 || tall < 2) return;
    this.stir();
    // Setting the size wipes the canvas, even when it stays the same.
    if (this.drawn !== `${wide} ${tall}`) {
      this.drawn = `${wide} ${tall}`;
      this.renderer.setPixelRatio(this.sharp);
      this.renderer.setSize(wide, tall, false);
    }
    // Upright screens have height to spare, so there the camera looks more steeply down.
    const { left, top, right, bottom } = this.frame;
    if (this.room) this.aim(this.room, this.frame, wide, tall, right - left < bottom - top ? 1.12 : 0.97);
  }

  /** Stand back just far enough to see the whole room inside the frame. `height` is how far up to look from, in radians. */
  private aim({ wide: w, tall: d }: Room, { left, top, right, bottom }: Frame, wide: number, tall: number, height: number): void {
    const { camera } = this;
    camera.aspect = (right - left) / (bottom - top);
    camera.setViewOffset(right - left, bottom - top, -left, -top, wide, tall);
    const corners = [[-w / 2 - 0.2, WALL + 0.1, -d / 2 - 0.2], [w / 2 + 0.2, WALL + 0.1, -d / 2 - 0.2], [-w / 2 - 0.2, WALL + 0.1, d / 2 + 0.1], [w / 2 + 0.2, WALL + 0.1, d / 2 + 0.1], [-w / 2 - 0.2, -0.32, d / 2 + 0.15], [w / 2 + 0.2, -0.32, d / 2 + 0.15]] as const;
    const target = new Vector3(0, 0.4, 0);
    const back = new Vector3(0, Math.sin(height), Math.cos(height));
    const up = new Vector3(0, Math.cos(height), -Math.sin(height));
    const half = Math.tan((camera.fov * Math.PI) / 360);
    let far = 10;
    for (let i = 0; i < 12; i++) {
      let [low, high, side] = [9, -9, 0];
      for (const [x, y, z] of corners) {
        const from = new Vector3(x, y, z).sub(target);
        const deep = far - from.dot(back);
        const rise = from.dot(up) / (deep * half);
        low = Math.min(low, rise);
        high = Math.max(high, rise);
        side = Math.max(side, Math.abs(x) / (deep * half * camera.aspect));
      }
      target.addScaledVector(up, ((low + high) / 2) * half * far * 0.8);
      far *= 1 + (Math.max(side, (high - low) / 2) - 1) * 0.8;
    }
    camera.position.copy(target).addScaledVector(back, far);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  /** The square under a point of the window, or -1. */
  pick(x: number, y: number): number {
    const { room } = this;
    if (!room) return -1;
    const ray = new Raycaster();
    ray.setFromCamera(new Vector2((x / this.size.wide) * 2 - 1, 1 - (y / this.size.tall) * 2), this.camera);
    const hit = ray.ray.intersectPlane(new Plane(new Vector3(0, 1, 0), 0), new Vector3());
    if (!hit) return -1;
    const across = Math.floor(hit.x + room.wide / 2);
    const down = Math.floor(hit.z + room.tall / 2);
    return across < 0 || down < 0 || across >= room.wide || down >= room.tall ? -1 : down * room.wide + across;
  }

  /** Where a square is in the window, in CSS pixels. */
  spot(square: number): readonly [number, number] {
    const at = new Vector3(...this.at(square, 0)).project(this.camera);
    return [((at.x + 1) / 2) * this.size.wide, ((1 - at.y) / 2) * this.size.tall];
  }

  /** A picture of a room for the front of the dolls' house, as if seen through its missing wall. */
  portrait(plan: Plan, room: Room, look: Look, lit: boolean, wide: number, tall: number): string {
    const kept = this.scene.children.filter((one) => one === this.inside || one === this.beams || this.puffs.some(({ thing }) => thing === one));
    for (const one of kept) this.scene.remove(one);
    const group = scenery(plan, room, look);
    for (const [at, soft] of room.slipper.entries()) if (soft) group.add(this.put(slipper(), room, at));
    for (const at of [room.home, ...room.doors]) group.add(burrow(room, at, at === room.home, lit));
    room.start.baubles.forEach((at, i) => group.add(this.put(bauble(i), room, at)));
    room.start.cats.forEach(({ at }, i) => group.add(this.put(sleepingCat(i).group, room, at)));
    room.start.children.forEach(({ at, face }, i) => {
      const one = this.put(child(i).group, room, at);
      one.rotation.y = TURNS[face];
      group.add(one);
    });
    room.start.sweepers.forEach(({ at }, i) => group.add(this.put(sweeper(i).group, room, at)));
    this.scene.add(group);
    const warmth = this.warmth;
    this.warmth = lit ? 1 : 0;
    this.light(room);
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(wide, tall, false);
    this.aim(room, { left: 0, top: 0, right: wide, bottom: tall }, wide, tall, 0.34);
    this.renderer.render(this.scene, this.camera);
    const taken = this.canvas.toDataURL('image/jpeg', 0.86);
    this.scene.remove(group);
    clear(group);
    for (const one of kept) this.scene.add(one);
    this.warmth = warmth;
    this.drawn = '';
    this.fit();
    return taken;
  }

  private light(room: Room): void {
    const { warmth } = this;
    this.sky.color.lerpColors(COLD.sky, WARM.sky, warmth);
    this.sky.groundColor.lerpColors(COLD.ground, WARM.ground, warmth);
    this.sky.intensity = 1.5 + warmth * 0.5;
    this.moon.color.lerpColors(COLD.light, WARM.light, warmth);
    this.moon.intensity = 2 + warmth * 0.7;
    this.lamp.intensity = 3 + warmth * 16;
    this.lamp.position.set(0, WALL + 0.2, -room.tall / 2 + 1.2);
    (this.scene.background as Color).lerpColors(COLD.behind, WARM.behind, warmth);
  }

  /** Something is worth drawing. */
  stir(): void {
    this.stirred = 0.4;
  }

  advance(seconds: number): void {
    const { room, state } = this;
    if (!room || !state) return;
    this.time += seconds;
    let busy = this.puffs.length > 0;
    for (const mover of this.movers()) {
      busy ||= mover.moving;
      mover.advance(seconds);
    }
    const goal = state.won ? 1 : 0;
    if (this.warmth !== goal) {
      busy = true;
      this.warmth = this.still ? goal : Math.abs(this.warmth - goal) < 0.01 ? goal : this.warmth + (goal - this.warmth) * (1 - Math.exp(-3.5 * seconds));
    }
    this.light(room);

    for (const puff of this.puffs) {
      puff.age += seconds;
      const time = (puff.age - puff.wait) / puff.length;
      puff.thing.visible = time > 0 && time < 1;
      if (time <= 0) continue;
      if (puff.thing instanceof Sprite) {
        if (!this.still) puff.thing.position.y += seconds * 0.35 * (1 - Math.min(1, time));
      } else {
        const far = puff.thing.userData.far as number;
        puff.thing.scale.setScalar(0.2 + time * far);
        puff.thing.material.opacity = (1 - time) * 0.9;
      }
    }
    for (const { thing, age, wait, length } of this.puffs) {
      if (age < wait + length) continue;
      this.scene.remove(thing);
      if (thing instanceof Mesh) thing.material.dispose();
    }
    this.puffs = this.puffs.filter(({ age, wait, length }) => age < wait + length);

    if (!this.still) this.live(seconds, state);
    if (busy) this.stir();
    this.stirred -= seconds;
    if (this.still && this.stirred <= 0) return;
    this.renderer.render(this.scene, this.camera);
  }

  /** Breathing, blinking and swishing. */
  private live(seconds: number, state: State): void {
    const { time } = this;
    const breath = Math.sin(time * 2);
    if (this.mouse) {
      const { body, tail, head } = this.mouse.figure;
      const scared = state.caught ? Math.sin(time * 60) * 0.03 : 0;
      body.scale.set(BIG * (1 - breath * 0.015), BIG * (1 + breath * 0.025), BIG);
      body.position.x = scared;
      tail.rotation.y = Math.sin(time * 3) * 0.4;
      head.rotation.y = Math.sin(time * 0.9) * 0.16;
    }
    this.cats.forEach(({ awake, asleep, up }, i) => {
      asleep.body.scale.y = 1 + Math.sin(time * 1.4 + i) * 0.05;
      awake.tail.rotation.z = Math.sin(time * 4 + i) * 0.5;
      if (up || state.won) return;
      this.snore -= seconds;
      if (this.snore <= 0) {
        this.snore = 2.4 / this.cats.length;
        this.say('z', state.cats[i]!.at, '#c9d2ff', 1.5);
      }
    });
    this.children.forEach(({ figure }, i) => (figure.head.rotation.z = Math.sin(time * 1.1 + i * 2) * 0.08));
    if (this.santa) {
      this.santa.figure.body.rotation.z = Math.sin(time * 5) * 0.035;
      this.santa.figure.body.scale.y = 1 + breath * 0.015;
    }
    for (const { group, door } of this.families) group.position.y = Math.abs(Math.sin(time * 5 + door)) * 0.05;
    if (this.cheese) this.cheese.rotation.y = time * 0.8;
    for (const [at, wish] of this.wishes) wish.position.y = (wish.userData.y as number) + Math.sin(time * 2.6 + at) * 0.05;
    for (const [i, { arrow }] of this.sweepers.entries()) (arrow.material as MeshBasicMaterial).opacity = 0.55 + Math.sin(time * 5 + i) * 0.25;
  }
}
