const hertz = (note: number): number => 440 * 2 ** ((note - 69) / 12);

/** Nos Galan, which is Welsh, and which everybody else calls Deck the Halls. A note, and how many beats. */
const HALLS: readonly (readonly (readonly [number, number])[])[] = [
  [[72, 1.5], [70, 0.5], [69, 1], [67, 1], [65, 1], [67, 1], [69, 1], [65, 1]],
  [[67, 0.5], [69, 0.5], [70, 0.5], [67, 0.5], [69, 1.5], [67, 0.5], [65, 1], [64, 1], [65, 2]],
  [[67, 1.5], [69, 0.5], [70, 1], [67, 1], [69, 1.5], [70, 0.5], [72, 1], [67, 1]],
  [[69, 0.5], [71, 0.5], [72, 1], [74, 0.5], [76, 0.5], [77, 1], [76, 1], [74, 1], [72, 2]],
  [[72, 1.5], [70, 0.5], [69, 1], [67, 1], [65, 1], [67, 1], [69, 1], [65, 1]],
  [[74, 0.5], [74, 0.5], [74, 0.5], [74, 0.5], [72, 1.5], [70, 0.5], [69, 1], [67, 1], [65, 2]],
];

/** The pit, and the brass band that meets you at the top of it. */
export class Colliery {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  private hiss: AudioBuffer | null = null;
  private line = 0;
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
    if (!this.on || document.hidden) return null;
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
  private noise(pitch: number, to: number, loud: number, long: number, late = 0): void {
    const context = this.ready();
    if (!context) return;
    const at = context.currentTime + 0.005 + late;
    const source = context.createBufferSource();
    source.buffer = this.hiss;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 0.9;
    filter.frequency.setValueAtTime(pitch, at);
    filter.frequency.exponentialRampToValueAtTime(to, at + long);
    source.connect(filter).connect(this.level(at, loud, 0.006, long));
    source.start(at);
    source.stop(at + long + 0.05);
  }
  private tone(note: number, loud: number, long: number, late = 0, shape: OscillatorType = 'triangle', to = note): void {
    const context = this.ready();
    if (!context) return;
    const at = context.currentTime + 0.005 + late;
    const string = context.createOscillator();
    string.type = shape;
    string.frequency.setValueAtTime(hertz(note), at);
    if (to !== note) string.frequency.exponentialRampToValueAtTime(hertz(to), at + long);
    string.connect(this.level(at, loud, 0.008, long));
    string.start(at);
    string.stop(at + long + 0.1);
  }
  step(): void {
    this.noise(420, 260, 0.04, 0.04);
  }
  dig(hard: number): void {
    this.noise(900 - hard * 60, 240, 0.24, 0.09);
    this.tone(43 - hard, 0.24, 0.09, 0, 'triangle', 36 - hard);
  }
  /** Coal, brighter the better it is. */
  coal(kind: number): void {
    this.tone(74 + kind * 3, 0.13, 0.14, 0.02, 'square');
    this.tone(81 + kind * 3, 0.11, 0.2, 0.07);
  }
  coins(): void {
    [88, 93, 97].forEach((note, i) => this.tone(note, 0.1, 0.2, i * 0.05));
  }
  thud(): void {
    this.tone(40, 0.3, 0.12, 0, 'triangle', 31);
    this.noise(1800, 900, 0.08, 0.05);
  }
  tea(): void {
    this.tone(60, 0.13, 0.35, 0, 'sine', 72);
    this.noise(2600, 5200, 0.05, 0.4);
  }
  lights(): void {
    [77, 81, 84, 89, 93].forEach((note, i) => this.tone(note, 0.1, 0.35, i * 0.045));
  }
  find(): void {
    [65, 69, 72, 77, 81].forEach((note, i) => this.tone(note, 0.15, 0.5, i * 0.08));
  }
  /** Dilys. */
  chirp(cross: boolean): void {
    const times = cross ? 4 : 2;
    for (let i = 0; i < times; i += 1) this.tone(cross ? 100 : 98 + i * 3, 0.1, 0.06, i * (cross ? 0.075 : 0.11), 'sine', cross ? 108 : 105 + i * 2);
  }
  fizz(): void {
    this.noise(5200, 7600, 0.09, 1.3);
  }
  bang(): void {
    this.noise(1400, 60, 0.9, 0.5);
    this.tone(45, 0.6, 0.4, 0, 'sine', 22);
  }
  wobble(): void {
    for (let i = 0; i < 3; i += 1) this.noise(300, 200, 0.12, 0.05, i * 0.16);
  }
  land(): void {
    this.tone(36, 0.5, 0.18, 0, 'sine', 26);
    this.noise(260, 90, 0.4, 0.14);
  }
  puff(): void {
    this.tone(41, 0.2, 0.5, 0, 'sawtooth', 33);
    this.noise(260, 160, 0.3, 0.6);
  }
  grunt(): void {
    this.tone(43, 0.24, 0.16, 0, 'sawtooth', 37);
    this.tone(45, 0.24, 0.2, 0.19, 'sawtooth', 35);
  }
  crack(): void {
    for (let i = 0; i < 4; i += 1) this.noise(5200 - i * 700, 2400, 0.2, 0.05, i * 0.03);
  }
  ouch(): void {
    this.tone(64, 0.2, 0.25, 0, 'square', 47);
  }
  tut(): void {
    for (let i = 0; i < 3; i += 1) this.noise(2400, 1500, 0.2, 0.03, i * 0.17);
  }
  bell(): void {
    for (const late of [0, 0.22]) for (const [note, loud] of [[86, 0.16], [98, 0.06], [105.3, 0.04]] as const) this.tone(note, loud, 0.8, late, 'sine');
  }
  till(): void {
    this.noise(3200, 5200, 0.12, 0.05);
    this.tone(96, 0.12, 0.5, 0.06, 'sine');
  }
  /** The band plays one line for each load, and goes on from there next time. */
  band(all = false): void {
    if (!this.ready()) return;
    const beat = 0.31;
    let late = 0.1;
    const lines = all ? HALLS : [HALLS[this.line % HALLS.length]!];
    if (!all) this.line += 1;
    for (const line of lines) {
      for (const [note, long] of line) {
        this.horn(note, 0.09, long * beat, late);
        this.horn(note - (note === 67 || note === 70 || note === 64 ? 7 : 8), 0.05, long * beat, late);
        if (long >= 1) this.horn(note === 67 || note === 64 || note === 70 ? 48 : 41, 0.09, long * beat * 0.8, late);
        late += long * beat;
      }
    }
  }
  private horn(note: number, loud: number, long: number, late: number): void {
    const context = this.ready();
    if (!context) return;
    const at = context.currentTime + late;
    const pipe = context.createOscillator();
    pipe.type = 'sawtooth';
    pipe.frequency.value = hertz(note);
    const bore = context.createBiquadFilter();
    bore.type = 'lowpass';
    bore.frequency.setValueAtTime(hertz(note) * 1.2, at);
    bore.frequency.linearRampToValueAtTime(hertz(note) * 3.4, at + 0.05);
    bore.frequency.linearRampToValueAtTime(hertz(note) * 1.8, at + long);
    pipe.connect(bore).connect(this.level(at, loud, 0.03, long * 1.05));
    pipe.start(at);
    pipe.stop(at + long + 0.2);
  }
}
