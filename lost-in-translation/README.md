# Fa La La Lost in Translation

A game at `/lost-in-translation/` about working out a language nobody’s told you. You collect the choruses of carols, and you’re
snowed in at a village where all anybody says is things like “fa la la”, “hey nonny nonny” and “ho ho ho”. They mean something.

## How it plays

- **Point at things** to hear what they’re called, or how they are.
- **Say something back** by tapping words you’ve heard. Whatever you say gets an answer, whether or not it helps.
- **Tap a word in what you’re saying** to drag it out.
- **Match words to drawings** in the notebook. When a whole page is right it goes in ink, and those words have English under them
  from then on.
- **I’m stuck** gives a nudge, and then the answer if you ask again.

There are seven places, 19 words, 21 things nobody needed to say, and a dinner.

## The language (this gives everything away)

| Words | Meaning |
| ----- | ------- |
| hey, tra, fa, in | look, give, no, in |
| ding, dong, ho, lully | open, shut, stuck, asleep |
| nonny, gloria, lullay | goat, goose, child |
| pan, pat, hosanna, wassail | loaf, butter, potatoes, cider |
| nowell, fum, la, excelsis | snow, fire, song, oven |

You say a thing as many times as there are of it, and the longer you drag it out, the bigger it is. So every real chorus means
something, and dinner is where you find out what. Changing what a word means changes the end of the game: see `VERSES` in
`src/notes.ts`.

## How it works

| File | What it does |
| ---- | ------------ |
| `src/tongue.ts` | The words, what a saying adds up to, whether it fits a pattern, and the English for it |
| `src/places.ts` | The seven places: what you hear when you point, and rules for what happens when you talk |
| `src/daft.ts` | Things nobody needed to say |
| `src/notes.ts` | The notebook’s drawings, Dr Pettigrew’s guesses, and the choruses with their tunes |
| `src/paper.ts` | Scissors: shapes that can be drawn as SVG here, or on a canvas for the home page |
| `src/cuts.ts`, `src/scenes.ts` | Everybody and everything, cut out of paper |
| `src/sound.ts` | A choir, made of a saw and three filters. Every word has its own tune |
| `src/store.ts` | What’s kept |
| `src/main.ts` | The page |

A rule is a pattern and what comes of it. In a pattern `la la` is exactly two, `la+` is one or more, `la~` is dragged out, and
`la*` is any of them. If no rule fits, `shrug` answers truthfully from what’s there. The tests follow the hints in every state a
place can get into, so a place can’t be left with no way on.

The fonts are Oi and Andika, both under the SIL Open Font License (`fonts/`).
