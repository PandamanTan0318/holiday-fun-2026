/** A few small sounds, all made on the spot. */
const SCALE = [392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5];

export class Sound {
  private context: AudioContext | null = null;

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

  /** A wire comes free: higher the fewer are left. */
  free(left: number): void {
    this.note(SCALE[Math.max(0, SCALE.length - 1 - left)]!, 0, 0.3, 0.08);
  }

  /** A carol's worth of bells for a finished box. */
  solved(): void {
    [659.25, 659.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.note(f, [0, 0.16, 0.32, 0.56, 0.74][i]!, 0.6, 0.09));
  }

  meow(): void {
    this.note(720, 0, 0.35, 0.07, 480);
  }

  private note(frequency: number, after: number, seconds: number, loudness: number, to = frequency): void {
    const context = this.context;
    if (!context || this.muted || context.state !== 'running') return;
    const at = context.currentTime + after;
    const tone = context.createOscillator();
    const gain = context.createGain();
    tone.type = 'triangle';
    tone.frequency.setValueAtTime(frequency, at);
    tone.frequency.exponentialRampToValueAtTime(to, at + seconds);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(loudness, at + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
    tone.connect(gain).connect(context.destination);
    tone.start(at);
    tone.stop(at + seconds);
  }
}
