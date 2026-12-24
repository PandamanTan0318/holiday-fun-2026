import { LAND } from './land';
import { along, type Night, point, type Point } from './night';
import type { Place } from './places';
import { drawStork } from './stork';

/** The world, half lit, with the stork flying round it. The ball is drawn by the graphics card, and everything on it in a canvas on top. */

const rad = Math.PI / 180;
const CORNERS = `attribute vec2 at; varying vec2 v; void main() { v = at; gl_Position = vec4(at, 0.0, 1.0); }`;
const BALL = `
precision highp float;
varying vec2 v;
uniform vec2 size;
uniform vec2 middle;
uniform float radius;
uniform vec3 east, north, out_;
uniform vec3 sun;
uniform float sunLon;
uniform sampler2D land;

float landAt(vec2 uv) {
  vec2 s = vec2(0.6 / 1024.0, 0.6 / 512.0);
  return (texture2D(land, uv).r * 2.0 + texture2D(land, uv + vec2(s.x, 0.0)).r + texture2D(land, uv - vec2(s.x, 0.0)).r
    + texture2D(land, uv + vec2(0.0, s.y)).r + texture2D(land, uv - vec2(0.0, s.y)).r) / 6.0;
}

void main() {
  vec2 p = (vec2((v.x + 1.0) * 0.5 * size.x, (1.0 - v.y) * 0.5 * size.y) - middle) / radius;
  float d = length(p);
  float edge = 1.4 / radius;
  if (d > 1.0 + edge) {
    // Thin air.
    float air = smoothstep(1.13, 1.0, d);
    gl_FragColor = vec4(vec3(0.42, 0.56, 1.0) * air * air * 0.3, 0.0);
    return;
  }
  float z = sqrt(max(0.0, 1.0 - d * d));
  vec3 w = p.x * east - p.y * north + z * out_;
  float lat = asin(clamp(w.z, -1.0, 1.0));
  float lon = atan(w.y, w.x);
  vec2 uv = vec2(lon / 6.2831853 + 0.5, 0.5 - lat / 3.14159265);
  float soft = 0.05 + 0.25 * (1.0 - z);
  float ground = smoothstep(0.5 - soft, 0.5 + soft, landAt(uv));

  // The light goes in steps, like ink on a poster.
  float light = dot(w, sun);
  float a = 0.6 / radius;
  float day = smoothstep(0.17 - a, 0.17 + a, light);
  float gold = smoothstep(0.06 - a, 0.06 + a, light);
  float rose = smoothstep(-0.06 - a, -0.06 + a, light);
  float dusk = smoothstep(-0.22 - a, -0.22 + a, light);
  vec3 sea = vec3(0.055, 0.086, 0.27);
  sea = mix(sea, vec3(0.11, 0.15, 0.40), dusk);
  sea = mix(sea, vec3(0.33, 0.23, 0.47), rose);
  sea = mix(sea, vec3(0.17, 0.53, 0.60), gold);
  sea = mix(sea, vec3(0.20, 0.65, 0.68), day);
  vec3 soil = vec3(0.16, 0.22, 0.53);
  soil = mix(soil, vec3(0.27, 0.30, 0.64), dusk);
  soil = mix(soil, vec3(0.93, 0.42, 0.36), rose);
  soil = mix(soil, vec3(0.98, 0.72, 0.36), gold);
  soil = mix(soil, vec3(1.0, 0.91, 0.70), day);
  vec3 ink = mix(sea, soil, ground);

  // A line for every hour round, and the one where it's midnight.
  float flat_ = max(0.02, cos(lat));
  float hour = abs(fract(lon / 0.2617994 + 0.5) - 0.5) * 0.2617994 * flat_;
  float par = abs(fract(lat / 0.5235988 + 0.5) - 0.5) * 0.5235988;
  float wide = 0.9 / radius;
  float line = max(smoothstep(wide * 1.8, wide * 0.6, hour) * step(0.18, flat_), smoothstep(wide * 1.8, wide * 0.6, par)) * z;
  ink = mix(ink, ink * 1.25 + 0.05, line * 0.55);
  float off = abs(mod(lon - sunLon + 6.2831853 * 2.0, 6.2831853) - 3.14159265) * flat_;
  float stroke = smoothstep(2.6 / radius, 1.2 / radius, off);
  float glow = exp(-off * 26.0) * 0.33;
  ink = mix(ink, vec3(1.0, 0.83, 0.42), max(stroke * 0.9, glow) * smoothstep(0.0, 0.25, z));

  ink *= 0.70 + 0.30 * smoothstep(0.0, 0.5, z);
  float whole = smoothstep(1.0 + edge, 1.0 - edge, d);
  gl_FragColor = vec4(ink * whole, whole);
}`;

