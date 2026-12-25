/** The night, and everything going off in it. Every star's flight is worked out from how long it's been going, on the graphics card. */
import { flights, POTS, type Shell } from './shells';
import { paint, QUAY, WATER } from './town';

const MOVES = `
uniform vec2 uSize; uniform vec2 uAt; uniform float uBig, uAge, uPixel, uStill;
uniform vec3 uPots[10];
in vec3 aWay; in float aPot; in float aLuck;
out vec3 vTint; out float vSoft;
float hash(float n){ return fract(sin(n*91.7)*43758.5); }
void main(){
  float i = float(gl_VertexID);
  bool willow = aPot > 7.5 && aPot < 8.5;
  bool crackle = aPot > 8.5;
  bool glitter = aPot > 6.5 && aPot < 7.5;
  float life = (willow ? 3.9 : crackle ? 2.3 : 2.1) * (.85 + .3*aLuck);
  float gap = willow ? .075 : .03;
  float age = uAge - i*gap;
  float shown = age > 0. ? 1. : 0.;
  float t = max(age, 0.);
  float out1 = (1. - exp(-t*3.6)) * (1. + .045*t);
  vec3 p = aWay * out1;
  p.y -= (willow ? .075 : .05) * t*t;
  p.x += .012 * t*t;
  float near = 1. + .22*p.z;
  float left = 1. - smoothstep(life*.55, life, uAge);
  float tail = pow(1. - i/float(TRAIL), 1.7) * (i > 0. ? .5 : 1.);
  float bright = left * tail * shown;
  float size = i > 0. ? .8 : 1.15;
  vec3 tint = uPots[int(aPot + .5)];
  if (glitter && uStill < .5) bright *= .35 + 1.3*step(.55, hash(aLuck*77. + floor(uAge*17.)));
  if (crackle) {
    float pop = .75 + aLuck*1.05;
    if (uAge < pop) bright *= .3;
    else {
      float n = hash(aLuck*13. + i*3.1 + floor(uAge*26.));
      vec2 jump = vec2(hash(aLuck*31. + i*7.), hash(aLuck*57. + i*5.)) - .5;
      p.xy = aWay.xy * (1. - exp(-pop*3.6)) + vec2(.012, -.05)*uAge*uAge + jump*.34*min(1., (uAge - pop)*5.);
      bright = left * shown * step(.62, n) * 1.5;
      size = .9;
    }
  }
  tint = mix(tint, vec3(1.), .8*exp(-uAge*9.) + (i > 0. ? 0. : .22));
  vTint = tint * bright;
  vSoft = 0.;
  vec2 at = uAt + p.xy * near * uBig;
  gl_Position = vec4(at/uSize*2. - 1., 0., 1.);
  gl_PointSize = max(2.5*uPixel, uBig*.125*size*near);
}`;
const DOTS = `
uniform vec2 uSize;
in vec3 aSpot; in vec3 aTint;
out vec3 vTint; out float vSoft;
void main(){ vTint = aTint; vSoft = 1.; gl_Position = vec4(aSpot.xy/uSize*2. - 1., 0., 1.); gl_PointSize = aSpot.z; }`;
const SPOT = `
in vec3 vTint; in float vSoft; out vec4 oColour;
void main(){
  float d = length(gl_PointCoord - .5)*2.;
  float core = smoothstep(.34, .05, d);
  float halo = exp(-d*d*5.5) * smoothstep(1., .7, d);
  oColour = vec4(vTint * (core*1.35 + halo*.55), 1.);
}`;
const FLAT = `
in vec2 aCorner; out vec2 vAt;
void main(){ vAt = aCorner*.5 + .5; gl_Position = vec4(aCorner, 0., 1.); }`;
const NIGHT = `
uniform vec2 uSize; uniform float uTime, uWater, uQuay; uniform sampler2D uDay, uLit, uFire;
uniform vec4 uLights[8]; uniform vec3 uTints[8];
in vec2 vAt; out vec4 oColour;
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)))*43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
vec3 sky(vec2 at){
  float up = clamp((at.y - uWater)/(1. - uWater), 0., 1.);
  vec3 c = mix(vec3(.13,.27,.36), vec3(.02,.06,.15), pow(up, .6));
  c += vec3(.2,.1,.05)*exp(-up*8.);
  float cloud = noise(vec2(at.x*3.*uSize.x/uSize.y + uTime*.008, at.y*9.))*.6 + noise(vec2(at.x*7.*uSize.x/uSize.y + uTime*.013, at.y*21.))*.4;
  float haze = smoothstep(.42, .85, cloud);
  c += vec3(.018,.03,.045)*haze;
  vec2 px = at*uSize;
  for (int i = 0; i < 8; i++) { float d = length(px - uLights[i].xy)/uLights[i].z; c += uTints[i]*(.26*exp(-d*d*.5) + .17*haze*exp(-d*d*.14)); }
  vec2 cell = floor(px/uLights[7].w); float s = hash(cell);
  c += vec3(.7,.8,.9)*step(.9985, s)*(.35 + .65*hash(cell + 3.))*up*(1. - haze);
  return c;
}
vec3 land(vec2 at, vec4 day, vec3 lit, float near){
  vec2 px = at*uSize; vec3 light = vec3(.13,.17,.24);
  for (int i = 0; i < 8; i++) { float d = length((px - uLights[i].xy)*vec2(1., .75))/uLights[i].z; light += uTints[i]*near*1.5/(1. + d*d*.4); }
  return day.rgb*light + lit;
}
void main(){
  vec4 day = texture(uDay, vec2(vAt.x, 1. - vAt.y)); vec3 lit = texture(uLit, vec2(vAt.x, 1. - vAt.y)).rgb;
  vec3 c;
  if (vAt.y > uWater) c = sky(vAt);
  else {
    float deep = (uWater - vAt.y)/(uWater - uQuay);
    vec2 px = vAt*uSize/uSize.y;
    float wave = noise(vec2(px.x*16. + uTime*.35, px.y*130. - uTime*.7)) - .5 + (noise(vec2(px.x*38. - uTime*.5, px.y*260. + uTime)) - .5)*.6;
    vec2 back = vec2(vAt.x + wave*(.004 + .018*deep)*uSize.y/uSize.x, uWater + (uWater - vAt.y)*(1.25 + deep*2.3) + wave*.012);
    vec4 land0 = texture(uDay, vec2(back.x, 1. - back.y)); vec3 lit0 = texture(uLit, vec2(back.x, 1. - back.y)).rgb;
    c = mix(sky(back), land(back, land0, lit0*.8, .5), land0.a)*vec3(.5,.62,.66);
    c += texture(uFire, vec2(back.x + wave*.02*deep, min(.998, back.y))).rgb*(.55 - .15*deep);
    c += vec3(.02,.035,.04)*smoothstep(.2, .5, wave);
  }
  oColour = vec4(mix(c, land(vAt, day, lit, vAt.y < uQuay + .05 ? .62 : .8), day.a), 1.);
}`;
const LAY = `
uniform sampler2D uFire; in vec2 vAt; out vec4 oColour;
void main(){ oColour = vec4(texture(uFire, vAt).rgb, 1.); }`;

