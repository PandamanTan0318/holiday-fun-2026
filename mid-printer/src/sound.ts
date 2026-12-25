import type { Noise as Kind } from './machine';

/** Holst’s tune, a line for each job, on the only thing that a printer’s got to sing with. */
const TUNE: readonly (readonly (readonly [step: number, long: number])[])[] = [
  [[4, 1.5], [5, 0.5], [7, 1], [4, 1], [2, 2], [0, 2]],
  [[2, 1.5], [4, 0.5], [2, 1], [-3, 1], [2, 3]],
  [[4, 1.5], [5, 0.5], [7, 1], [4, 1], [2, 2], [0, 2]],
  [[2, 1], [4, 1], [2, 1.5], [0, 0.5], [0, 3]],
];
const BEAT = 0.42;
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
  private note(hertz: number, at: number, long: number, loud: number, shape: OscillatorType = 'square', to = hertz): void {
    const context = this.start();
    if (!context) return;
    const now = context.currentTime + 0.01 + at;
    const voice = context.createOscillator();
    const level = context.createGain();
    voice.type = shape;
    voice.frequency.setValueAtTime(hertz, now);
    voice.frequency.exponentialRampToValueAtTime(to, now + long);
    level.gain.setValueAtTime(0, now);
    level.gain.linearRampToValueAtTime(loud, now + 0.006);
    level.gain.setTargetAtTime(0, now + long * 0.7, long * 0.12);
    voice.connect(level).connect(this.out!);
    voice.start(now);
    voice.stop(now + long * 1.5 + 0.05);
  }
  private rush(at: number, long: number, loud: number, pitch: number): void {
    const context = this.start();
    if (!context) return;
    const now = context.currentTime + 0.01 + at;
    const from = context.createBufferSource();
    const only = context.createBiquadFilter();
    const level = context.createGain();
    from.buffer = this.hiss;
    from.loop = true;
    only.type = 'bandpass';
    only.frequency.value = pitch;
    level.gain.setValueAtTime(loud, now);
    level.gain.setTargetAtTime(0, now + long * 0.6, long * 0.15);
    from.connect(only).connect(level).connect(this.out!);
    from.start(now);
    from.stop(now + long * 1.6);
  }
  play(kind: Kind): void {
    switch (kind) {
      case 'click': return this.note(320, 0, 0.04, 0.3, 'triangle', 200);
      case 'door': this.rush(0, 0.12, 0.5, 700); return this.note(120, 0.06, 0.08, 0.6, 'sine', 70);
      case 'heave': return this.rush(0, 0.2, 0.6, 1300);
      case 'rattle': return [0, 0.07, 0.14, 0.21].forEach((at) => this.rush(at, 0.04, 0.8, 2100));
      case 'clean': return [660, 880].forEach((hertz, i) => this.note(hertz, i * 0.1, 0.12, 0.16));
      case 'paper': return this.rush(0, 0.16, 0.5, 3600);
      case 'no': return this.note(170, 0, 0.14, 0.16);
      case 'on': return [440, 554, 659].forEach((hertz, i) => this.note(hertz, 0.1 + i * 0.12, 0.1, 0.13));
      case 'off': return this.note(300, 0, 0.5, 0.14, 'sawtooth', 50);
      case 'beep': return this.note(990, 0, 0.05, 0.13);
      case 'turn': return [0, 0.06, 0.12].forEach((at) => this.note(240, at, 0.03, 0.3, 'triangle', 180));
      case 'print': for (let i = 0; i < 6; i += 1) this.rush(i * 0.13, 0.09, 0.5, i % 2 ? 1500 : 1100);
    }
  }
  /** Its line of the carol. */
  sing(line: number): void {
    let at = 0.15;
    for (const [step, long] of TUNE[line % TUNE.length]!) {
      this.note(349.23 * 2 ** (step / 12), at, long * BEAT * 0.92, 0.12);
      this.note(174.61 * 2 ** ((step > 4 ? 0 : step - (step === 2 ? 2 : 4)) / 12), at, long * BEAT * 0.92, 0.14, 'triangle');
      at += long * BEAT;
    }
  }
  carol(): void {
    let at = 0;
    TUNE.forEach((line, i) => {
      const from = at;
      let on = from;
      for (const [step, long] of line) {
        this.note(349.23 * 2 ** (step / 12), 0.3 + on, long * BEAT * 1.15, 0.2, 'triangle');
        this.note(698.46 * 2 ** (step / 12), 0.3 + on, long * BEAT * 0.8, 0.05, 'sine');
        on += long * BEAT * 1.2;
      }
      at = on + (i % 2 ? 0.2 : 0);
    });
  }
  chirp(): void {
    [0, 0.12, 0.3, 0.38, 0.46].forEach((at, i) => this.note(2600 + i * 180, at, 0.07, 0.1, 'sine', 3400 - i * 150));
  }
}