/** Where the sun is overhead, so many minutes from midnight UTC on New Year's Eve. */
export const sunAt = (minutes: number): number => ((180 - minutes / 4) % 360 + 540) % 360 - 180;

export interface Pin {
  readonly place: Place;
  readonly state: 'open' | 'later' | 'been' | 'missed' | 'chosen' | 'next';
}
export interface View {
  readonly night: Night | null;
  /** Minutes UTC. */
  readonly now: number;
  readonly pins: readonly Pin[];
  /** Flown already, in order. */
  readonly trail: readonly Place[];
  /** Somebody else's way round, to compare. */
  readonly better: readonly Place[];
  /** Being thought about. */
  readonly plan: readonly [Place, Place] | null;
  readonly stork: { readonly at: Point; readonly to: Point | null; readonly flying: boolean } | null;
  readonly sparks: { readonly at: Point; readonly age: number; readonly loud: boolean } | null;
  readonly labels: boolean;
}

export class World {
  lon = -160;
  lat = -5;
  zoom = 1;
  width = 0;
  height = 0;
  private ratio = 1;
  private readonly gl: WebGLRenderingContext | null;
  private readonly pen: CanvasRenderingContext2D;
  private spots: Record<string, WebGLUniformLocation | null> = {};
  private lost = false;
  private east: Point = [0, 1, 0];
  private north: Point = [0, 0, 1];
  private out: Point = [1, 0, 0];

