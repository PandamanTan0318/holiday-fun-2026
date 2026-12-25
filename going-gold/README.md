# Going, Going, Gold

Three wise men have left the shopping until the night before, and it’s all at auction. The auctioneer’s called Gabriel. He’s
left his wings on.

## Play

What you came for is always the last lot. Until then, buy things for less than they’re worth, and the man at the back door
gives you what they’re worth. Everybody else has only got what’s on their knees, so what they spend early they can’t spend
later. Anybody bidding on something they know about is worth following, and everybody gives themselves away just before they
stop. The notebook remembers how, once you’ve seen it.

- Each of the three of you can do one thing a sale: Caspar says what a lot’s really worth, Melchior says when everybody will
  stop, and Balthazar gets somebody called away.
- From the keyboard: Enter or B bids, 1, 2 and 3 are the three of you, N is the notebook, and S makes it all go slower.

## How it works

| File | What it does |
| ---- | ------------ |
| `src/lots.ts` | Everything for sale, everybody who comes, and the six sales |
| `src/room.ts` | The bidding: who’ll pay what, when they show it, and the hammer |
| `src/mosaic.ts` | Turns a tiny picture into little tiles, changing only the ones that need it |
| `src/scene.ts`, `src/things.ts` | The tiny pictures: the room, the people, the lots and the ending |
| `src/main.ts` | The panel, the kings and the notebook |
| `src/words.ts`, `src/sound.ts` | What’s said, and a harp that plays a note of a carol for every bid |

## Add a lot, or somebody to bid on it

A lot goes in `ITEMS`, with a picture 32 by 32 in `THINGS`. A person goes in `PEOPLE`, with what they know about, how much of a
thing’s worth they’ll pay (`nerve`) and how they give themselves away, which `drawPerson` has to draw. The tests go to every
sale a hundred and twenty times, and paying attention has to beat only turning up for the last lot.

Fonts: Cinzel Decorative and Marcellus, both under the SIL Open Font License (see `fonts/`).
