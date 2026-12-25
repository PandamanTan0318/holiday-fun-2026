/** Balsa, a rubber stamp, a wireless with a brass band on it. */
export const TUNE: readonly (readonly [step: number, long: number])[] = [
  [-5, 1], [-1, 1], [0, 1.5], [0, 0.5], [0, 0.5], [-1, 0.5], [0, 0.5], [2, 0.5], [2, 1], [0, 1],
  [0, 1], [4, 1], [7, 1.5], [4, 0.5], [4, 0.5], [2, 0.5], [0, 0.5], [-1, 0.5], [0, 2],
];
const BEAT = 0.52;
export class Noise {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  private away = false;
  private tune: GainNode | null = null;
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
    if (this.tune && this.context) this.tune.gain.setTargetAtTime(0, this.context.currentTime, 0.1);
    this.tune = null;
  }
  private start(): AudioContext | null {
    if (!this.on || this.away) return null;
    try {
      if (!this.context) {
        this.context = new AudioContext();
        this.out = this.context.createGain();
        this.out.gain.value = 0.5;
        this.out.connect(this.context.createDynamicsCompressor()).connect(this.context.destination);
      }
      if (this.context.state !== 'running') void this.context.resume().catch(() => undefined);
      return this.context;
    } catch {
      return null;
    }
  }
  private note(step: number, at: number, long: number, loud: number, kind: 'wood' | 'band' | 'bell', sung = false): void {
    const context = this.start();
    if (!context) return;
    if (sung && !this.tune) {
      this.tune = context.createGain();
      this.tune.connect(this.out!);
    }
    const now = context.currentTime + 0.01 + at;
    const pitch = 392 * 2 ** (step / 12);
    const parts: readonly (readonly [OscillatorType, number, number])[] = kind === 'wood' ? [['sine', 1, 0.8], ['triangle', 2.7, 0.25]] : kind === 'bell' ? [['sine', 1, 0.5], ['sine', 2.76, 0.2], ['sine', 5.4, 0.08]] : [['sawtooth', 1, 0.16], ['triangle', 1, 0.4], ['sine', 2, 0.14]];
    for (const [shape, times, share] of parts) {
      const string = context.createOscillator();
      const level = context.createGain();
      string.type = shape;
      string.frequency.setValueAtTime(pitch * times, now);
      if (kind === 'wood') string.frequency.exponentialRampToValueAtTime(pitch * times * 0.6, now + 0.07);
      level.gain.setValueAtTime(0, now);
      level.gain.linearRampToValueAtTime(loud * share, now + (kind === 'band' ? 0.05 : 0.003));
      if (kind === 'band') level.gain.setTargetAtTime(0, now + long * 0.85, 0.06);
      else level.gain.setTargetAtTime(0, now + 0.01, kind === 'wood' ? 0.03 : 0.35);
      let end: AudioNode = level;
      if (kind === 'band') {
        const soft = context.createBiquadFilter();
        soft.type = 'lowpass';
        soft.frequency.value = 1500;
        level.connect(soft);
        end = soft;
      }
      string.connect(level);
      end.connect(sung ? this.tune! : this.out!);
      string.start(now);
      string.stop(now + (kind === 'bell' ? 2.2 : long + 0.5));
    }
  }
  /** One going up: a knock for the building, and a chime for how pleased everybody is. */
  build(worth: number): void {
    this.note(-14, 0, 0.1, 0.9, 'wood');
    this.note(-7, 0.09, 0.1, 0.6, 'wood');
    if (worth > 1) [0, 4, 7, 11, 14].slice(0, Math.min(5, Math.ceil(worth / 2))).forEach((step, i) => this.note(step + 5, 0.16 + i * 0.07, 0.4, 0.3, 'bell'));
    if (worth < 0) [2, 1].forEach((step, i) => this.note(step - 12, 0.18 + i * 0.16, 0.14, 0.45, 'band'));
  }
  pick(): void {
    this.note(5, 0, 0.05, 0.3, 'wood');
  }
  stamp(): void {
    this.note(-22, 0, 0.12, 1, 'wood');
    this.note(-3, 0.02, 0.05, 0.3, 'wood');
  }
  crash(): void {
    [-10, -15, -12, -19, -17, -24].forEach((step, i) => this.note(step, i * 0.055, 0.1, 0.8, 'wood'));
  }
  knock(): void {
    [0, 0.17, 0.34].forEach((at) => this.note(-12, at, 0.08, 0.7, 'wood'));
  }
  star(): void {
    [12, 19, 24, 28].forEach((step, i) => this.note(step, i * 0.16, 1, 0.25, 'bell'));
  }
  carol(): void {
    this.hush();
    let at = 0.1;
    for (const [step, long] of TUNE) {
      this.note(step, at, long * BEAT, 0.6, 'band', true);
      this.note(step > 2 ? 0 : step - (step > 0 ? 7 : 8), at, long * BEAT, 0.3, 'band', true);
      at += long * BEAT;
    }
  }
}
