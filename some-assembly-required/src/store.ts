import { CAST } from './figures';
import { NOTCHES, plain, TOP, type Cam } from './machine';
import { TOYS, type Part, type Toy } from './toys';
import { TUNE_IDS } from './tunes';

export const SAVED_AS = 'some-assembly-required:toys';
export const OWN_AS = 'some-assembly-required:own';
/** Your own toy, as it was before you kept somebody else’s. */
export const OLD_AS = 'some-assembly-required:old';
export const MUTED_AS = 'some-assembly-required:muted';

export interface Progress {
  readonly cams: readonly Cam[];
  /** It has done everything on the list, at least once. */
  readonly done: boolean;
}
export type Saved = Readonly<Record<string, Progress>>;

const CAM = new RegExp(`^[0-${TOP}]{${NOTCHES}}$`);
const readCam = (text: unknown): Cam | null => (typeof text === 'string' && CAM.test(text) ? [...text].map(Number) : null);
export const writeCam = (cam: Cam): string => cam.join('');

/** What was saved, without whatever is damaged. */
export function read(text: string | null): Saved {
  let saved: unknown;
  try {
    saved = JSON.parse(text ?? 'null');
  } catch {
    return {};
  }
  if (typeof saved !== 'object' || !saved) return {};
  const toys: Record<string, Progress> = {};
  for (const { id, wheels } of TOYS) {
    const toy = (saved as Record<string, unknown>)[id];
    if (typeof toy !== 'object' || !toy) continue;
    const { cams, done } = toy as Record<string, unknown>;
    if (!Array.isArray(cams) || cams.length !== wheels.length) continue;
    const good = cams.map(readCam);
    if (good.every((cam) => cam !== null)) toys[id] = { cams: good, done: done === true };
  }
  return toys;
}

export const write = (saved: Saved): string =>
  JSON.stringify(Object.fromEntries(Object.entries(saved).map(([id, { cams, done }]) => [id, { cams: cams.map(writeCam), done }])));

export const finished = (saved: Saved): number => TOYS.filter(({ id }) => saved[id]?.done).length;

/** A quarter of a toy of your own. */
export interface Quarter {
  /** Which of the cast it is. 0 is nobody. */
  readonly who: number;
  readonly fast: boolean;
  readonly flip: boolean;
  readonly cam: Cam;
}
export interface Own {
  readonly tune: number;
  readonly quarters: readonly Quarter[];
}

export const blankOwn = (): Own => ({
  tune: 0,
  quarters: [1, 2, 6, 3].map((who) => ({ who, fast: false, flip: false, cam: plain() })),
});

/** Short enough to go in a link: a tune, and then fourteen characters for each quarter. */
export const writeOwn = ({ tune, quarters }: Own): string =>
  tune.toString(36) + quarters.map(({ who, fast, flip, cam }) => who.toString(36) + String((fast ? 1 : 0) + (flip ? 2 : 0)) + writeCam(cam)).join('');

export function readOwn(text: string | null): Own | null {
  if (!text || !/^[0-9a-z]{57}$/.test(text)) return null;
  const tune = parseInt(text[0]!, 36);
  if (tune >= TUNE_IDS.length) return null;
  const quarters: Quarter[] = [];
  for (let i = 1; i < text.length; i += 14) {
    const who = parseInt(text[i]!, 36);
    const how = parseInt(text[i + 1]!, 36);
    const cam = readCam(text.slice(i + 2, i + 14));
    if (who >= CAST.length || how > 3 || !cam) return null;
    quarters.push({ who, fast: (how & 1) === 1, flip: (how & 2) === 2, cam });
  }
  return { tune, quarters };
}

const PLACES = ['first', 'second', 'third', 'fourth'];

/** A toy of your own, as the bench wants it. */
export function build(own: Own): Toy {
  const parts: Part[] = [];
  own.quarters.forEach(({ who, flip }, cam) => {
    const [figure, name] = CAST[who]!;
    if (figure) parts.push({ name, figure: figure, cam, flip, x: 110 + cam * 153 });
  });
  return {
    id: 'own',
    name: 'Something of your own',
    from: '',
    letter: '',
    thanks: '',
    wheels: own.quarters.map(({ who, fast }, i) => ({ name: who ? CAST[who]![1] : `The ${PLACES[i]} place`, x: 108 + i * 118, size: 52, fast })),
    parts,
    wishes: [],
    scenery: 'own',
    paint: '#2f7a78',
    tune: TUNE_IDS[own.tune]!,
  };
}
