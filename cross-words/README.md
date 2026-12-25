# Cross Words

Crosswords, at `/cross-words/`. It’s Christmas dinner and everybody’s having words. Somebody’s been writing them down, and
there’s a crossword going round.

## How it plays

- **Every clue’s something that somebody at the table has said**, with a word missing. Put the word in.
- **Type, or tap the letters.** Arrow keys move about, space turns the corner, Enter goes on to the next clue, and Backspace
  rubs out.
- **Check it** crosses out whatever’s wrong. **Ask Josh** and he’ll look one letter up.
- **Look at the squares with rings round them** when it’s finished. They say something.

There are five for Christmas dinner. After that there are as many more as you like, made up from about ninety clues.

<details><summary>Who’s doing it</summary>

There’s an empty chair at the table, and there’s a light on under the door. Grandad’s in the loo. He isn’t stuck in there. He’s
stuck on seven across.

</details>

## How it’s made

| File | What’s in it |
| ---- | ------------ |
| `src/grid.ts` | laying words across each other, and finding squares that spell a message |
| `src/words.ts` | the five crosswords, who said what, the ending, and the spare clues |
| `src/art.ts` | the table, the family and what’s behind the door, as SVG |
| `src/store.ts` | what’s kept |
| `src/sound.ts` | a pencil, a spoon on a glass, and the carol a line at a time |

The five grids aren’t written out. Each has a seed that `lay` turns into a grid with room for its message, so if you change the
words you’ll need to look for a new seed. The tests say so if you forget.

“Deck the Halls” is a Welsh tune from the sixteenth century. The type is Bodoni Moda, Source Serif 4 and Gochi Hand, all under
the Open Font License.
