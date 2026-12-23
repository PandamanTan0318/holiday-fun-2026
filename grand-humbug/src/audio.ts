/** Mumbling guests, a desk bell and a small band, all made from plain tones. */
export class Sound {
  private context: AudioContext | null = null;
  private out: AudioNode | null = null;

  constructor(private on = true) {}

  get audible(): boolean {
    return this.on;
  }

  toggle(): boolean {
    this.on = !this.on;
    return this.on;
  }

  /** Everything here follows a press, which is when browsers allow sound. */
  private tone(type: OscillatorType, from: number, to: number, delay: number, seconds: number, loud: number, muffle = 6000): void {
    if (!this.on || typeof AudioContext === 'undefined') return;
    if (!this.context) {
      this.context = new AudioContext();
      const out = this.context.createGain();
      out.gain.value = 0.6;
      out.connect(this.context.createDynamicsCompressor()).connect(this.context.destination);
      this.out = out;
    }
    const { context } = this;
    if (context.state === 'suspended') void context.resume();
    const when = context.currentTime + delay;
    const source = context.createOscillator();
    source.type = type;
    source.frequency.setValueAtTime(from, when);
    source.frequency.exponentialRampToValueAtTime(to, when + seconds);
    const filter = context.createBiquadFilter();
    filter.frequency.value = muffle;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(loud, when + Math.min(0.02, seconds / 3));
    gain.gain.exponentialRampToValueAtTime(0.0001, when + seconds);
    source.connect(filter).connect(gain).connect(this.out!);
    source.start(when);
    source.stop(when + seconds + 0.02);
  }

  /** A guest grumbling through the window. */
  mumble(pitch: number, delay = 0): void {
    for (let i = 0; i < 3; i++) {
      const lilt = pitch * (0.9 + Math.random() * 0.3);
      this.tone('sawtooth', lilt, lilt * (i === 2 ? 0.8 : 1.08), delay + i * 0.095, 0.085, 0.2, pitch * 3.2);
    }
  }

  bell(): void {
    for (const [ratio, loud] of [[1, 0.24], [2.76, 0.08], [5.4, 0.04]] as const) this.tone('sine', 1568 * ratio, 1566 * ratio, 0, 1.1 / ratio, loud);
  }

  wrong(): void {
    [311, 294, 262].forEach((pitch, i) => this.tone('triangle', pitch, pitch * 0.97, i * 0.17, i === 2 ? 0.5 : 0.16, 0.35));
  }

  right(): void {
    [523, 659, 784, 1047, 784, 1047].forEach((pitch, i) => this.tone('triangle', pitch, pitch, i * 0.1, i === 5 ? 0.8 : 0.16, 0.3));
    this.tone('sine', 131, 131, 0, 0.3, 0.4);
    this.tone('sine', 196, 131, 0.5, 0.6, 0.4);
  }
}
