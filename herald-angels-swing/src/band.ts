import type { Act } from './programme';
import type { Hit, Note, Score, Sign } from './score';

const hertz = (pitch: number): number => 440 * 2 ** ((pitch - 69) / 12);
/** Seconds ahead that the band is told what to play. */
const AHEAD = 0.3;

export interface Shown {
  readonly at: number;
  /** Beats, for a note that is held. */
  readonly long: number;
  readonly hit: Hit;
}

type Shape = readonly (readonly [after: number, level: number])[];

/**
 * The band. Everything is timed by `performance.now()`, the clock that presses are stamped with, and
 * turned into the sound card's time on the way out. That takes the delay of the speakers into account
 * wherever the browser knows it.
 */
export class Band {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  /** Everything belonging to the number being played goes through here, so that it can all stop at once. */
  private stand: GainNode | null = null;
  private score: Score | null = null;
  /** `performance.now()` at beat 0. */
  private began = 0;
  private next = { note: 0, sign: 0, click: 0, shown: 0 };
  /** What you'd be playing, where it's being played for you. */
  private shown: readonly Shown[] = [];
  private skew = 0;
  private slide: { voice: OscillatorNode; level: GainNode } | null = null;
  constructor(public on: boolean) {}

  /** Browsers only let sound start from a press. */
  async wake(): Promise<void> {
    if (!this.on || typeof AudioContext === 'undefined') return;
    if (!this.context) {
      let context: AudioContext;
      try {
        context = new AudioContext({ latencyHint: 'interactive' });
      } catch {
        return;
      }
      this.context = context;
      const squash = context.createDynamicsCompressor();
      squash.threshold.value = -16;
      squash.ratio.value = 4;
      this.out = context.createGain();
      this.out.gain.value = 0.5;
      this.out.connect(squash).connect(context.destination);
      this.noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      // A small hall.
      const hall = context.createConvolver();
      const echo = context.createBuffer(2, context.sampleRate * 0.9, context.sampleRate);
      for (const side of [0, 1]) {
        const wall = echo.getChannelData(side);
        for (let i = 0; i < wall.length; i++) wall[i] = (Math.random() * 2 - 1) * (1 - i / wall.length) ** 4;
      }
      hall.buffer = echo;
      const wet = context.createGain();
      wet.gain.value = 0.1;
      this.out.connect(hall).connect(wet).connect(squash);
    }
    if (this.context.state !== 'running') await this.context.resume().catch(() => undefined);
    this.measure(true);
  }
  set(on: boolean): void {
    this.on = on;
    if (on) void this.wake();
    else {
      // The number goes on, so that they can come back in where it has got to.
      this.hush();
      if (this.context?.state === 'running') void this.context.suspend().catch(() => undefined);
    }
  }
  rest(): void {
    if (this.context?.state === 'running') void this.context.suspend().catch(() => undefined);
  }

  /** How far the sound card's clock is from the page's, as heard. */
  private measure(fresh = false): void {
    const { context } = this;
    if (!context || context.state !== 'running') return;
    const stamp = context.getOutputTimestamp?.();
    const heard = stamp?.contextTime && stamp.performanceTime ? stamp.contextTime - stamp.performanceTime / 1000 : null;
    // What is being handed over now will be heard this much later.
    const guess = context.currentTime - performance.now() / 1000 - (context.outputLatency || context.baseLatency || 0);
    const skew = heard !== null && Math.abs(heard - guess) < 0.5 ? heard : guess;
    // These wobble by a few milliseconds from one look to the next.
    this.skew = fresh || Math.abs(skew - this.skew) > 0.08 ? skew : this.skew + (skew - this.skew) * 0.05;
  }
  private when(stamp: number): number {
    return stamp / 1000 + this.skew;
  }

