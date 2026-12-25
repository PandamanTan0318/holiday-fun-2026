const hertz = (note: number): number => 440 * 2 ** ((note - 69) / 12);
/** The First Nowell, a note for every bid. */
export const TUNE: readonly number[] = [64, 62, 60, 62, 64, 65, 67, 69, 71, 72, 71, 69, 67, 69, 71, 72, 71, 69, 67, 69, 71, 72, 67, 65, 64];

/** A harp, a hammer and a lot of people breathing in. */
export class Sounds {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private next = 0;
  /** The carol goes through its own tap, so it can be turned off. */
  private carol: GainNode | null = null;

  constructor(private on: boolean) {}

  get playing(): boolean {
    return this.on;
  }
  set playing(on: boolean) {
    this.on = on;
    if (this.out && this.context) this.out.gain.setTargetAtTime(on ? 0.5 : 0, this.context.currentTime, 0.03);
  }
  rest(resting: boolean): void {
    if (this.context) void (resting ? this.context.suspend() : this.context.resume()).catch(() => undefined);
  }
  /** Call from inside a press. Safari lets a page make a sound only if it starts there. */
  wake(): boolean {
    if (!this.on) return false;
    try {
      if (!this.context) {
        this.context = new AudioContext();
        this.out = this.context.createGain();
        this.out.gain.value = 0.5;
        this.out.connect(this.context.createDynamicsCompressor()).connect(this.context.destination);
        this.noise = this.context.createBuffer(1, this.context.sampleRate, this.context.sampleRate);
        const data = this.noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      if (this.context.state !== 'running') void this.context.resume().catch(() => undefined);
      return true;
    } catch {
      return false; // No sound here.
    }
  }
  /** Bids come on their own, so they only play once somebody’s pressed something. */
  private get ready(): boolean {
    return this.on && this.context?.state === 'running';
  }

  private pluck(note: number, at = 0, loud = 0.25, long = 1.2, into = this.out!): void {
    const context = this.context!;
    const start = context.currentTime + at;
    [1, 2, 3.01].forEach((times, i) => {
      const [voice, gain] = [context.createOscillator(), context.createGain()];
      voice.type = i ? 'sine' : 'triangle';
      voice.frequency.value = hertz(note) * times;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(loud / (1 + i * 1.6), start + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + long / (1 + i));
      voice.connect(gain).connect(into);
      voice.start(start);
      voice.stop(start + long + 0.05);
    });
  }
  private thud(at: number, loud: number, pitch: number, long = 0.12): void {
    const context = this.context!;
    const start = context.currentTime + at;
    const [noise, band, gain] = [context.createBufferSource(), context.createBiquadFilter(), context.createGain()];
    noise.buffer = this.noise;
    band.type = 'bandpass';
    band.frequency.value = pitch;
    band.Q.value = 2;
    gain.gain.setValueAtTime(loud, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + long);
    noise.connect(band).connect(gain).connect(this.out!);
    noise.start(start);
    noise.stop(start + long);
  }

  open(): void {
    this.next = 0;
    // It’s always from a press, so it can wait for the sound to come on.
    if (!this.on || !this.context) return;
    this.thud(0, 1, 700);
    this.thud(0.16, 1, 700);
  }
  bid(yours: boolean): void {
    if (!this.ready) return;
    this.pluck(TUNE[this.next]! + (yours ? 12 : 0), 0, yours ? 0.3 : 0.2);
    this.next = (this.next + 1) % TUNE.length;
  }
  call(times: number): void {
    if (this.ready) this.pluck(times === 1 ? 55 : 53, 0, 0.16, 0.7);
  }
  hammer(yours: boolean): void {
    if (!this.ready) return;
    this.thud(0, 2, 520, 0.2);
    this.thud(0, 1.4, 1500, 0.06);
    if (yours) [72, 76, 79].forEach((note, i) => this.pluck(note, 0.25 + i * 0.09, 0.2));
  }
  coins(up: boolean): void {
    if (this.ready) for (let i = 0; i < 5; i++) this.pluck((up ? 88 : 80) + (i % 3) * (up ? 3 : -2), 0.7 + i * 0.06, 0.08, 0.3);
  }
  tell(): void {
    if (this.ready) this.thud(0, 0.3, 2600, 0.18);
  }
  lost(): void {
    if (this.ready) [60, 56, 53, 48].forEach((note, i) => this.pluck(note, 0.3 + i * 0.22, 0.2));
  }
  /** Stop the carol, if it’s going. */
  hush(): void {
    if (this.context) this.carol?.gain.setTargetAtTime(0, this.context.currentTime, 0.15);
    this.carol = null;
  }
  song(): void {
    if (!this.wake()) return;
    this.hush();
    const carol = (this.carol = this.context!.createGain());
    carol.connect(this.out!);
    const beats = [0.5, 0.5, 1.5, 0.5, 0.5, 0.5, 2, 0.5, 0.5, 1, 1, 1, 2, 0.5, 0.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 3];
    let at = 0.4;
    TUNE.forEach((note, i) => {
      this.pluck(note, at, 0.22, 1.8, carol);
      if (beats[i]! >= 1) this.pluck(note - 12, at, 0.12, 2, carol);
      at += beats[i]! * 0.42;
    });
  }
}
