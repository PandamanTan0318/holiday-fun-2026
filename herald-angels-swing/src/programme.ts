/** The seven things a new angel gets asked to do. */
export const ACTS = ['clap', 'echo', 'catch', 'march', 'ships', 'kings', 'hush'] as const;
export type Act = (typeof ACTS)[number];
/** The programme, in order. The last one is all of the others at once. */
export const PROGRAMME = [...ACTS, 'finale'] as const;
export type Id = (typeof PROGRAMME)[number];
