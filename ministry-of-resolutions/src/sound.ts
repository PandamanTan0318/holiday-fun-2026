/** The noises of an office: stamps, paper, a bell, and everybody mumbling. */
export class Sound {
  on = true;
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  private hiss: AudioBuffer | null = null;
  private mumbling = 0;

  /** Browsers only allow sound once somebody has pressed something. */
  wake(): void {
    if (!this.on) return;
    if (!this.context) {
      try {
        this.context = new AudioContext();
      } catch {
        return;
      }
      this.out = this.context.createGain();
      this.out.gain.value = 0.5;
      this.out.connect(this.context.createDynamicsCompressor()).connect(this.context.destination);
      this.hiss = this.context.createBuffer(1, this.context.sampleRate, this.context.sampleRate);
      const data = this.hiss.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.context.state === 'suspended') void this.context.resume().catch(() => undefined);
  }
  set(on: boolean): void {
    this.on = on;
    if (on) this.wake();
    else if (this.context) void this.context.suspend().catch(() => undefined);
  }
  /** Quiet while nobody's looking. */
  hush(away: boolean): void {
    if (!this.context || !this.on) return;
    void (away ? this.context.suspend() : this.context.resume()).catch(() => undefined);
  }

  private tone(kind: OscillatorType, pitch: number, at: number, long: number, loud: number, to = pitch): void {
    const { context, out } = this;
    if (!this.on || !context || !out || context.state === 'suspended') return;
    const from = context.currentTime + at;
    const voice = context.createOscillator();
    const gain = context.createGain();
    voice.type = kind;
    voice.frequency.setValueAtTime(pitch, from);
    if (to !== pitch) voice.frequency.exponentialRampToValueAtTime(to, from + long);
    gain.gain.setValueAtTime(0.0001, from);
    gain.gain.exponentialRampToValueAtTime(loud, from + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, from + long);
    voice.connect(gain).connect(out);
    voice.start(from);
    voice.stop(from + long + 0.02);
  }
  private rush(pitch: number, to: number, at: number, long: number, loud: number, sharp = 1): void {
    const { context, out, hiss } = this;
    if (!this.on || !context || !out || !hiss || context.state === 'suspended') return;
    const from = context.currentTime + at;
    const noise = context.createBufferSource();
    noise.buffer = hiss;
    noise.loop = true;
    const band = context.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.value = sharp;
    band.frequency.setValueAtTime(pitch, from);
    band.frequency.exponentialRampToValueAtTime(to, from + long);
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, from);
    gain.gain.exponentialRampToValueAtTime(loud, from + long * 0.15);
    gain.gain.exponentialRampToValueAtTime(0.0001, from + long);
    noise.connect(band).connect(gain).connect(out);
    noise.start(from, Math.random() * 0.5);
    noise.stop(from + long + 0.02);
  }

  stamp(granted: boolean): void {
    this.tone('sine', granted ? 130 : 95, 0, 0.16, 0.9, 45);
    this.rush(900, 300, 0, 0.07, 0.7);
    this.tone('square', 1900, 0.13, 0.03, 0.05, 900);
  }
  paper(): void {
    this.rush(2600, 5200, 0, 0.2, 0.22, 0.7);
  }
  bell(): void {
    for (const [pitch, loud] of [[2093, 0.3], [5587, 0.08], [3520, 0.06]] as const) this.tone('sine', pitch, 0, 1.1, loud);
  }
  /** The pink slip, coming down the tube. */
  tube(): void {
    this.rush(300, 1500, 0, 0.55, 0.5, 3);
    this.tone('sine', 170, 0.55, 0.12, 0.6, 70);
  }
  tick(): void {
    this.tone('square', 1300, 0, 0.025, 0.06, 700);
  }
  sip(cold: boolean): void {
    this.rush(1200, cold ? 700 : 3000, 0, 0.35, 0.18, 6);
    this.tone('sine', 300, 0.42, 0.09, 0.2, 160);
  }
  midnight(): void {
    for (let i = 0; i < 12; i++) for (const [by, loud] of [[1, 0.3], [2.76, 0.1], [5.4, 0.04]] as const) this.tone('sine', 196 * by, i * 0.55, 1.8, loud);
  }
  /** Words nobody can make out, in their own voice. The same person always sounds the same. */
  mumble(who: string, text: string): void {
    const { context } = this;
    if (!context) return;
    let seed = 7;
    for (const letter of who) seed = (seed * 31 + letter.charCodeAt(0)) >>> 0;
    const pitch = who === 'biscuit' ? 330 : 110 + (seed % 12) * 17;
    const kind: OscillatorType = seed % 3 ? 'triangle' : 'sawtooth';
    // Nobody talks over the last one for long.
    const from = Math.max(0.05, Math.min(0.4, this.mumbling - context.currentTime));
    const words = text.replace(/[(].*?[)]/g, '').split(' ').filter(Boolean).slice(0, 14);
    let at = from;
    for (const word of words) {
      const beats = Math.max(1, Math.min(3, Math.round(word.length / 3)));
      for (let i = 0; i < beats; i++) {
        const lift = 1 + (((word.charCodeAt(i % word.length) * 13) % 9) - 4) * 0.045;
        this.tone(kind, pitch * lift, at, 0.085, kind === 'sawtooth' ? 0.07 : 0.16, pitch * lift * 0.88);
        at += 0.085;
      }
      at += /[.!?,…]/.test(word) ? 0.16 : 0.035;
    }
    this.mumbling = context.currentTime + at;
  }
}
