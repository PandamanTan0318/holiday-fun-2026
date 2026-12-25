# The Holly v. The Ivy

A board game at `/holly-v-ivy/`, for one or two. The carol gives the holly four verses and the ivy the first line. You’re the
ivy, and you’re suing. The court settles it the old way, by seeing which of you can grow over more of a building.

## How it plays

- **Grow two leaves a turn**, next to your own. Whoever goes first starts with one.
- **A window goes to whoever has the most leaves round it.** Bigger ones are worth more.
- **Grow so that three of yours touch one of theirs** and it turns into yours. It doesn’t spread any further.
- **It’s over** when nothing that’s left could change hands. Level on windows goes to whoever has more leaves, and level on
  those stays with the holly.
- **Win one of the first four** and the ivy gets a verse in the carol. Each verse is also something it can do, once a wall. The
  holly already has four.

| Wall | What’s different |
| ---- | ---------------- |
| The Lychgate | nothing |
| The Rising Sun | the first growing you do in the sun each turn is free, and the sun moves |
| The Running Deer | deer eat the bottom row every third round |
| The Organ Loft | the organ shakes loose leaves off every third round |
| The Choir | the window that’s singing gives a point to whoever has it |
| The Crown | the top window’s worth three |

Open court has every wall you’ve got to, for two people or as either plant. After the ending it has mistletoe too, which gets
in the way.

## How it’s made

| File | What’s in it |
| ---- | ------------ |
| `src/wall.ts` | the walls, as rows of letters, and which stones touch |
| `src/rules.ts` | everything that can happen, with no drawing in it |
| `src/think.ts` | the computer: it scores a wall by who’s nearest each stone, and looks at your reply |
| `src/words.ts` | the hearings, the verses and what the holly says |
| `src/store.ts` | what’s kept. An unfinished wall is its moves, and playing them again gives the same wall |
| `src/art.ts` | leaves, glass, stone and wallpaper, all drawn |
| `src/sound.ts` | plucked strings, a small organ, a choir, and the carol |

To add a wall, add its rows to `PLANS` and its words to `HEARINGS`. Lines set in half a stone look best one shorter. The tests
check that everything on it can be reached and that the computer can finish it.

The type is Goudy Bookletter 1911 and Sorts Mill Goudy, both under the Open Font License. The carol is traditional.
