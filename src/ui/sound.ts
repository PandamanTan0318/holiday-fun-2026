/** Pentatonic steps, in semitones. Any of them sound right together. */
const SCALE = [0, 2, 4, 7, 9];

/** Frequency of the `n`th note of a rising pentatonic scale. */
export function scaleNote(n: number, base = 392): number {
  const octave = Math.floor(n / SCALE.length);
  const step = SCALE[((n % SCALE.length) + SCALE.length) % SCALE.length]!;
  return base * 2 ** (octave + step / 12);
}

export interface Rumble {
  readonly volume: number;
  readonly cutoff: number;
}

/** A bigger snowball sounds louder and deeper. Silent off the ground. */
export function rumbleFor(rolling: boolean, power: number): Rumble {
  return rolling ? { volume: 0.05 + power * 0.2, cutoff: 620 - power * 400 } : { volume: 0, cutoff: 620 };
}

/** One eighth-note of the tune, as steps of `scaleNote`. Null is a rest. */
export interface MusicStep {
  readonly bass: number | null;
  readonly bell: number | null;
  readonly sparkle: number | null;
}

const BASS = [0, null, null, 0, null, null, 2, null, -2, null, null, -2, null, null, -1, null];
const BELLS = [
  5, null, 7, null, 8, null, 7, null, 5, null, 3, null, 4, null, null, null,
  5, null, 7, null, 9, null, 8, null, 7, null, 5, null, 5, null, null, null,
];

/** What plays on step `n`. Bells join at combo 2 and sparkles at combo 4. */
export function musicStep(n: number, combo: number): MusicStep {
  return {
    bass: BASS[n % BASS.length] ?? null,
    bell: combo >= 2 ? (BELLS[n % BELLS.length] ?? null) : null,
    sparkle: combo >= 4 && n % 2 === 1 ? 10 + ((n * 3) % 5) : null,
  };
}

/** Seconds between heartbeats, or null while the snowball is a safe size. */
export function heartbeatGap(power: number): number | null {
  return power < 0.7 ? null : 0.95 - ((power - 0.7) / 0.3) * 0.5;
}

export interface Sound {
  /** Browsers only allow sound after a press, so call this from one. */
  unlock(): void;
  setMuted(muted: boolean): void;
  rumble(rolling: boolean, power: number): void;
  /** Keep the tune going. Call every frame. `combo` adds layers. */
  music(playing: boolean, combo: number): void;
  start(): void;
  milestone(): void;
  closeCall(): void;
  golden(): void;
  /** `power` runs from 0 to 1. */
  burst(power: number): void;
  land(power: number): void;
  crash(power: number): void;
  crush(combo: number): void;
  catchBamboo(combo: number): void;
  best(): void;
}

/** Length of an eighth-note. */
const STEP_SECONDS = 0.2;

