export type Who = 'nan' | 'mum' | 'dad' | 'ron' | 'vic' | 'doreen' | 'gary' | 'len' | 'susan' | 'anita' | 'josh' | 'maya' | 'edie' | 'dog' | 'jean';

export interface Person {
  readonly name: string;
  readonly born: number;
  /** Who they are, from where you’re standing. */
  readonly is: string;
}

/** You’re Jean. Everybody else is what they are to her. */
export const FAMILY: Record<Who, Person> = {
  nan: { name: 'Nan', born: 1888, is: 'your nan' },
  mum: { name: 'Mum', born: 1916, is: 'your mum' },
  dad: { name: 'Dad', born: 1913, is: 'your dad' },
  ron: { name: 'Ron', born: 1938, is: 'your big brother' },
  vic: { name: 'Vic', born: 1941, is: 'your other brother' },
  doreen: { name: 'Doreen', born: 1940, is: 'Ron’s wife' },
  gary: { name: 'Gary', born: 1966, is: 'Ron and Doreen’s boy' },
  len: { name: 'Len', born: 1942, is: 'your husband' },
  susan: { name: 'Susan', born: 1968, is: 'your daughter' },
  anita: { name: 'Anita', born: 1969, is: 'Susan’s Anita' },
  josh: { name: 'Josh', born: 1994, is: 'Gary’s boy' },
  maya: { name: 'Maya', born: 2001, is: 'Susan and Anita’s girl' },
  edie: { name: 'Edie', born: 2025, is: 'Josh’s baby' },
  dog: { name: 'The dog', born: 0, is: 'the dog' },
  jean: { name: 'You', born: 1944, is: 'you' },
};

/** Back row standing, middle row on the settee, front row on the rug. */
export type Row = 0 | 1 | 2;
export interface Spot {
  readonly row: Row;
  readonly at: number;
}

export type Wish =
  | { readonly in: Row }
  | { readonly notIn: Row }
  | { readonly beside: Who }
  | { readonly notBeside: Who }
  /** Not in the same row. */
  | { readonly awayFrom: Who }
  | { readonly behind: Who }
  | { readonly end: true }
  | { readonly notEnd: true };

export interface Want {
  readonly wish: Wish;
  /** In their own words, before and after. */
  readonly says: string;
}

export interface Picture {
  readonly year: number;
  /** How many in each row. */
  readonly rows: readonly [number, number, number];
  readonly camera: string;
  /** What’s going on this year. */
  readonly story: string;
  readonly people: readonly { readonly who: Who; readonly wants: readonly Want[] }[];
  /** What’s written under it. */
  readonly caption: string;
}

const want = (wish: Wish, says: string): Want => ({ wish, says });