  /** Strikes up from `beat`, with `began` the moment of beat 0. */
  play(score: Score, began: number, beat: number, lead: number, shown: readonly Shown[] = []): void {
    this.clear();
    this.score = score;
    this.began = began;
    this.measure(true);
    if (this.context && this.out) {
      this.stand = this.context.createGain();
      this.stand.connect(this.out);
    }
    const after = (list: readonly { at: number }[]) => {
      const found = list.findIndex(({ at }) => at >= beat - 1e-6);
      return found < 0 ? list.length : found;
    };
    this.shown = shown;
    this.next = { note: after(score.notes), sign: after(score.signs), click: beat - lead, shown: after(shown) };
    this.last = beat;
  }
  private last = 0;
  clear(): void {
    this.score = null;
    this.hush();
  }
  private hush(): void {
    this.letGo();
    const { stand, context } = this;
    this.stand = null;
    if (!stand || !context) return;
    stand.gain.setTargetAtTime(0, context.currentTime, 0.02);
    setTimeout(() => stand.disconnect(), 250);
  }

  /** Tells everybody what is coming up. Call it often. */
  tick(): void {
    const { score, context, stand } = this;
    if (!score || !context || context.state !== 'running') return;
    if (!stand) {
      // Turned on half way through.
      if (this.out) {
        this.stand = context.createGain();
        this.stand.connect(this.out);
      }
      return;
    }
    this.measure();
    const time = (beat: number) => this.when(this.began + score.tempo.seconds(beat) * 1000);
    const until = score.tempo.beat(context.currentTime + AHEAD - this.when(this.began));
    const past = context.currentTime - 0.04;
    for (; this.next.click < this.last - 1e-6 && this.next.click <= until; this.next.click++) if (time(this.next.click) > past) this.stick(time(this.next.click), 0.5);
    for (; this.next.note < score.notes.length && score.notes[this.next.note]!.at <= until; this.next.note++) {
      const note = score.notes[this.next.note]!;
      if (time(note.at) > past) this.note(note, time(note.at), note.long * score.tempo.each(note.at));
    }
    for (; this.next.sign < score.signs.length && score.signs[this.next.sign]!.at <= until; this.next.sign++) {
      const sign = score.signs[this.next.sign]!;
      if (time(sign.at) > past) this.sign(sign, time(sign.at), sign.long * score.tempo.each(sign.at));
    }
    for (; this.next.shown < this.shown.length && this.shown[this.next.shown]!.at <= until; this.next.shown++) {
      const { at, long, hit } = this.shown[this.next.shown]!;
      if (time(at) > past) this.yours(hit.act, hit.pitch, time(at), long * score.tempo.each(at));
    }
  }

  /* ------------------------------------------------------------------------------ Making noises */
  private envelope(at: number, shape: Shape, into: AudioNode | null = this.stand ?? this.out): GainNode {
    const level = this.context!.createGain();
    level.gain.setValueAtTime(0.0001, at);
    for (const [after, loud] of shape) level.gain.linearRampToValueAtTime(Math.max(0.0001, loud), at + after);
    if (into) level.connect(into);
    return level;
  }
  private tone(type: OscillatorType, pitch: number, at: number, long: number, into: AudioNode, detune = 0): OscillatorNode {
    const voice = this.context!.createOscillator();
    voice.type = type;
    voice.frequency.setValueAtTime(pitch, at);
    voice.detune.value = detune;
    voice.connect(into);
    voice.start(at);
    voice.stop(at + long);
    return voice;
  }
  private filter(type: BiquadFilterType, frequency: number, q: number, into: AudioNode): BiquadFilterNode {
    const filter = this.context!.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    filter.connect(into);
    return filter;
  }
  private hiss(at: number, long: number, loud: number, type: BiquadFilterType, frequency: number, q = 0.8, into?: AudioNode | null): void {
    const { context, noise } = this;
    if (!context || !noise) return;
    const source = context.createBufferSource();
    source.buffer = noise;
    source.connect(this.filter(type, frequency, q, this.envelope(at, [[0.002, loud], [long * 0.3, loud * 0.35], [long, 0]], into ?? undefined)));
    source.start(at, Math.random() * 0.5);
    source.stop(at + long + 0.02);
  }
  private stick(at: number, loud: number): void {
    this.tone('triangle', 1900, at, 0.05, this.envelope(at, [[0.001, loud], [0.045, 0]]));
    this.hiss(at, 0.03, loud * 0.5, 'bandpass', 3200, 2);
  }

