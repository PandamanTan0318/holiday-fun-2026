import {
  BufferAttribute, CanvasTexture, Color, ConeGeometry, DoubleSide, Group, InstancedMesh, LatheGeometry, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  type Object3D, PlaneGeometry, RepeatWrapping, SphereGeometry, SRGBColorSpace, TorusGeometry, Vector2, Vector3,
} from 'three';
import { DEEP, TREE, WIDE } from './layout';
import { ball, box, cast, cone, Parts, rod } from './parts';

/** The room that the train set is in, at the size it looks to a toy. */

export const TRUNK = new Vector3(TREE.x + TREE.size / 2 - WIDE / 2, 0, TREE.z + TREE.size / 2 - DEEP / 2);
const BACK = -8;
const LEFT = -9.5;
const RIGHT = 19;
const FRONT = 20;
const CEILING = 15;

function paint(wide: number, tall: number, draw: (pen: CanvasRenderingContext2D) => void): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = wide;
  canvas.height = tall;
  const pen = canvas.getContext('2d');
  if (pen) draw(pen);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

const noise = (n: number): number => {
  const s = Math.sin(n * 91.7 + 47.3) * 24634.6345;
  return s - Math.floor(s);
};

function tiled(texture: CanvasTexture, across: number, down: number): CanvasTexture {
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(across, down);
  return texture;
}

function boards(): CanvasTexture {
  return paint(1024, 1024, (pen) => {
    const tones = ['#c98a4e', '#c08146', '#d0935a', '#b97a41'];
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 2; j++) {
        const n = i * 7 + j * 3;
        const y = j * 512 + (i % 2) * 256;
        pen.fillStyle = tones[n % 4]!;
        for (const top of [y, y - 1024]) {
          pen.fillRect(i * 128, top, 128, 512);
        }
      }
    }
    pen.strokeStyle = 'rgb(110 60 25 / 16%)';
    pen.lineWidth = 2;
    for (let i = 0; i < 90; i++) {
      const x = noise(i) * 1024;
      const y = noise(i + 200) * 1024;
      pen.beginPath();
      pen.moveTo(x, y);
      pen.quadraticCurveTo(x + 6, y + 60, x, y + 130);
      pen.stroke();
    }
    pen.fillStyle = 'rgb(90 45 20 / 60%)';
    for (let i = 0; i < 8; i++) {
      pen.fillRect(i * 128, 0, 3, 1024);
      for (let j = 0; j < 2; j++) pen.fillRect(i * 128, j * 512 + (i % 2) * 256, 128, 3);
    }
  });
}

/** A felt mat of snow with a stitched hem and a faint square for each piece of track. */
function matTop(): CanvasTexture {
  const unit = 128;
  return paint(WIDE * unit, DEEP * unit, (pen) => {
    pen.fillStyle = '#eef4f6';
    pen.fillRect(0, 0, WIDE * unit, DEEP * unit);
    for (let i = 0; i < 2600; i++) {
      pen.fillStyle = i % 2 ? 'rgb(255 255 255 / 60%)' : 'rgb(170 195 210 / 16%)';
      pen.beginPath();
      pen.arc(noise(i) * WIDE * unit, noise(i + 5000) * DEEP * unit, 2 + noise(i + 9000) * 9, 0, 7);
      pen.fill();
    }
    pen.fillStyle = 'rgb(120 160 185 / 55%)';
    for (let x = 1; x < WIDE; x++) {
      for (let z = 1; z < DEEP; z++) {
        pen.beginPath();
        pen.arc(x * unit, z * unit, 5, 0, 7);
        pen.fill();
      }
    }
  });
}

function wallpaper(): CanvasTexture {
  return paint(256, 256, (pen) => {
    pen.fillStyle = '#c8523d';
    pen.fillRect(0, 0, 256, 256);
    pen.fillStyle = '#d4634b';
    pen.fillRect(0, 0, 128, 256);
    pen.fillStyle = '#eba375';
    for (const [x, y] of [[64, 64], [192, 192]] as const) {
      for (let i = 0; i < 8; i++) {
        pen.save();
        pen.translate(x, y);
        pen.rotate((i * Math.PI) / 4);
        pen.beginPath();
        pen.moveTo(0, -4);
        pen.lineTo(6, -15);
        pen.lineTo(0, i % 2 ? -22 : -32);
        pen.lineTo(-6, -15);
        pen.fill();
        pen.restore();
      }
    }
  });
}

