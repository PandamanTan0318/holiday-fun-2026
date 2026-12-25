# O Come, All Ye Fishful

A fishing game at `/fishful/`. The church went under in 1934, when they flooded the valley. It’s Christmas Eve, the vicar
would like the carol sung there again, and everybody who can hold their breath that long is a fish.

## How it plays

- **Let the line down and listen**, with the arrows on the screen or the keyboard, the wheel, or a drag. Anybody within
  earshot sings, and the numbers and colours show what.
- **Sing it back** with the five notes, or 1 to 5, and they come to the hook. From the goldfish on, some are fussy about it:
  backwards, twice, a step higher, or with the last note left for them. They’ll say.
- **Hold to reel in**, with the button, the water or the space bar, and let go when they pull.
- **Four parts, sixteen fish.** Each part that’s full gets you a longer line. The book has who’s in, who’s been heard, and how
  deep the others are.
- **There are six bits of the old church** on the way down.
- **Hear them so far** whenever you like. Only the parts you’ve found are sung, so the carol fills in as you go.

## Where things are

| File | What’s in it |
| --- | --- |
| `src/fish.ts` | Who’s in the lake, their tunes, what they’re fussy about, and how they look |
| `src/lake.ts` | The fishing: swimming, singing, listening and pulling, with no drawing in it |
| `src/choir.ts` | Adeste Fideles, and the harmony worked out from its chords |
| `src/glass.ts` | Everything drawn as stained glass |
| `src/church.ts` | The inside of the church |
| `src/sound.ts` | The voices, the reel and the bell, all made in the browser |
| `src/store.ts` | What’s kept in the browser |
| `src/main.ts` | Buttons, cards and the book |

## Adding a fish

It needs an entry in `FISH`. The tests check that nobody else within earshot would come to the same tune, and catch every fish
the way a person would. The words “sixteen” and “four” are written out here and there, and `LINES` goes up in fours.