  private note({ voice, pitch, loud }: Note, at: number, long: number): void {
    const { context } = this;
    if (!context) return;
    const hz = hertz(pitch);
    const held = Math.max(0.09, long * 0.92);
    switch (voice) {
      case 'trumpet': {
        const level = this.envelope(at, [[0.025, 0.17 * loud], [0.09, 0.12 * loud], [held, 0.1 * loud], [held + 0.06, 0]]);
        const mute = this.filter('lowpass', 900, 1.5, level);
        mute.frequency.setValueAtTime(700, at);
        mute.frequency.linearRampToValueAtTime(3400, at + 0.04);
        mute.frequency.linearRampToValueAtTime(1900, at + held);
        for (const detune of [-4, 5]) {
          const horn = this.tone('sawtooth', hz, at, held + 0.08, mute, detune);
          horn.frequency.setValueAtTime(hz * 0.975, at);
          horn.frequency.linearRampToValueAtTime(hz, at + 0.04);
          if (held > 0.4) this.vibrato(horn, at + 0.2, at + held, 6, hz * 0.008);
        }
        break;
      }
      case 'clarinet': {
        const level = this.envelope(at, [[0.03, 0.16 * loud], [held, 0.12 * loud], [held + 0.05, 0]]);
        const reed = this.tone('square', hz, at, held + 0.07, this.filter('lowpass', Math.min(2600, hz * 3.4), 0.7, level));
        if (held > 0.4) this.vibrato(reed, at + 0.2, at + held, 5, hz * 0.006);
        break;
      }
      case 'fiddle': {
        const level = this.envelope(at, [[0.05, 0.13 * loud], [held, 0.1 * loud], [held + 0.07, 0]]);
        const bow = this.tone('sawtooth', hz, at, held + 0.08, this.filter('lowpass', 2800, 0.8, level));
        this.vibrato(bow, at + 0.08, at + held, 6, hz * 0.007);
        break;
      }
      case 'saxes': {
        const level = this.envelope(at, [[0.05, 0.05 * loud], [held, 0.04 * loud], [held + 0.08, 0]]);
        this.tone('sawtooth', hz, at, held + 0.1, this.filter('lowpass', 1300, 1, level), 6);
        break;
      }
      case 'piano':
      case 'comp': {
        const rings = voice === 'piano' ? Math.max(0.35, held) : Math.max(0.16, held);
        const level = this.envelope(at, [[0.004, (voice === 'piano' ? 0.2 : 0.075) * loud], [rings * 0.35, 0.03 * loud], [rings, 0]]);
        this.tone('triangle', hz, at, rings, level);
        this.tone('sine', hz * 2, at, rings, level, 4);
        break;
      }
      case 'bass': {
        const level = this.envelope(at, [[0.008, 0.42 * loud], [held * 0.5, 0.24 * loud], [held, 0]]);
        this.tone('triangle', hz, at, held + 0.02, this.filter('lowpass', 620, 1, level));
        this.tone('sine', hz, at, held + 0.02, level);
        break;
      }
      case 'tuba': {
        const level = this.envelope(at, [[0.03, 0.3 * loud], [held * 0.7, 0.2 * loud], [held, 0]]);
        this.tone('sawtooth', hz, at, held + 0.02, this.filter('lowpass', 420, 1.6, level));
        break;
      }
      case 'ride':
        this.hiss(at, 0.28, 0.07 * loud, 'highpass', 7600);
        this.tone('square', 5210, at, 0.12, this.envelope(at, [[0.001, 0.006 * loud], [0.12, 0]]));
        break;
      case 'crash':
        this.hiss(at, 1.4, 0.16 * loud, 'highpass', 5200);
        break;
      case 'hat':
        this.hiss(at, 0.05, 0.12 * loud, 'highpass', 8800);
        break;
      case 'brush':
        this.hiss(at, 0.16, 0.13 * loud, 'bandpass', 3000, 0.6);
        break;
      case 'snare':
        this.hiss(at, 0.13, 0.26 * loud, 'bandpass', 2200, 0.7);
        this.tone('triangle', 190, at, 0.07, this.envelope(at, [[0.001, 0.14 * loud], [0.07, 0]]));
        break;
      case 'kick': {
        const drum = this.tone('sine', 120, at, 0.16, this.envelope(at, [[0.003, 0.4 * loud], [0.15, 0]]));
        drum.frequency.exponentialRampToValueAtTime(46, at + 0.09);
        break;
      }
      case 'stick':
        this.stick(at, 0.4 * loud);
    }
  }
  private vibrato(voice: OscillatorNode, from: number, to: number, speed: number, depth: number): void {
    const wobble = this.context!.createOscillator();
    const amount = this.context!.createGain();
    wobble.frequency.value = speed;
    amount.gain.setValueAtTime(0, from);
    amount.gain.linearRampToValueAtTime(depth, from + 0.2);
    wobble.connect(amount).connect(voice.frequency);
    wobble.start(from);
    wobble.stop(to + 0.1);
  }
  private clap(at: number, loud: number): void {
    for (const late of [0, 0.011, 0.021]) this.hiss(at + late, late ? 0.09 : 0.02, loud, 'bandpass', 1350, 1.4);
  }
  /** Somebody singing "la", or "fa". */
  private sing(at: number, pitch: number, long: number, loud: number, fa: boolean): void {
    const held = Math.max(0.12, long);
    const level = this.envelope(at, [[0.03, loud], [held * 0.7, loud * 0.8], [held, 0]]);
    for (const [hz, q, much] of [[820, 7, 1], [1250, 9, 0.6], [2700, 10, 0.25]] as const) {
      const part = this.context!.createGain();
      part.gain.value = much;
      part.connect(level);
      const throat = this.filter('bandpass', hz * (fa ? 1 : 1.12), q, part);
      const voice = this.tone('sawtooth', hertz(pitch), at, held + 0.02, throat);
      voice.frequency.setValueAtTime(hertz(pitch) * 0.96, at);
      voice.frequency.linearRampToValueAtTime(hertz(pitch), at + 0.05);
    }
    if (fa) this.hiss(at - 0.03 > 0 ? at - 0.03 : at, 0.05, loud * 0.12, 'highpass', 5000);
  }
  private bell(at: number, pitch: number, loud: number, long = 0.9): void {
    for (const [ratio, much, last] of [[1, 1, 1], [2.76, 0.5, 0.6], [5.4, 0.25, 0.35]] as const)
      this.tone('sine', hertz(pitch) * ratio, at, long * last + 0.02, this.envelope(at, [[0.002, loud * much], [long * last * 0.4, loud * much * 0.3], [long * last, 0]]));
  }
  private trombone(at: number, pitch: number, long: number | null, loud: number): { voice: OscillatorNode; level: GainNode } {
    const shape: Shape = long === null ? [[0.03, loud], [0.12, loud * 0.8]] : [[0.03, loud], [0.12, loud * 0.8], [long, loud * 0.75], [long + 0.05, 0]];
    const level = this.envelope(at, shape);
    const voice = this.context!.createOscillator();
    voice.type = 'sawtooth';
    voice.frequency.setValueAtTime(hertz(pitch) * 0.89, at);
    voice.frequency.exponentialRampToValueAtTime(hertz(pitch), at + 0.11);
    voice.connect(this.filter('lowpass', 1500, 1.4, level));
    voice.start(at);
    voice.stop(at + (long === null ? 8 : long + 0.1));
    this.vibrato(voice, at + 0.35, at + (long ?? 8), 5.5, hertz(pitch) * 0.01);
    return { voice, level };
  }