/** Rooftops and a moon by night, snow and pale sun by day. */
function outside(night: boolean): CanvasTexture {
  return paint(512, 640, (pen) => {
    const sky = pen.createLinearGradient(0, 0, 0, 640);
    sky.addColorStop(0, night ? '#152a5e' : '#8fcbe6');
    sky.addColorStop(1, night ? '#5b5fa8' : '#fbeed3');
    pen.fillStyle = sky;
    pen.fillRect(0, 0, 512, 640);
    pen.fillStyle = night ? '#fff3c9' : '#fffbe9';
    pen.beginPath();
    pen.arc(380, 130, 52, 0, 7);
    pen.fill();
    pen.fillStyle = night ? '#2b3a78' : '#a9cbd8';
    pen.beginPath();
    pen.moveTo(0, 420);
    pen.quadraticCurveTo(130, 330, 270, 420);
    pen.quadraticCurveTo(400, 340, 512, 410);
    pen.lineTo(512, 640);
    pen.lineTo(0, 640);
    pen.fill();
    pen.fillStyle = night ? '#7f8fc9' : '#ffffff';
    pen.fillRect(0, 520, 512, 120);
    for (const x of [90, 330]) {
      pen.fillStyle = night ? '#1b2450' : '#c4685a';
      pen.fillRect(x, 450, 110, 90);
      pen.fillStyle = night ? '#a9b6e6' : '#fff';
      pen.beginPath();
      pen.moveTo(x - 18, 455);
      pen.lineTo(x + 55, 395);
      pen.lineTo(x + 128, 455);
      pen.fill();
      pen.fillStyle = '#ffd873';
      pen.fillRect(x + 20, 480, 26, 28);
      pen.fillRect(x + 64, 480, 26, 28);
    }
    pen.fillStyle = 'rgb(255 255 255 / 85%)';
    for (let i = 0; i < 70; i++) {
      pen.beginPath();
      pen.arc(noise(i) * 512, noise(i + 90) * 640, 2 + noise(i + 40) * 4, 0, 7);
      pen.fill();
    }
  });
}

const BULBS = ['#ffcf4d', '#ff5f52', '#58d0e8', '#ffcf4d', '#ff8fc0', '#7fe08a'] as const;

export class House {
  readonly group = new Group();
  readonly cat = new Cat();
  private readonly panes = [outside(false), outside(true)] as const;
  private readonly view = new MeshBasicMaterial({ map: this.panes[0], toneMapped: false });
  private readonly bulbs: InstancedMesh;
  private readonly star: Mesh<ConeGeometry, MeshBasicMaterial>;
  /** Which way the lights on the tree run. Pressing the tree changes it. */
  private pattern = 0;
  readonly tree = new Group();
  private wobble = 0;

