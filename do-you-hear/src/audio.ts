import { BAR, EIGHTH, hertz, PARTS, type Part } from './carol';
import { PEOPLE, type Who } from './people';
import type { Line } from './script';

/** What each of them sings, how loudly, and how much they wobble. */
const VOICES: Partial<Record<Who, { part: Part; octave?: number; loud: number; wobble: number; type?: OscillatorType }>> = {
  vicar: { part: 'treble', octave: -1, loud: 0.8, wobble: 5 },
  tripp: { part: 'alto', loud: 0.55, wobble: 14 },
  dunnock: { part: 'tenor', loud: 0.7, wobble: 4 },
  queenie: { part: 'treble', loud: 0.6, wobble: 9 },
  augusta: { part: 'alto', loud: 0.4, wobble: 22 },
  surgery: { part: 'treble', octave: 1, loud: 0.13, wobble: 30, type: 'triangle' },
  ted: { part: 'bass', loud: 1, wobble: 4 },
  pym: { part: 'treble', loud: 0.85, wobble: 5 },
  gale: { part: 'tenor', loud: 0.6, wobble: 8 },
  joan: { part: 'alto', loud: 0.7, wobble: 3 },
  desmond: { part: 'bass', loud: 1, wobble: 6 },
  pocket: { part: 'bass', loud: 1.1, wobble: 8 },
  toby: { part: 'treble', loud: 0.6, wobble: 2 },
};

/** Everything goes down the line, so everything is a bit tinny. */
export class Sound {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  private wire: AudioNode | null = null;
  private hiss: AudioBuffer | null = null;
  private saying: GainNode | null = null;
  /** Everything that isn't somebody's voice, so that it can be cut short. */
  private desk: GainNode | null = null;
  private choir: GainNode | null = null;
  private echo: GainNode | null = null;

  constructor(public on: boolean) {}

  /** Browsers only let sound start from a press. */
  async wake(): Promise<void> {
    if (!this.on || document.hidden) return;
    if (!this.context) {
      if (typeof AudioContext === 'undefined') return;
      const context = new AudioContext();
      this.context = context;
      this.out = context.createGain();
      this.out.gain.value = 0.5;
      this.out.connect(context.createDynamicsCompressor()).connect(context.destination);
      const low = context.createBiquadFilter();
      low.type = 'highpass';
      low.frequency.value = 380;
      const high = context.createBiquadFilter();
      high.type = 'lowpass';
      high.frequency.value = 2900;
      low.connect(high).connect(this.out);
      this.wire = low;
      this.hiss = context.createBuffer(1, context.sampleRate / 2, context.sampleRate);
      const data = this.hiss.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.context.state !== 'running') await this.context.resume().catch(() => undefined);
  }
  set(on: boolean): void {
    this.on = on;
    if (on) void this.wake();
    else {
      // Gone for good, or half a bar would be waiting when the sound came back.
      this.hush();
      this.rests();
      this.rest();
    }
  }
  rest(): void {
    if (this.context?.state === 'running') void this.context.suspend().catch(() => undefined);
  }
  again(): void {
    if (this.context) void this.wake();
  }
  private get counter(): GainNode | null {
    if (!this.live) return null;
    if (!this.desk) {
      this.desk = this.live.context.createGain();
      this.desk.connect(this.live.out);
    }
    return this.desk;
  }
  /** Let go of whatever is going through this. */
  private cut(through: GainNode | null): void {
    if (!through || !this.context) return;
    if (this.context.state !== 'running' || !this.on) return through.disconnect();
    through.gain.cancelScheduledValues(0);
    through.gain.setTargetAtTime(0, this.context.currentTime, 0.02);
    setTimeout(() => through.disconnect(), 250);
  }
  /** The choir stops. */
  rests(): void {
    this.cut(this.choir);
    this.cut(this.echo);
    this.choir = null;
    this.echo = null;
  }
  private get live(): { context: AudioContext; out: GainNode; wire: AudioNode } | null {
    const { context, out, wire } = this;
    return this.on && context && out && wire && context.state === 'running' ? { context, out, wire } : null;
  }

