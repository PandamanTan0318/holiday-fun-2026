/** The second hand itself: a white glove inside a dial that reaches 100 units each way from its middle. */
export const REACH = 100;
/** How far from the middle the glove can go. */
const LIMIT = 94;
/** Units a second under the arrow keys, at first and after a moment. A tap should be a nudge. */
const CREEP = 55;
const WALK = 235;
const GATHER = 0.2;

export interface Hand {
  readonly x: number;
  readonly y: number;
  /** How far it moved since the last step. */
  readonly dx: number;
  readonly dy: number;
  readonly down: boolean;
  /** True for the one step in which it was pressed or let go. */
  readonly pressed: boolean;
  readonly released: boolean;
}

/** Turns a pointer, a finger or the keys into the same hand. */
export class Glove {
  /** Where the pointer wants the hand. */
  private x = 0;
  private y = 0;
  private lastX = 0;
  private lastY = 0;
  private held = false;
  private presses = 0;
  private releases = 0;
  private wasDown = false;
  /** Which way the arrow keys lean, from -1 to 1. */
  walkX = 0;
  walkY = 0;
  private walking = 0;

  /** `jump` for a finger that lands somewhere new, which has not dragged anything on its way. */
  move(x: number, y: number, jump = false): void {
    const far = Math.hypot(x, y);
    const pull = far > LIMIT ? LIMIT / far : 1;
    this.x = x * pull;
    this.y = y * pull;
    if (jump) {
      this.lastX = this.x;
      this.lastY = this.y;
    }
  }

  press(): void {
    if (this.held) return;
    this.held = true;
    this.presses++;
  }

  letGo(): void {
    if (!this.held) return;
    this.held = false;
    this.releases++;
  }

  /** Forget taps nobody has asked about yet. */
  forget(): void {
    this.presses = this.releases = 0;
    this.wasDown = this.held;
    this.lastX = this.x;
    this.lastY = this.y;
  }

  /** Count a hand that's already down as just pressed. */
  renew(): void {
    this.wasDown = false;
    this.presses = this.held ? 1 : 0;
  }

  /** The hand for the next step. A tap shorter than a step still counts. */
  step(seconds: number): Hand {
    if (this.walkX || this.walkY) {
      const lean = Math.hypot(this.walkX, this.walkY);
      const far = (CREEP + (WALK - CREEP) * this.walking / GATHER) * seconds;
      this.walking = Math.min(GATHER, this.walking + seconds);
      this.move(this.x + (this.walkX / lean) * far, this.y + (this.walkY / lean) * far);
      // It keeps its speed through a change of direction, for shaking and stroking.
    } else this.walking = Math.max(0, this.walking - seconds);
    const pressed = this.presses > 0 && !this.wasDown;
    if (pressed) this.presses--;
    // Down for at least the step it was pressed in.
    const down = pressed || (this.held && this.presses === 0);
    const released = this.wasDown && !down;
    if (released) this.releases = 0;
    this.wasDown = down;
    const hand = { x: this.x, y: this.y, dx: this.x - this.lastX, dy: this.y - this.lastY, down, pressed, released };
    this.lastX = this.x;
    this.lastY = this.y;
    return hand;
  }
}

export const IDLE: Hand = { x: 0, y: 0, dx: 0, dy: 0, down: false, pressed: false, released: false };
