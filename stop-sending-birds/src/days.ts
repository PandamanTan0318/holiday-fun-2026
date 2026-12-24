/** What a reply says about you. The endings depend on it. */
export type Mood = 'heart' | 'cross' | 'trade' | 'snoop';

/** Something that a reply leaves behind, in the house or in the plot. */
export type Mark =
  | 'gerald' | 'nest' | 'bistro' | 'ladder' | 'gosling' | 'pigeon' | 'eggs' | 'farm' | 'cushion' | 'hole' | 'catalogue'
  /** The musicians are coming together. */
  | 'band'
  /** They were opened, and stay open. */
  | 'windows'
  /** The birds are thinking about the sky. */
  | 'wings';

export interface Reply {
  readonly mood: Mood;
  /** Your letter. */
  readonly says: string;
  /** That evening. */
  readonly then: string;
  /** What your true love makes of it, under the next day's letter. */
  readonly ps: string;
  readonly marks?: readonly Mark[];
}

export interface Day {
  readonly morning: string;
  readonly letter: string;
  readonly replies: readonly [Reply, Reply, Reply] | readonly [];
}

export const STORY: readonly Day[] = [
  {
    morning: 'The doorbell rings at seven. It’s the panda who brings the post, holding a pear tree. There is a partridge in it. The partridge looks as surprised as you are.',
    letter: 'My darling, I saw this and thought of you. Do you remember the orchard? Put it somewhere sunny. There may be one or two more little things on the way.',
    replies: [
      {
        mood: 'heart',
        says: 'How lovely! I’ve never been given a tree with somebody in it before.',
        then: 'You put the tree by the window and name the partridge Gerald. Gerald eats a pear, and then some of the curtain.',
        ps: 'I knew you’d love it! But one is such a lonely number.',
        marks: ['gerald'],
      },
      {
        mood: 'cross',
        says: 'Thank you, but my house is very small, and it’s already full of me. Please don’t send anything else.',
        then: 'You post it first class. When you come back, the partridge is in your chair. You sit on the floor for now.',
        ps: 'So modest! Of course I’ll send something else.',
      },
      {
        mood: 'trade',
        says: 'Thank you. The pears are excellent. I’ve sold nine of them over the fence.',
        then: 'You’ve made four pounds fifty. The partridge watches you count it, and then holds out a foot.',
        ps: 'Selling pears already! Then you’ll need a lot more trees.',
      },
    ],
  },
  {
    morning: 'Two turtle doves, and another partridge in another pear tree. “It’s cumulative,” says the panda, and asks you to sign for all of it.',
    letter: 'Turtle doves stay together for life, you know. They made me think of us, and that week in Whitby, and you in your green hat.',
    replies: [
      {
        mood: 'heart',
        says: 'They’ve been cooing on the lampshade all day. I find I don’t mind.',
        then: 'By evening they’ve made a nest out of your gas bill. It’s the best use anyone has found for it.',
        ps: 'Just wait until you hear what the next ones can do.',
        marks: ['nest'],
      },
      {
        mood: 'cross',
        says: 'Doves are beautiful. They are also awake at four in the morning, and now so am I.',
        then: 'You put a pillow over your head. A dove gets in underneath it with you, and is very warm, which makes it worse.',
        ps: 'Awake at four, thinking of me! I do exactly the same.',
      },
      {
        mood: 'snoop',
        says: 'I’ve never been to Whitby, and I don’t own a green hat. Who is this?',
        then: 'You take another look at the label. It’s your street all right, but somebody has cried on the house number. It could have been a dove.',
        ps: 'Oh, you tease. As if I could forget that hat.',
      },
    ],
  },
  {
    morning: 'Three French hens. They walk straight past you into the kitchen and start opening cupboards. One of them sighs.',
    letter: 'They come from Lyon and have strong feelings about butter. Be patient with them, my sweet. They’ve left everything behind.',
    replies: [
      {
        mood: 'heart',
        says: 'The hens have made an omelette. I didn’t ask whose eggs they were. It was superb.',
        then: 'They won’t let you wash up, because you do it wrong. Nobody has looked after you like this in years.',
        ps: 'I’m so glad they’re feeding you. You always forget to eat.',
      },
      {
        mood: 'cross',
        says: 'Your hens have thrown out my margarine and left a note. I can’t read it, but one word is underlined twice.',
        then: 'You go out and buy butter. You tell yourself that it was your idea.',
        ps: 'They only leave notes for people they respect.',
      },
      {
        mood: 'trade',
        says: 'I’ve put three small tables in the hall. The hens are calling it a bistro.',
        then: 'Dinner is at eight. They look for your name in the book, and it isn’t there. You explain that you live here. They can offer you Thursday.',
        ps: 'A bistro! You’ll be needing somebody to answer the telephone.',
        marks: ['bistro'],
      },
    ],
  },
  {
    morning: 'Four calling birds. Nobody has told you that this means by telephone. Before the panda has reached the gate, one of them has rung your mother.',
    letter: 'Now we need never be out of touch. They know my number by heart. They know everybody’s number by heart.',
    replies: [
      {
        mood: 'heart',
        says: 'They sing rather well between calls. I’ve started them on harmonies.',
        then: 'Three of them take the tune. The fourth is on hold to the bank, and sings along with that.',
        ps: 'Music! Say no more. I’ve just had a wonderful idea.',
        marks: ['band'],
      },
      {
        mood: 'cross',
        says: 'One of your birds rang the fire brigade to ask what they were wearing. They came round to show it.',
        then: 'They were very nice about it. They stayed for something to eat, and they’ve left a ladder behind. You ring to tell them, but the line is busy. All your lines are busy.',
        ps: 'Firemen! I can see I’ll have to try harder.',
        marks: ['ladder'],
      },
      {
        mood: 'snoop',
        says: 'I had a bird ring the number on your card. Somebody picked up, sighed “Whitby” and hung up. Do I know you?',
        then: 'You ask the bird to try again. It listens for a while, puts the receiver down, and says that whoever it is needs to talk to somebody. It gives you a look.',
        ps: 'Was that you on the telephone? I was too happy to say any more.',
      },
    ],
  },
  {
    morning: 'Five gold rings. “Just a small one today,” says the panda, and steps aside. Behind the panda are four more calling birds, three more hens, two more doves and a tree.',
    letter: 'One for each time that I’ve asked you, and you’ve laughed. I meant it every time.',
    replies: [
      {
        mood: 'heart',
        says: 'They fit. All five of them fit. I feel like a chandelier.',
        then: 'You do the washing-up with one hand held out to the side, so that it catches the light. A hen pats your arm.',
        ps: 'They fit! I measured your hand that time you fell asleep on the train.',
      },
      {
        mood: 'cross',
        says: 'I can’t accept jewellery from somebody who doesn’t sign their own name.',
        then: 'You post the rings back. They’re home again by teatime, with a surcharge, and you’re the one who has to pay it.',
        ps: 'Always so proper! Do keep them. I buy them by the yard.',
      },
      {
        mood: 'trade',
        says: 'I took one of the rings to be valued. The jeweller had to sit down. Please send the receipt.',
        then: 'You order birdseed by the tonne, and a little brass bell for the front desk. There’s a front desk now.',
        ps: 'The receipt is forty feet long, my love. It’s coming by swan.',
      },
    ],
  },
  {
    morning: 'Six geese, all of them laying, and none of them willing to do it anywhere but your bed. You ask when they might be finished. The nearest one hisses, which you take to mean Easter.',
    letter: 'A goose is better than a guard dog, darling. You’ll sleep so soundly now.',
    replies: [
      {
        mood: 'heart',
        says: 'The goose on my pillow has hatched one, and I was there to see it. I cried. So did the panda.',
        then: 'You name the gosling Parcel. Parcel follows you to the bathroom, and waits outside the door.',
        ps: 'A baby! We have a baby!',
        marks: ['gosling'],
      },
      {
        mood: 'cross',
        says: 'I’ve opened every window in the house. They are all free to go. I can’t put it more clearly than that.',
        then: 'Nobody goes. A pigeon you’ve never met comes in. Later, though, you see two of the geese at the window, looking up.',
        ps: 'What a good idea. They do love a breeze.',
        marks: ['wings', 'windows', 'pigeon'],
      },
      {
        mood: 'trade',
        says: 'Six eggs a day, and each one is the size of a shoe. I’ve put a sign up on the lawn.',
        then: 'You’ve sold out by nine. The queue goes round the corner, though it’s mostly people who’ve heard about the hens.',
        ps: 'Is that all they lay? I’ll send some more.',
        marks: ['eggs'],
      },
    ],
  },
  {
    morning: 'Seven swans a-swimming. They arrive swimming. You don’t have a pond, and the panda has thought of that. The panda has brought a hose, and has already found the cellar.',
    letter: 'Swans are so calming. I like to picture you beside the water with a book, in the hat.',
    replies: [
      {
        mood: 'heart',
        says: 'I had a bath by candlelight tonight, with two swans. They didn’t say one unkind thing about me.',
        then: 'People will tell you that a swan can break your arm. This one is holding the soap.',
        ps: 'Only two? There’s always room for one more in a bath.',
      },
      {
        mood: 'cross',
        says: 'I’ve shown the swans a map with Africa circled on it, and I’ve made them sandwiches.',
        then: 'They eat the sandwiches. But one of them keeps the map, and after dark you see it reading by the light of the fridge.',
        ps: 'Africa! You old romantic. Let’s settle in first.',
        marks: ['wings'],
      },
      {
        mood: 'snoop',
        says: 'It’s the hat again. I’ve never had a green hat. But the person across the road at number 21 has one.',
        then: 'You wave across the street. The green hat waves back, a bit sadly, and goes on watching for the post.',
        ps: 'I do love it when you pretend to be somebody else.',
      },
    ],
  },
  {
    morning: 'Eight maids a-milking. The song never mentions that this means eight cows. The cows come in by the front door, one at a time, wiping their feet.',
    letter: 'Fresh milk every morning! You see, I do think of the practical side of things.',
    replies: [
      {
        mood: 'heart',
        says: 'The maids are called Ruth, Ruth, Anne, Ruth, Joan, Big Ruth, Pearl and Ruth. We’ve been drinking cocoa.',
        then: 'It turns out that all eight of them had other plans for Christmas too. By the second pot, you’ve told them everything.',
        ps: 'I’m so glad you’re making friends. You were always shy at parties.',
      },
      {
        mood: 'cross',
        says: 'There’s a cow on my landing. A cow will walk up a flight of stairs. It won’t walk down one. Did you know that?',
        then: 'You ask the cow nicely. You ask the cow in French, with a hen to help. In the end you bring the cow a cushion.',
        ps: 'Then she can stay up there with you for ever!',
        marks: ['cushion'],
      },
      {
        mood: 'trade',
        says: 'Butter, cream and six kinds of cheese. I’ve had labels printed. They say Overwhelmed Farm.',
        then: 'The hens taste the butter. It goes very quiet in the kitchen, and then everybody starts to clap.',
        ps: 'I’ve told all my friends that you’re in cheese now.',
        marks: ['farm'],
      },
    ],
  },
  {
    morning: 'Nine ladies dancing. They don’t stop to say hello. They come dancing up the path and dancing through the hall, and one of them dances off with your coat.',
    letter: 'Because you told me once that you used to love to dance, before what happened with the punch bowl.',
    replies: [
      {
        mood: 'heart',
        says: 'I danced until two with a lady called Constance. She led. I’ve never been so well led.',
        then: 'The calling birds had the tune, and the cows kept time from underneath. For one whole minute it sounded like something.',
        ps: 'You’re dancing again! All it needs now is a little height.',
        marks: ['band'],
      },
      {
        mood: 'cross',
        says: 'The bedroom ceiling has come down. Nobody is hurt. They’re dancing on it.',
        then: 'You sit on the stairs with a hen and a torch, and write a list of everything that’s been broken. The hen adds “butter dish”.',
        ps: 'Who needs a ceiling? Look up, my love!',
      },
      {
        mood: 'snoop',
        says: 'I asked the panda who sends all this. The panda looked at the label for a long time, and then at the house across the road.',
        then: '“Twelve,” says the panda slowly. “Or twenty-one. It depends which way up you’re crying.”',
        ps: 'Don’t you worry about the postage.',
      },
    ],
  },
  {
    morning: 'Ten lords a-leaping. You go to open the door for them, but they don’t come through the door. They come over the house.',
    letter: 'They’re all real lords, I checked. Don’t play cards with them, and don’t lend them any money.',
    replies: [
      {
        mood: 'heart',
        says: 'Nobody could sleep, so we took some of the roof off to see the stars. The lords lifted the small birds up for a better look.',
        then: 'One dove goes out, flies twice round the chimney and comes home. Everybody pretends not to have been worried.',
        ps: 'Do they seem homesick? They seemed homesick in the shop.',
        marks: ['wings', 'hole'],
      },
      {
        mood: 'cross',
        says: 'One of the lords has gone through my roof. He said “Good evening” on the way up, and again on the way down.',
        then: 'You put a bucket under the hole. A goose lays in the bucket.',
        ps: 'A skylight! I’ve always wanted you to have one.',
        marks: ['hole'],
      },
      {
        mood: 'trade',
        says: 'I’ve started charging the lords rent. They don’t carry money, so they’ve given me Shropshire.',
        then: 'You take Shropshire. It would be rude not to, and the cows are going to need somewhere.',
        ps: 'Shropshire! We could go there on our honeymoon.',
      },
    ],
  },
  {
    morning: 'Eleven pipers piping. You hear them from two streets away, and then from one street away, and then from inside your own wardrobe.',
    letter: 'Nearly there, my love. Tomorrow I’ll send the last of it, and then there’s something I want to ask you.',
    replies: [
      {
        mood: 'heart',
        says: 'I’ve written out a part for everybody. The geese have the difficult bit.',
        then: 'You climb on a chair and hold up a wooden spoon. Nearly three hundred faces turn to look at you. It’s the first time in days that you’ve heard the clock.',
        ps: 'I could hear it from here. I had to open a window and sit down.',
        marks: ['band'],
      },
      {
        mood: 'cross',
        says: 'Eleven pipers. Indoors. I’m writing this in the cupboard under the stairs.',
        then: 'There are two geese and a lord in here already. They budge up. Somebody passes you a biscuit in the dark.',
        ps: 'You’re hiding! I love hide and seek.',
      },
      {
        mood: 'trade',
        says: 'I rang the shop. It turns out that anybody can place an order. Anybody at all.',
        then: 'A calling bird brings you the catalogue. You make a pot of tea, sit down, and turn to W.',
        ps: 'Has somebody been looking at my catalogue, you dear thing?',
        marks: ['catalogue'],
      },
    ],
  },
  {
    morning: 'Twelve drummers drumming. The windows go first. The panda gives you the last form to sign, and a card, and doesn’t leave. The panda would like to see how this ends.',
    letter: 'That’s everything, my darling. 364 presents, which is one for every day of the year but one. So here is my question. May I come and see you?',
    replies: [],
  },
];