  private tone(pitch: number, long: number, loud: number, wait = 0, type: OscillatorType = 'sine', slide = 1): void {
    const live = this.live;
    const counter = this.counter;
    if (!live || !counter) return;
    const start = live.context.currentTime + wait;
    const voice = live.context.createOscillator();
    const gain = live.context.createGain();
    voice.type = type;
    voice.frequency.setValueAtTime(pitch, start);
    if (slide !== 1) voice.frequency.exponentialRampToValueAtTime(pitch * slide, start + long);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(loud, start + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + long);
    voice.connect(gain).connect(counter);
    voice.start(start);
    voice.stop(start + long + 0.02);
  }
  private noise(long: number, loud: number, pitch: number, wait = 0): void {
    const live = this.live;
    const counter = this.counter;
    if (!live || !counter || !this.hiss) return;
    const start = live.context.currentTime + wait;
    const source = live.context.createBufferSource();
    source.buffer = this.hiss;
    source.loop = true;
    const filter = live.context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = pitch;
    const gain = live.context.createGain();
    gain.gain.setValueAtTime(loud, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + long);
    source.connect(filter).connect(gain).connect(counter);
    source.start(start);
    source.stop(start + long + 0.02);
  }

  plug(): void {
    this.noise(0.05, 0.9, 1900);
    this.tone(130, 0.12, 0.5, 0.01, 'triangle', 0.6);
    this.noise(0.09, 0.25, 700, 0.03);
  }
  unplug(): void {
    this.noise(0.05, 0.5, 1200);
    this.tone(95, 0.1, 0.3, 0, 'triangle', 1.5);
  }
  /** The buzzer that goes with a lamp. */
  buzz(): void {
    for (const wait of [0, 0.16]) this.tone(62, 0.12, 0.16, wait, 'square');
  }
  /** Two rings, a long way off. */
  ring(): void {
    for (const wait of [0.12, 0.5]) for (let i = 0; i < 7; i++) this.tone(i % 2 ? 1180 : 1420, 0.09, 0.09, wait + i * 0.04);
  }
  /** Somebody's evening has come right. */
  bloom(): void {
    [0, 4, 7, 12, 16].forEach((step, i) => this.tone(hertz(step + 12), 1.6, 0.13, i * 0.09, 'triangle'));
  }

  /** Not words, but you can tell who it is. */
  speak({ who, mood, text }: Line, wait = 0): void {
    this.cut(this.saying);
    this.saying = null;
    if (!who) return this.happens(text, wait);
    const live = this.live;
    if (!live) return;
    const { context } = live;
    const mouth = context.createGain();
    mouth.connect(live.wire);
    this.saying = mouth;
    const words = text.split(/\s+/).slice(0, 12);
    const loudest = text.length > 4 && text === text.toUpperCase();
    const lift = { plain: 1, glad: 1.14, sad: 0.9, shock: 1.24, cross: 1.06 }[mood];
    const pace = { plain: 0.115, glad: 0.1, sad: 0.15, shock: 0.095, cross: 0.1 }[mood];
    const voice = context.createOscillator();
    voice.type = who === 'surgery' ? 'square' : 'sawtooth';
    const formants = [0, 1].map((n) => {
      const filter = context.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 5 - n;
      voice.connect(filter).connect(mouth);
      return filter;
    });
    mouth.gain.value = 0;
    let at = context.currentTime + 0.04 + wait;
    voice.start(at);
    words.forEach((word, w) => {
      const beats = Math.min(3, Math.max(1, Math.round(word.replace(/[^a-z]/gi, '').length / 3)));
      for (let b = 0; b < beats; b++) {
        const fall = 1.1 - 0.2 * (w / words.length) + (w === words.length - 1 && text.endsWith('?') ? 0.35 : 0);
        const code = word.charCodeAt(b % word.length);
        voice.frequency.setTargetAtTime(PEOPLE[who].pitch * lift * fall * (0.94 + (code % 7) * 0.02), at, 0.018);
        formants[0]!.frequency.setTargetAtTime(420 + (code % 5) * 110, at, 0.02);
        formants[1]!.frequency.setTargetAtTime(1100 + (code % 8) * 170, at, 0.02);
        mouth.gain.setTargetAtTime(loudest || word === word.toUpperCase() && word.length > 3 ? 1.1 : 0.7, at, 0.012);
        mouth.gain.setTargetAtTime(0.03, at + pace * 0.62, 0.016);
        at += pace;
      }
      mouth.gain.setTargetAtTime(0, at, 0.012);
      at += /[.,!?]$/.test(word) ? pace * 1.6 : pace * 0.35;
    });
    voice.stop(at + 0.1);
  }
  hush(): void {
    this.cut(this.saying);
    this.cut(this.desk);
    this.saying = null;
    this.desk = null;
  }
  /** Things that aren't somebody talking. */
  private happens(text: string, wait: number): void {
    if (/^Pip/.test(text)) for (let i = 0; i < 3; i++) this.tone(1000, 0.1, 0.22, 0.1 + i * 0.6);
    else if (/grunt/.test(text)) for (let i = 0; i < 4; i++) this.tone(92 + i * 9, 0.16, 0.4, 0.1 + i * 0.24, 'sawtooth', 0.6);
    else if (/Waaa/.test(text)) for (let i = 0; i < 3; i++) this.tone(520, 0.5, 0.16, 0.5 + i * 0.6, 'sawtooth', 0.72);
    else if (/roar|engine/i.test(text)) for (let i = 0; i < 16; i++) this.tone(58 + i * 2, 0.09, 0.4, 0.2 + i * 0.08 * (1.4 - i / 24), 'sawtooth', 0.7);
    else if (/Eleven voices/.test(text)) [7, 9, 7, 4, 7, 9, 7, 4].forEach((step, i) => [0, 12].forEach((up) => this.tone(hertz(step + up), 0.7, 0.07, 0.1 + [0, 0.75, 1, 1.5, 3, 3.75, 4, 4.5][i]!, 'triangle')));
    else if (/hang up|gone|telephone down/.test(text)) this.unplug();
    else this.noise(0.25, 0.12, 900, wait);
  }