const hex = (colour: string): [number, number, number] => [1, 3, 5].map((at) => (parseInt(colour.slice(at, at + 2), 16) / 255) ** 1.5) as [number, number, number];
export const TINTS = POTS.map(({ colour }) => hex(colour));
export const RISE = 0.85;
export const LASTS = 4.6;
const DULLEST = 0.25;

interface Packed {
  readonly array: WebGLVertexArrayObject;
  readonly buffer: WebGLBuffer;
  readonly count: number;
  readonly tint: [number, number, number];
}
interface Launch {
  readonly x: number;
  readonly y: number;
  readonly from: number;
  readonly packed: Packed;
  readonly big: number;
  /** Seconds since it left the ground. It bursts at `rise`. */
  age: number;
  readonly rise: number;
  readonly onBurst: () => void;
  burst: boolean;
}

export class Sky {
  private readonly gl: WebGL2RenderingContext;
  private readonly programs: Record<'moves' | 'dots' | 'night' | 'lay', WebGLProgram>;
  private readonly spots = new Map<WebGLProgram, Map<string, WebGLUniformLocation | null>>();
  private readonly corners: WebGLVertexArrayObject;
  private readonly dots: { array: WebGLVertexArrayObject; buffer: WebGLBuffer };
  private readonly textures: { day: WebGLTexture; lit: WebGLTexture; fire: WebGLTexture };
  private readonly frame: WebGLFramebuffer;
  private readonly packed = new Map<string, Packed>();
  private up: Launch[] = [];
  private width = 1;
  private height = 1;
  private fire: [number, number] = [1, 1];
  private time = 0;
  private readonly trail: number;
  /** How sharply it's drawn, from 1 down. Slower machines get fewer dots, and keep up with the band. */
  private sharp = 1;
  private slow: number[] = [];
  /** Nothing moves: pictures come and go. */
  still = false;

