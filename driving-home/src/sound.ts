/** Thumps, a boot shutting and what's on the car radio, all made here. */

/** Here We Come A-Wassailing, as pitches and beats. */
const TUNE = [[67, 1], [67, 0.5], [67, 1], [69, 0.5], [71, 1], [67, 0.5], [74, 1], [71, 0.5], [72, 1], [71, 0.5], [69, 1], [67, 0.5], [71, 3]] as const;
const pitch = (note: number): number => 440 * 2 ** ((note - 69) / 12);

export class Sound {
  on = true;
  private context: AudioContext | null = null;
  private out!: GainNode;
  private hiss!: AudioBuffer;
  /** What the engine and the radio go through, so that both can be cut off. */
  private road: GainNode | null = null;

  /** Browsers only let sound start from a press. */
  wake(): void {
    if (this.context) {
      if (this.on && this.context.state === 'suspended' && !document.hidden) void this.context.resume();
      return;
    }
    if (!this.on || typeof AudioContext === 'undefined') return;
    const context = (this.context = new AudioContext());
    this.out = context.createGain();
    this.out.gain.value = 0.5;
    this.out.connect(context.createDynamicsCompressor()).connect(context.destination);
    this.hiss = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const data = this.hiss.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  set(on: boolean): void {
    this.on = on;
    if (on) this.wake();
    else {
      this.park();
      void this.context?.suspend();
    }
  }
  hush(hidden: boolean): void {
    if (hidden) void this.context?.suspend();
    else if (this.on) void this.context?.resume();
  }
  private get live(): AudioContext | null {
    return this.on && this.context?.state === 'running' ? this.context : null;
  }
  private fade(at: number, long: number, loud: number): GainNode {
    const gain = this.context!.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(loud, at + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0008, at + long);
    gain.connect(this.road ?? this.out);
    return gain;
  }
  private tone(wait: number, from: number, to: number, long: number, loud: number, type: OscillatorType = 'sine'): void {
    const context = this.live;
    if (!context) return;
    const at = context.currentTime + wait;
    const wave = context.createOscillator();
    wave.type = type;
    wave.frequency.setValueAtTime(from, at);
    wave.frequency.exponentialRampToValueAtTime(to, at + long);
    wave.connect(this.fade(at, long, loud));
    wave.start(at);
    wave.stop(at + long + 0.02);
  }
  private rush(wait: number, long: number, cut: number, loud: number): void {
    const context = this.live;
    if (!context) return;
    const at = context.currentTime + wait;
    const source = context.createBufferSource();
    source.buffer = this.hiss;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cut;
    source.connect(filter).connect(this.fade(at, long, loud));
    source.start(at, Math.random() * 0.5);
    source.stop(at + long + 0.02);
  }
  lift(): void {
    this.tone(0, 300, 420, 0.07, 0.12, 'triangle');
  }
  turn(): void {
    this.rush(0, 0.08, 2600, 0.16);
  }
  /** Bigger things land harder. */
  thump(big: number): void {
    this.tone(0, 190 - big * 14, 50, 0.16, 0.5);
    this.rush(0, 0.09, 700, 0.3);
  }
  no(): void {
    this.tone(0, 170, 130, 0.12, 0.2, 'square');
    this.tone(0.13, 140, 105, 0.16, 0.2, 'square');
  }
  shut(): void {
    this.rush(0.25, 0.22, 900, 0.9);
    this.tone(0.25, 120, 42, 0.24, 0.8);
    this.rush(0.31, 0.05, 5000, 0.3);
  }
  /** The engine, and the radio. It's flat when somebody's upset. */
  drive(happy: boolean): void {
    this.park();
    if (!this.live) return;
    const road = (this.road = this.context!.createGain());
    road.connect(this.out);
    this.rush(0.7, 3.4, 320, 0.4);
    this.tone(0.7, 55, 150, 1.1, 0.24, 'sawtooth');
    this.tone(1.7, 90, 170, 2.2, 0.16, 'sawtooth');
    let beat = 0.9;
    for (const [note, long] of TUNE) {
      const f = pitch(note - (happy ? 0 : beat > 2 ? 1.4 : 0.3));
      this.tone(beat, f, f, long * 0.3 + 0.1, 0.13, 'square');
      this.tone(beat, f * 2, f * 2, long * 0.2 + 0.06, 0.07, 'triangle');
      beat += long * 0.26;
    }
  }
  /** Stops the car, wherever it's got to. */
  park(): void {
    this.road?.disconnect();
    this.road = null;
  }
  post(): void {
    this.park();
    this.rush(0, 0.1, 1800, 0.35);
    this.tone(0.1, 1250, 1240, 0.35, 0.1);
  }
}
