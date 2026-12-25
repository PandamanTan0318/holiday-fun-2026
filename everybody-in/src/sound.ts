/** A clock on the wall, eight cameras, and a family that mostly communicates in noises. */
export class Sounds {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  private hiss: AudioBuffer | null = null;
  private nextTick = 0;
  private ticks = 0;

  constructor(private on: boolean) {}

  get playing(): boolean {
    return this.on;
  }
  set playing(on: boolean) {
    this.on = on;
    if (this.out && this.context) this.out.gain.setTargetAtTime(on ? 0.5 : 0, this.context.currentTime, 0.02);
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
        this.out.gain.value = 0.5;
        this.out.connect(context.createDynamicsCompressor()).connect(context.destination);
        this.hiss = context.createBuffer(1, context.sampleRate, context.sampleRate);
        const data = this.hiss.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      if (this.context.state !== 'running' && !document.hidden) void this.context.resume().catch(() => undefined);
      return true;
    } catch {
      return false;
    }
  }

  private tone(form: OscillatorType, from: number, to: number, start: number, long: number, loud: number, muffle = 0): void {
    const context = this.context!;
    const at = context.currentTime + 0.01 + start;
    const voice = context.createOscillator();
    const level = context.createGain();
    voice.type = form;
    voice.frequency.setValueAtTime(from, at);
    voice.frequency.exponentialRampToValueAtTime(to, at + long);
    level.gain.setValueAtTime(0, at);
    level.gain.linearRampToValueAtTime(loud, at + Math.min(0.02, long * 0.3));
    level.gain.exponentialRampToValueAtTime(0.0008, at + long);
    if (muffle) {
      const low = context.createBiquadFilter();
      low.type = 'lowpass';
      low.frequency.value = muffle;
      voice.connect(low).connect(level);
    } else voice.connect(level);
    level.connect(this.out!);
    voice.start(at);
    voice.stop(at + long + 0.02);
  }

  private click(pitch: number, start: number, long: number, loud: number): void {
    const context = this.context!;
    const at = context.currentTime + 0.01 + start;
    const voice = context.createBufferSource();
    const band = context.createBiquadFilter();
    const level = context.createGain();
    voice.buffer = this.hiss;
    band.type = 'bandpass';
    band.frequency.value = pitch;
    band.Q.value = 1.4;
    level.gain.setValueAtTime(loud, at);
    level.gain.exponentialRampToValueAtTime(0.0008, at + long);
    voice.connect(band).connect(level).connect(this.out!);
    voice.start(at, Math.random() * 0.5);
    voice.stop(at + long + 0.02);
  }

  /** Somebody sits down. `pitch` is their voice, and they say what they think of it without using words. */
  settle(pitch: number, mood: number): void {
    if (!this.wake()) return;
    this.click(300, 0, 0.12, 0.5);
    if (mood > 0) {
      this.tone('sawtooth', pitch, pitch * 1.25, 0.08, 0.13, 0.16, 900);
      this.tone('sawtooth', pitch * 1.2, pitch * 1.5, 0.23, 0.16, 0.16, 1200);
    } else if (mood < 0) this.tone('sawtooth', pitch * 1.05, pitch * 0.62, 0.08, 0.36, 0.24, 520);
    else this.tone('sawtooth', pitch, pitch * 0.96, 0.08, 0.14, 0.14, 700);
  }

  pick(): void {
    if (this.wake()) this.click(900, 0, 0.05, 0.3);
  }

  shutter(year: number): void {
    if (!this.wake()) return;
    if (year < 1960) {
      this.click(500, 0, 0.09, 1);
      this.click(1100, 0.07, 0.06, 0.7);
    } else if (year < 2000) {
      this.click(2100, 0, 0.05, 0.9);
      this.click(1200, 0.08, 0.06, 0.7);
      this.click(3200, 0, 0.3, 0.4);
      // Winding on, or the flash getting its breath back.
      if (year < 1980 || year === 1996) for (let i = 0; i < 9; i++) this.click(1900, 0.55 + i * 0.05, 0.03, 0.28);
      else this.tone('sine', 1800, 6200, 0.4, 1.4, 0.03);
    } else {
      this.tone('square', 1900, 1900, 0, 0.05, 0.07);
      this.click(2400, 0.06, 0.05, 0.8);
      this.click(1500, 0.14, 0.06, 0.6);
    }
  }

  beep(last: boolean): void {
    if (this.wake()) this.tone('square', last ? 1400 : 950, last ? 1400 : 950, 0, last ? 0.35 : 0.06, 0.06);
  }

  kept(good: boolean): void {
    if (!this.wake()) return;
    (good ? [392, 523, 659, 784] : [392, 440]).forEach((pitch, i) => {
      this.tone('triangle', pitch, pitch, i * 0.11, 0.7, 0.2);
      this.tone('sine', pitch * 2, pitch * 2, i * 0.11, 0.3, 0.07);
    });
  }

  /** The clock on the wall. Call it every frame. */
  play(): void {
    if (!this.on || this.context?.state !== 'running') return;
    const now = this.context.currentTime;
    if (now < this.nextTick) return;
    this.nextTick = now + 1;
    this.click(this.ticks++ % 2 ? 2600 : 3300, 0, 0.03, 0.1);
  }
}
