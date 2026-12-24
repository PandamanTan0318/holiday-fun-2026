import { STORY } from './days';
import { ENDINGS, isEnding, openEndings, REPLIES, type EndingId } from './story';

/** What the page remembers between visits. */
export const STORY_AS = 'stop-sending-birds:story';
export const ENDINGS_AS = 'stop-sending-birds:endings';
export const MUTED_AS = 'stop-sending-birds:muted';

export interface Place {
  readonly sent: readonly number[];
  /** The last reply is posted, and the next day has not begun. */
  readonly evening: boolean;
  readonly ending: EndingId | null;
}

export const START: Place = { sent: [], evening: false, ending: null };

/** The day that the story has got to. */
export const dayOf = ({ sent, evening }: Place): number => sent.length + (evening ? 0 : 1);

function parse(text: string | null): unknown {
  try {
    return JSON.parse(text ?? 'null');
  } catch {
    return null;
  }
}

/** Read where the reader was, or start again if it is damaged. */
export function readPlace(text: string | null): Place {
  const saved = parse(text);
  if (typeof saved !== 'object' || !saved) return START;
  const { sent, evening, ending } = saved as Record<string, unknown>;
  if (!Array.isArray(sent) || sent.length > REPLIES) return START;
  if (!(sent as unknown[]).every((choice, i): choice is number => Number.isInteger(choice) && STORY[i]!.replies[choice as number] !== undefined)) return START;
  const replies = sent as number[];
  const over = replies.length === REPLIES && isEnding(ending) && openEndings(replies).some(({ id }) => id === ending);
  return { sent: replies, evening: evening === true && replies.length > 0 && !over, ending: over ? ending : null };
}

export const writePlace = (place: Place): string => JSON.stringify(place);

/** The endings found so far, in the order of the album. */
export function readEndings(text: string | null): EndingId[] {
  const saved = parse(text);
  if (!Array.isArray(saved)) return [];
  return ENDINGS.map(({ id }) => id).filter((id) => (saved as unknown[]).includes(id));
}
