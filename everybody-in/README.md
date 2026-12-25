# Everybody In

One family photograph every ten years, on New Year’s Eve, from 1956 to 2026. You’re Jean, and you’re always the one who
takes it.

## Play

Tap somebody to hear where they’ll put up with, then tap a place, or carry them there. Tapping two people swaps them.
Carry somebody out of the picture to send them back to wait. An exclamation mark means that somebody’s not happy.

Then press when nobody’s blinking: the button, the picture or Space. It doesn’t have to be a good photograph. The album
takes whatever you got, writes down what happened, and lets you take any of them again.

## How it works

| File | What it does |
| ---- | ------------ |
| `src/family.ts` | Who everybody is, and each picture: its rows, its camera, what’s going on, and what everybody wants |
| `src/places.ts` | Who’s where, whether they’ve got what they asked for, and `solve`, which finds every way to please them all |
| `src/looks.ts` | What everybody wears and what their hair’s doing, by year |
| `src/draw.ts`, `src/scene.ts` | People, the dog, the front room, and what each camera does to a picture |
| `src/shutter.ts` | Blinking, with gaps to press in |
| `src/store.ts` | The album |
| `src/words.ts` | What’s written under the pictures |
| `src/main.ts` | Placing, pressing, the timer and the album |
| `src/sound.ts` | The voices, the shutters and the beeps |

## Change a picture

Every wish is one rule from `Wish` in `family.ts`, and a line that has to make the rule plain (“not in the same row as
Vic”, not “not with Vic”). The tests check that every picture can be done, that it can’t be done in too many ways, and that
nobody asks for somebody who isn’t there. Ages come from when people were born.

Fonts: Zilla Slab and Nothing You Could Do, both under the SIL Open Font License (see `fonts/`).
