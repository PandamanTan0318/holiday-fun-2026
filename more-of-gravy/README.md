# More of Gravy Than of Grave

A card game at `/more-of-gravy/`. You are Jacob Marley. You have one night and one candle
to haunt seven misers until they thaw, and every one of them that does takes a link off
your chain.

## How it plays

- **Warm** cards melt Frost. At 0 Frost they thaw.
- **Fright** is added to every Warm. Half of it fades each turn, and at a certain amount
  they **faint**: your turn ends, their next go is put off, the Fright is gone and they
  wake up full of Doubt.
- **Doubt** soaks up the Fright and the Warm you give. **Melt** and **Homesick** go
  straight past it.
- They always say what they will do next. **Shelter** keeps huffs off the candle for a
  turn. If the candle goes out, the night is over.
- Between visits you learn a card, keep what the miser gives you, and stop for one thing
  on the way: a lamp, the tinker, the rag-and-bone cart, the toyshop or a stranger.
- Reaching the morning opens a colder night, up to five.

Click a card, throw it upwards, or press its number. On a touch screen the first tap
lifts a card so that you can read it, and the second plays it. **E** ends the turn and
**M** is the sound.

## How it works

| File | What it does |
| ---- | ------------ |
| `src/cards.ts`, `keepsakes.ts`, `misers.ts`, `strangers.ts` | Everything in the game, as data |
| `src/haunt.ts` | One visit: every rule. Each action returns a list of what happened |
| `src/night.ts` | The night around the visits, one step at a time |
| `src/words.ts` | What a card or a move says, worked out from what it does |
| `src/store.ts` | Reading saves back, and throwing away damaged ones |
| `src/figures.ts`, `room.ts`, `street.ts`, `emblems.ts` | The drawings, all SVG |
| `src/audio.ts` | The sound, made as it plays. The music thaws too |
| `src/views.ts`, `main.ts` | The screens, and everything you can press |

The night is saved after every card. Two tabs do not overwrite each other: a tab whose
night is no longer the saved one stops saving.

`tests/more-of-gravy/player.ts` is a robot that plays whole nights. Use it to check the
balance after changing a number. To add a card, give it an entry in `cards.ts` and a
drawing in `emblems.ts`.

The fonts are Grenze and Grenze Gotisch, under the SIL Open Font License (`fonts/`).
