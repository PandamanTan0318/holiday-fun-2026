import {
  AmbientLight, BufferAttribute, BufferGeometry, CanvasTexture, Color, DirectionalLight, LinearFilter, Mesh, MeshBasicMaterial, MeshStandardMaterial, NoToneMapping, OrthographicCamera,
  PerspectiveCamera, PlaneGeometry, PMREMGenerator, PointLight, Quaternion, Scene, ShaderMaterial, SphereGeometry, Vector2, Vector4, WebGLRenderer, WebGLRenderTarget, type Texture,
} from 'three';
import type { Skin } from './lump';
import { paintGlow, paintWall } from './paint';

/** Where things are, in CSS pixels from the top left. */
export interface Plan {
  readonly width: number;
  readonly height: number;
  readonly shadow: { readonly x: number; readonly y: number; readonly size: number };
  readonly lump: { readonly x: number; readonly y: number; readonly size: number };
  readonly bucket: { readonly x: number; readonly y: number; readonly size: number };
  readonly candle: { readonly x: number; readonly y: number; readonly size: number };
  readonly window: { readonly x: number; readonly y: number; readonly wide: number; readonly high: number };
}

export function planFor(width: number, height: number): Plan {
  if (width > height * 1.05) {
    const size = Math.min(height * 0.37, width * 0.22);
    const lump = { x: width * 0.24, y: height * 0.42, size: size * 0.66 };
    const bucket = Math.min(height * 0.2, 150);
    return {
      width, height, lump,
      shadow: { x: width * 0.65, y: height * 0.45, size },
      bucket: { x: lump.x, y: height, size: bucket },
      candle: { x: width * 0.445, y: height, size: bucket * 0.95 },
      window: { x: lump.x, y: height * 0.4, wide: size * 1.75, high: size * 1.95 },
    };
  }
  const size = Math.min(width * 0.31, height * 0.19);
  const lump = { x: width * 0.42, y: height * 0.7, size: size * 0.72 };
  const bucket = Math.min(height * 0.13, 110);
  return {
    width, height, lump,
    shadow: { x: width / 2, y: Math.max(height * 0.29, 48 + size * 1.05), size },
    bucket: { x: lump.x, y: height, size: bucket },
    candle: { x: width * 0.86, y: height, size: bucket * 1.1 },
    window: { x: lump.x, y: height * 0.7, wide: size * 2, high: size * 1.8 },
  };
}

export interface Look {
  readonly turn: Quaternion;
  /** How molten it still is, from 1 to 0. */
  readonly heat: number;
  /** How far out of the bucket, from 0 to 1. */
  readonly risen: number;
  /** How strong its shadow is. */
  readonly shade: number;
  /** How close it is to being something, from 0 to 1. */
  readonly warmth: number;
  /** How sure we are, from 0 to 1. */
  readonly found: number;
  /** How much the flame is bothered just now, about -1 to 1. */
  readonly flicker: number;
  readonly seconds: number;
}

/** Half the width of the square that the shadow is drawn in, in lump sizes. The widest is under 2. */
const REACH = 2.1;

