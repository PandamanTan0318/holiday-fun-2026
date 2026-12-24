import { GLORIA, ROUND, VERSE } from './tune';

const HIGH_D = 587.33;
const EIGHTH = 0.17;

/** The insides of an old table: chimes, coils and a rubber band or two. */
export class Sound {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  private hiss: AudioBuffer | null = null;
  private at = 0;
  private clacked = 0;

  constructor(public on: boolean) {}

  /** Browsers only let sound start from a press. */
  async wake(): Promise<void> {
    if (!this.on || document.hidden) return;
    if (!this.context) {
      if (typeof AudioContext === 'undefined') return;
      this.context = new AudioContext();
      this.out = this.context.createGain();
      this.out.gain.value = 0.42;
      this.out.connect(this.context.createDynamicsCompressor()).connect(this.context.destination);
      this.hiss = this.context.createBuffer(1, this.context.sampleRate / 4, this.context.sampleRate);
      const data = this.hiss.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.context.state !== 'running') await this.context.resume().catch(() => undefined);
  }
  set(on: boolean): void {
    this.on = on;
    if (on) void this.wake();
    else this.rest();
  }
  rest(): void {
    if (this.context?.state === 'running') void this.context.suspend().catch(() => undefined);
  }
  again(): void {
    if (this.context) void this.wake();
  }

  private tone(pitch: number, long: number, loud: number, type: OscillatorType = 'sine', wait = 0, slide = 1): void {
    const { context, out } = this;
    if (!this.on || !context || !out || context.state !== 'running') return;
    const start = context.currentTime + wait;
    const voice = context.createOscillator();
    const gain = context.createGain();
    voice.type = type;
    voice.frequency.setValueAtTime(pitch, start);
    if (slide !== 1) voice.frequency.exponentialRampToValueAtTime(pitch * slide, start + long);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(loud, start + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + long);
    voice.connect(gain).connect(out);
    voice.start(start);
    voice.stop(start + long + 0.02);
  }
  private noise(long: number, loud: number, pitch: number, wait = 0): void {
    const { context, out, hiss } = this;
    if (!this.on || !context || !out || !hiss || context.state !== 'running') return;
    const start = context.currentTime + wait;
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    source.buffer = hiss;
    filter.type = 'bandpass';
    filter.frequency.value = pitch;
    gain.gain.setValueAtTime(loud, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + long);
    source.connect(filter).connect(gain).connect(out);
    source.start(start, Math.random() * 0.05, long + 0.02);
  }
  /** One bar of the chimes, struck. */
  chime(note: number, wait = 0, loud = 0.2, long = 1.3): void {
    const pitch = HIGH_D * 2 ** (note / 12);
    this.tone(pitch, long, loud, 'sine', wait);
    this.tone(pitch * 2.76, long * 0.35, loud * 0.35, 'sine', wait);
    this.tone(pitch * 5.4, long * 0.12, loud * 0.2, 'sine', wait);
  }
  private play(tune: readonly (readonly [number, number])[], wait = 0, loud = 0.2): number {
    let at = wait;
    for (const [note, long] of tune) {
      this.chime(note, at, loud);
      at += long * EIGHTH;
    }
    return at;
  }

  /** The three bells ring the carol between them, a note for every knock. */
  bell(): void {
    this.chime(ROUND[this.at]!, 0, 0.24);
    this.at = (this.at + 1) % ROUND.length;
    this.noise(0.04, 0.14, 700);
  }
  sing(note: number): void {
    const pitch = GLORIA[note]?.[0] ?? 0;
    this.chime(pitch, 0, 0.26, 1.8);
    this.chime(pitch - 12, 0, 0.16, 1.8);
  }
  /** A score reel going round. */
  clack(): void {
    const now = this.context?.currentTime ?? 0;
    if (now - this.clacked < 0.045) return;
    this.clacked = now;
    this.noise(0.018, 0.07, 2300);
  }
  flip(): void {
    this.noise(0.05, 0.3, 320);
    this.tone(95, 0.06, 0.25, 'triangle', 0, 0.6);
  }
  thud(hard: number): void {
    this.noise(0.03, Math.min(0.16, hard / 6000), 520);
  }
  sling(): void {
    this.noise(0.05, 0.22, 900);
    this.chime(12, 0, 0.07, 0.4);
  }
  panel(): void {
    this.noise(0.05, 0.26, 1500);
    this.chime(5, 0, 0.14, 0.7);
  }
  high(): void {
    this.chime(9, 0, 0.14);
    this.chime(12, 0.07, 0.14);
  }
  key(turns: number): void {
    for (let i = 0; i < turns; i++) this.noise(0.02, 0.16, 3200, i * 0.045 * (1 + i * 0.06));
  }
  stairs(): void {
    for (let i = 0; i < 7; i++) this.tone(300 + i * 60, 0.05, 0.07, 'triangle', i * 0.055);
  }
  launch(): void {
    this.noise(0.12, 0.34, 420);
    this.tone(160, 0.22, 0.12, 'triangle', 0, 2.4);
  }
  door(): void {
    this.tone(120, 0.12, 0.22, 'square', 0, 0.8);
    this.noise(0.08, 0.2, 300);
  }
  good(): void {
    [0, 4, 7].forEach((note, i) => this.chime(note, i * 0.08, 0.16));
  }
  fixed(): void {
    [0, 4, 7, 12, 7, 12].forEach((note, i) => this.chime(note, i * 0.11, 0.2));
  }
  bat(): void {
    this.tone(2100, 0.09, 0.05, 'square', 0, 1.5);
    this.tone(2600, 0.09, 0.05, 'square', 0.1, 0.7);
  }
  mouse(): void {
    this.tone(1500, 0.1, 0.08, 'triangle', 0, 1.7);
    this.noise(0.09, 0.3, 500, 0.02);
  }
  lost(): void {
    [7, 4, 0, -5].forEach((note, i) => this.chime(note, i * 0.16, 0.14));
  }
  tilt(): void {
    this.tone(110, 0.8, 0.2, 'sawtooth', 0, 0.5);
  }
  verse(wait = 0): void {
    this.play(VERSE, wait);
  }
  /** Gloria herself, and then all of it. */
  bong(): void {
    for (const [part, loud] of [[0.5, 0.5], [1, 0.4], [1.19, 0.2], [1.5, 0.16], [2, 0.16], [2.74, 0.08]] as const) this.tone(110 * part, 5, loud * 0.8, 'sine');
    this.play(GLORIA, 0.9, 0.16);
  }
}
