const hertz = (note: number): number => 440 * 2 ** ((note - 69) / 12);

/** A laundry with a mangle in it that wants oiling. */
export class Laundry {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  private hiss: AudioBuffer | null = null;
  constructor(private on: boolean) {}

  get playing(): boolean {
    return this.on;
  }
  set playing(on: boolean) {
    this.on = on;
    if (this.out && this.context) this.out.gain.setTargetAtTime(on ? 0.5 : 0, this.context.currentTime, 0.02);
  }
  /** Browsers only let a page make a sound once it’s been pressed. */
  private ready(): AudioContext | null {
    if (!this.on) return null;
    try {
      if (!this.context) {
        this.context = new AudioContext();
        this.out = this.context.createGain();
        this.out.gain.value = 0.5;
        this.out.connect(this.context.createDynamicsCompressor()).connect(this.context.destination);
        this.hiss = this.context.createBuffer(1, this.context.sampleRate / 2, this.context.sampleRate);
        const data = this.hiss.getChannelData(0);
        for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
      }
      if (this.context.state !== 'running') void this.context.resume().catch(() => undefined);
      return this.context;
    } catch {
      return null;
    }
  }
  private level(at: number, loud: number, rise: number, long: number): GainNode {
    const gain = this.context!.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(loud, at + rise);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + rise + long);
    gain.connect(this.out!);
    return gain;
  }
  private rustle(pitch: number, to: number, loud: number, long: number, late = 0): void {
    const context = this.ready();
    if (!context) return;
    const at = context.currentTime + 0.01 + late;
    const noise = context.createBufferSource();
    noise.buffer = this.hiss;
    noise.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 0.8;
    filter.frequency.setValueAtTime(pitch, at);
    filter.frequency.exponentialRampToValueAtTime(to, at + long);
    noise.connect(filter).connect(this.level(at, loud, long * 0.3, long * 0.7));
    noise.start(at);
    noise.stop(at + long + 0.05);
  }
  lift(): void {
    this.rustle(900, 2200, 0.09, 0.12);
  }
  land(): void {
    this.rustle(1800, 420, 0.22, 0.2);
  }
  shake(): void {
    this.rustle(700, 2600, 0.25, 0.16);
    this.rustle(1500, 400, 0.25, 0.22, 0.15);
  }
  tick(): void {
    this.pluck(84, 0.12, 0.18);
  }
  private pluck(note: number, loud: number, long: number, late = 0, shape: OscillatorType = 'triangle'): void {
    const context = this.ready();
    if (!context) return;
    const at = context.currentTime + 0.01 + late;
    const string = context.createOscillator();
    string.type = shape;
    string.frequency.value = hertz(note);
    string.connect(this.level(at, loud, 0.008, long));
    string.start(at);
    string.stop(at + long + 0.1);
  }
  done(): void {
    [77, 81, 84].forEach((note, i) => this.pluck(note, 0.16, 0.4, i * 0.07));
  }
  /** The mangle’s own voice: a squeak that slides up to the note, and wobbles. */
  squeak(note: number, seconds: number): void {
    const context = this.ready();
    if (!context) return;
    const at = context.currentTime + 0.01;
    const long = Math.max(0.16, seconds * 0.95);
    const into = this.level(at, 0.2, 0.03, long);
    const tone = context.createBiquadFilter();
    tone.type = 'bandpass';
    tone.Q.value = 1.4;
    tone.frequency.value = hertz(note) * 2.4;
    tone.connect(into);
    for (const [shape, tuning] of [['sawtooth', 0], ['square', 0.07]] as const) {
      const axle = context.createOscillator();
      axle.type = shape;
      axle.frequency.setValueAtTime(hertz(note + tuning) * 0.93, at);
      axle.frequency.exponentialRampToValueAtTime(hertz(note + tuning), at + 0.06);
      const wobble = context.createOscillator();
      wobble.frequency.value = 6.2;
      const width = context.createGain();
      width.gain.value = hertz(note) * 0.008;
      wobble.connect(width).connect(axle.frequency);
      axle.connect(tone);
      for (const part of [axle, wobble]) {
        part.start(at);
        part.stop(at + long + 0.1);
      }
    }
  }
  /** Something heavy going round, once a beat or so. */
  clunk(note: number): void {
    this.pluck(note, 0.34, 0.42);
    this.rustle(240, 120, 0.2, 0.09);
  }
  cry(): void {
    const context = this.ready();
    if (!context) return;
    const at = context.currentTime + 0.01;
    const throat = context.createOscillator();
    throat.type = 'sawtooth';
    throat.frequency.setValueAtTime(380, at);
    throat.frequency.linearRampToValueAtTime(520, at + 0.16);
    throat.frequency.linearRampToValueAtTime(400, at + 0.62);
    const mouth = context.createBiquadFilter();
    mouth.type = 'bandpass';
    mouth.Q.value = 3;
    mouth.frequency.setValueAtTime(700, at);
    mouth.frequency.linearRampToValueAtTime(1300, at + 0.2);
    throat.connect(mouth).connect(this.level(at, 0.14, 0.08, 0.6));
    throat.start(at);
    throat.stop(at + 0.8);
  }
}