export const PICTURES: readonly Picture[] = [
  {
    year: 1956,
    rows: [2, 2, 1],
    camera: 'A Box Brownie. You had it for Christmas, and you’re twelve.',
    story: 'It’s your camera, so you’re taking it. Get everybody in.',
    people: [
      { who: 'nan', wants: [want({ in: 1 }, 'I’m sixty-eight. I’ll have the settee.')] },
      { who: 'mum', wants: [want({ beside: 'nan' }, 'I’ll go by your nan, or she’ll talk through it.')] },
      { who: 'dad', wants: [want({ in: 0 }, 'I’ll stand. I’m the tall one.')] },
      { who: 'ron', wants: [want({ in: 0 }, 'I’m eighteen. I’m not sitting on a rug.')] },
      { who: 'vic', wants: [want({ notBeside: 'dad' }, 'Not next to Dad. He does a hand on your shoulder.')] },
    ],
    caption: 'New Year’s Eve, 1956. Dad blinked in the other one.',
  },
  {
    year: 1966,
    rows: [3, 3, 1],
    camera: 'An Instamatic. It takes cubes that go off once and burn your fingers.',
    story: 'Ron’s sold Vic’s motorbike to pay for a pram. He did mean to ask.',
    people: [
      { who: 'nan', wants: [want({ in: 1 }, 'I’m seventy-eight. Nobody argue.'), want({ end: true }, 'On the end, so I can get at the sherry.')] },
      { who: 'mum', wants: [want({ beside: 'gary' }, 'Let me have the baby.')] },
      { who: 'dad', wants: [want({ notBeside: 'vic' }, 'Not beside Vic. He keeps asking me whose side I’m on.')] },
      { who: 'ron', wants: [want({ awayFrom: 'vic' }, 'Not in the same row as Vic. It was a rotten motorbike.')] },
      { who: 'vic', wants: [want({ in: 0 }, 'I’ll stand where I can see the door. It was a good motorbike.')] },
      { who: 'doreen', wants: [want({ behind: 'gary' }, 'I want to be behind Gary, in case he goes off.')] },
      { who: 'gary', wants: [want({ in: 1 }, 'Settee.')] },
    ],
    caption: 'New Year’s Eve, 1966. Gary’s first. Ron and Vic not speaking.',
  },
  {
    year: 1976,
    rows: [3, 4, 2],
    camera: 'A Zenit. It’s Russian, and it weighs what a brick weighs.',
    story: 'You’ve got Len now, and Susan, and a dog. Ten years, and those two still won’t share a settee.',
    people: [
      { who: 'mum', wants: [want({ in: 1 }, 'I’ve been on my feet since six.')] },
      { who: 'dad', wants: [want({ beside: 'mum' }, 'With your mother, please.')] },
      { who: 'ron', wants: [want({ awayFrom: 'vic' }, 'Whichever row Vic isn’t in.')] },
      { who: 'vic', wants: [want({ awayFrom: 'ron' }, 'Whichever row Ron isn’t in.'), want({ beside: 'len' }, 'I’ll go with Len. Len’s got a motorbike.')] },
      { who: 'doreen', wants: [want({ beside: 'ron' }, 'I’d better stay with Ron.'), want({ end: true }, 'And on an end. My hair’s wide this year.')] },
      { who: 'gary', wants: [want({ notIn: 2 }, 'I’m ten. The floor’s for babies.'), want({ notBeside: 'doreen' }, 'And not by my mum. She licks a hanky.')] },
      { who: 'len', wants: [want({ behind: 'mum' }, 'Put me behind your mum. I’ll do the rabbit ears.')] },
      { who: 'susan', wants: [want({ beside: 'dog' }, 'I’m with the dog.')] },
      { who: 'dog', wants: [want({ in: 2 }, 'Rug.')] },
    ],
    caption: 'New Year’s Eve, 1976. Len thinks we can’t see.',
  },
  {
    year: 1986,
    rows: [4, 3, 2],
    camera: 'A Trip 35, and a flash that turns everybody’s eyes red.',
    story: 'Susan’s eighteen and only wears black. Gary’s found hair gel. Dad’s not been well.',
    people: [
      { who: 'dad', wants: [want({ in: 1 }, 'I’ll sit this one out. Well, I’ll sit it in.'), want({ notEnd: true }, 'In the middle, your mother says. I’ve never been in the middle.')] },
      { who: 'mum', wants: [want({ beside: 'dad' }, 'By your dad.')] },
      { who: 'ron', wants: [want({ awayFrom: 'vic' }, 'Not in Vic’s row. It’s been twenty years. I can’t start liking him now.')] },
      { who: 'vic', wants: [want({ beside: 'dad' }, 'I’ll go next to Dad, this time.')] },
      { who: 'doreen', wants: [want({ in: 2 }, 'I’ll go on the floor! I do aerobics!')] },
      { who: 'gary', wants: [want({ in: 0 }, 'I’m not bending. Mind the hair.'), want({ end: true }, 'And on an end. It needs the room.')] },
      { who: 'len', wants: [want({ notBeside: 'gary' }, 'Not by Gary. I stuck to him last year.')] },
      { who: 'susan', wants: [want({ in: 0 }, 'Standing up. Sitting down’s for happy people.'), want({ end: true }, 'At the edge. Of everything.')] },
      { who: 'dog', wants: [want({ in: 2 }, 'Rug.')] },
    ],
    caption: 'New Year’s Eve, 1986. Dad in the middle, where he should be.',
  },
  {
    year: 1996,
    rows: [3, 4, 2],
    camera: 'A throwaway. Twenty-four pictures, and then you hand over the whole camera.',
    story: 'It’s the first without Dad. Susan’s brought somebody. She’s called Anita, and she’s terrified.',
    people: [
      { who: 'mum', wants: [want({ in: 1 }, 'I’m eighty. This is my seat.'), want({ beside: 'anita' }, 'Put Anita by me. I want to know everything.')] },
      { who: 'ron', wants: [want({ awayFrom: 'vic' }, 'Not in Vic’s row. I nearly said something at the funeral. I didn’t, though.')] },
      { who: 'vic', wants: [want({ in: 1 }, 'Settee. It’s my back.')] },
      { who: 'doreen', wants: [want({ notIn: 2 }, 'I’m not going on that floor again. It took two of them.')] },
      { who: 'gary', wants: [want({ beside: 'josh' }, 'I’d better stop by Josh. He bites.')] },
      { who: 'josh', wants: [want({ in: 2 }, 'Floor!')] },
      { who: 'len', wants: [want({ in: 0 }, 'I’ll stand at the back, where your dad used to.'), want({ notEnd: true }, 'In the middle, if nobody minds.')] },
      { who: 'susan', wants: [want({ beside: 'anita' }, 'By Anita. Is that all right? By Anita.')] },
      { who: 'anita', wants: [want({ notBeside: 'vic' }, 'Anywhere, honestly. Not by your brother Vic. He asked me about carburettors.')] },
    ],
    caption: 'New Year’s Eve, 1996. Anita’s first. Mum’s got her by the hand.',
  },
  {
    year: 2006,
    rows: [4, 4, 2],
    camera: 'A digital one, from Len. It takes the picture a bit after you press.',
    story: 'Mum’s ninety, and she’s got something to say to Ron and Vic. She’s waited forty years.',
    people: [
      { who: 'mum', wants: [want({ beside: 'ron' }, 'I want Ron on one side of me.'), want({ beside: 'vic' }, 'And Vic on the other. Now. While I’ve still got the breath to shout.')] },
      { who: 'ron', wants: [want({ in: 1 }, 'All right, Mum.')] },
      { who: 'vic', wants: [want({ in: 1 }, 'All right, Mum.')] },
      { who: 'doreen', wants: [want({ behind: 'ron' }, 'I’ll stand behind Ron, in case he makes a run for it.')] },
      { who: 'gary', wants: [want({ notBeside: 'len' }, 'Not by Len. He wants to talk about megapixels.')] },
      { who: 'josh', wants: [want({ in: 2 }, 'Can I just sit on the floor? I’m nearly on level nine.')] },
      { who: 'len', wants: [want({ in: 0 }, 'At the back, so I can tell you which button.')] },
      { who: 'susan', wants: [want({ beside: 'vic' }, 'Beside Vic. Gran’s told me to hold on to his sleeve.')] },
      { who: 'anita', wants: [want({ beside: 'len' }, 'I’ll go by Len. I like megapixels.')] },
      { who: 'maya', wants: [want({ beside: 'josh' }, 'With Josh! With Josh! With Josh!')] },
    ],
    caption: 'New Year’s Eve, 2006. Forty years. It took Mum four minutes.',
  },
  {
    year: 2016,
    rows: [4, 4, 2],
    camera: 'Your phone. Nobody’s seen a real camera in years.',
    story: 'Ron and Vic have found the motorbike. It was in Rhyl. It’s in the hall now, and it’s dripping.',
    people: [
      { who: 'ron', wants: [want({ beside: 'vic' }, 'Me and Vic. Budge up.')] },
      { who: 'vic', wants: [want({ in: 1 }, 'Settee. We’ve been under that bike since breakfast.'), want({ end: true }, 'On the end. I’m a bit oily.')] },
      { who: 'doreen', wants: [want({ awayFrom: 'ron' }, 'Not in Ron’s row. I’ve had fifty years of him. It’s Vic’s turn.')] },
      { who: 'gary', wants: [want({ notBeside: 'doreen' }, 'Not by Mum. She’s still got the hanky.')] },
      { who: 'josh', wants: [want({ in: 2 }, 'I’ll go on the floor. I like the floor. I’ve given up chairs.')] },
      { who: 'len', wants: [want({ in: 0 }, 'I’ll stand. There’s sausage rolls in.'), want({ end: true }, 'By the door, so I can hear them.')] },
      { who: 'susan', wants: [want({ awayFrom: 'maya' }, 'Maya says I’m not to be in the same row as her.')] },
      { who: 'anita', wants: [want({ beside: 'susan' }, 'With Susan. Maya’s said it to me as well.')] },
      { who: 'maya', wants: [want({ in: 0 }, 'At the back. And nobody’s putting this anywhere.')] },
      { who: 'dog', wants: [want({ in: 2 }, 'Rug.')] },
    ],
    caption: 'New Year’s Eve, 2016. The bike’s in the hall. I’m told it goes.',
  },
  {
    year: 2026,
    rows: [4, 4, 3],
    camera: 'Your phone again. Maya’s stood it on some books, and there’s a timer.',
    story: 'It’s the first without Ron. Vic’s wearing his cap. They keep asking you to leave a gap.',
    people: [
      { who: 'vic', wants: [want({ in: 1 }, 'I’m eighty-five. Settee.'), want({ end: true }, 'On the end. That’s where I sat with him.')] },
      { who: 'doreen', wants: [want({ beside: 'vic' }, 'I’ll go by Vic. Ron would’ve.')] },
      { who: 'len', wants: [want({ in: 1 }, 'I’ll sit, for once.'), want({ beside: 'jean' }, 'And leave a gap next to me.')] },
      { who: 'susan', wants: [want({ behind: 'jean' }, 'I’m behind the gap.')] },
      { who: 'anita', wants: [want({ beside: 'susan' }, 'With Susan. Thirty years, and I still ask where to stand.')] },
      { who: 'maya', wants: [want({ in: 0 }, 'At the back.'), want({ end: true }, 'On the end, so I can do the timer.')] },
      { who: 'gary', wants: [want({ notIn: 2 }, 'Not the floor. I’d live there.')] },
      { who: 'josh', wants: [want({ in: 2 }, 'I’m on the floor. That’s where Edie is.')] },
      { who: 'edie', wants: [want({ beside: 'josh' }, 'Da.')] },
      { who: 'dog', wants: [want({ beside: 'edie' }, 'Biscuit?')] },
    ],
    caption: 'New Year’s Eve, 2026. Everybody in.',
  },
];
