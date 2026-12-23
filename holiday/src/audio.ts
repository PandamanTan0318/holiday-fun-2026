import { seeded } from './compose';

export const VOICES = ['carolers', 'bells', 'music box', 'cats'] as const;
export type VoiceName = (typeof VOICES)[number];

const frequency = (pitch: number): number => 440 * 2 ** ((pitch - 69) / 12);

/** Resonances of a sung vowel, as [frequency, width, level]. */
const VOWELS = [
  [[800, 6, 1], [1150, 9, 0.55], [2900, 12, 0.22]], // ah
  [[450, 6, 1], [800, 9, 0.5], [2830, 12, 0.14]], // oh
  [[400, 6, 1], [1600, 9, 0.4], [2700, 12, 0.24]], // eh
] as const;

/** Everything you hear, made from oscillators and noise. There are no samples. */
export class Band {
  private readonly context: BaseAudioContext;
  private readonly dry: GainNode;
  private readonly echo: GainNode;
  private readonly noise: AudioBuffer;
  private readonly live = new Set<AudioScheduledSourceNode>();

  /** Give it an offline context to render a carol without speakers. */
  constructor(context: BaseAudioContext = new AudioContext()) {
    this.context = context;
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -14;
    limiter.ratio.value = 6;
    limiter.connect(context.destination);

    this.dry = context.createGain();
    this.dry.gain.value = 0.75;
    this.dry.connect(limiter);

    // The echo of a narrow street under snow: soft, dark and not very long.
    const random = seeded(12);
    const length = Math.floor(context.sampleRate * 2.2);
    const impulse = context.createBuffer(2, length, context.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const data = impulse.getChannelData(channel);
      let last = 0;
      for (let i = 0; i < length; i++) {
        last += ((random() * 2 - 1) - last) * 0.35;
        data[i] = last * (1 - i / length) ** 3.2;
      }
    }
    const street = context.createConvolver();
    street.buffer = impulse;
    this.echo = context.createGain();
    this.echo.gain.value = 0.5;
    this.echo.connect(street).connect(limiter);

    this.noise = context.createBuffer(1, context.sampleRate / 4, context.sampleRate);
    const hiss = this.noise.getChannelData(0);
    for (let i = 0; i < hiss.length; i++) hiss[i] = random() * 2 - 1;
  }

  get now(): number {
    return this.context.currentTime;
  }

  /** Browsers keep sound off until a press, and may suspend it again later. */
  wake(): void {
    if (this.context instanceof AudioContext && this.context.state !== 'running') {
      this.context.resume().catch(() => undefined);
    }
  }

  /** Stop everything that is sounding or due to sound. */
  hush(): void {
    for (const source of this.live) {
      try {
        source.stop();
      } catch {
        // It had already finished.
      }
    }
    this.live.clear();
  }

  private output(pan: number, wet: number): GainNode {
    const gain = this.context.createGain();
    const panner = this.context.createStereoPanner();
    panner.pan.value = pan;
    const send = this.context.createGain();
    send.gain.value = wet;
    gain.connect(panner);
    panner.connect(this.dry);
    panner.connect(send).connect(this.echo);
    return gain;
  }

  private run(source: AudioScheduledSourceNode, from: number, to: number): void {
    source.start(from);
    source.stop(to);
    this.live.add(source);
    source.addEventListener('ended', () => this.live.delete(source));
  }

  private tone(type: OscillatorType, hertz: number, from: number, to: number, into: AudioNode, detune = 0): OscillatorNode {
    const oscillator = this.context.createOscillator();
    oscillator.type = type;
    oscillator.frequency.value = hertz;
    oscillator.detune.value = detune;
    oscillator.connect(into);
    this.run(oscillator, from, to);
    return oscillator;
  }

  /** One singer. `crowd` is how many sing at once, so that chords stay level. */
  sing(voice: VoiceName, pitch: number, row: number, time: number, seconds: number, crowd = 1): void {
    const level = 1 / Math.sqrt(Math.max(1, crowd));
    const pan = (row % 5) * 0.16 - 0.32;
    if (voice === 'bells') this.ring(pitch, time, level, pan);
    else if (voice === 'music box') this.pluck(pitch, time, level, pan);
    else if (voice === 'cats') this.meow(pitch, time, seconds, level, pan, row);
    else this.carol(pitch, time, seconds, level, pan, row);
  }

  private ring(pitch: number, time: number, level: number, pan: number): void {
    const out = this.output(pan, 0.7);
    // A handbell's strongest overtone is a twelfth above the note.
    for (const [ratio, volume, decay] of [[1, 0.26, 2.4], [3, 0.09, 1.1], [4.2, 0.035, 0.5], [8.1, 0.018, 0.16]] as const) {
      const gain = this.context.createGain();
      gain.gain.setValueAtTime(0, time);
      gain.gain.linearRampToValueAtTime(volume * level, time + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + decay);
      gain.connect(out);
      this.tone('sine', frequency(pitch + 12) * ratio, time, time + decay, gain, ratio === 1 ? 2 : 0);
    }
  }

