/** "Good King Wenceslas", in semitones from G, and beats. */
const CAROL = [
  [0, 1], [0, 1], [0, 1], [2, 1], [0, 1], [0, 1], [-5, 2], [-3, 1], [-5, 1], [-3, 1], [-1, 1], [0, 2], [0, 2],
  [0, 1], [0, 1], [0, 1], [2, 1], [0, 1], [0, 1], [-5, 2], [-3, 1], [-5, 1], [-3, 1], [-1, 1], [0, 2], [0, 2],
  [7, 1], [5, 1], [4, 1], [2, 1], [4, 1], [2, 1], [0, 2], [-3, 1], [-5, 1], [-3, 1], [-1, 1], [0, 2], [0, 2],
  [-5, 1], [-5, 1], [-3, 1], [-1, 1], [0, 1], [0, 1], [2, 2], [7, 1], [5, 1], [4, 1], [2, 1], [0, 2], [5, 2], [0, 4],
] as const;
const BEAT = 0.42;
/** Beats of quiet between one time through and the next. */
const BREATH = 6;
/** Seconds of music to have ready. */
const AHEAD = 0.3;

export type Noise = 'poke' | 'found' | 'bark' | 'run' | 'pickle' | 'open' | 'cheer';

/** Every sound at the market, made on the spot. */
export class Sound {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  private organ: GainNode | null = null;
  private side: StereoPannerNode | null = null;
  private hiss: AudioBuffer | null = null;
  private note = 0;
  private next = 0;

  constructor(private on: boolean) {}

  get audible(): boolean {
    return this.on;
  }

  toggle(): boolean {
    this.on = !this.on;
    if (this.context && this.out) this.out.gain.setTargetAtTime(this.on ? 0.5 : 0, this.context.currentTime, 0.03);
    this.wake();
    return this.on;
  }

  pause(paused: boolean): void {
    if (paused) void this.context?.suspend();
    else if (this.on) void this.context?.resume();
  }

  /** The barrel organ on the carousel. `near` is 0 to 1, and `side` -1 to 1. Call it often. */
  play(near: number, side: number, powered: boolean): void {
    const { context, organ } = this;
    if (!context || !organ || !this.side || !this.on || context.state !== 'running') return;
    const now = context.currentTime;
    organ.gain.setTargetAtTime(powered ? 0.05 + 0.3 * near : 0, now, 0.25);
    this.side.pan.setTargetAtTime(side * 0.7, now, 0.25);
    // After a pause, go on from here instead of catching up.
    if (this.next < now) this.next = now + 0.05;
    while (this.next < now + AHEAD) {
      const [step, beats] = CAROL[this.note]!;
      const long = beats * BEAT;
      this.pipe(step + 12, this.next, long * 0.86, 0.16);
      this.pipe(step + 24, this.next, long * 0.6, 0.05);
      this.pipe(step < -2 ? -12 : -5, this.next, 0.16, 0.12);
      if (beats > 1) this.pipe(step < -2 ? -8 : 0, this.next + BEAT, 0.14, 0.08);
      this.next += long;
      this.note = (this.note + 1) % CAROL.length;
      if (this.note === 0) this.next += BREATH * BEAT;
    }
  }

  private pipe(step: number, when: number, seconds: number, loud: number): void {
    const context = this.context!;
    const source = context.createOscillator();
    source.type = 'triangle';
    source.frequency.value = pitch(step);
    // A little out of tune, as they all are.
    source.detune.value = Math.sin(when * 5) * 9;
    source.connect(this.swell(when, seconds, loud, this.organ!));
    source.start(when);
    source.stop(when + seconds + 0.03);
  }

  make(noise: Noise): void {
    this.wake();
    if (!this.context || !this.on) return;
    switch (noise) {
      case 'poke': return this.tone('triangle', 330 + Math.random() * 160, 520 + Math.random() * 200, 0, 0.09, 0.16);
      case 'found':
        for (const [i, step] of [0, 4, 7, 12, 16].entries()) this.tone('sine', pitch(step + 12), pitch(step + 12), i * 0.075, 0.55, 0.13);
        return;
      case 'pickle':
        this.tone('sine', 1500, 2300, 0, 0.12, 0.12);
        this.tone('sine', 2300, 2350, 0.1, 0.4, 0.09);
        return;
      case 'bark':
        for (const at of [0, 0.17]) {
          this.tone('sawtooth', 520, 210, at, 0.09, 0.16);
          this.rush(1300, at, 0.07, 0.25);
        }
        return;
      case 'run':
        for (let i = 0; i < 9; i++) this.rush(700 + (i % 2) * 300, 0.25 + i * 0.085, 0.05, 0.22 - i * 0.02);
        return;
      case 'open':
        for (let i = 0; i < 8; i++) this.tone('sine', 2100 + (i % 2) * 280, 2100 + (i % 2) * 280, i * 0.11, 0.16, 0.05);
        return;
      case 'cheer':
        for (const around of [700, 1100, 1700]) this.rush(around, Math.random() * 0.2, 2.4, 0.2);
        for (let i = 0; i < 12; i++) this.tone('triangle', 400 + Math.random() * 400, 700 + Math.random() * 500, Math.random() * 1.6, 0.25, 0.05);
    }
  }

  /** Silent until somebody has pressed something, because browsers insist. */
  wake(): void {
    if (!this.on || typeof AudioContext === 'undefined' || navigator.userActivation?.hasBeenActive === false) return;
    if (!this.context) {
      const context = (this.context = new AudioContext());
      this.out = context.createGain();
      this.out.gain.value = 0.5;
      this.out.connect(context.createDynamicsCompressor()).connect(context.destination);
      this.organ = context.createGain();
      this.organ.gain.value = 0;
      this.side = context.createStereoPanner();
      this.organ.connect(this.side).connect(this.out);
      this.hiss = context.createBuffer(1, context.sampleRate * 3, context.sampleRate);
      const data = this.hiss.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.context.state !== 'running' && !document.hidden) void this.context.resume();
  }

  private tone(type: OscillatorType, from: number, to: number, delay: number, seconds: number, loud: number): void {
    const context = this.context!;
    const when = context.currentTime + delay;
    const source = context.createOscillator();
    source.type = type;
    source.frequency.setValueAtTime(from, when);
    source.frequency.exponentialRampToValueAtTime(to, when + seconds);
    source.connect(this.swell(when, seconds, loud, this.out!));
    source.start(when);
    source.stop(when + seconds + 0.02);
  }

  private rush(around: number, delay: number, seconds: number, loud: number): void {
    const context = this.context!;
    const when = context.currentTime + delay;
    const source = context.createBufferSource();
    source.buffer = this.hiss;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = around;
    source.connect(filter).connect(this.swell(when, seconds, loud, this.out!));
    source.start(when, 0, seconds + 0.02);
  }

  private swell(when: number, seconds: number, loud: number, into: AudioNode): GainNode {
    const gain = this.context!.createGain();
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(loud, when + Math.min(0.03, seconds / 3));
    gain.gain.exponentialRampToValueAtTime(0.0001, when + seconds);
    gain.connect(into);
    return gain;
  }
}

const pitch = (steps: number): number => 392 * 2 ** (steps / 12);