const WALL = /* glsl */ `
uniform sampler2D wall, glow, shadow;
uniform vec2 size;
uniform vec4 place;
uniform vec4 pane;
uniform float flicker, shade, found, warmth, seconds;
varying vec2 at;

float dark(vec2 p, float soft) {
  float sum = 0.0;
  for (int i = 0; i < 14; i++) {
    float r = sqrt((float(i) + 0.5) / 14.0) * soft;
    float a = float(i) * 2.39996;
    sum += texture2D(shadow, p + vec2(cos(a), sin(a)) * r).r;
  }
  return sum / 14.0;
}
float spin(float n) { return fract(sin(n * 91.17) * 4371.3); }

/** Somebody else’s fireworks, a long way off. */
vec3 burst(vec2 p) {
  vec3 light = vec3(0.0);
  for (int i = 0; i < 2; i++) {
    float clock = seconds / 5.2 + float(i) * 0.47;
    float n = floor(clock) + float(i) * 17.0;
    float age = fract(clock) * 2.4;
    if (age > 1.0 || spin(n + 3.0) < 0.35) continue;
    vec2 d = p - vec2((spin(n) - 0.5) * pane.z * 0.7, (spin(n + 1.0) * 0.32 + 0.08) * pane.w);
    d.y += age * age * pane.w * 0.05;
    float ways = 9.0 + floor(spin(n + 2.0) * 5.0);
    float turn = atan(d.y, d.x) / 6.28318 * ways;
    vec2 q = vec2(length(d), (fract(turn) - 0.5) * 6.28318 / ways * length(d));
    float reach = pane.z * 0.17 * (1.0 - pow(1.0 - age, 3.0));
    float spark = smoothstep(pane.z * 0.014, 0.0, length(q - vec2(reach, 0.0))) + 0.4 * smoothstep(pane.z * 0.01, 0.0, length(q - vec2(reach * 0.62, 0.0)));
    vec3 hue = 0.55 + 0.45 * cos(6.28318 * (spin(n + 5.0) + vec3(0.0, 0.33, 0.67)));
    light += hue * spark * (1.0 - age) * 1.6;
  }
  return light;
}

void main() {
  vec2 px = vec2(at.x * size.x, (1.0 - at.y) * size.y);
  vec3 paint = pow(texture2D(wall, at).rgb, vec3(2.2));
  vec4 lit = texture2D(glow, at);
  // The flame leans, and the shadow leans the other way.
  vec2 from = (px - place.xy) / place.z;
  from.x += flicker * 0.02 * (from.y + 1.2);
  vec2 uv = vec2(from.x, -from.y) * (1.0 - flicker * 0.008) / (${REACH.toFixed(1)} * 2.0) + 0.5;
  float soft = mix(0.013, 0.004, max(warmth * 0.7, found));
  float close = 0.0;
  float wide = 0.0;
  // Most of the wall has no shadow near it, and looking is slow.
  if (shade > 0.0 && lit.a < 1.0 && abs(uv.x - 0.5) < 0.5 && abs(uv.y - 0.5) < 0.5) {
    close = dark(uv, soft) * shade;
    wide = dark(uv, soft * 4.5) * shade;
  }
  float s = max(close * 0.95, wide * 0.6);
  float far = length((px - place.xy) / (place.z * vec2(2.05, 1.75)));
  float light = 1.55 / (1.0 + far * far * 1.7) * (1.0 + flicker * 0.07);
  vec3 warm = vec3(1.0, 0.71, 0.4) * light * (1.0 - s * 0.93);
  vec3 cold = vec3(0.055, 0.08, 0.14);
  vec3 colour = paint * (warm + cold);
  colour += vec3(1.0, 0.62, 0.2) * found * (1.0 - close) * wide * 0.75;
  vec2 inPane = px - pane.xy;
  if (lit.a > 0.0) colour = mix(colour, lit.rgb * lit.rgb + burst(vec2(inPane.x, -inPane.y)) * lit.a, lit.a);
  gl_FragColor = vec4(pow(clamp(colour, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0);
}`;

