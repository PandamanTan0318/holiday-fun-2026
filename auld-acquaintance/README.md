# Should Auld Acquaintance Be Forgot

A party at `/auld-acquaintance/`. You’ve been invited to number 9 for New Year’s Eve. You don’t know a soul, but they all seem to know you,
and by the second year it’s much too late to ask.

## How it plays

Everybody says their name once. After that you’re on your own: say hello, ask after the right tortoise, take the sausage roll to whoever
Joan is. There are six parties, a year apart, from four guests to eighteen, and they change their hair in between. One year the lights go,
and one year it’s masks. At midnight everybody you can name sings.

| Way out | What it does |
| ------- | ------------ |
| “How do you spell that again?” | Leaves the names with the right letter |
| “Have you two met?” | Makes them say it |
| “Crisps?” | You leave, and they find you again later |

Each works once a party, and there’s room for three names on your hand. Number keys choose an answer, and M is the sound. “Take as long as I
like to answer” puts out the fuse. The address book keeps who you can name and what they’ve told you, and goes back to any party.

There’s an ending after the sixth, and something to do after that. Don’t give it away on the home page.

## How it works

| File | What it does |
| ---- | ------------ |
| `src/guests.ts` | Who comes, how they look each year, and what’s been happening to them |
| `src/face.ts` | Draws anybody, from the front or back, in a mask or a paper hat, and describes them in words |
| `src/evening.ts` | Plans a party, and picks the names and questions to choose from |
| `src/words.ts` | Everything anybody says that isn’t their own story |
| `src/room.ts` | The front room, the street and the front door |
| `src/sound.ts` | The guests’ voices, and the song, sung by whoever you could name |
| `src/store.ts` | The address book |
| `src/main.ts` | The page, and its clock, which stops when nobody’s looking |

To add somebody, put them in `GUESTS`. The tests check that nobody at a party looks like anybody else there, and that nobody asks for the
same thing. Anybody who can’t be told apart from behind goes in `FAMILY` in `src/evening.ts`.

The fonts are Yeseva One, Hanken Grotesk and Kalam, all under the SIL Open Font License (`fonts/`).
