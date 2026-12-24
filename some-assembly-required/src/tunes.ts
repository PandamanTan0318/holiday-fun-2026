/** Each note is its name, a colon, and how many twenty-fourths of a turn it lasts. */
interface Tune {
  readonly name: string;
  readonly notes: string;
  /** One bass note for every half turn. */
  readonly bass: string;
}

export const TUNES = {
  wish: {
    name: 'We Wish You a Merry Christmas',
    notes: 'C5:4 C5:2 D5:2 C5:2 B4:2 A4:4 A4:4 A4:4 D5:4 D5:2 E5:2 D5:2 C5:2 B4:4 G4:4 G4:4 E5:4 E5:2 F5:2 E5:2 D5:2 C5:4 A4:4 G4:2 G4:2 A4:4 D5:4 B4:4 C5:8 G4:4',
    bass: 'C F D G E A G C',
  },
  silent: {
    name: 'Silent Night',
    notes: 'G4:3 A4:1 G4:2 E4:6 G4:3 A4:1 G4:2 E4:6 D5:4 D5:2 B4:6 C5:4 C5:2 G4:6 A4:4 A4:2 C5:3 B4:1 A4:2 G4:3 A4:1 G4:2 E4:6 A4:4 A4:2 C5:3 B4:1 A4:2 G4:3 A4:1 G4:2 E4:6 D5:4 D5:2 F5:3 D5:1 B4:2 C5:6 E5:6 C5:3 G4:1 E4:2 G4:3 F4:1 D4:2 C4:12',
    bass: 'C C G C F C F C G C G C',
  },
  nowell: {
    name: 'The First Nowell',
    notes: 'C5:6 D5:2 E5:2 F5:2 G5:8 A5:2 B5:2 C6:4 B5:4 A5:4 G5:8 A5:2 B5:2 C6:4 B5:4 A5:4 G5:4 A5:4 B5:4 C6:4 G5:4 F5:4 E5:8 E5:2 D5:2',
    bass: 'C C F C F G C C',
  },
  tannenbaum: {
    name: 'O Tannenbaum',
    notes: 'C5:3 C5:1 C5:4 D5:4 E5:3 E5:1 E5:6 E5:2 D5:2 E5:2 F5:4 B4:4 D5:4 C5:4 G4:4 C5:3 C5:1 C5:4 D5:4 E5:3 E5:1 E5:6 E5:2 D5:2 E5:2 F5:4 B4:4 D5:4 C5:4 -:2 G5:2 G5:2 E5:2 A5:6 G5:2 G5:2 F5:2 F5:6 F5:2 F5:2 D5:2 G5:6 F5:2 F5:2 E5:2 E5:4 G4:4 C5:3 C5:1 C5:4 D5:4 E5:3 E5:1 E5:6 E5:2 D5:2 E5:2 F5:4 B4:4 D5:4 C5:4 G4:4',
    bass: 'C C G C C C G C F G G C C C G C',
  },
  dulci: {
    name: 'In Dulci Jubilo',
    notes: 'C5:4 C5:2 E5:4 F5:2 G5:4 A5:2 G5:4 C5:2 C5:4 C5:2 E5:4 F5:2 G5:4 A5:2 G5:6 G5:4 A5:2 G5:4 F5:2 E5:6 C5:6 D5:4 D5:2 E5:4 D5:2 C5:10 C5:2',
    bass: 'C C C C C C G C',
  },
  greensleeves: {
    name: 'Greensleeves',
    notes: 'C5:4 D5:2 E5:3 F5:1 E5:2 D5:4 B4:2 G4:3 A4:1 B4:2 C5:4 A4:2 A4:3 G#4:1 A4:2 B4:4 G#4:2 E4:4 A4:2 C5:4 D5:2 E5:3 F5:1 E5:2 D5:4 B4:2 G4:3 A4:1 B4:2 C5:3 B4:1 A4:2 G#4:3 F#4:1 G#4:2 A4:10 A4:2',
    bass: 'A G A E A G E A',
  },
} as const satisfies Record<string, Tune>;

export type TuneId = keyof typeof TUNES;
export const TUNE_IDS = Object.keys(TUNES) as TuneId[];

/** Pins on the drum of the musical box: which notes sound at each twenty-fourth. */
export type Drum = readonly (readonly number[])[];

const STEPS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** A note's pitch, as semitones above the lowest C on a piano. */
export function pitch(note: string): number {
  const [, letter, sharp, octave] = /^([A-G])(#?)(\d)$/.exec(note)!;
  return STEPS[letter!]! + (sharp ? 1 : 0) + Number(octave) * 12;
}

export function drum(id: TuneId): Drum {
  const pins: number[][] = [];
  for (const token of TUNES[id].notes.split(' ')) {
    const [note, length] = token.split(':');
    const at = pins.length;
    for (let i = 0; i < Number(length); i++) pins.push([]);
    if (note !== '-') pins[at]!.push(pitch(note!));
  }
  TUNES[id].bass.split(' ').forEach((note, i) => pins[i * 12]?.push(pitch(`${note}3`)));
  return pins;
}
