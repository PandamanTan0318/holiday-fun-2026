# We Three Kings (The Fourth’s a Beermat)

Twelve nights of cards with Gran. The pack’s older than you are and it’s got bits missing, so there’s a beermat for the king
of hearts, and every night or two something else goes.

## Play

Clear the table. A card goes on the pile if it’s one up or one down from the last one, and kings go round to aces. If nothing
goes, turn one over. Every card in a run is worth a match more than the one before. What’s standing in for what is written in
the lid of the tin. The dog and the cracker go with anything, and jammy ones take two goes.

- From the keyboard, the arrow keys go from card to card and Enter plays one. D turns one over, U takes it back, A asks Gran,
  L is the lid and R deals again.
- A star means it was done with nothing taken back and nobody asked.

## How it works

| File | What it does |
| ---- | ------------ |
| `src/pack.ts` | Cards, what’s gone missing, and what goes on what |
| `src/nights.ts` | The twelve nights: the shape, how many in the hand, and what Gran says |
| `src/game.ts` | Playing, turning over, dealing, and a way of working out whether it’ll come out |
| `src/art.ts` | Every card, everything that isn’t a card, and Gran |
| `src/main.ts` | The table and the panel |
| `src/words.ts` | What Gran says as you go |
| `src/sound.ts` | Cards, and a piano that gets further through the carol the longer your run is |

Every deal can be done. It’s shuffled until `solve` finds a way, and that’s also what Gran’s using when you ask.

## Add a night

Add it to `NIGHTS`: a shape as rows of cards, each lying on the ones before, and how many are left in the hand. If something
new’s gone missing, add it to `LOST` in `src/pack.ts` and draw it in `src/art.ts`. The tests deal every night and clear it.

Fonts: Bree Serif, under the SIL Open Font License, and Coming Soon, under the Apache License 2.0 (see `fonts/`).
