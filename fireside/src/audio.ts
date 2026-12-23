/** The sounds of the room. All of it is made here, from noise and a few tones. */
export class Sound {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private on = true;

  get audible(): boolean {
    return this.on;
  }

  /** Browsers allow sound only after a press, so this is called from one. */
  start(): void {
    if (this.context) {
      if (this.on && this.context.state === 'suspended') void this.context.resume();
      return;
    }
    if (!this.on || typeof AudioContext === 'undefined') return;
    const context = (this.context = new AudioContext());
    this.out = context.createGain();
    this.out.gain.setValueAtTime(0, context.currentTime);
    this.out.gain.linearRampToValueAtTime(0.9, context.currentTime + 1.5);
    const limit = context.createDynamicsCompressor();
    this.out.connect(limit).connect(context.destination);

    const length = context.sampleRate * 4;
    this.noise = context.createBuffer(1, length, context.sampleRate);
    const samples = this.noise.getChannelData(0);
    for (let i = 0; i < length; i++) samples[i] = Math.random() * 2 - 1;

    // The fire's low breath, and wind in the chimney.
    this.bed(180, 'lowpass', 0.5, 0.48, 0.17, 0.23);
    this.bed(620, 'bandpass', 0.7, 0.035, 0.02, 0.6);
    this.bed(340, 'bandpass', 5, 0.05, 0.045, 0.07);
  }

  toggle(): boolean {
    this.set(!this.on);
    return this.on;
  }

  set(on: boolean): void {
    this.on = on;
    if (!on) void this.context?.suspend();
    else if (this.context) void this.context.resume();
  }

  /** Hold the sound for a while, without changing whether it is wanted. */
  pause(paused: boolean): void {
    if (paused) void this.context?.suspend();
    else if (this.on) void this.context?.resume();
  }

  /** A context made by this very press is not running yet, but will be before anyone notices. */
  private get ready(): boolean {
    return this.on && (this.context?.state === 'running' || this.context?.currentTime === 0);
  }

  /** Steady noise whose loudness drifts up and down. */
  private bed(pitch: number, type: BiquadFilterType, q: number, loud: number, drift: number, pace: number): void {
    const { context, out, noise } = this;
    if (!context || !out) return;
    const source = context.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = pitch;
    filter.Q.value = q;
    const gain = context.createGain();
    gain.gain.value = loud;
    const wave = context.createOscillator();
    wave.frequency.value = pace;
    const depth = context.createGain();
    depth.gain.value = drift;
    wave.connect(depth).connect(gain.gain);
    source.connect(filter).connect(gain).connect(out);
    source.start(0, Math.random() * 3);
    wave.start();
  }

  /** A burst of noise that dies away. */
  private puff(pitch: number, q: number, loud: number, seconds: number, delay = 0, type: BiquadFilterType = 'bandpass'): void {
    const { context, out, noise } = this;
    if (!context || !out || !this.ready) return;
    const when = context.currentTime + delay;
    const source = context.createBufferSource();
    source.buffer = noise;
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = pitch;
    filter.Q.value = q;
    const gain = context.createGain();
    gain.gain.setValueAtTime(loud, when);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + seconds);
    source.connect(filter).connect(gain).connect(out);
    source.start(when, Math.random() * 3, seconds + 0.02);
  }

  /** A tone that slides from the first pitch to the last. */
  private tone(type: OscillatorType, pitches: readonly number[], loud: number, seconds: number, delay = 0, through = 6000): void {
    const { context, out } = this;
    if (!context || !out || !this.ready) return;
    const when = context.currentTime + delay;
    const source = context.createOscillator();
    source.type = type;
    pitches.forEach((pitch, i) => {
      const t = when + (seconds * i) / Math.max(1, pitches.length - 1);
      if (i === 0) source.frequency.setValueAtTime(pitch, t);
      else source.frequency.exponentialRampToValueAtTime(pitch, t);
    });
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = through;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(loud, when + Math.min(0.04, seconds * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, when + seconds);
    source.connect(filter).connect(gain).connect(out);
    source.start(when);
    source.stop(when + seconds + 0.05);
  }

  /** A log spits. Small ones tick and large ones crack. */
  pop(loud: number): void {
    this.puff(1400 + Math.random() * 3800, 1.4, loud * 1.3, 0.012 + loud * 0.05);
    if (loud > 0.45) {
      this.puff(500, 0.8, loud * 0.8, 0.09);
      for (let i = 0; i < 4; i++) this.puff(2600 + Math.random() * 3000, 2, loud * 0.4, 0.014, 0.03 + Math.random() * 0.2);
    }
  }

  whoosh(): void {
    this.puff(420, 0.6, 0.5, 0.9);
    this.tone('sine', [110, 48], 0.5, 0.22);
    for (let i = 0; i < 14; i++) this.puff(1800 + Math.random() * 3600, 2, 0.12 + Math.random() * 0.25, 0.02, 0.1 + Math.random() * 1.3);
  }

  purr(): void {
    // Two strokes, out and in, of about 25 small beats a second.
    for (let i = 0; i < 80; i++) {
      const stroke = Math.floor(i / 20);
      const swell = Math.sin((((i % 20) + 1) / 21) * Math.PI);
      this.puff(stroke % 2 ? 190 : 150, 1.2, 0.34 * swell + 0.02, 0.045, i * 0.04 + stroke * 0.09, 'lowpass');
    }
  }

  mew(high = 1): void {
    this.tone('sawtooth', [520 * high, 830 * high, 760 * high, 480 * high], 0.07, 0.42, 0, 1700 * high);
  }

  woof(high = 1): void {
    for (const delay of high > 1 ? [0, 0.19] : [0]) {
      this.tone('sawtooth', [230 * high, 260 * high, 110 * high], 0.28, 0.16, delay, 900 * high);
      this.puff(600 * high, 0.9, 0.3, 0.1, delay);
    }
  }

  crunch(): void {
    for (let i = 0; i < 5; i++) this.puff(1500 + Math.random() * 900, 1, 0.3 - i * 0.03, 0.06, i * 0.17);
  }

  thump(): void {
    this.tone('sine', [120, 60], 0.3, 0.12);
  }

  chime(times: number): void {
    for (let i = 0; i < times; i++) {
      for (const [ratio, loud] of [[1, 0.16], [2.02, 0.07], [2.98, 0.05], [4.1, 0.02]] as const) this.tone('sine', [523 * ratio, 522 * ratio], loud, 1.7, i * 0.85);
    }
  }

  jingle(from = 0): void {
    [0, 4, 7, 12, 16].forEach((step, i) => this.tone('sine', [1046 * 2 ** ((step + from) / 12)], 0.07, 0.6, i * 0.075));
  }

  fanfare(): void {
    [0, 4, 7, 12, 7, 12, 16, 19, 24].forEach((step, i) => {
      this.tone('triangle', [523 * 2 ** (step / 12)], 0.1, 1.1, i * 0.15);
    });
  }

  squeak(): void {
    this.tone('sine', [1900, 2700, 2200], 0.05, 0.1);
    this.tone('sine', [2100, 2900, 2300], 0.05, 0.1, 0.16);
  }
}
