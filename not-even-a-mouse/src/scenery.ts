import { CanvasTexture, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, RepeatWrapping, SRGBColorSpace, type Texture } from 'three';
import { doormat, hole } from './figures';
import { furniture, TALL, type Kind } from './furniture';
import { ball, box, Parts, rod } from './parts';
import type { Plan, Room } from './rules';

/** How a room is decorated. */
export interface Look {
  readonly wall: string;
  readonly print: string;
  readonly pattern: 'stripes' | 'spots' | 'diamonds' | 'stars' | 'tiles';
  readonly floor: string;
  readonly rug?: string;
  /** What each capital in the plan is. */
  readonly pieces: Readonly<Record<string, Kind>>;
}

export const WALL = 2.15;
const SKIRT = '#fff1dc';
const FLAT = Math.PI / 2;
/** Pixels to a square of the floor. */
const FINE = 96;

function painted(wide: number, tall: number, paint: (pen: CanvasRenderingContext2D) => void): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = wide;
  canvas.height = tall;
  paint(canvas.getContext('2d')!);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function wallpaper({ wall, print, pattern }: Look): Texture {
  const texture = painted(128, 128, (pen) => {
    pen.fillStyle = wall;
    pen.fillRect(0, 0, 128, 128);
    pen.fillStyle = pen.strokeStyle = print;
    if (pattern === 'stripes') {
      pen.fillRect(12, 0, 34, 128);
      pen.fillRect(76, 0, 34, 128);
      pen.fillRect(54, 0, 4, 128);
      pen.fillRect(118, 0, 4, 128);
    } else if (pattern === 'tiles') {
      pen.lineWidth = 4;
      for (const at of [0, 64]) {
        pen.strokeRect(at, 0, 64, 64);
        pen.strokeRect(at, 64, 64, 64);
      }
    } else {
      for (const [x, y] of [[32, 32], [96, 96]] as const) {
        pen.beginPath();
        if (pattern === 'spots') pen.arc(x, y, 13, 0, 7);
        else {
          const points = pattern === 'stars' ? 10 : 4;
          for (let i = 0; i < points; i++) {
            const out = pattern === 'stars' ? (i % 2 ? 8 : 19) : i % 2 ? 15 : 27;
            pen.lineTo(x + Math.sin((i / points) * Math.PI * 2) * out, y - Math.cos((i / points) * Math.PI * 2) * out);
          }
        }
        pen.fill();
      }
    }
  });
  texture.wrapS = texture.wrapT = RepeatWrapping;
  return texture;
}

function boards(room: Room, { floor, rug, pattern }: Look): Texture {
  const { wide, tall } = room;
  return painted(wide * FINE, tall * FINE, (pen) => {
    pen.fillStyle = floor;
    pen.fillRect(0, 0, wide * FINE, tall * FINE);
    for (let y = 0; y < tall; y++) {
      for (let x = 0; x < wide; x++) {
        // Every other square is a shade darker, so that steps can be counted.
        if ((x + y) % 2) {
          pen.fillStyle = 'rgb(20 5 50 / 0.13)';
          pen.fillRect(x * FINE, y * FINE, FINE, FINE);
        }
        if (pattern === 'tiles') continue;
        pen.fillStyle = 'rgb(30 5 40 / 0.22)';
        for (let i = 0; i < 3; i++) {
          pen.fillRect(x * FINE, (y + i / 3) * FINE, FINE, 2);
          if ((x * 5 + y * 3 + i * 2) % 4 === 0) pen.fillRect((x + 0.5) * FINE, (y + i / 3) * FINE, 2, FINE / 3);
        }
      }
    }
    if (pattern === 'tiles') {
      pen.strokeStyle = 'rgb(255 255 255 / 0.25)';
      pen.lineWidth = 3;
      for (let i = 0; i < wide * tall; i++) pen.strokeRect((i % wide) * FINE, Math.floor(i / wide) * FINE, FINE, FINE);
    }
    if (!rug) return;
    const edge = FINE * 0.7;
    const [w, h] = [wide * FINE - edge * 2, tall * FINE - edge * 2];
    pen.globalAlpha = 0.9;
    pen.fillStyle = '#fbe9c8';
    for (let y = edge + 6; y < edge + h; y += 14) {
      pen.fillRect(edge - 14, y, 14, 5);
      pen.fillRect(edge + w, y, 14, 5);
    }
    pen.fillStyle = rug;
    pen.fillRect(edge, edge, w, h);
    pen.strokeStyle = '#fbe9c8';
    pen.lineWidth = 7;
    pen.strokeRect(edge + 20, edge + 20, w - 40, h - 40);
    pen.lineWidth = 3;
    pen.strokeRect(edge + 34, edge + 34, w - 68, h - 68);
    pen.fillStyle = 'rgb(20 5 50 / 0.12)';
    for (let i = 0; i < wide * tall; i++) {
      const x = i % wide;
      const y = Math.floor(i / wide);
      if ((x + y) % 2 === 0) continue;
      const from = [Math.max(x * FINE, edge), Math.max(y * FINE, edge)] as const;
      pen.fillRect(...from, Math.min((x + 1) * FINE, edge + w) - from[0], Math.min((y + 1) * FINE, edge + h) - from[1]);
    }
  });
}

