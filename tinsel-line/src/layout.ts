/** The toy train set as it lies on the mat: which squares hold what. */

/** North is away from the player, towards the wall. */
export const NORTH = 0;
export const EAST = 1;
export const SOUTH = 2;
export const WEST = 3;
export type Side = 0 | 1 | 2 | 3;
export const SIDES: readonly Side[] = [NORTH, EAST, SOUTH, WEST];

export const WIDE = 12;
export const DEEP = 9;
export const SQUARES = WIDE * DEEP;

/** Order matters: it is how layouts are saved and sent. */
export const PIECES = ['station', 'cottage', 'fir', 'snowman', 'hill', 'arch', 'lamp'] as const;
export type Piece = (typeof PIECES)[number];

/** The trunk of the Christmas tree stands here. */
export const TREE = { x: 2, z: 1, size: 2 } as const;

export const opposite = (side: Side): Side => ((side + 2) % 4) as Side;
export const square = (x: number, z: number): number => z * WIDE + x;
export const column = (at: number): number => at % WIDE;
export const row = (at: number): number => Math.floor(at / WIDE);

export const isTree = (at: number): boolean =>
  column(at) >= TREE.x && column(at) < TREE.x + TREE.size && row(at) >= TREE.z && row(at) < TREE.z + TREE.size;

/** The square on that side, or null past the edge of the mat. */
export function beside(at: number, side: Side): number | null {
  const x = column(at) + (side === EAST ? 1 : side === WEST ? -1 : 0);
  const z = row(at) + (side === SOUTH ? 1 : side === NORTH ? -1 : 0);
  return x >= 0 && x < WIDE && z >= 0 && z < DEEP ? square(x, z) : null;
}

export class Layout {
  /** For each square, a bit for each side that its track leads to. */
  private readonly links = new Uint8Array(SQUARES);
  private readonly pieces: (Piece | null)[] = Array.from({ length: SQUARES }, () => null);
  /** Which way each set of points is thrown. */
  private readonly thrown = new Uint8Array(SQUARES);

  /** The sides that the track on a square leads to. */
  sides(at: number): Side[] {
    return SIDES.filter((side) => this.leads(at, side));
  }

  leads(at: number, side: Side): boolean {
    return (this.links[at]! & (1 << side)) !== 0;
  }

  hasTrack(at: number): boolean {
    return this.links[at] !== 0;
  }

  piece(at: number): Piece | null {
    return this.pieces[at]!;
  }

  get empty(): boolean {
    return !this.links.some(Boolean) && !this.pieces.some(Boolean);
  }

  get tracks(): number {
    return this.links.reduce((count, links) => count + (links ? 1 : 0), 0);
  }

  /** Lay track between two squares that touch. False if it was there or cannot be. */
  connect(from: number, to: number): boolean {
    const side = SIDES.find((s) => beside(from, s) === to);
    if (side === undefined || isTree(from) || isTree(to) || this.leads(from, side)) return false;
    this.links[from]! |= 1 << side;
    this.links[to]! |= 1 << opposite(side);
    this.settle(from);
    this.settle(to);
    return true;
  }

  /** Lift everything off a square. */
  clear(at: number): boolean {
    if (!this.links[at] && !this.pieces[at]) return false;
    // What stands on the track comes off first, and the track with the next go.
    if (this.links[at] && this.pieces[at]) {
      this.pieces[at] = null;
      return true;
    }
    for (const side of this.sides(at)) {
      const other = beside(at, side)!;
      this.links[other]! &= ~(1 << opposite(side));
      this.settle(other);
    }
    this.links[at] = 0;
    this.pieces[at] = null;
    this.thrown[at] = 0;
    return true;
  }

  /** Whether a piece may stand on a square as it is now. */
  fits(at: number, piece: Piece): boolean {
    if (isTree(at)) return false;
    if (!this.links[at] || piece === 'hill') return true;
    return piece === 'arch' && this.straight(at) !== null;
  }

