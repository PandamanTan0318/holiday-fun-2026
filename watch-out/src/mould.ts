import { BoxGeometry, BufferAttribute, BufferGeometry, Color, ConeGeometry, CylinderGeometry, Euler, IcosahedronGeometry, Matrix4, Quaternion, TorusGeometry, Vector3 } from 'three';

type Turn = readonly [x: number, y: number, z: number];
const paint = new Color();

/** A gable: a box with a pointed top, whose ridge runs along z. */
function wedge(w: number, h: number, d: number): BufferGeometry {
  const [x, y, z] = [w / 2, h / 2, d / 2];
  const a = [-x, -y, z];
  const b = [x, -y, z];
  const c = [0, y, z];
  const e = [-x, -y, -z];
  const f = [x, -y, -z];
  const g = [0, y, -z];
  const points = [a, b, c, f, e, g, b, f, g, b, g, c, e, a, c, e, c, g, a, e, f, a, f, b].flat();
  return new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
}

/** Gathers plain shapes into one piece, so that a whole town is drawn at once. */
export class Mould {
  private readonly points: number[] = [];
  private readonly paints: number[] = [];
  private frame = new Matrix4();

  /** Everything after this is placed in there. */
  from(x = 0, y = 0, z = 0, turn = 0, scale = 1): this {
    this.frame = new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(0, turn, 0)), new Vector3(scale, scale, scale));
    return this;
  }
  /** How many corners there are so far. */
  get size(): number {
    return this.points.length / 3;
  }
  private add(shape: BufferGeometry, x: number, y: number, z: number, colour: string, [rx, ry, rz]: Turn): this {
    const flat = shape.index ? shape.toNonIndexed() : shape;
    flat.applyMatrix4(new Matrix4().makeRotationFromEuler(new Euler(rx, ry, rz)).setPosition(x, y, z).premultiply(this.frame));
    paint.set(colour);
    const { array, count } = flat.getAttribute('position');
    for (const n of array) this.points.push(n);
    for (let i = 0; i < count; i++) this.paints.push(paint.r, paint.g, paint.b);
    return this;
  }
  /** `y` is the bottom of a box, a gable, a cone or a post. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, colour: string, turn: Turn = [0, 0, 0]): this {
    return this.add(new BoxGeometry(w, h, d), x, y + h / 2, z, colour, turn);
  }
  gable(x: number, y: number, z: number, w: number, h: number, d: number, colour: string, turn: Turn = [0, 0, 0]): this {
    return this.add(wedge(w, h, d), x, y + h / 2, z, colour, turn);
  }
  cone(x: number, y: number, z: number, r: number, h: number, colour: string, sides = 7, turn: Turn = [0, 0, 0]): this {
    return this.add(new ConeGeometry(r, h, sides), x, y + h / 2, z, colour, turn);
  }
  post(x: number, y: number, z: number, top: number, foot: number, h: number, colour: string, sides = 8, turn: Turn = [0, 0, 0]): this {
    return this.add(new CylinderGeometry(top, foot, h, sides), x, y + h / 2, z, colour, turn);
  }
  /** `y` is the middle of a ball or a hoop. */
  ball(x: number, y: number, z: number, r: number, colour: string, detail = 1, stretch: Turn = [1, 1, 1]): this {
    return this.add(new IcosahedronGeometry(r, detail).scale(...stretch), x, y, z, colour, [0, 0, 0]);
  }
  hoop(x: number, y: number, z: number, r: number, thick: number, colour: string, turn: Turn = [0, 0, 0], arc = Math.PI * 2): this {
    return this.add(new TorusGeometry(r, thick, 5, 14, arc), x, y, z, colour, turn);
  }
  /** A straight stick from one place to another. */
  stick(ax: number, ay: number, az: number, bx: number, by: number, bz: number, r: number, colour: string, sides = 5): this {
    const way = new Vector3(bx - ax, by - ay, bz - az);
    const long = way.length();
    const { x, y, z } = new Euler().setFromQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), way.normalize()));
    return this.add(new CylinderGeometry(r, r, long, sides), (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, colour, [x, y, z]);
  }
  cast(): BufferGeometry {
    const shape = new BufferGeometry();
    shape.setAttribute('position', new BufferAttribute(new Float32Array(this.points), 3));
    shape.setAttribute('color', new BufferAttribute(new Float32Array(this.paints), 3));
    shape.computeVertexNormals();
    return shape;
  }
}