  constructor(
    private readonly ball: HTMLCanvasElement,
    private readonly over: HTMLCanvasElement,
  ) {
    this.pen = over.getContext('2d')!;
    this.gl = ball.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
    ball.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      this.lost = true;
    });
    ball.addEventListener('webglcontextrestored', () => {
      this.lost = false;
      this.prepare();
    });
    this.prepare();
  }

  private prepare(): void {
    const { gl } = this;
    if (!gl) return;
    const program = gl.createProgram();
    for (const [kind, text] of [[gl.VERTEX_SHADER, CORNERS], [gl.FRAGMENT_SHADER, BALL]] as const) {
      const shader = gl.createShader(kind)!;
      gl.shaderSource(shader, text);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      this.lost = true;
      return;
    }
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(program, 'at');
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    this.spots = Object.fromEntries(['size', 'middle', 'radius', 'east', 'north', 'out_', 'sun', 'sunLon'].map((name) => [name, gl.getUniformLocation(program, name)]));
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, paintLand());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  get radius(): number {
    return Math.min(this.width, this.height) * 0.445 * this.zoom;
  }

  fit(): void {
    this.width = this.over.clientWidth;
    this.height = this.over.clientHeight;
    this.ratio = Math.min(devicePixelRatio || 1, 2);
    for (const canvas of [this.ball, this.over]) {
      canvas.width = Math.max(1, Math.round(this.width * this.ratio));
      canvas.height = Math.max(1, Math.round(this.height * this.ratio));
    }
  }

  /** Turn by so many CSS pixels. */
  turn(dx: number, dy: number): void {
    this.lon -= dx / this.radius / rad;
    this.lat = Math.max(-80, Math.min(80, this.lat + dy / this.radius / rad));
    this.lon = ((this.lon + 540) % 360) - 180;
  }

  /** Swing part of the way towards a spot. */
  face(at: Point, part: number): void {
    const lat = Math.asin(at[2]) / rad;
    const lon = Math.atan2(at[1], at[0]) / rad;
    const turn = ((lon - this.lon + 540) % 360) - 180;
    this.lon = ((this.lon + turn * part + 540) % 360) - 180;
    this.lat += (lat * 0.75 - this.lat) * part;
  }

  /** Where a spot is on the canvas, and whether it's on this side. */
  see(at: Point, lift = 1): { x: number; y: number; front: number } {
    const of = (axis: Point): number => at[0] * axis[0] + at[1] * axis[1] + at[2] * axis[2];
    return { x: this.width / 2 + of(this.east) * this.radius * lift, y: this.height / 2 - of(this.north) * this.radius * lift, front: of(this.out) };
  }

  draw(view: View, time: number): void {
    const { lon, lat } = this;
    this.out = point({ lon, lat });
    this.east = [-Math.sin(lon * rad), Math.cos(lon * rad), 0];
    this.north = [-Math.sin(lat * rad) * Math.cos(lon * rad), -Math.sin(lat * rad) * Math.sin(lon * rad), Math.cos(lat * rad)];
    const sun = sunAt(view.now);
    const { gl, spots, ratio, pen } = this;
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    pen.clearRect(0, 0, this.width, this.height);
    if (gl && !this.lost) {
      gl.viewport(0, 0, this.ball.width, this.ball.height);
      gl.uniform2f(spots.size!, this.ball.width, this.ball.height);
      gl.uniform2f(spots.middle!, this.ball.width / 2, this.ball.height / 2);
      gl.uniform1f(spots.radius!, this.radius * ratio);
      gl.uniform3f(spots.east!, ...this.east);
      gl.uniform3f(spots.north!, ...this.north);
      gl.uniform3f(spots.out_!, ...this.out);
      gl.uniform3f(spots.sun!, ...point({ lat: -23, lon: sun }));
      gl.uniform1f(spots.sunLon!, sun * rad);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    } else {
      this.drawPlainBall();
    }
    if (view.night) this.drawWeather(view.night, time);
    this.drawTrail(view.better, '#ffd36b', [2, 7]);
    this.drawTrail(view.trail, '#fff3d6', []);
    if (view.plan) this.drawArc(point(view.plan[0]), point(view.plan[1]), '#ff7a59', 3.5, [9, 8], -time * 26);
    this.drawPins(view, time);
    if (view.sparks) this.drawSparks(view.sparks);
    if (view.stork) this.drawFlier(view.stork, time);
  }

  /** For browsers with no WebGL: the land as dots. */
  private drawPlainBall(): void {
    const { pen } = this;
    pen.fillStyle = '#16256b';
    pen.beginPath();
    pen.arc(this.width / 2, this.height / 2, this.radius, 0, Math.PI * 2);
    pen.fill();
    pen.fillStyle = '#7f92e8';
    for (const ring of LAND) {
      for (const [lon, lat] of ring) {
        const { x, y, front } = this.see(point({ lon, lat }));
        if (front > 0) pen.fillRect(x - 1, y - 1, 2, 2);
      }
    }
  }

  private drawWeather(night: Night, time: number): void {
    const { pen } = this;
    pen.save();
    pen.lineCap = 'round';
    for (const [n, spot] of night.weather.entries()) {
      const middle = point(spot);
      const seen = this.see(middle);
      if (seen.front < 0.08) continue;
      const reach = Math.sin(spot.reach * rad) * this.radius;
      pen.save();
      pen.translate(seen.x, seen.y);
      // Lying on the ball, it looks flatter towards the edge.
      const lean = Math.atan2(seen.y - this.height / 2, seen.x - this.width / 2);
      pen.rotate(lean);
      pen.scale(Math.max(0.2, seen.front), 1);
      pen.rotate(-lean);
      pen.globalAlpha = Math.min(1, seen.front * 2.4);
      if (spot.kind === 'storm') {
        pen.fillStyle = 'rgb(20 18 58 / 62%)';
        pen.beginPath();
        pen.arc(0, 0, reach, 0, Math.PI * 2);
        pen.fill();
        pen.strokeStyle = '#d9defa';
        for (let arm = 0; arm < 3; arm++) {
          pen.beginPath();
          for (let i = 0; i <= 22; i++) {
            const part = i / 22;
            const turn = arm * 2.094 + part * 3.6 - time * 0.5 * (spot.lat < 0 ? -1 : 1) + n;
            const far = reach * (0.14 + part * 0.76);
            const side = spot.lat < 0 ? -1 : 1;
            pen.lineTo(Math.cos(turn * side) * far, Math.sin(turn * side) * far);
          }
          pen.lineWidth = Math.max(1.6, reach * 0.075);
          pen.stroke();
        }
      } else {
        pen.fillStyle = 'rgb(255 226 150 / 17%)';
        pen.beginPath();
        pen.arc(0, 0, reach, 0, Math.PI * 2);
        pen.fill();
        pen.clip();
        pen.strokeStyle = '#ffe296';
        pen.lineWidth = Math.max(1.5, reach * 0.05);
        for (let row = 0; row < 5; row++) {
          const y = (row - 2) * reach * 0.36;
          const x = reach - ((time * reach * 0.8 + row * reach * 0.83) % (reach * 2.6));
          pen.beginPath();
          pen.moveTo(x, y);
          pen.bezierCurveTo(x + reach * 0.25, y - reach * 0.13, x + reach * 0.5, y + reach * 0.13, x + reach * 0.75, y);
          pen.stroke();
        }
      }
      pen.restore();
    }
    pen.restore();
  }

  private drawTrail(places: readonly Place[], colour: string, dash: number[]): void {
    for (let i = 1; i < places.length; i++) this.drawArc(point(places[i - 1]!), point(places[i]!), colour, 2, dash, 0);
  }

  private drawArc(from: Point, to: Point, colour: string, wide: number, dash: number[], shift: number): void {
    const { pen } = this;
    pen.strokeStyle = colour;
    pen.lineWidth = wide;
    pen.lineCap = 'round';
    pen.setLineDash(dash);
    pen.lineDashOffset = shift;
    pen.beginPath();
    let down = false;
    for (let i = 0; i <= 36; i++) {
      const { x, y, front } = this.see(along(from, to, i / 36), 1 + 0.05 * Math.sin((i / 36) * Math.PI));
      if (front < 0) down = false;
      else if (down) pen.lineTo(x, y);
      else {
        pen.moveTo(x, y);
        down = true;
      }
    }
    pen.stroke();
    pen.setLineDash([]);
  }

  private drawPins(view: View, time: number): void {
    const { pen } = this;
    const order = { missed: 0, later: 1, been: 2, next: 3, open: 4, chosen: 5 } as const;
    const pins = view.pins.map((pin) => ({ ...pin, seen: this.see(point(pin.place)) })).filter(({ seen }) => seen.front > 0.02).sort((a, b) => order[a.state] - order[b.state]);
    for (const { state, seen, place } of pins) {
      const { x, y } = seen;
      pen.globalAlpha = Math.min(1, seen.front * 5);
      if (state === 'open' || state === 'chosen') {
        const beat = (time * 0.7 + (Math.abs(place.lon) % 7) / 7) % 1;
        pen.strokeStyle = state === 'chosen' ? '#ff7a59' : '#ffd36b';
        pen.lineWidth = 2;
        pen.globalAlpha *= 1 - beat;
        ring(pen, x, y, 6 + beat * 11);
        pen.globalAlpha = Math.min(1, seen.front * 5);
      }
      pen.lineWidth = 2;
      pen.strokeStyle = '#0c1440';
      pen.fillStyle = { missed: '#5a68b5', later: '#8794dc', been: '#fff3d6', next: '#ffb09a', open: '#ffd36b', chosen: '#ff7a59' }[state];
      const r = { missed: 2.4, later: 3.4, been: 4.5, next: 5, open: 6.2, chosen: 8 }[state];
      pen.beginPath();
      pen.arc(x, y, r, 0, Math.PI * 2);
      if (r > 3) pen.stroke();
      pen.fill();
    }
    pen.globalAlpha = 1;
    if (!view.labels) return;
    // Names, for as long as there's room for them.
    const taken: [number, number, number, number][] = [];
    pen.font = "600 15px 'Barlow Condensed', 'Arial Narrow', sans-serif";
    pen.textBaseline = 'middle';
    pen.lineJoin = 'round';
    for (const { state, seen, place } of [...pins].reverse()) {
      if (state === 'later' || state === 'missed' || seen.front < 0.18) continue;
      if (state === 'been' && place !== view.trail.at(-1)) continue;
      const wide = pen.measureText(place.name).width;
      const right = seen.x + 12 + wide < this.width - 4;
      const x = right ? seen.x + 12 : seen.x - 12 - wide;
      const box = [x - 2, seen.y - 9, x + wide + 2, seen.y + 9] as [number, number, number, number];
      if (state !== 'chosen' && (box[0] < 0 || taken.some((other) => box[0] < other[2] && other[0] < box[2] && box[1] < other[3] && other[1] < box[3]))) continue;
      taken.push(box);
      pen.strokeStyle = 'rgb(9 14 50 / 85%)';
      pen.lineWidth = 4;
      pen.strokeText(place.name, x, seen.y);
      pen.fillStyle = state === 'chosen' ? '#ffb09a' : state === 'next' ? '#ffd9cd' : '#fff3d6';
      pen.fillText(place.name, x, seen.y);
    }
  }

  private drawSparks({ at, age, loud }: NonNullable<View['sparks']>): void {
    const { pen } = this;
    const { x, y, front } = this.see(at);
    if (front < 0) return;
    pen.lineCap = 'round';
    for (let shell = 0; shell < (loud ? 5 : 2); shell++) {
      const t = age - shell * 0.22;
      if (t < 0 || t > 1.5) continue;
      const cx = x + [0, -46, 50, -24, 30][shell]!;
      const cy = y - [46, 78, 66, 108, 120][shell]!;
      const open = 1 - (1 - Math.min(1, t / 0.6)) ** 3;
      pen.strokeStyle = ['#ffd36b', '#ff7a59', '#7fe0d8', '#fff3d6', '#f5a3d0'][shell]!;
      pen.globalAlpha = 1 - t / 1.5;
      pen.lineWidth = 3;
      for (let i = 0; i < 14; i++) {
        const turn = (i / 14) * Math.PI * 2 + shell;
        const [near, far] = [open * 20, open * 38];
        pen.beginPath();
        pen.moveTo(cx + Math.cos(turn) * near, cy + Math.sin(turn) * near + t * t * 9);
        pen.lineTo(cx + Math.cos(turn) * far, cy + Math.sin(turn) * far + t * t * 9);
        pen.stroke();
      }
    }
    pen.globalAlpha = 1;
  }

  private drawFlier(stork: NonNullable<View['stork']>, time: number): void {
    const seen = this.see(stork.at, stork.flying ? 1.05 : 1);
    if (seen.front < -0.1) return;
    const next = stork.to && this.see(stork.to, 1.05);
    const dx = next ? next.x - seen.x : 1;
    const dy = next ? next.y - seen.y : 0;
    const size = Math.max(0.62, Math.min(1, this.radius / 300));
    this.pen.save();
    this.pen.translate(seen.x, seen.y - (stork.flying ? 14 : 26) * size);
    this.pen.scale(dx < 0 ? -size : size, size);
    this.pen.rotate(Math.max(-0.6, Math.min(0.6, Math.atan2(dy, Math.abs(dx)))) * (stork.flying ? 0.8 : 0));
    drawStork(this.pen, time, stork.flying);
    this.pen.restore();
  }
}

function ring(pen: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  pen.beginPath();
  pen.arc(x, y, r, 0, Math.PI * 2);
  pen.stroke();
}

function paintLand(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const pen = canvas.getContext('2d')!;
  pen.fillRect(0, 0, 2048, 1024);
  pen.fillStyle = '#fff';
  pen.beginPath();
  for (const ring of LAND) {
    ring.forEach(([lon, lat], i) => pen[i ? 'lineTo' : 'moveTo'](((lon + 180) / 360) * 2048, ((90 - lat) / 180) * 1024));
    pen.closePath();
  }
  pen.fill('evenodd');
  return canvas;
}
