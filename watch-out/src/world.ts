import {
  AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DirectionalLight, DoubleSide, DynamicDrawUsage, Fog, Group, HemisphereLight, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh,
  MeshBasicMaterial, MeshLambertMaterial, NeutralToneMapping, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Points, PointsMaterial, Quaternion, RingGeometry, Scene, ShaderMaterial, SphereGeometry, Vector3, WebGLRenderer,
} from 'three';
import { boatAt, BOATS, type Drive, engineAt, type Spot, TRUCKS } from './drive';
import { along, CELL, CELLS, chance, clamp, coast, heights, LINE, mix, RAILS, SIZE, smooth, surface, toRails } from './land';
import { boat, buildings, coloured, engine, fir, made, parcel, rig, SCENES, wagon, wreath } from './models';
import { Mould } from './mould';
import { SCHOOL, trees, under } from './places';
import { WHERE } from './sights';
import { type Light, SIGHTS, type SightId } from './syllabus';

interface Mood {
  readonly top: string;
  readonly low: string;
  readonly sun: string;
  readonly bright: number;
  /** Which way the light comes from. */
  readonly from: readonly [number, number, number];
  readonly above: string;
  readonly below: string;
  readonly fill: number;
  readonly near: number;
  readonly far: number;
  readonly stars: number;
  readonly aurora: number;
  readonly sea: string;
  readonly glow: number;
  readonly snow: number;
}
const MOODS: Readonly<Record<Light, Mood>> = {
  afternoon: { top: '#5d86c4', low: '#ffd3ad', sun: '#ffc48c', bright: 2.7, from: [0.72, 0.5, 0.5], above: '#c2d0f2', below: '#c9aec4', fill: 1.35, near: 260, far: 1150, stars: 0, aurora: 0, sea: '#4c7f9c', glow: 0.5, snow: 0.35 },
  dusk: { top: '#2f2c6e', low: '#f59a86', sun: '#ff9a72', bright: 1.9, from: [-0.85, 0.32, -0.3], above: '#8f93dd', below: '#7a5f92', fill: 1.4, near: 220, far: 1050, stars: 0.5, aurora: 0, sea: '#4a4f86', glow: 0.9, snow: 0.6 },
  night: { top: '#0c1435', low: '#3a5796', sun: '#a9c6ff', bright: 1.6, from: [0.55, 0.62, 0.5], above: '#5b76c6', below: '#37406f', fill: 1.35, near: 200, far: 1000, stars: 1, aurora: 0, sea: '#1b2f60', glow: 1, snow: 0.8 },
  aurora: { top: '#0a1733', low: '#2b6673', sun: '#a6eadb', bright: 1.3, from: [-0.3, 0.7, 0.6], above: '#4d88a8', below: '#3b3f72', fill: 1.4, near: 220, far: 1050, stars: 1, aurora: 1, sea: '#153a55', glow: 1, snow: 0.3 },
  fog: { top: '#8088ad', low: '#a3a8c4', sun: '#d9dcf2', bright: 0.7, from: [0.2, 0.9, 0.2], above: '#b7bddb', below: '#8a88a8', fill: 1.7, near: 12, far: 112, stars: 0, aurora: 0, sea: '#707a9c', glow: 1, snow: 1 },
  dawn: { top: '#101a42', low: '#51589a', sun: '#a9b4f0', bright: 1.4, from: [0.86, 0.36, -0.3], above: '#6474c0', below: '#43406f', fill: 1.35, near: 210, far: 1050, stars: 0.9, aurora: 0, sea: '#26356b', glow: 1, snow: 0.3 },
  morning: { top: '#69a5dd', low: '#fbe3dc', sun: '#ffeccb', bright: 3, from: [0.66, 0.62, 0.42], above: '#cfe0fa', below: '#c4b8d6', fill: 1.3, near: 300, far: 1250, stars: 0, aurora: 0, sea: '#5b98b4', glow: 0.35, snow: 0.2 },
};
/** What the dawn turns into while a test goes on. */
const SUNRISE: Mood = { ...MOODS.dawn, top: '#6f8fd0', low: '#ffb98f', sun: '#ffbd86', bright: 2.7, above: '#b9bfec', below: '#b08fae', stars: 0, sea: '#6b7fae', glow: 0.5 };

const PUFFS = 220;
const UP = new Vector3(0, 1, 0);
const place = new Matrix4();
const spin = new Quaternion();