  /** One note, to say they're there. */
  hello(who: Who, nth: number): void {
    this.sing([who], nth % 4, 0, 1.4);
  }
  /** Start a bar of the carol, `wait` seconds from now. */
  bar(who: readonly Who[], bar: number, wait: number): void {
    this.sing(who, bar, wait);
  }
  private sing(singers: readonly Who[], bar: number, wait: number, only = Infinity): void {
    const live = this.live;
    if (!live) return;
    const { context } = live;
    if (!this.choir) {
      this.choir = context.createGain();
      this.choir.gain.value = 0.3;
      const echo = context.createDelay(1);
      echo.delayTime.value = 0.21;
      const back = context.createGain();
      back.gain.value = 0.28;
      this.echo = back;
      this.choir.connect(live.wire);
      this.choir.connect(echo).connect(back).connect(echo);
      back.connect(live.wire);
    }
    const from = context.currentTime + wait;
    for (const who of singers) {
      const voice = VOICES[who];
      if (!voice) continue;
      const notes = PARTS[voice.part].filter(({ at }) => at >= bar * BAR && at < (bar + 1) * BAR);
      if (!notes.length) continue;
      const mouth = context.createGain();
      mouth.gain.value = 0;
      mouth.connect(this.choir);
      // Eleven children need more than one voice.
      const crowd = who === 'pym' ? [-9, 0, 8] : [0];
      const wobble = context.createOscillator();
      const depth = context.createGain();
      wobble.frequency.value = 4.7 + voice.wobble / 40;
      depth.gain.value = voice.wobble;
      wobble.connect(depth);
      const formant = [[650, 5], [1080, 7], [2500, 6]].map(([pitch, q]) => {
        const filter = context.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = pitch!;
        filter.Q.value = q!;
        filter.connect(mouth);
        return filter;
      });
      const late = who === 'surgery' ? 0.12 : who === 'toby' ? 0.03 : 0;
      const end = from + Math.min(only, BAR * EIGHTH) + late + 0.15;
      const oscillators = crowd.map((cents) => {
        const source = context.createOscillator();
        source.type = voice.type ?? 'sawtooth';
        source.detune.value = cents;
        depth.connect(source.detune);
        for (const filter of formant) source.connect(filter);
        source.start(Math.max(context.currentTime, from + late));
        source.stop(end);
        return source;
      });
      wobble.start(from);
      wobble.stop(end);
      for (const { at, long, pitch } of notes) {
        const start = from + late + (at - bar * BAR) * EIGHTH;
        const length = Math.min(only, long * EIGHTH);
        if (start >= from + late + only) break;
        for (const source of oscillators) source.frequency.setValueAtTime(hertz(pitch + 12 * (voice.octave ?? 0)), start);
        mouth.gain.setTargetAtTime(voice.loud / crowd.length ** 0.5, start, 0.045);
        mouth.gain.setTargetAtTime(voice.loud * 0.12, start + length - 0.09, 0.035);
      }
      mouth.gain.setTargetAtTime(0, end - 0.13, 0.03);
    }
  }
}
