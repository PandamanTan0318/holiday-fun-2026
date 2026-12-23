/** Scissors, paper and a few small bells, all made from noise and tones. */
export class Sound {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  private noise: AudioBuffer | null = null;

  constructor(private on = true) {}

  get audible(): boolean {
    return this.on;
  }

  toggle(): boolean {
    this.on = !this.on;
    return this.on;
  }

  /** Everything here follows a press, which is when browsers allow sound. */
  private ready(): AudioContext | null {
    if (!this.on || typeof AudioContext === 'undefined') return null;
    if (!this.context) {
      const context = (this.context = new AudioContext());
      this.out = context.createGain();
      this.out.gain.value = 0.7;
      this.out.connect(context.createDynamicsCompressor()).connect(context.destination);
      this.noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
      const samples = this.noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }
    if (this.context.state === 'suspended') void this.context.resume();
    return this.context;
  }

  private puff(pitch: number, loud: number, seconds: number, delay = 0, q = 1.2): void {
    const context = this.ready();
    if (!context || !this.out) return;
    const when = context.currentTime + delay;
    const source = context.createBufferSource();
    source.buffer = this.noise;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = pitch;
    filter.Q.value = q;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(loud, when + seconds * 0.25);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + seconds);
    source.connect(filter).connect(gain).connect(this.out);
    source.start(when, Math.random() * 0.4, seconds + 0.02);
  }

  private bell(step: number, delay: number, loud = 0.12): void {
    const context = this.ready();
    if (!context || !this.out) return;
    const when = context.currentTime + delay;
    for (const [ratio, share] of [[1, 1], [2.76, 0.3], [5.4, 0.12]] as const) {
      const tone = context.createOscillator();
      tone.frequency.value = 880 * 2 ** (step / 12) * ratio;
      const gain = context.createGain();
      gain.gain.setValueAtTime(loud * share, when);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + 1.3 / ratio);
      tone.connect(gain).connect(this.out);
      tone.start(when);
      tone.stop(when + 1.4 / ratio);
    }
  }

  snip(): void {
    this.puff(3400, 0.5, 0.07);
    this.puff(6200, 0.35, 0.035, 0.075, 2);
  }

  /** The scissors working their way along. */
  slice(): void {
    this.puff(3800 + Math.random() * 900, 0.13, 0.05);
  }

  punch(): void {
    this.puff(420, 0.9, 0.06, 0, 0.8);
    this.puff(2600, 0.4, 0.03, 0.05);
  }

  rustle(times: number, apart: number): void {
    for (let i = 0; i < times; i++) {
      this.puff(1900 + i * 350, 0.4, 0.3, i * apart, 0.7);
      this.puff(3600, 0.16, 0.12, i * apart + 0.22, 0.7);
    }
  }

  reveal(): void {
    [0, 4, 7, 11, 14].forEach((step, i) => this.bell(step, i * 0.07));
  }

  hang(): void {
    this.bell(7, 0);
    this.bell(12, 0.12);
  }

  refuse(): void {
    this.puff(240, 0.5, 0.12, 0, 2);
    this.puff(200, 0.4, 0.12, 0.1, 2);
  }
}
