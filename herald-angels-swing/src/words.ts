import type { Rating } from './judge';
import type { Id } from './programme';

export interface Billing {
  readonly title: string;
  readonly carol: string;
  /** What to do, in as few words as will do. */
  readonly rule: string;
  /** Written underneath while you rehearse. */
  readonly more: string;
  readonly says: Readonly<Record<Rating, string>>;
  readonly by: string;
}

export const BILL: Record<Id, Billing> = {
  clap: {
    title: 'On Two and Four',
    carol: 'Hark! The Herald Angels Sing',
    rule: 'Clap on two and four.',
    more: 'One, CLAP, three, CLAP. When somebody shouts “Twice!”, the last clap is a double.',
    says: {
      square: 'We clapped on one and three, and so, as far as we could tell, did the one in yellow.',
      tapping: 'I caught my own hoof tapping and had to have a word with it.',
      swinging: 'We were watching our flocks by night. By the second chorus nobody was watching the flocks.',
      halo: 'I am a sheep, and I have never known where two and four were until tonight.',
    },
    by: 'A sheep, front row',
  },
  echo: {
    title: 'Fa La La Yourself',
    carol: 'Deck the Halls',
    rule: 'She sings it. You sing it back.',
    more: 'Listen to a whole bar, then tap the same rhythm in the next one.',
    says: {
      square: 'She sang “fa la la”. What came back was closer to “fa”.',
      tapping: 'Most of the las were there. One or two turned up during the applause.',
      swinging: 'I have decked these halls for thirty years. They have never been so decked.',
      halo: 'I couldn’t tell them apart, and one of them is nine feet tall.',
    },
    by: 'The caretaker',
  },
  catch: {
    title: 'Incoming',
    carol: 'Jingle Bells',
    rule: 'Hit each snowball as it reaches the pan.',
    more: 'Low ones take one beat, high ones two, and the ones you can’t see take four.',
    says: {
      square: 'We threw forty-three snowballs. We’d like to thank the angel’s face.',
      tapping: 'Fair play, some of them came back.',
      swinging: 'We only wanted to see what would happen. What happened was a frying pan solo.',
      halo: 'We’ve run out of snow.',
    },
    by: 'Two shepherds who’d rather not say',
  },
  march: {
    title: 'Oh, Come On, All Ye Faithful',
    carol: 'O Come, All Ye Faithful',
    rule: 'Step on every beat. After “And OFF!”, step in between them.',
    more: 'Green is on the beat, blue is off it. “And ON!” brings you back.',
    says: {
      square: 'Four of them were joyful and triumphant. One was going to the shops.',
      tapping: 'They came past twice. The second time, all of them were in step.',
      swinging: 'I only leaned out of the window to complain, and I am now in Bethlehem.',
      halo: 'Joyful, triumphant, and to within a hundredth of a second.',
    },
    by: 'A householder',
  },
  ships: {
    title: 'I Saw Three Ships Go Past Quite Fast',
    carol: 'I Saw Three Ships',
    rule: 'Pop a popper for each ship as it passes the flag.',
    more: 'They come in threes. Slow ones have blue sails, and quick ones are nose to tail.',
    says: {
      square: 'We sailed all the way to a town with no sea, and nobody so much as waved.',
      tapping: 'A warm welcome, on average.',
      swinging: 'There is confetti in the bilges, the rigging and the first mate.',
      halo: 'Three cheers for the harbour angel. One each, and dead on time.',
    },
    by: 'The captain of the middle one',
  },
  kings: {
    title: 'We Three Trombones',
    carol: 'We Three Kings of Orient Are',
    rule: 'Press and hold for as long as the other two did, then let go.',
    more: 'You’re the third king. Come in when it’s your turn. The end of the note counts as much as the start.',
    says: {
      square: 'Gold, frankincense and whatever that was.',
      tapping: 'Two wise men, and one who is getting there.',
      swinging: 'They have travelled afar to do this, and I can see why their neighbours suggested it.',
      halo: 'My camel wept, and he’s heard everything.',
    },
    by: 'A camel driver',
  },
  hush: {
    title: 'Silent Night, Mostly',
    carol: 'Silent Night',
    rule: 'The band stops. Count. Bring them back in with one ding.',
    more: 'It’s always whole bars of three. Ding on the very next “one”, and don’t look at the cat.',
    says: {
      square: 'All was calm. All was bright. Then, at no particular moment, ding.',
      tapping: 'The baby slept through most of the wrong ones.',
      swinging: 'In the longest silence I heard a snowflake land. Then, exactly when it ought to be, ding.',
      halo: 'Ten notes all evening, and I’d not have moved any of them.',
    },
    by: 'An innkeeper, on the stairs',
  },
  finale: {
    title: 'Joy to the World, All at Once',
    carol: 'Joy to the World',
    rule: 'Everything you’ve learned, without stopping.',
    more: '',
    says: {
      square: 'Heaven and nature sang. Something else happened at the same time.',
      tapping: 'A brave go at doing seven jobs. I’ve known archangels who won’t do one.',
      swinging: 'I asked for a choir. I shall not be asking for a choir again.',
      halo: 'I’ve put you down for next year, and for every year after that.',
    },
    by: 'Gabriel, management',
  },
};

export const RATINGS: Record<Rating, string> = { square: 'A bit square', tapping: 'Toe-tapping', swinging: 'Swinging', halo: 'Not a hair out of place' };

/** What gets said after hours, by how long you lasted. */
export function goodnight(kept: number): string {
  if (kept < 25) return 'The chairs aren’t even on the tables yet.';
  if (kept < 70) return 'The night watchman stayed for that. He’s paid to, but still.';
  if (kept < 150) return 'Somebody’s let the neighbours in. They’re dancing on the coats.';
  if (kept < 300) return 'It’s nearly light. The cockerel is waiting for you to finish before he starts.';
  return 'It’s Boxing Day. It has been for some time.';
}

/** How early or late you tended to be, in seconds. */
export function habit(off: number): string | null {
  const ms = Math.round(Math.abs(off) * 1000);
  if (ms < 25) return null;
  return `You were ${ms < 45 ? 'a hair' : 'a bit'} ${off > 0 ? 'late' : 'early'} most of the time, by about ${ms} thousandths of a second.`;
}
