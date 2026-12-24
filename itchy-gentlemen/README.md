# God Rest Ye Itchy Gentlemen

Picture puzzles in knitting, at `/itchy-gentlemen/`. The moths got into the trunk, and twelve carol
singers have nothing to wear but their vests.

## How it plays

Every jumper is a nonogram. The numbers beside each row and above each column say how many stitches
of a wool go together there, in order. Pick a wool and press or drag to knit. **Plain** (or a right
click) marks what isn't wool, and pressing a stitch again takes it out. By keyboard: arrows to move,
Space to knit, `1` and `2` for the wools, `X` for plain, Shift and an arrow to carry on, Ctrl+Z to undo.

- **Twelve gentlemen.** One wool, then two, then patterns with holes eaten in the numbers. The
  last of them turns up once everybody else is dressed, and has something to own up to.
- **Nan** points at a line that gives something away and says why. Ask again and she does it.
- **Have them sing.** Whoever has a jumper takes one of four parts. The rest chatter their teeth.
- **Cousins** come with a new pattern every time.
- **Make one up**, name who it's for, and send it as a link. The whole pattern is in the link.

## How it works

| File | What it does |
| ---- | ------------ |
| `src/knit.ts` | Patterns, the line solver, hints and made-up stars, with nothing drawn |
| `src/gents.ts` | The gentlemen, their patterns and what they say, and cousins |
| `src/board.ts` | The squared paper, and knitting on it |
| `src/figure.ts` | The gentlemen, as SVG, in a vest or a jumper |
| `src/wools.ts` | The wools |
| `src/share.ts` | Patterns as links, and who a name belongs to |
| `src/tune.ts`, `audio.ts` | The carol in four parts, and the voices |
| `src/store.ts` | Who has a jumper, and what's on the needles |
| `src/main.ts` | The page |

To add a gentleman, draw his picture in `gents.ts` with `#` and `o` for the two wools. The holes are
listed after it (`r3.0` is the first number of the fourth row). The tests say if it needs a guess.

The fonts are Shrikhand and Jost, under the SIL Open Font License (`fonts/`).