  private sign({ what, pitch, which }: Sign, at: number, long: number): void {
    if (!this.context) return;
    switch (what) {
      case 'clap':
        this.clap(at, 0.2);
        break;
      case 'crowd':
        this.clap(at + 0.012, 0.09);
        break;
      case 'fa':
        this.sing(at, pitch, long, 0.5, true);
        break;
      case 'step':
        this.hiss(at, 0.07, 0.16, 'bandpass', 900, 1);
        break;
      case 'bell':
        this.bell(at, which ? 88 : 81, 0.09, 0.5);
        break;
      case 'note':
        this.trombone(at, pitch - 12, long * 0.96, 0.2);
        break;
      case 'throw': {
        const level = this.envelope(at, [[0.02, 0.07], [Math.min(0.5, long * 0.6), 0.03], [Math.min(0.8, long), 0]]);
        const whistle = this.tone('sine', 700, at, Math.min(0.85, long + 0.05), level);
        whistle.frequency.exponentialRampToValueAtTime(which === 1 ? 1000 : which === 2 ? 1500 : 2500, at + Math.min(0.6, long * 0.6));
        this.hiss(at, 0.09, 0.14, 'bandpass', which === 1 ? 1500 : 700, 1);
        break;
      }
      case 'ship':
    }
  }

