import type { Tag } from './gifts';

export const GUESTS = ['nana', 'desmond', 'pippa', 'okafor', 'sylvia', 'barry', 'panda', 'ted'] as const;
export type GuestId = (typeof GUESTS)[number];

export interface Guest {
  /** As in the middle of a sentence. */
  readonly name: string;
  readonly about: string;
  readonly loves: Tag;
  readonly dislikes: Tag;
  /** How much better than a mystery something must look before they take it off somebody. */
  readonly nerve: number;
  /** Whether they fall for what you say about your present. */
  readonly believes: boolean;
}

export const CAST: Readonly<Record<GuestId, Guest>> = {
  nana: { name: 'Nana Joan', about: 'Raised five children, so she doesn’t believe a word you say.', loves: 'old', dislikes: 'noisy', nerve: 0.8, believes: false },
  desmond: { name: 'Uncle Desmond', about: 'Will take anything off anybody, and calls it banter.', loves: 'noisy', dislikes: 'useful', nerve: 0.2, believes: true },
  pippa: { name: 'Cousin Pippa', about: 'Has asked for a pony every year since she could talk.', loves: 'alive', dislikes: 'old', nerve: 0.6, believes: true },
  okafor: { name: 'Mr Okafor', about: 'From next door. Only takes something he really loves, and says sorry.', loves: 'useful', dislikes: 'big', nerve: 1.9, believes: true },
  sylvia: { name: 'Aunt Sylvia', about: 'Has an eye for jewellery, usually yours.', loves: 'shiny', dislikes: 'cosy', nerve: 0.4, believes: true },
  barry: { name: 'Barry', about: 'From accounts. Allergic to everything with a face.', loves: 'big', dislikes: 'alive', nerve: 0.9, believes: true },
  panda: { name: 'the panda', about: 'Nobody knows who invited it. It doesn’t listen, and it isn’t afraid of elephants.', loves: 'tasty', dislikes: 'shiny', nerve: 0.3, believes: false },
  ted: { name: 'Grandad Ted', about: 'Asleep. Unwraps what he’s given and has never taken a thing.', loves: 'cosy', dislikes: 'noisy', nerve: Infinity, believes: true },
};
