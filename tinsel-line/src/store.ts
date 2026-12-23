import { Layout } from './layout';
import { MOST_WAGONS } from './train';

/** What the train set remembers between visits. */
export const SET_AS = 'tinsel-line:set';
export const CARRIED_AS = 'tinsel-line:carried';
export const MUTED_AS = 'tinsel-line:muted';

export interface TrainSet {
  readonly layout: Layout;
  readonly wagons: number;
  readonly night: boolean;
}

/** The wagons, the lights and the layout, in one word that also fits in a link. */
export const writeSet = ({ layout, wagons, night }: TrainSet): string => `${wagons}${night ? 'n' : 'd'}${layout.encode()}`;

export function readSet(text: string | null): TrainSet | null {
  const [, wagons, light, squares] = /^(\d)([nd])([\w=-]+)$/.exec(text ?? '') ?? [];
  const layout = squares ? Layout.decode(squares) : null;
  if (!layout || Number(wagons) > MOST_WAGONS) return null;
  return { layout, wagons: Number(wagons), night: light === 'n' };
}

export function readCarried(text: string | null): number {
  const count = Number(text);
  return Number.isSafeInteger(count) && count > 0 ? count : 0;
}
