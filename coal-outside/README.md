# Baby, It’s Coal Outside

A digging game at `/coal-outside/`. The naughty list needs coal. Go down, dig, get back up before the tea runs out, buy something
better to dig with, and go deeper. The deeper it is, the older the Christmas.

## How it plays

- **Hold an arrow key** (or WASD), or **hold a finger or the mouse** where you want to go. She climbs anything and digs everything
  but stone.
- **Tea** runs down as she digs. The red line’s what the ride up takes. **Ring for the cage** (B) from anywhere. Without enough
  tea she nods off, and loses half the sack. The same goes for running out of mince pies, which are what gets knocked off you.
- **A cracker** (C) clears stone, puddings, gas and ice around it, and leaves anything worth having.
- At the top, all the coal’s paid for. The list has first pick, and pays extra once somebody’s got their lot. Anybody on the list can be let off. Nobody checks.
- The cage stops at every Christmas that’s been reached.
- Things found go to the museum, and are never lost.

## The end (this gives it away)

There’s a tree at the bottom, from before there were any people, with its lights on and one present under it. It’s a lump of
coal: the first present anybody gave anybody. It was cold out, and coal’s warm. It was never meant as a punishment. After that
the naughty list’s just the list. Don’t give it away on the home page or in pictures.

## How it works

| File | What it does |
| ---- | ------------ |
| `src/strata.ts` | The ten Christmases: how hard, what’s in them, and what they look like |
| `src/pit.ts` | Lays a pit from a seed, and everything that happens in it. Nothing in here draws |
| `src/shop.ts` | Tools and prices, the naughty list, and weighing a load |
| `src/finds.ts` | The museum: names, labels, and pictures as paths in a box 48 across |
| `src/lino.ts` | Cutting blocks: ground, tunnels, and everybody down there |
| `src/draw.ts` | Printing them, the lamp, and the top of the pit |
| `src/words.ts`, `src/sound.ts` | Mr Pugh, the ending, and a brass band playing Nos Galan |
| `src/store.ts`, `src/main.ts` | What’s kept, and the page |

`tests/coal-outside/digger.ts` plays whole pits from top to bottom. If a change to prices or hardness means it can’t finish, or
finishes in a handful of trips, the balance has gone.

To add a find, give it a picture and the number of its stratum in `finds.ts`. To add a stratum, add it to `STRATA`, a line to
`PUGH`, and a price for crackers there in `shop.ts`.

The fonts are Holtwood One SC and Zilla Slab, both under the SIL Open Font License (`fonts/`).
