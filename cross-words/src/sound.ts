/** A pencil, a spoon on a glass, and some singing from the other room. The tune’s “Deck the Halls”, which nobody owns. */
export const TUNE: readonly (readonly (readonly [step: number, long: number])[])[] = [
  [[7, 1.5], [5, 0.5], [4, 1], [2, 1], [0, 1], [2, 1], [4, 1], [0, 1]],
  [[2, 0.5], [4, 0.5], [5, 0.5], [2, 0.5], [4, 1.5], [2, 0.5], [0, 1], [-1, 1], [0, 2]],
  [[2, 1.5], [4, 0.5], [5, 1], [2, 1], [4, 1.5], [5, 0.5], [7, 1], [2, 1]],
  [[9, 0.5], [9, 0.5], [9, 0.5], [9, 0.5], [7, 1.5], [5, 0.5], [4, 1], [2, 1], [0, 2]],
];
const BEAT = 0.3;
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
  write(): void {
    [0, 0.06].forEach((at, i) => this.rush(at, 0.05, 0.3, 2600 + i * 900 + Math.random() * 500));
  }
  rub(): void {
    [0, 0.07, 0.14].forEach((at) => this.rush(at, 0.05, 0.22, 900));
  }
  /** Somebody’d like everybody’s attention. */
  ting(): void {
    [1, 2.76, 5.4].forEach((times, i) => this.note(1174 * times, 0, 0.9 / (i + 1), 0.12 / (i + 1), 'sine'));
  }
  wrong(): void {
    [330, 294].forEach((hertz, i) => this.note(hertz, i * 0.13, 0.12, 0.16, 'triangle'));
  }
  knock(): void {
    [0, 0.17, 0.34].forEach((at) => {
      this.note(150, at, 0.09, 0.8, 'sine', 80);
      this.rush(at, 0.03, 0.5, 700, 'lowpass');
    });
  }
  sing(line: number, from = 0): number {
    let at = from;
    for (const [step, long] of TUNE[line % TUNE.length]!) {
      const pitch = 349.23 * 2 ** (step / 12);
      this.note(pitch, at, long * BEAT, 0.24, 'triangle');
      this.note(pitch / 2, at, long * BEAT, 0.16, 'triangle');
      this.note(pitch * 1.005, at + 0.014, long * BEAT, 0.05, 'sawtooth');
      at += long * BEAT;
    }
    return at;
  }
  verse(): void {
    TUNE.reduce((at, _, line) => this.sing(line, at), 0.6);
  }
}