  /** You. There's no waiting for this one. */
  answer(act: Act, hit: Hit | null, good: boolean): void {
    const { context } = this;
    if (!context || context.state !== 'running' || !this.on) return;
    const at = context.currentTime;
    const pitch = hit?.pitch ?? 60;
    if (!good) {
      this.tone('triangle', 130, at, 0.12, this.envelope(at, [[0.004, 0.3], [0.11, 0]]));
      this.hiss(at, 0.06, 0.12, 'lowpass', 700);
      return;
    }
    this.yours(act, pitch, at, null);
  }
  /** `long` is how many seconds a trombone note lasts, or null to go on until it's let go. */
  private yours(act: Act, pitch: number, at: number, long: number | null): void {
    switch (act) {
      case 'clap':
        this.clap(at, 0.62);
        break;
      case 'echo':
        this.sing(at, pitch + 12, 0.24, 0.8, false);
        break;
      case 'catch':
        this.bell(at, pitch + 12, 0.24);
        this.hiss(at, 0.12, 0.3, 'bandpass', 1000);
        break;
      case 'march':
        this.hiss(at, 0.08, 0.5, 'bandpass', 1100, 1);
        this.tone('triangle', 210, at, 0.07, this.envelope(at, [[0.002, 0.3], [0.07, 0]]));
        break;
      case 'ships': {
        const pop = this.tone('sine', 260, at, 0.12, this.envelope(at, [[0.002, 0.5], [0.1, 0]]));
        pop.frequency.exponentialRampToValueAtTime(900, at + 0.07);
        this.hiss(at, 0.2, 0.2, 'highpass', 3000);
        break;
      }
      case 'kings':
        if (long !== null) {
          this.trombone(at, pitch, long, 0.32);
          break;
        }
        this.letGo();
        this.slide = this.trombone(at, pitch, null, 0.32);
        break;
      case 'hush':
        this.bell(at, 96, 0.3, 2.6);
    }
  }
  /** The end of your trombone note. */
  letGo(): void {
    const { slide, context } = this;
    this.slide = null;
    if (!slide || !context) return;
    const now = context.currentTime;
    slide.level.gain.cancelScheduledValues(now);
    slide.level.gain.setTargetAtTime(0, now, 0.02);
    slide.voice.stop(now + 0.2);
  }
  /** One tick of the metronome, for tuning up, at a moment of the page's clock. */
  tock(stamp: number): void {
    const { context } = this;
    if (!context || context.state !== 'running') return;
    this.stick(Math.max(context.currentTime, this.when(stamp)), 0.7);
  }
  /** Milliseconds between handing a sound over and hearing it. */
  get lag(): number {
    return this.context ? Math.max(0, (this.context.currentTime - this.when(performance.now())) * 1000) : 0;
  }
}
