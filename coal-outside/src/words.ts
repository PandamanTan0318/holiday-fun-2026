/** What Mr Pugh’s got to say, the first time you get to each Christmas. He runs the pit, from a chair. */
export const PUGH: readonly string[] = [
  'The naughty list’s three times as long this year, and we’re out of coal. Down you go. Dilys’ll keep you company: she’s a robin, because the canary’s got the week off.',
  'That’s the nineties, that is. If something down there starts talking to you, don’t answer it.',
  'The seventies. Everything’s brown, and that’s not the dirt. Watch where you dig if Dilys puffs up.',
  'Nineteen-forties. There’s a blackout, so keep that lamp down. Some of the crackers down there never went bang. Stand well clear.',
  'You’re in the Pudding Seam. Never dig under one and stop to admire it.',
  'There’s nothing down there at all. They banned it, look. Watch out for the gentleman in the hat. He fines people.',
  'Fourteen hundreds. Boars. They can’t see far, but they go in a straight line, and they don’t stop.',
  'Romans! They had it in December as well, you know. Presents, hats, the lot. They just hadn’t got round to the name.',
  'It’s all ice. I never knew a white Christmas go that deep.',
  'There can’t be anything under that, Gwen. There weren’t any people. So who left a light on?',
];
/** The rest of the time. */
export const GRUMBLES: readonly string[] = [
  'Lovely. Leave it by the door.',
  'There’s a biscuit if you want one. There was a biscuit.',
  'If you fall asleep down there, half of it’ll roll out on the way up. I’ve seen it happen. To you.',
  'I’d go down myself, only somebody has to do the sitting.',
  'Somebody’s rung up to say they’ve been good. They all say that.',
  'You can always let somebody off, you know. I shan’t tell.',
  'You’ve got a bit of 1974 in your hair.',
  'Dilys had a word with me about the canary. I don’t think she’ll give the job back.',
  'Is it still snowing? I can’t see from here. The window’s behind me.',
  'They want it all by midnight. They always want it all by midnight.',
  'We did get a complaint about the noise. It was from 1843.',
  'Get yourself a better drill if it’s slow going. A teaspoon’s only a teaspoon.',
];
export const SLEPT = 'You nodded off in the cage. Half of it rolled out on the way up. I heard it go.';
export const KNOCKED = 'They had to fetch you up in the bucket. You dropped half of it. Have a sit down.';
export const AFTER: readonly string[] = [
  'I’ve been round with the first lot. There was a man crying on his doorstep. Good crying.',
  'He came by. He said thanks for finding it. He said he’d wondered where he put it.',
  'We’ve had a card from the dog.',
  'It’s not even a list any more. It’s just everybody.',
  'They’ve all got the fire lit. You can see it from here. I turned the chair round.',
];

export interface Beat {
  readonly text: string;
  readonly button: string;
}
/** The bottom. */
export const ENDING: readonly Beat[] = [
  { text: 'It’s warm down here, and somebody’s left the lights on. There’s a tree, older than anything there is to be older than. There’s one present under it.', button: 'Read the label' },
  { text: '“To everybody. With love from F. C. Not to be opened until Christmas.” It’s his writing. He’s always said he’s older than he looks.', button: 'Open it' },
  { text: 'It’s a lump of coal.', button: 'Oh' },
  { text: 'It was the first present anybody ever gave anybody. It was dark out, and it was cold, and coal’s warm. He was so pleased with it that he’s been giving it to people ever since. He never could work out why they minded.', button: 'Get the list out' },
  { text: 'So Gwen gets the list out, and crosses off the word at the top.', button: 'Take it up' },
];
