import { emptySong, LIT, ROWS, setCell, type Song } from './song';

/** A small seeded generator, so that a seed always writes the same carol. */
export function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Four chords to a phrase. An opening ends in the air, an ending comes home. */
const OPENINGS = [[0, 3, 0, 4], [0, 5, 3, 4], [0, 4, 5, 4], [0, 0, 3, 4]] as const;
const ENDINGS = [[0, 3, 4, 0], [5, 3, 4, 0], [0, 5, 4, 0], [3, 0, 4, 0]] as const;
const MIDDLES = [[3, 0, 3, 4], [5, 2, 3, 4], [3, 3, 0, 4]] as const;

const RHYTHMS = {
  8: [[2, 2, 2, 2], [3, 1, 2, 2], [2, 2, 4], [2, 1, 1, 2, 2], [4, 2, 2], [1, 1, 2, 2, 2]],
  6: [[2, 2, 2], [3, 1, 2], [4, 2], [2, 1, 1, 2], [2, 2, 1, 1]],
} as const;

/** Keys and scale rows are chosen so that the keynote is always on row 2. */
const KEYNOTE_ROW = 2;

/**
 * Write a new carol in the shape that most carols share: a phrase, the same
 * phrase brought home, a contrasting one, then home again. Main beats land on
 * notes of the chord, and the notes between them move by step.
 */
export function compose(seed: number, mood: number): Song {
  const random = seeded(seed);
  const pick = <T>(items: readonly T[]): T => items[Math.floor(random() * items.length)] as T;

  const stepsPerBar = random() < 0.35 ? 6 : 8;
  const mode = random() < 0.25 ? 'minor' : 'major';
  const song = emptySong({
    stepsPerBar, mode, mood, bars: 16,
    key: 62 + Math.floor(random() * 6),
    low: -KEYNOTE_ROW,
    tempo: 4 * Math.round((stepsPerBar === 6 ? 120 + random() * 50 : 132 + random() * 56) / 4),
  });

  const rhythms = RHYTHMS[stepsPerBar] as readonly (readonly number[])[];
  const motif = [pick(rhythms), pick(rhythms), pick(rhythms)] as const;
  const middleMotif = [pick(rhythms), pick(rhythms), pick(rhythms)] as const;
  const [opening, ending, middle] = [pick(OPENINGS), pick(ENDINGS), pick(MIDDLES)];

  interface Note { step: number; row: number }
  const phrase = (chords: readonly number[], rhythm: readonly (readonly number[])[], home: boolean, start: number): Note[] => {
    const notes: Note[] = [];
    let row = start;
    for (let bar = 0; bar < 4; bar++) {
      const chord = chords[bar] ?? 0;
      const inChord = (r: number): boolean => [0, 2, 4].includes((((r - KEYNOTE_ROW - chord) % 7) + 7) % 7);
      if (bar === 3) {
        // The last bar is one long note, on the keynote when coming home.
        const goal = home ? [KEYNOTE_ROW, KEYNOTE_ROW + 7] : [...Array(ROWS).keys()].filter(inChord);
        row = goal.reduce((best, r) => (Math.abs(r - row) < Math.abs(best - row) ? r : best));
        notes.push({ step: bar * stepsPerBar, row });
        break;
      }
      let step = 0;
      for (const length of rhythm[bar] ?? [stepsPerBar]) {
        const strong = step % (stepsPerBar === 8 ? 4 : 6) === 0;
        const reach = strong ? 4 : 1;
        const options = [...Array(ROWS).keys()].filter(
          (r) => Math.abs(r - row) <= reach && r > 0 && r < ROWS - 1 && (!strong || inChord(r)),
        );
        // Lean towards the middle of the house, so the tune does not drift off.
        const weights = options.map((r) => 1 / (1 + Math.abs(r - 6) * 0.35) / (r === row ? 2 : 1));
        let ticket = random() * weights.reduce((sum, weight) => sum + weight, 0);
        const choice = options.find((_, i) => (ticket -= weights[i] ?? 0) <= 0);
        row = choice ?? row;
        notes.push({ step: bar * stepsPerBar + step, row });
        step += length;
      }
    }
    return notes;
  };

  const first = phrase(opening, motif, false, 6);
  // The answer starts like the question and only changes on its way home.
  const turn = 2 * stepsPerBar;
  const bend = first.filter((note) => note.step < turn);
  const tail = phrase(ending, motif, true, bend.at(-1)?.row ?? 6).filter((note) => note.step >= turn);
  const answer = [...bend, ...tail];
  const contrast = phrase(middle, middleMotif, false, 8);
  const answerChords = [opening[0], opening[1], ending[2], ending[3]];

  const shops = song.chords.length / song.bars;
  [
    { notes: first, chords: opening },
    { notes: answer, chords: answerChords },
    { notes: contrast, chords: middle },
    { notes: answer, chords: answerChords },
  ].forEach(({ notes, chords }, index) => {
    for (const { step, row } of notes) setCell(song, index * 4 * stepsPerBar + step, row, LIT);
    chords.forEach((chord, bar) => {
      const from = (index * 4 + bar) * shops;
      song.chords.fill(chord, from, from + shops);
    });
  });
  return song;
}
