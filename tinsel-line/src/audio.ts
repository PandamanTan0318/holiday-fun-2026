/** The train, its whistle, the cat and the clack of wooden toys, all made from noise and tones. */
export class Sound {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  private noise: AudioBuffer | null = null;

  constructor(private on = true) {}

  get audible(): boolean {
    return this.on;
  }

  toggle(): boolean {
    this.on = !this.on;
    return this.on;
  }

  /** Call from a press, which is when browsers allow sound. */
  wake(): void {
    if (typeof AudioContext === 'undefined') return;
    if (!this.context) {
      const context = (this.context = new AudioContext());
      this.out = context.createGain();
      this.out.gain.value = 0.6;
      this.out.connect(context.createDynamicsCompressor()).connect(context.destination);
      this.noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
      const samples = this.noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }
    if (this.context.state === 'suspended') void this.context.resume();
  }

  /** Null until the first press, so that a train that runs by itself stays quiet until then. */
  private ready(): AudioContext | null {
    return this.on && this.context?.state === 'running' ? this.context : null;
  }

  private puff(pitch: number, loud: number, seconds: number, delay = 0, q = 1): void {
    const context = this.ready();
    if (!context || !this.out) return;
    const when = context.currentTime + delay;
    const source = context.createBufferSource();
    source.buffer = this.noise;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = pitch;
    filter.Q.value = q;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(loud, when + seconds * 0.15);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + seconds);
    source.connect(filter).connect(gain).connect(this.out);
    source.start(when, Math.random() * 0.4, seconds + 0.02);
  }

  private tone(shape: OscillatorType, from: number, to: number, loud: number, seconds: number, delay = 0): void {
    const context = this.ready();
    if (!context || !this.out) return;
    const when = context.currentTime + delay;
    const tone = context.createOscillator();
    tone.type = shape;
    tone.frequency.setValueAtTime(from, when);
    tone.frequency.exponentialRampToValueAtTime(to, when + seconds);
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.linearRampToValueAtTime(loud, when + Math.min(0.03, seconds * 0.2));
    gain.gain.setValueAtTime(loud, when + seconds * 0.6);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + seconds);
    tone.connect(gain).connect(this.out);
    tone.start(when);
    tone.stop(when + seconds + 0.02);
  }

  /** One beat of the engine. The first of every four is the loudest. */
  chuff(beat: number, near: boolean): void {
    this.puff(beat % 4 ? 900 : 700, (beat % 4 ? 0.05 : 0.09) * (near ? 1.6 : 1), 0.12, 0, 0.8);
    if (beat % 4 === 1) this.puff(2600, near ? 0.05 : 0.02, 0.03, 0, 4);
  }

  whistle(): void {
    for (const pitch of [784, 988, 1175]) {
      this.tone('triangle', pitch * 0.94, pitch, 0.08, 0.28);
      this.tone('triangle', pitch * 0.97, pitch * 0.985, 0.09, 0.75, 0.36);
    }
    this.puff(3000, 0.05, 0.28, 0, 0.6);
    this.puff(3000, 0.05, 0.7, 0.36, 0.6);
  }

  /** A wooden toy put down. */
  place(): void {
    this.puff(520, 0.7, 0.05, 0, 3);
    this.tone('sine', 260, 170, 0.22, 0.07);
  }

  rail(): void {
    this.puff(1500 + Math.random() * 500, 0.3, 0.04, 0, 4);
    this.tone('sine', 420, 340, 0.08, 0.05);
  }

  lift(): void {
    this.tone('sine', 200, 420, 0.14, 0.09);
  }

  refuse(): void {
    this.tone('sine', 170, 120, 0.2, 0.12);
  }

  points(): void {
    this.puff(2200, 0.35, 0.03, 0, 5);
    this.puff(1500, 0.35, 0.03, 0.07, 5);
  }

  hop(index: number): void {
    this.tone('sine', 520 + index * 90, 900 + index * 120, 0.1, 0.13, index * 0.05);
  }

  buffers(): void {
    this.puff(300, 0.5, 0.08, 0, 2);
  }

  chimes(): void {
    [1319, 1661, 1976, 2637].forEach((pitch, i) => this.tone('sine', pitch, pitch, 0.06, 0.7, i * 0.08));
  }

  click(): void {
    this.puff(1800, 0.3, 0.02, 0, 6);
  }

  meow(): void {
    this.tone('sawtooth', 480, 760, 0.045, 0.18);
    this.tone('sawtooth', 760, 390, 0.05, 0.4, 0.16);
    this.tone('triangle', 960, 1400, 0.05, 0.18);
    this.tone('triangle', 1400, 780, 0.05, 0.4, 0.16);
  }
}
