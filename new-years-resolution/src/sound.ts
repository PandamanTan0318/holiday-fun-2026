/** A small computer, which gets better at being a piano as the year gets clearer. */
export class Noise {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  /** The song goes through its own, so it can be stopped. */
  private tune: GainNode | null = null;
  /** From 0, a doorbell, to 1. */
  clear = 0;
  constructor(private on: boolean) {}
  get playing(): boolean {
    return this.on;
  }
  set playing(on: boolean) {
    this.on = on;
    if (this.out && this.context) this.out.gain.setTargetAtTime(on ? 0.5 : 0, this.context.currentTime, 0.02);
  }
  /** Nobody’s listening, or they are again. */
  wait(waiting: boolean): void {
    if (this.context) void (waiting ? this.context.suspend() : this.context.resume()).catch(() => undefined);
  }
  hush(): void {
    if (this.tune && this.context) this.tune.gain.setTargetAtTime(0, this.context.currentTime, 0.06);
    this.tune = null;
  }
  private note(steps: number, at: number, long: number, loud: number, sung = false): void {
    if (!this.on) return;
    try {
      if (!this.context) {
        this.context = new AudioContext();
        this.out = this.context.createGain();
        this.out.gain.value = 0.5;
        this.out.connect(this.context.createDynamicsCompressor()).connect(this.context.destination);
      }
      const context = this.context;
      if (context.state !== 'running') void context.resume().catch(() => undefined);
      if (sung && !this.tune) {
        this.tune = context.createGain();
        this.tune.connect(this.out!);
      }
      const now = context.currentTime + 0.01 + at;
      const pitch = 220 * 2 ** (steps / 12);
      const strings: readonly (readonly [OscillatorType, number, number])[] = [['square', 1, 0.22 * (1 - this.clear)], ['triangle', 1, 0.2 + this.clear * 0.6], ['sine', 2, this.clear * 0.25], ['sine', 3.01, this.clear * 0.09]];
      for (const [shape, times, share] of strings) {
        if (share < 0.02) continue;
        const string = context.createOscillator();
        const level = context.createGain();
        string.type = shape;
        string.frequency.value = pitch * times;
        level.gain.setValueAtTime(0, now);
        level.gain.linearRampToValueAtTime(loud * share, now + 0.006);
        level.gain.setTargetAtTime(0, now + 0.012, (long * (0.25 + this.clear * 0.3)) / times);
        string.connect(level).connect(sung ? this.tune! : this.out!);
        string.start(now);
        string.stop(now + long * 3);
      }
    } catch {
      // No sound, then.
    }
  }
  /** Smaller squares are higher, and so are lighter ones. */
  split(depth: number, light: number): void {
    const scale = [0, 2, 4, 7, 9];
    const at = depth * 2 + Math.round(light * 4);
    this.note(scale[at % 5]! + 12 * Math.floor(at / 5), 0, 0.25, 0.5);
  }
  right(worth: number): void {
    [0, 4, 7, 12, 16, 19].slice(0, 3 + worth).forEach((step, i) => this.note(step + 12, i * 0.08, 0.5, 0.55));
  }
  wrong(): void {
    [3, 2].forEach((step, i) => this.note(step, i * 0.16, 0.35, 0.6));
  }
  /** The first line of the song. It’s the only one anybody knows. */
  song(): void {
    this.hush();
    let at = 0;
    for (const [step, long] of [[-5, 1], [0, 1.5], [0, 0.5], [0, 1], [4, 1], [2, 1.5], [0, 0.5], [2, 1], [4, 1], [0, 1.5], [0, 0.5], [4, 1], [7, 1], [9, 3]] as const) {
      this.note(step + 12, at, long * 0.6, 0.6, true);
      this.note(step + (step > 4 ? -5 : -7), at, long * 0.6, 0.25, true);
      at += long * 0.36;
    }
  }
}