  private pluck(pitch: number, time: number, level: number, pan: number): void {
    const out = this.output(pan, 0.45);
    for (const [ratio, volume, decay] of [[1, 0.24, 1.3], [2, 0.07, 0.7], [5.4, 0.05, 0.12], [9.2, 0.03, 0.05]] as const) {
      const gain = this.context.createGain();
      gain.gain.setValueAtTime(volume * level, time);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + decay);
      gain.connect(out);
      this.tone(ratio === 1 ? 'triangle' : 'sine', frequency(pitch + 12) * ratio, time, time + decay, gain);
    }
  }

  private carol(pitch: number, time: number, seconds: number, level: number, pan: number, row: number): void {
    const length = Math.max(0.2, seconds * 0.94);
    const end = time + length + 0.22;
    const out = this.output(pan, 0.75);
    out.gain.setValueAtTime(0, time);
    out.gain.linearRampToValueAtTime(0.34 * level, time + 0.05);
    out.gain.setValueAtTime(0.34 * level, time + length * 0.8);
    out.gain.linearRampToValueAtTime(0, end);

    const throat = this.context.createGain();
    for (const [hertz, width, volume] of VOWELS[row % VOWELS.length] ?? VOWELS[0]) {
      const formant = this.context.createBiquadFilter();
      formant.type = 'bandpass';
      formant.frequency.value = hertz;
      formant.Q.value = width;
      const gain = this.context.createGain();
      gain.gain.value = volume * 1.5;
      throat.connect(formant).connect(gain).connect(out);
    }
    // Some of the plain voice, so high notes keep their pitch.
    const chest = this.context.createBiquadFilter();
    chest.type = 'lowpass';
    chest.frequency.value = frequency(pitch) * 1.6;
    const body = this.context.createGain();
    body.gain.value = 0.42;
    throat.connect(chest).connect(body).connect(out);

    const wobble = this.context.createGain();
    wobble.gain.setValueAtTime(0, time);
    wobble.gain.linearRampToValueAtTime(14, time + Math.min(0.5, length));
    this.tone('sine', 5.1 + (row % 3) * 0.3, time, end, wobble);
    for (const detune of [-9, 7]) {
      const voice = this.tone('sawtooth', frequency(pitch), time, end, throat, detune);
      wobble.connect(voice.detune);
    }
  }

  private meow(pitch: number, time: number, seconds: number, level: number, pan: number, row: number): void {
    const length = Math.min(0.9, Math.max(0.24, seconds * 0.95));
    const end = time + length;
    const out = this.output(pan, 0.35);
    out.gain.setValueAtTime(0, time);
    out.gain.linearRampToValueAtTime(0.5 * level, time + 0.04);
    out.gain.setValueAtTime(0.5 * level, time + length * 0.6);
    out.gain.linearRampToValueAtTime(0, end);

    // "Mee" is bright, "ow" is dark, and the mouth moves between them.
    const mouth = this.context.createBiquadFilter();
    mouth.type = 'bandpass';
    mouth.Q.value = 2.6;
    mouth.frequency.setValueAtTime(700, time);
    mouth.frequency.linearRampToValueAtTime(2300 + (row % 4) * 180, time + length * 0.3);
    mouth.frequency.linearRampToValueAtTime(750, end);
    const body = this.context.createBiquadFilter();
    body.type = 'lowpass';
    body.frequency.value = frequency(pitch) * 1.8;
    const bodyLevel = this.context.createGain();
    bodyLevel.gain.value = 0.35;
    mouth.connect(out);
    body.connect(bodyLevel).connect(out);

    const throat = this.tone('sawtooth', frequency(pitch), time, end, mouth);
    throat.connect(body);
    throat.detune.setValueAtTime(-350, time);
    throat.detune.linearRampToValueAtTime(20, time + Math.min(0.09, length * 0.3));
    throat.detune.setValueAtTime(0, time + length * 0.72);
    throat.detune.linearRampToValueAtTime(-260, end);
  }

  /** The shops hum one chord: a low note and three soft ones over it. */
  hum(pitches: readonly number[], time: number, seconds: number): void {
    const end = time + seconds + 0.25;
    const out = this.output(0, 0.5);
    out.gain.setValueAtTime(0, time);
    out.gain.linearRampToValueAtTime(1, time + 0.09);
    out.gain.setValueAtTime(1, time + seconds * 0.85);
    out.gain.linearRampToValueAtTime(0, end);
    pitches.forEach((pitch, i) => {
      const gain = this.context.createGain();
      gain.gain.value = i === 0 ? 0.17 : 0.05;
      gain.connect(out);
      this.tone('triangle', frequency(pitch), time, end, gain, i * 3 - 4);
      if (i > 0) this.tone('sine', frequency(pitch + 12), time, end, gain, 4 - i * 3);
    });
  }

  /** The harness on the reindeer, which keeps the beat. */
  jingle(time: number, strong: boolean): void {
    const out = this.output(0.1, 0.25);
    const decay = strong ? 0.16 : 0.09;
    out.gain.setValueAtTime(strong ? 0.09 : 0.045, time);
    out.gain.exponentialRampToValueAtTime(0.0001, time + decay);
    const hiss = this.context.createBufferSource();
    hiss.buffer = this.noise;
    const bright = this.context.createBiquadFilter();
    bright.type = 'highpass';
    bright.frequency.value = 7200;
    hiss.connect(bright).connect(out);
    this.run(hiss, time, time + decay);
    for (const hertz of [5230, 6410, 7870]) {
      const gain = this.context.createGain();
      gain.gain.value = 0.18;
      gain.connect(out);
      this.tone('sine', hertz, time, time + decay, gain);
    }
  }
}