/** All sound is synthesised, so there is nothing to download. */
export function createSound(): Sound {
  let context: AudioContext | undefined;
  let master: GainNode | undefined;
  let noise: AudioBuffer | undefined;
  let rumbleGain: GainNode | undefined;
  let rumbleFilter: BiquadFilterNode | undefined;
  let muted = false;
  let nextStep = 0;
  let nextStepAt = 0;
  let nextBeatAt = 0;

  function build(): void {
    if (context || typeof AudioContext === 'undefined') return;
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = muted ? 0 : 0.8;
    const limiter = context.createDynamicsCompressor();
    master.connect(limiter).connect(context.destination);

    noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    const source = context.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    rumbleFilter = context.createBiquadFilter();
    rumbleFilter.type = 'lowpass';
    rumbleGain = context.createGain();
    rumbleGain.gain.value = 0;
    source.connect(rumbleFilter).connect(rumbleGain).connect(master);
    source.start();
  }

  /** A gain that jumps to `volume` and fades out over `seconds`. */
  function envelope(volume: number, seconds: number, delay: number): GainNode | undefined {
    if (!context || !master) return undefined;
    const at = context.currentTime + delay;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
    gain.connect(master);
    return gain;
  }

  function tone(type: OscillatorType, from: number, to: number, volume: number, seconds: number, delay = 0): void {
    const gain = envelope(volume, seconds, delay);
    if (!context || !gain) return;
    const at = context.currentTime + delay;
    const oscillator = context.createOscillator();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, at);
    oscillator.frequency.exponentialRampToValueAtTime(to, at + seconds);
    oscillator.connect(gain);
    oscillator.start(at);
    oscillator.stop(at + seconds);
  }

  function hiss(type: BiquadFilterType, from: number, to: number, volume: number, seconds: number): void {
    const gain = envelope(volume, seconds, 0);
    if (!context || !noise || !gain) return;
    const at = context.currentTime;
    const source = context.createBufferSource();
    source.buffer = noise;
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(from, at);
    filter.frequency.exponentialRampToValueAtTime(to, at + seconds);
    source.connect(filter).connect(gain);
    source.start(at, Math.random());
    source.stop(at + seconds);
  }

  return {
    unlock() {
      build();
      if (context?.state === 'suspended') void context.resume();
    },
    setMuted(value) {
      muted = value;
      if (context && master) master.gain.setTargetAtTime(muted ? 0 : 0.8, context.currentTime, 0.02);
    },
    rumble(rolling, power) {
      if (!context || !rumbleGain || !rumbleFilter) return;
      const { volume, cutoff } = rumbleFor(rolling, power);
      rumbleGain.gain.setTargetAtTime(volume, context.currentTime, 0.05);
      rumbleFilter.frequency.setTargetAtTime(cutoff, context.currentTime, 0.1);

      const gap = rolling ? heartbeatGap(power) : null;
      if (gap === null || context.currentTime < nextBeatAt) return;
      nextBeatAt = context.currentTime + gap;
      tone('sine', 78, 42, 0.42, 0.13);
      tone('sine', 66, 38, 0.3, 0.13, 0.15);
    },
    music(playing, combo) {
      if (!context || context.state !== 'running') return;
      const now = context.currentTime;
      if (!playing) {
        nextStep = 0;
        nextStepAt = now + 0.4;
        return;
      }
      // After a hitch, carry on from now instead of rushing to catch up.
      if (nextStepAt < now) nextStepAt = now;
      while (nextStepAt < now + 0.15) {
        const { bass, bell, sparkle } = musicStep(nextStep, combo);
        const delay = nextStepAt - now;
        if (bass !== null) tone('triangle', scaleNote(bass, 98), scaleNote(bass, 98), 0.16, 0.34, delay);
        if (bell !== null) tone('sine', scaleNote(bell, 196), scaleNote(bell, 196), 0.09, 0.4, delay);
        if (sparkle !== null) tone('sine', scaleNote(sparkle, 196), scaleNote(sparkle, 196), 0.035, 0.16, delay);
        nextStep++;
        nextStepAt += STEP_SECONDS;
      }
    },
    closeCall() {
      hiss('bandpass', 700, 3200, 0.35, 0.18);
      tone('triangle', scaleNote(8), scaleNote(8), 0.18, 0.25, 0.12);
    },
    golden() {
      for (let i = 0; i < 7; i++) tone('sine', scaleNote(i + 5), scaleNote(i + 5), 0.13, 0.4, i * 0.05);
    },
    milestone() {
      [2, 4, 5, 7].forEach((n, i) => tone('triangle', scaleNote(n), scaleNote(n), 0.2, 0.3, i * 0.08));
    },
    start() {
      [0, 2, 4].forEach((n, i) => tone('triangle', scaleNote(n), scaleNote(n), 0.2, 0.22, i * 0.07));
    },
    burst(power) {
      hiss('lowpass', 5200, 260, 0.25 + power * 0.5, 0.25 + power * 0.4);
      tone('sine', 190 - power * 70, 45, 0.3 + power * 0.5, 0.2 + power * 0.25);
      // More notes for more snow, so a big bank sounds like a big win.
      const notes = 1 + Math.round(power * 5);
      for (let i = 0; i < notes; i++) {
        tone('triangle', scaleNote(i + 2), scaleNote(i + 2), 0.16, 0.24, 0.04 + i * 0.055);
      }
    },
    land(power) {
      tone('sine', 150, 50, 0.2 + power * 0.3, 0.16);
      hiss('lowpass', 1400, 300, 0.12 + power * 0.18, 0.16);
    },
    crash(power) {
      hiss('lowpass', 3000, 90, 0.6 + power * 0.2, 0.7);
      tone('square', 130, 38, 0.22, 0.3);
      [330, 277, 220].forEach((f, i) => tone('triangle', f, f * 0.94, 0.2, 0.3, 0.25 + i * 0.17));
    },
    crush(combo) {
      hiss('bandpass', 900, 200, 0.6, 0.25);
      tone('square', 95, 40, 0.16, 0.14);
      tone('triangle', scaleNote(combo + 2), scaleNote(combo + 2), 0.2, 0.2, 0.05);
    },
    catchBamboo(combo) {
      const n = Math.min(combo, 9) + 3;
      tone('triangle', scaleNote(n), scaleNote(n), 0.24, 0.2);
      tone('sine', scaleNote(n) * 2, scaleNote(n) * 2, 0.1, 0.3, 0.05);
    },
    best() {
      [0, 2, 4, 5, 7].forEach((n, i) => tone('triangle', scaleNote(n), scaleNote(n), 0.2, 0.35, 0.8 + i * 0.1));
    },
  };
}
