/** Boots, holly, mincemeat, and a verse that nobody’s going to stop singing until they get some. */
export const TUNE: readonly (readonly (readonly [step: number, long: number])[])[] = [
  [[-5, 1], [0, 1], [0, 0.5], [2, 0.5], [0, 0.5], [-1, 0.5], [-3, 1], [-3, 1]],
  [[-3, 1], [2, 1], [2, 0.5], [4, 0.5], [2, 0.5], [0, 0.5], [-1, 1], [-5, 1]],
  [[-5, 1], [4, 1], [4, 0.5], [5, 0.5], [4, 0.5], [2, 0.5], [0, 1], [-3, 1]],
  [[-5, 0.5], [-5, 0.5], [-3, 1], [2, 1], [-1, 1], [0, 2]],
];
const BEAT = 0.36;
export class Noise {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  private hiss: AudioBuffer | null = null;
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
  private start(): AudioContext | null {
    if (!this.on || this.away) return null;
    try {
      if (!this.context) {
        this.context = new AudioContext();
        this.out = this.context.createGain();
        this.out.gain.value = 0.5;
        this.out.connect(this.context.createDynamicsCompressor()).connect(this.context.destination);
        this.hiss = this.context.createBuffer(1, this.context.sampleRate, this.context.sampleRate);
        const all = this.hiss.getChannelData(0);
        for (let i = 0; i < all.length; i += 1) all[i] = Math.random() * 2 - 1;
      }
      if (this.context.state !== 'running') void this.context.resume().catch(() => undefined);
      return this.context;
    } catch {
      return null;
    }
  }
  private rush(at: number, long: number, loud: number, pitch: number, kind: BiquadFilterType = 'bandpass'): void {
    const context = this.start();
    if (!context) return;
    const now = context.currentTime + 0.01 + at;
    const from = context.createBufferSource();
    const only = context.createBiquadFilter();
    const level = context.createGain();
    from.buffer = this.hiss;
    from.loop = true;
    only.type = kind;
    only.frequency.value = pitch;
    level.gain.setValueAtTime(loud, now);
    level.gain.setTargetAtTime(0, now + long * 0.2, long * 0.3);
    from.connect(only).connect(level).connect(this.out!);
    from.start(now, Math.random() * 0.5);
    from.stop(now + long * 2);
  }
  private note(hertz: number, at: number, long: number, loud: number, shape: OscillatorType, to = hertz): void {
    const context = this.start();
    if (!context) return;
    const now = context.currentTime + 0.01 + at;
    const voice = context.createOscillator();
    const level = context.createGain();
    voice.type = shape;
    voice.frequency.setValueAtTime(hertz, now);
    if (to !== hertz) voice.frequency.exponentialRampToValueAtTime(to, now + long);
    level.gain.setValueAtTime(0, now);
    level.gain.linearRampToValueAtTime(loud, now + 0.04);
    level.gain.setTargetAtTime(0, now + long * 0.75, long * 0.12);
    voice.connect(level).connect(this.out!);
    voice.start(now);
    voice.stop(now + long * 1.6);
  }
  step(many: number): void {
    for (let i = 0; i < Math.min(5, many); i += 1) this.rush(i * 0.07, 0.07, 0.5, 1500 + (i % 2) * 500);
  }
  holly(): void {
    [0, 0.04].forEach((at) => this.rush(at, 0.04, 0.35, 4200));
  }
  bang(): void {
    this.note(140, 0, 0.5, 1, 'sine', 30);
    this.rush(0, 0.5, 1.2, 600, 'lowpass');
    [0.35, 0.47, 0.55, 0.7, 0.92].forEach((at) => this.rush(at, 0.04, 0.4, 900));
  }
  ask(): void {
    [0, 0.09, 0.18].forEach((at, i) => this.note(500 + (i % 2) * 90, at, 0.08, 0.13, 'triangle'));
  }
  /** Three voices, or four when it’s the whole verse. */
  sing(line: number, from = 0): number {
    let at = from;
    for (const [step, long] of TUNE[line % TUNE.length]!) {
      const pitch = 349.23 * 2 ** (step / 12);
      const under = 349.23 * 2 ** ((step >= 2 ? step - 3 : step === 0 ? -3 : step - 5) / 12) / 2;
      this.note(pitch, at, long * BEAT, 0.26, 'triangle');
      this.note(pitch * 1.004, at + 0.012, long * BEAT, 0.1, 'sawtooth');
      this.note(under, at, long * BEAT, 0.24, 'triangle');
      at += long * BEAT;
    }
    return at;
  }
  verse(): void {
    TUNE.reduce((at, _, line) => this.sing(line, at), 0.2);
  }
}