const night = (): Texture =>
  painted(128, 160, (pen) => {
    const sky = pen.createLinearGradient(0, 0, 0, 160);
    sky.addColorStop(0, '#2c3f86');
    sky.addColorStop(1, '#7f8fd0');
    pen.fillStyle = sky;
    pen.fillRect(0, 0, 128, 160);
    pen.fillStyle = '#fff6d8';
    pen.beginPath();
    pen.arc(86, 46, 19, 0, 7);
    pen.fill();
    pen.fillStyle = '#eef3ff';
    pen.beginPath();
    pen.ellipse(40, 160, 90, 34, 0, 0, 7);
    pen.fill();
    for (let i = 0; i < 26; i++) {
      pen.beginPath();
      pen.arc((i * 47) % 128, (i * 71) % 160, 1.5 + (i % 3), 0, 7);
      pen.fill();
    }
  });

/** Squares across and down, as places. The middle of the room is the middle of everything. */
export const place = (room: Room, at: number): readonly [number, number] => [(at % room.wide) + 0.5 - room.wide / 2, Math.floor(at / room.wide) + 0.5 - room.tall / 2];

/** Which wall a mouse hole is in, as a turn. */
export function wallOf(room: Room, at: number): { readonly turn: number; readonly out: readonly [number, number] } {
  if (at < room.wide) return { turn: 0, out: [0, -1] };
  return at % room.wide === 0 ? { turn: FLAT, out: [-1, 0] } : { turn: -FLAT, out: [1, 0] };
}

export interface Pieces {
  readonly kind: Kind;
  readonly x: number;
  readonly y: number;
  readonly wide: number;
  readonly deep: number;
}

/** The furniture in a plan. Each letter has to fill a rectangle. */
export function pieces({ map }: Plan, look: Look): Pieces[] {
  const letters = [...new Set(map.join('').match(/[A-Z]/g) ?? [])];
  return letters.map((letter) => {
    const squares = map.flatMap((row, y) => [...row].flatMap((mark, x) => (mark === letter ? [[x, y] as const] : [])));
    const x = Math.min(...squares.map(([one]) => one));
    const y = Math.min(...squares.map(([, one]) => one));
    const wide = Math.max(...squares.map(([one]) => one)) - x + 1;
    const deep = Math.max(...squares.map(([, one]) => one)) - y + 1;
    const kind = look.pieces[letter];
    if (!kind) throw new Error(`Nobody has said what ${letter} is`);
    if (squares.length !== wide * deep) throw new Error(`The ${kind} is an odd shape`);
    return { kind, x, y, wide, deep };
  });
}