  place(at: number, piece: Piece): boolean {
    if (!this.fits(at, piece) || this.pieces[at] === piece) return false;
    this.pieces[at] = piece;
    return true;
  }

  /** 0 for track that runs north and south, 1 for east and west, null for any other. */
  straight(at: number): 0 | 1 | null {
    const links = this.links[at]!;
    if (links === 0b0101 || links === 0b0001 || links === 0b0100) return 0;
    if (links === 0b1010 || links === 0b0010 || links === 0b1000) return 1;
    return null;
  }

  isPoints(at: number): boolean {
    return this.sides(at).length === 3;
  }

  /** The side of a set of points that turns off the straight. */
  branch(at: number): Side | null {
    if (!this.isPoints(at)) return null;
    return this.sides(at).find((side) => !this.leads(at, opposite(side)))!;
  }

  isThrown(at: number): boolean {
    return this.thrown[at] === 1;
  }

  throwPoints(at: number): boolean {
    if (!this.isPoints(at)) return false;
    this.thrown[at] = this.thrown[at] ? 0 : 1;
    return true;
  }

  /** Where a train that comes in from `from` goes out. Null at the end of the line. */
  exit(at: number, from: Side): Side | null {
    const ways = this.sides(at).filter((side) => side !== from);
    if (ways.length < 2) return ways[0] ?? null;
    const branch = this.branch(at);
    if (branch === null) return opposite(from);
    if (from === branch) return ways[this.thrown[at]!]!;
    return this.isThrown(at) ? branch : opposite(from);
  }

  /** The side of a station that its platform is on: the first with straight track along it. */
  platform(at: number): Side | null {
    if (this.pieces[at] !== 'station') return null;
    for (const side of [SOUTH, EAST, WEST, NORTH] as const) {
      const track = beside(at, side);
      if (track === null || this.sides(track).length !== 2) continue;
      if (this.straight(track) === (side % 2 === 0 ? 1 : 0)) return side;
    }
    return null;
  }

  /** The stations whose platforms are along a square of track. */
  stationsAt(track: number): number[] {
    return SIDES.flatMap((side) => {
      const at = beside(track, side);
      return at !== null && this.platform(at) === opposite(side) ? [at] : [];
    });
  }

  /** A byte a square: four bits of track, three of piece, and the points. */
  encode(): string {
    const bytes = Array.from(this.links, (links, at) => {
      const piece = this.pieces[at]!;
      return links | ((piece ? PIECES.indexOf(piece) + 1 : 0) << 4) | (this.thrown[at]! << 7);
    });
    return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_');
  }

  /** Read a layout back. Null for text that is not one. */
  static decode(text: string): Layout | null {
    let bytes: string;
    try {
      bytes = atob(text.replaceAll('-', '+').replaceAll('_', '/'));
    } catch {
      return null;
    }
    if (bytes.length !== SQUARES) return null;
    const layout = new Layout();
    const byte = (at: number): number => bytes.charCodeAt(at);
    for (let at = 0; at < SQUARES; at++) {
      for (const side of [EAST, SOUTH] as const) {
        const other = beside(at, side);
        // Track that only one of its two squares knows about is damage.
        if (other !== null && byte(at) & (1 << side) && byte(other) & (1 << opposite(side))) layout.connect(at, other);
      }
    }
    for (let at = 0; at < SQUARES; at++) {
      const piece = PIECES[((byte(at) >> 4) & 7) - 1];
      if (piece) layout.place(at, piece);
      if (byte(at) >> 7) layout.throwPoints(at);
    }
    return layout;
  }

  /** Take off whatever the track on a square no longer has room for. */
  private settle(at: number): void {
    const piece = this.pieces[at]!;
    if (piece && !this.fits(at, piece)) this.pieces[at] = null;
    if (!this.isPoints(at)) this.thrown[at] = 0;
  }
}