export class Room {
  plan: Plan = planFor(800, 500);
  private readonly renderer: WebGLRenderer;
  private readonly room = new Scene();
  private readonly dark = new Scene();
  private readonly eye = new PerspectiveCamera();
  private readonly light = new OrthographicCamera(-REACH, REACH, REACH, -REACH, -4, 4);
  private readonly shadow = new WebGLRenderTarget(512, 512, { samples: 4, depthBuffer: false });
  private readonly tin = new MeshStandardMaterial({ color: 0xd9dde2, metalness: 1, roughness: 0.27, emissive: new Color(1, 0.32, 0.04), emissiveIntensity: 0 });
  private readonly lump = new Mesh(new BufferGeometry(), this.tin);
  private readonly shape = new Mesh(this.lump.geometry, new MeshBasicMaterial({ color: 0xffffff }));
  private readonly wall: ShaderMaterial;
  private readonly back: Mesh;
  private readonly candle = new PointLight(0xffc68c, 1, 0, 0);
  private readonly textures: Texture[] = [];

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false });
    this.renderer.toneMapping = NoToneMapping;
    this.renderer.autoClear = false;
    this.shadow.texture.minFilter = LinearFilter;
    this.wall = new ShaderMaterial({
      uniforms: {
        wall: { value: null }, glow: { value: null }, shadow: { value: this.shadow.texture }, size: { value: new Vector2() }, place: { value: new Vector4() }, pane: { value: new Vector4() },
        flicker: { value: 0 }, shade: { value: 0 }, found: { value: 0 }, warmth: { value: 0 }, seconds: { value: 0 },
      },
      vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }',
      fragmentShader: WALL,
      depthWrite: false,
      depthTest: false,
    });
    this.back = new Mesh(new PlaneGeometry(2, 2), this.wall);
    this.back.frustumCulled = false;
    this.back.renderOrder = -1;
    this.dark.add(this.shape);
    const blue = new DirectionalLight(0x86b6ff, 2.2);
    blue.position.set(-2, 2.5, -1.6);
    const front = new DirectionalLight(0xffdcb8, 1.1);
    front.position.set(1.5, -0.4, 2.5);
    this.room.add(this.back, this.lump, this.candle, blue, front, new AmbientLight(0x304060, 0.4));
    this.room.environment = this.surroundings();
    // Three puts everything back but the reflections, which it made itself.
    canvas.addEventListener('webglcontextrestored', () => {
      this.room.environment?.dispose();
      this.room.environment = this.surroundings();
    });
  }

  /** What the tin reflects: a dark room, a candle, and a blue window. */
  private surroundings(): Texture {
    const scene = new Scene();
    const ball = new SphereGeometry(1, 16, 12);
    const thing = (colour: Color, x: number, y: number, z: number, size: number, tall = size): void => {
      const mesh = new Mesh(ball, new MeshBasicMaterial({ color: colour }));
      mesh.position.set(x, y, z);
      mesh.scale.set(size, tall, size);
      scene.add(mesh);
    };
    scene.background = new Color(0.05, 0.06, 0.085);
    thing(new Color(8, 5.4, 3), 3.4, -1.2, 4.2, 0.9, 1.5);
    thing(new Color(1, 0.72, 0.5), 4.5, 1.5, -2.5, 2.6);
    thing(new Color(0.8, 1.7, 3.4), -4.4, 2.2, -1.8, 1.7, 2.1);
    thing(new Color(0.95, 1.05, 1.2), -1, 5.4, 2.4, 1.9);
    thing(new Color(0.3, 0.17, 0.1), 0, -5.5, 0, 3.4, 1.4);
    const pmrem = new PMREMGenerator(this.renderer);
    const { texture } = pmrem.fromScene(scene, 0.03);
    pmrem.dispose();
    return texture;
  }

  size(width: number, height: number, sharp: number): void {
    const plan = (this.plan = planFor(width, height));
    this.renderer.setPixelRatio(sharp);
    this.renderer.setSize(width, height, false);
    this.eye.aspect = width / height;
    const far = height * 3.2;
    this.eye.fov = (Math.atan(height / 2 / far) * 360) / Math.PI;
    this.eye.near = far * 0.4;
    this.eye.far = far * 2;
    this.eye.position.z = far;
    this.eye.updateProjectionMatrix();
    for (const old of this.textures.splice(0)) old.dispose();
    const [wall, glow] = [paintWall, paintGlow].map((paint) => {
      const texture = new CanvasTexture(paint(plan, sharp));
      texture.colorSpace = '';
      texture.generateMipmaps = false;
      texture.minFilter = LinearFilter;
      this.textures.push(texture);
      return texture;
    });
    const to = this.wall.uniforms;
    to.wall!.value = wall;
    to.glow!.value = glow;
    (to.size!.value as Vector2).set(width, height);
    (to.place!.value as Vector4).set(plan.shadow.x, plan.shadow.y, plan.shadow.size, 0);
    (to.pane!.value as Vector4).set(plan.window.x, plan.window.y, plan.window.wide, plan.window.high);
  }

  load({ position, normal, index }: Skin): void {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(position, 3));
    geometry.setAttribute('normal', new BufferAttribute(normal, 3));
    geometry.setIndex(new BufferAttribute(index, 1));
    this.lump.geometry.dispose();
    this.lump.geometry = this.shape.geometry = geometry;
  }

  draw({ turn, heat, risen, shade, warmth, found, flicker, seconds }: Look): void {
    const { width, height, lump, bucket } = this.plan;
    const to = this.wall.uniforms;
    to.flicker!.value = flicker;
    to.shade!.value = shade;
    to.warmth!.value = warmth;
    to.found!.value = found;
    to.seconds!.value = seconds;
    this.shape.quaternion.copy(turn);
    this.renderer.setRenderTarget(this.shadow);
    this.renderer.setClearColor(0x000000);
    this.renderer.clear();
    this.renderer.render(this.dark, this.light);
    this.renderer.setRenderTarget(null);
    this.lump.visible = risen > 0;
    const out = 1 - (1 - risen) ** 3;
    const from = bucket.y - bucket.size * 0.5;
    const y = from + (lump.y - from) * out;
    this.lump.quaternion.copy(turn);
    this.lump.scale.setScalar(lump.size * (0.35 + 0.65 * out));
    this.lump.position.set(lump.x - width / 2, height / 2 - y, 0);
    this.candle.position.set(this.plan.candle.x - width / 2, height * -0.2, height * 0.8);
    this.candle.intensity = 1.6 * (1 + flicker * 0.18);
    this.tin.emissiveIntensity = heat * 1.5;
    this.renderer.clear();
    this.renderer.render(this.room, this.eye);
  }
}