/** The room with nobody in it. */
export function scenery(plan: Plan, room: Room, look: Look): Group {
  const { wide, tall } = room;
  const group = new Group();
  const floor = new Mesh(new PlaneGeometry(wide, tall).rotateX(-FLAT), new MeshStandardMaterial({ map: boards(room, look), roughness: 0.85 }));
  floor.receiveShadow = true;
  group.add(floor);

  const paper = wallpaper(look);
  const wall = (long: number, x: number, z: number, turn: number): void => {
    const shape = new PlaneGeometry(long, WALL);
    const uv = shape.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * long, uv.getY(i) * WALL);
    const mesh = new Mesh(shape, new MeshStandardMaterial({ map: paper, roughness: 0.95 }));
    mesh.position.set(x, WALL / 2, z);
    mesh.rotation.y = turn;
    mesh.receiveShadow = true;
    group.add(mesh);
  };
  wall(wide, 0, -tall / 2, 0);
  wall(tall, -wide / 2, 0, FLAT);
  wall(tall, wide / 2, 0, -FLAT);

  const trim = new Parts();
  trim.add(box(wide, 0.16, 0.04, 0.01), SKIRT, { at: [0, 0.08, -tall / 2 + 0.02] }).pair(() => box(0.04, 0.16, tall, 0.01), SKIRT, { at: [wide / 2 - 0.02, 0.08, 0] });
  trim.add(box(wide + 0.36, 0.12, 0.2, 0.02), SKIRT, { at: [0, WALL + 0.02, -tall / 2 - 0.08] }).pair(() => box(0.18, 0.12, tall + 0.2, 0.02), SKIRT, { at: [wide / 2 + 0.09, WALL + 0.02, 0] });
  trim.pair(() => box(0.18, WALL, 0.1, 0.02), SKIRT, { at: [wide / 2 + 0.09, WALL / 2, tall / 2 + 0.05] }).add(box(wide + 0.36, 0.3, 0.14, 0.03), '#7a4632', { at: [0, -0.16, tall / 2 + 0.07] });
  // Fairy lights along the back wall.
  const bulbs = wide * 3;
  for (let i = 0; i <= bulbs; i++) {
    const along = i / bulbs;
    const sag = Math.abs(Math.sin(along * Math.PI * (wide / 2)));
    trim.add(ball(0.045, 8), ['#ffd873', '#ff7d6e', '#7fe0f0', '#ff9fd0'][i % 4]!, { at: [(along - 0.5) * (wide - 0.1), WALL - 0.08 - sag * 0.2, -tall / 2 + 0.07], glow: true });
  }
  group.add(trim.build());

  const furnished = pieces(plan, look);
  for (const { kind, x, y, wide: w, deep } of furnished) {
    const thing = furniture(kind, w, deep);
    thing.position.set(x + w / 2 - wide / 2, 0, y + deep / 2 - tall / 2);
    group.add(thing);
  }

  // He comes down the chimney.
  const hearth = room.walk[0];
  if (hearth !== undefined && hearth < wide) {
    const fire = furniture('fireplace', 1.3, 0.6);
    fire.position.set(place(room, hearth)[0], 0, -tall / 2 + 0.02);
    group.add(fire);
  }

  // A window wherever there are two bare squares of back wall.
  const bare = (x: number): boolean => x >= 0 && x < wide && plan.map[0]![x] !== '@' && !/[1-3]/.test(plan.map[0]![x]!) && Math.abs((hearth ?? 99) - x) > 1 && !furnished.some((one) => one.y === 0 && TALL.has(one.kind) && x >= one.x && x < one.x + one.wide);
  let hung = 0;
  for (let x = 0; x < wide - 1 && hung < 2; x++) {
    if (!bare(x) || !bare(x + 1)) continue;
    const frame = new Group();
    frame.add(new Parts().add(box(1.3, 1.24, 0.07, 0.02), SKIRT, { at: [0, 1.22, 0] }).add(box(1.5, 0.08, 0.2, 0.02), SKIRT, { at: [0, 0.6, 0.06] }).build());
    const pane = new Mesh(new PlaneGeometry(1.1, 1.04), new MeshBasicMaterial({ map: night(), toneMapped: false }));
    pane.position.set(0, 1.22, 0.04);
    frame.add(pane);
    const curtain = look.rug ?? look.print;
    frame.add(
      new Parts()
        .add(box(0.05, 1.04, 0.03, 0.01), SKIRT, { at: [0, 1.22, 0.05] })
        .add(box(1.1, 0.05, 0.03, 0.01), SKIRT, { at: [0, 1.22, 0.05] })
        .add(rod(0.025, 0.025, 1.7), '#eab64a', { at: [0, 1.88, 0.1], turn: [0, 0, FLAT] })
        .pair(() => box(0.22, 1.2, 0.09, 0.04), curtain, { at: [0.66, 1.28, 0.09] })
        .pair(() => box(0.1, 1.14, 0.08, 0.04), curtain, { at: [0.52, 1.3, 0.08] })
        .build(),
    );
    frame.position.set(x + 1 - wide / 2, 0, -tall / 2 + 0.03);
    group.add(frame);
    hung++;
    x += 2;
  }

  for (const [at, isCreaky] of room.creaky.entries()) {
    if (!isCreaky) continue;
    const [x, z] = place(room, at);
    const planks = new Parts();
    for (const i of [-1, 0, 1]) {
      planks.add(box(0.86, 0.05, 0.25, 0.012), i ? '#e3a868' : '#f0bd7f', { at: [i * 0.03, 0.035, i * 0.29], turn: [i * 0.05, i * 0.05, i === 0 ? 0.05 : -0.04] });
      planks.pair(() => rod(0.022, 0.022, 0.03, 8), '#4a3040', { at: [0.36, 0.075, i * 0.29] });
    }
    planks.add(box(0.3, 0.012, 0.02, 0.002), '#7a4632', { at: [0.08, 0.07, 0.03], turn: [0, 0.5, 0.05] }).add(box(0.2, 0.012, 0.02, 0.002), '#7a4632', { at: [-0.1, 0.066, -0.04], turn: [0, -0.4, 0.05] });
    const creak = planks.build();
    creak.position.set(x, 0, z);
    group.add(creak);
  }
  return group;
}

/** A mouse hole in its wall. */
export function burrow(room: Room, at: number, home: boolean, lit: boolean): Group {
  const group = new Group();
  const { turn, out } = wallOf(room, at);
  const [x, z] = place(room, at);
  const front = hole(home, lit);
  front.position.set(x + out[0] * 0.49, 0, z + out[1] * 0.49);
  front.rotation.y = turn;
  const mat = new Mesh(doormat(), new MeshBasicMaterial({ color: home ? '#d23a4c' : lit ? '#ffcf66' : '#8a6a4a', transparent: true, opacity: lit || home ? 0.85 : 0.6, depthWrite: false }));
  mat.position.set(x, 0.012, z);
  mat.rotation.y = turn;
  mat.renderOrder = 1;
  group.add(front, mat);
  return group;
}

/** Free everything a group holds on the graphics card, besides the paint that is shared. */
export function clear(group: Group): void {
  group.traverse((one) => {
    if (!(one instanceof Mesh)) return;
    (one.geometry as PlaneGeometry).dispose();
    const material = one.material as MeshBasicMaterial;
    if (material.vertexColors) return;
    material.map?.dispose();
    material.dispose();
  });
}
