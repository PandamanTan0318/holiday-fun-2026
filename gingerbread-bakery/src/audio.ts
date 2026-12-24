/** The sounds of the shop, all made on the spot. */
export class Sound {
  private context: AudioContext | null = null;
  private hiss: AudioBuffer | null = null;
  private squeezed = 0;

  constructor(public muted: boolean) {}

  /** Call from a press, which is when a browser lets sound start. */
  wake(): void {
    if (this.muted) return;
    try {
      this.context ??= new AudioContext();
      void this.context.resume().catch(() => undefined);
    } catch {
      this.context = null;
    }
  }

  /** Icing coming out of the bag. Called for every move, and heard now and then. */
  squeeze(): void {
    const now = performance.now();
    if (now - this.squeezed < 90) return;
    this.squeezed = now;
    this.noise(0, 0.12, 0.05, 420 + Math.random() * 260, 3);
  }

  rattle(): void {
    for (let i = 0; i < 5; i++) this.noise(i * 0.035, 0.03, 0.12, 5200 + Math.random() * 2200, 6);
  }

  plop(ball: boolean): void {
    this.note(ball ? 1500 : 260, 0, 0.12, 0.12, ball ? 1900 : 130);
  }

  /** The bell over the door. */
  door(): void {
    [1318.5, 1760].forEach((f, i) => this.note(f, i * 0.09, 0.7, 0.05));
  }

  /** One for every coin. */
  coins(count: number): void {
    for (let i = 0; i < count; i++) this.note(1180 + i * 90, 0.12 + i * 0.07, 0.16, 0.05);
  }

  grumble(): void {
    this.note(170, 0, 0.22, 0.12, 120);
    this.note(150, 0.24, 0.3, 0.12, 90);
  }

  closing(stars: number): void {
    [523.25, 659.25, 783.99, 1046.5].slice(0, stars + 1).forEach((f, i) => this.note(f, i * 0.16, 0.6, 0.09));
  }

  private get ready(): AudioContext | null {
    return !this.muted && this.context?.state === 'running' ? this.context : null;
  }

  private note(frequency: number, after: number, seconds: number, loudness: number, to = frequency): void {
    const context = this.ready;
    if (!context) return;
    const at = context.currentTime + after;
    const tone = context.createOscillator();
    tone.type = 'triangle';
    tone.frequency.setValueAtTime(frequency, at);
    tone.frequency.exponentialRampToValueAtTime(to, at + seconds);
    tone.connect(this.swell(context, at, seconds, loudness));
    tone.start(at);
    tone.stop(at + seconds);
  }

  private noise(after: number, seconds: number, loudness: number, pitch: number, narrow: number): void {
    const context = this.ready;
    if (!context) return;
    if (!this.hiss) {
      this.hiss = context.createBuffer(1, context.sampleRate / 2, context.sampleRate);
      const samples = this.hiss.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }
    const at = context.currentTime + after;
    const source = context.createBufferSource();
    source.buffer = this.hiss;
    const band = context.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = pitch;
    band.Q.value = narrow;
    source.connect(band).connect(this.swell(context, at, seconds, loudness));
    source.start(at, Math.random() * 0.3, seconds);
  }

  private swell(context: AudioContext, at: number, seconds: number, loudness: number): GainNode {
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(loudness, at + Math.min(0.02, seconds / 3));
    gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
    gain.connect(context.destination);
    return gain;
  }
}
