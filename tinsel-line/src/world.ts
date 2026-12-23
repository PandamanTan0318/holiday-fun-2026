import {
  CanvasTexture, Color, DirectionalLight, type Group, HemisphereLight, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, NeutralToneMapping, PCFShadowMap,
  PerspectiveCamera, Plane, PlaneGeometry, PointLight, Raycaster, Scene, SphereGeometry, SpotLight, SRGBColorSpace, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { House, TRUNK } from './house';
import { beside, column, DEEP, type Layout, type Piece, row, SIDES, square, SQUARES, WIDE, type Side } from './layout';
import { arch, AXLES, cottage, engine, FACING, fir, hill, lamp, pandaBody, pandaHead, rubber, snowman, station, toy, track, wagon, WAGON_AXLES, wheels } from './models';
import { cast, SHINE, type Mould } from './parts';
import { MOST_WAGONS, type News, SEATS, type Spot, type Toy, type Train } from './train';

/** The part of the window that the buttons leave free, in CSS pixels. */
export interface Frame {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

interface Built {
  readonly key: string;
  readonly group: Group;
  readonly track: Group | null;
  readonly piece: Group | null;
  /** The size of the piece when it is up. */
  readonly scale: number;
  /** How far it has popped up, from 0 to 1. */
  grown: number;
}

interface Hop {
  readonly figure: Group;
  readonly from: Vector3;
  readonly to: () => Vector3;
  /** What it holds back until it lands. */
  readonly key: string | null;
  readonly leaves: boolean;
  spent: number;
}

const HOP = 0.55;
const WHEEL = 0.105;
const AXLE_Y = 0.17;
const RAIL_TOP = 0.02;
const PUFFS = 26;
const FLOOR = new Plane(new Vector3(0, 1, 0), 0);
const TALLEST = [TRUNK.clone().setY(5.6), new Vector3(2.2, 4.1, -6)];
const DAY = { sky: new Color('#f3f6ff'), ground: new Color('#c9a58c'), sun: new Color('#fff1dc') };
const NIGHT = { sky: new Color('#6f7fd0'), ground: new Color('#3a2a5c'), sun: new Color('#8fa4ff') };

const mix = (a: number, b: number, share: number): number => a + (b - a) * share;
const middle = (at: number): Vector3 => new Vector3(column(at) + 0.5 - WIDE / 2, 0, row(at) + 0.5 - DEEP / 2);
const random = (n: number): number => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};

function spotTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const pen = canvas.getContext('2d');
  if (pen) {
    const glow = pen.createRadialGradient(32, 32, 0, 32, 32, 32);
    glow.addColorStop(0, 'rgb(255 196 96 / 85%)');
    glow.addColorStop(1, 'rgb(255 170 60 / 0%)');
    pen.fillStyle = glow;
    pen.fillRect(0, 0, 64, 64);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

function pieceMould(layout: Layout, at: number, piece: Piece): { mould: Mould; turn: number; scale: number } {
  const n = random(at);
  switch (piece) {
    case 'station':
      return { mould: station(), turn: FACING[layout.platform(at) ?? 2], scale: 1 };
    case 'cottage':
      return { mould: cottage(Math.floor(n * 4)), turn: n > 0.5 ? 0.12 : Math.PI / 2 - 0.12, scale: 1 };
    case 'fir':
      return { mould: fir(Math.floor(n * 3)), turn: n * 6, scale: 0.9 + random(at + 9) * 0.25 };
    case 'snowman':
      return { mould: snowman(), turn: 0.2 + n, scale: 0.92 };
    case 'lamp':
      return { mould: lamp(), turn: 0.6, scale: 1 };
    case 'arch':
      return { mould: arch(), turn: layout.straight(at) === 1 ? Math.PI / 2 : 0, scale: 1 };
    case 'hill': {
      const joined = SIDES.filter((side) => {
        const next = beside(at, side);
        return next !== null && layout.piece(next) === 'hill';
      });
      return { mould: hill(layout.sides(at), joined), turn: 0, scale: 1 };
    }
  }
}

/** Whether the processor has to draw, for want of a graphics card. */
function drawsBySoftware(): boolean {
  const gl = document.createElement('canvas').getContext('webgl2');
  const names = gl?.getExtension('WEBGL_debug_renderer_info');
  const name = gl && names ? String(gl.getParameter(names.UNMASKED_RENDERER_WEBGL)) : '';
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
}

export class World {
  riding = false;
  still = false;
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(34, 1, 1, 90);
  private readonly house = new House();
  private readonly sky = new HemisphereLight('#fff', '#fff', 1);
  private readonly sun = new DirectionalLight('#fff', 2);
  private readonly treeLight = new PointLight('#ffb45e', 0, 14, 1.6);
  private readonly headlamp = new SpotLight('#ffe2a0', 0, 7, 0.5, 0.7, 1.2);
  private readonly built: (Built | null)[] = Array.from({ length: SQUARES }, () => null);
  private readonly glows: InstancedMesh<PlaneGeometry, MeshBasicMaterial>;
  private readonly cursor: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private readonly cars: { group: Group; axles: Group[]; r: number }[] = [];
  private readonly head: Group;
  private readonly figures = new Map<string, { toy: Toy; group: Group }>();
  private readonly hops: Hop[] = [];
  private readonly puffs: InstancedMesh;
  private readonly smoke = Array.from({ length: PUFFS }, () => ({ at: new Vector3(), drift: new Vector3(), age: 9 }));
  private nextPuff = 0;
  private puffDue = 0;
  private time = 0;
  private wantNight = 0;
  private night = 0;
  /** Where the camera stands round the room, and how high. */
  private azimuth = 0;
  private tilt = 0.74;
  /** Where a rider looks, away from straight ahead. */
  private readonly look = { yaw: 0, tilt: 0 };
  private heading: number | null = null;
  /** 0 in the room, 1 on the train. */
  private seat = 0;
  private height = 1.24;
  private frame: Frame = { left: 0, top: 0, right: 1, bottom: 1 };
  private readonly size = { wide: 1, tall: 1 };
  private jump = 0;
  private slow = 0;
  private awake = 1;
  private frames = 0;
  private sharpness = Math.min(devicePixelRatio || 1, 2);

  constructor(canvas: HTMLCanvasElement) {
    const plain = drawsBySoftware();
    if (plain) this.sharpness = 0.5;
    this.renderer = new WebGLRenderer({ canvas, antialias: !plain, powerPreference: 'high-performance' });
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.shadowMap.enabled = !plain;
    this.renderer.shadowMap.type = PCFShadowMap;
    canvas.addEventListener('webglcontextrestored', () => this.stir());
    document.addEventListener('visibilitychange', () => this.stir());
    this.scene.background = new Color('#8f3a30');

    const { sun, scene } = this;
    sun.position.set(-7, 13, 7);
    sun.castShadow = !plain;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 10, bottom: -10, near: 1, far: 34 });
    sun.shadow.normalBias = 0.03;
    sun.shadow.bias = -0.0004;
    this.treeLight.position.copy(TRUNK).add(new Vector3(0.9, 3.4, 2.3));
    scene.add(this.house.group, this.sky, sun, this.treeLight, this.headlamp, this.headlamp.target);

    this.glows = new InstancedMesh(
      new PlaneGeometry(2.3, 2.3).rotateX(-Math.PI / 2),
      new MeshBasicMaterial({ map: spotTexture(), transparent: true, depthWrite: false, toneMapped: false }),
      SQUARES,
    );
    this.glows.count = 0;
    this.glows.frustumCulled = false;
    this.cursor = new Mesh(
      new PlaneGeometry(0.94, 0.94).rotateX(-Math.PI / 2),
      new MeshBasicMaterial({ color: '#f2a33a', transparent: true, opacity: 0.5, depthWrite: false }),
    );
    this.cursor.visible = false;
    this.puffs = new InstancedMesh(new SphereGeometry(0.13, 16, 12), new MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.8 }), PUFFS);
    this.puffs.frustumCulled = false;
    scene.add(this.glows, this.cursor, this.puffs);

    const loco = cast(engine());
    const panda = cast(pandaBody());
    this.head = cast(pandaHead());
    this.head.position.y = 0.56;
    panda.add(this.head);
    panda.position.set(-0.27, 0.05, 0);
    loco.add(panda);
    this.car(loco, AXLES, WHEEL);
    for (let i = 0; i < MOST_WAGONS; i++) this.car(cast(wagon(i)), WAGON_AXLES, 0.085);
  }

  private car(group: Group, at: readonly number[], r: number): void {
    const axles = at.map((x) => {
      const axle = cast(wheels(r));
      axle.position.set(x, r === WHEEL ? AXLE_Y : AXLE_Y - 0.02, 0);
      group.add(axle);
      return axle;
    });
    this.cars.push({ group, axles, r });
    this.scene.add(group);
  }

  /** Pictures of the pieces for their buttons, taken from the toys themselves. */
  pictures(side: number): Map<Piece | 'track' | 'rubber', string> {
    const studio = new Scene();
    studio.add(new HemisphereLight('#ffffff', '#c9b59a', 2.2));
    const light = new DirectionalLight('#fff3dc', 2.4);
    light.position.set(-2, 4, 3);
    studio.add(light);
    const eye = new PerspectiveCamera(24, 1, 0.1, 20);
    const taken = new Map<Piece | 'track' | 'rubber', string>();
    const { renderer } = this;
    renderer.setPixelRatio(1);
    renderer.setSize(side, side, false);
    renderer.setClearColor('#000', 0);
    const shots: [Piece | 'track' | 'rubber', Mould, number, number][] = [
      ['track', track([1, 2], false), 0, 0.02],
      ['station', station(), 0.6, 0.45], ['cottage', cottage(0), 0.6, 0.4], ['fir', fir(0), 0, 0.5], ['snowman', snowman(), 0.4, 0.47],
      ['hill', hill([1, 3], []), 0.9, 0.62], ['arch', arch(), 0.5, 0.48], ['lamp', lamp(), 0.5, 0.58], ['rubber', rubber(), 0.5, 0.18],
    ];
    for (const [name, shape, turn, y] of shots) {
      const model = cast(shape);
      model.rotation.y = turn;
      studio.add(model);
      const far = name === 'hill' ? 4.6 : name === 'station' ? 4 : name === 'track' ? 2 : name === 'rubber' ? 2.8 : 3.3;
      eye.position.set(0, y + far * 0.42, far);
      eye.lookAt(0, y, 0);
      renderer.render(studio, eye);
      taken.set(name, renderer.domElement.toDataURL());
      studio.remove(model);
    }
    this.fit();
    return taken;
  }

  resize(wide: number, tall: number, frame: Frame): void {
    this.size.wide = wide;
    this.size.tall = tall;
    this.frame = frame;
    this.fit();
  }

  private fit(): void {
    this.stir();
    this.renderer.setPixelRatio(this.sharpness);
    this.renderer.setSize(this.size.wide, this.size.tall, false);
  }

  /** Whether the mat lies with its long side up the screen. */
  get upright(): boolean {
    const { left, right, top, bottom } = this.frame;
    return right - left < (bottom - top) * 0.95;
  }

  /** Swing round the room, or look about from the train. Both in CSS pixels. */
  turn(dx: number, dy: number): void {
    this.stir();
    if (this.riding) {
      this.look.yaw += dx * 0.006;
      this.look.tilt = Math.max(-0.5, Math.min(0.9, this.look.tilt + dy * 0.004));
      return;
    }
    this.azimuth = Math.max(-1.1, Math.min(1.1, this.azimuth - dx * 0.005));
    this.tilt = Math.max(0.35, Math.min(1.35, this.tilt + dy * 0.004));
  }

  lookAhead(): void {
    this.stir();
    this.look.yaw = this.look.tilt = 0;
  }

  setNight(on: boolean, atOnce: boolean): void {
    this.stir();
    this.wantNight = on ? 1 : 0;
    if (atOnce) this.night = this.wantNight;
    this.house.night = on;
  }

  whistle(): void {
    this.stir();
    this.jump = 1;
    this.house.cat.startle();
    this.puffDue = 0;
  }

  /** What is under a point of the window. */
  pick(x: number, y: number): { at: number | null; on: 'mat' | 'cat' | 'tree' | null } {
    const ray = new Raycaster();
    ray.setFromCamera(new Vector2((x / this.size.wide) * 2 - 1, 1 - (y / this.size.tall) * 2), this.camera);
    if (ray.intersectObject(this.house.cat.group, true).length > 0) return { at: null, on: 'cat' };
    const spot = ray.ray.intersectPlane(FLOOR, new Vector3());
    if (spot) {
      const column = Math.floor(spot.x + WIDE / 2);
      const row = Math.floor(spot.z + DEEP / 2);
      if (column >= 0 && column < WIDE && row >= 0 && row < DEEP) return { at: square(column, row), on: 'mat' };
    }
    return { at: null, on: ray.intersectObject(this.house.tree, true).length > 0 ? 'tree' : null };
  }

  twinkle(): void {
    this.stir();
    this.house.twinkle();
  }

  meow(): void {
    this.stir();
    this.house.cat.startle();
  }

  point(at: number | null, good: boolean): void {
    this.stir();
    this.cursor.visible = at !== null;
    if (at === null) return;
    this.cursor.position.copy(middle(at)).y = 0.012;
    this.cursor.material.color.set(good ? '#f2a33a' : '#d8342f');
  }

  /** Bring the mat up to date with the layout. */
  show(layout: Layout, pop: boolean): void {
    this.stir();
    const lit: number[] = [];
    for (let at = 0; at < SQUARES; at++) {
      const sides = layout.sides(at);
      const piece = layout.piece(at);
      if (piece === 'station' || piece === 'cottage' || piece === 'lamp') lit.push(at);
      const model = piece && pieceMould(layout, at, piece);
      const near = piece === 'hill' ? SIDES.map((side: Side) => layout.piece(beside(at, side) ?? at) === 'hill').join() : '';
      const key = model || sides.length > 0 ? `${sides.join('')} ${layout.isThrown(at)} ${piece} ${model?.turn} ${near}` : '';
      const old = this.built[at];
      if ((old?.key ?? '') === key) continue;
      if (old) this.scene.remove(old.group);
      this.built[at] = null;
      if (!key) continue;
      const rails = sides.length > 0 ? cast(track(sides, layout.isThrown(at))) : null;
      const stands = model ? cast(model.mould) : null;
      const group = (rails ?? stands)!;
      if (stands && model) {
        stands.rotation.y = model.turn;
        stands.scale.setScalar(model.scale);
        if (rails) rails.add(stands);
      }
      group.position.copy(middle(at));
      this.scene.add(group);
      // Only what is new pops up. Track that bends into its neighbour does not.
      const same = !!old && old.key.split(' ')[2] === String(piece);
      this.built[at] = { key, group, track: rails, piece: stands, scale: model?.scale ?? 1, grown: pop && !same && !this.still ? 0 : 1 };
    }
    this.glows.count = lit.length;
    lit.forEach((at, i) => this.glows.setMatrixAt(i, new Matrix4().setPosition(middle(at).setY(0.015))));
    this.glows.instanceMatrix.needsUpdate = true;
  }

  /** Let the toys hop on and off. */
  hear(news: readonly News[], layout: Layout): void {
    if (news.length > 0) this.stir();
    for (const item of news) {
      if (item.kind !== 'alight' && item.kind !== 'board') continue;
      const { toy: kind, wagon: number, station: at, seat } = item;
      const boards = item.kind === 'board';
      const key = `wagon ${number}`;
      const old = boards ? `seat ${at} ${seat}` : key;
      const found = this.figures.get(old);
      const figure = found?.group ?? cast(toy(kind));
      if (found) this.figures.delete(old);
      else this.scene.add(figure);
      const wagonSeat = (): Vector3 => this.inWagon(number);
      const from = boards ? this.onPlatform(layout, at, seat) : wagonSeat();
      const door = this.onPlatform(layout, at, seat, 0);
      this.hops.push({ figure, from, to: boards ? wagonSeat : () => door, key: boards ? key : null, leaves: !boards, spent: 0 });
    }
  }

  private inWagon(number: number): Vector3 {
    return this.cars[number + 1]!.group.localToWorld(new Vector3(0, 0.23, 0));
  }

  private onPlatform(layout: Layout, at: number, seat: number, out = 0.3): Vector3 {
    const turn = FACING[layout.platform(at) ?? 2];
    const across = out > 0 ? (seat - (SEATS - 1) / 2) * 0.3 : 0;
    return middle(at).add(new Vector3(across * Math.cos(turn) + out * Math.sin(turn), 0.12, -across * Math.sin(turn) + out * Math.cos(turn)));
  }

  private placeFigures(layout: Layout, train: Train): void {
    const wanted = new Map<string, { toy: Toy; at: Vector3; turn: number; hop: number }>();
    const jump = Math.abs(Math.sin(this.jump * Math.PI * 3)) * 0.16 * this.jump;
    train.riders.forEach((kind, i) => {
      if (kind && i < train.wagons) {
        wanted.set(`wagon ${i}`, { toy: kind, at: this.inWagon(i), turn: this.cars[i + 1]!.group.rotation.y + Math.PI / 2, hop: 0 });
      }
    });
    for (const [at, seats] of train.waiting) {
      seats.forEach((kind, seat) => {
        if (!kind) return;
        const bob = this.still ? 0 : Math.max(0, Math.sin(this.time * 3 + seat * 2 + at)) * 0.015;
        wanted.set(`seat ${at} ${seat}`, { toy: kind, at: this.onPlatform(layout, at, seat), turn: FACING[layout.platform(at) ?? 2], hop: jump + bob });
      });
    }
    const flying = new Set(this.hops.map((hop) => hop.key));
    for (const [key, { group, toy: kind }] of this.figures) {
      if (wanted.get(key)?.toy === kind && !flying.has(key)) continue;
      this.scene.remove(group);
      this.figures.delete(key);
    }
    for (const [key, { toy: kind, at, turn, hop }] of wanted) {
      if (flying.has(key)) continue;
      let figure = this.figures.get(key);
      if (!figure) {
        figure = { toy: kind, group: cast(toy(kind)) };
        this.figures.set(key, figure);
        this.scene.add(figure.group);
      }
      figure.group.position.copy(at).y += hop;
      figure.group.rotation.y = turn;
      figure.group.scale.setScalar(1);
    }
  }

  private moveHops(seconds: number): void {
    for (let i = this.hops.length - 1; i >= 0; i--) {
      const hop = this.hops[i]!;
      hop.spent += seconds;
      const share = Math.min(1, hop.spent / HOP);
      hop.figure.position.lerpVectors(hop.from, hop.to(), share).y += Math.sin(share * Math.PI) * 0.32;
      hop.figure.rotation.y += seconds * 6;
      if (hop.leaves) hop.figure.scale.setScalar(Math.max(0.01, Math.min(1, (1 - share) * 2.5)));
      if (share < 1) continue;
      this.scene.remove(hop.figure);
      this.hops.splice(i, 1);
    }
  }

  private placeTrain(train: Train, seconds: number): void {
    const way = train.reversed ? -1 : 1;
    this.cars.forEach(({ group, axles, r }, i) => {
      group.visible = train.running && i <= train.wagons;
      if (!group.visible) return;
      // Each one hangs between two points on the track, like a real carriage on its bogies.
      const reach = i === 0 ? 0.24 : 0.19;
      const front = train.spot(i, reach);
      const back = train.spot(i, -reach);
      group.position.set((front.x + back.x) / 2 - WIDE / 2, RAIL_TOP, (front.z + back.z) / 2 - DEEP / 2);
      group.rotation.y = Math.atan2(back.z - front.z, front.x - back.x);
      const rattle = this.still ? 0 : train.moving * 0.006;
      group.position.y += Math.abs(Math.sin(this.time * 17 + i * 1.7)) * rattle;
      for (const axle of axles) axle.rotation.z -= (way * train.moving * seconds) / r;
    });
    const { group } = this.cars[0]!;
    this.head.rotation.y = Math.sin(this.time * 0.8) * 0.35 + (train.reversed ? Math.PI * 0.8 : 0);
    this.head.rotation.z = Math.sin(this.time * 5) * 0.03;
    if (!group.visible) return;
    const turn = group.rotation.y;
    this.headlamp.position.copy(group.localToWorld(new Vector3(0.42, 0.5, 0)));
    this.headlamp.target.position.copy(group.position).add(new Vector3(Math.cos(turn) * 3, 0, -Math.sin(turn) * 3));
    this.house.cat.target.copy(group.position);
  }

  private moveSmoke(train: Train, seconds: number): void {
    this.puffDue -= seconds * (0.4 + train.moving * 2.6);
    if (train.running && this.puffDue <= 0 && (train.moving > 0.05 || this.jump > 0.9)) {
      this.puffDue = 1;
      const puff = this.smoke[this.nextPuff]!;
      this.nextPuff = (this.nextPuff + 1) % PUFFS;
      this.cars[0]!.group.localToWorld(puff.at.set(0.33, 0.74, 0));
      puff.drift.set(random(this.time) - 0.5, 0, random(this.time + 3) - 0.5).multiplyScalar(0.12);
      puff.age = 0;
    }
    const place = new Matrix4();
    this.smoke.forEach((puff, i) => {
      puff.age += seconds;
      puff.at.addScaledVector(puff.drift, seconds).y += seconds * 0.36 * Math.max(0.3, 1 - puff.age * 0.4);
      const life = puff.age / 2.4;
      // Thin enough for riders to see through.
      const size = life < 1 ? (0.35 + life * 1.3) * (this.seat > 0 ? Math.max(0, Math.min(1, (puff.at.distanceTo(this.camera.position) - 0.5) * 0.7)) : 1) * Math.min(1, (1 - life) * 2.2) : 0;
      place.makeScale(size, size, size).setPosition(puff.at);
      this.puffs.setMatrixAt(i, place);
    });
    this.puffs.instanceMatrix.needsUpdate = true;
  }

  private light(seconds: number): void {
    this.night += (this.wantNight - this.night) * (1 - Math.exp(-4 * seconds));
    const { night } = this;
    this.sky.color.lerpColors(DAY.sky, NIGHT.sky, night);
    this.sky.groundColor.lerpColors(DAY.ground, NIGHT.ground, night);
    this.sky.intensity = mix(1.75, 0.5, night);
    this.sun.color.lerpColors(DAY.sun, NIGHT.sun, night);
    this.sun.intensity = mix(2.5, 0.55, night);
    this.treeLight.intensity = night * 17;
    this.headlamp.intensity = night * 14;
    this.glows.material.opacity = night * 0.75;
    SHINE.color.setScalar(mix(0.92, 1.12, night));
    (this.puffs.material as MeshBasicMaterial).color.setScalar(mix(1, 0.55, night));
  }

  private isUnder(layout: Layout, { x, z }: Spot): boolean {
    if (Math.hypot(x - WIDE / 2 - TRUNK.x, z - DEEP / 2 - TRUNK.z) < 2.3) return true;
    const at = square(Math.max(0, Math.min(WIDE - 1, Math.floor(x))), Math.max(0, Math.min(DEEP - 1, Math.floor(z))));
    return layout.piece(at) === 'hill';
  }

  private aim(layout: Layout, train: Train, seconds: number): void {
    const { camera, size, frame } = this;
    const aboard = this.riding && train.running;
    // Nobody can fade away from a train that is not there.
    if (!train.running) this.seat = 0;
    this.seat = this.still ? (aboard ? 1 : 0) : Math.max(0, Math.min(1, this.seat + (aboard ? seconds : -seconds) / 1.1));
    const share = this.seat * this.seat * (3 - 2 * this.seat);

    // From the room: far enough off for the whole mat to fit between the buttons.
    const turn = (this.upright ? Math.PI / 2 : 0) + this.azimuth * (this.upright ? -1 : 1);
    const tilt = Math.min(1.4, this.tilt + (this.upright ? 0.24 : 0));
    const out = new Vector3(Math.sin(turn) * Math.cos(tilt), Math.sin(tilt), Math.cos(turn) * Math.cos(tilt));
    const wide = Math.max(60, frame.right - frame.left);
    const tall = Math.max(60, frame.bottom - frame.top);
    const slope = Math.tan((34 * Math.PI) / 360);
    const right = new Vector3(Math.cos(turn), 0, -Math.sin(turn));
    const up = new Vector3().crossVectors(out, right);
    const corners = [-1, 1].flatMap((x) => [-1, 1].map((z) => new Vector3(x * (WIDE / 2 + 0.3), 0, z * (DEEP / 2 + 0.3))));
    // Pixels for one unit at a distance of one.
    const lens = size.tall / 2 / slope;
    let far = 8;
    let shift = 0;
    for (let i = 0; i < 24; i++) {
      let x = 0;
      let top = -Infinity;
      let foot = Infinity;
      for (const corner of corners) {
        const depth = far - corner.dot(out);
        x = Math.max(x, (Math.abs(corner.dot(right)) / depth) * lens);
        const y = (corner.dot(up) / depth) * lens;
        top = Math.max(top, y);
        foot = Math.min(foot, y);
      }
      // The tree and the cat may stand taller than the gap, but not out of the window.
      if (!this.upright) {
        for (const tip of TALLEST) top = Math.max(top, (tip.dot(up) / (far - tip.dot(out))) * lens - frame.top + 4);
      }
      shift = (top + foot) / 2;
      far *= Math.max((x * 2) / wide, (top - foot) / tall) ** 0.8;
    }
    const roomEye = out.multiplyScalar(far);

    camera.fov = mix(34, 66, share);
    camera.near = this.seat > 0.02 ? 0.03 : 1;
    camera.aspect = size.wide / size.tall;
    const dx = size.wide / 2 - (frame.left + frame.right) / 2;
    const dy = size.tall / 2 - (frame.top + frame.bottom) / 2 - shift;
    camera.setViewOffset(size.wide, size.tall, dx * (1 - share), dy * (1 - share), size.wide, size.tall);

    camera.position.copy(roomEye);
    camera.lookAt(0, 0, 0);
    if (this.seat === 0) {
      this.heading = null;
      return;
    }
    // Behind the driver, or face to face with them when the wagons go first. The seat runs along the
    // track, so it is never inside a house, and ducks for tunnels and the lowest branches.
    const way = train.reversed ? -1 : 1;
    const place = train.spot(0, -1.2 * way);
    const ahead = train.spot(0, 0.5 * way);
    const under = [place, ahead].some((spot) => this.isUnder(layout, spot));
    this.height += ((under ? 0.74 : 1.24) - this.height) * (this.still ? 1 : 1 - Math.exp(-6 * seconds));
    const eye = new Vector3(place.x - WIDE / 2, this.height, place.z - DEEP / 2);
    // Always towards the engine, which leans into bends before the seat does.
    const facing = Math.atan2(place.z - ahead.z, ahead.x - place.x);
    if (this.heading === null || this.still) this.heading = facing;
    const swing = Math.atan2(Math.sin(facing - this.heading), Math.cos(facing - this.heading));
    this.heading += swing * (1 - Math.exp(-7 * seconds));
    const gaze = this.heading - this.look.yaw;
    const roomTurn = camera.quaternion.clone();
    camera.position.lerpVectors(roomEye, eye, share);
    const gazing = new Vector3(Math.cos(gaze), -0.36 - this.look.tilt, -Math.sin(gaze));
    camera.lookAt(camera.position.clone().add(gazing));
    camera.quaternion.slerpQuaternions(roomTurn, camera.quaternion.clone(), share);
  }

  /** Something changed that has to be drawn, also when all else stands still. */
  stir(): void {
    // As long as the smoke of a last whistle.
    this.awake = 2.6;
  }

  draw(layout: Layout, train: Train, seconds: number): void {
    this.awake -= seconds;
    // With reduced motion and the train at rest, the last picture still holds.
    if (this.still && this.awake < 0 && train.speed === 0 && train.moving === 0 && this.hops.length === 0) return;
    if (!this.still) this.time += seconds;
    this.jump = Math.max(0, this.jump - seconds * 0.9);
    for (const built of this.built) {
      if (!built || built.grown === 1) continue;
      built.grown = Math.min(1, built.grown + seconds * 3.2);
      const t = built.grown - 1;
      // It overshoots a little before it settles.
      const size = Math.max(0.01, 1 + 2.7 * t * t * t + 1.7 * t * t);
      (built.piece ?? built.group).scale.setScalar(built.piece ? size * built.scale : size);
    }
    this.placeTrain(train, seconds);
    this.moveHops(seconds);
    this.placeFigures(layout, train);
    this.moveSmoke(train, seconds);
    this.light(seconds);
    this.house.advance(this.time, seconds, this.night, this.still);
    this.aim(layout, train, seconds);
    this.renderer.render(this.scene, this.camera);
  }

  /** Trade sharpness for smoothness on devices that cannot keep up. */
  pace(seconds: number): void {
    if (seconds > 0.4) return; // Back from another tab.
    this.frames++;
    if (seconds > 0.03) this.slow++;
    if (this.frames < 50) return;
    if (this.slow > 30) {
      if (this.sharpness > 0.75) {
        this.sharpness = Math.max(0.7, this.sharpness * 0.75);
        this.fit();
      } else if (this.renderer.shadowMap.enabled) {
        this.renderer.shadowMap.enabled = false;
        this.sun.castShadow = false;
      }
    }
    this.frames = this.slow = 0;
  }
}

export const PIECE_NAMES: Record<Piece, string> = {
  station: 'Station', cottage: 'Cottage', fir: 'Fir', snowman: 'Snowman', hill: 'Tunnel', arch: 'Arch', lamp: 'Lamp',
};
