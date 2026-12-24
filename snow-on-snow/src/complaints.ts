/** What an answer does, for good. `helper` doubles one kind of helper. */
export type Effect =
  | { readonly tap: number }
  | { readonly all: number }
  | { readonly helper: number }
  | { readonly gust: number }
  | { readonly pairs: number }
  | { readonly cheap: number };

export interface Answer {
  readonly say: string;
  readonly effect: Effect;
  readonly reply: string;
}
export interface Complaint {
  readonly id: string;
  /** Comes in when this landmark goes under for the first time. */
  readonly after: string;
  readonly who: string;
  readonly text: string;
  readonly answers: readonly [Answer, Answer];
}

const CRISP = 'Mrs Crisp, Parish Council';
const DOT = 'Dot Pottle, 7';

export const COMPLAINTS: readonly Complaint[] = [
  {
    id: 'thanks', after: 'daisy', who: CRISP,
    text: 'I asked for a light dusting and I have had a light dusting. Thank you. You can stop now.',
    answers: [
      { say: 'Stop?', effect: { tap: 2 }, reply: 'She said it again, more slowly.' },
      { say: 'It’s on a timer', effect: { helper: 0 }, reply: 'She asked who set the timer. You said the last person.' },
    ],
  },
  {
    id: 'dot', after: 'welly', who: DOT,
    text: 'Dear Snow Desk, it is very good but school is still open. Can you do more. PS I am 7.',
    answers: [
      { say: 'How much is more?', effect: { all: 1.25 }, reply: 'She held her arms out as wide as they go.' },
      { say: 'Leave it with us', effect: { helper: 1 }, reply: 'She said she’d leave it with you until Thursday.' },
    ],
  },
  {
    id: 'len', after: 'bench', who: 'Len, the postman',
    text: 'I’m not one to complain. It’s just I’ve delivered number 14’s letters to number 14’s chimney.',
    answers: [
      { say: 'Have you got skis?', effect: { gust: 1.5 }, reply: 'He has now. He’s going downhill very well.' },
      { say: 'Did they get them?', effect: { helper: 2 }, reply: 'They did. It was mostly bills. It’s been a warm evening.' },
    ],
  },
  {
    id: 'crisp2', after: 'postbox', who: CRISP,
    text: 'This is no longer a dusting. I have looked up dusting. I have lost the dictionary, and the shelf.',
    answers: [
      { say: 'Have you tried shaking it?', effect: { pairs: 1.5 }, reply: 'She shook something at you. It was her fist.' },
      { say: 'You’re through to Drizzle', effect: { cheap: 0.95 }, reply: 'She held for forty minutes. Drizzle has been shut for years.' },
    ],
  },
  {
    id: 'gritter', after: 'bus', who: 'Mr Grimble, gritter lorry',
    text: 'I went out to grit the road. I’ve run out of grit, and I can’t find the road, and now I can’t find the lorry.',
    answers: [
      { say: 'Was it a yellow one?', effect: { helper: 3 }, reply: 'It was. He was touched that you asked.' },
      { say: 'Fancy a job?', effect: { all: 1.25 }, reply: 'He starts Monday. He says it’s nice to be on the winning side.' },
    ],
  },
  {
    id: 'snowman', after: 'cottage', who: 'A snowman',
    text: 'Just to say I think you’re all doing a wonderful job. I can’t see a thing. Best year of my life. Do you know what happens in spring?',
    answers: [
      { say: 'What’s spring?', effect: { all: 1.25 }, reply: 'He said exactly, and laughed, and one of his eyes fell off.' },
      { say: 'We’ll look after your carrot', effect: { pairs: 1.5 }, reply: 'He was quiet for a while. Then he said that was good of you.' },
    ],
  },
  {
    id: 'vicar', after: 'church', who: 'Canon Pottle, St Agnes’s',
    text: 'We’re holding the carol service on the roof. It was very moving, by which I mean the roof was. Could it perhaps not, between six and seven?',
    answers: [
      { say: 'Which carols?', effect: { tap: 2 }, reply: 'He sang you one. It’s got rather a lot of snow in it.' },
      { say: 'We’ll do big quiet flakes', effect: { helper: 4 }, reply: 'He says you could have heard a pin drop. They’re still looking for the pin.' },
    ],
  },
  {
    id: 'france', after: 'eiffel', who: 'France',
    text: 'Bonjour. We ordered nothing.',
    answers: [
      { say: 'Pardon', effect: { cheap: 0.95 }, reply: 'They said it was the way you said it.' },
      { say: 'It’s a gift', effect: { helper: 5 }, reply: 'They’ve sent back a very small cheese. It’s superb.' },
    ],
  },
  {
    id: 'climber', after: 'everest', who: 'A mountaineer',
    text: 'I trained for eleven years. I got to the top, and there was a lady there with a tartan shopping trolley. She said she’d just been standing.',
    answers: [
      { say: 'Try being the last one up', effect: { gust: 1.5 }, reply: 'That’s everybody now, all the time. It’s very competitive.' },
      { say: 'Was it Mrs Crisp?', effect: { all: 1.25 }, reply: 'It was. She gave him a mint, and a leaflet about you.' },
    ],
  },
  {
    id: 'balloon', after: 'balloon', who: DOT,
    text: 'Dear Snow Desk, school is shut now thank you. Have you seen my balloon it is red. I let go of it in the summer. I didn’t mean to.',
    answers: [
      { say: 'A robin’s got it', effect: { all: 1.5 }, reply: 'She says he can hold it until she gets there. She’s set off.' },
      { say: 'It’s been having a lovely time', effect: { pairs: 1.5 }, reply: 'She said she thought it might be. She’d like it back, though.' },
    ],
  },
  {
    id: 'astronaut', after: 'station', who: 'Commander Ruiz, in orbit',
    text: 'We’ve got snow in the airlock. I’d like you to think about that for a minute. I have.',
    answers: [
      { say: 'Is it settling?', effect: { helper: 7 }, reply: 'It is. They’ve built a small one with a helmet on.' },
      { say: 'Shut the door, then', effect: { cheap: 0.95 }, reply: 'There was a long pause, and then a clunk. She said thank you.' },
    ],
  },
  {
    id: 'crisp3', after: 'telly', who: CRISP,
    text: 'I’m on a kitchen chair, in space. I’ve got my coat on. I am not angry, I’m just very, very high up.',
    answers: [
      { say: 'What’s it like?', effect: { all: 1.5 }, reply: 'She didn’t say anything for a bit. She said you can see everybody’s house.' },
      { say: 'Would you like a flask?', effect: { helper: 8 }, reply: 'Tea, two sugars. She says it’s the nicest thing the council’s ever been sent.' },
    ],
  },
  {
    id: 'moon', after: 'moon', who: 'The Moon',
    text: 'It’s ever so quiet in here. I’d been looking at all that for four billion years and nobody ever sent me any.',
    answers: [
      { say: 'Sorry it took so long', effect: { tap: 3 }, reply: 'The Moon said not to be silly.' },
      { say: 'Have as much as you like', effect: { all: 1.5 }, reply: 'The Moon had quite a lot.' },
    ],
  },
  {
    id: 'sun', after: 'sun', who: 'The Sun',
    text: 'Excuse me.',
    answers: [
      { say: 'Excuse you', effect: { all: 1.5 }, reply: 'The Sun went a bit red, and has asked to borrow a cardigan.' },
      { say: 'Have the day off', effect: { helper: 10 }, reply: 'Nobody had ever said that before. It’s gone for a lie-down.' },
    ],
  },
  {
    id: 'dot3', after: 'comets', who: DOT,
    text: 'Dear Snow Desk, I am nearly there. I can see the robin. It is all white and it goes round at the edges. What’s it round the edges of?',
    answers: [
      { say: 'Go and have a look', effect: { all: 2 }, reply: 'She’s gone to have a look.' },
      { say: 'Wait for us', effect: { helper: 11 }, reply: 'She said hurry up, then.' },
    ],
  },
];
