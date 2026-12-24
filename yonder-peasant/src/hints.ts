import { has, holds, type State } from './world';

interface Goal {
  readonly id: string;
  readonly when: (state: State) => boolean;
  /** Vague, then plainer, then exactly what to type. */
  readonly verses: readonly [string, string, string];
}

/** What is worth doing next, in order. The first that fits is the one the minstrel sings about. */
export const GOALS: readonly Goal[] = [
  { id: 'told', when: (state) => !has(state, 'told') && !has(state, 'out'), verses: ['Good King Wenceslas looked OUT', 'Page, go stand beside your king, there’s a window by him', 'LOOK OUT OF THE WINDOW'] },
  { id: 'cushion', when: (state) => !holds(state, 'cushion') && !has(state, 'cushioned'), verses: ['Kings who stand up all day long do not need a cushion', 'Somewhere soft is what you want, from the window seating', 'Up in the King’s chamber, TAKE THE CUSHION'] },
  { id: 'cat', when: (state) => !has(state, 'cushioned'), verses: ['On the pine logs lay a cat, wanting somewhere softer', 'In the woodshed, set it down, something plump and velvet', 'In the woodshed, PUT CUSHION NEXT TO CAT'] },
  { id: 'logs', when: (state) => !holds(state, 'logs') && !has(state, 'fire'), verses: ['Bring me pine logs hither', 'Now the cat is off the wood, you could have an armful', 'In the woodshed, TAKE LOGS'] },
  { id: 'candle', when: (state) => !has(state, 'light'), verses: ['Down below it’s very dark, page, you’ll want a candle', 'Saints have candles on their day, down among the chapel', 'In the chapel, TAKE CANDLE'] },
  { id: 'jug', when: (state) => !holds(state, 'jug') && !has(state, 'wineDown'), verses: ['Boleslav has got the jug, he wants something cuddly', 'Something warm that purrs and sleeps, carried on its cushion', 'TAKE CAT from the woodshed, then in the hall GIVE CAT TO BOLESLAV'] },
  { id: 'wine', when: (state) => !has(state, 'full'), verses: ['Bring me wine, but mind the tap, it has grown an ice beard', 'Hold a flame beneath the tap, then you’ll need a big jug', 'In the cellar, THAW TAP WITH CANDLE, then FILL JUG'] },
  { id: 'pie', when: (state) => !holds(state, 'pie') && !has(state, 'pieDown'), verses: ['Two hundred dinners cooked and gone, no one’s said a kind word', 'What do people like to hear, when they’ve made your dinner?', 'In the kitchen, THANK THE COOK'] },
  { id: 'letters', when: (state) => !has(state, 'read') && !has(state, 'out'), verses: ['Why’s the table on a slant? Who has been a-writing?', 'Underneath the table leg there’s a lot of paper', 'In the hall, TAKE LETTERS, then READ LETTERS'] },
  { id: 'shown', when: (state) => has(state, 'read') && !has(state, 'shown') && !has(state, 'out'), verses: ['Post is best when it’s been read by the one it’s sent to', 'Eleven letters for the King, he should have a look, page', 'SHOW LETTERS TO KING'] },
  { id: 'boots', when: (state) => !has(state, 'bootsOn'), verses: ['No king ever trod the snow in his bedroom slippers', 'Boots were left for Nicholas, high up where he’d see them', 'On the battlements, TAKE BOOTS, then GIVE BOOTS TO KING'] },
  { id: 'out', when: (state) => !has(state, 'out'), verses: ['Forth they went together', 'Take it all up to the King, he’ll be glad to see it', 'GO TO KING’S CHAMBER with the pie, the wine and the logs'] },
  { id: 'penny', when: (state) => !has(state, 'open') && !holds(state, 'penny'), verses: ['How’s a porter meant to know what a king should look like?', 'Someone’s face is on the coins, someone’s dropped a penny', 'In the King’s chamber, TAKE PENNY from the window seat'] },
  { id: 'gate', when: (state) => !has(state, 'open'), verses: ['How’s a porter meant to know what a king should look like?', 'You’ve a likeness, small and round, with his nose upon it', 'At the gate, SHOW PENNY TO PORTER'] },
  { id: 'steps', when: (state) => !has(state, 'treading'), verses: ['Heat was in the very sod which the saint had printed', 'Mark my footsteps, good my page, tread thou in them boldly', 'In the Deep, TREAD IN FOOTSTEPS'] },
  { id: 'wolf', when: (state) => !has(state, 'wolf'), verses: ['See the wolf, it wags its tail, what is it that it’s after?', 'Wolves are only dogs, my page, and you’ve got an armful', 'In the Crisp, THROW LOG'] },
  { id: 'even', when: (state) => !has(state, 'twigs'), verses: ['Gathering winter fu-u-el, dropping half behind him', 'Nothing’s ever quite so flat when you’ve looked right at it', 'In the Even, LOOK AT SNOW'] },
  { id: 'twigs', when: (state) => !state.points.includes('twigs'), verses: ['Follow, follow', 'One twig leads you to the next, that’s the way to find him', 'In the Even, FOLLOW TWIGS'] },
  { id: 'sign', when: (state) => !has(state, 'sign') && !state.seen.includes('hut'), verses: ['Every hut has got a name, underneath the hoarfrost', 'By the fountain there’s a sign, give your sleeve a rubbing', 'At the fountain, SCRAPE SIGN'] },
  { id: 'knock', when: (state) => !state.seen.includes('hut'), verses: ['Here’s the dwelling, here’s the door', 'Page, you know what doors are for, give it something gentle', 'At the fountain, KNOCK'] },
  { id: 'dine', when: (state) => !has(state, 'pieDown') || !has(state, 'wineDown') || !has(state, 'fire'), verses: ['Thou and I shall see him dine', 'Logs go on the hearth, my page, dinner on the table', 'In the hut, PUT LOGS ON FIRE, PUT PIE ON TABLE, PUT WINE ON TABLE'] },
  { id: 'name', when: (state) => !has(state, 'name'), verses: ['Yonder peasant, who is he?', 'No one’s thought to ask him, page, and he’d love to tell you', 'In the hut, ASK PEASANT HIS NAME'] },
  { id: 'orange', when: (state) => holds(state, 'orange'), verses: ['If you’re going to birthday teas, bring a birthday present', 'Something round and bright and sweet, from the toe of one boot', 'GIVE ORANGE TO STEPHEN'] },
  { id: 'sung', when: (state) => !has(state, 'sung'), verses: ['It’s a birthday! What comes next, when there’s been a birthday?', 'Never mind this song, my page, sing him quite another', 'SING HAPPY BIRTHDAY'] },
  { id: 'named', when: () => true, verses: ['Telling', 'Page, your king has asked you twice, now you know the answer', 'TELL KING HIS NAME'] },
];

/** The next verse. Asking again about the same thing gets a plainer one. */
export function hint(state: State): { readonly text: string; readonly next: { readonly about: string; readonly step: number } } {
  const goal = GOALS.find(({ when }) => when(state))!;
  const step = state.hint?.about === goal.id ? Math.min(2, state.hint.step + 1) : 0;
  const verse = goal.verses[step as 0 | 1 | 2];
  const from = state.at === 'hall' ? 'The minstrel looks at you and sings' : 'Very faintly, from the great hall, you hear';
  return { text: `${from}: “${verse}.”${step < 2 ? ' (Ask again for a plainer one.)' : ''}`, next: { about: goal.id, step } };
}
