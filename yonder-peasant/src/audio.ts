import { CAROL, LINE, hertz, type Note } from './tune';

/** One beeper, and the wind. */
export class Sound {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  private wind: GainNode | null = null;
  private playing: { stop(): void }[] = [];
  private blowing = false;
  constructor(public on: boolean) {}

  /** Browsers only let sound start from a press. */
  async wake(): Promise<void> {
    if (!this.on || document.hidden || typeof AudioContext === 'undefined') return;
    if (!this.context) {
      const context = new AudioContext();
      this.context = context;
      // It comes out of a television, so there is not much bass or treble.
      const speaker = context.createBiquadFilter();
      speaker.type = 'lowpass';
      speaker.frequency.value = 3200;
      this.out = context.createGain();
      this.out.gain.value = 0.5;
      this.out.connect(speaker).connect(context.createDynamicsCompressor()).connect(context.destination);
      const long = context.sampleRate * 4;
      const noise = context.createBuffer(1, long, context.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < long; i++) data[i] = Math.random() * 2 - 1;
      const from = context.createBufferSource();
      from.buffer = noise;
      from.loop = true;
      const band = context.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = 420;
      band.Q.value = 2.4;
      const sway = context.createOscillator();
      sway.frequency.value = 0.11;
      const far = context.createGain();
      far.gain.value = 190;
      sway.connect(far).connect(band.frequency);
      this.wind = context.createGain();
      this.wind.gain.value = 0;
      from.connect(band).connect(this.wind).connect(this.out);
      from.start();
      sway.start();
    }
    if (this.context.state !== 'running') await this.context.resume().catch(() => undefined);
    // It may have been switched off, or hidden, while it was waking up.
    if (!this.on || document.hidden) this.rest();
    this.weather(this.blowing);
  }
  set(on: boolean): void {
    this.on = on;
    if (on) void this.wake();
    else {
      this.hush();
      this.rest();
    }
  }
  rest(): void {
    if (this.context && this.context.state !== 'closed') void this.context.suspend().catch(() => undefined);
  }
  again(): void {
    if (this.context) void this.wake();
  }
  hush(): void {
    for (const one of this.playing) one.stop();
    this.playing = [];
  }
  weather(blowing: boolean): void {
    this.blowing = blowing;
    if (this.context && this.wind) this.wind.gain.setTargetAtTime(blowing ? 0.16 : 0, this.context.currentTime, 0.8);
  }

  private beep(pitch: number, long: number, loud: number, wait = 0, type: OscillatorType = 'square', to = pitch): void {
    const { context, out } = this;
    if (!this.on || !context || !out || context.state !== 'running') return;
    const start = context.currentTime + wait;
    const voice = context.createOscillator();
    const gain = context.createGain();
    voice.type = type;
    voice.frequency.setValueAtTime(pitch, start);
    if (to !== pitch) voice.frequency.exponentialRampToValueAtTime(to, start + long);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(loud, start + 0.004);
    gain.gain.setValueAtTime(loud, start + long * 0.7);
    gain.gain.linearRampToValueAtTime(0, start + long);
    voice.connect(gain).connect(out);
    voice.start(start);
    voice.stop(start + long + 0.01);
    this.playing.push(voice);
    voice.onended = () => {
      this.playing = this.playing.filter((one) => one !== voice);
    };
  }
  key(): void {
    this.beep(1500, 0.008, 0.05);
  }
  enter(): void {
    this.beep(700, 0.03, 0.05);
  }
  step(snow: boolean): void {
    for (let i = 0; i < 4; i++) this.beep(snow ? 210 + (i % 2) * 40 : 110 + (i % 2) * 24, 0.035, 0.07, i * 0.17, 'triangle', snow ? 90 : 60);
  }
  score(): void {
    [0, 4, 7, 12].forEach((note, i) => this.beep(hertz(note), 0.07, 0.07, 0.12 + i * 0.075));
  }
  private tune(notes: readonly Note[], beat: number, parts: number): void {
    this.hush();
    let at = 0.1;
    for (const [note, beats] of notes) {
      this.beep(hertz(note), beats * beat * 0.92, 0.07, at);
      // Two more kings' worth of beeper, for the end.
      if (parts > 1) this.beep(hertz(note - (note === 2 || note === -1 || note === -5 ? 5 : 3)), beats * beat * 0.9, 0.032, at, 'triangle');
      if (parts > 2) this.beep(hertz([0, 4, 7, -3].includes(note) ? -24 : -17), beats * beat * 0.6, 0.09, at, 'triangle');
      at += beats * beat;
    }
  }
  title(): void {
    this.tune(LINE, 0.26, 1);
  }
  carol(): void {
    this.tune(CAROL, 0.3, 3);
  }
}
