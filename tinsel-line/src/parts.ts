import {
  BoxGeometry, BufferAttribute, type BufferGeometry, Color, ConeGeometry, CylinderGeometry, Euler, Group, Matrix4, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, Quaternion, SphereGeometry, Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

type Three = readonly [number, number, number];
interface Put {
  readonly at?: Three;
  readonly turn?: Three;
  readonly scale?: Three;
  /** Lit from inside: windows, lamps and stars. */
  readonly glow?: boolean;
}

/** Painted wood. Every toy shares it, with its colours in the geometry. */
export const PAINT = new MeshStandardMaterial({ vertexColors: true, roughness: 0.62 });
/** What shines by itself. The world dims it by day. */
export const SHINE = new MeshBasicMaterial({ vertexColors: true, toneMapped: false });

export const box = (x: number, y: number, z: number): BufferGeometry => new BoxGeometry(x, y, z);
export const ball = (r: number, detail = 14): BufferGeometry => new SphereGeometry(r, detail, Math.ceil(detail * 0.7));
export const rod = (top: number, bottom: number, tall: number, sides = 14): BufferGeometry => new CylinderGeometry(top, bottom, tall, sides);
export const cone = (r: number, tall: number, sides = 14): BufferGeometry => new ConeGeometry(r, tall, sides);

/** One toy, glued together from simple shapes into a mesh or two. */
export class Parts {
  private readonly body: BufferGeometry[] = [];
  private readonly glow: BufferGeometry[] = [];

  add(shape: BufferGeometry, colour: string, { at = [0, 0, 0], turn = [0, 0, 0], scale = [1, 1, 1], glow = false }: Put = {}): this {
    const part = shape.index ? shape.toNonIndexed() : shape;
    part.applyMatrix4(new Matrix4().compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(...turn)), new Vector3(...scale)));
    part.deleteAttribute('uv');
    const { r, g, b } = new Color(colour);
    const count = part.getAttribute('position').count;
    const colours = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) colours.set([r, g, b], i * 3);
    part.setAttribute('color', new BufferAttribute(colours, 3));
    (glow ? this.glow : this.body).push(part);
    return this;
  }

  /** The same on both sides of x = 0 or z = 0. */
  pair(axis: 'x' | 'z', shape: () => BufferGeometry, colour: string, put: Put): this {
    const [x, y, z] = put.at ?? [0, 0, 0];
    const [rx, ry, rz] = put.turn ?? [0, 0, 0];
    this.add(shape(), colour, put);
    return axis === 'x'
      ? this.add(shape(), colour, { ...put, at: [-x, y, z], turn: [rx, -ry, -rz] })
      : this.add(shape(), colour, { ...put, at: [x, y, -z], turn: [-rx, -ry, rz] });
  }

  build(): Mould {
    return {
      body: this.body.length > 0 ? mergeGeometries(this.body) : null,
      glow: this.glow.length > 0 ? mergeGeometries(this.glow) : null,
    };
  }
}

export interface Mould {
  readonly body: BufferGeometry | null;
  readonly glow: BufferGeometry | null;
}

/** Another copy of a toy. Copies share their shapes. */
export function cast({ body, glow }: Mould): Group {
  const group = new Group();
  if (body) {
    const mesh = new Mesh(body, PAINT);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  if (glow) group.add(new Mesh(glow, SHINE));
  return group;
}

const moulds = new Map<string, Mould>();
/** Make each shape once. */
export function mould(name: string, make: () => Parts): Mould {
  let made = moulds.get(name);
  if (!made) moulds.set(name, (made = make().build()));
  return made;
}
