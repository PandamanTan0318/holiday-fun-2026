const hertz = (note: number): number => 440 * 2 ** ((note - 69) / 12);

/** A five string kantele, D to A, and the same an octave down. */
const STRINGS = [62, 64, 65, 67, 69] as const;
/** Slow phrases, by string. A dash is a rest. */
const PHRASES = ['0-24-2-1-', '4-3-2-4--', '0-2-1-0--', '2-3-4-2-1', '4--2-3-1-0', '1-2-0---'] as const;

/** A kantele, a candle and a bucket, made on the spot. */
export class Sounds {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  private hiss: AudioBuffer | null = null;
  private readonly plucked = new Map<number, AudioBuffer>();
  private next = 0;
  private phrase = 0;

  constructor(private on: boolean) {}

  get playing(): boolean {
    return this.on;
  }
  set playing(on: boolean) {
    this.on = on;
    if (this.out && this.context) this.out.gain.setTargetAtTime(on ? 0.6 : 0, this.context.currentTime, 0.03);
  }

  rest(resting: boolean): void {
    if (!this.context) return;
    void (resting ? this.context.suspend() : this.context.resume()).catch(() => undefined);
  }

  /** Call from inside a press. Safari lets a page make a sound only if it starts there. */
  wake(): boolean {
    if (!this.on) return false;
    try {
      if (!this.context) {
        const context = (this.context = new AudioContext());
        this.out = context.createGain();
        this.out.gain.value = 0.6;
        this.out.connect(context.createDynamicsCompressor()).connect(context.destination);
        this.hiss = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
        const data = this.hiss.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      if (this.context.state !== 'running' && !document.hidden) void this.context.resume().catch(() => undefined);
      return true;
    } catch {
      return false;
    }
  }

  /** A plucked string: a scratch of noise going round and round, getting duller. */
  private string(note: number): AudioBuffer {
    const had = this.plucked.get(note);
    if (had) return had;
    const context = this.context!;
    const rate = context.sampleRate;
    const buffer = context.createBuffer(1, Math.floor(rate * 3.2), rate);
    const data = buffer.getChannelData(0);
    // Averaging two neighbours holds it back by half a sample, and the last bit is made up between two.
    const long = rate / hertz(note) - 0.5;
    const whole = Math.floor(long);
    const part = long - whole;
    let soft = 0;
    for (let i = 0; i <= whole + 1; i++) data[i] = soft = soft * 0.55 + (Math.random() * 2 - 1) * 0.45;
    for (let i = whole + 2; i < data.length; i++) {
      const [a, b, c] = [data[i - whole]!, data[i - whole - 1]!, data[i - whole - 2] ?? 0];
      data[i] = ((a * (1 - part) + b * part + b * (1 - part) + c * part) / 2) * 0.9986;
    }
    this.plucked.set(note, buffer);
    return buffer;
  }

  private pluck(note: number, start: number, loud: number): void {
    const context = this.context!;
    const voice = context.createBufferSource();
    const level = context.createGain();
    voice.buffer = this.string(note);
    level.gain.value = loud;
    voice.connect(level).connect(this.out!);
    voice.start(context.currentTime + 0.01 + start);
  }

  private rush(from: number, to: number, start: number, long: number, loud: number, sharp = 1): void {
    const context = this.context!;
    const at = context.currentTime + 0.01 + start;
    const voice = context.createBufferSource();
    const band = context.createBiquadFilter();
    const level = context.createGain();
    voice.buffer = this.hiss;
    voice.loop = true;
    band.type = 'bandpass';
    band.Q.value = sharp;
    band.frequency.setValueAtTime(from, at);
    band.frequency.exponentialRampToValueAtTime(to, at + long);
    level.gain.setValueAtTime(0, at);
    level.gain.linearRampToValueAtTime(loud, at + Math.min(0.05, long * 0.2));
    level.gain.exponentialRampToValueAtTime(0.0008, at + long);
    voice.connect(band).connect(level).connect(this.out!);
    voice.start(at, Math.random());
    voice.stop(at + long + 0.02);
  }

  /** The tin goes in, and the water objects. `after` is how long until it does. */
  pour(after: number): void {
    if (!this.wake()) return;
    this.rush(3200, 5200, after, 1.5, 0.5, 0.6);
    this.rush(900, 300, after, 0.5, 0.6, 1);
    for (let i = 0; i < 9; i++) this.rush(1400 + Math.random() * 2600, 900, after + 0.1 + Math.random() * 1.2, 0.05, 0.4, 5);
  }

  /** It’s something. */
  found(): void {
    if (!this.wake()) return;
    [50, 57, 62, 65, 69, 74].forEach((note, i) => this.pluck(note, i * 0.085, 0.75 - i * 0.05));
    this.next = this.context!.currentTime + 4;
  }

  /** One string, higher as you get closer. */
  nearer(step: number): void {
    if (this.wake()) this.pluck(STRINGS[Math.min(STRINGS.length - 1, step)]! + 12, 0, 0.4);
  }

  kept(): void {
    if (!this.wake()) return;
    [57, 62, 50].forEach((note, i) => this.pluck(note, i * 0.16, 0.6));
  }

  /** Somebody playing in the next room, and the candle. Call it every frame. */
  play(): void {
    if (!this.on || this.context?.state !== 'running') return;
    const now = this.context.currentTime;
    if (Math.random() < 0.006) this.rush(2400, 1500, 0, 0.03, 0.12, 4);
    if (now < this.next) return;
    const phrase = PHRASES[this.phrase++ % PHRASES.length]!;
    const beat = 0.36;
    [...phrase].forEach((string, i) => {
      if (string !== '-') this.pluck(STRINGS[Number(string)]!, i * beat, 0.3 + Math.random() * 0.1);
    });
    this.pluck(this.phrase % 2 ? 50 : 53, 0, 0.3);
    this.next = now + phrase.length * beat + 2.6 + Math.random() * 2;
  }
}
