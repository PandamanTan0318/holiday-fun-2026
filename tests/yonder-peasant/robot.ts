import { GOALS } from '../../yonder-peasant/src/hints';
import { play, ways } from '../../yonder-peasant/src/play';
import { room } from '../../yonder-peasant/src/words';
import type { RoomId, State, Way } from '../../yonder-peasant/src/world';

/** What to type for each of the minstrel's hints. */
export const CURES: Readonly<Record<string, readonly string[]>> = {
  told: ['go to chamber', 'look out of the window'],
  cushion: ['go to chamber', 'take cushion'],
  cat: ['go to courtyard', 'east', 'put cushion next to cat'],
  logs: ['go to courtyard', 'east', 'take logs'],
  candle: ['go to hall', 'east', 'take candle'],
  jug: ['go to courtyard', 'east', 'take cat', 'go to hall', 'give cat to boleslav'],
  wine: ['go to hall', 'west', 'down', 'thaw tap with candle', 'fill jug'],
  pie: ['go to hall', 'west', 'thank the cook'],
  letters: ['go to hall', 'take letters', 'read letters'],
  shown: ['go to chamber', 'show letters to king'],
  boots: ['go to chamber', 'up', 'take boots', 'down', 'give boots to king'],
  out: ['go to chamber', 'talk to king'],
  penny: ['go to chamber', 'take penny'],
  gate: ['go to courtyard', 'south', 'show penny to porter'],
  steps: ['go to gate', 'south', 'tread in footsteps'],
  wolf: ['go to crisp', 'throw log'],
  even: ['go to crisp', 'south', 'look at snow'],
  twigs: ['go to even', 'follow twigs'],
  sign: ['go to fence', 'east', 'scrape sign'],
  knock: ['go to fountain', 'knock'],
  dine: ['go to hut', 'put logs on fire', 'put pie on table', 'put wine on table'],
  name: ['go to hut', 'ask peasant his name'],
  orange: ['go to hut', 'give orange to stephen'],
  sung: ['go to hut', 'sing happy birthday'],
  named: ['go to hut', 'tell king his name'],
};

/** The way to a room, one step at a time, whether or not it has been seen. */
function walk(state: State, to: RoomId): string[] {
  const paths = new Map<RoomId, Way[]>([[state.at, []]]);
  for (const [at, path] of paths) for (const [way, next] of Object.entries(ways({ ...state, at })) as [Way, RoomId][]) if (!paths.has(next)) paths.set(next, [...path, way]);
  return paths.get(to) ?? [];
}

/** Do what the minstrel says until the end, or until it stops working. */
export function obey(from: State): { readonly state: State; readonly typed: readonly string[]; readonly stuck: string | null } {
  let state = from;
  const typed: string[] = [];
  let last = '';
  while (!state.end) {
    const goal = GOALS.find(({ when }) => when(state))!;
    if (goal.id === last || typed.length > 300) return { state, typed, stuck: goal.id };
    last = goal.id;
    for (const line of CURES[goal.id]!) {
      const to = line.startsWith('go to ') ? room(line.slice(6)) : null;
      for (const one of to ? walk(state, to) : [line]) {
        typed.push(one);
        state = play(state, one).state;
        if (state.end) break;
      }
    }
  }
  return { state, typed, stuck: null };
}