  constructor() {
    const { group } = this;
    const floor = new Mesh(new PlaneGeometry(RIGHT - LEFT, FRONT - BACK), new MeshStandardMaterial({ map: tiled(boards(), 3.6, 3.4), roughness: 0.55 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set((LEFT + RIGHT) / 2, -0.07, (BACK + FRONT) / 2);
    floor.receiveShadow = true;
    group.add(floor);

    const mat = new Mesh(new PlaneGeometry(WIDE, DEEP), new MeshStandardMaterial({ map: matTop(), roughness: 1 }));
    mat.rotation.x = -Math.PI / 2;
    mat.receiveShadow = true;
    group.add(mat, cast(hem().build()));

    // Walls can be seen from inside only, so none is ever in the way of the camera.
    const paper = wallpaper();
    const wall = (long: number, x: number, z: number, turn: number): void => {
      const map = paper.clone();
      map.repeat.set(long / 3.2, CEILING / 3.2);
      map.wrapS = map.wrapT = RepeatWrapping;
      const mesh = new Mesh(new PlaneGeometry(long, CEILING), new MeshStandardMaterial({ map, roughness: 1 }));
      mesh.position.set(x, CEILING / 2, z);
      mesh.rotation.y = turn;
      mesh.receiveShadow = true;
      group.add(mesh);
      const board = new Mesh(new PlaneGeometry(long, 1.1), new MeshStandardMaterial({ color: '#fbeedb', roughness: 0.6 }));
      board.position.set(x + Math.sin(turn) * 0.06, 0.48, z + Math.cos(turn) * 0.06);
      board.rotation.y = turn;
      group.add(board);
    };
    wall(RIGHT - LEFT, (LEFT + RIGHT) / 2, BACK, 0);
    wall(FRONT - BACK, LEFT, (BACK + FRONT) / 2, Math.PI / 2);
    wall(FRONT - BACK, RIGHT, (BACK + FRONT) / 2, -Math.PI / 2);
    wall(RIGHT - LEFT, (LEFT + RIGHT) / 2, FRONT, Math.PI);
    const ceiling = new Mesh(new PlaneGeometry(RIGHT - LEFT, FRONT - BACK), new MeshStandardMaterial({ color: '#f4dcc4', roughness: 1 }));
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set((LEFT + RIGHT) / 2, CEILING, (BACK + FRONT) / 2);
    group.add(ceiling);

    for (const [x, z, turn] of [[5.5, BACK, 0], [LEFT, 5.5, Math.PI / 2]] as const) {
      const frame = new Group();
      const pane = new Mesh(new PlaneGeometry(5, 6.2), this.view);
      pane.position.z = 0.05;
      const curtains = cast(windowFrame().build());
      // The sun comes in through one of these.
      for (const part of curtains.children) part.castShadow = false;
      frame.add(pane, curtains);
      frame.position.set(x, 6.3, z);
      frame.rotation.y = turn;
      group.add(frame);
    }
    group.add(cast(furniture().build()));

    this.cat.group.position.set(2.2, -0.07, -6.1);
    this.cat.group.rotation.y = 0.1;
    group.add(this.cat.group);

    const { tree } = this;
    tree.position.copy(TRUNK);
    tree.add(cast(treeParts().build()));
    const lights: Vector3[] = [];
    for (let i = 0; i < 118; i++) {
      const up = i / 118;
      const y = 1.35 + up * 4.35;
      const angle = i * 0.62;
      const r = reach(y, angle) + 0.03;
      lights.push(new Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r));
    }
    this.bulbs = new InstancedMesh(new SphereGeometry(0.062, 8, 6), new MeshBasicMaterial({ toneMapped: false }), lights.length);
    lights.forEach((at, i) => this.bulbs.setMatrixAt(i, new Matrix4().setPosition(at)));
    this.star = new Mesh(starShape(), new MeshBasicMaterial({ color: '#ffdf66', toneMapped: false, side: DoubleSide }));
    this.star.position.y = 6.45;
    tree.add(this.bulbs, this.star);
    group.add(tree);
  }

  set night(on: boolean) {
    this.view.map = this.panes[on ? 1 : 0];
  }

  /** The player pressed the tree. */
  twinkle(): void {
    this.pattern = (this.pattern + 1) % 3;
    this.wobble = 1;
  }

  advance(time: number, seconds: number, night: number, still: boolean): void {
    const colour = new Color();
    for (let i = 0; i < this.bulbs.count; i++) {
      const beat = [time * 1.6 + (i % 3) * 2.1, time * 3 - i * 0.16, time * 2.4 + (i % 2) * Math.PI][this.pattern]!;
      const on = 0.5 + 0.5 * Math.sin(beat);
      colour.set(BULBS[i % BULBS.length]!).multiplyScalar(0.72 + on * (0.35 + night * 0.4) - night * 0.25);
      this.bulbs.setColorAt(i, colour);
    }
    this.bulbs.instanceColor!.needsUpdate = true;
    this.star.rotation.y = Math.sin(time * 0.5) * 0.4 + Math.PI / 5;
    this.wobble = Math.max(0, this.wobble - seconds * 1.2);
    this.tree.rotation.z = Math.sin(time * 22) * 0.02 * this.wobble;
    this.cat.advance(time, seconds, still);
  }
}

function hem(): Parts {
  const parts = new Parts().add(box(WIDE + 0.5, 0.06, DEEP + 0.5), '#cfe0e8', { at: [0, -0.04, 0] });
  // Red stitches all the way round.
  for (let i = 0; i < 40; i++) {
    const x = -WIDE / 2 + (i + 0.5) * (WIDE / 40);
    parts.pair('z', () => box(0.17, 0.02, 0.05), '#d8342f', { at: [x, -0.005, DEEP / 2 + 0.13] });
  }
  for (let i = 0; i < 30; i++) {
    const z = -DEEP / 2 + (i + 0.5) * (DEEP / 30);
    parts.pair('x', () => box(0.05, 0.02, 0.17), '#d8342f', { at: [WIDE / 2 + 0.13, -0.005, z] });
  }
  return parts;
}

function windowFrame(): Parts {
  const cream = '#fbeedb';
  const cloth = '#2d6f6a';
  const parts = new Parts()
    .pair('x', () => box(0.35, 6.9, 0.4), cream, { at: [2.6, 0, 0.1] })
    .add(box(5.5, 0.4, 0.4), cream, { at: [0, 3.25, 0.1] })
    .add(box(6.2, 0.35, 0.9), cream, { at: [0, -3.3, 0.3] })
    .add(box(0.18, 6.2, 0.2), cream, { at: [0, 0, 0.12] })
    .add(box(5, 0.18, 0.2), cream, { at: [0, 0.3, 0.12] })
    .add(rod(0.1, 0.1, 8.4, 8), '#c08a35', { at: [0, 3.95, 0.5], turn: [0, 0, Math.PI / 2] });
  for (let i = 0; i < 4; i++) {
    parts.pair('x', () => rod(0.3, 0.3, 8, 10), i % 2 ? cloth : '#35807a', { at: [2.75 + i * 0.4, -0.1, 0.45 + (i % 2) * 0.12], scale: [0.8, 1, 0.55] });
  }
  return parts;
}

function furniture(): Parts {
  const parts = new Parts();
  const present = (x: number, z: number, wide: number, tall: number, paper: string, ribbon: string, turn: number): void => {
    const at = (dx: number, y: number, dz: number) =>
      [x + dx * Math.cos(turn) + dz * Math.sin(turn), y - 0.07, z - dx * Math.sin(turn) + dz * Math.cos(turn)] as const;
    parts.add(box(wide, tall, wide), paper, { at: at(0, tall / 2, 0), turn: [0, turn, 0] });
    parts.add(box(wide * 0.16, tall + 0.03, wide + 0.03), ribbon, { at: at(0, tall / 2, 0), turn: [0, turn, 0] });
    parts.add(box(wide + 0.03, tall + 0.03, wide * 0.16), ribbon, { at: at(0, tall / 2, 0), turn: [0, turn, 0] });
    for (const side of [-1, 1]) {
      parts.add(new TorusGeometry(wide * 0.13, wide * 0.045, 6, 12), ribbon, {
        at: at(side * wide * 0.14, tall + wide * 0.1, 0), turn: [0, turn, side * 0.5], scale: [1.3, 0.8, 1.6],
      });
    }
  };
  present(-7.6, -5.9, 2.3, 1.9, '#2f7d8a', '#f7d35c', 0.25);
  present(-5.1, -6.4, 1.6, 1.3, '#f3e0bd', '#d8342f', -0.3);
  present(-7.7, -3.3, 1.5, 1.1, '#e9a83a', '#7a3550', 0.6);
  present(-7.5, -5.8, 1.2, 0.9, '#d8342f', '#fbf3e4', 0.9);
  present(8.1, -6, 2.6, 2.2, '#7a3550', '#f0b9c0', -0.2);
  // Somebody small lives behind the skirting board.
  parts
    .add(rod(0.36, 0.36, 0.04, 24), '#8d4a2c', { at: [-1.2, 0.4, BACK + 0.09], turn: [Math.PI / 2, 0, 0] })
    .add(box(0.72, 0.47, 0.04), '#8d4a2c', { at: [-1.2, 0.17, BACK + 0.09] })
    .add(rod(0.16, 0.16, 0.05, 16), '#ffd873', { at: [-1.2, 0.46, BACK + 0.095], turn: [Math.PI / 2, 0, 0], glow: true })
    .add(ball(0.035, 8), '#e8b040', { at: [-0.98, 0.18, BACK + 0.13] })
    .add(box(0.6, 0.03, 0.3), '#d8342f', { at: [-1.2, -0.05, BACK + 0.3] });
  // A sofa and a lamp, a long way off. Riders see them, and the player's chair is behind them.
  const sofa = '#3f6f86';
  parts
    .add(box(9, 1.6, 3.4), sofa, { at: [3, 1.2, 17.2] })
    .add(box(9, 3.4, 1), '#376176', { at: [3, 2.6, 18.8] })
    .add(box(1.1, 2.6, 3.6), '#376176', { at: [-1.8, 1.6, 17.2] })
    .add(box(1.1, 2.6, 3.6), '#376176', { at: [7.8, 1.6, 17.2] })
    .add(box(2, 1.6, 0.6), '#f0b54a', { at: [0.2, 2.7, 17.9], turn: [-0.3, 0.2, 0.1] })
    .add(rod(0.1, 0.1, 8, 8), '#c08a35', { at: [16, 4, 15.5] })
    .add(rod(1, 1.2, 0.2, 16), '#c08a35', { at: [16, 0.05, 15.5] })
    .add(rod(0.9, 1.7, 1.8, 18), '#ffe3a6', { at: [16, 8.4, 15.5], glow: true });
  // Pictures of family, on the walls that only riders see.
  for (const [z, colour] of [[-1, '#2d6f6a'], [5, '#e9a83a'], [10.5, '#7a3550']] as const) {
    const x = RIGHT - 0.12;
    parts
      .add(box(0.2, 4.2, 3.4), '#c08a35', { at: [x, 7, z] })
      .add(box(0.22, 3.6, 2.8), colour, { at: [x, 7, z] })
      .add(ball(0.85, 16), '#fbf3e4', { at: [x - 0.12, 6.8, z], scale: [0.1, 0.95, 1.05] })
      .add(ball(0.32, 10), '#2a2230', { at: [x - 0.12, 7.5, z - 0.65], scale: [0.2, 1, 1] })
      .add(ball(0.32, 10), '#2a2230', { at: [x - 0.12, 7.5, z + 0.65], scale: [0.2, 1, 1] })
      .add(ball(0.24, 10), '#2a2230', { at: [x - 0.2, 6.9, z - 0.33], scale: [0.2, 1.2, 1] })
      .add(ball(0.24, 10), '#2a2230', { at: [x - 0.2, 6.9, z + 0.33], scale: [0.2, 1.2, 1] })
      .add(ball(0.1, 8), '#2a2230', { at: [x - 0.22, 6.55, z], scale: [0.3, 0.8, 1.3] });
  }
  return parts;
}

const TIERS = 5;
const LOBES = 11;
/** The outline of the big tree: tiers of branches that hang in points. */
function tier(i: number): { top: number; foot: number; r: number } {
  const foot = 1.12 + i * 0.94;
  return { foot, top: foot + 1.75 - i * 0.07, r: 1.72 - i * 0.3 };
}
function reach(y: number, angle: number): number {
  let out = 0;
  for (let i = 0; i < TIERS; i++) {
    const { top, foot, r } = tier(i);
    if (y < foot || y > top) continue;
    const down = (top - y) / (top - foot);
    out = Math.max(out, r * down ** 0.85 * (1 + 0.1 * down * Math.cos(angle * LOBES + i)));
  }
  return out;
}

function treeParts(): Parts {
  const parts = new Parts()
    .add(rod(0.72, 0.58, 0.62, 24), '#c23a30', { at: [0, 0.31, 0] })
    .add(rod(0.75, 0.75, 0.08, 24), '#e8b040', { at: [0, 0.62, 0] })
    .add(rod(0.2, 0.24, 1.6, 10), '#6d4128', { at: [0, 0.9, 0] });
  const greens = ['#1c5a42', '#21664a', '#277253', '#2d7e5a', '#358a62'];
  for (let i = 0; i < TIERS; i++) {
    const { top, foot, r } = tier(i);
    const line = Array.from({ length: 7 }, (_, j) => new Vector2(Math.max(0.001, r * (1 - j / 6) ** 0.85), foot + ((top - foot) * j) / 6));
    const branches = new LatheGeometry([new Vector2(0.15, foot + 0.32), ...line], LOBES * 6);
    const spots = branches.getAttribute('position') as BufferAttribute;
    for (let v = 0; v < spots.count; v++) {
      const x = spots.getX(v);
      const z = spots.getZ(v);
      const far = Math.hypot(x, z);
      const down = Math.min(1, far / r);
      const wave = Math.cos(Math.atan2(z, x) * LOBES + i);
      spots.setXYZ(v, x * (1 + 0.1 * down * wave), spots.getY(v) - 0.16 * down * down * wave, z * (1 + 0.1 * down * wave));
    }
    branches.computeVertexNormals();
    parts.add(branches, greens[i]!);
  }
  const baubles = ['#d8342f', '#e8b040', '#4bb0c4', '#f3e0bd', '#b3497a'];
  for (let i = 0; i < 34; i++) {
    const y = 1.3 + (i / 34) ** 1.15 * 4;
    const angle = i * 2.4;
    const r = reach(y, angle);
    parts.add(ball(0.13 + (i % 3) * 0.02, 12), baubles[i % 5]!, { at: [Math.cos(angle) * r, y - 0.07, Math.sin(angle) * r] });
  }
  for (const [x, z, s, paper, ribbon] of [[0.82, 0.55, 0.36, '#e9a83a', '#7a3550'], [-0.75, 0.68, 0.42, '#4bb0c4', '#fbf3e4'], [0.78, -0.6, 0.4, '#b3497a', '#f7d35c']] as const) {
    parts.add(box(s, s, s), paper, { at: [x, s / 2, z] });
    parts.add(box(s * 0.2, s + 0.01, s + 0.01), ribbon, { at: [x, s / 2, z] });
    parts.add(box(s + 0.01, s + 0.01, s * 0.2), ribbon, { at: [x, s / 2, z] });
  }
  return parts;
}

function starShape(): ConeGeometry {
  // A cone with five deep folds.
  const star = new ConeGeometry(0.42, 0.16, 10, 1);
  star.rotateX(Math.PI / 2);
  const spots = star.getAttribute('position') as BufferAttribute;
  for (let i = 0; i < spots.count; i++) {
    const x = spots.getX(i);
    const y = spots.getY(i);
    const far = Math.hypot(x, y);
    if (far < 0.1) continue;
    const point = Math.round((Math.atan2(y, x) / Math.PI) * 5);
    if (point % 2) spots.setXY(i, x * 0.45, y * 0.45);
  }
  return star;
}

/** A ginger cat who watches the train. */
class Cat {
  readonly group = new Group();
  readonly head = new Group();
  private readonly tail = new Group();
  private readonly lids: Object3D[] = [];
  private readonly pupils: Object3D[] = [];
  /** Where it is looking, in the room. */
  readonly target = new Vector3(0, 0, 4);
  private surprise = 0;
  private blink = 3;

  constructor() {
    const fur = '#e08a3c';
    const dark = '#c06a26';
    const cream = '#fff0dc';
    const body = new Parts()
      .add(ball(1.15, 24), fur, { at: [0, 1.05, -0.1], scale: [1, 0.95, 1.05] })
      .add(ball(0.9, 24), fur, { at: [0, 2, 0.05], scale: [0.86, 1.2, 0.86] })
      .add(ball(0.62, 18), cream, { at: [0, 1.95, 0.42], scale: [0.85, 1.25, 0.75] })
      .pair('x', () => ball(0.6, 16), fur, { at: [0.8, 0.55, 0.15], scale: [0.75, 0.9, 1.15] })
      .pair('x', () => rod(0.24, 0.26, 1.6, 14), fur, { at: [0.35, 0.8, 0.78] })
      .pair('x', () => ball(0.3, 14), cream, { at: [0.36, 0.18, 0.95], scale: [1, 0.65, 1.3] })
      .pair('x', () => ball(0.27, 12), cream, { at: [0.95, 0.14, 0.75], scale: [1, 0.55, 1.4] })
      .add(new TorusGeometry(0.58, 0.1, 10, 24), '#2d6f6a', { at: [0, 2.86, 0.1], turn: [Math.PI / 2 - 0.15, 0, 0] })
      .add(ball(0.17, 12), '#f0c04a', { at: [0, 2.68, 0.68] });
    for (const [y, r] of [[1.25, 1.08], [1.75, 0.86], [2.25, 0.76]] as const) {
      body.add(new TorusGeometry(r, 0.07, 6, 20, 2.4), dark, { at: [0, y, -0.12], turn: [Math.PI / 2, 0, -Math.PI / 2 - 1.2] });
    }
    this.group.add(cast(body.build()));

    const head = new Parts()
      .add(ball(0.88, 28), fur, { at: [0, 0.55, 0], scale: [1.08, 0.92, 0.95] })
      .pair('x', () => cone(0.36, 0.72, 4), fur, { at: [0.55, 1.3, -0.05], turn: [0, 0.5, -0.32] })
      .pair('x', () => cone(0.22, 0.48, 4), '#f3a9a0', { at: [0.54, 1.25, 0.1], turn: [0.12, 0.5, -0.32] })
      .pair('x', () => ball(0.3, 14), cream, { at: [0.18, 0.28, 0.72], scale: [1.05, 0.8, 0.7] })
      .add(ball(0.24, 12), cream, { at: [0, 0.12, 0.66], scale: [1, 0.7, 0.7] })
      .add(ball(0.085, 10), '#d8605f', { at: [0, 0.43, 0.92], scale: [1.3, 0.8, 0.8] })
      .pair('x', () => ball(0.235, 16), '#b8dd62', { at: [0.34, 0.66, 0.68], scale: [0.95, 1.05, 0.55] })
      .add(box(0.1, 0.34, 0.05), dark, { at: [0, 1.17, 0.62], turn: [-0.6, 0, 0] })
      .pair('x', () => box(0.08, 0.28, 0.05), dark, { at: [0.2, 1.15, 0.6], turn: [-0.6, 0, -0.15] });
    for (const y of [-0.06, 0.03, 0.12]) {
      head.pair('x', () => rod(0.01, 0.01, 0.9, 4), cream, { at: [0.75, 0.3 + y, 0.72], turn: [0.2, 0.3, Math.PI / 2 + y * 2] });
    }
    this.head.add(cast(head.build()));
    for (const side of [-1, 1]) {
      const pupil = cast(new Parts().add(ball(0.13, 12), '#1d1820', { scale: [0.7, 1.15, 0.35] }).add(ball(0.035, 6), '#fff', { at: [0.04, 0.06, 0.04] }).build());
      pupil.position.set(side * 0.34, 0.66, 0.79);
      const lid = cast(new Parts().add(ball(0.25, 14), fur, { scale: [1, 1.05, 0.62] }).build());
      lid.position.set(side * 0.34, 0.66, 0.69);
      this.pupils.push(pupil);
      this.lids.push(lid);
      this.head.add(pupil, lid);
    }
    this.head.position.set(0, 2.95, 0.15);
    this.group.add(this.head);

    const tail = new Parts();
    for (let i = 0; i < 12; i++) {
      const angle = i * 0.17;
      tail.add(ball(0.24 - i * 0.006, 10), i > 9 ? cream : i % 3 === 2 ? dark : fur, { at: [Math.sin(angle) * 1.5, 0, Math.cos(angle) * 1.5 - 1.5] });
    }
    this.tail.add(cast(tail.build()));
    this.tail.position.set(0.9, 0.24, -0.4);
    this.group.add(this.tail);
  }

  /** The whistle, or a finger. */
  startle(): void {
    this.surprise = 1;
  }

  advance(time: number, seconds: number, still: boolean): void {
    this.surprise = Math.max(0, this.surprise - seconds * 0.8);
    const { head } = this;
    const way = this.group.worldToLocal(this.target.clone()).sub(head.position);
    const yaw = Math.max(-1.15, Math.min(1.15, Math.atan2(way.x, way.z)));
    const pitch = Math.max(-0.2, Math.min(0.75, Math.atan2(-way.y - 0.5, Math.hypot(way.x, way.z))));
    const ease = 1 - Math.exp(-4 * seconds);
    head.rotation.y += (yaw * 0.85 - head.rotation.y) * ease;
    head.rotation.x += (pitch * 0.8 - head.rotation.x) * ease;
    head.rotation.z = Math.sin(this.surprise * 9) * 0.1 * this.surprise;
    this.pupils.forEach((pupil, i) => {
      pupil.position.x = (i ? 1 : -1) * 0.34 + (yaw - head.rotation.y) * 0.15;
      pupil.position.y = 0.66 - (pitch - head.rotation.x) * 0.1;
      pupil.scale.x = 1 + this.surprise * 0.6;
    });
    this.blink -= seconds;
    if (this.blink < -0.14) this.blink = 2.5 + noise(time) * 4;
    for (const lid of this.lids) lid.visible = this.blink < 0 && !still;
    this.tail.rotation.y = Math.sin(time * 0.9) * 0.25 + Math.sin(time * 6) * 0.15 * this.surprise;
  }
}

