import {
  BufferAttribute, type BufferGeometry, Color, ConeGeometry, CylinderGeometry, Euler, Group, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  Quaternion, SphereGeometry, TorusGeometry, Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

type Three = readonly [number, number, number];
interface Put {
  readonly at?: Three;
  readonly turn?: Three;
  readonly scale?: Three;
  /** Lit from inside. */
  readonly glow?: boolean;
}

/** Everything in the house is one material, with its colours in the shapes. */
const PAINT = new MeshStandardMaterial({ vertexColors: true, roughness: 0.75 });
const SHINE = new MeshBasicMaterial({ vertexColors: true, toneMapped: false });

export const box = (x: number, y: number, z: number, soft = 0.03): BufferGeometry => new RoundedBoxGeometry(x, y, z, 2, Math.min(soft, x / 2.1, y / 2.1, z / 2.1));
export const ball = (r: number, detail = 16): BufferGeometry => new SphereGeometry(r, detail, Math.ceil(detail * 0.7));
export const rod = (top: number, bottom: number, tall: number, sides = 16): BufferGeometry => new CylinderGeometry(top, bottom, tall, sides);
export const cone = (r: number, tall: number, sides = 16): BufferGeometry => new ConeGeometry(r, tall, sides);
export const ring = (r: number, thick: number, arc = Math.PI * 2): BufferGeometry => new TorusGeometry(r, thick, 8, 24, arc);

/** One thing, glued together from simple shapes. The floor is y = 0 and its front is towards z. */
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

  /** The same on the left and the right. */
  pair(shape: () => BufferGeometry, colour: string, put: Put): this {
    const [x, y, z] = put.at ?? [0, 0, 0];
    const [a, b, c] = put.turn ?? [0, 0, 0];
    return this.add(shape(), colour, put).add(shape(), colour, { ...put, at: [-x, y, z], turn: [a, -b, -c] });
  }

  /** The same at all four corners. */
  feet(shape: () => BufferGeometry, colour: string, x: number, y: number, z: number): this {
    return this.pair(shape, colour, { at: [x, y, z] }).pair(shape, colour, { at: [x, y, -z] });
  }

  build(): Group {
    const group = new Group();
    if (this.body.length > 0) {
      const mesh = new Mesh(mergeGeometries(this.body), PAINT);
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
    }
    if (this.glow.length > 0) group.add(new Mesh(mergeGeometries(this.glow), SHINE));
    return group;
  }
}