  /** Throws when there's no WebGL. */
  constructor(private readonly canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('No WebGL');
    this.gl = gl;
    this.trail = 13;
    this.programs = { moves: this.program(`#define TRAIL ${this.trail}\n${MOVES}`, SPOT), dots: this.program(DOTS, SPOT), night: this.program(FLAT, NIGHT), lay: this.program(FLAT, LAY) };
    this.corners = gl.createVertexArray();
    gl.bindVertexArray(this.corners);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const array = gl.createVertexArray();
    const buffer = gl.createBuffer();
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    for (const [at, offset] of [[0, 0], [1, 12]] as const) {
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, 3, gl.FLOAT, false, 24, offset);
    }
    this.dots = { array, buffer };
    const texture = (): WebGLTexture => {
      const made = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, made);
      for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, key, value);
      return made;
    };
    this.textures = { day: texture(), lit: texture(), fire: texture() };
    this.frame = gl.createFramebuffer();
    this.fit();
  }

  private program(vertex: string, fragment: string): WebGLProgram {
    const { gl } = this;
    const made = gl.createProgram();
    for (const [kind, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(kind)!;
      gl.shaderSource(shader, `#version 300 es\nprecision highp float;\n${source}`);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(shader) ?? 'A shader is broken');
      gl.attachShader(made, shader);
    }
    ['aWay', 'aPot', 'aLuck'].forEach((name, i) => gl.bindAttribLocation(made, i, name));
    if (vertex === DOTS) ['aSpot', 'aTint'].forEach((name, i) => gl.bindAttribLocation(made, i, name));
    if (vertex === FLAT) gl.bindAttribLocation(made, 0, 'aCorner');
    gl.linkProgram(made);
    return made;
  }
  private at(program: WebGLProgram, name: string): WebGLUniformLocation | null {
    let known = this.spots.get(program);
    if (!known) this.spots.set(program, (known = new Map<string, WebGLUniformLocation | null>()));
    if (!known.has(name)) known.set(name, this.gl.getUniformLocation(program, name));
    return known.get(name)!;
  }

  /** Paints the town again, to fit. */
  fit(): void {
    const { gl, canvas } = this;
    const ratio = Math.min(devicePixelRatio || 1, 2) * this.sharp;
    const [width, height] = [Math.max(1, Math.round(canvas.clientWidth * ratio)), Math.max(1, Math.round(canvas.clientHeight * ratio))];
    if (width === this.width && height === this.height) return;
    [this.width, this.height] = [canvas.width, canvas.height] = [width, height];
    const { day, lit } = paint(width, height);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.bindTexture(gl.TEXTURE_2D, this.textures.day);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, day);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.bindTexture(gl.TEXTURE_2D, this.textures.lit);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, lit);
    // What the water shows doesn't need to be sharp.
    this.fire = [Math.ceil(width / 3), Math.ceil(height / 3)];
    gl.bindTexture(gl.TEXTURE_2D, this.textures.fire);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, ...this.fire, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.textures.fire, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  /** Told how long each frame took, and draws fewer dots once a few running have been too long. */
  keepUp(seconds: number): void {
    if (seconds < 0.045) this.slow = [];
    else this.slow.push(seconds);
    if (this.slow.length < 4 || this.sharp <= DULLEST) return;
    // A single hiccup among them shouldn't count for much.
    const usual = this.slow.sort((a, b) => a - b)[1]!;
    this.slow = [];
    this.sharp = Math.max(DULLEST, this.sharp * Math.min(0.8, Math.sqrt(0.025 / usual)));
    this.fit();
  }

  /** The height that 0 and 1 in a show stand for, as parts of the canvas from the top. */
  static readonly LOW = WATER - 0.2;
  static readonly HIGH = 0.13;

  private pack(shell: Shell): Packed {
    const key = `${shell.round}${shell.stars.join('')}`;
    const known = this.packed.get(key);
    if (known) return known;
    const { gl } = this;
    const data = flights(shell);
    const array = gl.createVertexArray();
    const buffer = gl.createBuffer();
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    ([[0, 3, 0], [1, 1, 12], [2, 1, 16]] as const).forEach(([at, many, offset]) => {
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, many, gl.FLOAT, false, 20, offset);
      gl.vertexAttribDivisor(at, 1);
    });
    const tint: [number, number, number] = [0, 0, 0];
    const lit = shell.stars.filter(Boolean);
    for (const pot of lit) TINTS[pot]!.forEach((part, i) => (tint[i]! += part / lit.length));
    const made = { array, buffer, count: data.length / 5, tint };
    this.packed.set(key, made);
    // Every change on the bench makes a new one, so the old ones go.
    if (this.packed.size > 40) {
      const [first, old] = this.packed.entries().next().value!;
      if (!this.up.some(({ packed }) => packed === old)) {
        this.packed.delete(first);
        gl.deleteBuffer(old.buffer);
        gl.deleteVertexArray(old.array);
      }
    }
    return made;
  }

  launch(shell: Shell, x: number, y: number, rise = RISE, onBurst: () => void = () => undefined): void {
    if (this.up.length > 40) this.up.shift();
    const room = Math.min(this.height * 0.2, this.width * 0.27);
    this.up.push({ x, y, from: x * 0.6 + 0.2, packed: this.pack(shell), big: room * [0.52, 0.78, 1.08][shell.size]!, age: 0, rise, onBurst, burst: false });
  }
  clear(): void {
    this.up = [];
  }
  get busy(): boolean {
    return this.up.length > 0;
  }

  draw(seconds: number): void {
    const { gl, width, height } = this;
    if (gl.isContextLost()) return;
    this.time += seconds;
    for (const each of this.up) {
      each.age += seconds;
      if (!each.burst && each.age >= each.rise) {
        each.burst = true;
        each.onBurst();
      }
    }
    this.up = this.up.filter(({ age, rise }) => age < rise + LASTS);
    const spot = (x: number, y: number): [number, number] => [x * width, height * (1 - (Sky.LOW + (Sky.HIGH - Sky.LOW) * y))];

    const draw = (scale: number): void => {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      const { moves, dots } = this.programs;
      gl.useProgram(moves);
      gl.uniform2f(this.at(moves, 'uSize'), width * scale, height * scale);
      gl.uniform1f(this.at(moves, 'uPixel'), Math.max(0.6, height / 800) * scale);
      gl.uniform1f(this.at(moves, 'uStill'), this.still ? 1 : 0);
      gl.uniform3fv(this.at(moves, 'uPots'), TINTS.flat());
      for (const { x, y, packed, big, age, rise, burst } of this.up) {
        if (!burst || !packed.count) continue;
        const [px, py] = spot(x, y);
        gl.uniform2f(this.at(moves, 'uAt'), px * scale, py * scale);
        gl.uniform1f(this.at(moves, 'uBig'), big * scale);
        gl.uniform1f(this.at(moves, 'uAge'), this.still ? Math.max(0.75, Math.min(2.4, (age - rise) * 0.8 + 0.6)) : age - rise);
        gl.bindVertexArray(packed.array);
        gl.drawArraysInstanced(gl.POINTS, 0, this.still ? 2 : this.trail, packed.count);
      }
      const rising: number[] = [];
      if (!this.still) {
        for (const { x, y, from, age, rise } of this.up) {
          for (let i = 0; i < 16; i++) {
            const part = Math.min(1, (age - i * 0.022) / rise);
            if (part <= 0 || age > rise + i * 0.022) continue;
            const eased = 1 - (1 - part) ** 1.8;
            const [px, py] = spot(x, y);
            const wobble = Math.sin(part * 19 + x * 40) * 2 * (height / 800);
            const bright = (1 - i / 16) ** 1.6 * 0.8;
            rising.push((from * width + (px - from * width) * eased + wobble) * scale, (height * (1 - WATER) + (py - height * (1 - WATER)) * eased) * scale, (i ? 7 : 13) * (height / 800) * scale + 1, bright, bright * 0.75, bright * 0.4);
          }
        }
      }
      if (rising.length) {
        gl.useProgram(dots);
        gl.uniform2f(this.at(dots, 'uSize'), width * scale, height * scale);
        gl.bindVertexArray(this.dots.array);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.dots.buffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(rising), gl.DYNAMIC_DRAW);
        gl.drawArrays(gl.POINTS, 0, rising.length / 6);
      }
      gl.disable(gl.BLEND);
    };

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.frame);
    gl.viewport(0, 0, ...this.fire);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    draw(this.fire[0] / width);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, width, height);
    const { night } = this.programs;
    gl.useProgram(night);
    gl.uniform2f(this.at(night, 'uSize'), width, height);
    gl.uniform1f(this.at(night, 'uTime'), this.still ? 0 : this.time);
    gl.uniform1f(this.at(night, 'uWater'), 1 - WATER);
    gl.uniform1f(this.at(night, 'uQuay'), 1 - QUAY);
    const lights = new Float32Array(32).fill(1);
    const tints = new Float32Array(24);
    lights[31] = Math.max(1, Math.round(height / 700));
    // The brightest few light the town. It comes up gently, never as a flash.
    const glowing = this.up
      .filter(({ burst, packed }) => burst && packed.count)
      .map((each) => {
        const age = each.age - each.rise;
        return { ...each, glow: Math.min(1, age / 0.16) * Math.exp(-age * 1.15) * (each.big / height) * 5.2 };
      })
      .sort((a, b) => b.glow - a.glow)
      .slice(0, 7);
    const sum = glowing.reduce((all, { glow }) => all + glow, 0);
    glowing.forEach(({ x, y, big, glow, packed }, i) => {
      lights.set([...spot(x, y), big * 1.5], i * 4);
      tints.set(packed.tint.map((part) => (part * glow * (this.still ? 0.6 : 1)) / Math.max(1, sum * 0.6)), i * 3);
    });
    gl.uniform4fv(this.at(night, 'uLights'), lights);
    gl.uniform3fv(this.at(night, 'uTints'), tints);
    (['day', 'lit', 'fire'] as const).forEach((name, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, this.textures[name]);
      gl.uniform1i(this.at(night, `u${name[0]!.toUpperCase()}${name.slice(1)}`), i);
    });
    gl.activeTexture(gl.TEXTURE0);
    gl.bindVertexArray(this.corners);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // Nothing goes off in front of the crowd.
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(0, Math.round(height * (1 - WATER)), width, height);
    draw(1);
    gl.disable(gl.SCISSOR_TEST);
  }
}