/** A soft round light. */
function glowing(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const pen = canvas.getContext('2d')!;
  const light = pen.createRadialGradient(32, 32, 0, 32, 32, 32);
  light.addColorStop(0, 'rgba(255,255,255,1)');
  light.addColorStop(0.25, 'rgba(255,255,255,.5)');
  light.addColorStop(1, 'rgba(255,255,255,0)');
  pen.fillStyle = light;
  pen.fillRect(0, 0, 64, 64);
  return new CanvasTexture(canvas);
}
/** Computers without a graphics card draw it all by hand, so they get less of it. */
function drawsBySoftware(): boolean {
  const gl = document.createElement('canvas').getContext('webgl2');
  const names = gl?.getExtension('WEBGL_debug_renderer_info');
  const name = gl && names ? String(gl.getParameter(names.UNMASKED_RENDERER_WEBGL)) : '';
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
}

function terrain(): Mesh {
  const all = heights();
  const across = CELLS + 1;
  const points = new Float32Array(across * across * 3);
  const paints = new Float32Array(across * across * 3);
  const colour = new Color();
  const snow = new Color('#f3f1fb');
  const drift = new Color('#dfe0f4');
  const rock = new Color('#7d7590');
  const sand = new Color('#a99a9c');
  const road = new Color('#cfc6d8');
  for (let j = 0; j < across; j++)
    for (let i = 0; i < across; i++) {
      const n = j * across + i;
      const h = all[n]!;
      const x = i * CELL - SIZE / 2;
      const z = j * CELL - SIZE / 2;
      points.set([x, h, z], n * 3);
      const slope = Math.max(Math.abs(h - (all[n + 1] ?? h)), Math.abs(h - (all[n + across] ?? h))) / CELL;
      colour.copy(snow).lerp(drift, chance(i, j) * 0.8);
      if (i < CELLS && j < CELLS) colour.lerp(rock, smooth(0.8, 1.5, slope + chance(j, i) * 0.25));
      if (h < 3) colour.lerp(sand, smooth(3, 0, h) * 0.8);
      if (h > 13 && h < 16 && Math.abs(x) < 560 && Math.abs(z) < 360 && toRails(x, z) < 4) colour.lerp(road, 0.9);
      paints.set([colour.r, colour.g, colour.b], n * 3);
    }
  const index: number[] = [];
  for (let j = 0; j < CELLS; j++)
    for (let i = 0; i < CELLS; i++) {
      const nw = j * across + i;
      index.push(nw, nw + across, nw + 1, nw + 1, nw + across, nw + across + 1);
    }
  const shape = new BufferGeometry();
  shape.setAttribute('position', new BufferAttribute(points, 3));
  shape.setAttribute('color', new BufferAttribute(paints, 3));
  shape.setIndex(index);
  shape.computeVertexNormals();
  const mesh = new Mesh(shape, new MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

function rails(): Mesh {
  const into = new Mould();
  LINE.forEach(([x, z], i) => {
    const [nx, nz] = LINE[(i + 1) % LINE.length]!;
    const long = Math.hypot(nx - x, nz - z);
    const turn = Math.atan2(nx - x, nz - z);
    into.from((x + nx) / 2, RAILS - 0.5, (z + nz) / 2, turn);
    for (const side of [-1, 1]) into.box(side * 1.2, 0.2, 0, 0.26, 0.3, long + 0.1, '#5d566b');
    for (const at of [-0.25, 0.25]) into.box(0, 0, at * long, 3.8, 0.22, 0.8, '#6b4c3d');
  });
  return made(into);
}

/** Everything there is to look at, from the sky down. */
export class World {
  readonly camera = new PerspectiveCamera(58, 1, 0.5, 2600);
  /** No swaying about. */
  still = false;
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly above = new HemisphereLight('#fff', '#fff', 1);
  private readonly sun = new DirectionalLight('#fff', 1);
  private readonly fog = new Fog('#fff', 100, 1000);
  private readonly sky: ShaderMaterial;
  private readonly dome: Mesh;
  private readonly sea: MeshLambertMaterial;
  private readonly panes: MeshBasicMaterial;
  private readonly paneMesh: Mesh;
  private readonly paneOf: ReadonlyMap<string, readonly [number, number]>;
  private readonly garlands: ReturnType<typeof buildings>['garlands'];
  private readonly bulbs: InstancedMesh;
  private readonly lampGlow: PointsMaterial;
  private readonly rig = rig();
  private readonly blob: Mesh;
  private readonly ring: Mesh<RingGeometry, MeshBasicMaterial>;
  private readonly wreaths: Mesh[] = [];
  private readonly beams: InstancedMesh<CylinderGeometry, MeshBasicMaterial>;
  private readonly train = new Group();
  private readonly boats = BOATS.map((_, n) => boat(n));
  private readonly sights = new Map<SightId, Group>();
  private readonly parcels = new Map<number, Mesh>();
  private readonly flakes: Points<BufferGeometry, PointsMaterial>;
  private readonly puffs: InstancedMesh;
  private readonly puff = Array.from({ length: PUFFS }, () => ({ at: new Vector3(), way: new Vector3(), age: 9, long: 1, size: 1 }));
  private readonly lit = new Map<string, number>();
  private readonly look = new Vector3();
  private readonly plain: boolean;
  private nextPuff = 0;
  private gallop = 0;
  private time = 0;
  private trail = 0;
  private sharp: number;

  constructor(readonly canvas: HTMLCanvasElement) {
    this.plain = drawsBySoftware() && !(import.meta.env.DEV && location.hash === '#full');
    this.sharp = this.plain ? 0.5 : Math.min(devicePixelRatio || 1, 2);
    this.renderer = new WebGLRenderer({ canvas, antialias: !this.plain, powerPreference: 'high-performance' });
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.shadowMap.enabled = !this.plain;
    this.renderer.shadowMap.type = PCFShadowMap;
    // Nothing big moves, so the shadows are only drawn when the light changes.
    this.renderer.shadowMap.autoUpdate = false;
    const { scene, sun } = this;
    scene.fog = this.fog;
    sun.castShadow = true;
    sun.shadow.mapSize.set(4096, 4096);
    Object.assign(sun.shadow.camera, { left: -620, right: 620, top: 620, bottom: -620, near: 10, far: 2200 });
    sun.shadow.normalBias = 0.6;
    sun.shadow.bias = -0.0006;

    this.sky = new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      depthTest: false,
      fog: false,
      uniforms: { top: { value: new Color() }, low: { value: new Color() }, sun: { value: new Color() }, way: { value: new Vector3() }, stars: { value: 0 }, aurora: { value: 0 }, time: { value: 0 } },
      vertexShader: 'varying vec3 ray; void main() { ray = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        varying vec3 ray;
        uniform vec3 top, low, sun, way;
        uniform float stars, aurora, time;
        float dice(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
        void main() {
          vec3 r = normalize(ray);
          vec3 colour = mix(low, top, pow(clamp(r.y * 1.25 + 0.02, 0.0, 1.0), 0.62));
          float near = max(0.0, dot(r, way));
          colour += sun * (smoothstep(0.9988, 0.9992, near) * 1.4 + pow(near, 90.0) * 0.28 + pow(near, 7.0) * 0.13);
          if (stars > 0.0 && r.y > 0.0) {
            vec3 cell = floor(r * 150.0);
            float one = dice(cell);
            float d = length(fract(r * 150.0) - 0.5);
            colour += vec3(1.0, 0.95, 0.85) * step(0.9965, one) * smoothstep(0.42, 0.05, d) * stars * (0.7 + 0.3 * sin(time * 2.0 + one * 900.0)) * smoothstep(0.02, 0.25, r.y);
          }
          if (aurora > 0.0 && r.y > 0.02) {
            float a = atan(r.x, -r.z);
            float wave = 0.34 + 0.11 * sin(a * 2.0 + time * 0.12) + 0.05 * sin(a * 7.0 - time * 0.3);
            float up = r.y - wave;
            float curtain = smoothstep(-0.03, 0.01, up) * exp(-max(up, 0.0) * 5.0);
            float folds = 0.55 + 0.45 * sin(a * 34.0 + sin(a * 9.0 + time * 0.4) * 3.0);
            colour += (mix(vec3(0.15, 0.95, 0.6), vec3(0.65, 0.25, 0.9), clamp(up * 3.2, 0.0, 1.0)) * folds) * curtain * 0.62 * aurora;
          }
          gl_FragColor = vec4(colour, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    this.dome = new Mesh(new SphereGeometry(1200, 24, 16), this.sky);
    this.dome.renderOrder = -10;
    this.dome.frustumCulled = false;

    this.sea = new MeshLambertMaterial({ color: '#4a7a98' });
    const sea = new Mesh(new PlaneGeometry(4200, 4200).rotateX(-Math.PI / 2), this.sea);
    const ice = new Mould();
    for (let n = 0; n < 150; n++) {
      const x = (chance(n, 1) - 0.5) * 1300;
      const z = 455 + chance(n, 2) * 330;
      if (z < coast(x) + 24) continue;
      ice.from(x, -0.75, z, chance(n, 3) * 6).post(0, 0, 0, 3 + chance(n, 4) * 9, 4 + chance(n, 4) * 9, 1.1, '#eef0fb', 6);
    }
    // The skating club’s pond.
    const { x: lx, z: lz } = WHERE.skaters(0);
    ice.from(lx, surface(lx, lz) - 0.35, lz).post(0, 0, 0, 38, 38, 0.6, '#bcd6ec', 22);

    const { solid, panes, garlands, lamps } = buildings();
    this.garlands = garlands;
    this.panes = new MeshBasicMaterial({ vertexColors: true });
    this.paneMesh = new Mesh(panes.mould.cast(), this.panes);
    this.paneOf = panes.of;
    this.bulbs = new InstancedMesh(new IcosahedronGeometry(0.36, 0), new MeshBasicMaterial(), garlands.length);
    this.bulbs.frustumCulled = false;
    const paint = new Color();
    garlands.forEach((_, i) => this.bulbs.setColorAt(i, paint.set(['#ff5a4c', '#ffd257', '#66d2ff', '#86e28c', '#ff9ad0'][i % 5]!)));

    const soft = glowing();
    const spots = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(lamps.flat()), 3));
    this.lampGlow = new PointsMaterial({ map: soft, color: '#ffc36b', size: 26, transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false });

    const wood = new InstancedMesh(fir(), coloured, trees.length);
    trees.forEach(({ x, y, z, tall }, i) => wood.setMatrixAt(i, place.compose(new Vector3(x, y - 0.4, z), spin.setFromAxisAngle(UP, i), new Vector3(tall, tall, tall))));
    wood.castShadow = wood.receiveShadow = true;

    this.blob = new Mesh(new PlaneGeometry(7, 11).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: soft, color: '#1c1a44', transparent: true, opacity: 0.6, depthWrite: false }));
    this.ring = new Mesh(new RingGeometry(1.9, 2.7, 28).rotateX(-Math.PI / 2), new MeshBasicMaterial({ transparent: true, opacity: 0.85, depthWrite: false, depthTest: false, fog: false, side: DoubleSide }));
    this.ring.renderOrder = 5;
    this.beams = new InstancedMesh(new CylinderGeometry(1.5, 0.7, 60, 10, 1, true).translate(0, 30, 0), new MeshBasicMaterial({ color: '#ffcf6b', transparent: true, opacity: 0.2, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, fog: false }), 60);
    this.beams.frustumCulled = false;
    this.beams.instanceMatrix.setUsage(DynamicDrawUsage);

    this.train.add(engine(), ...TRUCKS.map((_, n) => wagon(n > 0)));
    for (const { id } of SIGHTS) {
      const group = SCENES[id]();
      this.sights.set(id, group);
      scene.add(group);
    }

    const flurry = new Float32Array(900 * 3).map((_, i) => (chance(i, 77) - 0.5) * 120);
    this.flakes = new Points(new BufferGeometry().setAttribute('position', new BufferAttribute(flurry, 3)), new PointsMaterial({ map: soft, color: '#ffffff', size: 0.75, transparent: true, depthWrite: false, fog: false }));
    this.flakes.frustumCulled = false;
    this.puffs = new InstancedMesh(new IcosahedronGeometry(0.5, 0), new MeshLambertMaterial({ emissive: '#777788' }), PUFFS);
    this.puffs.frustumCulled = false;
    this.puffs.instanceMatrix.setUsage(DynamicDrawUsage);
    for (let i = 0; i < PUFFS; i++) {
      this.puffs.setMatrixAt(i, place.makeScale(0, 0, 0));
      this.puffs.setColorAt(i, paint.set('#ffffff'));
    }

    const town = made(solid, true);
    scene.add(this.dome, this.above, sun, sun.target, terrain(), rails(), sea, made(ice), town, this.paneMesh, this.bulbs, new Points(spots, this.lampGlow), wood, this.blob, this.ring, this.beams, this.train, ...this.boats, this.flakes, this.puffs, this.rig.group);
    // One wreath is drawn over and over.
    const shape = wreath();
    for (let i = 0; i < 4; i++) {
      const one = new Mesh(shape, new MeshLambertMaterial({ vertexColors: true, transparent: true, emissive: '#2f9a62', emissiveIntensity: 0.12 }));
      one.visible = false;
      this.wreaths.push(one);
      scene.add(one);
    }
    this.relight(new Set());
    this.light('afternoon');
    this.resize();
  }

  resize(): void {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h) return;
    this.renderer.setPixelRatio(this.sharp);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }
  /** Draws smaller when a computer can’t keep up. */
  blur(): void {
    this.sharp = Math.max(0.5, this.sharp * 0.75);
    this.resize();
  }

  light(name: Light): void {
    this.shine(MOODS[name], MOODS[name], 0);
    this.sun.position.set(...MOODS[name].from).normalize().multiplyScalar(1100);
    this.renderer.shadowMap.needsUpdate = true;
    for (const { nose } of this.rig.team.slice(0, 1)) {
      const material = nose.material as MeshLambertMaterial;
      material.color.set(name === 'fog' ? '#ff4030' : '#3a2430');
      material.emissive.set(name === 'fog' ? '#ff2010' : '#000000');
    }
  }
  /** `late` goes from 0, for the middle of the night, to 1, for time’s up. */
  dawn(late: number): void {
    this.shine(MOODS.dawn, SUNRISE, clamp(late, 0, 1));
  }
  private shine(a: Mood, b: Mood, t: number): void {
    const { uniforms } = this.sky;
    const blend = (of: 'top' | 'low' | 'sun' | 'above' | 'below' | 'sea'): Color => new Color(a[of]).lerp(new Color(b[of]), t);
    uniforms.top!.value = blend('top');
    uniforms.low!.value = blend('low');
    uniforms.sun!.value = blend('sun');
    (uniforms.way!.value as Vector3).set(...a.from).normalize();
    uniforms.stars!.value = mix(a.stars, b.stars, t);
    uniforms.aurora!.value = mix(a.aurora, b.aurora, t);
    this.fog.color.copy(blend('low'));
    this.fog.near = a.near;
    this.fog.far = a.far;
    this.sun.color.copy(blend('sun'));
    this.sun.intensity = mix(a.bright, b.bright, t);
    this.above.color.copy(blend('above'));
    this.above.groundColor.copy(blend('below'));
    this.above.intensity = mix(a.fill, b.fill, t);
    this.sea.color.copy(blend('sea'));
    const glow = mix(a.glow, b.glow, t);
    this.panes.color.setScalar(0.62 + glow * 0.38);
    this.lampGlow.opacity = glow * 0.75;
    this.flakes.material.opacity = 0.25 + a.snow * 0.6;
  }

  /** Lights up exactly these houses. */
  relight(home: ReadonlySet<string>): void {
    this.lit.clear();
    for (const id of home) this.lit.set(id, 1);
    for (const id of this.paneOf.keys()) this.windows(id, home.has(id));
    this.garlands.forEach(({ house, x, y, z }, i) => this.bulbs.setMatrixAt(i, home.has(house) ? place.makeTranslation(x, y, z) : place.makeScale(0, 0, 0)));
    this.bulbs.instanceMatrix.needsUpdate = true;
  }
  private windows(id: string, bright: boolean): void {
    const [from, to] = this.paneOf.get(id)!;
    const paints = this.paneMesh.geometry.getAttribute('color') as BufferAttribute;
    const colour = new Color();
    for (let i = from; i < to; i++) {
      // Six sides of two triangles to a window. Most people are asleep.
      const n = Math.floor(i / 36);
      colour.set(bright ? (n % 3 ? '#ffe08a' : '#ffd06a') : chance(n, 12) < 0.3 ? '#d99a52' : '#4a4468');
      paints.setXYZ(i, colour.r, colour.g, colour.b);
    }
    paints.needsUpdate = true;
  }
  /** Fairy lights go on, one after another. */
  delivered(id: string, at: Spot): void {
    if (this.paneOf.has(id)) {
      this.lit.set(id, 0);
      this.windows(id, true);
    }
    const colours = ['#ff5a4c', '#ffd257', '#66d2ff', '#86e28c', '#ff9ad0'];
    for (let i = 0; i < 34; i++) {
      const a = i * 2.4;
      this.throw(at, [Math.cos(a) * (3 + (i % 5) * 1.5), 12 + (i % 7) * 2, Math.sin(a) * (3 + (i % 5) * 1.5)], colours[i % 5]!, 1.5, 0.85);
    }
  }
  /** Snow, or whatever it was. */
  burst(at: Spot, colour = '#ffffff', many = 22): void {
    for (let i = 0; i < many; i++) this.throw(at, [Math.cos(i * 2.4) * (4 + (i % 4) * 2), 3 + (i % 6) * 2.2, Math.sin(i * 2.4) * (4 + (i % 4) * 2)], colour, 0.9 + (i % 3) * 0.2, 1.3);
  }
  private throw(at: Spot, way: readonly [number, number, number], colour: string, long: number, size: number): void {
    const one = this.puff[this.nextPuff]!;
    one.at.set(at.x, at.y, at.z);
    one.way.set(...way);
    Object.assign(one, { age: 0, long, size });
    this.puffs.setColorAt(this.nextPuff, new Color(colour));
    this.puffs.instanceColor!.needsUpdate = true;
    this.nextPuff = (this.nextPuff + 1) % PUFFS;
  }

  /** Where a place in the world is on the screen, and whether it is in front. */
  onScreen({ x, y, z }: Spot): { x: number; y: number; ahead: boolean } {
    const at = new Vector3(x, y, z).applyMatrix4(this.camera.matrixWorldInverse);
    const ahead = at.z < -1;
    at.applyMatrix4(this.camera.projectionMatrix);
    return { x: ((at.x + 1) / 2) * this.canvas.clientWidth, y: ((1 - at.y) / 2) * this.canvas.clientHeight, ahead };
  }

  /** Straight behind, with no swing. */
  behind(drive: Drive): void {
    this.chase(drive, 1e3);
  }
  private chase(drive: Drive, dt: number): void {
    const { camera, look } = this;
    const tall = this.camera.aspect < 0.8;
    const fx = Math.sin(drive.heading);
    const fz = -Math.cos(drive.heading);
    const back = (tall ? 21 : 16.5) + drive.speed * 0.05;
    const up = (tall ? 7.5 : 5.6) - drive.pitch * 7;
    const want = new Vector3(drive.x - fx * back, drive.y + up, drive.z - fz * back);
    // Under a deck there is no room to look down from.
    for (let i = 0; i < 6 && under(want.x, want.y + 1, want.z) !== undefined; i++) want.y -= 0.9;
    want.y = Math.max(want.y, surface(want.x, want.z) + 1.6);
    camera.position.lerp(want, 1 - Math.exp(-dt * 7));
    if (camera.position.distanceTo(want) > 30) camera.position.copy(want);
    look.lerp(want.set(drive.x + fx * 14, drive.y + 1.4 + drive.pitch * 9, drive.z + fz * 14), 1 - Math.exp(-dt * 11));
    camera.up.set(0, 1, 0);
    if (!this.still) camera.up.applyAxisAngle(new Vector3(fx, 0, fz), drive.roll * 0.22);
    camera.lookAt(look);
    const wide = (tall ? 74 : 58) + (this.still ? 0 : clamp((drive.speed - 32) / 24, 0, 1) * 13);
    if (Math.abs(wide - camera.fov) > 0.05) {
      camera.fov = mix(camera.fov, wide, 1 - Math.exp(-dt * 3));
      camera.updateProjectionMatrix();
    }
  }
  /** Round the sleigh, slowly, for the front page. */
  private pose(drive: Drive, aside: number): void {
    const { camera } = this;
    const a = this.still ? 0.55 : 0.55 + Math.sin(this.time * 0.12) * 0.5;
    const tall = camera.aspect < 0.8;
    const far = tall ? 25 : 14.5;
    const facing = drive.heading;
    camera.position.set(drive.x + Math.sin(facing + a) * far, drive.y + 3.4, drive.z + Math.cos(facing + a) * far);
    camera.up.set(0, 1, 0);
    camera.lookAt(drive.x + Math.sin(facing) * 2.5, drive.y + (tall ? -5 : 1.6), drive.z - Math.cos(facing) * 2.5);
    // Leave room for the words.
    const { clientWidth: w, clientHeight: h } = this.canvas;
    camera.fov = 52;
    if (aside && !tall) camera.setViewOffset(w, h, -w * aside, 0, w, h);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }

  draw(drive: Drive, trainFrom: number, dt: number, title = false, aside = 0): void {
    this.time += dt;
    const { time } = this;
    const { group, team, you, brenda } = this.rig;
    const parked = title || drive.parked > 0;
    if (title) this.pose(drive, aside);
    else {
      if (this.camera.view?.enabled) this.camera.clearViewOffset();
      this.chase(drive, dt);
    }
    this.camera.updateMatrixWorld();

    group.position.set(drive.x, drive.y - 1, drive.z);
    group.rotation.set(drive.pitch, -drive.heading, -drive.roll, 'YXZ');
    if (!parked) this.gallop += dt * (4 + drive.speed * 0.2);
    team.forEach((one, i) => {
      const beat = this.gallop + i * 0.9;
      const go = parked ? 0 : 1;
      one.group.position.y = -0.05 + go * Math.abs(Math.sin(beat)) * 0.32;
      one.group.rotation.x = go * Math.sin(beat * 2) * 0.05;
      one.legs.forEach((leg, n) => (leg.rotation.x = go * Math.sin(beat * 2 + (n < 2 ? 0 : 2.2) + (n % 2) * 0.5) * 0.85));
      one.head.rotation.x = parked ? Math.max(0, Math.sin(time * 0.7 + i * 2)) * -0.3 : Math.sin(beat * 2 + 1) * 0.09;
      one.head.rotation.y = parked ? Math.sin(time * 0.4 + i * 3) * 0.35 : -drive.roll * 0.5;
    });
    // One of them is enjoying this more than the other.
    you.rotation.z = -drive.roll * 0.25;
    brenda.rotation.z = drive.roll * 0.45 + (this.still ? 0 : Math.sin(time * 9) * 0.02 * (drive.speed / 32));
    brenda.rotation.y = parked ? 0.5 : 0;

    const floor = Math.max(surface(drive.x, drive.z), 0);
    let top = floor;
    for (let y = drive.y; y > floor; y -= 1.5)
      if (under(drive.x, y, drive.z)) {
        top = y + 0.8;
        break;
      }
    this.blob.position.set(drive.x, top + 0.35, drive.z);
    this.blob.rotation.y = -drive.heading;
    const near = clamp(1 - (drive.y - top) / 90, 0.25, 1);
    this.blob.scale.setScalar(1.7 - near * 0.6);
    (this.blob.material as MeshBasicMaterial).opacity = near * 0.62;

    this.steps(drive, title);
    this.movers(drive.time, trainFrom);
    this.weather(drive, dt, parked);

    // Garlands light along the eaves.
    let changed = false;
    for (const [id, how] of this.lit) if (how < 1) {
      const next = Math.min(1, how + dt * 0.8);
      this.lit.set(id, next);
      changed = true;
      const mine = this.garlands.map((bulb, i) => ({ bulb, i })).filter(({ bulb }) => bulb.house === id);
      mine.forEach(({ bulb, i }, n) => {
        const size = clamp((next - n / mine.length) * 6, 0, 1);
        this.bulbs.setMatrixAt(i, place.makeScale(size, size, size).setPosition(bulb.x, bulb.y, bulb.z));
      });
    }
    if (changed) this.bulbs.instanceMatrix.needsUpdate = true;

    this.dome.position.copy(this.camera.position);
    this.sky.uniforms.time!.value = time;
    this.renderer.render(this.scene, this.camera);
  }

  private steps(drive: Drive, title: boolean): void {
    const step = title ? undefined : drive.step;
    this.wreaths.forEach((one, i) => {
      const gate = step?.kind === 'gates' ? step.gates[drive.gate + i] : undefined;
      one.visible = gate !== undefined;
      if (!gate) return;
      one.position.set(gate.x, gate.y, gate.z);
      one.rotation.y = -gate.heading;
      const material = one.material as MeshLambertMaterial;
      material.opacity = i === 0 ? 1 : 0.6 - i * 0.13;
      material.emissiveIntensity = i === 0 ? 0.42 + Math.sin(this.time * 5) * 0.16 : 0.1;
      one.scale.setScalar(i === 0 && !this.still ? 1 + Math.sin(this.time * 5) * 0.025 : 1);
    });
    let beam = 0;
    const shaft = ({ x, y, z }: Spot, wide = 1): void => {
      const far = Math.hypot(x - drive.x, z - drive.z);
      const size = wide * clamp(far / 130, 0.6, 2.4);
      this.beams.setMatrixAt(beam++, place.compose(new Vector3(x, y, z), spin.identity(), new Vector3(size, 1, size)));
    };
    if (step?.kind === 'drops') {
      // With the whole valley to do, only what is near gets one.
      const near = drive.wanted.length > 12 ? 260 : Infinity;
      for (const target of drive.wanted) {
        const at = target.at(drive.time);
        if (Math.hypot(at.x - drive.x, at.z - drive.z) < near) shaft(at);
      }
    }
    if (step?.kind === 'park' && !drive.pad) shaft(step.pad, 3.4);
    this.beams.count = beam;
    this.beams.instanceMatrix.needsUpdate = true;

    this.ring.visible = step?.kind === 'drops';
    if (this.ring.visible) {
      const aim = drive.aim();
      this.ring.position.set(aim.x, aim.y + 0.5, aim.z);
      this.ring.material.color.set(aim.target ? '#ffd23c' : '#ffffff');
      this.ring.material.opacity = aim.target ? 1 : 0.6;
      this.ring.scale.setScalar(aim.target ? 1.5 + Math.sin(this.time * 14) * 0.15 : 1.1);
    }

    for (const [id, mesh] of this.parcels)
      if (!drive.parcels.some((one) => one.id === id)) {
        mesh.removeFromParent();
        mesh.geometry.dispose();
        this.parcels.delete(id);
      }
    for (const { id, x, y, z } of drive.parcels) {
      let mesh = this.parcels.get(id);
      if (!mesh) {
        mesh = parcel(id);
        this.parcels.set(id, mesh);
        this.scene.add(mesh);
      }
      mesh.position.set(x, y, z);
      mesh.rotation.set(this.time * 3 + id, this.time * 2, 0);
    }
  }
  /** Parcels from an earlier drive. */
  clear(): void {
    for (const mesh of this.parcels.values()) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
    }
    this.parcels.clear();
  }

  private movers(at: number, trainFrom: number): void {
    const engineOn = engineAt(at, trainFrom);
    this.train.children.forEach((car, i) => {
      const { x, z, heading } = along(engineOn - (i ? TRUCKS[i - 1]! : 0));
      car.position.set(x, RAILS + 0.1, z);
      car.rotation.y = -heading;
    });
    if (Math.floor(at * 4) !== Math.floor(this.trail)) {
      const { x, z, heading } = along(engineOn);
      this.throw({ x: x + Math.sin(heading) * 3.6, y: RAILS + 7.5, z: z - Math.cos(heading) * 3.6 }, [0, 7, 0], '#d9d4e6', 2.4, 2.6);
    }
    this.trail = at * 4;
    this.boats.forEach((one, n) => {
      const { x, z, heading } = boatAt(n, at);
      one.position.set(x, Math.sin(at * 1.3 + n) * 0.3, z);
      one.rotation.set(Math.sin(at * 1.1 + n) * 0.04, -heading, Math.sin(at * 0.9 + n * 2) * 0.05);
    });
    for (const [id, group] of this.sights) {
      const { x, y, z, heading } = WHERE[id](at);
      group.position.set(x, y, z);
      group.rotation.y = -heading;
      if (id === 'skaters')
        group.children.forEach((one, i) => {
          const a = at * 0.35 + i * 0.7;
          one.position.set(Math.sin(a) * 22, 0.3, Math.sin(a * 2) * 12);
          one.rotation.y = -Math.atan2(Math.cos(a) * 22, -Math.cos(a * 2) * 24);
        });
    }
  }

  private weather(drive: Drive, dt: number, parked: boolean): void {
    // The same box of snow goes everywhere with you.
    const { position: at } = this.camera;
    const flakes = this.flakes.geometry.getAttribute('position') as BufferAttribute;
    const wrap = (n: number, middle: number): number => n - Math.round((n - middle) / 120) * 120;
    for (let i = 0; i < flakes.count; i++) flakes.setXYZ(i, wrap(flakes.getX(i) + Math.sin(this.time + i) * dt * 1.4, at.x), wrap(flakes.getY(i) - dt * (4 + (i % 5)), at.y), wrap(flakes.getZ(i) + Math.cos(this.time * 0.8 + i) * dt * 1.4, at.z));
    flakes.needsUpdate = true;

    if (!parked && !this.still && Math.floor(this.time * 26) !== Math.floor((this.time - dt) * 26)) {
      const n = Math.floor(this.time * 26);
      const side = n % 2 ? 1.05 : -1.05;
      const spot = { x: drive.x + Math.cos(drive.heading) * side - Math.sin(drive.heading) * 2.6, y: drive.y - 0.9, z: drive.z + Math.sin(drive.heading) * side + Math.cos(drive.heading) * 2.6 };
      this.throw(spot, [0, drive.sledging ? 5 : 0.4, 0], drive.sledging ? '#ffffff' : n % 3 ? '#ffe9a8' : '#ffffff', drive.sledging ? 0.7 : 0.85, drive.sledging ? 1.6 : 0.5);
    }
    this.puff.forEach((one, i) => {
      if (one.age > one.long) return;
      one.age += dt;
      one.way.y -= dt * (one.long > 2 ? 1 : 14) * (one.way.y > 0.5 || one.size > 0.8 ? 1 : 0);
      one.at.addScaledVector(one.way, dt);
      const size = Math.max(0, one.size * (one.long > 2 ? 0.6 + one.age * 0.8 : 1) * (1 - (one.age / one.long) ** 2));
      this.puffs.setMatrixAt(i, place.makeScale(size, size, size).setPosition(one.at));
    });
    this.puffs.instanceMatrix.needsUpdate = true;
  }
  /** For the front page: parked on the L. */
  static readonly FRONT: Spot & { heading: number } = { x: SCHOOL.x, y: SCHOOL.floor + 1.25, z: SCHOOL.z, heading: 0.5 };
}
