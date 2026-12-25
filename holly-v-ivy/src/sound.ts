/** Strings plucked by leaves, a small organ, and a choir of windows. */
type Voice = 'pluck' | 'organ' | 'choir';
/** Half-steps from G, and how long, for the whole tune. It’s in three. */
export const TUNE: readonly (readonly [step: number, long: number])[] = [
  [0, 1], [0, 0.5], [0, 0.5], [0, 1], [9, 1], [7, 1], [4, 2],
  [0, 1], [0, 0.5], [0, 0.5], [0, 1], [9, 1], [7, 3],
  [7, 0.5], [5, 0.5], [4, 0.5], [2, 0.5], [0, 1], [4, 0.5], [4, 0.5], [-3, 1], [-3, 1], [-5, 1],
  [0, 0.5], [2, 0.5], [4, 1], [5, 1], [4, 1], [2, 1], [0, 3],
];
export const BEAT = 0.42;
export const LONG = TUNE.reduce((sum, [, long]) => sum + long, 0) * BEAT;

export class Noise {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  private tune: GainNode | null = null;
  /** Nobody’s looking, so nobody’s listening. */
  private away = false;
  constructor(private on: boolean) {}
  get playing(): boolean {
    return this.on;
  }
  set playing(on: boolean) {
    this.on = on;
    if (this.out && this.context) this.out.gain.setTargetAtTime(on ? 0.5 : 0, this.context.currentTime, 0.02);
  }
  wait(waiting: boolean): void {
    this.away = waiting;
    if (this.context) void (waiting ? this.context.suspend() : this.context.resume()).catch(() => undefined);
  }
  hush(): void {
    if (this.tune && this.context) this.tune.gain.setTargetAtTime(0, this.context.currentTime, 0.08);
    this.tune = null;
  }
  private note(step: number, at: number, long: number, loud: number, voice: Voice = 'pluck', sung = false): void {
    // The carol’s kept going without a sound, so that it can be turned up part way.
    if (this.away || (!this.on && !sung)) return;
    try {
      if (!this.context) {
        this.context = new AudioContext();
        this.out = this.context.createGain();
        this.out.gain.value = this.on ? 0.5 : 0;
        this.out.connect(this.context.createDynamicsCompressor()).connect(this.context.destination);
      }
      const context = this.context;
      if (context.state !== 'running') void context.resume().catch(() => undefined);
      if (sung && !this.tune) {
        this.tune = context.createGain();
        this.tune.connect(this.out!);
      }
      const now = context.currentTime + 0.01 + at;
      const pitch = 392 * 2 ** (step / 12);
      const parts: readonly (readonly [OscillatorType, number, number])[] =
        voice === 'pluck' ? [['triangle', 1, 0.7], ['sawtooth', 1.002, 0.1], ['sine', 2, 0.25], ['sine', 4, 0.06]] : voice === 'organ' ? [['sine', 0.5, 0.35], ['sine', 1, 0.45], ['sine', 2, 0.25], ['sine', 3, 0.12], ['triangle', 4, 0.05]] : [['triangle', 1, 0.4], ['triangle', 1.006, 0.35], ['sine', 2.01, 0.12]];
      for (const [shape, times, share] of parts) {
        const string = context.createOscillator();
        const level = context.createGain();
        string.type = shape;
        string.frequency.value = pitch * times;
        level.gain.setValueAtTime(0, now);
        if (voice === 'pluck') {
          level.gain.linearRampToValueAtTime(loud * share, now + 0.004);
          level.gain.setTargetAtTime(0, now + 0.01, (long * 0.35) / Math.sqrt(times));
        } else {
          level.gain.linearRampToValueAtTime(loud * share, now + (voice === 'choir' ? 0.18 : 0.03));
          level.gain.setTargetAtTime(0, now + long, voice === 'choir' ? 0.2 : 0.06);
        }
        string.connect(level).connect(sung ? this.tune! : this.out!);
        string.start(now);
        string.stop(now + long * 2.5 + 0.6);
      }
    } catch {
      // No sound, then.
    }
  }
  /** Higher up the wall is a higher note. The holly’s an octave down, being woody. */
  grow(up: number, holly: boolean): void {
    const scale = [0, 2, 4, 7, 9];
    const at = Math.max(0, Math.round(up * 9));
    this.note(scale[at % 5]! + 12 * Math.floor(at / 5) - (holly ? 17 : 5), 0, 0.5, 0.6);
  }
  turn(many: number, holly: boolean): void {
    [0, 4, 7, 12, 16].slice(0, 2 + many).forEach((step, i) => this.note(step - (holly ? 15 : 0), 0.08 + i * 0.06, 0.4, 0.4));
  }
  gift(): void {
    [0, 7, 12, 16].forEach((step, i) => this.note(step, i * 0.05, 0.7, 0.35));
  }
  organ(): void {
    ([[-12, 0], [0, 0], [4, 0], [7, 0], [9, 0.35], [7, 0.55], [4, 0.75], [0, 0.95]] as const).forEach(([step, at]) => this.note(step, at, at ? 0.18 : 1.1, 0.3, 'organ'));
  }
  sing(pane: number): void {
    const root = [0, 5, 7, -5, 2, 4, -3][pane % 7]!;
    [root - 12, root - 5, root, root + 4].forEach((step) => this.note(step, 0, 1, 0.22, 'choir'));
  }
  deer(): void {
    [0, 0.13, 0.26, 0.5, 0.63, 0.76].forEach((at) => this.note(-29, at, 0.1, 0.7));
  }
  end(won: boolean): void {
    (won ? [0, 4, 7, 12, 16] : [4, 2, 0, -5]).forEach((step, i) => this.note(step, i * 0.12, 0.9, 0.45));
  }
  /** A whole verse of it. The more verses, the more of them singing. */
  carol(verse: number): void {
    this.hush();
    let at = 0.05;
    for (const [step, long] of TUNE) {
      this.note(step, at, long * BEAT, 0.5, 'pluck', true);
      this.note(step - 12, at, long * BEAT * 0.9, 0.18 + verse * 0.02, 'choir', true);
      if (verse > 1) this.note(step - (step > 4 ? 3 : step > 0 ? 4 : 5), at, long * BEAT * 0.9, 0.14, 'choir', true);
      at += long * BEAT;
    }
  }
}
