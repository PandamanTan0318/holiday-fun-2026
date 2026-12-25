# The Mince Field

Minesweeper, at `/mince-field/`. Mrs Pargeter leaves mince pies out for the carol singers. They’ve gone off, and some of them
are still to go off. Get the singers up to her door.

## How it plays

- **Clear every square that hasn’t got a pie under it.** Tap, click or press Enter.
- **Listen to the animals.** There’s one on every clear square, and it’s counted some pies. Which ones it’s counted depends on
  what it is: a robin does the eight squares round it, a hare only the ones it could jump to, and a sheep can count to one.
  Tap one, or point at it, to see where it’s looking.
- **Put holly on the pies.** Hold a square, right click it, press F, or switch to Holly.
- **Ask the shepherd** if you’re stuck. It’s always something you could have worked out.
- **A pie going off is only a bang.** It’s counted, and you carry on.

You never have to guess. There are ten fields on the way up, and after that as many others as you like, in three sizes. The
arrow keys move about, and `M` is the sound.

<details><summary>What’s at the top</summary>

In her garden the pies spell HI. She’s been laying them out like that since 1952.

</details>

## How it’s made

| File | What’s in it |
| ---- | ------------ |
| `src/field.ts` | who counts what, working things out from it, and laying fields that can be worked out |
| `src/words.ts` | the ten fields, what everybody says, and the three other sizes |
| `src/art.ts` | the animals, the pies and the hill, as SVG |
| `src/store.ts` | what’s kept, with the way up and any other field side by side |
| `src/sound.ts` | snow, holly, pies, and the carol a line at a time |

`think` is the shepherd: one clue at a time, then two together, then how many pies are left. `lay` only hands over a field that
`think` can finish from the gate, swapping animals and moving pies until it can. To add an animal, add it to `KINDS`, `REACH`,
`COUNTS`, `NAMES` and `ANIMALS`.

“We Wish You a Merry Christmas” is traditional. The type is Rokkitt and Cabin, both under the Open Font License.
